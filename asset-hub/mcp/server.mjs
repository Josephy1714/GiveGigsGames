import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = process.env.GIVEGIGS_ASSET_HUB_ROOT || path.resolve(here, "..");
const catalogPath = path.join(root, "catalog", "assets.json");

function readCatalog() {
  const parsed = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  return Array.isArray(parsed.assets) ? parsed.assets : [];
}
function normalise(value) {
  return String(value ?? "").toLowerCase().trim();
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

const transport = new StdioServerTransport();
await server.connect(transport);
