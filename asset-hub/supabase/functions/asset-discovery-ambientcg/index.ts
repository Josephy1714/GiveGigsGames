import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const headers = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, x-discovery-secret", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json; charset=utf-8" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
const CC0 = "https://creativecommons.org/publicdomain/zero/1.0/";
const API = "https://ambientcg.com/api/v3/assets";
const sha256 = async (value: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))), b => b.toString(16).padStart(2, "0")).join("");

function safeString(value: unknown, max = 1200): string {
  return typeof value === "string" ? value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";
}
function normaliseTags(value: unknown): string[] {
  if (Array.isArray(value)) return [...new Set(value.map(v => typeof v === "string" ? safeString(v, 80) : safeString((v as any)?.name || (v as any)?.title, 80)).filter(Boolean))].slice(0, 60);
  if (value && typeof value === "object") return Object.keys(value as object).slice(0, 60);
  return [];
}
function downloadOptions(value: unknown, label = "", out: any[] = [], depth = 0): any[] {
  if (depth > 8 || value == null) return out;
  if (Array.isArray(value)) {
    for (const item of value) downloadOptions(item, label, out, depth + 1);
    return out;
  }
  if (typeof value !== "object") return out;
  const item = value as Record<string, any>;
  if (typeof item.url === "string" && /^https:\/\//i.test(item.url)) {
    const size = Number(item.size ?? item.sizeBytes ?? item.bytes);
    out.push({
      attributes: safeString(item.attributes || item.label || item.name || label || item.extension || "download", 100),
      extension: safeString(item.extension || item.format || "", 20).toLowerCase(),
      size: Number.isFinite(size) && size > 0 ? size : null,
      url: item.url
    });
    return out;
  }
  for (const [key, nested] of Object.entries(item)) downloadOptions(nested, key, out, depth + 1);
  return out;
}
function findPreview(value: unknown, depth = 0): string | null {
  if (depth > 8 || value == null) return null;
  if (typeof value === "string") return /^https:\/\//i.test(value) && /\.(?:png|jpe?g|webp)(?:[?#].*)?$/i.test(value) ? value : null;
  if (Array.isArray(value)) {
    for (const item of value) { const found = findPreview(item, depth + 1); if (found) return found; }
    return null;
  }
  if (typeof value === "object") {
    const object = value as Record<string, any>;
    for (const [key, nested] of Object.entries(object)) {
      if (/thumb|preview|image/i.test(key)) { const found = findPreview(nested, depth + 1); if (found) return found; }
    }
    for (const nested of Object.values(object)) { const found = findPreview(nested, depth + 1); if (found) return found; }
  }
  return null;
}
function classify(type: string): { media: string; category: string } {
  switch (type.toLowerCase()) {
    case "hdri": return { media: "vfx", category: "environments" };
    case "3d-model": return { media: "3d", category: "models" };
    case "terrain": return { media: "3d", category: "environments" };
    case "decal": return { media: "2d", category: "decals" };
    case "atlas": return { media: "2d", category: "textures" };
    case "plain-image": return { media: "2d", category: "textures" };
    default: return { media: "material", category: "materials" };
  }
}
async function fetchPage(offset: number) {
  const url = new URL(API);
  url.searchParams.set("limit", "500");
  url.searchParams.set("type", "material,hdri,3d-model,decal,atlas,plain-image,terrain");
  url.searchParams.set("offset", String(offset));
  url.searchParams.set("sort", "popular");
  url.searchParams.set("include", "type,title,shortDescription,longDescription,url,tags,dimensions,technique,downloads,previews,thumbnails");
  const response = await fetch(url, {
    headers: { "User-Agent": "GiveGigsAssetHub/1.0 (+https://github.com/Josephy1714/GiveGigsGames)", "Accept": "application/json" },
    signal: AbortSignal.timeout(45000)
  });
  if (!response.ok) throw new Error("ambientCG API HTTP " + response.status + " at offset " + offset);
  return await response.json();
}
async function upsertChunks(rows: any[]) {
  let count = 0;
  for (let i = 0; i < rows.length; i += 150) {
    const { error } = await db.from("asset_hub_assets").upsert(rows.slice(i, i + 150), { onConflict: "source_id,source_asset_id" });
    if (error) throw new Error("ambientCG upsert failed at " + i + ": " + error.message);
    count += Math.min(150, rows.length - i);
  }
  return count;
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return json({ error: "POST required" }, 405);
  const supplied = req.headers.get("x-discovery-secret") || "";
  const { data: setting } = await db.from("asset_hub_settings").select("discovery_secret_hash").eq("id", true).single();
  if (!setting || !supplied || await sha256(supplied) !== setting.discovery_secret_hash) return json({ error: "Unauthorized" }, 401);
  let trigger = "manual";
  try { if ((await req.json())?.trigger === "scheduled") trigger = "scheduled"; } catch {}
  const { data: source, error: sourceError } = await db.from("asset_hub_sources").select("id,enabled").eq("slug", "ambientcg").single();
  if (sourceError || !source?.enabled) return json({ error: "ambientCG source is not configured or enabled" }, 503);
  const { data: run, error: runError } = await db.from("asset_hub_discovery_runs").insert({ source_id: source.id, trigger_type: trigger, status: "running" }).select("id").single();
  if (runError || !run) return json({ error: "Could not start discovery run" }, 500);

  let discovered = 0, inserted = 0, updated = 0, totalAvailable = 0;
  const typeCounts: Record<string, number> = {};
  try {
    let offset = 0, page = 0;
    const rows: any[] = [];
    do {
      const payload = await fetchPage(offset);
      if (!Array.isArray(payload.assets)) throw new Error("ambientCG API returned an unexpected assets shape");
      totalAvailable = Number(payload.totalResults || totalAvailable || 0);
      if (!totalAvailable) throw new Error("ambientCG API did not provide totalResults");
      for (const item of payload.assets) {
        const id = safeString(item.id, 120);
        if (!id) continue;
        const type = safeString(item.type || "material", 60);
        const { media, category } = classify(type);
        const downloads = downloadOptions(item.downloads);
        const preview = findPreview(item.thumbnails) || findPreview(item.previews);
        const sourceUrl = typeof item.url === "string" && /^https:\/\//i.test(item.url) ? item.url : "https://ambientcg.com/a/" + encodeURIComponent(id);
        const best = downloads.find(d => /^HQ-2K-JPG$/i.test(d.attributes)) || downloads.find(d => /^HQ-2K-PNG$/i.test(d.attributes)) || downloads.find(d => /^SQ-2K-JPG$/i.test(d.attributes)) || downloads.find(d => /^LQ-2K-JPG$/i.test(d.attributes)) || downloads.find(d => /^HQ-1K-JPG$/i.test(d.attributes)) || downloads[0] || null;
        const tags = normaliseTags(item.tags);
        const formats = [...new Set(downloads.map(d => d.attributes || d.extension).filter(Boolean))];
        const dimensions = item.dimensions ?? null;
        const description = safeString(item.shortDescription || item.longDescription || item.title || id);
        rows.push({
          source_id: source.id,
          source_asset_id: id,
          name: safeString(item.title || id, 180),
          description,
          category,
          media_type: media,
          tags: [...new Set(["ambientcg", "cc0", type, category, ...tags])].slice(0, 60),
          preview_url: preview,
          source_url: sourceUrl,
          download_url: best?.url || sourceUrl,
          license_name: "CC0 1.0",
          license_url: CC0,
          attribution_required: false,
          attribution_text: "ambientCG (optional credit)",
          redistribution_allowed: true,
          availability_status: downloads.length ? "active" : "license_review",
          metadata: {
            provider: "ambientCG",
            provider_type: "cc0-asset",
            asset_type: type,
            technique: item.technique || null,
            dimensions,
            formats,
            downloads,
            preview_url: preview,
            hosting: "external-provider-download",
            size_bytes: best?.size || null,
            size_status: best?.size ? "provider-published" : "not-published",
            license_evidence_url: "https://docs.ambientcg.com/license/",
            api_version: "v3"
          },
          last_seen_at: new Date().toISOString(),
          last_verified_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
        typeCounts[type] = (typeCounts[type] || 0) + 1;
      }
      discovered += payload.assets.length;
      page++;
      offset += 500;
    } while (offset < totalAvailable && page < 12);

    if (discovered < 2000 || rows.length < 2000) throw new Error("ambientCG inventory unexpectedly small (" + discovered + "); refusing an incomplete scan.");
    const existingIds = new Set<string>();
    for (let i = 0; i < rows.length; i += 150) {
      const batchIds = rows.slice(i, i + 150).map(x => x.source_asset_id);
      const { data: existing, error: existingError } = await db.from("asset_hub_assets").select("source_asset_id").eq("source_id", source.id).in("source_asset_id", batchIds);
      if (existingError) throw new Error("Could not check ambientCG batch at " + i + ": " + existingError.message);
      for (const row of existing || []) existingIds.add(row.source_asset_id);
    }
    inserted = rows.filter(x => !existingIds.has(x.source_asset_id)).length;
    updated = rows.length - inserted;
    const upserted = await upsertChunks(rows);
    const now = new Date().toISOString();
    await db.from("asset_hub_sources").update({
      last_checked_at: now, last_success_at: now, last_error: null, updated_at: now,
      config: { api: "v3", total_available: totalAvailable, indexed: upserted, asset_types: typeCounts, license_gate: "ambientCG official CC0 1.0 licence" }
    }).eq("id", source.id);
    await db.from("asset_hub_discovery_runs").update({
      status: "succeeded", discovered_count: discovered, inserted_count: inserted, updated_count: updated,
      finished_at: now, details: { provider: "ambientCG", api_version: "v3", total_available: totalAvailable, indexed: upserted, type_counts: typeCounts, licence: "CC0 1.0" }
    }).eq("id", run.id);
    return json({ ok: true, runId: run.id, discovered, inserted, updated, totalAvailable, typeCounts, indexed: upserted });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const now = new Date().toISOString();
    await db.from("asset_hub_sources").update({ last_checked_at: now, last_error: message, updated_at: now }).eq("id", source.id);
    await db.from("asset_hub_discovery_runs").update({
      status: discovered ? "partial" : "failed", discovered_count: discovered, inserted_count: inserted,
      updated_count: updated, error_count: 1, finished_at: now, details: { provider: "ambientCG", error: message, type_counts: typeCounts }
    }).eq("id", run.id);
    return json({ ok: false, error: message, discovered, inserted, updated }, 502);
  }
});
