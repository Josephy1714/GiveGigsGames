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
      "After approval or explicit autonomous authorisation, retrieve only the necessary files through get_asset_download, preserve dependencies and attribution, integrate into the existing project, and run relevant checks. Do not modify unrelated project areas.",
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
        return json({ id: asset.id, type: "provider-direct", provider: asset.source?.name,
          source: asset.source, license: asset.license, previewModelUrl: asset.previewModelUrl,
          preferredFormat: model ? "glTF " + model.resolution : "provider-native",
          mainFileUrl: model?.url || null,
          dependencies: Object.entries(include).map(([file, info]) => ({ file, url: info.url, sizeBytes: info.size, md5: info.md5 })),
          note: "Files are retrieved directly from the original provider. Use fetch_asset_to_workspace to materialise a supported CC0 glTF model in the active agent workspace." });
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
  "Fetch a verified CC0 Kenney GLB or Poly Haven glTF model and its referenced texture/binary dependencies directly into the configured agent working fork. Writes only inside GIVEGIGS_AGENT_WORKSPACE (defaults to the MCP process working directory).",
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
      if (asset.source?.name === "Kenney" && asset.mediaType === "3d") {
        const url = new URL(asset.downloadUrl);
        if (url.protocol !== "https:" || url.hostname !== "raw.githubusercontent.com" || !url.pathname.startsWith("/Hidencod/tge-assets/main/packs/") || !/\\.glb$/i.test(url.pathname)) throw new Error("Untrusted Kenney model URL rejected.");
        const expected = Number(asset.metadata?.size_bytes || 0);
        if (expected > 50 * 1024 * 1024) throw new Error("Model exceeds the 50 MB safety limit.");
        const { workspace, resolved: baseDir } = safeWorkspacePath(path.join(destination, String(asset.providerAssetId || asset.id).replace(/[^a-zA-Z0-9_-]/g, "-")));
        await fsp.mkdir(baseDir, { recursive: true });
        const realWorkspace = await fsp.realpath(workspace), realBase = await fsp.realpath(baseDir);
        if (realBase !== realWorkspace && !realBase.startsWith(realWorkspace + path.sep)) throw new Error("Workspace symlink escape rejected.");
        const response = await fetch(url, { signal: AbortSignal.timeout(60000), headers: { "User-Agent": "GiveGigsAssetHub/1.0" } });
        if (!response.ok) throw new Error("Kenney GLB fetch failed with HTTP " + response.status);
        const bytes = Buffer.from(await response.arrayBuffer());
        if (bytes.length > 50 * 1024 * 1024) throw new Error("Model exceeded the 50 MB safety limit.");
        if (expected && bytes.length !== expected) throw new Error("Kenney model size verification failed: catalogue says " + expected + " bytes, fetched " + bytes.length + ".");
        const filename = path.basename(decodeURIComponent(url.pathname)).replace(/[^a-zA-Z0-9._-]/g, "_");
        const target = path.join(baseDir, filename);
        if ((await fsp.lstat(target).catch(() => null))?.isSymbolicLink()) throw new Error("Symlink target rejected.");
        await fsp.writeFile(target, bytes);
        return json({ ok: true, id: asset.id, name: asset.name, file: path.join(path.relative(workspace, baseDir), filename), bytes: bytes.length, mediaType: asset.mediaType, source: asset.source, license: asset.license, attribution: null, note: "Fetched and size-verified Kenney CC0 GLB into the active agent workspace." });
      }
      if (asset.mediaType !== "3d") return json({ error: "Direct workspace fetch currently supports 3D glTF models. For other asset types, use get_asset_download and the provider's permitted workflow." });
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
  "fetch_media_to_workspace",
  "Fetch verified, redistributable Kenney CC0 audio files or Wikimedia Commons media directly into the active agent working fork. Writes inside GIVEGIGS_AGENT_WORKSPACE.",
  { id: z.string().uuid(), destination: z.string().min(1).max(180).default("public/assets/givegigs") },
  async ({ id, destination }) => {
    if (!catalogApi) return json({ error: "Live catalogue API is not configured." });
    try {
      const asset = await liveAsset(id);
      if (!asset) return json({ error: "Asset not found or no longer available." });
      if (asset.license?.redistributionVerified !== true || asset.license?.name !== "CC0 1.0") return json({ error: "This item is not cleared for direct retrieval. Inspect the original source and licence." });
      const isKenneyAudio = asset.source?.name === "Kenney Audio File" && asset.mediaType === "audio";
      const url = new URL(asset.downloadUrl);
      if (isKenneyAudio) {
        if (url.protocol !== "https:" || url.hostname !== "raw.githubusercontent.com" || !url.pathname.startsWith("/eturner58/game-assets/main/kenney/Audio/") || !/\\.(wav|ogg|mp3|flac)$/i.test(url.pathname)) throw new Error("Untrusted Kenney audio URL rejected.");
      } else if (asset.source?.name === "Wikimedia Commons") {
        if (url.protocol !== "https:" || url.hostname !== "upload.wikimedia.org") throw new Error("Untrusted Wikimedia file host rejected.");
      } else {
        throw new Error("This media provider is not enabled for direct workspace retrieval.");
      }
      const { workspace, resolved: baseDir } = safeWorkspacePath(path.join(destination, String(asset.providerAssetId || asset.id).replace(/[^a-zA-Z0-9_-]/g, "-")));
      await fsp.mkdir(baseDir, { recursive: true });
      const realWorkspace = await fsp.realpath(workspace), realBase = await fsp.realpath(baseDir);
      if (realBase !== realWorkspace && !realBase.startsWith(realWorkspace + path.sep)) throw new Error("Workspace symlink escape rejected.");
      const response = await fetch(url, { signal: AbortSignal.timeout(60000), headers: { "User-Agent": "GiveGigsAssetHub/1.0" } });
      if (!response.ok) throw new Error("Wikimedia file fetch failed with HTTP " + response.status);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length > 50 * 1024 * 1024) throw new Error("Media file exceeds the 50 MB safety limit.");
      const expectedSize = Number(asset.metadata?.size_bytes || 0);
      if (isKenneyAudio && expectedSize && bytes.length !== expectedSize) throw new Error("Kenney audio size verification failed: catalogue says " + expectedSize + " bytes, fetched " + bytes.length + ".");
      const filename = path.basename(decodeURIComponent(url.pathname)).replace(/[^a-zA-Z0-9._-]/g, "_");
      if (!filename || filename === "." || filename === "..") throw new Error("Invalid media filename.");
      const target = path.join(baseDir, filename);
      if ((await fsp.lstat(target).catch(() => null))?.isSymbolicLink()) throw new Error("Symlink target rejected.");
      await fsp.writeFile(target, bytes);
      return json({ ok: true, id: asset.id, name: asset.name, file: path.join(path.relative(workspace, baseDir), filename), bytes: bytes.length, mediaType: asset.mediaType, source: asset.source, license: asset.license, attribution: asset.license.attributionRequired ? asset.license.attributionText : null, note: isKenneyAudio ? "Fetched and size-verified Kenney CC0 audio into the active agent workspace." : "Fetched original Wikimedia media into the active agent workspace. Preserve source and licence details when integrating it." });
    } catch (error) { return json({ error: error.message || String(error) }); }
  }
);


server.prompt(
  "build_game_with_asset_hub",
  "Execute a complete game build using real Asset Hub resources: discover, approve, fetch, inspect, rig/retarget, integrate, build and verify.",
  {
    gameBrief: z.string().min(1).max(4000).describe("The game the developer wants built or extended."),
    engine: z.string().optional().describe("Engine/framework if already known."),
    targetPlatform: z.string().optional().describe("Target platform, e.g. mobile, desktop or web.")
  },
  async ({ gameBrief, engine, targetPlatform }) => ({
    messages: [{
      role: "user",
      content: {
        type: "text",
        text: [
          "EXECUTE THIS GAME BUILD. Do not stop at a plan, shortlist, JSON export or asset download.",
          "Game brief: " + gameBrief,
          "Engine: " + (engine || "Inspect the existing project and use its current engine."),
          "Target: " + (targetPlatform || "Infer from the project and brief."),
          "",
          "Before any implementation, read AGENTS.md, .github/copilot-instructions.md, asset-hub/integrations/AGENTS.md, asset-hub/integrations/AGENT_CONVERSATION.md, asset-hub/integrations/AGENT_GAME_BUILD.md and asset-hub/integrations/GAME_READY_ASSET_STANDARD.md. Treat every file as mandatory.",
          "Inspect the existing project first and preserve working functionality. Search Asset Hub for real characters, buildings, environment pieces, props and animations; inspect source, technical manifests and exact licences; obtain explicit approval unless the developer authorized autonomous selection.",
          "HARD RULE: fetch and use actual authorised Asset Hub model files in the running gameplay scene. Never replace suitable catalogue assets with visible primitive boxes, capsules, cylinders, spheres, procedural mannequins, primitive buildings, billboards or skeleton-driven proxy characters. The actual imported skinned character mesh and materials must render. Primitives are allowed only for invisible collision shapes, debug overlays or explicitly requested temporary greyboxing; remove greyboxing before delivery.",
          "Fetch all authorised files and dependencies into the active project workspace. Preserve immutable originals and attribution. Create optimised copies separately; measure original and output sizes. Use validated mesh/texture compression, LODs, instancing and safe unused-data removal while preserving silhouette, UVs, materials, facial detail, skeleton, skin weights and animation. Never blindly degrade quality to hit arbitrary size caps.",
          "Inspect actual character meshes, skeletons, weights, bind pose, facial rig, clips and root motion. Preserve valid rigs, retarget with verified bone maps, use a real licensed auto-rigger where required, configure input-driven animation states and test the actual clips on the imported mesh in-engine. Never hide an import failure with a proxy.",
          "PHYSICS RULE: add appropriate collision to every solid building, wall, floor, stair, ramp, terrain section and gameplay prop. Align the player collider with the real character and use swept movement/shape casts to prevent tunnelling. Doors and walkways must remain traversable; solid walls must block. Test walls, corners, doors, stairs, slopes, ground seams, props, jumps and high-speed movement. Fix clipping, floor fall-through, floating and invisible barriers before delivery.",
          "Integrate real environments, buildings, props, lighting, camera, player controls, UI and gameplay. Optimise for the target platform without sacrificing visual quality.",
          "Run real project checks and build commands, launch the game, test actual asset rendering, animations, collision, controls and performance, fix errors and retest. Capture gameplay screenshots and collision QA evidence.",
          "If a provider is blocked by licensing or an auto-rigging tool is unavailable, continue with other eligible resources and state the exact limitation. Never claim unperformed work.",
          "Deliver the playable build or preview and evidence, with per-asset discovered/approved/fetched/integrated/rigged/animated/runtime-verified status, before/after file sizes, collision tests and performance measurements."
        ].join("\n")
      }
    }]
  })
);

const transport = new StdioServerTransport();
await server.connect(transport);
