#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const suites = [
  'core-data.test.mjs',
  'physics.test.mjs',
  'world.test.mjs',
  'entities-vfx.test.mjs',
  'ui-audio.test.mjs',
  'combat.test.mjs',
  'modes-ai.test.mjs',
  'gameplay-fixes.test.mjs',
  'batch2-fixes.test.mjs',
  'batch3-fixes.test.mjs',
  'sunday-event.test.mjs',
  'audit-fixes.test.mjs',
  'track-recovery.test.mjs',
];

let failed = 0;
for (const suite of suites) {
  const full = path.join(dir, suite);
  console.log(`\n=== Running ${suite} ===`);
  const res = spawnSync(process.execPath, [full], { stdio: 'inherit' });
  if (res.status !== 0) {
    console.error(`FAILED: ${suite} (exit ${res.status})`);
    failed++;
  }
}

if (failed > 0) {
  console.error(`\n${failed} suite(s) failed.`);
  process.exit(1);
}
console.log(`\nAll ${suites.length} Santa Race War unit test suites passed!`);
