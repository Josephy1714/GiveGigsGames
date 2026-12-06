import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.env.GIVEGIGS_ASSET_HUB_ROOT || path.resolve(here, ".."));
const catalogPath = path.join(root, "catalog", "assets.json");

function readCatalog() {
  const parsed = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  return Array.isArray(parsed.assets) ? parsed.assets : [];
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
      "5. Search with search_assets. Inspect serious candidates with get_asset, get_asset_manifest and get_attribution. Verify style, role, engine/platform, file size, dependencies, source and exact licence.\n      "6. When the shortlist is ready, create a persistent approval link with create_asset_selection_session. Give the returned reviewUrl to the developer and retain the returned session.id.\n      "7. Check get_asset_selection_session(sessionId) until the developer has reviewed it. Integrate only approved_asset_ids when status is approved. Do not proceed while status is pending, rejected or expired.\n      "8. If the persistent service is not configured, fall back to approval in chat; never fabricate a session link."",
      "6. Present a small, useful shortlist with stable asset IDs, previews where available, source, licence, compatibility and trade-offs. A shortlist is not approval.",
      "7. In review mode, integrate only IDs the developer explicitly approves. In autonomous mode, stay within the authority the developer explicitly granted and report the IDs selected.",
      "",
      "SELECTION LINK",
      catalogueUrl
        ? "The catalogue URL is: " + catalogueUrl + ". You may give the developer a shortlist link by appending #review=asset-id,asset-id to the catalogue URL (strip any existing fragment first). The developer can adjust the shortlist and click Approve selection. Ask them to return the resulting #approved=asset-id,asset-id link. Parse the IDs and re-check every one through MCP before integration."
        : "If a deployed catalogue URL is known from project configuration, create a shortlist link by appending #review=asset-id,asset-id. Otherwise collect approval in chat; never invent a URL.",
      "The hash link is browser-side, user-editable and not authenticated. Treat it as the developer's stated approval intent, not a tamper-proof audit record. Validate every ID against the live catalogue.",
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
    const q = normalise(query);
    const results = readCatalog().filter((a) => {
      const haystack = normalise([a.id, a.name, a.description, ...(a.tags || []), ...(a.formats || [])].join(" "));
      return (!q || haystack.includes(q))
        && (!mediaType || a.mediaType === mediaType)
        && (!category || normalise(a.category) === normalise(category))
        && (!format || (a.formats || []).some((f) => normalise(f) === normalise(format)))
        && (!engine || (a.engines || []).some((e) => normalise(e).includes(normalise(engine))));
    }).slice(0, limit);
    return json({ count: results.length, assets: results });
  }
);

server.tool(
  "get_asset",
  "Get the full catalogue record for one asset ID, including source, licence and file information.",
  { id: z.string().min(1) },
  async ({ id }) => {
    const asset = readCatalog().find((a) => a.id === id);
    return asset ? json(asset) : json({ error: "Asset not found", id });
  }
);

server.tool(
  "get_attribution",
  "Get required attribution and licence details for an asset.",
  { id: z.string().min(1) },
  async ({ id }) => {
    const asset = readCatalog().find((a) => a.id === id);
    if (!asset) return json({ error: "Asset not found", id });
    return json({
      id: asset.id,
      license: asset.license,
      source: asset.source,
      attributionRequired: asset.license?.attributionRequired ?? null,
      attributionText: asset.license?.attributionText || ""
    });
  }
);


server.tool(
  "get_asset_manifest",
  "Get the technical manifest for an asset, including its files, technical properties, dependencies and provenance.",
  { id: z.string().min(1) },
  async ({ id }) => {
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

const transport = new StdioServerTransport();
await server.connect(transport);
