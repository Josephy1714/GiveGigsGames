// Static syntax guard for generated megadetail call sites (Node).
// Generator bug: bare addBox/addCyl/addSphere lines sometimes end with `));` instead of `);`.
// Run: node tests/gravegain3dD/syntax-megadetail.unit.mjs
import fs from 'node:fs';
import path from 'node:path';
import { strict as assert } from 'node:assert';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MEGADIR = path.resolve(__dirname, '../../games/_stream/gravegain3dD/megadetail');
const BAD_LINE =
  /^\s*add(?:Box|Cyl|Sphere)\([^;]+\)\);\s*$/;

const offenders = [];
for (const name of fs.readdirSync(MEGADIR)) {
  if (!name.endsWith('.js')) continue;
  const file = path.join(MEGADIR, name);
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, i) => {
    if (BAD_LINE.test(line)) offenders.push({ file: name, line: i + 1, text: line.trim().slice(0, 100) });
  });
}

if (offenders.length) {
  const sample = offenders
    .slice(0, 8)
    .map((o) => `${o.file}:${o.line} ${o.text}`)
    .join('\n  ');
  assert.fail(
    `${offenders.length} megadetail lines have an extra ')' before ';' (browser SyntaxError). ` +
      `Fix in source (e.g. games/_stream/gravegain3dD/megadetail/nightdressing.js): change \`));' to \`);' on bare add* calls.\n  ${sample}`
  );
}

console.log(`syntax-megadetail.unit.mjs: passed (${fs.readdirSync(MEGADIR).filter((f) => f.endsWith('.js')).length} megadetail modules scanned).`);