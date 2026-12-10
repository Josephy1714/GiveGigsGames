import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const HEADERS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type,x-discovery-secret", "Access-Control-Allow-Methods": "POST,OPTIONS", "Content-Type": "application/json; charset=utf-8" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: HEADERS });
const sha256 = async (v: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v))), b => b.toString(16).padStart(2, "0")).join("");
const BASE = "https://raw.githubusercontent.com/openassetsarchive/open-assets/main/";
const CC0 = "https://creativecommons.org/publicdomain/zero/1.0/";
const slug = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const uniq = (v: string[]) => [...new Set(v.filter(Boolean))].slice(0, 32);

async function fetchJson(path: string) {
  const response = await fetch(BASE + path, { headers: { "User-Agent": "GiveGigsAssetHub/1.0 (+https://github.com/Josephy1714/GiveGigsGames)", "Accept": "application/json" }, signal: AbortSignal.timeout(90000) });
  if (!response.ok) throw new Error("Open Assets Archive request failed: " + response.status + " for " + path);
  return await response.json();
}
function perspectiveOf(tags: string[], text: string) {
  const s = (tags.join(" ") + " " + text).toLowerCase();
  if (/side.?scroller|platformer|side.?view|side.?scroll/.test(s)) return "side-scroller";
  if (/isometric|iso-view/.test(s)) return "isometric";
  if (/top.?down|overhead|bird.?view/.test(s)) return "top-down";
  if (/front.?view|side.?view/.test(s)) return "side-view";
  return "unspecified";
}
function styleOf(tags: string[], text: string) {
  const s = (tags.join(" ") + " " + text).toLowerCase();
  const out: string[] = [];
  if (/pixel|8.?bit|16.?bit|retro/.test(s)) out.push("pixel-art");
  if (/anime|manga/.test(s)) out.push("anime");
  if (/silhouette|shadow|monochrome|1.?bit/.test(s)) out.push("silhouette", "shadow-warrior");
  if (/hand.?drawn|illustrat/.test(s)) out.push("hand-drawn");
  if (/cartoon|stylized|stylised/.test(s)) out.push("stylized");
  if (/realistic|realism/.test(s)) out.push("realistic");
  if (/low.?poly/.test(s)) out.push("low-poly");
  return uniq(out.length ? out : ["unclassified"]);
}
function classify(asset: any, pack: any) {
  const name = String(asset.name || ""), text = (name + " " + (asset.description || "") + " " + (pack?.name || "") + " " + (asset.tags || []).join(" ")).toLowerCase();
  const kind = String(asset.kind || "");
  if (/ninja|assassin|samurai|shinobi|ronin|shadow warrior/.test(text)) return "characters";
  if (/zombie|skeleton|undead|demon|monster|creature|beast|ghost|dragon/.test(text)) return "creatures";
  if (/character|hero|villain|npc|player|warrior|human|person|fighter|knight/.test(text) && kind !== "tileset") return "characters";
  if (kind === "tileset") return "environments";
  if (/background|environment|landscape|forest|dungeon|castle|platformer level/.test(text)) return "environments";
  return "props";
}
async function upsert(rows: any[]) {
  let count = 0;
  for (let i = 0; i < rows.length; i += 100) {
    const { error } = await db.from("asset_hub_assets").upsert(rows.slice(i, i + 100), { onConflict: "source_id,source_asset_id" });
    if (error) throw new Error("Open Assets Archive upsert failed at " + i + ": " + error.message);
    count += Math.min(100, rows.length - i);
  }
  return count;
}
Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: HEADERS });
  if (req.method !== "POST") return json({ error: "POST required" }, 405);
  const supplied = req.headers.get("x-discovery-secret") || "";
  const { data: setting, error: settingError } = await db.from("asset_hub_settings").select("discovery_secret_hash").eq("id", true).single();
  if (settingError || !setting?.discovery_secret_hash || !supplied || await sha256(supplied) !== setting.discovery_secret_hash) return json({ error: "Unauthorized" }, 401);
  let trigger = "manual"; try { if ((await req.json())?.trigger === "scheduled") trigger = "scheduled"; } catch {}
  const now = new Date().toISOString();
  const { data: source, error: sourceError } = await db.from("asset_hub_sources").select("id,enabled").eq("slug", "open-assets-archive").single();
  if (sourceError || !source?.enabled) return json({ error: "Open Assets Archive source is missing or disabled." }, 409);
  try {
    const [assets, packs, manifest] = await Promise.all([fetchJson("all-assets.json"), fetchJson("packs.json"), fetchJson("manifest.json")]);
    if (!Array.isArray(assets) || !Array.isArray(packs) || !manifest?.counts?.assets) throw new Error("Archive catalogue shape is invalid.");
    const packById = new Map(packs.map((p: any) => [String(p.id), p]));
    const rows: any[] = [];
    let non2d = 0, nonCc0 = 0, missingPack = 0;
    for (const asset of assets) {
      const kind = String(asset.kind || "");
      if (!["sprite", "sprite-sheet", "tileset"].includes(kind)) { non2d++; continue; }
      const pack: any = packById.get(String(asset.packId));
      if (!pack) { missingPack++; continue; }
      if (String(asset.license || "").toUpperCase() !== "CC0" || String(pack.license || "").toUpperCase() !== "CC0") { nonCc0++; continue; }
      const publicUrl = typeof asset.publicUrl === "string" ? asset.publicUrl : "";
      if (!publicUrl.startsWith(BASE + "assets/")) continue;
      const name = String(asset.name || asset.id || "Unnamed 2D asset").slice(0, 240);
      const description = String(asset.description || pack.description || "").slice(0, 1500);
      const tags = uniq(["open-assets-archive", "cc0", "2d", kind, ...styleOf(asset.tags || [], name + " " + description), ...((asset.tags || []).map((t: string) => slug(String(t)))), ...((asset.aliases || []).map((t: string) => slug(String(t))))]);
      const category = classify(asset, pack);
      const perspective = perspectiveOf(asset.tags || [], name + " " + description + " " + pack.description);
      const format = String(asset.format || "").toLowerCase();
      const preview = typeof asset.preview?.publicUrl === "string" ? asset.preview.publicUrl : null;
      const sourceUrl = String(asset.sourceUrl || pack.sourceUrl || "");
      rows.push({
        source_id: source.id, source_asset_id: "oaa-" + String(asset.id), name, description,
        category, media_type: "2d", tags, preview_url: preview || publicUrl, source_url: sourceUrl,
        download_url: publicUrl, license_name: "CC0 1.0", license_url: CC0,
        attribution_required: false, attribution_text: String(pack.creator || "Original creator") + " (CC0; optional credit)",
        redistribution_allowed: true, availability_status: "active",
        metadata: {
          provider: "Open Assets Archive", provider_asset_id: asset.id, pack_id: asset.packId, pack_name: pack.name,
          creator: pack.creator || null, kind, asset_kind: kind, format, formats: [format].filter(Boolean),
          art_style: styleOf(asset.tags || [], name + " " + description), perspective,
          image_width: asset.imageWidth || null, image_height: asset.imageHeight || null,
          frame_count: asset.frameCount || null, animated: asset.animated === true,
          animation_count: asset.animationCount || 0, animations: asset.animations || [],
          file_url: publicUrl, preview_image_url: preview || publicUrl, archive_manifest_generated_at: manifest.generatedAt,
          archive_license: "CC0", license_evidence_url: sourceUrl || "https://github.com/openassetsarchive/open-assets",
          engines: ["engine-neutral", "godot", "unity", "unreal", "phaser", "threejs"],
          hosting: "external-cc0-archive", integration_status: "not_integrated"
        },
        last_seen_at: now, last_verified_at: now, updated_at: now
      });
    }
    if (assets.length < 1000) throw new Error("Archive scan unexpectedly small (" + assets.length + "); refusing incomplete import.");
    const upserted = await upsert(rows);
    // Queue acquisition for actual multi-frame character sheets; never bulk-download individual pose PNGs as if they were complete characters.
    const { data: characterAssets, error: characterError } = await db.from("asset_hub_assets")
      .select("id,metadata,download_status")
      .eq("source_id", source.id).eq("category", "characters").eq("media_type", "2d");
    if (characterError) throw new Error("Could not prepare character-sheet acquisition queue: " + characterError.message);
    const candidates = (characterAssets || []).filter((a: any) =>
      a.download_status !== "hosted" &&
      a.metadata?.asset_kind === "sprite-sheet" &&
      Number(a.metadata?.frame_count || 0) > 1
    );
    const { data: previousTasks, error: taskError } = await db.from("asset_hub_tasks")
      .select("status,payload").eq("task_type", "asset_acquisition");
    if (taskError) throw new Error("Could not inspect existing acquisition tasks: " + taskError.message);
    const existingIds = new Set((previousTasks || [])
      .filter((t: any) => ["queued", "running", "succeeded"].includes(t.status))
      .map((t: any) => String(t.payload?.assetId || "")));
    const toQueue = candidates.filter((a: any) => !existingIds.has(a.id));
    let acquisitionTasksQueued = 0;
    for (let i = 0; i < toQueue.length; i += 50) {
      const taskRows = toQueue.slice(i, i + 50).map((a: any) => ({
        task_type: "asset_acquisition",
        payload: { assetId: a.id, provider: "open-assets-archive" },
        priority: 20,
        max_attempts: 3
      }));
      const { error: queueError } = await db.from("asset_hub_tasks").insert(taskRows);
      if (queueError) throw new Error("Could not queue character-sheet acquisitions: " + queueError.message);
      acquisitionTasksQueued += taskRows.length;
    }
    await db.from("asset_hub_sources").update({
      last_checked_at: now, last_success_at: now, last_error: null,
      config: { catalog: "all-assets.json", packs: "packs.json", manifest: "manifest.json", archive_assets: assets.length, two_d_cc0_records: rows.length, character_sheet_acquisition_tasks_queued: acquisitionTasksQueued, skipped_non_2d: non2d, skipped_non_cc0: nonCc0, skipped_missing_pack: missingPack, archive_generated_at: manifest.generatedAt, license_gate: "asset and pack must both declare CC0", poll_interval_hours: 24 }
    }).eq("id", source.id);
    return json({ ok: true, trigger, source: "open-assets-archive", archiveAssetsScanned: assets.length, twoDCc0Discovered: rows.length, recordsUpserted: upserted, characterSheetAcquisitionTasksQueued: acquisitionTasksQueued, skippedNon2D: non2d, skippedNonCC0: nonCc0, skippedMissingPack: missingPack, archiveGeneratedAt: manifest.generatedAt, scannedAt: now });
  } catch (error) {
    const message = String((error as Error)?.message || error).slice(0, 1000);
    await db.from("asset_hub_sources").update({ last_checked_at: now, last_error: message }).eq("id", source.id);
    return json({ ok: false, error: message, trigger }, 502);
  }
});
