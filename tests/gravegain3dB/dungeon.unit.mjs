// GraveGain3dB dungeon generation contract tests (Node, no browser).
// Loads the real world/dungeon-generator.js in a VM sandbox and asserts the
// structural invariants that keep the player from clipping or phasing:
// full connectivity, bounded steps, bridgeable moats, valid tiles/heights.
// Run: node tests/gravegain3dB/dungeon.unit.mjs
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
  const code = fs.readFileSync(path.join(REPO_ROOT, 'games/gravegain3dB/world/dungeon-generator.js'), 'utf8');
  const seededMath = Object.create(Math);
  seededMath.random = mulberry32(seed);
  const sandbox = {
    window: {}, console, Math: seededMath,
    Int8Array, Uint8Array, Uint16Array, Array, Object, JSON, Number, Boolean, String, Error,
  };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'dungeon-generator.js' });
  return sandbox.window.GraveGainDungeonGenerator;
}

const TILE = { FLOOR: 0, WALL: 1, WATER: 2, TOXIC: 3, LAVA: 4 };
const sizeOf = (d) => d.gridSize;

function walkable(cell) {
  // Matches collision isColliding: solid wall + sand blockers.
  return cell !== 1 && cell !== 6;
}

function assertDungeonValid(DungeonGenerator, d, label) {
  const size = sizeOf(d);
  assert.equal(d.grid.length, size, `${label}: grid rows`);
  assert.equal(d.heights.length, size * size, `${label}: heights length`);
  // Tiles and heights are sane values.
  for (let x = 0; x < size; x++) {
    assert.equal(d.grid[x].length, size, `${label}: grid cols @${x}`);
    for (let y = 0; y < size; y++) {
      const c = d.grid[x][y];
      assert.ok(Number.isInteger(c) && c >= 0 && c <= 9, `${label}: tile range @${x},${y}`);
      const h = d.heights[y * size + x];
      assert.ok(Number.isInteger(h) && h >= 0 && h <= 3, `${label}: height range @${x},${y}`);
    }
  }
  // Required rooms exist: spawn anchor + an exit path (safespace or boss).
  assert.ok(d.spawnRoom, `${label}: spawn room`);
  assert.ok(d.rooms.length >= 2, `${label}: room count`);
  assert.ok(d.rooms.some((r) => r.type === 'safespace' || r.type === 'boss'), `${label}: exit room`);
  // Full connectivity: every room has a walkable tile reachable from spawn.
  const seen = new Uint8Array(size * size);
  const start = d.spawnRoom.cx * size + d.spawnRoom.cy;
  const queue = [start];
  seen[start] = 1;
  while (queue.length) {
    const cur = queue.pop();
    const cx = Math.floor(cur / size), cy = cur % size;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      if (!walkable(d.grid[nx][ny])) continue;
      const key = nx * size + ny;
      if (seen[key]) continue;
      seen[key] = 1;
      queue.push(key);
    }
  }
  for (const r of d.rooms) {
    let ok = false;
    for (let x = r.x; x < r.x + r.w && !ok; x++) {
      for (let y = r.y; y < r.y + r.h && !ok; y++) {
        if (walkable(d.grid[x][y]) && seen[x * size + y]) ok = true;
      }
    }
    assert.ok(ok, `${label}: room reachable (${r.type}@${r.cx},${r.cy})`);
  }
  // Terrace invariant: no walkable step exceeds one level (the anti-clip
  // guarantee — bigger drops always resolve through falling, never phasing).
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
  // Rooms never overlap (1-tile wall buffer is part of placement).
  for (let i = 0; i < d.rooms.length; i++) {
    for (let j = i + 1; j < d.rooms.length; j++) {
      const a = d.rooms[i], b = d.rooms[j];
      const overlap = a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
      assert.ok(!overlap, `${label}: rooms ${i}/${j} overlap`);
    }
  }
  // Moat rooms keep lava plus a walkable bridge spanning the strip.
  for (const r of d.rooms) {
    if (r.epic !== 'moat') continue;
    let lava = 0;
    for (let x = r.x; x < r.x + r.w; x++) {
      for (let y = r.y; y < r.y + r.h; y++) {
        if (d.grid[x][y] === TILE.LAVA) lava++;
      }
    }
    assert.ok(lava > 0, `${label}: moat has lava`);
    // Bridge: at least one full crossing row/column without lava.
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

const THEME_IDS = ['metallic_ship', 'elven_grove', 'dwarven_vault', 'orc_wastes', 'toxic_catacombs', 'stone_crypt', 'citadel_darkness'];
let floors = 0;
let grandhalls = 0;
let moats = 0;
for (const theme of THEME_IDS) {
  for (let seed = 1; seed <= 10; seed++) {
    const DungeonGenerator = loadDungeonGenerator(theme.length * 1000 + seed * 77);
    assert.ok(DungeonGenerator && DungeonGenerator.THEMES[theme], `theme registered: ${theme}`);
    const gen = new DungeonGenerator();
    const dungeon = gen.generate(1 + (seed % 5), theme);
    floors++;
    grandhalls += dungeon.rooms.filter((r) => r.epic === 'grandhall').length;
    moats += dungeon.rooms.filter((r) => r.epic === 'moat').length;
    assertDungeonValid(DungeonGenerator, dungeon, `${theme}#${seed}`);
  }
}
assert.ok(grandhalls > 0, `grand halls appear (${grandhalls}/70 floors)`);
assert.ok(moats > 0, `lava moats appear (${moats}/70 floors)`);
console.log(`dungeon.unit: all assertions passed (${floors} floors, ${grandhalls} grand halls, ${moats} moats)`);
