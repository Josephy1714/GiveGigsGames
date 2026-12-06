import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [path.join(here, "server.mjs")],
  env: {
    ...process.env,
    GIVEGIGS_ASSET_HUB_ROOT: path.resolve(here, "..")
  }
});
const client = new Client({ name: "givegigs-asset-hub-smoke-test", version: "1.0.0" });

try {
  await client.connect(transport);
  const listed = await client.listTools();
  const names = new Set(listed.tools.map((tool) => tool.name));
  for (const name of ["search_assets", "get_asset", "get_asset_manifest", "get_asset_download", "get_attribution"]) {
    assert.ok(names.has(name), \`Missing MCP tool: \${name}\`);
  }
  const result = await client.callTool({
    name: "search_assets",
    arguments: { query: "smoke-test", limit: 1 }
  });
  assert.equal(result.isError, false);
  const payload = JSON.parse(result.content.find((item) => item.type === "text").text);
  assert.equal(typeof payload.count, "number");
  console.log("MCP server smoke test passed: five tools registered and search_assets responds.");
} finally {
  await client.close();
}
