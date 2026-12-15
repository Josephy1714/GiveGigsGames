#!/usr/bin/env node
// Validate relative ESM import specifiers under games/_stream resolve to files.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "games", "_stream");
const bad = [];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { walk(full); continue; }
    if (!/\.m?js$/.test(entry.name)) continue;
    const src = readFileSync(full, "utf8");
    const re = /(?:import|export)[^'"]*?['"](\.[^'"]*)['"]/g;
    let m;
    while ((m = re.exec(src))) {
      const target = path.resolve(path.dirname(full), m[1].split("?")[0]);
      if (!existsSync(target)) bad.push(`${path.relative(root, full)} -> ${m[1]}`);
    }
  }
}
walk(root);
console.log(`broken-relative-imports: ${bad.length}`);
for (const b of bad.slice(0, 30)) console.log(`  ${b}`);
process.exit(bad.length ? 1 : 0);
