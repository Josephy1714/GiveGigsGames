#!/usr/bin/env node
// Audit generated megadetail modules against the analytic terrain field.
// Any ground-sitting placement inside a hill footprint gets lifted so its
// base sits on the dome instead of buried/floating. Dry run by default;
// pass --fix to rewrite the module files in place.
// Usage: node scripts/audit-terrain-overlap.mjs [--fix]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const FIX = process.argv.includes('--fix');

const { TERRAIN_HILLS, terrainHeight } = await import(
  'file://' + path.join(ROOT, 'games', 'gravegain3dD', 'city-data.js').replace(/\\/g, '/')
);

const MODULES = [
  'kstreet-canyon', 'georgetown-canal', 'capitol-grounds', 'union-depot',
  'navy-yard', 'street-nav', 'parks-grove',
];

// addBox(M.x, X, Y, Z, W, H, D[, ...]) / addCyl(M.x, X, Y, Z, DIAM, H) / addSphere(M.x, X, Y, Z, SX, SY, SZ)
const CALL = /add(Box|Cyl|Sphere)\(\s*M\.(\w+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)(?:\s*,\s*([-\d.]+))?/;
let lifted = 0;
let flagged = 0;

for (const name of MODULES) {
  const file = path.join(ROOT, 'games', 'gravegain3dD', 'megadetail', `${name}.js`);
  if (!fs.existsSync(file)) { console.log(`${name}: MISSING - skipping`); continue; }
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  let lf = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*H\(/.test(line)) continue; // detail-gated decor follows its anchor mesh
    const m = line.match(CALL);
    if (!m) continue;
    // Groups: 1=kind 2=mat 3=X 4=Y 5=Z 6=W 7=H 8=D 9=extra?
    const x = parseFloat(m[3]), y = parseFloat(m[4]), z = parseFloat(m[5]);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) continue;
    if (y > 3.0) continue; // elevated trim/rails/canopies ride their anchors
    const t = terrainHeight(x, z);
    if (t < 0.5) continue;
    flagged++;
    if (FIX) {
      lines[i] = line.replace(
        `, ${m[3]}, ${m[4]}, ${m[5]},`,
        `, ${m[3]}, ${(y + t).toFixed(2)}, ${m[5]},`
      ) + ' // MM-TERRA-LIFT';
      lf++;
    } else {
      console.log(`  ${name}:${i + 1} y=${y} terrain=${t.toFixed(2)} :: ${line.trim().slice(0, 110)}`);
    }
  }
  if (FIX && lf) {
    fs.writeFileSync(file, lines.join('\n'));
    lifted += lf;
  }
}
console.log(FIX ? `lifted ${lifted} placements` : `${flagged} placements intersect terrain (dry run; use --fix)`);
