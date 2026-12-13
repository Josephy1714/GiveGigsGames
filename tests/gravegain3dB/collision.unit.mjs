// GraveGain3dB collision contract tests (Node, no browser).
// Loads the real world/collision.js in a VM sandbox and proves the player
// cannot clip or phase through solid geometry: walls block, steps cap at
// one level, ground reads back terrace heights, and high-speed bodies stop
// at walls instead of tunneling through.
// Run: node tests/gravegain3dB/collision.unit.mjs
import { strict as assert } from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');

function loadPhysics() {
  const code = fs.readFileSync(path.join(REPO_ROOT, 'games/gravegain3dB/world/collision.js'), 'utf8');
  const sandbox = {
    window: {}, console, Math, Int8Array, Uint8Array, Array, Object, JSON, Number, Boolean, String,
  };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'collision.js' });
  return sandbox.window.GraveGainPhysicsController;
}

const PhysicsController = loadPhysics();
const PC = new PhysicsController();
const PCS = PhysicsController; // static helpers: groundHeightAt, stepReachable

// Small synthetic tilemap: 6x6, border walls, flat floor, one raised tile.
function makeTilemap(grid, heights, stepH = 24) {
  const size = grid.length;
  return {
    grid, heights, gridSize: size, stepH,
    arena: null,
    wallBaseAt: () => 0,
    groundRef: null,
  };
}
const flat = (n, v) => Array.from({ length: n }, () => Array.from({ length: n }, () => v));
function boxedArena(n, heights) {
  const grid = flat(n, 0);
  for (let i = 0; i < n; i++) { grid[i][0] = 1; grid[i][n - 1] = 1; grid[0][i] = 1; grid[n - 1][i] = 1; }
  return { grid, heights: heights || new Int8Array(n * n), gridSize: n, stepH: 24, arena: null, groundRef: new Int8Array(n * n) };
}

// --- isColliding: walls block, floors pass, radius respected ---
{
  const t = boxedArena(6);
  const tilemap = makeTilemap(t.grid, t.heights);
  assert.equal(PC.isColliding(2 * 48 + 24, 2 * 48 + 24, 8, tilemap, []), false, 'open floor passes');
  assert.equal(PC.isColliding(24, 24, 8, tilemap, []), true, 'wall tile blocks');
  assert.equal(PC.isColliding(48 - 7, 2 * 48 + 24, 8, tilemap, []), true, 'radius reaches into wall');
  assert.equal(PC.isColliding(48 + 9, 2 * 48 + 24, 8, tilemap, []), false, 'radius clears wall');
  assert.equal(PC.isColliding(-100, -100, 8, tilemap, []), true, 'outside map is solid');
}

// --- stepReachable: climbs capped at one level, drops always pass ---
{
  const heights = new Int8Array(36);
  heights[2 * 6 + 2] = 1;
  heights[3 * 6 + 3] = 2;
  const t = boxedArena(6, heights);
  const tilemap = makeTilemap(t.grid, t.heights);
  const ax = 1 * 48 + 24, ay = 1 * 48 + 24; // level 0
  const bx = 2 * 48 + 24, by = 2 * 48 + 24; // level 1
  const cx = 3 * 48 + 24, cy = 3 * 48 + 24; // level 2
  assert.equal(PCS.stepReachable(tilemap, ax, ay, bx, by), true, 'one-level climb');
  assert.equal(PCS.stepReachable(tilemap, ax, ay, cx, cy), false, 'two-level climb rejected');
  assert.equal(PCS.stepReachable(tilemap, cx, cy, ax, ay), true, 'any drop passes');
}

// --- groundHeightAt: reads terrace heights ---
{
  const heights = new Int8Array(36);
  heights[2 * 6 + 2] = 2;
  const t = boxedArena(6, heights);
  const tilemap = makeTilemap(t.grid, t.heights);
  assert.equal(PCS.groundHeightAt(tilemap, 2 * 48 + 24, 2 * 48 + 24), 48, 'terrace height reads');
  assert.equal(PCS.groundHeightAt(tilemap, 3 * 48 + 24, 3 * 48 + 24), 0, 'flat ground reads');
}

// --- moveEntityWithCollision: high-speed bodies stop at walls (no tunneling) ---
{
  const t = boxedArena(10);
  const tilemap = makeTilemap(t.grid, t.heights);
  const ent = { x: 5 * 48, y: 5 * 48 + 24, yElevation: 0, radius: 16 };
  // Sprint straight at the east wall at wallrun-boost speeds.
  for (let i = 0; i < 200; i++) {
    PC.moveEntityWithCollision(ent, 14, 0, tilemap, [], 48);
    const tx = Math.floor(ent.x / 48), ty = Math.floor(ent.y / 48);
    assert.ok(t.grid[tx][ty] !== 1, `never inside wall (step ${i}, tile ${tx},${ty})`);
    if (tx >= 8) break;
  }
  const tx = Math.floor(ent.x / 48);
  assert.ok(tx <= 8, `stopped at the wall, tile ${tx}`);
  // Falling onto a terrace lands on it instead of phasing through.
  const h = new Int8Array(100);
  h[5 * 10 + 5] = 1;
  const t2 = boxedArena(10, h);
  const tm2 = makeTilemap(t2.grid, t2.heights);
  const faller = { x: 5 * 48 + 24, y: 5 * 48 + 24, yElevation: 500 };
  for (let i = 0; i < 120; i++) {
    faller.yElevation -= 12;
    // Mirror the player landing rule: ground = terrace height.
    const ground = PCS.groundHeightAt(tm2, faller.x, faller.y);
    if (faller.yElevation <= ground) { faller.yElevation = ground; break; }
  }
  assert.equal(faller.yElevation, 24, 'lands exactly on the terrace level');
}

// --- contact rejection: pushing into a wall from contact never enters it ---
{
  const t = boxedArena(6);
  const tilemap = makeTilemap(t.grid, t.heights);
  const ent = { x: 48 + 12 + 1, y: 2 * 48 + 24, radius: 12, yElevation: 0 }; // 1px gap
  for (let i = 0; i < 40; i++) {
    PC.moveEntityWithCollision(ent, -5, 0, tilemap, [], 48);
    const tx = Math.floor((ent.x - 0.01) / 48);
    assert.ok(t.grid[tx][2] !== 1, `never inside the wall (x=${ent.x.toFixed(1)})`);
  }
  assert.ok(ent.x >= 48 + 12, `held outside the wall face (x=${ent.x.toFixed(1)})`);
}

// --- supportFloorAt: terrace always bases arena rooms; thin decks catch falls ---
{
  const heights = new Int8Array(100);
  // Elevated terrace at tile (5,5) = level 1 (24 units).
  heights[5 * 10 + 5] = 1;
  const t = boxedArena(10, heights);
  const tilemap = makeTilemap(t.grid, t.heights);
  const x = 5 * 48 + 24, z = 5 * 48 + 24;
  tilemap.arena = {
    room: { x: 3, y: 3, w: 5, h: 5 },
    overlookRooms: [],
    surfaces: [
      // Deck gap at this xz: only a thin high platform nearby, not under feet.
      { minX: x + 40, maxX: x + 80, minZ: z - 20, maxZ: z + 20, top: 42 + 24, bottom: 34 + 24, level: 1 },
      // Thin deck that a fast fall can skip without sweep.
      { minX: x - 20, maxX: x + 20, minZ: z - 20, maxZ: z + 20, top: 42 + 24, bottom: 34 + 24, level: 1 }
    ]
  };
  // Standing in an arena room with no deck underfoot must land on terrace 24,
  // never absolute 0 (the old phasing bug).
  assert.equal(PCS.supportFloorAt(tilemap, x, z, 30), 24, 'arena room keeps terrace base');
  // Fall sweep: feet crossed the thin deck top this frame.
  assert.equal(
    PCS.supportFloorAt(tilemap, x, z, 60, { prevY: 72 }),
    42 + 24,
    'thin deck catches a crossed fall'
  );
  // Drop-through ignores the current deck.
  assert.equal(
    PCS.supportFloorAt(tilemap, x, z, 65, { ignoreAbove: 66 }),
    24,
    'drop-through skips the current deck'
  );
  // Window sill absolute-at-0 must not pull elevated players under terrace.
  tilemap.arena.surfaces.push({
    minX: x - 10, maxX: x + 10, minZ: z - 10, maxZ: z + 10,
    top: 22, bottom: 0, level: 1
  });
  assert.equal(
    PCS.supportFloorAt(tilemap, x, z, 30),
    24,
    'low sill under terrace does not replace terrace floor'
  );
}

console.log('collision.unit: all assertions passed');
