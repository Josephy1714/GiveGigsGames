import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const AGENT_SECRET = Deno.env.get("ASSET_HUB_AGENT_SECRET") ?? "";
const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-discovery-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
  "Content-Type": "application/json; charset=utf-8",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
const sha256 = async (value: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))), b => b.toString(16).padStart(2, "0")).join("");

function sameSecret(a: string, b: string) {
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}
function clean(value: unknown, max = 120): string {
  return typeof value === "string" ? value.trim().slice(0, max).replace(/[%,_(),]/g, " ").replace(/\s+/g, " ") : "";
}
function int(value: unknown, fallback: number, min: number, max: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.floor(n))) : fallback;
}
async function agentAuth(req: Request) {
  const supplied = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  return !!AGENT_SECRET && sameSecret(supplied, AGENT_SECRET);
}
async function workerAuth(req: Request) {
  const supplied = req.headers.get("x-discovery-secret") ?? "";
  if (!supplied) return false;
  const { data, error } = await db.from("asset_hub_settings").select("discovery_secret_hash").eq("id", true).single();
  return !error && !!data?.discovery_secret_hash && sameSecret(await sha256(supplied), data.discovery_secret_hash);
}
async function event(taskId: string, type: string, message: string, details: Record<string, unknown> = {}) {
  const { error } = await db.from("asset_hub_task_events").insert({ task_id: taskId, event_type: type, message, details });
  if (error) console.error("Task event write failed:", error.message);
}
const discoveryFunctions: Record<string, string> = {
  "poly-haven": "asset-discovery",
  "wikimedia-commons": "asset-discovery-wikimedia",
  "kenney-cc0-3d": "asset-discovery-kenney",
  "kenney-audio": "asset-discovery-kenney",
  "ambientcg": "asset-discovery-ambientcg",
  "quaternius-verified-packs": "asset-discovery-quaternius",
  "open-assets-archive": "asset-discovery-open-assets",
  "gobkit-cc0-characters": "asset-discovery-game-characters",
  "kaykit-adventurers": "asset-discovery-game-characters",
  "vuena-free-characters": "asset-discovery-game-characters",
};
const CATEGORY_RULES: Array<[string, RegExp]> = [
  ["characters", /character|human|realistic|npc|player|avatar|person|people|humanlike/i],
  ["zombies", /zombie|undead|infected/i],
  ["animation", /animation|rig|retarget|walk cycle|run cycle|locomotion|motion capture/i],
  ["vehicles", /vehicle|car|truck|bus|motorcycle|traffic|ambulance|drivable/i],
  ["roads", /road|highway|street|interchange|bridge|junction|sidewalk/i],
  ["buildings", /building|city|urban|house|skyscraper|architecture/i],
  ["environments", /environment|city|urban|terrain|world|level|map|landscape|forest|modular/i],
  ["materials", /material|texture|pbr|surface|decal/i],
  ["audio", /audio|sound|music|sfx|footstep|ambience/i],
  ["props", /prop|object|furniture|weapon|decoration/i],
];
const ASSET_FIELDS = "id,source_asset_id,name,description,category,media_type,tags,preview_url,source_url,license_name,license_url,attribution_required,redistribution_allowed,download_status,metadata,last_seen_at,last_verified_at";

async function searchAssets(payload: Record<string, unknown>) {
  const q = clean(payload.q ?? payload.query, 100);
  const category = clean(payload.category, 60).toLowerCase();
  const mediaType = clean(payload.mediaType, 30).toLowerCase();
  const limit = int(payload.limit, 20, 1, 50);
  let query = db.from("asset_hub_assets").select(ASSET_FIELDS, { count: "exact" }).eq("availability_status", "active");
  if (category) query = query.eq("category", category);
  if (mediaType) query = query.eq("media_type", mediaType === "vfx" ? "hdri" : mediaType);
  if (payload.redistributableOnly === true) query = query.eq("redistribution_allowed", true);
  if (q) query = query.or("name.ilike.%" + q + "%,description.ilike.%" + q + "%,source_asset_id.ilike.%" + q + "%");
  const { data, error, count } = await query.order("last_seen_at", { ascending: false }).limit(limit);
  if (error) throw new Error("Asset search failed: " + error.message);
  return { query: { q, category: category || null, mediaType: mediaType || null, limit }, totalMatchingRecords: count ?? 0, returned: data?.length ?? 0, assets: data ?? [] };
}

async function objectivePlan(payload: Record<string, unknown>) {
  const objective = clean(payload.objective, 2000);
  if (!objective) throw new Error("An objective is required.");
  const categories = CATEGORY_RULES.filter(([, pattern]) => pattern.test(objective)).map(([category]) => category);
  const selected = [...new Set(categories.length ? categories : ["characters", "environments", "vehicles", "props"])];
  const tokens = objective.toLowerCase().match(/[a-z0-9]{4,}/g) ?? [];
  const stop = new Set(["find","build","make","create","need","with","that","this","from","into","game","asset","assets","high","quality","realistic","suitable","support","using","project","human","humans","character","characters","locomotion","animation","animations","zombie","zombies","modular","city","third","person","action","npc","player","avatar"]);
  const terms = [...new Set(tokens.filter(token => !stop.has(token)))].slice(0, 8);
  const searches = await Promise.all(selected.map(async category => {
    const { data, error } = await db.from("asset_hub_assets").select(ASSET_FIELDS)
      .eq("availability_status", "active").eq("category", category)
      .order("last_seen_at", { ascending: false }).limit(30);
    if (error) throw new Error("Objective search failed for " + category + ": " + error.message);
    const ranked = (data ?? []).map(asset => {
      const haystack = [asset.name, asset.description, ...(asset.tags ?? [])].join(" ").toLowerCase();
      const relevanceScore = terms.reduce((score, term) => score + (haystack.includes(term) ? 1 : 0), 0);
      return { ...asset, relevanceScore };
    }).sort((a, b) => b.relevanceScore - a.relevanceScore || String(b.last_seen_at).localeCompare(String(a.last_seen_at)));
    return { category, candidateCount: ranked.length, candidates: ranked.slice(0, 10) };
  }));
  const { data: sources, error: sourceError } = await db.from("asset_hub_sources")
    .select("slug,name,adapter,enabled,poll_interval_hours,last_success_at,last_error")
    .eq("enabled", true).order("name");
  if (sourceError) throw new Error("Could not inspect source health: " + sourceError.message);
  const now = Date.now();
  const dueSources = (sources ?? []).filter(source => !source.last_success_at ||
    now - new Date(source.last_success_at).getTime() >= source.poll_interval_hours * 3600000)
    .map(source => ({ slug: source.slug, name: source.name, lastSuccessAt: source.last_success_at, lastError: source.last_error }));
  const candidateCount = searches.reduce((sum, item) => sum + item.candidates.length, 0);
  return {
    objective,
    planningMode: "deterministic-catalogue-planner",
    categories: selected,
    terms,
    candidateCount,
    searches,
    sourceRefreshCandidates: dueSources,
    warnings: [
      "This planner searches existing catalogue metadata; it does not claim that external files are hosted or validated.",
      "Visual quality, skeleton compatibility, file integrity and game-engine integration require file-level validation.",
      "No external AI model is called and no paid model usage is incurred."
    ],
    recommendedNextActions: [
      "Resolve the strongest candidate records and inspect exact licence evidence.",
      "Acquire only permitted files.",
      "Validate the actual model, dependencies, rig and target-engine import.",
      "Create an integration task only after the target project is inspected."
    ]
  };
}


async function acquireOpenAssets2d(payload: Record<string, unknown>) {
  const assetId = clean(payload.assetId, 50);
  if (!/^[0-9a-f-]{36}$/i.test(assetId)) throw new Error("A valid assetId UUID is required.");
  const { data: asset, error: assetError } = await db.from("asset_hub_assets")
    .select("id,name,category,media_type,source_url,license_name,license_url,redistribution_allowed,attribution_required,attribution_text,availability_status,metadata,storage_bucket,storage_path,file_size_bytes,sha256,download_status")
    .eq("id", assetId).maybeSingle();
  if (assetError || !asset) throw new Error("Asset record not found.");
  if (asset.availability_status !== "active") throw new Error("Unavailable assets cannot be acquired.");
  if (asset.download_status === "hosted" && asset.storage_bucket && asset.storage_path) {
    const { data } = db.storage.from(asset.storage_bucket).getPublicUrl(asset.storage_path);
    return { assetId, alreadyHosted: true, storageBucket: asset.storage_bucket, storagePath: asset.storage_path, publicUrl: data.publicUrl, sha256: asset.sha256, bytes: asset.file_size_bytes };
  }
  const metadata = (asset.metadata ?? {}) as Record<string, unknown>;
  if (asset.media_type !== "2d" || metadata.provider !== "Open Assets Archive" ||
      asset.redistribution_allowed !== true || asset.license_name !== "CC0 1.0" ||
      metadata.archive_license !== "CC0" || !asset.license_url) {
    throw new Error("2D acquisition blocked: only Open Assets Archive records with explicit CC0 asset and pack metadata are eligible.");
  }
  const directUrl = typeof metadata.file_url === "string" ? metadata.file_url : "";
  let url: URL;
  try { url = new URL(directUrl); } catch { throw new Error("No valid direct image URL is recorded."); }
  if (url.protocol !== "https:" || url.hostname !== "raw.githubusercontent.com" ||
      !url.pathname.startsWith("/openassetsarchive/open-assets/main/assets/")) {
    throw new Error("2D acquisition blocked: source host or path is not on the approved Open Assets Archive allowlist.");
  }
  const filename = decodeURIComponent(url.pathname.split("/").pop() || "").replace(/[^a-zA-Z0-9._-]/g, "_");
  if (!filename || !filename.toLowerCase().endsWith(".png") || String(metadata.format).toLowerCase() !== "png") {
    throw new Error("The first 2D acquisition adapter accepts PNG sprite, sprite-sheet and tileset files only.");
  }
  const { data: config, error: configError } = await db.from("asset_hub_library_config")
    .select("storage_bucket_id,current_plan_storage_quota_bytes,max_upload_bytes").eq("id", true).single();
  if (configError || !config) throw new Error("Asset library storage configuration is unavailable.");
  const bucket = String(config.storage_bucket_id || "givegigs-assets");
  const quotaBytes = Number(config.current_plan_storage_quota_bytes);
  const maxUploadBytes = Number(config.max_upload_bytes);
  if (!Number.isFinite(quotaBytes) || quotaBytes <= 0 || !Number.isFinite(maxUploadBytes) || maxUploadBytes <= 0) throw new Error("Storage quota configuration is invalid.");
  const { data: usageRows, error: usageError } = await db.rpc("asset_hub_storage_usage", { p_bucket_id: bucket });
  if (usageError) throw new Error("Could not verify storage usage: " + usageError.message);
  const usage = Array.isArray(usageRows) ? usageRows[0] : usageRows;
  if (Number(usage?.total_bytes ?? 0) >= quotaBytes) throw new Error("Acquisition blocked: storage quota is already full.");
  const now = new Date().toISOString();
  await db.from("asset_hub_assets").update({ download_status: "downloading", updated_at: now }).eq("id", assetId);
  try {
    const response = await fetch(url.toString(), {
      headers: { "User-Agent": "GiveGigsAssetHub/1.0", "Accept": "image/png,application/octet-stream" },
      signal: AbortSignal.timeout(60000), redirect: "follow"
    });
    if (!response.ok) throw new Error("Source image request failed with HTTP " + response.status);
    const finalUrl = new URL(response.url || url.toString());
    if (finalUrl.protocol !== "https:" || finalUrl.hostname !== "raw.githubusercontent.com" ||
        !finalUrl.pathname.startsWith("/openassetsarchive/open-assets/")) throw new Error("Image redirect left the approved archive host.");
    const declaredSize = Number(response.headers.get("content-length") || 0);
    if (declaredSize > maxUploadBytes) throw new Error("Image exceeds the configured per-file upload limit.");
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!bytes.length || bytes.length > maxUploadBytes || bytes.length < 24) throw new Error("Downloaded PNG is empty, too small or exceeds the per-file limit.");
    const signature = [137,80,78,71,13,10,26,10];
    if (!signature.every((value, index) => bytes[index] === value)) throw new Error("Downloaded image failed PNG signature validation.");
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const width = view.getUint32(16, false), height = view.getUint32(20, false);
    if (!width || !height || width > 32768 || height > 32768) throw new Error("PNG dimensions are invalid or exceed safety bounds.");
    const expectedWidth = Number(metadata.image_width || 0), expectedHeight = Number(metadata.image_height || 0);
    if ((expectedWidth && expectedWidth !== width) || (expectedHeight && expectedHeight !== height)) throw new Error("PNG dimensions do not match the discovered catalogue metadata.");
    const sha = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), b => b.toString(16).padStart(2, "0")).join("");
    const { data: latestUsageRows, error: latestUsageError } = await db.rpc("asset_hub_storage_usage", { p_bucket_id: bucket });
    if (latestUsageError) throw new Error("Could not recheck storage quota: " + latestUsageError.message);
    const latestUsage = Array.isArray(latestUsageRows) ? latestUsageRows[0] : latestUsageRows;
    if (Number(latestUsage?.total_bytes ?? 0) + bytes.length > quotaBytes) throw new Error("Current storage quota would be exceeded by this image.");
    const storagePath = "assets/" + assetId + "/" + filename;
    const { error: uploadError } = await db.storage.from(bucket).upload(storagePath, bytes, { contentType: "image/png", cacheControl: "3600", upsert: false });
    if (uploadError) throw new Error("Storage upload failed: " + uploadError.message);
    const acquiredAt = new Date().toISOString();
    const acquisition = {
      status: "hosted", acquiredAt, sourceFileUrl: directUrl, sourcePageUrl: asset.source_url,
      licenseEvidenceUrl: metadata.license_evidence_url || asset.source_url, licenseName: asset.license_name,
      validatedFormat: "png", validation: { pngSignature: true, dimensionsValid: true, width, height },
      fileSizeBytes: bytes.length, sha256: sha
    };
    const { error: updateError } = await db.from("asset_hub_assets").update({
      storage_bucket: bucket, storage_path: storagePath, file_size_bytes: bytes.length, sha256: sha,
      download_status: "hosted", metadata: { ...metadata, acquisition }, updated_at: acquiredAt
    }).eq("id", assetId);
    if (updateError) {
      await db.storage.from(bucket).remove([storagePath]);
      throw new Error("Asset metadata update failed; uploaded object was rolled back: " + updateError.message);
    }
    const { data: publicData } = db.storage.from(bucket).getPublicUrl(storagePath);
    return {
      assetId, name: asset.name, hosted: true, storageBucket: bucket, storagePath,
      publicUrl: publicData.publicUrl, bytes: bytes.length, sha256: sha, format: "png",
      dimensions: { width, height }, kind: metadata.asset_kind, frameCount: metadata.frame_count || null,
      animations: metadata.animations || [],
      license: { name: asset.license_name, url: asset.license_url, redistributionVerified: true, attributionRequired: asset.attribution_required, attributionText: asset.attribution_text },
      source: { url: asset.source_url, directFileUrl: directUrl, licenseEvidenceUrl: metadata.license_evidence_url || asset.source_url },
      note: "PNG signature and dimensions were validated. Sprite frame slicing, animation reconstruction and in-engine playback are not yet validated."
    };
  } catch (error) {
    const message = String((error as Error)?.message || error).slice(0, 1000);
    await db.from("asset_hub_assets").update({
      download_status: "failed",
      metadata: { ...metadata, acquisition: { status: "failed", failedAt: new Date().toISOString(), error: message } },
      updated_at: new Date().toISOString()
    }).eq("id", assetId);
    throw error;
  }
}

async function acquireSingleGlb(payload: Record<string, unknown>) {
  const assetId = clean(payload.assetId, 50);
  if (!/^[0-9a-f-]{36}$/i.test(assetId)) throw new Error("A valid assetId UUID is required.");
  const { data: asset, error: assetError } = await db.from("asset_hub_assets")
    .select("id,name,category,media_type,source_url,license_name,license_url,redistribution_allowed,attribution_required,attribution_text,availability_status,metadata,storage_bucket,storage_path,file_size_bytes,sha256,download_status")
    .eq("id", assetId).maybeSingle();
  if (assetError || !asset) throw new Error("Asset record not found.");
  if (asset.availability_status !== "active") throw new Error("Unavailable assets cannot be acquired.");
  if (asset.download_status === "hosted" && asset.storage_bucket && asset.storage_path) {
    const { data } = db.storage.from(asset.storage_bucket).getPublicUrl(asset.storage_path);
    return { assetId, alreadyHosted: true, storageBucket: asset.storage_bucket, storagePath: asset.storage_path, publicUrl: data.publicUrl, sha256: asset.sha256, bytes: asset.file_size_bytes };
  }
  if (asset.redistribution_allowed !== true || asset.license_name !== "CC0 1.0" || !asset.license_url) {
    throw new Error("Acquisition blocked: only records explicitly marked redistribution-verified CC0 1.0 are eligible for this importer.");
  }
  if (!asset.source_url || !asset.source_url.startsWith("https://kenney.nl/assets/")) {
    throw new Error("Acquisition blocked: this first importer is restricted to official Kenney source records.");
  }
  const metadata = (asset.metadata ?? {}) as Record<string, unknown>;
  const evidenceUrl = clean(metadata.license_evidence_url, 500);
  if (!evidenceUrl.startsWith("https://kenney.nl/assets/")) throw new Error("Official source licence evidence URL is missing.");
  const directUrl = typeof metadata.file_url === "string" ? metadata.file_url : "";
  let url: URL;
  try { url = new URL(directUrl); } catch { throw new Error("No valid direct file URL is recorded for this asset."); }
  if (url.protocol !== "https:" || url.hostname !== "raw.githubusercontent.com" ||
      !url.pathname.startsWith("/Hidencod/tge-assets/main/packs/")) {
    throw new Error("Acquisition blocked: direct file host or repository path is not on the approved Kenney CC0 mirror allowlist.");
  }
  const filename = decodeURIComponent(url.pathname.split("/").pop() || "").replace(/[^a-zA-Z0-9._-]/g, "_");
  if (!filename || filename.toLowerCase().endsWith(".glb") === false) {
    throw new Error("The first acquisition adapter accepts single-file GLB assets only.");
  }
  const expectedSize = Number(metadata.size_bytes);
  if (!Number.isFinite(expectedSize) || expectedSize <= 0) throw new Error("A verified positive file size is required before acquisition.");
  const { data: config, error: configError } = await db.from("asset_hub_library_config")
    .select("storage_bucket_id,current_plan_storage_quota_bytes,max_upload_bytes").eq("id", true).single();
  if (configError || !config) throw new Error("Asset library storage configuration is unavailable.");
  const bucket = String(config.storage_bucket_id || "givegigs-assets");
  const quotaBytes = Number(config.current_plan_storage_quota_bytes);
  const maxUploadBytes = Number(config.max_upload_bytes);
  if (!Number.isFinite(quotaBytes) || quotaBytes <= 0 || !Number.isFinite(maxUploadBytes) || maxUploadBytes <= 0) {
    throw new Error("Storage quota configuration is invalid.");
  }
  if (expectedSize > maxUploadBytes) throw new Error("Asset exceeds the configured per-file upload limit.");
  const { data: usageRows, error: usageError } = await db.rpc("asset_hub_storage_usage", { p_bucket_id: bucket });
  if (usageError) throw new Error("Could not verify storage usage: " + usageError.message);
  const usage = Array.isArray(usageRows) ? usageRows[0] : usageRows;
  const usedBytes = Number(usage?.total_bytes ?? 0);
  if (!Number.isFinite(usedBytes) || usedBytes + expectedSize > quotaBytes) {
    throw new Error("Acquisition blocked by the current Supabase storage quota. No plan upgrade or extra spend will be initiated.");
  }

  const now = new Date().toISOString();
  await db.from("asset_hub_assets").update({ download_status: "downloading", updated_at: now }).eq("id", assetId);
  try {
    const response = await fetch(url.toString(), {
      headers: { "User-Agent": "GiveGigsAssetHub/1.0", "Accept": "model/gltf-binary,application/octet-stream" },
      signal: AbortSignal.timeout(60000),
      redirect: "follow"
    });
    if (!response.ok) throw new Error("Source file request failed with HTTP " + response.status);
    const finalUrl = new URL(response.url || url.toString());
    if (finalUrl.protocol !== "https:" || finalUrl.hostname !== "raw.githubusercontent.com") throw new Error("File redirect left the approved host.");
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!bytes.length || bytes.length > maxUploadBytes) throw new Error("Downloaded file is empty or exceeds the configured upload limit.");
    if (bytes.length < 20) throw new Error("GLB file is too small to be valid.");
    const magic = new TextDecoder().decode(bytes.subarray(0, 4));
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const version = view.getUint32(4, true);
    const declaredLength = view.getUint32(8, true);
    if (magic !== "glTF" || version !== 2 || declaredLength !== bytes.length) {
      throw new Error("Downloaded file failed GLB v2 signature, version or declared-length validation.");
    }
    const sha = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), b => b.toString(16).padStart(2, "0")).join("");
    const { data: latestUsageRows, error: latestUsageError } = await db.rpc("asset_hub_storage_usage", { p_bucket_id: bucket });
    if (latestUsageError) throw new Error("Could not recheck storage quota: " + latestUsageError.message);
    const latestUsage = Array.isArray(latestUsageRows) ? latestUsageRows[0] : latestUsageRows;
    const latestUsedBytes = Number(latestUsage?.total_bytes ?? 0);
    if (latestUsedBytes + bytes.length > quotaBytes) throw new Error("Current storage quota would be exceeded by this file.");

    const storagePath = "assets/" + assetId + "/" + filename;
    const { error: uploadError } = await db.storage.from(bucket).upload(storagePath, bytes, {
      contentType: "model/gltf-binary",
      cacheControl: "3600",
      upsert: false
    });
    if (uploadError) throw new Error("Storage upload failed: " + uploadError.message);
    const acquiredAt = new Date().toISOString();
    const acquisition = {
      status: "hosted",
      acquiredAt,
      sourceFileUrl: directUrl,
      sourcePageUrl: asset.source_url,
      licenseEvidenceUrl: evidenceUrl,
      licenseName: asset.license_name,
      validatedFormat: "glb",
      validation: { glbMagic: true, glbVersion: version, declaredLengthMatches: true },
      fileSizeBytes: bytes.length,
      sha256: sha
    };
    const updatedMetadata = { ...metadata, acquisition };
    const { error: updateError } = await db.from("asset_hub_assets").update({
      storage_bucket: bucket,
      storage_path: storagePath,
      file_size_bytes: bytes.length,
      sha256: sha,
      download_status: "hosted",
      metadata: updatedMetadata,
      updated_at: acquiredAt
    }).eq("id", assetId);
    if (updateError) {
      await db.storage.from(bucket).remove([storagePath]);
      throw new Error("Asset metadata update failed; uploaded object was rolled back: " + updateError.message);
    }
    const { data: publicData } = db.storage.from(bucket).getPublicUrl(storagePath);
    return {
      assetId,
      name: asset.name,
      hosted: true,
      storageBucket: bucket,
      storagePath,
      publicUrl: publicData.publicUrl,
      bytes: bytes.length,
      sha256: sha,
      format: "glb",
      validation: acquisition.validation,
      license: { name: asset.license_name, url: asset.license_url, redistributionVerified: true, attributionRequired: asset.attribution_required, attributionText: asset.attribution_text },
      source: { url: asset.source_url, directFileUrl: directUrl, licenseEvidenceUrl: evidenceUrl },
      note: "The GLB binary was signature-checked and stored. Mesh quality, materials, skeletons, animations and target-engine compatibility have not yet been validated."
    };
  } catch (error) {
    const message = String((error as Error)?.message || error).slice(0, 1000);
    await db.from("asset_hub_assets").update({
      download_status: "failed",
      metadata: { ...metadata, acquisition: { status: "failed", failedAt: new Date().toISOString(), error: message } },
      updated_at: new Date().toISOString()
    }).eq("id", assetId);
    throw error;
  }
}

async function runTask(task: any, discoverySecret: string) {
  const payload = (task.payload ?? {}) as Record<string, unknown>;
  if (task.task_type === "asset_acquisition") return payload.provider === "open-assets-archive" ? await acquireOpenAssets2d(payload) : await acquireSingleGlb(payload);
  if (task.task_type === "asset_search") return await searchAssets(payload);
  if (task.task_type === "objective_plan") return await objectivePlan(payload);
  if (task.task_type === "source_health") {
    const { data, error } = await db.from("asset_hub_sources").select("slug,name,adapter,enabled,poll_interval_hours,last_checked_at,last_success_at,last_error").order("name");
    if (error) throw new Error("Source health query failed: " + error.message);
    const now = Date.now();
    return { sources: (data ?? []).map(source => ({ ...source, due: source.enabled && (!source.last_success_at || now - new Date(source.last_success_at).getTime() >= source.poll_interval_hours * 3600000) })), checkedAt: new Date().toISOString() };
  }
  if (task.task_type === "source_discovery") {
    const slug = clean(payload.sourceSlug, 80);
    const functionName = discoveryFunctions[slug];
    if (!functionName) throw new Error("Unsupported source slug: " + slug);
    if (!discoverySecret) throw new Error("Worker did not receive its discovery credential.");
    const endpoint = SUPABASE_URL.replace(/\/$/, "") + "/functions/v1/" + functionName;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-discovery-secret": discoverySecret },
      body: JSON.stringify({ trigger: "scheduled", sourceSlug: slug }),
      signal: AbortSignal.timeout(95000)
    });
    const body = await response.json().catch(() => ({ error: "Provider returned invalid JSON" }));
    if (!response.ok || body?.ok === false) throw new Error("Provider discovery failed (" + response.status + "): " + String(body?.error || "unknown error").slice(0, 500));
    return { sourceSlug: slug, functionName, httpStatus: response.status, providerResult: body };
  }
  throw new Error("Unsupported task type: " + task.task_type);
}

async function enqueue(body: Record<string, unknown>) {
  const taskType = clean(body.taskType, 40);
  if (!["objective_plan", "asset_search", "source_discovery", "source_health", "asset_acquisition"].includes(taskType)) throw new Error("Unsupported taskType.");
  const payload = body.payload && typeof body.payload === "object" && !Array.isArray(body.payload) ? body.payload as Record<string, unknown> : {};
  if (JSON.stringify(payload).length > 20000) throw new Error("Task payload exceeds 20 KB.");
  if (taskType === "objective_plan" && !clean(payload.objective, 2000)) throw new Error("objective_plan requires payload.objective.");
  if (taskType === "source_discovery" && !discoveryFunctions[clean(payload.sourceSlug, 80)]) throw new Error("source_discovery requires a supported payload.sourceSlug.");
  if (taskType === "asset_acquisition" && !/^[0-9a-f-]{36}$/i.test(clean(payload.assetId, 50))) throw new Error("asset_acquisition requires payload.assetId as a UUID.");
  if (taskType === "asset_search" && !clean(payload.q ?? payload.query, 100) && !clean(payload.category, 60)) throw new Error("asset_search requires a query or category.");
  const key = clean(body.idempotencyKey, 120) || null;
  if (key) {
    const { data: existing, error: lookupError } = await db.from("asset_hub_tasks").select("id,task_type,status,created_at").eq("idempotency_key", key).maybeSingle();
    if (lookupError) throw new Error("Could not check idempotency key: " + lookupError.message);
    if (existing) return { task: existing, deduplicated: true };
  }
  const { data, error } = await db.from("asset_hub_tasks").insert({
    task_type: taskType,
    payload,
    idempotency_key: key,
    priority: int(body.priority, 100, 0, 1000),
    max_attempts: int(body.maxAttempts, 5, 1, 10)
  }).select("id,task_type,status,priority,attempt_count,max_attempts,created_at,run_after").single();
  if (error) {
    if (key && error.code === "23505") {
      const { data: existing } = await db.from("asset_hub_tasks").select("id,task_type,status,created_at").eq("idempotency_key", key).maybeSingle();
      if (existing) return { task: existing, deduplicated: true };
    }
    throw new Error("Task enqueue failed: " + error.message);
  }
  await event(data.id, "queued", "Task accepted and added to the durable queue.", { taskType });
  return { task: data, deduplicated: false };
}

async function processOneTask(discoverySecret: string) {
  const { error: recoveryError } = await db.rpc("requeue_stale_asset_hub_tasks", { p_stale_after: "10 minutes" });
  if (recoveryError) throw new Error("Stale-task recovery failed: " + recoveryError.message);
  const { data, error } = await db.rpc("claim_asset_hub_task", { p_worker_id: "asset-orchestrator" });
  if (error) throw new Error("Could not claim queued task: " + error.message);
  const task = Array.isArray(data) ? data[0] : data;
  if (!task) return { idle: true, message: "No queued tasks are ready." };
  await event(task.id, "started", "Worker claimed task.", { attempt: task.attempt_count, worker: "asset-orchestrator" });
  try {
    const result = await runTask(task, discoverySecret);
    const { error: updateError } = await db.from("asset_hub_tasks").update({
      status: "succeeded", result, error: null, locked_at: null, locked_by: null,
      heartbeat_at: null, finished_at: new Date().toISOString(), updated_at: new Date().toISOString()
    }).eq("id", task.id).eq("status", "running");
    if (updateError) throw new Error("Task result could not be saved: " + updateError.message);
    await event(task.id, "succeeded", "Task completed successfully.", { resultKeys: Object.keys(result ?? {}) });
    return { idle: false, taskId: task.id, status: "succeeded", result };
  } catch (error) {
    const message = String((error as Error)?.message || error).slice(0, 1200);
    const retry = task.attempt_count < task.max_attempts;
    const delaySeconds = Math.min(3600, 30 * (2 ** Math.max(0, task.attempt_count - 1)));
    const now = new Date();
    const update = {
      status: retry ? "queued" : "failed",
      error: message,
      run_after: retry ? new Date(now.getTime() + delaySeconds * 1000).toISOString() : now.toISOString(),
      locked_at: null, locked_by: null, heartbeat_at: null,
      finished_at: retry ? null : now.toISOString(), updated_at: now.toISOString()
    };
    const { error: updateError } = await db.from("asset_hub_tasks").update(update).eq("id", task.id).eq("status", "running");
    if (updateError) console.error("Failed to persist task failure:", updateError.message);
    await event(task.id, retry ? "retry_scheduled" : "failed", message, { attempt: task.attempt_count, retryAfterSeconds: retry ? delaySeconds : null });
    return { idle: false, taskId: task.id, status: retry ? "queued" : "failed", error: message, retryAfterSeconds: retry ? delaySeconds : null };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return json({ error: "POST required" }, 405);
  if (!SUPABASE_URL || !SERVICE_KEY) return json({ error: "Orchestrator is not configured." }, 503);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON body." }, 400); }
  const action = clean(body.action, 30);
  if (action === "work") {
    if (!await workerAuth(req)) return json({ error: "Worker authentication failed." }, 401);
    const { data: control, error: controlError } = await db.from("asset_hub_settings")
      .select("worker_paused,worker_pause_reason").eq("id", true).single();
    if (controlError) return json({ error: "Could not read worker controls." }, 500);
    if (control?.worker_paused) return json({ worker: "asset-orchestrator", paused: true, reason: control.worker_pause_reason || null, message: "Worker is paused; queued tasks remain untouched." });
    const discoverySecret = req.headers.get("x-discovery-secret") ?? "";
    try { return json({ worker: "asset-orchestrator", ...await processOneTask(discoverySecret) }); }
    catch (error) { return json({ error: String((error as Error)?.message || error) }, 500); }
  }
  if (!await agentAuth(req)) return json({ error: "Agent authentication failed." }, 401);
  if (action === "pause" || action === "resume") {
    const paused = action === "pause";
    const reason = clean(body.reason, 300) || null;
    const { data: control, error } = await db.from("asset_hub_settings").update({
      worker_paused: paused,
      worker_paused_at: paused ? new Date().toISOString() : null,
      worker_pause_reason: paused ? reason : null,
      updated_at: new Date().toISOString()
    }).eq("id", true).select("worker_paused,worker_paused_at,worker_pause_reason").single();
    if (error) return json({ error: "Could not update worker controls." }, 500);
    return json({ worker: "asset-orchestrator", ...control });
  }
  if (action === "enqueue") {
    try { return json(await enqueue(body), 202); }
    catch (error) { return json({ error: String((error as Error)?.message || error) }, 400); }
  }
  if (action === "status") {
    const id = clean(body.taskId, 50);
    if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "A valid taskId is required." }, 400);
    const { data: task, error } = await db.from("asset_hub_tasks").select("*").eq("id", id).maybeSingle();
    if (error) return json({ error: "Task lookup failed." }, 500);
    if (!task) return json({ error: "Task not found." }, 404);
    const { data: events, error: eventError } = await db.from("asset_hub_task_events").select("event_type,message,details,created_at").eq("task_id", id).order("created_at", { ascending: true }).limit(100);
    if (eventError) return json({ error: "Task event lookup failed." }, 500);
    return json({ task, events: events ?? [] });
  }
  if (action === "cancel") {
    const id = clean(body.taskId, 50);
    if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "A valid taskId is required." }, 400);
    const { data: task, error } = await db.from("asset_hub_tasks")
      .update({ status: "cancelled", finished_at: new Date().toISOString(), updated_at: new Date().toISOString(), locked_at: null, locked_by: null, heartbeat_at: null })
      .eq("id", id).eq("status", "queued")
      .select("id,task_type,status,finished_at").maybeSingle();
    if (error) return json({ error: "Task cancellation failed." }, 500);
    if (!task) return json({ error: "Only queued tasks can be cancelled; an already-running provider request cannot be force-stopped.", taskId: id }, 409);
    await event(id, "cancelled", "Queued task cancelled by an authorised agent.");
    return json({ task });
  }
  if (action === "retry") {
    const id = clean(body.taskId, 50);
    if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "A valid taskId is required." }, 400);
    const { data: task, error } = await db.from("asset_hub_tasks")
      .update({ status: "queued", attempt_count: 0, error: null, result: null, run_after: new Date().toISOString(), finished_at: null, locked_at: null, locked_by: null, heartbeat_at: null, updated_at: new Date().toISOString() })
      .eq("id", id).eq("status", "failed")
      .select("id,task_type,status,attempt_count,created_at,run_after").maybeSingle();
    if (error) return json({ error: "Task retry failed." }, 500);
    if (!task) return json({ error: "Only failed tasks can be manually retried.", taskId: id }, 409);
    await event(id, "manually_requeued", "Failed task reset and returned to the queue.");
    return json({ task });
  }
  if (action === "list") {
    const status = clean(body.status, 20);
    const limit = int(body.limit, 20, 1, 50);
    let query = db.from("asset_hub_tasks").select("id,task_type,status,priority,attempt_count,max_attempts,error,created_at,updated_at,started_at,finished_at").order("created_at", { ascending: false }).limit(limit);
    if (status && ["queued", "running", "succeeded", "failed", "cancelled"].includes(status)) query = query.eq("status", status);
    const { data, error } = await query;
    if (error) return json({ error: "Task list failed." }, 500);
    return json({ tasks: data ?? [], returned: data?.length ?? 0 });
  }
  return json({ error: "Unknown action. Use enqueue, status, list or work." }, 400);
});
