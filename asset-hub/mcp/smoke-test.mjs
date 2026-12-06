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

async function call(name, args) {
  const result = await client.callTool({ name, arguments: args });
  assert.notEqual(result.isError, true, name + " returned an MCP error");
  const block = result.content.find((item) => item.type === "text");
  assert.ok(block, name + " did not return text content");
  return JSON.parse(block.text);
}

try {
  await client.connect(transport);
  const listed = await client.listTools();
  const names = new Set(listed.tools.map((tool) => tool.name));

  const prompts = await client.listPrompts();
  assert.ok(prompts.prompts.some((prompt) => prompt.name === "asset_selection_before_development"),
    "Missing approval-first asset selection MCP prompt");
  const selectionPrompt = await client.getPrompt({
    name: "asset_selection_before_development",
    arguments: {
      projectBrief: "Build a small Three.js adventure game",
      engine: "Three.js",
      targetPlatform: "Web",
      catalogueUrl: "https://example.com/asset-hub/"
    }
  });
  const promptText = selectionPrompt.messages.map((message) => message.content.text || "").join("\n");
  assert.ok(promptText.includes("review-and-approve"), "Prompt must default to review-and-approve");
  assert.ok(promptText.includes("#review="), "Prompt must explain shortlist links");
  assert.ok(promptText.includes("#approved="), "Prompt must explain approval handoff");\n  assert.ok(promptText.includes("create_asset_selection_session"), "Prompt must create persistent approval sessions");\n  assert.ok(promptText.includes("get_asset_selection_session"), "Prompt must check the persistent approval result");

  for (const name of ["search_assets", "get_asset", "get_asset_manifest", "get_asset_download", "get_attribution", "create_asset_selection_session", "get_asset_selection_session"]) {
    assert.ok(names.has(name), "Missing MCP tool: " + name);
  }

  const search = await call("search_assets", { query: "television", mediaType: "3d", limit: 5 });
  assert.ok(search.count >= 1, "Search should find the imported Television 01 model");
  assert.ok(search.assets.some((asset) => asset.id === "polyhaven-television-01"));

  const asset = await call("get_asset", { id: "kenney-tiny-town" });
  assert.equal(asset.mediaType, "2d");
  assert.equal(asset.files.length, 12);

  const manifest = await call("get_asset_manifest", { id: "polyhaven-potted-plant-04" });
  assert.equal(manifest.id, "polyhaven-potted-plant-04");
  assert.ok(manifest.files.length >= 5);

  const download = await call("get_asset_download", { id: "kenney-1-bit-pack" });
  assert.equal(download.type, "hosted");
  assert.equal(download.files.length, 12);

  const attribution = await call("get_attribution", { id: "kenney-1-bit-pack" });
  assert.equal(attribution.license.name, "CC0 1.0");
  assert.equal(attribution.source.url, "https://kenney.nl/assets/1-bit-pack");

  console.log("MCP integration passed: search, asset details, manifest, hosted files and licence attribution.");
} finally {
  await client.close();
}
