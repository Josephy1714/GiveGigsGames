#!/usr/bin/env node
/**
 * Run all GraveGain vrA Node unit tests (no browser).
 * Usage: node tests/gravegainvrA/run-units.mjs
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const units = [
  'combat.unit.mjs',
  'arsenal.unit.mjs',
];

let failed = 0;
for (const file of units) {
  const result = spawnSync(process.execPath, [path.join(__dirname, file)], { stdio: 'inherit' });
  if (result.status !== 0) {
    failed += 1;
    console.error(`FAIL: ${file} exited with code ${result.status}`);
  }
}
if (failed) {
  console.error(`\nGraveGain vrA unit suite FAILED (${failed} file(s)).`);
  process.exit(1);
} else {
  console.log(`\nGraveGain vrA unit suite PASSED (${units.length} files).`);
}
