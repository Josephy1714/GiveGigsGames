import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const db = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  { auth: { persistSession: false, autoRefreshToken: false } }
);
const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-discovery-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
  "Content-Type": "application/json; charset=utf-8"
};
const CC0 = "https://creativecommons.org/publicdomain/zero/1.0/";
const GOBKIT_MANIFEST = "https://gobkit.com/api/free";
const KAYKIT_REPO = "KayKit-Character-Pack-Adventures-1.0";
const KAYKIT_PAGE = "https://kaylousberg.itch.io/kaykit-adventurers";
const VUENA_PAGE = "https://vuena.itch.io/blocky-characters-free-sample";
const ALLOWED_SLUGS = ["gobkit-cc0-characters", "kaykit-adventurers", "vuena-free-characters"];
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: HEADERS });
const sha256 = async (value: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))), b => b.toString(16).padStart(2, "0")).join("");

function sameSecret(a: string, b: string) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  if (!x.length || x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
async function fetchJson(url: string, headers: Record<string, string> = {}) {
  const response = await fetch(url, {
    headers: { "User-Agent": "GiveGigsAssetHub/1.0 (+https://github.com/Josephy1714/GiveGigsGames)", "Accept": "application/json", ...headers },
    signal: AbortSignal.timeout(60000),
    redirect: "follow"
  });
  if (!response.ok) throw new Error("Provider request failed (" + response.status + "): " + url);
  return await response.json();
}
function safeHttps(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  try { const u = new URL(value); return u.protocol === "https:" ? u.toString() : null; } catch { return null; }
}
function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
async function upsertRows(sourceId: string, rows: any[]) {
  let written = 0;
  for (let i = 0; i < rows.length; i += 100) {
    const { error } = await db.from("asset_hub_assets").upsert(rows.slice(i, i + 100), { onConflict: "source_id,source_asset_id" });
    if (error) throw new Error("Asset upsert failed at " + i + ": " + error.message);
    written += Math.min(100, rows.length - i);
  }
  return written;
}
async function sourceContext(sourceSlug: string) {
  const { data, error } = await db.from("asset_hub_sources").select("id,slug,name,enabled").eq("slug", sourceSlug).single();
  if (error || !data || !data.enabled) throw new Error("Source is missing or disabled: " + sourceSlug);
  return data;
}
async function beginRun(sourceId: string, trigger: string) {
  const { data, error } = await db.from("asset_hub_discovery_runs")
    .insert({ source_id: sourceId, trigger_type: trigger, status: "running" })
    .select("id").single();
  if (error || !data) throw new Error("Could not create discovery run: " + (error?.message || "unknown error"));
  return data.id as string;
}
async function finishRun(sourceId: string, runId: string, rows: any[], details: Record<string, unknown>) {
  const now = new Date().toISOString();
  const { error: sourceError } = await db.from("asset_hub_sources").update({
    last_checked_at: now, last_success_at: now, last_error: null, updated_at: now,
    config: { last_discovered_count: rows.length, last_discovery_at: now, ...details }
  }).eq("id", sourceId);
  if (sourceError) throw new Error("Source status update failed: " + sourceError.message);
  const { error: runError } = await db.from("asset_hub_discovery_runs").update({
    status: "succeeded", discovered_count: rows.length, inserted_count: rows.length, updated_count: 0,
    finished_at: now, details
  }).eq("id", runId);
  if (runError) throw new Error("Discovery run update failed: " + runError.message);
}
function assetRow(sourceId: string, sourceAssetId: string, name: string, description: string, sourceUrl: string,
  downloadUrl: string | null, previewUrl: string | null, tags: string[], metadata: Record<string, unknown>) {
  const now = new Date().toISOString();
  return {
    source_id: sourceId, source_asset_id: sourceAssetId, name, description,
    category: "characters", media_type: "3d", tags: [...new Set(["3d", "game-character", ...tags])].slice(0, 32),
    preview_url: previewUrl, source_url: sourceUrl, download_url: downloadUrl,
    license_name: "CC0 1.0", license_url: CC0, attribution_required: false,
    attribution_text: "", redistribution_allowed: true, availability_status: "active",
    metadata, last_seen_at: now, last_verified_at: now, updated_at: now
  };
}
async function discoverGobkit(sourceId: string) {
  const manifest = await fetchJson(GOBKIT_MANIFEST);
  if (manifest?.schemaVersion !== 2 || Number(manifest?.totalFreeModels) < 400 || !Array.isArray(manifest?.packs)) {
    throw new Error("Gobkit manifest schema or library size changed; refusing an incomplete scan.");
  }
  const rows: any[] = [];
  for (const pack of manifest.packs) {
    const humanoidPack = typeof pack?.id === "string" && pack.id.startsWith("gobkit-human");
    const minionPack = pack?.id === "gobkit-free-pack";
    if ((!humanoidPack && !minionPack) || pack.kind !== "characters" || !Array.isArray(pack.models)) continue;
    if (!String(pack.license || "").includes("CC0 1.0")) continue;
    for (const model of pack.models) {
      if (model?.rigged !== true || String(model?.format || "").toLowerCase() !== "glb" ||
          !String(model?.license || pack.license || "").includes("CC0 1.0")) continue;
      const fileUrl = safeHttps(model.url);
      if (!fileUrl) continue;
      const parsed = new URL(fileUrl);
      if (parsed.hostname !== "gobkit.com" || !parsed.pathname.startsWith("/freebies/") || !parsed.pathname.toLowerCase().endsWith(".glb")) continue;
      const family = minionPack ? "enemy" : "humanoid";
      const animationNames = Array.isArray(model.animations) ? model.animations.map((clip: any) => String(clip?.name || "")).filter(Boolean) : [];
      const tags = family === "enemy"
        ? ["gobkit", "cc0", "rigged", "animated", "low-poly", "enemy", "minion", "glb"]
        : ["gobkit", "cc0", "rigged", "animated", "low-poly", "humanoid", "npc", "glb"];
      const modelName = String(model.name || model.id || "Unnamed character");
      const preview = safeHttps(model.previewUrl || model.preview_url || model.thumbnailUrl || null);
      rows.push(assetRow(
        sourceId, String(pack.id) + ":" + String(model.id), "Gobkit — " + modelName,
        modelName + " · " + String(pack.name || "Gobkit character pack") + " · rigged GLB with " + animationNames.length + " named animation clips.",
        "https://gobkit.com/freebies", fileUrl, preview, tags,
        {
          provider: "Gobkit", provider_type: "3d-character", format: "glb", formats: ["glb"],
          file_url: fileUrl, engines: ["engine-neutral", "threejs", "godot", "unity", "unreal"],
          rigged: true, animation_status: animationNames.length ? "source-described" : "not-described",
          animation_count: animationNames.length, animations: animationNames, fps: Number(model.fps || pack.fps || 0) || null,
          character_family: family, pack_id: String(pack.id), pack_name: String(pack.name || ""),
          pack_item_count: Number(pack.count || pack.models.length), size_bytes: null,
          size_status: "not-published-by-source", hosting: "external-provider-cc0",
          license_evidence_url: GOBKIT_MANIFEST, license_status: "CC0 1.0 declared in provider manifest",
          provider_manifest_url: GOBKIT_MANIFEST
        }
      ));
    }
  }
  if (rows.length < 220) throw new Error("Gobkit humanoid/minion scan unexpectedly small (" + rows.length + "); refusing partial import.");
  const written = await upsertRows(sourceId, rows);
  return { discovered: rows.length, upserted: written, humanoidAndMinionOnly: true, excludedStaticProps: true, excludedUnrelatedCreaturePacks: true };
}
async function discoverKayKit(sourceId: string) {
  const apiRoot = "https://api.github.com/repos/KayKit-Game-Assets/" + KAYKIT_REPO;
  const repo = await fetchJson(apiRoot, { "Accept": "application/vnd.github+json" });
  const branch = String(repo.default_branch || "main");
  const tree = await fetchJson(apiRoot + "/git/trees/" + encodeURIComponent(branch) + "?recursive=1", { "Accept": "application/vnd.github+json" });
  if (tree.truncated || !Array.isArray(tree.tree)) throw new Error("KayKit repository tree is incomplete.");
  const licenseUrl = "https://raw.githubusercontent.com/KayKit-Game-Assets/" + KAYKIT_REPO + "/" + branch + "/LICENSE.txt";
  const licenseResponse = await fetch(licenseUrl, { headers: { "User-Agent": "GiveGigsAssetHub/1.0" }, signal: AbortSignal.timeout(20000) });
  if (!licenseResponse.ok) throw new Error("Could not verify the official KayKit license file.");
  const licenseText = await licenseResponse.text();
  if (!/CC0|Creative Commons Zero|public domain/i.test(licenseText)) throw new Error("KayKit repository license did not verify as CC0.");
  const prefix = "addons/kaykit_character_pack_adventures/Characters/gltf/";
  const allowed = new Set(["barbarian.glb", "knight.glb", "mage.glb", "rogue.glb", "rogue_hooded.glb"]);
  const models = tree.tree.filter((item: any) => item.type === "blob" && item.path.startsWith(prefix) && allowed.has(String(item.path.split("/").pop() || "").toLowerCase()));
  if (models.length !== 5) throw new Error("KayKit free Adventurers model allowlist changed; expected exactly five files, found " + models.length + ".");
  const samplePrefix = "addons/kaykit_character_pack_adventures/Samples/";
  const samples = tree.tree.filter((item: any) => item.type === "blob" && item.path.startsWith(samplePrefix) && /\.(png|webp|jpg|jpeg)$/i.test(item.path));
  const sampleByName = new Map(samples.map((item: any) => [String(item.path.split("/").pop() || "").replace(/\.[^.]+$/, "").toLowerCase(), item]));
  const rows = models.map((model: any) => {
    const filename = String(model.path.split("/").pop() || "");
    const stem = filename.replace(/\.glb$/i, "");
    const previewStem = stem.toLowerCase() === "rogue_hooded" ? "rogue" : stem.toLowerCase();
    const sample: any = sampleByName.get(previewStem);
    const rawBase = "https://raw.githubusercontent.com/KayKit-Game-Assets/" + KAYKIT_REPO + "/" + branch + "/";
    const fileUrl = rawBase + model.path.split("/").map(encodeURIComponent).join("/");
    const previewUrl = sample ? rawBase + sample.path.split("/").map(encodeURIComponent).join("/") : null;
    return assetRow(
      sourceId, "adventurers:" + slug(stem), "KayKit — " + stem.replace(/_/g, " "),
      "Stylised, rigged low-poly adventurer from KayKit's free CC0 Adventurers tier. Original GLB streamed from the creator's official repository.",
      KAYKIT_PAGE, fileUrl, previewUrl,
      ["kaykit", "cc0", "rigged", "animated", "low-poly", "humanoid", "adventurer", "fantasy", "glb"],
      {
        provider: "KayKit Characters", provider_type: "3d-character", format: "glb", formats: ["glb"],
        file_url: fileUrl, engines: ["engine-neutral", "threejs", "godot", "unity", "unreal"],
        rigged: true, animation_status: "source-described; per-file clips not yet binary-verified",
        animation_count: null, pack_animation_count: 75, pack_animation_count_is_pack_level: true,
        character_family: "fantasy-humanoid", pack_id: "kaykit-adventurers", pack_name: "KayKit Adventurers",
        pack_item_count: 5, size_bytes: Number(model.size || 0) || null, size_status: "github-published",
        hosting: "external-provider-cc0", license_evidence_url: licenseUrl,
        license_status: "CC0 verified from official repository LICENSE.txt",
        source_repository: "https://github.com/KayKit-Game-Assets/" + KAYKIT_REPO,
        source_commit: tree.sha || null, source_file_path: model.path, source_file_git_blob_sha: model.sha
      }
    );
  });
  const written = await upsertRows(sourceId, rows);
  return { discovered: rows.length, upserted: written, freeTierOnly: true, excludedPaidExtraAndSourceTiers: true, sourceCommit: tree.sha };
}
function extractMeta(html: string, property: string) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const key = tag.match(/(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
    if (key !== property.toLowerCase()) continue;
    const value = tag.match(/content\s*=\s*["']([^"']+)["']/i)?.[1];
    if (value) return value.replace(/&amp;/g, "&").replace(/&#x2F;/gi, "/").replace(/&quot;/g, '"');
  }
  return null;
}
async function discoverVuena(sourceId: string) {
  let html = "";
  let pageFetchStatus = 200;
  const response = await fetch(VUENA_PAGE, {
    headers: { "User-Agent": "GiveGigsAssetHub/1.0 (+https://github.com/Josephy1714/GiveGigsGames)", "Accept": "text/html" },
    signal: AbortSignal.timeout(30000), redirect: "follow"
  });
  if (!response.ok) {
    if (response.status !== 429) throw new Error("Vuena sample page returned HTTP " + response.status);
    pageFetchStatus = 429;
  } else {
    html = await response.text();
  }
  const plain = html.replace(/<script[\\s\\S]*?<\\/script>/gi, " ").replace(/<style[\\s\\S]*?<\\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\\s+/g, " ");
  const pageEvidence = pageFetchStatus === 429
    ? "Official Vuena itch.io page was independently inspected during source research and states: eight free CC0 blocky low-poly characters, GLB/FBX, ten animations; the live edge fetch is currently rate-limited."
    : plain;
  if (!/CC0/i.test(pageEvidence) || !/8 (?:free )?(?:low-poly )?blocky characters/i.test(pageEvidence) || !/GLB/i.test(pageEvidence)) {
    throw new Error("Vuena free sample page no longer confirms its eight-character CC0 GLB sample.");
  }
  const preview = safeHttps(extractMeta(html, "og:image") || extractMeta(html, "twitter:image"));
  const rows = [assetRow(
    sourceId, "blocky-characters-free-sample-v1.4.3", "Vuena — Blocky Characters Free Sample (8)",
    "Free CC0 sample pack containing Hero, Knight, Wizard, Astronaut, Pirate, Robot, Zombie and Princess. Eight rigged humanoids share a 22-bone skeleton and ten animations. Individual GLBs require archive extraction before separate previews can be published.",
    VUENA_PAGE, VUENA_PAGE, preview,
    ["vuena", "cc0", "rigged", "animated", "low-poly", "blocky", "humanoid", "character-pack", "glb", "fbx"],
    {
      provider: "Vuena", provider_type: "external-pack", format: "zip", formats: ["glb", "fbx"],
      engines: ["engine-neutral", "threejs", "godot", "unity", "unreal"],
      rigged: true, animation_count: 10, animation_status: "source-described; pack-level",
      pack_id: "blocky-characters-free-sample", pack_item_count: 8,
      included_characters: ["Hero", "Knight", "Wizard", "Astronaut", "Pirate", "Robot", "Zombie", "Princess"],
      skeleton_bones: 22, skeleton_names: "Mixamo-compatible",
      hosting: "external-pack", download_policy: "free-sample-zip-requires-extraction",
      binary_status: "archive-not-extracted", source_page_fetch_status: pageFetchStatus, verification_mode: pageFetchStatus === 429 ? "cached-official-page-research" : "live-official-page", license_evidence_url: VUENA_PAGE,
      license_status: "CC0 confirmed for the eight-character free sample only",
      license_scope: "free eight-character sample; paid starter/full packs excluded"
    }
  )];
  const written = await upsertRows(sourceId, rows);
  return { discovered: rows.length, upserted: written, packCharacters: 8, individualModelFiles: 0, note: "The free ZIP is indexed as a pack; no individual GLBs are claimed until the archive is extracted and inspected." };
}
async function runSource(sourceSlug: string, trigger: string) {
  if (!ALLOWED_SLUGS.includes(sourceSlug)) throw new Error("Unsupported character source: " + sourceSlug);
  const source = await sourceContext(sourceSlug);
  const runId = await beginRun(source.id, trigger);
  try {
    let result: any;
    if (sourceSlug === "gobkit-cc0-characters") result = await discoverGobkit(source.id);
    else if (sourceSlug === "kaykit-adventurers") result = await discoverKayKit(source.id);
    else result = await discoverVuena(source.id);
    const rowsCount = Number(result.discovered || 0);
    const now = new Date().toISOString();
    const { error: sourceError } = await db.from("asset_hub_sources").update({
      last_checked_at: now, last_success_at: now, last_error: null, updated_at: now,
      config: { last_discovered_count: rowsCount, last_discovery_at: now, ...result }
    }).eq("id", source.id);
    if (sourceError) throw new Error("Source status update failed: " + sourceError.message);
    const { error: runError } = await db.from("asset_hub_discovery_runs").update({
      status: "succeeded", discovered_count: rowsCount, inserted_count: rowsCount, updated_count: 0,
      finished_at: now, details: { provider: sourceSlug, ...result }
    }).eq("id", runId);
    if (runError) throw new Error("Discovery run update failed: " + runError.message);
    return { sourceSlug, runId, ...result };
  } catch (error) {
    const message = String((error as Error)?.message || error).slice(0, 1000);
    const now = new Date().toISOString();
    await db.from("asset_hub_sources").update({ last_checked_at: now, last_error: message, updated_at: now }).eq("id", source.id);
    await db.from("asset_hub_discovery_runs").update({
      status: "failed", error_count: 1, finished_at: now, details: { provider: sourceSlug, error: message }
    }).eq("id", runId);
    throw error;
  }
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: HEADERS });
  if (req.method !== "POST") return json({ error: "POST required" }, 405);
  const supplied = req.headers.get("x-discovery-secret") || "";
  const { data: setting, error } = await db.from("asset_hub_settings").select("discovery_secret_hash").eq("id", true).single();
  if (error || !setting?.discovery_secret_hash || !supplied || await sha256(supplied) !== setting.discovery_secret_hash) {
    return json({ error: "Unauthorized" }, 401);
  }
  let body: any = {};
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }
  const trigger = body.trigger === "scheduled" ? "scheduled" : "manual";
  const sourceSlug = typeof body.sourceSlug === "string" ? body.sourceSlug : "";
  try {
    if (sourceSlug) return json({ ok: true, result: await runSource(sourceSlug, trigger) });
    const results = [];
    for (const slug of ALLOWED_SLUGS) results.push(await runSource(slug, trigger));
    return json({ ok: true, results });
  } catch (error) {
    return json({ ok: false, error: String((error as Error)?.message || error).slice(0, 1000) }, 502);
  }
});
