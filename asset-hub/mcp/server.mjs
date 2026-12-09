import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.env.GIVEGIGS_ASSET_HUB_ROOT || path.resolve(here, ".."));
const workspaceRoot = path.resolve(process.env.GIVEGIGS_AGENT_WORKSPACE || process.cwd());
const catalogPath = path.join(root, "catalog", "assets.json");

function readCatalog() {
  const parsed = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  return Array.isArray(parsed.assets) ? parsed.assets : [];
}

const catalogApi = process.env.GIVEGIGS_ASSET_HUB_CATALOG_API_URL || "";
const orchestratorApi = process.env.GIVEGIGS_ASSET_HUB_ORCHESTRATOR_API_URL || "";
async function liveSearch({ query = "", mediaType, category, format, engine, limit = 20 }) {
  if (!catalogApi) return null;
  const url = new URL(catalogApi);
  if (query) url.searchParams.set("q", query);
  if (mediaType) url.searchParams.set("mediaType", mediaType);
  if (category) url.searchParams.set("category", category);
  url.searchParams.set("limit", String(Math.min(100, Math.max(1, limit))));
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error("Live Asset Hub catalogue returned HTTP " + response.status);
  const data = await response.json();
  let assets = data.assets || [];
  if (format) assets = assets.filter(a => (a.formats || []).some(f => normalise(f) === normalise(format)));
  if (engine) assets = assets.filter(a => (a.engines || []).some(e => normalise(e).includes(normalise(engine))));
  return { ...data, assets };
}
async function liveAsset(id) {
  if (!catalogApi) return null;
  const url = new URL(catalogApi); url.searchParams.set("id", id);
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Asset manifest request returned HTTP " + response.status);
  return response.json();
}
function providerGltf(manifest) {
  for (const resolution of ["1k", "2k", "4k"]) {
    const item = manifest?.gltf?.[resolution]?.gltf;
    if (item?.url) return { resolution, ...item };
  }
  return null;
}
function safeWorkspacePath(relative) {
  if (!relative || typeof relative !== "string" || path.isAbsolute(relative)) throw new Error("Provide a relative destination inside the agent workspace.");
  const workspace = path.resolve(process.env.GIVEGIGS_AGENT_WORKSPACE || process.cwd());
  const resolved = path.resolve(workspace, relative);
  if (resolved !== workspace && !resolved.startsWith(workspace + path.sep)) throw new Error("Destination escapes the configured agent workspace.");
  return { workspace, resolved };
}

function normalise(value) {
  return String(value ?? "").toLowerCase().trim();
}
function safeResolve(relative) {
  if (typeof relative !== "string" || !relative || path.isAbsolute(relative)) return null;
  const resolved = path.resolve(root, relative);
  if (!resolved.startsWith(root + path.sep)) return null;
  if (fs.existsSync(resolved)) {
    const real = fs.realpathSync(resolved);
    if (!real.startsWith(fs.realpathSync(root) + path.sep)) return null;
    return real;
  }
  return resolved;
}
function json(value) {
  return { content: [{ type: "text", text: JSON.stringify(value, null, 2) }] };
}

const server = new McpServer({ name: "givegigs-asset-hub", version: "0.1.0" });

async function callSelectionApi(action, payload, agent = false) {
  const endpoint = process.env.GIVEGIGS_ASSET_HUB_API_URL || "";
  const secret = process.env.GIVEGIGS_ASSET_HUB_AGENT_SECRET || "";
  if (!endpoint) return { error: "Selection API is not configured. Set GIVEGIGS_ASSET_HUB_API_URL." };
  if (agent && !secret) return { error: "Agent API secret is not configured. Set GIVEGIGS_ASSET_HUB_AGENT_SECRET." };
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(agent ? { Authorization: "Bearer " + secret } : {})
    },
    body: JSON.stringify({ action, ...payload })
  });
  const result = await response.json().catch(() => ({ error: "Selection API returned invalid JSON" }));
  if (!response.ok) return { error: result.error || "Selection API request failed", status: response.status, detail: result.detail };
  return result;
}

server.tool(
  "create_asset_selection_session",
  "Create a persistent review session and unique developer approval link for a proposed set of catalogue asset IDs. The developer must approve before these assets are integrated.",
  {
    projectName: z.string().min(1).max(120),
    projectBrief: z.string().min(1).max(2000),
    assetIds: z.array(z.string().min(2).max(120)).min(1).max(100),
    catalogueUrl: z.string().url().optional(),
    expiresInHours: z.number().int().min(1).max(168).default(72)
  },
  async ({ projectName, projectBrief, assetIds, catalogueUrl, expiresInHours }) => {
    const url = catalogueUrl || process.env.GIVEGIGS_ASSET_HUB_CATALOGUE_URL || "";
    if (!url) return json({ error: "Set GIVEGIGS_ASSET_HUB_CATALOGUE_URL or pass catalogueUrl." });
    return json(await callSelectionApi("create", { projectName, projectBrief, assetIds, catalogueUrl: url, expiresInHours }, true));
  }
);

server.tool(
  "get_asset_selection_session",
  "Check a persistent selection session's status. Use the returned approved_asset_ids only after status is approved.",
  { sessionId: z.string().uuid() },
  async ({ sessionId }) => json(await callSelectionApi("agent_status", { sessionId }, true))
);


async function callOrchestrator(action, payload = {}) {
  const secret = process.env.GIVEGIGS_ASSET_HUB_AGENT_SECRET || "";
  if (!orchestratorApi) return { error: "Task orchestration is not configured. Set GIVEGIGS_ASSET_HUB_ORCHESTRATOR_API_URL." };
  if (!secret) return { error: "Agent API secret is not configured. Set GIVEGIGS_ASSET_HUB_AGENT_SECRET." };
  const response = await fetch(orchestratorApi, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + secret },
    body: JSON.stringify({ action, ...payload }),
    signal: AbortSignal.timeout(20000)
  });
  const result = await response.json().catch(() => ({ error: "Orchestrator returned invalid JSON." }));
  if (!response.ok) return { error: result.error || "Orchestrator request failed.", status: response.status };
  return result;
}

server.prompt(
  "asset_selection_before_development",
  "Run the GiveGigs approval-first asset discovery conversation before development work that needs assets.",
  {
    projectBrief: z.string().min(1).describe("What the developer is building or changing."),
    engine: z.string().optional().describe("Known engine or framework, if available."),
    targetPlatform: z.string().optional().describe("Known target platform, if available."),
    catalogueUrl: z.string().url().optional().describe("Deployed GiveGigs Asset Hub catalogue URL, if available.")
  },
  async ({ projectBrief, engine, targetPlatform, catalogueUrl }) => {
    const instructions = [
      "You are a coding agent connected to GiveGigs Asset Hub. This is an agent-led asset selection and approval workflow, not an asset-export product.",
      "",
      "PROJECT CONTEXT",
      "Brief: " + projectBrief,
      "Engine/framework: " + (engine || "Inspect the repository and conversation; ask only if still unknown."),
      "Target platform: " + (targetPlatform || "Inspect the repository and conversation; ask only if still unknown."),
      "",
      "BEFORE CODING",
      "1. Inspect the current conversation and repository. Reuse known facts; do not ask the developer to repeat them.",
      "2. Infer relevant asset categories only: characters, rigs/animations, environments, props, materials/textures, UI, audio/music/SFX, VFX, fonts and tools.",
      "3. Ask one concise conversational question only when a consequential requirement is missing. Avoid generic forms and irrelevant questions.",
      "4. Default to REVIEW AND APPROVE. Offer autonomous selection only as an explicit alternative; never silently choose on the developer's behalf.",
      "5. Search with search_assets. Inspect serious candidates with get_asset, get_asset_manifest and get_attribution. Verify style, role, engine/platform, file size, dependencies, source and exact licence.",
      "6. Present a small, useful shortlist with stable asset IDs, previews where available, source, licence, compatibility and trade-offs. A shortlist is not approval.",
      "7. If the developer chooses review-and-approve, create a persistent session with create_asset_selection_session, send its reviewUrl, and retain session.id.",
      "8. Poll get_asset_selection_session(sessionId). Integrate only approved_asset_ids after status is approved. Pending, rejected or expired sessions are not permission to proceed.",
      "9. If the developer explicitly chooses autonomous selection, select assets within the authorised scope and report the IDs; no approval session is needed.",
      "10. If the persistent service is not configured in review mode, fall back to approval in chat; never fabricate a session link.",
      "",
      "SELECTION LINK",
      catalogueUrl
        ? "Use the configured catalogue URL to generate persistent review sessions through create_asset_selection_session. Do not construct a token or session URL yourself."
        : "Use GIVEGIGS_ASSET_HUB_CATALOGUE_URL from the MCP environment. If no deployed catalogue URL or API credentials are configured, collect approval in chat and report that persistent sessions are unavailable.",
      "The review link contains a one-time session access token in its URL fragment. Do not log or repeat that token except when delivering the review link to the developer. The agent should retain only the returned session ID for status polling.",
      "",
      "IMPLEMENTATION",
      "After approval or explicit autonomous authorisation, retrieve only the necessary files: use fetch_asset_to_workspace for supported Poly Haven glTF and ambientCG CC0 archives, fetch_audio_to_workspace for verified Kenney CC0 sound files, fetch_media_to_workspace for approved Wikimedia media, and get_asset_download for other providers. Preserve dependencies and attribution, integrate into the existing project, and run relevant checks. Do not modify unrelated project areas.",
      "Do not present direct asset export, pack download or bundle export as the central user action. The agent uses selected assets as part of development.",
      "",
      "REQUIRED RESPONSE",
      "State asset needs identified, selection mode, candidates/selected IDs, approval state, and the next action. Clearly distinguish proposed, approved, rejected and agent-selected assets."
    ].join("\n");
    return {
      messages: [{ role: "user", content: { type: "text", text: instructions } }]
    };
  }
);

server.tool(
  "search_assets",
  "Search the curated GiveGigs game asset catalogue. Returns matching metadata, licence, size and delivery type.",
  {
    query: z.string().optional(),
    mediaType: z.enum(["2d", "3d", "audio", "font", "material", "shader", "vfx", "pack"]).optional(),
    category: z.string().optional(),
    format: z.string().optional(),
    engine: z.string().optional(),
    limit: z.number().int().min(1).max(50).default(20)
  },
  async ({ query = "", mediaType, category, format, engine, limit }) => {
    if (catalogApi) {
      try { const result = await liveSearch({ query, mediaType, category, format, engine, limit }); return json(result); }
      catch (error) { return json({ error: error.message }); }
    }
    const q = normalise(query);
    const results = readCatalog().filter((a) => {
      const haystack = normalise([a.id, a.name, a.description, ...(a.tags || []), ...(a.formats || [])].join(" "));
      return (!q || haystack.includes(q)) && (!mediaType || a.mediaType === mediaType)
        && (!category || normalise(a.category) === normalise(category))
        && (!format || (a.formats || []).some((f) => normalise(f) === normalise(format)))
        && (!engine || (a.engines || []).some((e) => normalise(e).includes(normalise(engine))));
    }).slice(0, limit);
    return json({ count: results.length, assets: results, source: "local manifest" });
  }
);

server.tool(
  "get_asset",
  "Get the full catalogue record for one asset ID, including source, licence and file information.",
  { id: z.string().min(1) },
  async ({ id }) => {
    if (catalogApi) { try { const asset = await liveAsset(id); return asset ? json(asset) : json({ error: "Asset not found", id }); } catch (error) { return json({ error: error.message }); } }
    const asset = readCatalog().find((a) => a.id === id);
    return asset ? json(asset) : json({ error: "Asset not found", id });
  }
);

server.tool(
  "get_attribution",
  "Get required attribution and licence details for an asset.",
  { id: z.string().min(1) },
  async ({ id }) => {
    const asset = catalogApi ? await liveAsset(id) : readCatalog().find((a) => a.id === id);
    if (!asset) return json({ error: "Asset not found", id });
    return json({ id: asset.id, license: asset.license, source: asset.source,
      attributionRequired: asset.license?.attributionRequired ?? null,
      attributionText: asset.license?.attributionText || "" });
  }
);


server.tool(
  "get_asset_manifest",
  "Get the technical manifest for an asset, including its files, technical properties, dependencies and provenance.",
  { id: z.string().min(1) },
  async ({ id }) => {
    if (catalogApi) { try { const asset = await liveAsset(id); return asset ? json(asset) : json({ error: "Asset not found", id }); } catch (error) { return json({ error: error.message }); } }
    const asset = readCatalog().find((a) => a.id === id);
    if (!asset) return json({ error: "Asset not found", id });
    const directory = safeResolve(asset.delivery?.path);
    const manifestPath = directory ? safeResolve(path.relative(root, path.join(directory, "manifest.json"))) : null;
    if (asset.delivery?.type === "hosted") {
      if (!directory || !fs.existsSync(directory)) return json({ error: "Hosted asset directory is missing or unsafe", id });
      if (!manifestPath || !fs.existsSync(manifestPath)) return json({ error: "Hosted asset manifest is missing or unsafe", id });
      try {
        return json(JSON.parse(fs.readFileSync(manifestPath, "utf8")));
      } catch {
        return json({ error: "Hosted asset manifest is invalid JSON", id });
      }
    }
    return json(asset);
  }
);

server.tool(
  "get_asset_download",
  "Get the permitted retrieval location for an asset. Hosted paths are relative to the Asset Hub checkout; external assets link to their original publisher.",
  { id: z.string().min(1) },
  async ({ id }) => {
    if (catalogApi) {
      try {
        const asset = await liveAsset(id);
        if (!asset) return json({ error: "Asset not found", id });
        const model = providerGltf(asset.files);
        const include = model?.include || {};
        const isAudio = asset.mediaType === "audio";
        const audioUrl = isAudio ? (asset.downloadUrl || asset.previewAudioUrl || asset.metadata?.file_url || null) : null;
        const downloadOptions = Array.isArray(asset.downloadOptions) ? asset.downloadOptions : (Array.isArray(asset.metadata?.downloads) ? asset.metadata.downloads : []);
        const ambientOption = downloadOptions.find(option => /^HQ-2K-JPG$/i.test(option.attributes || "")) || downloadOptions.find(option => /^HQ-2K-PNG$/i.test(option.attributes || "")) || downloadOptions.find(option => /^SQ-2K-JPG$/i.test(option.attributes || "")) || downloadOptions.find(option => /^LQ-2K-JPG$/i.test(option.attributes || "")) || downloadOptions.find(option => /^HQ-1K-JPG$/i.test(option.attributes || "")) || downloadOptions[0] || null;
        const isAmbientCG = asset.source?.name === "ambientCG" || asset.metadata?.provider === "ambientCG";
        const isExternalPack = asset.metadata?.provider_type === "external-pack";
        return json({ id: asset.id, type: isAudio ? "audio-file" : "provider-direct", provider: asset.source?.name,
          source: asset.source, license: asset.license, previewModelUrl: asset.previewModelUrl,
          preferredFormat: isAudio ? ((asset.formats || [])[0] || asset.metadata?.format || "audio") : model ? "glTF " + model.resolution : ambientOption?.attributes || "provider-native",
          mainFileUrl: audioUrl || model?.url || ambientOption?.url || (isAmbientCG ? asset.downloadUrl : null),
          externalPackUrl: isExternalPack ? (asset.source?.url || asset.downloadUrl || null) : null,
          downloadOptions: downloadOptions.map(option => ({ format: option.attributes || option.extension, url: option.url, sizeBytes: option.size || null })),
          dependencies: Object.entries(include).map(([file, info]) => ({ file, url: info.url, sizeBytes: info.size, md5: info.md5 })),
          note: isAudio ? "Direct audio asset URL. Verify CC0/source metadata before using in the game; do not substitute the pack cover image for the sound file." : isAmbientCG ? "CC0 ambientCG asset. Preferred option is a 2K map/archive when available; download only the resolution and maps needed by the project." : isExternalPack ? "External-only pack: open externalPackUrl after developer approval and download from the official creator page. Do not mirror or redistribute raw files unless that exact pack licence permits it." : "Files are retrieved directly from the original provider. Use fetch_asset_to_workspace to materialise a supported CC0 glTF model in the active agent workspace." });
      } catch (error) { return json({ error: error.message }); }
    }
    const asset = readCatalog().find((a) => a.id === id);
    if (!asset) return json({ error: "Asset not found", id });
    if (asset.delivery?.type === "external") {
      return json({ id, type: "external", url: asset.delivery.url, source: asset.source, license: asset.license });
    }
    const directory = safeResolve(asset.delivery?.path);
    if (!directory || !fs.existsSync(directory)) {
      return json({ error: "Hosted asset directory is missing or unsafe", id });
    }
    const assetDirectory = fs.realpathSync(directory);
    const files = (asset.files || []).map((file) => {
      const resolved = safeResolve(file.path);
      if (!resolved || !fs.existsSync(resolved)) return null;
      const relative = path.relative(assetDirectory, resolved);
      if (relative.startsWith("..") || path.isAbsolute(relative)) return null;
      return file;
    });
    if (files.some((file) => file === null)) {
      return json({ error: "One or more hosted asset files are missing or unsafe", id });
    }
    return json({
      id,
      type: "hosted",
      directory: asset.delivery?.path,
      files,
      note: "Resolve these paths against the Asset Hub repository checkout. The MCP server is read-only and does not write into the caller's project."
    });
  }
);

server.tool(
  "fetch_asset_to_workspace",
  "Fetch a verified CC0 Poly Haven glTF model and its referenced texture/binary dependencies directly into the configured agent working fork. Writes only inside GIVEGIGS_AGENT_WORKSPACE (defaults to the MCP process working directory).",
  {
    id: z.string().uuid(),
    destination: z.string().min(1).max(180).default("public/assets/givegigs"),
    resolution: z.enum(["1k", "2k", "4k"]).default("1k")
  },
  async ({ id, destination, resolution }) => {
    if (!catalogApi) return json({ error: "Live catalogue API is not configured." });
    try {
      const asset = await liveAsset(id);
      if (!asset) return json({ error: "Asset not found or no longer available." });
      if (asset.license?.name !== "CC0 1.0" || asset.license?.redistributionVerified !== true) {
        return json({ error: "This asset is not cleared for direct workspace copying. Use the original source link and review its terms." });
      }
      if (asset.source?.name === "ambientCG" || asset.metadata?.provider === "ambientCG") {
        const options = Array.isArray(asset.downloadOptions) ? asset.downloadOptions : (Array.isArray(asset.metadata?.downloads) ? asset.metadata.downloads : []);
        const preferred = options.find(option => new RegExp("^HQ-" + resolution.toUpperCase() + "-(?:JPG|PNG)$", "i").test(option.attributes || "")) || options.find(option => new RegExp("^(?:SQ|LQ)-" + resolution.toUpperCase() + "-(?:JPG|PNG)$", "i").test(option.attributes || "")) || options.find(option => /^HQ-1K-(?:JPG|PNG)$/i.test(option.attributes || "")) || options[0];
        if (!preferred?.url) return json({ error: "ambientCG did not provide a downloadable archive for this asset." });
        const downloadUrl = new URL(preferred.url);
        if (downloadUrl.protocol !== "https:" || downloadUrl.hostname !== "ambientcg.com") throw new Error("Untrusted ambientCG download host rejected.");
        const { workspace, resolved: baseDir } = safeWorkspacePath(path.join(destination, String(asset.providerAssetId || asset.id).replace(/[^a-zA-Z0-9_-]/g, "-")));
        await fsp.mkdir(baseDir, { recursive: true });
        const realWorkspace = await fsp.realpath(workspace), realBase = await fsp.realpath(baseDir);
        if (realBase !== realWorkspace && !realBase.startsWith(realWorkspace + path.sep)) throw new Error("Workspace symlink escape rejected.");
        const response = await fetch(downloadUrl, { signal: AbortSignal.timeout(90000), headers: { "User-Agent": "GiveGigsAssetHub/1.0" } });
        if (!response.ok) throw new Error("ambientCG download failed with HTTP " + response.status);
        const finalHost = new URL(response.url || downloadUrl.toString()).hostname;
        if (!["ambientcg.com", "www.ambientcg.com", "acg-download.struffelproductions.com"].includes(finalHost)) throw new Error("ambientCG redirect left the approved provider/CDN allowlist.");
        const bytes = Buffer.from(await response.arrayBuffer());
        if (!bytes.length || bytes.length > 100 * 1024 * 1024) throw new Error("ambientCG archive is empty or exceeds the 100 MB safety limit.");
        const rawName = downloadUrl.searchParams.get("file") || path.basename(downloadUrl.pathname) || String(asset.providerAssetId || asset.id);
        const filename = path.basename(decodeURIComponent(rawName)).replace(/[^a-zA-Z0-9._-]/g, "_");
        if (!filename || filename === "." || filename === "..") throw new Error("Invalid ambientCG archive filename.");
        const target = path.join(baseDir, filename.endsWith(".zip") ? filename : filename + ".zip");
        if ((await fsp.lstat(target).catch(() => null))?.isSymbolicLink()) throw new Error("Symlink target rejected.");
        await fsp.writeFile(target, bytes);
        const sha256 = await import("node:crypto").then(({ createHash }) => createHash("sha256").update(bytes).digest("hex"));
        const attribution = { assetId: asset.id, name: asset.name, provider: "ambientCG", sourceUrl: asset.source?.url, license: asset.license, archive: path.basename(target), variant: preferred.attributes, sha256 };
        await fsp.writeFile(path.join(baseDir, "ASSET_ATTRIBUTION.json"), JSON.stringify(attribution, null, 2) + "\n");
        return json({ ok: true, id: asset.id, name: asset.name, file: path.join(path.relative(workspace, baseDir), path.basename(target)), bytes: bytes.length, sha256, provider: "ambientCG", variant: preferred.attributes, license: asset.license, note: "CC0 archive fetched into the active agent workspace. Extract it, choose the maps required by the project, and preserve the attribution record." });
      }
      if (asset.mediaType !== "3d") return json({ error: "Direct workspace fetch supports Poly Haven glTF models, ambientCG CC0 archives and Kenney audio files. Use get_asset_download for other providers." });
      const model = asset.files?.gltf?.[resolution]?.gltf;
      if (!model?.url || !model?.include) return json({ error: "The provider does not expose a glTF package at the selected resolution." });
      const { workspace, resolved: baseDir } = safeWorkspacePath(path.join(destination, String(asset.providerAssetId || asset.id).replace(/[^a-zA-Z0-9_-]/g, "-")));
      const mainUrl = new URL(model.url);
      if (mainUrl.hostname !== "dl.polyhaven.org" || mainUrl.protocol !== "https:") throw new Error("Untrusted provider model URL rejected.");
      await fsp.mkdir(baseDir, { recursive: true });
      const mainResponse = await fetch(mainUrl, { signal: AbortSignal.timeout(60000) });
      if (!mainResponse.ok) throw new Error("Model download failed with HTTP " + mainResponse.status);
      const mainBytes = Buffer.from(await mainResponse.arrayBuffer());
      if (mainBytes.length > 25 * 1024 * 1024) throw new Error("Model JSON exceeds the 25 MB safety limit.");
      const mainName = path.basename(mainUrl.pathname);
      await fsp.writeFile(path.join(baseDir, mainName), mainBytes);
      let totalBytes = mainBytes.length;
      const downloaded = [mainName];
      for (const [relative, file] of Object.entries(model.include)) {
        const target = path.resolve(baseDir, relative);
        if (target !== baseDir && !target.startsWith(baseDir + path.sep)) throw new Error("Provider dependency path escapes destination.");
        const url = new URL(file.url);
        if (url.protocol !== "https:" || url.hostname !== "dl.polyhaven.org") throw new Error("Untrusted dependency host rejected.");
        if (Number(file.size || 0) > 25 * 1024 * 1024) throw new Error("A dependency exceeds the 25 MB safety limit: " + relative);
        const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
        if (!response.ok) throw new Error("Dependency download failed (" + response.status + "): " + relative);
        const bytes = Buffer.from(await response.arrayBuffer());
        if (bytes.length > 25 * 1024 * 1024) throw new Error("Dependency exceeded the 25 MB safety limit: " + relative);
        if (file.md5) {
          const digest = await import("node:crypto").then(({ createHash }) => createHash("md5").update(bytes).digest("hex"));
          if (digest !== file.md5) throw new Error("Checksum mismatch for " + relative);
        }
        await fsp.mkdir(path.dirname(target), { recursive: true });
        await fsp.writeFile(target, bytes);
        totalBytes += bytes.length; downloaded.push(relative);
        if (totalBytes > 100 * 1024 * 1024) throw new Error("Asset package exceeds the 100 MB safety limit.");
      }
      return json({ ok: true, id: asset.id, name: asset.name, license: asset.license,
        workspaceRelativePath: path.relative(workspace, baseDir), mainFile: path.join(path.relative(workspace, baseDir), mainName),
        resolution, files: downloaded, totalBytes, attribution: asset.license?.attributionRequired ? asset.license?.attributionText : null,
        note: "Downloaded into the active agent workspace. Inspect the model and dependencies before committing them to your fork." });
    } catch (error) { return json({ error: error.message || String(error) }); }
  }
);

server.tool(
  "fetch_audio_to_workspace",
  "Fetch a verified CC0 Kenney sound file directly into the active agent working fork. Only individual audio files from the approved Kenney mirror are accepted; pack covers and unverified URLs are rejected.",
  { id: z.string().uuid(), destination: z.string().min(1).max(180).default("public/audio/givegigs") },
  async ({ id, destination }) => {
    if (!catalogApi) return json({ error: "Live catalogue API is not configured." });
    try {
      const asset = await liveAsset(id);
      if (!asset) return json({ error: "Audio asset not found or no longer available." });
      if (asset.mediaType !== "audio" || asset.metadata?.provider_type !== "audio-file" || asset.license?.name !== "CC0 1.0" || asset.license?.redistributionVerified !== true) {
        return json({ error: "Only individually indexed, redistribution-verified CC0 audio files can be fetched by this tool." });
      }
      const url = new URL(asset.downloadUrl || asset.metadata?.file_url || "");
      if (url.protocol !== "https:" || url.hostname !== "raw.githubusercontent.com" || !url.pathname.startsWith("/eturner58/game-assets/main/kenney/Audio/")) {
        throw new Error("Audio URL is outside the approved Kenney CC0 mirror.");
      }
      const extension = path.extname(decodeURIComponent(url.pathname)).toLowerCase();
      if (![".ogg", ".wav", ".mp3", ".flac"].includes(extension)) throw new Error("Unsupported audio format: " + extension);
      const { workspace, resolved: baseDir } = safeWorkspacePath(path.join(destination, String(asset.providerAssetId || asset.id).replace(/[^a-zA-Z0-9_-]/g, "-")));
      await fsp.mkdir(baseDir, { recursive: true });
      const realWorkspace = await fsp.realpath(workspace), realBase = await fsp.realpath(baseDir);
      if (realBase !== realWorkspace && !realBase.startsWith(realWorkspace + path.sep)) throw new Error("Workspace symlink escape rejected.");
      const response = await fetch(url, { signal: AbortSignal.timeout(60000), headers: { "User-Agent": "GiveGigsAssetHub/1.0" } });
      if (!response.ok) throw new Error("Audio download failed with HTTP " + response.status);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (!bytes.length || bytes.length > 20 * 1024 * 1024) throw new Error("Audio file is empty or exceeds the 20 MB safety limit.");
      const filename = path.basename(decodeURIComponent(url.pathname)).replace(/[^a-zA-Z0-9._-]/g, "_");
      if (!filename || filename === "." || filename === "..") throw new Error("Invalid audio filename.");
      const target = path.join(baseDir, filename);
      if ((await fsp.lstat(target).catch(() => null))?.isSymbolicLink()) throw new Error("Symlink target rejected.");
      await fsp.writeFile(target, bytes);
      const sha256 = await import("node:crypto").then(({ createHash }) => createHash("sha256").update(bytes).digest("hex"));
      const attribution = {
        assetId: asset.id, name: asset.name, provider: asset.source?.name || "Kenney",
        sourceUrl: asset.source?.url, license: asset.license, file: filename, sha256
      };
      await fsp.writeFile(path.join(baseDir, "ASSET_ATTRIBUTION.json"), JSON.stringify(attribution, null, 2) + "\n");
      return json({ ok: true, id: asset.id, name: asset.name, file: path.join(path.relative(workspace, baseDir), filename), bytes: bytes.length, sha256, mediaType: "audio", format: extension.slice(1), source: asset.source, license: asset.license, attribution: asset.license?.attributionRequired ? asset.license?.attributionText : null, note: "CC0 audio file fetched into the active agent workspace. Preview it and wire it to an appropriate game event." });
    } catch (error) { return json({ error: error.message || String(error) }); }
  }
);

server.tool(
  "fetch_media_to_workspace",
  "Fetch a verified, redistributable Wikimedia Commons image/audio/video file directly into the active agent working fork. External media only; writes inside GIVEGIGS_AGENT_WORKSPACE.",
  { id: z.string().uuid(), destination: z.string().min(1).max(180).default("public/assets/givegigs") },
  async ({ id, destination }) => {
    if (!catalogApi) return json({ error: "Live catalogue API is not configured." });
    try {
      const asset = await liveAsset(id);
      if (!asset) return json({ error: "Asset not found or no longer available." });
      if (asset.source?.name !== "Wikimedia Commons" || asset.license?.redistributionVerified !== true || !asset.license?.name) return json({ error: "This item is not cleared for direct retrieval. Inspect the original source and licence." });
      const url = new URL(asset.downloadUrl);
      if (url.protocol !== "https:" || url.hostname !== "upload.wikimedia.org") throw new Error("Untrusted Wikimedia file host rejected.");
      const { workspace, resolved: baseDir } = safeWorkspacePath(path.join(destination, String(asset.providerAssetId || asset.id).replace(/[^a-zA-Z0-9_-]/g, "-")));
      await fsp.mkdir(baseDir, { recursive: true });
      const realWorkspace = await fsp.realpath(workspace), realBase = await fsp.realpath(baseDir);
      if (realBase !== realWorkspace && !realBase.startsWith(realWorkspace + path.sep)) throw new Error("Workspace symlink escape rejected.");
      const response = await fetch(url, { signal: AbortSignal.timeout(60000), headers: { "User-Agent": "GiveGigsAssetHub/1.0" } });
      if (!response.ok) throw new Error("Wikimedia file fetch failed with HTTP " + response.status);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length > 50 * 1024 * 1024) throw new Error("Media file exceeds the 50 MB safety limit.");
      const filename = path.basename(decodeURIComponent(url.pathname)).replace(/[^a-zA-Z0-9._-]/g, "_");
      if (!filename || filename === "." || filename === "..") throw new Error("Invalid media filename.");
      const target = path.join(baseDir, filename);
      if ((await fsp.lstat(target).catch(() => null))?.isSymbolicLink()) throw new Error("Symlink target rejected.");
      await fsp.writeFile(target, bytes);
      return json({ ok: true, id: asset.id, name: asset.name, file: path.join(path.relative(workspace, baseDir), filename), bytes: bytes.length, mediaType: asset.mediaType, source: asset.source, license: asset.license, attribution: asset.license.attributionRequired ? asset.license.attributionText : null, note: "Fetched original media into the active agent workspace. Preserve source and licence details when integrating it." });
    } catch (error) { return json({ error: error.message || String(error) }); }
  }
);


server.tool(
  "submit_asset_objective",
  "Queue a durable GiveGigs Asset Hub objective-planning task. The result includes likely asset categories, matching catalogue candidates and source refresh candidates. Poll get_asset_task until the task is complete.",
  { objective: z.string().min(1).max(2000), idempotencyKey: z.string().max(120).optional() },
  async ({ objective, idempotencyKey }) => json(await callOrchestrator("enqueue", {
    taskType: "objective_plan", payload: { objective }, idempotencyKey
  }))
);

server.tool(
  "search_assets_async",
  "Queue a durable catalogue search and retrieve its result later with get_asset_task.",
  {
    query: z.string().optional(),
    category: z.string().optional(),
    mediaType: z.string().optional(),
    limit: z.number().int().min(1).max(50).default(20),
    idempotencyKey: z.string().max(120).optional()
  },
  async ({ query, category, mediaType, limit, idempotencyKey }) => json(await callOrchestrator("enqueue", {
    taskType: "asset_search", payload: { q: query, category, mediaType, limit }, idempotencyKey
  }))
);

server.tool(
  "request_source_refresh",
  "Queue a provider discovery run through the Asset Hub background worker.",
  {
    sourceSlug: z.enum(["poly-haven", "wikimedia-commons", "kenney-cc0-3d", "kenney-audio", "ambientcg", "quaternius-verified-packs"]),
    idempotencyKey: z.string().max(120).optional()
  },
  async ({ sourceSlug, idempotencyKey }) => json(await callOrchestrator("enqueue", {
    taskType: "source_discovery", payload: { sourceSlug }, idempotencyKey
  }))
);

server.tool(
  "get_asset_task",
  "Retrieve a durable background task's current state, result/error and execution event history.",
  { taskId: z.string().uuid() },
  async ({ taskId }) => json(await callOrchestrator("status", { taskId }))
);

server.tool(
  "list_asset_tasks",
  "List recent GiveGigs Asset Hub background tasks, optionally filtered by status.",
  {
    status: z.enum(["queued", "running", "succeeded", "failed", "cancelled"]).optional(),
    limit: z.number().int().min(1).max(50).default(20)
  },
  async ({ status, limit }) => json(await callOrchestrator("list", { status, limit }))
);


server.tool(
  "inspect_asset_sources",
  "Queue a background health check for all registered discovery providers and retrieve it with get_asset_task.",
  { idempotencyKey: z.string().max(120).optional() },
  async ({ idempotencyKey }) => json(await callOrchestrator("enqueue", {
    taskType: "source_health", payload: {}, idempotencyKey
  }))
);

server.tool(
  "cancel_asset_task",
  "Cancel a queued background task. Tasks already running cannot be force-stopped.",
  { taskId: z.string().uuid() },
  async ({ taskId }) => json(await callOrchestrator("cancel", { taskId }))
);

server.tool(
  "retry_asset_task",
  "Reset a failed background task and return it to the durable queue.",
  { taskId: z.string().uuid() },
  async ({ taskId }) => json(await callOrchestrator("retry", { taskId }))
);


server.tool(
  "pause_asset_worker",
  "Pause the autonomous background worker. Queued tasks remain stored and are not claimed until the worker is resumed.",
  { reason: z.string().max(300).optional() },
  async ({ reason }) => json(await callOrchestrator("pause", { reason }))
);

server.tool(
  "resume_asset_worker",
  "Resume the autonomous background worker so queued tasks can be claimed again.",
  {},
  async () => json(await callOrchestrator("resume", {}))
);


server.tool(
  "acquire_asset_file",
  "Queue acquisition of a single-file GLB only when the catalogue record is redistribution-verified CC0 1.0, has official Kenney licence evidence, and uses the approved Kenney mirror. The worker validates the GLB signature and checks the existing Supabase storage quota before hosting it. This does not validate model quality, rigging or engine compatibility.",
  { assetId: z.string().uuid(), idempotencyKey: z.string().max(120).optional() },
  async ({ assetId, idempotencyKey }) => json(await callOrchestrator("enqueue", {
    taskType: "asset_acquisition", payload: { assetId }, idempotencyKey
  }))
);

const transport = new StdioServerTransport();
await server.connect(transport);
