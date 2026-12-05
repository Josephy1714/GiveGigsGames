// GraveGain3dA collision & vertical physics contract tests (Node, no browser).
// Loads world/collision.js and entities/player.js in a VM sandbox and asserts
// zero wall tunneling, sand walkability, zero floor-phasing on steps/jumps,
// ceiling height clamping, and overlap recovery.
// Run: node tests/gravegain3dA/collision.unit.mjs
import { strict as assert } from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');

function loadPhysicsAndPlayer() {
  const collCode = fs.readFileSync(path.join(REPO_ROOT, 'games/gravegain3dA/world/collision.js'), 'utf8');
  const playerCode = fs.readFileSync(path.join(REPO_ROOT, 'games/gravegain3dA/entities/player.js'), 'utf8');
  const sandbox = {
    window: {}, console, Math, Int8Array, Uint8Array, Uint16Array, Array, Object, JSON, Number, Boolean, String,
  };
  sandbox.window.GraveGainGameData = {
    Race: { HUMAN: 'human', ELF: 'elf', DWARF: 'dwarf', ORC: 'orc' },
    ClassType: { WARRIOR: 'warrior', TANK: 'tank', SUPPORT: 'support', MAGE: 'mage' },
    RaceData: {
      human: { maxHp: 100, hpRegen: 1, stamina: 100, speed: 200 },
      dwarf: { maxHp: 120, hpRegen: 1, stamina: 100, speed: 180 },
    },
    ClassData: {},
  };
  vm.createContext(sandbox);
  vm.runInContext(collCode, sandbox, { filename: 'collision.js' });
  vm.runInContext(playerCode, sandbox, { filename: 'player.js' });
  return {
    PhysicsController: sandbox.window.GraveGainPhysicsController,
    PlayerEntity: sandbox.window.GraveGainPlayerEntity,
  };
}

const { PhysicsController, PlayerEntity } = loadPhysicsAndPlayer();
const PC = new PhysicsController();
const PCS = PhysicsController;

const flat = (n, v) => Array.from({ length: n }, () => Array.from({ length: n }, () => v));
function boxedArena(n, heights, ceilings) {
  const grid = flat(n, 0);
  for (let i = 0; i < n; i++) { grid[i][0] = 1; grid[i][n - 1] = 1; grid[0][i] = 1; grid[n - 1][i] = 1; }
  const h = heights || new Int8Array(n * n);
  const c = ceilings || new Uint16Array(n * n).fill(192);
  return { grid, heights: h, ceilings: c, gridSize: n, stepH: 24, defaultCeiling: 144 };
}

// 1. Circle-vs-wall collision + sand (tile 6) walkability
{
  const t = boxedArena(6);
  t.grid[2][2] = 6; // SAND tile must be walkable in 3dA
  assert.equal(PC.isColliding(2 * 48 + 24, 2 * 48 + 24, 16, t), false, 'open & sand floor pass');
  assert.equal(PC.isColliding(24, 24, 16, t), true, 'wall tile blocks');
  assert.equal(PC.isColliding(48 + 15, 2 * 48 + 24, 16, t), true, 'circle radius touching wall blocks');
  assert.equal(PC.isColliding(48 + 17, 2 * 48 + 24, 16, t), false, 'circle radius clearing wall passes');
  assert.equal(PC.isColliding(-10, 100, 8, t), true, 'outside map blocks');
}

// 2. High-speed movement stops flush at walls (zero tunneling)
{
  const t = boxedArena(10);
  const ent = { x: 5 * 48, y: 5 * 48 + 24, yElevation: 0, radius: 16 };
  for (let i = 0; i < 60; i++) {
    PC.moveEntityWithCollision(ent, 30, 0, t, [], 42);
    const tx = Math.floor(ent.x / 48), ty = Math.floor(ent.y / 48);
    assert.notEqual(t.grid[tx][ty], 1, `never inside east wall (step ${i})`);
  }
  assert.ok(ent.x <= 9 * 48 - 16 + 0.01, `clamped cleanly outside east wall (x=${ent.x})`);
}

// 3. Floor-phasing prevention: walking/running/jumping onto raised terraces NEVER leaves yElevation < gy
{
  const h = new Int8Array(100);
  // Step staircase along x=3..6 on row y=5, leading onto a level-4 plateau at x=7..8
  h[5 * 10 + 3] = 1; // 24
  h[5 * 10 + 4] = 2; // 48
  h[5 * 10 + 5] = 3; // 72
  h[5 * 10 + 6] = 4; // 96
  h[5 * 10 + 7] = 4; // 96
  h[5 * 10 + 8] = 4; // 96
  const t = boxedArena(10, h);
  const player = new PlayerEntity('human', 'warrior');
  player.x = 2 * 48 + 24;
  player.y = 5 * 48 + 24;
  player.yaw = -Math.PI / 2; // forward (-sinYaw, -cosYaw) = (+1, 0)
  player.gy = PCS.supportHeightAt(t, player.x, player.y, player.radius);
  player.yElevation = player.gy;

  const input = { keys: { KeyW: true, ShiftLeft: true }, joystick: null };
  for (let frame = 0; frame < 80; frame++) {
    player.update(1 / 60, input, PC, t);
    const floorH = PCS.supportHeightAt(t, player.x, player.y, player.radius);
    assert.ok(player.yElevation >= floorH - 0.001, `never below floor on stairs (frame ${frame}: y=${player.yElevation}, floor=${floorH})`);
  }
  assert.ok(player.x > 6 * 48, `climbed full 4-level staircase (x=${player.x})`);
  assert.ok(player.yElevation >= 96 - 0.01, `standing atop level-4 terrace (y=${player.yElevation})`);
}

// 4. Jumping while crossing onto a raised terrace NEVER dips below destination floor
{
  const h = new Int8Array(64);
  h[4 * 8 + 3] = 1; // 24
  const t = boxedArena(8, h);
  const player = new PlayerEntity('human', 'warrior');
  player.x = 2 * 48 + 46; // right on the step edge
  player.y = 4 * 48 + 24;
  player.yaw = -Math.PI / 2;
  player.gy = PCS.supportHeightAt(t, player.x, player.y, player.radius);
  player.yElevation = player.gy;

  const input = { keys: { KeyW: true, Space: true }, joystick: null };
  for (let frame = 0; frame < 45; frame++) {
    player.update(1 / 60, input, PC, t);
    const floorH = PCS.supportHeightAt(t, player.x, player.y, player.radius);
    assert.ok(player.yElevation >= floorH - 0.001, `mid-jump never phases under raised tile (frame ${frame}: y=${player.yElevation}, floor=${floorH})`);
  }
}

// 5. Two-level cliff blocks grounded horizontal walk, but jumping high enough clears onto it
{
  const h = new Int8Array(64);
  h[4 * 8 + 4] = 2; // 48px sheer cliff
  const t = boxedArena(8, h);
  const ent = { x: 3 * 48 + 24, y: 4 * 48 + 24, yElevation: 0, gy: 0, radius: 16, grounded: true, platVy: 0 };
  for (let i = 0; i < 20; i++) {
    PC.moveEntityWithCollision(ent, 12, 0, t, [], 42);
  }
  assert.ok(ent.x <= 4 * 48 - 7.9, `grounded entity blocked by 2-level cliff (x=${ent.x})`);

  // Now lift entity to jump apex (30px high -> within 24px step of 48px ledge)
  ent.yElevation = 30;
  ent.grounded = false;
  for (let i = 0; i < 10; i++) {
    PC.moveEntityWithCollision(ent, 12, 0, t, [], 42);
  }
  assert.ok(ent.x >= 4 * 48, `jumping entity clears 2-level cliff (x=${ent.x})`);
}

// 6. Ceiling clamp prevents jumping/jetpacking through the ceiling
{
  const c = new Uint16Array(64).fill(120);
  const t = boxedArena(8, new Int8Array(64), c);
  const player = new PlayerEntity('human', 'warrior');
  player.x = 3 * 48 + 24;
  player.y = 3 * 48 + 24;
  player.yElevation = 0;
  player.gy = 0;
  const input = { keys: { Space: true }, joystick: null };
  for (let frame = 0; frame < 90; frame++) {
    input.keys.Space = true; // continuous jetpack thrust
    player.update(1 / 60, input, PC, t);
    assert.ok(player.yElevation <= 120 - 42 + 0.01, `player head clamped below ceiling (y=${player.yElevation})`);
  }
}

// 7. Overlap recovery nudges entity out of solid wall cleanly
{
  const t = boxedArena(6);
  const ent = { x: 40, y: 2 * 48 + 24, yElevation: 0, radius: 16 };
  assert.equal(PC.isColliding(ent.x, ent.y, ent.radius, t), true, 'initially overlapping wall');
  const recovered = PCS.resolveOverlap(ent, t);
  assert.equal(recovered, true, 'resolveOverlap succeeded');
  assert.equal(PC.isColliding(ent.x, ent.y, ent.radius, t), false, 'no longer colliding after recovery');
}

console.log('collision.unit: all assertions passed');
