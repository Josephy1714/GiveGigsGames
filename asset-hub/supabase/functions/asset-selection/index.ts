import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

async function digest(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
}

function sameSecret(a: string, b: string) {
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}

function validAssetIds(value: unknown): value is string[] {
  return Array.isArray(value) && value.length >= 1 && value.length <= 100
    && value.every((id) => typeof id === "string" && /^[a-z0-9][a-z0-9._-]{1,119}$/i.test(id))
    && new Set(value).size === value.length;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const agentSecret = Deno.env.get("ASSET_HUB_AGENT_SECRET") ?? "";
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!agentSecret || !supabaseUrl || !serviceKey) return json({ error: "Selection service is not configured" }, 503);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }
  const action = body.action;
  const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  if (action === "create") {
    const auth = req.headers.get("Authorization") ?? "";
    const supplied = auth.startsWith("Bearer ") ? auth.slice(7) : "";
    if (!sameSecret(supplied, agentSecret)) return json({ error: "Agent authentication failed" }, 401);

    const projectName = typeof body.projectName === "string" ? body.projectName.trim() : "";
    const projectBrief = typeof body.projectBrief === "string" ? body.projectBrief.trim() : "";
    const catalogueUrl = typeof body.catalogueUrl === "string" ? body.catalogueUrl : "";
    let parsedUrl: URL;
    try { parsedUrl = new URL(catalogueUrl); } catch { return json({ error: "A valid catalogue URL is required" }, 400); }
    if (!["https:", "http:"].includes(parsedUrl.protocol)) return json({ error: "Catalogue URL must use HTTP or HTTPS" }, 400);
    if (projectName.length < 1 || projectName.length > 120) return json({ error: "Project name must be 1–120 characters" }, 400);
    if (projectBrief.length < 1 || projectBrief.length > 2000) return json({ error: "Project brief must be 1–2000 characters" }, 400);
    if (!validAssetIds(body.assetIds)) return json({ error: "assetIds must contain 1–100 unique valid asset IDs" }, 400);
    const hours = Number(body.expiresInHours ?? 72);
    if (!Number.isInteger(hours) || hours < 1 || hours > 168) return json({ error: "expiresInHours must be between 1 and 168" }, 400);

    const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
    const token = hex(tokenBytes);
    const tokenHash = await digest(token);
    const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
    const { data, error } = await supabase.from("asset_selection_sessions").insert({
      project_name: projectName,
      project_brief: projectBrief,
      asset_ids: body.assetIds,
      access_token_hash: tokenHash,
      expires_at: expiresAt,
    }).select("id, project_name, project_brief, asset_ids, status, created_at, expires_at").single();
    if (error) return json({ error: "Could not create selection session", detail: error.message }, 500);

    parsedUrl.hash = "session=" + token;
    return json({ session: data, reviewUrl: parsedUrl.toString(), token });
  }

  if (action === "agent_status") {
    const auth = req.headers.get("Authorization") ?? "";
    const supplied = auth.startsWith("Bearer ") ? auth.slice(7) : "";
    if (!sameSecret(supplied, agentSecret)) return json({ error: "Agent authentication failed" }, 401);
    const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
    if (!/^[0-9a-f-]{36}$/i.test(sessionId)) return json({ error: "A valid sessionId is required" }, 400);
    const { data, error } = await supabase.from("asset_selection_sessions")
      .select("id, project_name, project_brief, asset_ids, approved_asset_ids, status, created_at, expires_at, reviewed_at, decision_note")
      .eq("id", sessionId).maybeSingle();
    if (error) return json({ error: "Could not retrieve selection session" }, 500);
    if (!data) return json({ error: "Selection session not found" }, 404);
    if (data.status === "pending" && new Date(data.expires_at).getTime() <= Date.now()) {
      await supabase.from("asset_selection_sessions").update({ status: "expired" }).eq("id", sessionId).eq("status", "pending");
      data.status = "expired";
    }
    return json({ session: data });
  }

  const token = typeof body.token === "string" ? body.token : "";
  if (!/^[a-f0-9]{64}$/i.test(token)) return json({ error: "Invalid or missing review token" }, 401);
  const tokenHash = await digest(token);
  const { data: session, error } = await supabase.from("asset_selection_sessions")
    .select("id, project_name, project_brief, asset_ids, approved_asset_ids, status, created_at, expires_at, reviewed_at, decision_note")
    .eq("access_token_hash", tokenHash).maybeSingle();
  if (error) return json({ error: "Could not retrieve selection session" }, 500);
  if (!session) return json({ error: "Review link is invalid or expired" }, 404);
  if (session.status === "pending" && new Date(session.expires_at).getTime() <= Date.now()) {
    await supabase.from("asset_selection_sessions").update({ status: "expired" }).eq("id", session.id).eq("status", "pending");
    session.status = "expired";
  }

  if (action === "read") return json({ session });
  if (action !== "approve" && action !== "reject") return json({ error: "Unknown action" }, 400);
  if (session.status !== "pending") return json({ error: "This selection session is no longer awaiting review", status: session.status }, 409);

  let update: Record<string, unknown>;
  if (action === "approve") {
    const chosen = body.approvedAssetIds;
    if (!validAssetIds(chosen) || chosen.some((id) => !session.asset_ids.includes(id))) {
      return json({ error: "Choose at least one candidate asset; approvals must be a subset of the proposed asset IDs" }, 400);
    }
    update = { status: "approved", approved_asset_ids: chosen, reviewed_at: new Date().toISOString(), decision_note: typeof body.decisionNote === "string" ? body.decisionNote.slice(0, 500) : null };
  } else {
    update = { status: "rejected", approved_asset_ids: [], reviewed_at: new Date().toISOString(), decision_note: typeof body.decisionNote === "string" ? body.decisionNote.slice(0, 500) : null };
  }
  const { data: updated, error: updateError } = await supabase.from("asset_selection_sessions")
    .update(update).eq("id", session.id).eq("status", "pending")
    .select("id, project_name, project_brief, asset_ids, approved_asset_ids, status, created_at, expires_at, reviewed_at, decision_note").maybeSingle();
  if (updateError) return json({ error: "Could not save selection decision" }, 500);
  if (!updated) return json({ error: "This selection session has already been reviewed", status: session.status }, 409);
  return json({ session: updated });
});
