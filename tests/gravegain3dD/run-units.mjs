#!/usr/bin/env node
/**
 * Run all GraveGain3dD Node unit tests (no browser).
 * Usage: node tests/gravegain3dD/run-units.mjs
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const units = [
  'guns.unit.mjs',
  'attachments.unit.mjs',
  'lighting-curves.unit.mjs',
  'perf-governor.unit.mjs',
  'view-cull.unit.mjs',
  'missions.unit.mjs',
  'quiet-audio.unit.mjs',
  'save-schema.unit.mjs',
  'civilian-talk.unit.mjs',
  'death-ground.unit.mjs',
  'terrain.unit.mjs',
  'inventory.unit.mjs',
  'funny-lines.unit.mjs',
  'canvass-gig.unit.mjs',
  'taxi-gifts.unit.mjs',
  'cockpit.unit.mjs',
  'vehicle-stunts.unit.mjs',
  'arrest.unit.mjs',
  'detail.unit.mjs',
  'quests.unit.mjs',
  'br-systems.unit.mjs',
];

let failed = 0;
for (const file of units) {
  const res = spawnSync(process.execPath, [path.join(__dirname, file)], {
    stdio: 'inherit',
    cwd: path.resolve(__dirname, '..', '..'),
  });
  if (res.status !== 0) failed += 1;
}

if (failed) {
  console.error(`\nGraveGain3dD unit suite FAILED (${failed}/${units.length} files).`);
  process.exit(1);
}
console.log(`\nGraveGain3dD unit suite PASSED (${units.length} files).`);
process.exit(0);
