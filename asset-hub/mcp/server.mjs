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
