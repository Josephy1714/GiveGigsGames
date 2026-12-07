import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(import.meta.dirname, "..");
const htmlPath = path.join(root, "site", "index.html");
const html = fs.readFileSync(htmlPath, "utf8");
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
if (scripts.length !== 1) {
  throw new Error("Expected one inline catalogue script, found " + scripts.length);
}
new vm.Script(scripts[0][1], { filename: htmlPath });
const workspacePath = path.join(root, "site", "workspace.js");
new vm.Script(fs.readFileSync(workspacePath, "utf8"), { filename: workspacePath });
for (const required of ['id="search"', 'id="category-filter"', 'id="engine-filter"', 'id="cc0-only"', 'id="sort"', 'id="asset-grid"', 'id="load-more-assets"', "catalogApi"]) {
  if (!html.includes(required)) throw new Error("Missing required Asset Hub UI element: " + required);
}
console.log("Asset Hub inline and workspace scripts plus live browse controls are valid.");
