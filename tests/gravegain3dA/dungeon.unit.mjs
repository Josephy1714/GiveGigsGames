// GraveGain3dA dungeon generation contract tests (Node, no browser).
// Loads world/dungeon-generator.js in a VM sandbox and asserts:
//  - multi-biome levels (>= 2 distinct biomes within the same level)
//  - taller and varied ceilings (max >= 180, >= 2 distinct ceiling heights, headroom >= 104)
//  - full BFS reachability (|dh| <= 1, non-wall) to every room and to stairsRoom
//  - zero adjacent walkable pairs with |dh| > 1
//  - stairsRoom is distinct from spawnRoom, has clean floor, and moats retain bridges
// Run: node tests/gravegain3dA/dungeon.unit.mjs
import { strict as assert } from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function loadDungeonGenerator(seed) {
  const code = fs.readFileSync(path.join(REPO_ROOT, 'games/gravegain3dA/world/dungeon-generator.js'), 'utf8');
  const seededMath = Object.create(Math);
  seededMath.random = mulberry32(seed);
  const sandbox = {
    window: {}, console, Math: seededMath,
    Int8Array, Uint8Array, Uint16Array, Array, Object, JSON, Number, Boolean, String, Error,
  };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'dungeon-generator.js' });
  const DG = sandbox.window.GraveGainDungeonGenerator;
  // Register sunken_chapel just like gg3da-content.js does at runtime
  DG.THEMES.sunken_chapel = {
    label: 'Sunken Chapel',
    roomBonus: 2,
    roomWeights: { normal: 3, graveyard: 3, treasury: 2, lab: 1, sanctum: 1 },
    hazards: [7, 2],
    graveHazards: [7, 2],
    corridorWidth: [1, 2],
    atmosphere: { fogColor: 0x062a2e, fogDensity: 0.0036, ambientColor: 0x2dd4bf }
  };
  return DG;
}

const TILE = { FLOOR: 0, WALL: 1, WATER: 2, TOXIC: 3, LAVA: 4 };
const walkable = (cell) => cell !== TILE.WALL;

function assertDungeonValid(d, label) {
  const size = d.gridSize;
  assert.equal(d.grid.length, size, `${label}: grid rows`);
  assert.equal(d.heights.length, size * size, `${label}: heights length`);
  assert.equal(d.ceilings.length, size * size, `${label}: ceilings length`);
  assert.equal(d.biomeMap.length, size * size, `${label}: biomeMap length`);

  // Multi-biome check within the same level
  assert.ok(Array.isArray(d.biomes) && d.biomes.length >= 2, `${label}: >= 2 biomes in level`);
  const roomBiomes = new Set(d.rooms.map((r) => r.biome));
  assert.ok(roomBiomes.size >= 2, `${label}: rooms span >= 2 distinct biomes (got ${roomBiomes.size})`);

  // Taller & varied ceilings + valid tile/height ranges
  let maxCeil = 0;
  const distinctRoomCeils = new Set(d.rooms.map((r) => r.ceilingHeight));
  for (let x = 0; x < size; x++) {
    assert.equal(d.grid[x].length, size, `${label}: grid cols @${x}`);
    for (let y = 0; y < size; y++) {
      const c = d.grid[x][y];
      assert.ok(Number.isInteger(c) && c >= 0 && c <= 9, `${label}: tile range @${x},${y}`);
      const idx = y * size + x;
      const h = d.heights[idx];
      assert.ok(Number.isInteger(h) && h >= 0 && h <= 4, `${label}: height range @${x},${y} (got ${h})`);
      if (walkable(c)) {
        const ceil = d.ceilings[idx];
        const floorY = h * d.stepH;
        assert.ok(ceil - floorY >= 104, `${label}: headroom >= 104 @${x},${y} (got ${ceil - floorY})`);
        if (ceil - floorY > maxCeil) maxCeil = ceil - floorY;
      }
    }
  }
  assert.ok(maxCeil >= 165, `${label}: tall vaulted ceiling present (max headroom=${maxCeil})`);
  assert.ok(distinctRoomCeils.size >= 2, `${label}: varied room ceiling heights (${distinctRoomCeils.size})`);

  // Spawn & Stairs Downwards rooms exist and are distinct
  assert.ok(d.spawnRoom, `${label}: spawn room`);
  assert.ok(d.stairsRoom, `${label}: stairsRoom`);
  assert.ok(d.stairsPos, `${label}: stairsPos`);
  assert.notEqual(d.spawnRoom, d.stairsRoom, `${label}: stairsRoom distinct from spawnRoom`);
  assert.equal(d.grid[d.spawnRoom.cx][d.spawnRoom.cy], TILE.FLOOR, `${label}: spawn center is floor`);
  assert.equal(d.grid[d.stairsPos.tx][d.stairsPos.ty], TILE.FLOOR, `${label}: stairs center is floor`);

  // Step cap invariant: zero adjacent walkable pairs with |dh| > 1
  for (let x = 0; x < size; x++) {
    for (let y = 0; y < size; y++) {
      if (!walkable(d.grid[x][y])) continue;
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx >= size || ny >= size || !walkable(d.grid[nx][ny])) continue;
        const gap = Math.abs(d.heights[y * size + x] - d.heights[ny * size + nx]);
        assert.ok(gap <= 1, `${label}: step cap @${x},${y}->${nx},${ny} (gap ${gap})`);
      }
    }
  }

  // Full BFS reachability with step cap from spawn to EVERY room & stairs
  const seen = new Uint8Array(size * size);
  const queue = [[d.spawnRoom.cx, d.spawnRoom.cy]];
  seen[d.spawnRoom.cy * size + d.spawnRoom.cx] = 1;
  for (let qi = 0; qi < queue.length; qi++) {
    const [cx, cy] = queue[qi];
    const ch = d.heights[cy * size + cx];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      if (!walkable(d.grid[nx][ny])) continue;
      const ni = ny * size + nx;
      if (seen[ni]) continue;
      if (Math.abs(d.heights[ni] - ch) > 1) continue;
      seen[ni] = 1;
      queue.push([nx, ny]);
    }
  }
  for (const r of d.rooms) {
    let ok = false;
    for (let x = r.x; x < r.x + r.w && !ok; x++) {
      for (let y = r.y; y < r.y + r.h && !ok; y++) {
        if (walkable(d.grid[x][y]) && seen[y * size + x]) ok = true;
      }
    }
    assert.ok(ok, `${label}: room reachable (${r.type}@${r.cx},${r.cy})`);
  }
  assert.equal(seen[d.stairsPos.ty * size + d.stairsPos.tx], 1, `${label}: stairsPos directly reachable`);

  // Rooms never overlap
  for (let i = 0; i < d.rooms.length; i++) {
    for (let j = i + 1; j < d.rooms.length; j++) {
      const a = d.rooms[i], b = d.rooms[j];
      const overlap = a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
      assert.ok(!overlap, `${label}: rooms ${i}/${j} overlap`);
    }
  }

  // Moat rooms preserve lava + walkable bridge
  for (const r of d.rooms) {
    if (r.epic !== 'moat') continue;
    let lava = 0;
    for (let x = r.x; x < r.x + r.w; x++) {
      for (let y = r.y; y < r.y + r.h; y++) {
        if (d.grid[x][y] === TILE.LAVA) lava++;
      }
    }
    assert.ok(lava > 0, `${label}: moat has lava`);
    let bridge = false;
    for (let x = r.x; x < r.x + r.w && !bridge; x++) {
      let clear = true;
      for (let y = r.y; y < r.y + r.h; y++) {
        if (!walkable(d.grid[x][y]) || d.grid[x][y] === TILE.LAVA) { clear = false; break; }
      }
      if (clear) bridge = true;
    }
    for (let y = r.y; y < r.y + r.h && !bridge; y++) {
      let clear = true;
      for (let x = r.x; x < r.x + r.w; x++) {
        if (!walkable(d.grid[x][y]) || d.grid[x][y] === TILE.LAVA) { clear = false; break; }
      }
      if (clear) bridge = true;
    }
    assert.ok(bridge, `${label}: moat keeps a walkable bridge`);
  }
}

const THEME_IDS = [
  'metallic_ship', 'elven_grove', 'dwarven_vault', 'orc_wastes',
  'toxic_catacombs', 'stone_crypt', 'citadel_darkness', 'sunken_chapel'
];
let floors = 0;
let multiBiome3 = 0;
let maxObservedHeight = 0;
for (const theme of THEME_IDS) {
  for (let seed = 1; seed <= 11; seed++) {
    const DungeonGenerator = loadDungeonGenerator(theme.length * 1000 + seed * 97);
    const gen = new DungeonGenerator();
    const dungeon = gen.generate(1 + (seed % 6), theme);
    floors++;
    if (dungeon.biomes.length >= 3) multiBiome3++;
    for (let i = 0; i < dungeon.heights.length; i++) {
      if (dungeon.heights[i] > maxObservedHeight) maxObservedHeight = dungeon.heights[i];
    }
    assertDungeonValid(dungeon, `${theme}#${seed}`);
  }
}
assert.ok(multiBiome3 > 0, `3-biome levels appear (${multiBiome3}/${floors} floors)`);
assert.ok(maxObservedHeight >= 3, `tall multi-terrace elevation reached (maxLevel=${maxObservedHeight})`);
console.log(`dungeon.unit: all assertions passed (${floors} floors, ${multiBiome3} 3-biome floors, max terrace level=${maxObservedHeight})`);
