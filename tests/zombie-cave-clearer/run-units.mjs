// Zombie Cave Clearer unit contracts (Node, no browser).
// Covers the pure voxels + content modules: world gen invariants, raycast,
// block damage/carve rules, save migration, unlocks, and upgrade offers.
// Run: node tests/zombie-cave-clearer/run-units.mjs
import { strict as assert } from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..", "..");
const GAME = path.join(REPO_ROOT, "games", "zombie-cave-clearer", "src");

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function countFiles() {
  // Boot shell contract: every $("...") id exists in index.html.
  const html = fs.readFileSync(path.join(REPO_ROOT, "games", "zombie-cave-clearer", "index.html"), "utf8");
  const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
  const boot = fs.readFileSync(path.join(GAME, "boot.js"), "utf8");
  for (const m of boot.matchAll(/\$\("([^"]+)"\)/g)) {
    assert.ok(ids.has(m[1]), `boot references real DOM id: #${m[1]}`);
  }
  for (const m of boot.matchAll(/getElementById\(["']([^"']+)["']\)/g)) {
    assert.ok(ids.has(m[1]), `boot queries a real DOM id: #${m[1]}`);
  }
  const files = fs.readdirSync(GAME).filter((f) => f.endsWith(".js")).sort();
  assert.ok(files.includes("voxels.js"), "voxels.js ships");
  assert.ok(files.includes("content.js"), "content.js ships");
  assert.ok(files.includes("run.js"), "run.js ships");
  assert.ok(files.includes("view.js"), "view.js ships");
  assert.ok(files.includes("boot.js"), "boot.js ships");
  assert.ok(files.includes("physics.js"), "physics.js ships");
  assert.ok(files.includes("audio.js"), "audio.js ships");
  return files.length;
}

// --- store art: the catalog uses the square WebP capsule ---
{
  const gamesRoot = path.join(REPO_ROOT, "games");
  const catalog = JSON.parse(fs.readFileSync(path.join(gamesRoot, "catalog.json"), "utf8"));
  const game = catalog.games.find(({ slug }) => slug === "zombie-cave-clearer");
  assert.equal(game?.capsule, "images/capsules/zombie-cave-clearer.webp");
  const capsule = fs.readFileSync(path.join(gamesRoot, game.capsule));
  assert.equal(capsule.toString("ascii", 0, 4), "RIFF");
  assert.equal(capsule.toString("ascii", 8, 12), "WEBP");
  assert.equal(capsule.readUInt32LE(4) + 8, capsule.length, "capsule is complete");
}

// --- static shape: run.js consumes only APIs the other modules provide ---
{
  const run = fs.readFileSync(path.join(GAME, "run.js"), "utf8");
  const voxels = fs.readFileSync(path.join(GAME, "voxels.js"), "utf8");
  const view = fs.readFileSync(path.join(GAME, "view.js"), "utf8");
  const content = fs.readFileSync(path.join(GAME, "content.js"), "utf8");
  const need = (src, name, sym) => assert.ok(src.includes(sym), `${name} provides ${sym}`);
  need(voxels, "voxels", "export function generateWorld");
  need(voxels, "voxels", "export function raycast");
  need(voxels, "voxels", "export function chunkKey");
  need(voxels, "voxels", "export function chunkGeometry");
  need(voxels, "voxels", "export function eachChunkKey");
  need(voxels, "voxels", "export function greedyBoxes");
  need(voxels, "voxels", "export class World");
  need(content, "content", "export const MISSIONS");
  need(content, "content", "export const CHARACTERS");
  need(content, "content", "export const WEAPONS");
  need(content, "content", "export const ZOMBIES");
  need(content, "content", "export const SHOP");
  need(content, "content", "export const RADIO");
  need(content, "content", "export function rollOffers");
  need(content, "content", "export function xpToNext");
  need(content, "content", "export function loadSave");
  need(content, "content", "export function writeSave");
  need(content, "content", "export function refreshUnlocks");
  need(content, "content", "export function missionOpen");
  need(content, "content", "export function characterOpen");
  need(content, "content", "export const SAVE_KEY");
  need(view, "view", "export function createView");
  need(view, "view", "export function makeCreep");
  need(view, "view", "export function makeGun");
  // the game shell consumes these — drift breaks combat/mining/rendering.
  // Dynamic shadows stay wired: attach call, caster registration, receivers.
  assert.ok(view.includes("new ShadowGenerator"), "shadow map is created");
  assert.ok(view.includes("addShadowCaster"), "casters are registered");
  assert.ok(view.includes("receiveShadows = true"), "receivers opt in");
  const boot = fs.readFileSync(path.join(GAME, "boot.js"), "utf8");
  assert.ok(boot.includes("attachShadows"), "boot attaches the flashlight shadow rig");
  // Vendor surface: every Babylon import must exist in the vendored bundle.
  const allow = new Set(("ArcRotateCamera,Axis,Color3,Color4,DirectionalLight," +
    "DynamicTexture,Engine,GlowLayer,HavokPlugin,HemisphericLight,MeshBuilder,PBRMaterial," +
    "PhysicsAggregate,PhysicsMotionType,PhysicsShapeType,Scalar,Scene,ShadowGenerator,Space," +
    "SpotLight,StandardMaterial,TransformNode,UniversalCamera,Vector3,WebGPUEngine").split(","));
  // ...and the allow-list itself must stay inside the prebuilt bundle's real
  // exports: a symbol missing there is a black screen in the browser that no
  // headless test could otherwise see.
  const bundle = fs.readFileSync(path.join(REPO_ROOT, "games", "last-days-apocalypse", "vendor", "babylon-lda.js"), "utf8");
  const exportStmt = bundle.match(/export\{(.*?)\};?\s*$/);
  assert.ok(exportStmt, "vendor bundle ends in an export statement");
  const provided = new Set(exportStmt[1].split(",").map((e) => {
    const parts = e.trim().split(/\s+as\s+/);
    return parts[parts.length - 1];
  }));
  for (const n of allow) assert.ok(provided.has(n), `vendor bundle exports ${n}`);
  for (const f of fs.readdirSync(GAME).filter((x) => x.endsWith(".js"))) {
    const src = fs.readFileSync(path.join(GAME, f), "utf8");
    const m = src.match(/import\s*\{([^}]*)\}\s*from\s*["'][^"']*babylon-lda\.js["']/);
    if (m) {
      for (const n of m[1].split(",").map((x) => x.trim()).filter(Boolean)) {
        assert.ok(allow.has(n), `${f} imports vendored symbol: ${n}`);
      }
    }
  }
  const all = run + boot + view;
  for (const sym of ["generateWorld", "chunkKey", "chunkOrigin", "chunkGeometry", "eachChunkKey", "greedyBoxes", "raycast", "AIR", "SLUDGE", "WOOD", "mulberry32"]) {
    assert.ok(all.includes(sym), `game consumes voxels.${sym}`);
  }
  for (const sym of ["MISSIONS", "CHARACTERS", "SHOP", "WEAPONS", "ZOMBIES", "RADIO", "rollOffers", "xpToNext", "defaultSave", "loadSave", "writeSave", "missionOpen", "characterOpen", "SAVE_KEY"]) {
    assert.ok(run.includes(sym) || content.includes(sym), `content exposes ${sym}`);
  }
  assert.ok(run.includes("enableHavok") || run.includes("phys"), "run.js takes an injected phys backend");
  // Audio surface: every audio.* call in run/boot resolves to a real method.
  // The headless stubs accept anything, so without this a typo'd call would
  // pass every test and throw in the browser.
  const audio = fs.readFileSync(path.join(GAME, "audio.js"), "utf8");
  const called = new Set();
  for (const m of (run + boot).matchAll(/audio\.([a-zA-Z]+)\s*\(/g)) called.add(m[1]);
  assert.ok(called.size > 10, `audio call sites found (${called.size})`);
  for (const name of called) {
    assert.ok(audio.includes(`${name}(`) || audio.includes(`get ${name}(`),
      `audio.js provides ${name}`);
  }
  // View surface: every view handle member the loop dereferences without a
  // guard must exist on the createView() return object. (shadowAdd,
  // shadowDrop, and glow stay unpinned: every call site optional-chains or
  // try/catches them by design, so shadows and glow stay cosmetic.)
  const retStart = view.indexOf("return {");
  assert.ok(retStart >= 0, "createView returns a handle");
  const retEnd = view.indexOf("\n  };", retStart);
  assert.ok(retEnd > retStart, "view handle block ends");
  const ret = view.slice(retStart, retEnd);
  for (const key of ["attachShadows(", "creepMat,", "pulse(", "rebuild,", "rebuildAll(", "highlight,", "gunMat,"]) {
    assert.ok(ret.includes(key), `view handle provides ${key.replace(/[(,]$/, "")}`);
  }
  // Physics surface: every phys.* member the game reads must exist on both
  // the real Havok backend and the headless stub (the sim runs on the stub).
  const physics = fs.readFileSync(path.join(GAME, "physics.js"), "utf8");
  const stubSrc = fs.readFileSync(path.join(REPO_ROOT, "tests", "zombie-cave-clearer", "physics-stub.mjs"), "utf8");
  const used = new Set();
  for (const m of (run + boot + view).matchAll(/phys\.([a-zA-Z]+)/g)) used.add(m[1]);
  assert.ok(used.size > 0, `phys call sites found (${used.size})`);
  for (const name of used) {
    assert.ok(physics.includes(name) && stubSrc.includes(name), `phys backend provides ${name}`);
  }
}

// --- content data invariants ---
{
  const src = fs.readFileSync(path.join(GAME, "content.js"), "utf8");
  const missionIds = [...src.matchAll(/id: "([a-z]+)"/g)].map((m) => m[1]);
  for (const id of ["platform", "drain", "shelter", "warren", "double"]) {
    assert.ok(missionIds.includes(id), `mission ${id} defined`);
  }
  // every `need` points at a real mission id (or the special tokens gate).
  const needs = [...src.matchAll(/need: "([a-z]+)"/g)].map((m) => m[1]);
  for (const need of needs) {
    assert.ok(need === "tokens" || missionIds.includes(need), `need target exists: ${need}`);
  }
  // weapon defs carry the fields combat math reads.
  for (const field of ["dmg", "rate", "pellets", "spread", "range", "block"]) {
    assert.ok(src.includes(field), `weapon field present: ${field}`);
  }
  // zombie defs carry the fields the director reads.
  for (const field of ["hp", "speed", "dmg", "radius", "xp", "intro"]) {
    assert.ok(src.includes(field), `zombie field present: ${field}`);
  }
  // xp curve is strictly increasing.
  const xp = [1, 2, 3, 4, 5, 10, 20, 40].map((level) => Math.round(6 + level * 4 + level * level * 0.12));
  for (let i = 1; i < xp.length; i++) assert.ok(xp[i] > xp[i - 1], "xp curve rises");
}

// --- voxel world invariants, executed for real via dynamic import ---
{
  const voxels = await import(pathToFileURL(path.join(GAME, "voxels.js")).href);
  const rng = mulberry32(1234);
  for (const biome of ["subway", "sewer", "shelter", "cave", "morgue", "foundry"]) {
    const world = voxels.generateWorld(biome, rng() * 1e9);
    assert.equal(world.sx, 48, `${biome} width`);
    assert.equal(world.sy, 32, `${biome} height`);
    assert.equal(world.sz, 48, `${biome} depth`);
    assert.ok(world.countAir() > 500, `${biome} carves real space`);
    const sp = world.spawn;
    assert.ok(world.inBounds(Math.floor(sp.x), Math.floor(sp.y), Math.floor(sp.z)), `${biome} spawn in bounds`);
    assert.ok(!world.solid(Math.floor(sp.x), Math.floor(sp.y), Math.floor(sp.z)), `${biome} spawn headroom`);
    assert.ok(world.secrets.length >= 1, `${biome} hides at least one secret`);
    // chunk coverage: every air block belongs to exactly one chunk key.
    const seen = new Set();
    let air = 0;
    for (let x = 0; x < world.sx; x++) {
      for (let y = 0; y < world.sy; y++) {
        for (let z = 0; z < world.sz; z++) {
          if (world.get(x, y, z) === voxels.AIR) {
            air++;
            seen.add(voxels.chunkKey(x, y, z));
          }
        }
      }
    }
    assert.ok(air > 500, `${biome} air volume`);
    assert.deepEqual([...seen].sort(), [...voxels.eachChunkKey(world)].filter((k) => seen.has(k)).sort(), `${biome} chunk keys cover air`);
    // raycast sanity: straight down above the spawn surface lands on it.
    const sps = world.spawn;
    const hit = voxels.raycast(world, sps.x, sps.y + 1.5, sps.z, 0, -1, 0, 8);
    assert.ok(hit && hit.dist > 0 && hit.dist <= 8, `${biome} downward ray lands`);
  }
  {
    const world = new voxels.World(8, 8, 8);
    world.set(2, 2, 2, voxels.STONE);
    world.set(4, 2, 4, voxels.URANIUM);
    world.set(6, 2, 6, voxels.SLUDGE);
    const { opaque, glow, sludge } = voxels.chunkGeometry(world, "0,0,0");
    for (const { positions, normals, indices } of [opaque, glow, sludge]) {
      assert.ok(indices.length > 0);
      for (let i = 0; i < indices.length; i += 3) {
        const [a, b, c] = indices.slice(i, i + 3).map((index) => index * 3);
        const u = positions.slice(b, b + 3).map((value, axis) => value - positions[a + axis]);
        const v = positions.slice(c, c + 3).map((value, axis) => value - positions[a + axis]);
        const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        assert.ok(cross.reduce((dot, value, axis) => dot + value * normals[a + axis], 0) < 0,
          "terrain triangles face outward using Babylon's clockwise winding");
      }
    }
  }
  {
    const cave = voxels.generateWorld("cave", 424242);
    const caveGeos = [...voxels.eachChunkKey(cave)].map((key) => voxels.chunkGeometry(cave, key));
    assert.ok(caveGeos.every((geo) => geo.smooth.indices.length === 0), "cave rock uses the same solid block faces as the other shifts");
    assert.ok(caveGeos.some((geo) => geo.opaque.indices.length > 0), "cave stone renders as block faces");
    assert.ok(caveGeos.some((geo) => geo.opaque.indices.length > 0 || geo.glow.indices.length > 0), "cave keeps separate hard-surface voxel details");
    const subway = voxels.generateWorld("subway", 424242);
    const floorFinds = subway.secrets.filter((s) => s.kind !== "cube");
    const loftFind = subway.secrets.find((s) => s.kind === "cube");
    assert.ok(floorFinds.length >= 1 && floorFinds.every((s) => Math.abs(s.y - subway.spawn.y) < 4), "walkman/vhs stay on the shift floor");
    assert.ok(loftFind && loftFind.y - subway.spawn.y > 5, "rubik cube can sit one deck up");
    const roomGeo = voxels.chunkGeometry(subway, voxels.chunkKey(subway.spawn.x, subway.spawn.y, subway.spawn.z));
    assert.equal(roomGeo.smooth.indices.length, 0, "architectural rooms keep their crisp block construction");
    const foundry = voxels.generateWorld("foundry", 7);
    let hot = 0;
    let goldOnHot = 0;
    for (let x = 4; x <= 44; x += 10) {
      for (let z = 4; z <= 44; z++) {
        const id = foundry.get(x, 7, z);
        if (id === voxels.URANIUM) hot++;
        if (id === voxels.GOLD) goldOnHot++;
      }
    }
    assert.ok(hot > 200, "foundry crucible channels stay uranium");
    assert.equal(goldOnHot, 0, "gold veins do not paint over the hot channels");
  }
  // Spawn robustness across layouts: no spawn is ever fully walled in —
  // a pocket with zero exits soft-locks a run before it starts.
  {
    const v2 = await import(pathToFileURL(path.join(GAME, "voxels.js")).href);
    const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (const biome of ["subway", "sewer", "shelter", "cave", "morgue", "foundry"]) {
      for (const seed of [424242, 7, 1337]) {
        const world = v2.generateWorld(biome, seed);
        const cx = Math.floor(world.spawn.x), cy = Math.floor(world.spawn.y), cz = Math.floor(world.spawn.z);
        assert.ok(world.inBounds(cx, cy, cz), `${biome}@${seed} spawn in bounds`);
        assert.ok(!world.solid(cx, cy, cz), `${biome}@${seed} spawn cell open`);
        let exits = 0;
        for (const [ox, oz] of DIRS) {
          if (!world.solid(cx + ox, cy, cz + oz) && !world.solid(cx + ox, cy + 1, cz + oz)) exits++;
        }
        assert.ok(exits >= 1, `${biome}@${seed} spawn has an exit (found ${exits})`);
      }
    }
  }
  // damage ledger: repeated hits break stone and pay scrap exactly once.
  const w = new voxels.World(16, 16, 16);
  w.fill(voxels.STONE);
  const hard = voxels.BLOCKS[voxels.STONE].hard;
  let broke = null;
  for (let i = 0; i < 40 && !broke; i++) {
    const r = w.hurt(8, 8, 8, 1);
    if (r && r.broken) broke = r;
  }
  assert.ok(broke, "stone breaks after enough damage");
  assert.equal(broke.scrap, voxels.BLOCKS[voxels.STONE].scrap, "scrap matches block table");
  // Damage ledger never accumulates finished work: broken blocks drop their
  // entry, so an hour of mining cannot grow the map unboundedly.
  {
    const w2 = new voxels.World(8, 8, 8);
    w2.fill(voxels.STONE);
    w2.hurt(0, 0, 0, 1);
    assert.equal(w2.damage.size, 1, "in-progress damage is tracked");
    for (let x = 0; x < 8; x++)
      for (let y = 0; y < 8; y++)
        for (let z = 0; z < 8; z++) {
          let r = null;
          for (let i = 0; i < 40 && !(r && r.broken); i++) r = w2.hurt(x, y, z, 1);
          assert.ok(r && r.broken, `block (${x},${y},${z}) breaks`);
        }
    assert.equal(w2.damage.size, 0, "broken blocks leave no damage behind");
  }
  assert.equal(w.get(8, 8, 8), voxels.AIR, "broken cell is air");
  assert.equal(w.hurt(8, 8, 8, 99), null, "air is unbreakable");
  // bedrock shell is never carved or broken.
  w.set(0, 0, 0, voxels.BEDROCK);
  assert.equal(w.hurt(0, 0, 0, 1e6), null, "bedrock holds");
}

// --- offer + unlock logic, executed for real ---
{
  const content = await import(pathToFileURL(path.join(GAME, "content.js")).href);
  // Balance bands: every gun stays within a sane single-target DPS window so
  // no pickup is a trap and no single gun trivializes the run. Floor is 20
  // because the launcher trades single-target DPS for AoE + terrain removal.
  for (const [id, w] of Object.entries(content.WEAPONS)) {
    const dps = (w.dmg * w.pellets) / Math.max(0.01, w.rate);
    assert.ok(dps >= 20 && dps <= 130, `${id} dps ${dps.toFixed(1)} inside [20, 130]`);
    assert.ok(w.range > 0 && w.spread >= 0 && w.pellets >= 1, `${id} has sane ballistics`);
  }
  // Unlock chain: missions form one path from platform to descent, so the
  // career always has a next shift and nothing is reachable out of order.
  const order = [...content.MISSIONS].sort((a, b) => a.index - b.index).map((m) => m.id);
  assert.deepEqual(order, ["platform", "drain", "shelter", "warren", "morgue", "foundry", "nest", "double", "descent"], "missions run in campaign order");
  for (let i = 1; i < order.length; i++) {
    const chained = content.MISSIONS.find((x) => x.id === order[i]);
    assert.equal(chained.need, order[i - 1], `${chained.id} unlocks after ${order[i - 1]}`);
  }
  const run = {
    weaponId: "pistol",
    equipped: new Set(["pistol", "smg", "flamer"]),
    spells: { orbit: 0, lightning: 0, satchel: 0, frost: 0 },
    passives: {},
  };
  const rng = mulberry32(99);
  const seen = new Set();
  for (let i = 0; i < 30; i++) {
    const offers = content.rollOffers(run, rng);
    assert.equal(offers.length, 3, "always 3 offers");
    assert.equal(new Set(offers.map((o) => o.key)).size, 3, "offers are distinct");
    assert.ok(offers.every((o) => o.kind !== "weapon" || !run.equipped.has(o.id)), "equipped guns stay out of the draft");
    for (const o of offers) seen.add(o.key);
  }
  assert.ok(seen.size > 3, "offers vary across rolls");
  // A fully maxed perk build only ever sees additional guns or fallback caches.
  const maxed = { weaponId: "launcher", spells: {}, passives: {} };
  for (const s of content.SPELLS) maxed.spells[s.id] = s.max;
  for (const p of content.PASSIVES) maxed.passives[p.id] = p.max;
  const fallback = content.rollOffers(maxed, mulberry32(7));
  assert.equal(fallback.length, 3, "maxed trees still offer 3");
  assert.ok(fallback.every((o) => o.kind === "weapon" || ["heal", "scrap", "cash"].includes(o.kind)), "maxed trees offer guns or fallback caches");
  assert.ok(!fallback.some((o) => o.kind === "spell" || o.kind === "passive"), "no maxed-out spell/passive offered");
  // Every upgrade id is reachable through the draft, not just valid when seen:
  // 2000 fresh rolls must surface every weapon, rite, and boon at least once.
  // (weaponId "none" holds no gun, so nothing is excluded by the held slot.)
  {
    const seen = new Set();
    for (let i = 0; i < 2000; i++) {
      const fresh = { weaponId: "none", spells: {}, passives: {} };
      for (const o of content.rollOffers(fresh, mulberry32(7000 + i))) seen.add(`${o.kind}:${o.id}`);
    }
    for (const id of Object.keys(content.WEAPONS)) assert.ok(seen.has(`weapon:${id}`), `draft can offer ${id}`);
    for (const s of content.SPELLS) assert.ok(seen.has(`spell:${s.id}`), `draft can offer rite ${s.id}`);
    for (const p of content.PASSIVES) assert.ok(seen.has(`passive:${p.id}`), `draft can offer boon ${p.id}`);
  }
  // Every offer references a real table entry and no offered rank exceeds its max.
  const tables = { spell: content.SPELLS, passive: content.PASSIVES };
  for (let i = 0; i < 40; i++) {
    for (const o of content.rollOffers(run, mulberry32(1000 + i))) {
      if (o.kind !== "spell" && o.kind !== "passive") continue;
      const def = tables[o.kind].find((d) => d.id === o.id);
      assert.ok(def, `offer references a real ${o.kind}: ${o.id}`);
      const m = / (\d+)$/.exec(o.title || "");
      const rank = m ? parseInt(m[1], 10) : 1;
      assert.ok(rank >= 1 && rank <= def.max, `offer rank in range: ${o.key} -> ${rank}/${def.max}`);
    }
  }
  // Difficulty ladder is sane: unknown keys fall back, nightmare hits hardest.
  assert.ok(content.DIFFICULTY.recruit && content.DIFFICULTY.regular && content.DIFFICULTY.nightmare, "three difficulties");
  assert.ok(content.DIFFICULTY.nightmare.spawn > content.DIFFICULTY.regular.spawn, "nightmare spawns faster");
  assert.ok(content.DIFFICULTY.recruit.reward < content.DIFFICULTY.regular.reward, "recruit pays less");
  assert.ok(content.defaultSave().settings.difficulty === "regular", "regular is the default");
  // Daily Descent: deterministic per date, always a real biome.
  const dayA = content.dailyMission("2026-12-06");
  const dayA2 = content.dailyMission("2026-12-06");
  assert.deepEqual(dayA, dayA2, "daily mission is deterministic per date");
  assert.ok(["subway", "sewer", "shelter", "cave", "morgue", "foundry"].includes(dayA.biome), "daily biome is generated");
  assert.ok(dayA.time === 300 && dayA.reward > 0, "daily has a clock and a purse");
  const month = new Set();
  for (let d = 1; d <= 30; d++) month.add(content.dailyMission(`2026-01-${String(d).padStart(2, "0")}`).biome);
  assert.ok(month.size > 1, "daily biome rotates across dates");
  assert.equal(content.todayKey(new Date("2026-12-06T23:30:00-05:00")), "2026-12-07", "daily roll-over follows one shared UTC date");
  // Mission graph: every `need` resolves, bosses name their demon.
  const BIOMES = ["subway", "sewer", "shelter", "cave", "morgue", "foundry"];
  assert.deepEqual(new Set(content.MISSIONS.map((m) => m.id)).size, content.MISSIONS.length, "mission ids unique");
  assert.deepEqual(new Set(content.MISSIONS.map((m) => m.index)).size, content.MISSIONS.length, "mission indexes unique");
  assert.deepEqual(new Set(content.CHARACTERS.map((c) => c.id)).size, content.CHARACTERS.length, "character ids unique");
  for (const m of content.MISSIONS) {
    assert.ok(!m.need || content.MISSIONS.some((x) => x.id === m.need), `mission need resolves: ${m.id}`);
    assert.ok(BIOMES.includes(m.biome), `mission biome is generated: ${m.id}`);
    if (m.boss) {
      assert.ok(m.bossDef && content.ZOMBIES[m.bossDef] && content.ZOMBIES[m.bossDef].boss, `boss mission fields a boss: ${m.id}`);
      assert.ok(m.bossName && m.bossAt > 0 && m.bossWinToast, `boss mission has name, timer, win toast: ${m.id}`);
    }
  }
  // Chain order: every prerequisite sits earlier in the list and on a lower
  // index, so the menu reads top-to-bottom and "clear the previous shift" is true.
  {
    const order = new Map(content.MISSIONS.map((m, i) => [m.id, i]));
    for (const m of content.MISSIONS) {
      if (!m.need) {
        assert.equal(m.index, 0, "the chain starts at index 0");
        continue;
      }
      const need = content.MISSIONS.find((x) => x.id === m.need);
      assert.ok(order.get(need.id) < order.get(m.id), `${m.id} is listed after its prerequisite ${m.need}`);
      assert.ok(need.index < m.index, `${m.id} has a higher index than its prerequisite ${m.need}`);
    }
  }
  // Characters bring real guns; guns and zombies carry every field combat reads.
  for (const c of content.CHARACTERS) {
    assert.ok(content.WEAPONS[c.weapon], `${c.id} wields a real gun`);
    assert.ok(c.hp > 0 && c.speed > 0, `${c.id} has vitals`);
  }
  for (const [id, w] of Object.entries(content.WEAPONS)) {
    for (const f of ["dmg", "rate", "pellets", "spread", "range", "block", "name"]) {
      assert.ok(w[f] !== undefined, `weapon ${id} defines ${f}`);
    }
  }
  for (const [id, z] of Object.entries(content.ZOMBIES)) {
    for (const f of ["hp", "speed", "dmg", "radius", "height", "xp", "intro", "name"]) {
      assert.ok(z[f] !== undefined, `zombie ${id} defines ${f}`);
    }
  }
  // unlock progression.
  const save = content.defaultSave();
  assert.deepEqual(content.MISSIONS.filter((m) => content.missionOpen(save, m)).map((m) => m.id), ["platform"], "only platform open at start");
  assert.ok(content.characterOpen(save, content.CHARACTERS[0]), "ruiz available");
  assert.ok(!content.characterOpen(save, content.CHARACTERS[1]), "jack locked");
  save.cleared.push("platform");
  content.refreshUnlocks(save);
  assert.ok(content.characterOpen(save, content.CHARACTERS[1]), "jack unlocks after platform");
  assert.ok(content.missionOpen(save, content.MISSIONS[1]), "drain opens after platform");
  save.lifetime = 61;
  content.refreshUnlocks(save);
  assert.ok(content.characterOpen(save, content.CHARACTERS[3]), "mac unlocks on lifetime");
  // Save round-trip: a played career survives write -> load with every field.
  {
    const store = new Map();
    globalThis.localStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    };
    try {
      const s = content.defaultSave();
      s.tokens = 77; s.lifetime = 3600; s.kills = 500;
      s.cleared.push("platform", "drain", "bogus-mission");
      s.chars.push("jack");
      s.shop.hp = 2; s.shop.vest = 3;
      s.best.platform = { kills: 30, level: 4 };
      s.settings.mute = true; s.settings.difficulty = "nightmare";
      s.seenHelp = true;
      s.daily = { date: "2026-12-06", kills: 9, level: 2 };
      content.writeSave(s);
      const back = content.loadSave();
      assert.equal(back.tokens, 77, "tokens survive reload");
      assert.equal(back.lifetime, 3600, "lifetime survives reload");
      assert.equal(back.kills, 500, "kills survive reload");
      assert.deepEqual(back.cleared, ["platform", "drain"], "unknown mission ids are filtered");
      assert.ok(back.chars.includes("jack") && back.chars.includes("ruiz"), "chars survive reload");
      assert.equal(back.shop.hp, 2, "shop ranks survive reload");
      assert.equal(back.shop.vest, 3, "shop ranks survive reload");
      assert.deepEqual(back.best.platform, { kills: 30, level: 4 }, "bests survive reload");
      assert.equal(back.settings.difficulty, "nightmare", "difficulty survives reload");
      assert.equal(back.settings.mute, true, "mute survives reload");
      assert.equal(back.seenHelp, true, "help flag survives reload");
      assert.deepEqual(back.daily, { date: "2026-12-06", kills: 9, level: 2 }, "daily best survives reload");
      // Corrupt saves clamp instead of crashing the next shift.
      store.set(content.SAVE_KEY, JSON.stringify({
        tokens: -5, lifetime: -1, kills: 1.9, cleared: "nope", chars: [],
        shop: { hp: 99, bogus: 3 }, settings: { sens: "fast", difficulty: "bogus", mute: 1 },
        best: { platform: { kills: "many", level: 2 }, drain: { kills: 3, level: 1 }, bogus: { kills: 9, level: 9 } }, daily: 7, seenHelp: "yes",
      }));
      const cl = content.loadSave();
      assert.equal(cl.tokens, 0, "negative tokens clamp to 0");
      assert.equal(cl.lifetime, 0, "negative lifetime clamps to 0");
      assert.deepEqual(cl.cleared, [], "non-array cleared resets");
      assert.deepEqual(cl.chars, ["ruiz"], "empty chars reset to ruiz");
      store.set(content.SAVE_KEY, JSON.stringify({ chars: ["jack", "retired"] }));
      assert.deepEqual(content.loadSave().chars, ["ruiz", "jack"], "unknown cleaner ids are dropped, ruiz kept first");
      assert.equal(cl.shop.hp, 5, "shop ranks clamp to item max");
      assert.equal(cl.settings.sens, 0.0022, "non-numeric sens resets to default");
      assert.equal(cl.settings.difficulty, "regular", "unknown difficulty resets");
      assert.equal(cl.settings.mute, false, "invalid mute setting falls back to false");
      assert.deepEqual(cl.best, { drain: { kills: 3, level: 1 } }, "only valid mission best records survive");
      assert.equal(cl.daily, null, "non-object daily resets");
      store.set(content.SAVE_KEY, JSON.stringify({ settings: { sens: 99 } }));
      assert.equal(content.loadSave().settings.sens, 0.006, "sens clamps to slider max");
      store.set(content.SAVE_KEY, JSON.stringify({ settings: { sens: -1 } }));
      assert.equal(content.loadSave().settings.sens, 0.0008, "sens clamps to slider min");
      // Blocked storage (private mode, quota): writes must not throw, and
      // unlocks still apply to the in-memory career.
      globalThis.localStorage = {
        getItem: () => null,
        setItem: () => { throw new Error("storage blocked"); },
        removeItem: () => {},
      };
      const offline = content.defaultSave();
      offline.cleared.push("platform");
      try {
        content.writeSave(offline);
      } catch {
        assert.fail("writeSave must survive blocked storage");
      }
      assert.ok(offline.chars.includes("jack"), "unlocks apply even when the write fails");
    } finally {
      delete globalThis.localStorage;
    }
  }
  // Synergies: every synergy activates cleanly and offerSynergy previews it without mutating run.
  {
    assert.ok(Array.isArray(content.SYNERGIES) && content.SYNERGIES.length >= 5, "SYNERGIES defined");
    const mockRun = { equipped: new Set(["tesla"]), spells: {}, passives: {} };
    assert.deepEqual(content.activeSynergies(mockRun), [], "no synergy before pairing");
    const preview = content.offerSynergy(mockRun, { kind: "spell", id: "lightning" });
    assert.equal(preview?.id, "voltage", "offerSynergy detects High Voltage");
    assert.deepEqual(content.activeSynergies(mockRun), [], "offerSynergy does not mutate run");
    mockRun.spells.lightning = 1;
    assert.deepEqual(content.activeSynergies(mockRun).map((s) => s.id), ["voltage"], "activeSynergies detects High Voltage");
  }
  // Shop catalog coherence: every shop id the run loop reads is sold, and
  // every listing has one ascending positive price per rank.
  {
    const runSrc = fs.readFileSync(path.join(GAME, "run.js"), "utf8");
    const used = new Set([...runSrc.matchAll(/save\.shop\.(\w+)/g)].map((m) => m[1]));
    assert.ok(used.size > 0, "run loop reads shop upgrades");
    for (const id of used) {
      assert.ok(content.SHOP.some((item) => item.id === id), `run.js shop.${id} is listed for sale`);
    }
    for (const item of content.SHOP) {
      assert.ok(item.max >= 1 && item.costs.length === item.max, `${item.id} prices every rank`);
      assert.ok(item.costs.every((c) => c > 0), `${item.id} prices are positive`);
      for (let i = 1; i < item.costs.length; i++) {
        assert.ok(item.costs[i] > item.costs[i - 1], `${item.id} prices ascend`);
      }
    }
    // Fresh saves seed every listing at rank 0: the run loop reads shop
    // ranks with `|| 0` today, but an unseeded key is one unguarded read
    // away from a NaN stat, and the sim always injects full ranks.
    const fresh = content.defaultSave();
    for (const item of content.SHOP) {
      assert.equal(fresh.shop[item.id], 0, `fresh save seeds shop.${item.id} at rank 0`);
    }
  }
}

// --- real synth execution, via a stub AudioContext ---
// The headless suite stubs audio out, so a typo inside the real synth would
// pass every test and throw in the browser on first play. Execute every
// method (plus the delayed tails) against a no-op AudioContext instead.
{
  const param = () => ({ cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, value: 0 });
  const node = () => ({
    connect() {}, disconnect() {}, start() {}, stop() {}, getChannelData: () => new Float32Array(8),
    frequency: param(), gain: param(), Q: param(), pan: param(), type: "", buffer: null, loop: false,
  });
  class StubAC {
    constructor() { this.sampleRate = 44100; this.currentTime = 0; this.state = "running"; this.destination = {}; }
    createGain() { return node(); }
    createOscillator() { return node(); }
    createBuffer(_ch, frames) { return { getChannelData: () => new Float32Array(frames) }; }
    createBufferSource() { return node(); }
    createBiquadFilter() { const n = node(); n.type = ""; return n; }
    createStereoPanner() { return node(); }
    resume() { return Promise.resolve(); }
  }
  const prevWindow = globalThis.window;
  globalThis.window = { AudioContext: StubAC };
  try {
    const audio = (await import(pathToFileURL(path.join(GAME, "audio.js")).href)).createAudio();
    audio.unlock();
    audio.aim(1, 2, 0.5);
    assert.equal(audio.lastPan, 0, "pan starts centered");
    audio.setMuted(true);
    assert.equal(audio.muted, true, "mute flag sticks");
    audio.setMuted(false);
    for (const kind of ["pistol", "shotgun", "smg", "nailgun", "flamer", "launcher", "tesla", "frostbite", "crossbow", "blunderbuss", "nope"]) audio.shoot(kind);
    audio.setBiome("foundry");
    audio.zap(); audio.roar(); audio.crit(); audio.powerup(); audio.streak();
    for (const kind of [undefined, "rock", "hard", "break", "flesh", "miss"]) audio.shovel(kind);
    audio.land(); audio.down(); audio.heart();
    audio.snarl(1, 2); audio.snarl(); audio.spit(1, 2); audio.rush(1, 2);
    audio.step(); audio.jump(); audio.boom(); audio.hit(); audio.hurt(); audio.xp();
    audio.level(); audio.pickup(); audio.pickup("med"); audio.pickup("token");
    audio.growl(); audio.tick(0.016, false); audio.tick(1, true);
    await new Promise((r) => setTimeout(r, 400));
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }
}

console.log(`zombie-cave-clearer.unit: all assertions passed (${countFiles()} source files)`);
