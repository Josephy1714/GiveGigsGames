// Headless end-to-end playthrough of Zombie Cave Clearer (no browser, no GPU).
// Stubs Babylon + Havok, then plays scripted runs across ten phases:
//   1 win path, 2 warden, 3 biome sweep, 4 mother, 5 endless, 6 daily,
//   7 arsenal/spells/second-wind/boons/secrets/elites/hazards/builders/stamina/auto-fire,
//   8 seeded win paths, 9 chaos monkey, 10 recruit/nightmare/mobile/reduced-motion.
// Fails loudly on exceptions, NaNs, stuck players, or missing progression.
// Run: npm run test:zombie-sim (or ZCC_SIM_ONLY=p1,p2,... for a subset).
//
// What this proves: game logic, progression, economy, spawning, AI movement,
// physics *outcomes* (positions stay finite and collision-blocked), and the
// exact math of unlocks, payouts, and stat formulas.
// What it does NOT prove: real rendering, touch feel, audio output, the boot
// DOM flow (menus/shop UI), or real-Havok contact behavior. Physics here is a
// kinematic stand-in: velocity integration with axis-separated collision,
// a headroom depenetration nudge, and no wall-sliding or resting contact.
// Treat a green run as "the logic is sound", never as "it looks right."
import { register } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import { strict as assert } from "node:assert";

const here = path.dirname(fileURLToPath(import.meta.url));
register("./hooks.mjs", import.meta.url);
const ONLY = (process.env.ZCC_SIM_ONLY || "").split(",").map((s) => s.trim()).filter(Boolean);
const gate = (name) => ONLY.length === 0 || ONLY.includes(name);

const GAME = path.join(here, "..", "..", "games", "zombie-cave-clearer", "src");
const toUrl = (p) => pathToFileURL(p).href;
const voxels = await import(toUrl(path.join(GAME, "voxels.js")));
// Deterministic Math.random: the game only uses it for cosmetic jitter
// (camera shake, spark scatter, anim phase), but shake feeds the shot origin,
// so unseeded Math.random makes combat outcomes wander run to run.
Math.random = voxels.mulberry32(0xc1e4);
const content = await import(toUrl(path.join(GAME, "content.js")));
const viewMod = await import(toUrl(path.join(GAME, "view.js")));
const runMod = await import(toUrl(path.join(GAME, "run.js")));
const stub = await import(toUrl(path.join(here, "babylon-stub.mjs")));

// --- browser shims ---
globalThis.localStorage = { __m: new Map(), getItem(k) { return this.__m.get(k) ?? null; }, setItem(k, v) { this.__m.set(k, String(v)); }, removeItem(k) { this.__m.delete(k); } };

// --- audio stub with counters ---
function makeAudio() {
  const counts = {};
  const audio = new Proxy({}, {
    get(t, k) {
      if (!(k in t)) t[k] = (...a) => { counts[k] = (counts[k] || 0) + 1; };
      return t[k];
    },
  });
  audio.counts = counts;
  return audio;
}

// --- camera stub steered by yaw/pitch ---
function makeCamera() {
  return {
    position: new stub.Vector3(8.5, 9, 8.5),
    rotation: { x: 0, y: 0, z: 0 },
    fov: 1, minZ: 0.05,
    getDirectionToRef(_axis, out) {
      const yaw = this.rotation.y, pitch = this.rotation.x;
      out.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      return out;
    },
  };
}

const phys = { PhysicsAggregate: stub.PhysicsAggregate, PhysicsShapeType: stub.PhysicsShapeType };

// --- voxel-aware kinematic integration (stands in for Havok) ---
function solidAt(world, x, y, z) {
  return world.solid(Math.floor(x), Math.floor(y), Math.floor(z));
}
function integrateBodies(world, dt) {
  for (const agg of stub.__bodiesList()) {
    const b = agg.body;
    if (!b || b._disposed) continue;
    // Static colliders (chunk meshes, mass 0) never integrate; the game only
    // uses disablePreStep to skip the mesh->body prestep sync, and Havok still
    // integrates velocity-driven bodies, so the harness must do the same.
    if (agg._mass === 0) continue;
    const m = agg.mesh;
    if (!m || m.isDisposed?.()) continue;
    const v = b.getLinearVelocity();
    v.y = Math.max(-30, v.y - 9.81 * dt);
    const p = m.position;
    // X axis
    let nx = p.x + v.x * dt;
    if (!(solidAt(world, nx, p.y - 0.4, p.z) || solidAt(world, nx, p.y + 0.8, p.z))) p.x = nx;
    else v.x = 0;
    // Z axis
    let nz = p.z + v.z * dt;
    if (!(solidAt(world, p.x, p.y - 0.4, nz) || solidAt(world, p.x, p.y + 0.8, nz))) p.z = nz;
    else v.z = 0;
    // Y axis with ground snap + ceiling
    let ny = p.y + v.y * dt;
    if (v.y > 0 && solidAt(world, p.x, ny + 0.9, p.z)) { v.y = 0; }
    else {
      // find highest solid top below
      for (let t = 0.2; t <= 3.2; t += 0.25) {
        const cy = Math.floor(ny - t);
        if (world.solid(Math.floor(p.x), cy, Math.floor(p.z))) {
          const top = cy + 1;
          if (ny - 0.9 < top) { ny = top + 0.9; if (v.y < 0) v.y = 0; }
          break;
        }
      }
      p.y = ny;
    }
    // Depenetrate capsules Havok would never let rest embedded: chest free
    // but head inside rock (mined notches, crater lips). Ease laterally to
    // the nearest column that fits the full capsule height.
    if (!solidAt(world, p.x, p.y - 0.4, p.z) && solidAt(world, p.x, p.y + 0.8, p.z)) {
      const steps = [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]];
      for (const [ox, oz] of steps) {
        if (!solidAt(world, p.x + ox, p.y - 0.4, p.z + oz) && !solidAt(world, p.x + ox, p.y + 0.8, p.z + oz)) {
          p.x += ox;
          p.z += oz;
          break;
        }
      }
    }
    if (!Number.isFinite(p.x + p.y + p.z) || !Number.isFinite(v.x + v.y + v.z)) {
      throw new Error(`NaN detected in body ${m.name}`);
    }
  }
}

function checkFinite(run, frame) {
  const p = run.player.mesh.position;
  assert.ok(Number.isFinite(p.x + p.y + p.z), `player position finite @${frame}`);
  for (const z of run.zombies) {
    const q = z.mesh.position;
    assert.ok(Number.isFinite(q.x + q.y + q.z), `zombie position finite @${frame}`);
  }
}

function nearestGem(run, maxDist = 14) {
  const p = run.player.mesh.position;
  let best = null, bd = maxDist;
  for (const g of run.gems) {
    const d = Math.hypot(g.x - p.x, g.z - p.z);
    if (d < bd) { bd = d; best = g; }
  }
  return best;
}

function nearestZombie(run) {
  const p = run.player.mesh.position;
  let best = null, bd = 34;
  for (const z of run.zombies) {
    if (z.dead) continue;
    const q = z.mesh.position;
    const d = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z);
    if (d < bd) { bd = d; best = z; }
  }
  return best;
}

function aimAt(camera, from, target, leadY = 0) {
  const dx = target.x - from.x;
  const dy = (target.y + leadY) - from.y;
  const dz = target.z - from.z;
  camera.rotation.y = Math.atan2(dx, dz);
  camera.rotation.x = Math.atan2(dy, Math.hypot(dx, dz));
}

async function playRun({ mission, character, fps = 60, maxSeconds, chooseCycle = true, label, timeOverride = null, tank = false, watchBoss = false, setup = null, perFrame = null, seed = 424242, chaosSeed = null, difficulty = null, mobile = false, reduce = false, freshSave = false }) {
  const dt = 1 / fps;
  stub.__resetBodies();
  const missionEff = timeOverride == null ? mission : { ...mission, time: timeOverride };
  const world = voxels.generateWorld(missionEff.biome, seed);
  const scene = stub.makeScene();
  const camera = makeCamera();
  const audio = makeAudio();
  const view = viewMod.createView(scene);
  const rebuildT0 = performance.now();
  view.rebuildAll(world, phys);
  const rebuildMs = performance.now() - rebuildT0;
  let simMs = 0;
  const save = content.defaultSave();
  save.shop = freshSave
    ? { hp: 0, speed: 0, magnet: 0, greed: 0, scrap: 0, vest: 0, pockets: 0, stims: 0 }
    : { hp: 1, speed: 1, magnet: 1, greed: 1, scrap: 1, vest: 1, pockets: 1, stims: 1 };
  if (difficulty) save.settings.difficulty = difficulty;
  const toasts = [];
  const run = runMod.createRun({
    scene, camera, view, world, phys, mission: missionEff, character, save, audio,
    mobile, reduce,
    onHurt() {}, onToast: (t) => toasts.push(t), onHit() {},
  });
  if (tank) {
    run.baseHp = 4000;
    run.passives = { damage: 10 };
    run.recompute();
    run.hp = run.maxHp;
  }
  if (setup) setup(run);
  const chaosRng = chaosSeed == null ? null : voxels.mulberry32(chaosSeed);
  const pick = (arr) => arr[Math.floor(chaosRng() * arr.length) % arr.length];
  run._lastHurtT = -99;
  {
    const innerHurt = run.hurtZombie.bind(run);
    run.hurtZombie = (zombie, ...rest) => {
      run._lastHurtT = run.time;
      return innerHurt(zombie, ...rest);
    };
  }
  let dmgLog = null;
  if (process.env.ZCC_SIM_DEBUG) {
    dmgLog = [];
    const innerDmg = run.damagePlayer.bind(run);
    run.damagePlayer = (amount, ...rest) => {
      if (dmgLog.length < 400) dmgLog.push({ t: +run.time.toFixed(1), amount: +(+amount).toFixed(1), hp: +run.hp.toFixed(0) });
      return innerDmg(amount, ...rest);
    };
  }
  const input = { forward: 0, strafe: 0, sprint: false, jump: false, fire: false, mine: false, place: false, bomb: false, auto: false };
  let frames = 0;
  let lastPos = null, stuckSince = 0, wanderT = 0, searchYaw = 0, digOutT = 0, prevHp = 0;
  let maxZombies = 0;
  let bossSawTelegraph = false;
  let bossHpMin = Infinity;
  const maxFrames = Math.floor(maxSeconds * fps);
  let chooseIdx = 0;
  for (; frames < maxFrames; frames++) {
    const p = run.player.mesh.position;
    // Steer like a competent-enough human. Aim/fire and locomotion are
    // decoupled: the gun tracks the nearest zombie (or loot) while the feet
    // kite, close, orbit, fetch gems, hold ground, or search for a lane.
    // A human who wedges into a pocket searches for a new lane; model that
    // with a rotating search heading that never blinds the gun.
    const target = nearestZombie(run);
    const tdist = target
      ? Math.hypot(target.mesh.position.x - p.x, target.mesh.position.z - p.z)
      : Infinity;
    const threatened = target && tdist < 4;
    const gem = !threatened ? nearestGem(run) : null;
    const aimT = gem || (target ? target.mesh.position : null);
    if (aimT) aimAt(camera, p, aimT);
    else camera.rotation.y += dt * 0.4;
    const tap = content.WEAPONS[run.weaponId]?.auto !== false || frames % 6 < 3;
    input.fire = (gem ? false : target ? true : wanderT > 0 || frames % 30 < 4) && tap;
    wanderT = Math.max(0, wanderT - dt);
    const t = frames * dt;
    let close = 0;
    for (const z of run.zombies) {
      if (z.dead) continue;
      const q = z.mesh.position;
      if (Math.hypot(q.x - p.x, q.z - p.z) < 6) close++;
    }
    searchYaw += dt * 1.6;
    // Bleeding with no enemy near enough to touch us means the floor is
    // lava (sludge, hot channels): a human steps off it. Keep shooting.
    if (run.hp < prevHp - 0.01 && close === 0) wanderT = Math.max(wanderT, 2);
    prevHp = run.hp;
    const yaw = aimT ? Math.atan2(aimT.x - p.x, aimT.z - p.z) : camera.rotation.y;
    const Fx = Math.sin(yaw), Fz = Math.cos(yaw);
    let wx = 0, wz = 0;
    const addWish = (dx, dz, w) => {
      const m = Math.hypot(dx, dz) || 1;
      wx += (dx / m) * w;
      wz += (dz / m) * w;
    };
    if (wanderT > 0) {
      wx = Math.sin(searchYaw);
      wz = Math.cos(searchYaw);
    } else if (gem) {
      addWish(gem.x - p.x, gem.z - p.z, 1);
    } else if (target) {
      const q = target.mesh.position;
      const ax = p.x - q.x, az = p.z - q.z;
      if (tdist < 5.5 && close >= 2) addWish(ax, az, 1);
      else if (tdist > 8) addWish(-ax, -az, 1);
      else {
        const s = Math.sin(t * 0.9) > 0 ? 1 : -1;
        addWish(-az * s, ax * s, 1);
      }
    }
    {
      const wl = Math.hypot(wx, wz);
      if (wl > 1) { wx /= wl; wz /= wl; }
    }
    // (Floor-hazard steering was tried here and reverted: sidestepping every
    // sludge pool breaks kiting geometry and lost a previously won drain run.
    // The bleed-to-wander rule above is the proportionate answer: it moves a
    // cleaner that is standing in fire without freezing combat footwork.)
    input.forward = wx * Fx + wz * Fz;
    input.strafe = wx * Fz - wz * Fx;
    // Firing with zero effect means the lane is blocked: reposition instead
    // of mining one spot forever (wander rotates, advances, and mines ahead).
    if (target && wanderT <= 0 && run.elapsed > 8 && run.time - run._lastHurtT > 4) wanderT = 3;
    input.sprint = run.stamina > 25;
    input.jump = frames % 180 < 3;
    input.place = frames % 420 < 2;
    input.bomb = frames % 660 < 2;
    input.auto = frames % 100 < 30;
    const fT0 = performance.now();
    if (chaosRng) {
      input.forward = pick([-1, -1, 0, 0, 0, 1]);
      input.strafe = pick([-1, 0, 0, 1]);
      input.sprint = chaosRng() < 0.5;
      input.jump = chaosRng() < 0.12;
      input.fire = chaosRng() < 0.55;
      input.mine = chaosRng() < 0.05;
      input.place = chaosRng() < 0.05;
      input.bomb = chaosRng() < 0.04;
      input.auto = chaosRng() < 0.3;
      camera.rotation.y += (chaosRng() - 0.5) * 0.9;
      camera.rotation.x = Math.max(-1.2, Math.min(1.2, camera.rotation.x + (chaosRng() - 0.5) * 0.5));
    }
    if (perFrame) perFrame(run, input, frames, dt);
    if (digOutT > 0) {
      // Wedged in a mined notch or shaft: dig the way out at head height
      // while still firing — going gun-silent lets the horde body-block the
      // recovery into a permanent stall. A human digs the wall they are
      // trying to walk through (up-only mining leaves a 1-wide shaft just
      // as trapping); straight up only when standing still.
      digOutT -= dt;
      const dwl = Math.hypot(wx, wz);
      if (dwl > 0.05) {
        camera.rotation.y = Math.atan2(wx, wz);
        camera.rotation.x = 0.35;
      } else {
        camera.rotation.x = 1.2;
      }
      input.mine = true;
    }
    integrateBodies(world, dt);
    run.update(dt, input, true);
    simMs += performance.now() - fT0;
    if (run.offers) {
      run.choose(chaosRng ? Math.floor(chaosRng() * 3) % run.offers.length : chooseCycle ? (chooseIdx++ % Math.max(1, run.offers.length)) : 0);
    }
    checkFinite(run, frames);
    maxZombies = Math.max(maxZombies, run.zombies.length);
    if (watchBoss) {
      for (const z of run.zombies) {
        if (z.def.boss) {
          bossHpMin = Math.min(bossHpMin, z.hp);
          if (z.telegraph > 0 || z.enraged) bossSawTelegraph = true;
        }
      }
    }
    if (process.env.ZCC_SIM_DEBUG && frames % 300 === 0) {
      let cx = 0, cy = 0, cz = 0, mind = Infinity;
      for (const z of run.zombies) {
        if (z.dead) continue;
        const q = z.mesh.position;
        cx += q.x; cy += q.y; cz += q.z;
        mind = Math.min(mind, Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z));
      }
      const n = run.zombies.length || 1;
      const sample = run.zombies.slice(0, 3).map((z) => {
        const q = z.mesh.position;
        return `dead=${z.dead} d=${Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z).toFixed(1)}`;
      }).join(" ");
      console.log(`  [debug] ${label} f${frames} pos=(${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}) tdist=${tdist === Infinity ? "none" : tdist.toFixed(1)} zombies=${run.zombies.length} centroid=(${(cx / n).toFixed(0)},${(cy / n).toFixed(0)},${(cz / n).toFixed(0)}) mind=${mind === Infinity ? "none" : mind.toFixed(0)} kills=${run.kills} shots=${run.audio?.counts?.shoot ?? 0} sample=[${sample}]`);
    }
    if (frames % 60 === 0) {
      // Dealing damage means the run is progressing even without locomotion
      // (a holdout); only a motionless AND gun-silent stretch is stuck.
      const fighting = run.time - run._lastHurtT < 8;
      if (lastPos && Math.hypot(p.x - lastPos.x, p.z - lastPos.z) < 0.4 && !run.over && !fighting) stuckSince++;
      else { stuckSince = 0; wanderT = 0; }
      lastPos = { x: p.x, z: p.z };
      if (stuckSince >= 3 && wanderT <= 0) wanderT = 4;
      if (stuckSince >= 2) digOutT = Math.max(digOutT, 2.5);
      if (chaosRng) stuckSince = 0;
      if (process.env.ZCC_SIM_DEBUG && stuckSince > 0) {
        const v = run.player.agg.body.getLinearVelocity();
        console.log(`  [debug] ${label} f${frames} pos=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) vel=(${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}) hp=${run.hp}`);
        const cx = Math.floor(p.x), cy = Math.floor(p.y), cz = Math.floor(p.z);
        for (let dy = 1; dy >= -2; dy--) {
          let row = `  [debug] y=${cy + dy}: `;
          for (let dz = -2; dz <= 2; dz++) {
            for (let dx = -2; dx <= 2; dx++) row += world.solid(cx + dx, cy + dy, cz + dz) ? "#" : ".";
            row += " ";
          }
          console.log(row);
        }
      }
      assert.ok(stuckSince < 10, `${label}: player stuck for 10s at frame ${frames}`);
    }
    if (run.over) break;
  }
  if (process.env.ZCC_SIM_PERF) {
    console.log(`  [perf] ${label}: rebuild ${rebuildMs.toFixed(0)}ms, sim ${(simMs / Math.max(1, frames)).toFixed(2)}ms/frame over ${frames} frames`);
  }
  // Disaster budgets (1000x above the healthy 0.02-0.05ms/frame and ~10ms
  // rebuilds): trip only on pathological regressions, never on machine noise.
  assert.ok(rebuildMs < 30000, `${label}: world rebuild took ${rebuildMs.toFixed(0)}ms`);
  assert.ok(simMs / Math.max(1, frames) < 50, `${label}: logic ${(simMs / Math.max(1, frames)).toFixed(1)}ms/frame is too slow`);
  if (process.env.ZCC_SIM_DEBUG) {
    console.log(`  [debug] ${label} end: over=${run.over} won=${run.won} hp=${run.hp.toFixed(0)} kills=${run.kills} level=${run.level} elapsed=${run.elapsed.toFixed(1)} shots=${run.audio?.counts?.shoot ?? 0}`);
  }
  if (process.env.ZCC_SIM_DEBUG && dmgLog) {
    const total = dmgLog.reduce((s, e) => s + e.amount, 0);
    const top = [...dmgLog].sort((a, b) => b.amount - a.amount).slice(0, 8);
    console.log(`  [debug] ${label} damage: n=${dmgLog.length} total=${total.toFixed(0)} top=${JSON.stringify(top)}`);
  }
  return { run, frames, maxZombies, audio, toasts, fps, bossSawTelegraph, bossHpMin };
}

if (gate("p1")) {
console.log("phase 1: short mission, full win path");
{
  const mission = { id: "sim", name: "Sim Shift", biome: "subway", time: 45, reward: 10, index: 0, fog: [0.05, 0.05, 0.06], density: 0.016 };
  const r = await playRun({ mission, character: content.CHARACTERS[0], maxSeconds: 70, label: "phase1" });
  assert.ok(r.frames < 70 * 60, "phase 1 finished before the frame cap");
  assert.ok(r.run.over, "phase 1 run ended");
  assert.ok(r.run.won, "phase 1 run was won");
  assert.ok(r.run.kills > 0, `phase 1 got kills (got ${r.run.kills})`);
  assert.ok(r.run.level > 1, `phase 1 leveled up (level ${r.run.level})`);
  assert.ok(r.audio.counts.shoot > 10, "phase 1 fired shots");
  assert.ok((r.audio.counts.land || 0) > 0, "jump landings thud");
  assert.ok((r.audio.counts.tick || 0) > 100, "music clock ticks through the shift");
  assert.equal(typeof r.run.hud().left, "number", "hud exposes clock seconds");
  console.log(`  won in ${(r.frames / 60).toFixed(1)}s sim-time, kills=${r.run.kills}, level=${r.run.level}, maxZombies=${r.maxZombies}`);
}
}

if (gate("p2")) {
console.log("phase 2: boss mission, tanked cleaner, full boss loop");
{
  const warren = content.MISSIONS.find((m) => m.id === "warren");
  assert.ok(warren, "warren mission exists");
  const r = await playRun({
    mission: warren, character: content.CHARACTERS[2], maxSeconds: 200, label: "phase2", tank: true, watchBoss: true,
    setup(run) {
      const a = run.audio;
      const inner = a.tick.bind(a);
      a.tick = (dt, intense) => {
        if (intense) run._intenseSeen = true;
        return inner(dt, intense);
      };
    },
  });
  assert.ok(r.frames < 200 * 60, "phase 2 finished before the frame cap");
  assert.ok(r.run.bossSpawned, "boss spawned");
  assert.ok(r.run._intenseSeen === true, "boss music switches to intense");
  assert.ok(r.bossHpMin < 980 * 1.36, `boss took damage (min hp ${r.bossHpMin})`);
  assert.ok(r.bossSawTelegraph, "boss telegraphed or enraged at least once");
  assert.ok(r.run.over && r.run.won, "phase 2 tanked run killed the Warden and won");
  console.log(`  warden down in ${(r.frames / 60).toFixed(0)}s sim-time, kills=${r.run.kills}, level=${r.run.level}`);
}
}

if (gate("p3")) {
console.log("phase 3: biome sweep, short win path on every timed mission");
{
  for (const id of ["platform", "drain", "shelter", "morgue", "foundry", "double"]) {
    const mission = content.MISSIONS.find((m) => m.id === id);
    assert.ok(mission, `mission ${id} exists`);
    const r = await playRun({ mission, character: content.CHARACTERS[1], maxSeconds: 75, label: `phase3-${id}`, timeOverride: 40, tank: true });
    assert.ok(r.run.over && r.run.won, `${id} won on a 25s clock`);
    assert.ok(r.run.kills > 0, `${id} got kills (got ${r.run.kills})`);
    assert.ok(r.run.level > 1, `${id} leveled up (level ${r.run.level})`);
    console.log(`  ${id} (${mission.biome}): won, kills=${r.run.kills}, level=${r.run.level}, maxZombies=${r.maxZombies}`);
  }
}

}

if (gate("p4")) {
console.log("phase 4: second boss, tanked cleaner vs the Morgue Mother");
{
  const nest = content.MISSIONS.find((m) => m.id === "nest");
  assert.ok(nest, "nest mission exists");
  const r = await playRun({ mission: nest, character: content.CHARACTERS[4], maxSeconds: 220, label: "phase4", tank: true, watchBoss: true });
  assert.ok(r.run.bossSpawned, "mother spawned");
  assert.ok(r.bossHpMin < 1450 * 1.72, `mother took damage (min hp ${r.bossHpMin})`);
  assert.ok(r.bossSawTelegraph, "mother telegraphed or enraged at least once");
  assert.ok(r.run.over && r.run.won, "phase 4 tanked run killed the Mother and won");
  console.log(`  mother down in ${(r.frames / 60).toFixed(0)}s sim-time, kills=${r.run.kills}, level=${r.run.level}`);
}

}

if (gate("p5")) {
console.log("phase 5: endless descent, 600s survival (no win expected)");
{
  const descent = content.MISSIONS.find((m) => m.id === "descent");
  assert.ok(descent, "descent mission exists");
  const r = await playRun({
    mission: descent, character: content.CHARACTERS[3], maxSeconds: 620, label: "phase5", tank: true,
    setup(run) {
      run._eliteKills = 0;
      run._eliteSpawns = 0;
      const innerKill = run.killZombie.bind(run);
      run.killZombie = (index) => {
        if (run.zombies[index]?.elite) run._eliteKills += 1;
        return innerKill(index);
      };
      const innerSpawn = run.spawnZombie.bind(run);
      run.spawnZombie = (...args) => {
        const before = run.zombies.length;
        const ok = innerSpawn(...args);
        const z = run.zombies[run.zombies.length - 1];
        if (ok && run.zombies.length > before && z.elite) run._eliteSpawns += 1;
        return ok;
      };
    },
  });
  assert.ok(!r.run.over, "endless run still alive at 600s");
  assert.ok((r.run._eliteKills || 0) > 0, `elites surfaced and paid bonus loot (elite kills ${r.run._eliteKills || 0}, spawns ${r.run._eliteSpawns || 0})`);
  assert.ok(r.run.elapsed > 540, `endless clock advanced (elapsed ${r.run.elapsed.toFixed(1)})`);
  assert.ok(r.run.kills > 0, `endless got kills (got ${r.run.kills})`);
  assert.ok(r.run.level > 1, `endless leveled up (level ${r.run.level})`);
  console.log(`  survived 600s, kills=${r.run.kills}, level=${r.run.level}, maxZombies=${r.maxZombies}`);
}

}

if (gate("p6")) {
console.log("phase 6: daily descent determinism + win path");
{
  const key = content.todayKey();
  const a = content.dailyMission(key);
  const b = content.dailyMission(key);
  assert.deepEqual(a, b, "daily mission is deterministic for a date key");
  assert.equal(a.id, "daily", "daily mission id");
  const r = await playRun({ mission: a, character: content.CHARACTERS[0], maxSeconds: 60, label: "phase6", timeOverride: 25, tank: true });
  const state6 = `over=${r.run.over} won=${r.run.won} hp=${r.run.hp.toFixed(0)} kills=${r.run.kills} level=${r.run.level} elapsed=${r.run.elapsed.toFixed(1)} left=${(r.run.left ?? -1).toFixed(1)}`;
  assert.ok(r.run.over && r.run.won, `daily won on a 25s clock (${state6})`);
  console.log(`  daily (${a.biome}, ${key}): won, kills=${r.run.kills}`);
}

}

if (gate("p7") || ONLY.some((s) => s.startsWith("p7"))) {
console.log("phase 7: arsenal sweep — every weapon special, every spell, second wind, full roster");
{
  const subway = content.MISSIONS.find((m) => m.id === "platform");
  assert.ok(subway, "platform mission exists");

  // 7a: every weapon must fire, hit, and show its special (rocket/grenade/chain).
  // Burn/chill flag observation lives in the 7b gun pit (one-shots would
  // splice live-loop victims before any scan sees the flag).
  if (gate("p7a")) {
  {
    const ids = Object.keys(content.WEAPONS);
    const hurtByWeapon = new Map(ids.map((id) => [id, 0]));
    const seenKinds = new Set();
    let chained = false;
    let placedBlocks = 0;
    let sawBar = false;
    const seenMeshes = new Set();
    let cur = 0;
    let windowStart = 0;
    let teslaOpen = false;
    const MIN_WINDOW = 1 * 60;
    const MAX_WINDOW = 12 * 60;
    const r2 = await playRun({
      mission: subway, character: content.CHARACTERS[0], maxSeconds: 210, label: "phase7a", tank: true, timeOverride: 200,
      setup(run) {
        run.weaponId = ids[0];
        run.equipped = new Set([run.weaponId]);
        run.poseGun();
        run.fireCd = 0;
        const innerHurt = run.hurtZombie.bind(run);
        run.hurtZombie = (zombie, ...rest) => {
          hurtByWeapon.set(ids[cur], (hurtByWeapon.get(ids[cur]) || 0) + 1);
          return innerHurt(zombie, ...rest);
        };
        const innerChain = run.chainLightning.bind(run);
        run.chainLightning = (...args) => {
          chained = true;
          return innerChain(...args);
        };
        const innerPlace = run.place.bind(run);
        run.place = (...args) => {
          // place() is the only scrap spender: a decrease means wood went down.
          const before = run.scrap;
          const out = innerPlace(...args);
          if (run.scrap < before) placedBlocks++;
          return out;
        };
      },
      perFrame(run, input, frame) {
        const quiet = ids[cur] === "tesla";
        if (!content.WEAPONS[ids[cur]].auto) {
          input.auto = true;
          if (frame % 18 === 0) input.fire = false;
        }
        input.bomb = !quiet && frame % 300 < 2;
        input.mine = !quiet && frame % 200 < 2;
        input.place = frame % 500 < 2;
        if (ids[cur] === "tesla") {
          // Stand ground and let the horde bunch up for the arc: hold fire
          // until bodies converge, then arc into the pack. Tank damage
          // vaporizes zombies one at a time on contact, so firing immediately
          // never leaves two bodies in arc range at once.
          input.forward = 0;
          input.strafe = frame % 120 < 60 ? 0.4 : -0.4;
          if (!teslaOpen) {
            let live = 0;
            for (const z of run.zombies) if (!z.dead && z.hp > 0) live++;
            if (live >= 6) teslaOpen = true;
            else input.fire = false;
          }
        }
        const lived = frame - windowStart;
        const scored = (hurtByWeapon.get(ids[cur]) || 0) > 0;
        const done = ids[cur] === "tesla" ? chained : scored;
        const cap = ids[cur] === "tesla" ? 90 * 60 : ids[cur] === "pistol" ? 30 * 60 : MAX_WINDOW;
        if ((lived >= MIN_WINDOW && done && cur < ids.length - 1) || (lived >= cap && cur < ids.length - 1)) {
          cur++;
          windowStart = frame;
          run.weaponId = ids[cur];
          run.equipped = new Set([run.weaponId]);
          run.poseGun();
          run.fireCd = 0;
        }
        for (const pr of run.projectiles) seenKinds.add(pr.kind);
        for (const z of run.zombies) {
          seenMeshes.add(z.mesh);
          if (z.bar) sawBar = true;
        }
      },
    });
    // A projectile collision reports distance along the segment; converting
    // that distance to seconds must stop the blast at the wall, even when a
    // frame advances much farther than the wall's thickness.
    {
      const run = r2.run;
      for (let i = run.projectiles.length - 1; i >= 0; i--) run.removeProjectile(i);
      const previousWorld = run.world;
      const impactWorld = new voxels.World(8, 8, 8);
      impactWorld.fill(voxels.AIR);
      impactWorld.set(3, 3, 3, voxels.STONE);
      run.world = impactWorld;
      let impact = null;
      const originalExplode = run.explode;
      run.explode = (x, y, z) => { impact = { x, y, z }; };
      const mesh = stub.MeshBuilder.CreateSphere("impact-test", { diameter: 0.2 }, run.scene);
      const mat = new stub.StandardMaterial("impact-test-mat", run.scene);
      run.projectiles.push({
        kind: "rocket", life: 2, x: 2.5, y: 3.5, z: 3.5,
        vx: 30, vy: 0, vz: 0, mesh, mat, radius: 1, damage: 1, power: 1, self: 0,
      });
      run.tickProjectiles(0.05);
      run.explode = originalExplode;
      run.world = previousWorld;
      assert.ok(impact, "rocket exploded on the blocking wall");
      assert.ok(Math.abs(impact.x - 3) < 1e-9, `rocket stops at the wall face (x=${impact.x})`);
      assert.equal(impact.y, 3.5, "wall impact preserves projectile height");
    }
    const unfired = ids.filter((id) => (hurtByWeapon.get(id) || 0) === 0);
    assert.deepEqual(unfired, [], `every weapon hurt something (missed: ${unfired.join(",")})`);
    assert.ok(seenKinds.has("rocket"), "pipe launcher lobbed a rocket");
    assert.ok(seenKinds.has("grenade"), "a grenade was thrown");
    assert.ok(chained, "tesla chained at least once");
    assert.ok(sawBar, "wounded zombies show hp bars");
    assert.ok(placedBlocks > 0, "block placement fired in the live loop");
    assert.ok(r2.audio.counts.shovel > 0, "shovel mining fired in the live loop");
    let leaked = 0;
    for (const m of seenMeshes) {
      if (!r2.run.zombies.some((z) => z.mesh === m) && !m.isDisposed()) leaked++;
    }
    assert.equal(leaked, 0, "dead zombie capsules are released, not leaked");
    console.log(`  arsenal: ${ids.length} weapons all drew blood; rocket/grenade/chain observed`);
  }

  }
  // 7b: every spell ticks and shows its effect.
  if (gate("p7b")) {
  {
    let satchelCast = false;
    let lightningCast = false;
    let smiteCast = false;
    let prevSatchel = 5;
    let prevLightning = 1.1;
    let prevSmite = 3;
    let maxFrenzy = 0;
    let wrenchCount = 0;
    let minDist = Infinity;
    const r = await playRun({
      mission: subway, character: content.CHARACTERS[1], maxSeconds: 60, label: "phase7b", tank: true, timeOverride: 55,
      setup(run) {
        run.spells = { orbit: 3, lightning: 3, satchel: 2, frost: 2, firewall: 3, smite: 2, frenzy: 2 };
        run.passives = { damage: 0 };
        run.recompute();
        run.hp = run.maxHp;
      },
      perFrame(run, input) {
        input.bomb = false;
        // Hug the horde: point-blank auras (firewall/frost) only trigger up close.
        input.forward = 1;
        input.strafe = 0;
        // Cooldowns only ever decay except on a cast (which resets them upward).
        if (run.satchelCd > prevSatchel + 1e-9) satchelCast = true;
        if (run.lightningCd > prevLightning + 1e-9) lightningCast = true;
        if ((run.smiteCd || 0) > prevSmite + 1e-9) smiteCast = true;
        prevSatchel = run.satchelCd;
        prevLightning = run.lightningCd;
        prevSmite = run.smiteCd || 0;
        maxFrenzy = Math.max(maxFrenzy, run.frenzyBoost || 1);
        wrenchCount = Math.max(wrenchCount, run.wrenches ? run.wrenches.length : 0);
        for (const z of run.zombies) {
          const q = z.mesh.position;
          const pp = run.player.mesh.position;
          minDist = Math.min(minDist, Math.hypot(q.x - pp.x, q.z - pp.z));
        }
      },
    });
    if (process.env.ZCC_SIM_DEBUG) console.log(`  [debug] 7b closest approach: ${minDist === Infinity ? "none" : minDist.toFixed(1)}m`);
    assert.ok(satchelCast, "satchel rhythm cast at least once");
    assert.ok(lightningCast, "third rail cast at least once");
    assert.ok(smiteCast, "smite cast at least once");
    assert.ok(wrenchCount >= 3 && wrenchCount <= content.SPELLS.find(({ id }) => id === "orbit").max, "ranked orbit spell deploys its full wrench count");
    assert.ok(maxFrenzy > 1, "frenzy rounds sped up the trigger");
    assert.ok(r.audio.counts.zap > 0, "lightning/smite cracked");
    console.log("  rites: satchel/lightning/smite cast, orbit/frenzy effects observed");
  }
  // Point-blank auras in a controlled pocket: park a zombie inside the
  // firewall/frost radius and step the real loop. Radius-based, no LoS.
  if (gate("p7b")) {
  {
    stub.__resetBodies();
    const world = voxels.generateWorld("subway", 424242);
    const scene = stub.makeScene();
    const camera = makeCamera();
    const audio = makeAudio();
    const view = viewMod.createView(scene);
    view.rebuildAll(world, phys);
    const run = runMod.createRun({
      scene, camera, view, world, phys, mission: subway, character: content.CHARACTERS[1], save: content.defaultSave(), audio,
      mobile: false, reduce: false, onHurt() {}, onToast() {}, onHit() {},
    });
    run.baseHp = 4000;
    run.passives = { damage: 0 };
    run.spells = { orbit: 0, lightning: 0, satchel: 0, frost: 2, firewall: 3, smite: 0, frenzy: 0 };
    run.recompute();
    run.hp = run.maxHp;
    const p = run.player.mesh.position;
    run.spawnZombie("shambler", true);
    const z = run.zombies[run.zombies.length - 1];
    z.mesh.position.set(p.x + 2, p.y, p.z);
    z.spawnProt = 0;
    const idle = { forward: 0, strafe: 0, sprint: false, jump: false, fire: false, mine: false, place: false, bomb: false, auto: false };
    let pitBurn = false;
    let pitSlow = false;
    for (let f = 0; f < 600 && !run.over; f++) {
      integrateBodies(world, 1 / 60);
      run.update(1 / 60, idle, true);
      for (const zz of run.zombies) {
        if (zz.burn > 0) pitBurn = true;
        if (zz.slow > 0) pitSlow = true;
      }
    }
    assert.ok(pitBurn, "firewall ring burned a zombie parked in radius");
    assert.ok(pitSlow, "cold draft slowed a zombie parked in radius");
    console.log("  rites: firewall/frost point-blank effects observed");
  }
  // Gun-applied burn/chill in a controlled pocket: one-shot kills in the
  // live loop would splice the victim before any scan sees the flag.
  if (gate("p7b")) {
  {
    stub.__resetBodies();
    const world = voxels.generateWorld("subway", 424242);
    const scene = stub.makeScene();
    const camera = makeCamera();
    const audio = makeAudio();
    const view = viewMod.createView(scene);
    view.rebuildAll(world, phys);
    const run = runMod.createRun({
      scene, camera, view, world, phys, mission: subway, character: content.CHARACTERS[1], save: content.defaultSave(), audio,
      mobile: false, reduce: false, onHurt() {}, onToast() {}, onHit() {},
    });
    run.baseHp = 4000;
    run.passives = { damage: 0 };
    run.recompute();
    run.hp = run.maxHp;
    const p = run.player.mesh.position;
    run.spawnZombie("shambler", true);
    const z = run.zombies[run.zombies.length - 1];
    z.mesh.position.set(p.x + 3, p.y, p.z);
    z.spawnProt = 0;
    camera.rotation.y = Math.atan2(3, 0);
    camera.rotation.x = Math.atan2(-0.62, 3);
    const firing = { forward: 0, strafe: 0, sprint: false, jump: false, fire: true, mine: false, place: false, bomb: false, auto: false };
    let gunBurn = false;
    let gunChill = false;
    run.weaponId = "frostbite";
    run.equipped = new Set([run.weaponId]);
    run.poseGun();
    run.fireCd = 0;
    for (let f = 0; f < 300 && !gunChill; f++) {
      integrateBodies(world, 1 / 60);
      run.update(1 / 60, firing, true);
      for (const zz of run.zombies) if (zz.slow > 0) gunChill = true;
    }
    assert.ok(gunChill, "frostbite chilled a zombie in range");
    run.weaponId = "flamer";
    run.equipped = new Set([run.weaponId]);
    run.poseGun();
    run.fireCd = 0;
    for (let f = 0; f < 300 && !gunBurn; f++) {
      integrateBodies(world, 1 / 60);
      run.update(1 / 60, firing, true);
      for (const zz of run.zombies) if (zz.burn > 0) gunBurn = true;
    }
    assert.ok(gunBurn, "flamer set a zombie burning");
    // Auto-fire: hands off the trigger, shots fly only with a zombie in the sights.
    for (let i = run.zombies.length - 1; i >= 0; i--) run.killZombie(i);
    run.weaponId = "pistol";
    run.equipped = new Set([run.weaponId]);
    run.poseGun();
    run.fireCd = 0;
    run.spawnZombie("shambler", true);
    {
      const ahead = run.zombies[run.zombies.length - 1];
      ahead.mesh.position.set(p.x + 4, p.y, p.z);
      ahead.spawnProt = 0;
      const handsOff = { forward: 0, strafe: 0, sprint: false, jump: false, fire: false, mine: false, place: false, bomb: false, auto: true };
      const shotsBefore = audio.counts.shoot || 0;
      let sawAimed = false;
      for (let f = 0; f < 120 && ((audio.counts.shoot || 0) === shotsBefore || !sawAimed); f++) {
        integrateBodies(world, 1 / 60);
        run.update(1 / 60, handsOff, true);
        if (run.offers) run.choose(0);
        if (run.aimed) sawAimed = true;
      }
      assert.ok((audio.counts.shoot || 0) > shotsBefore, "auto-fire shoots with a zombie in the sights");
      assert.ok(sawAimed, "aimed flag is set while engaging");
    }
    for (let i = run.zombies.length - 1; i >= 0; i--) run.killZombie(i);
    {
      run.spawnZombie("shambler", true);
      const behind = run.zombies[run.zombies.length - 1];
      behind.mesh.position.set(p.x - 4, p.y, p.z);
      behind.spawnProt = 0;
      const handsOff = { forward: 0, strafe: 0, sprint: false, jump: false, fire: false, mine: false, place: false, bomb: false, auto: true };
      const shotsBefore = audio.counts.shoot || 0;
      for (let f = 0; f < 120; f++) {
        integrateBodies(world, 1 / 60);
        run.update(1 / 60, handsOff, true);
        if (run.offers) run.choose(0);
      }
      assert.equal(audio.counts.shoot || 0, shotsBefore, "auto-fire holds with nothing in the sights");
    }
    console.log("  rites: frostbite/flamer gun effects observed");
    console.log("  auto-fire engages and holds correctly");
  }
  }
  }
  }
  // 7c: second wind saves once, then death sticks.
  if (gate("p7c")) {
  {
    const r = await playRun({
      mission: subway, character: content.CHARACTERS[0], maxSeconds: 3, label: "phase7c", timeOverride: 300,
      setup(run) {
        run.passives = { secondwind: 1 };
        run.recompute();
        run.hp = 10;
        run.grace = 0;
        run.iframe = 0;
        run.damagePlayer(50);
      },
    });
    assert.ok(r.run.secondWindUsed, "second wind triggered on lethal damage");
    assert.ok(r.run.hp > 0, `second wind restored health (hp ${r.run.hp})`);
    console.log(`  second wind: saved at ${r.run.hp}hp`);
    r.run.grace = 0;
    r.run.iframe = 0;
    r.run.damagePlayer(99999);
    assert.ok(r.run.over && !r.run.won, "a second lethal hit ends the run");
    console.log("  second wind: a second lethal hit ended the run");
  }

  }
  // 7e: every boon changes the math it claims to change.
  if (gate("p7e")) {
  {
    stub.__resetBodies();
    const world = voxels.generateWorld("subway", 424242);
    const scene = stub.makeScene();
    const camera = makeCamera();
    const audio = makeAudio();
    const view = viewMod.createView(scene);
    view.rebuildAll(world, phys);
    const zeroShop = { hp: 2, speed: 0, magnet: 0, greed: 0, scrap: 0, vest: 0, pockets: 0, stims: 0 };
    const save = content.defaultSave();
    save.shop = { ...zeroShop };
    const run = runMod.createRun({
      scene, camera, view, world, phys, mission: subway, character: content.CHARACTERS[0], save, audio,
      mobile: false, reduce: false, onHurt() {}, onToast() {}, onHit() {},
    });
    const ch = content.CHARACTERS[0];
    const closeTo = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg} (got ${a}, want ${b})`);
    run.passives = { damage: 3 }; run.recompute();
    closeTo(run.dmgMul, 1.48, "hollow points");
    run.passives = { firerate: 2 }; run.recompute();
    closeTo(run.rateMul, 1.24, "hair trigger");
    run.passives = { pierce: 2 }; run.recompute();
    assert.equal(run.extraPierce, 2, "overpenetration");
    run.passives = { magnet: 4 }; run.recompute();
    closeTo(run.magnet, 4.2 + 4 * 0.55, "coin magnet");
    run.passives = { hp: 2 }; run.recompute();
    assert.equal(run.maxHp, run.baseHp + 36, "kevlar liner");
    run.passives = { speed: 3 }; run.recompute();
    closeTo(run.speedStat, ch.speed * 1.24, "platform sprints");
    run.passives = { mining: 2 }; run.recompute();
    closeTo(run.mineMul, ch.mine * 1.9, "quarry rounds");
    run.passives = { helmet: 2 }; run.recompute();
    closeTo(run.toughness, 1 - 2 * 0.06, "riot helmet");
    run.passives = { xp: 2 }; run.recompute();
    run.xp = 0; run.level = 1; run.nextXp = content.xpToNext(1); run.pendingPicks = 0;
    run.addXp(10);
    closeTo(run.xp, 13.6 - content.xpToNext(1), "hazard pay");
    assert.equal(run.level, 2, "hazard pay levels up");
    run.offers = [{ kind: "passive", id: "hp" }];
    run.passives = { hp: 1 }; run.recompute(); run.hp = 50;
    assert.ok(run.choose(0), "boon draft accepted");
    assert.equal(run.hp, 68, "kevlar liner drafted heals 18");
    run.passives = { lifesteal: 2 }; run.recompute(); run.hp = 50;
    run.spawnZombie("shambler", true);
    {
      const z = run.zombies[run.zombies.length - 1];
      run.hurtZombie(z, 20, { x: 1, y: 0, z: 0 });
      assert.ok(run.hp > 50, `field dressing returned health (hp ${run.hp})`);
    }
    const fwd = { forward: 1, strafe: 0, sprint: false, jump: false, fire: false, mine: false, place: false, bomb: false, auto: false };
    run.passives = { adrenaline: 3 }; run.recompute();
    run.hp = run.maxHp;
    run.update(1 / 60, fwd, true);
    {
      const v = run.player.agg.body.getLinearVelocity();
      closeTo(Math.hypot(v.x, v.z) / run.speedStat, 1, "full health runs at par");
    }
    run.hp = Math.round(run.maxHp * 0.3);
    run.update(1 / 60, fwd, true);
    {
      const v = run.player.agg.body.getLinearVelocity();
      const ratio = Math.hypot(v.x, v.z) / run.speedStat;
      assert.ok(Math.abs(ratio - 1.24) < 0.02, `adrenaline kicks in when hurt (ratio ${ratio.toFixed(3)})`);
    }
    run.passives = { scavenger: 3 }; run.recompute();
    run.scrap = 0;
    for (let i = 0; i < 60; i++) {
      run.spawnZombie("shambler", true);
      const z = run.zombies[run.zombies.length - 1];
      run.hurtZombie(z, 99999, { x: 0, y: 0, z: 0 });
      run.killZombie(run.zombies.indexOf(z));
    }
    assert.ok(run.scrap >= 5, `scavenger shook loose scrap (got ${run.scrap})`);
    console.log("  boons: all 13 passive effects observed (damage/rate/pierce/magnet/hp/speed/mining/helmet/xp/lifesteal/adrenaline/scavenger/secondwind)");
    // Secrets pay bonus tokens when pocketed in the live loop.
    {
      const s0 = run.secrets.find((s) => !s.taken);
      assert.ok(s0, "the world hides secrets");
      run.player.mesh.position.set(s0.x, s0.y, s0.z);
      const idle = { forward: 0, strafe: 0, sprint: false, jump: false, fire: false, mine: false, place: false, bomb: false, auto: false };
      const tokBefore = run.bonusTokens;
      const gotBefore = run.secretsGot;
      for (let f = 0; f < 120 && !s0.taken; f++) {
        integrateBodies(world, 1 / 60);
        run.update(1 / 60, idle, true);
        if (run.offers) run.choose(0);
      }
      assert.ok(s0.taken, "walking over a secret pockets it");
      assert.equal(run.secretsGot, gotBefore + 1, "secret counter advances");
      assert.equal(run.bonusTokens, tokBefore + 8, "secrets pay bonus tokens");
      console.log("  secrets: pocketed for bonus tokens");
    }
    // Shop purchases flow into the same stats: permanent upgrades work.
    // (Trauma kit applied at construction: baseHp already includes it.)
    assert.equal(run.baseHp, ch.hp + 24, "trauma kit raises base hp");
    run.passives = {};
    save.shop = { ...zeroShop, hp: 2, speed: 1, magnet: 1, vest: 2, pockets: 1, stims: 1, greed: 0, scrap: 0 };
    run.recompute();
    closeTo(run.speedStat, ch.speed * 1.06, "contractor boots speed up");
    closeTo(run.magnet, 4.2 + 0.8, "magnet palms reach out");
    closeTo(run.toughness, 1 - (2 * 0.04), "riot vest toughens");
    assert.equal(run.scrapCap, 50, "deep pockets carry more");
    assert.equal(run.staminaMax, 125, "stim stash endures");
    run.kills = 100; run.level = 5; run.bonusTokens = 4;
    run.finish(true);
    assert.equal(run.result.tokens, 71, "win payout math (kills/level/reward/bonus)");
    assert.equal(run.result.mission, "platform", "result names the mission");
    console.log("  boons: shop upgrades flow into the run");
  }
  }
  // 7f: an elite that dies pays bonus loot (its own spawn is covered live in phase 5).
  if (gate("p7f")) {
  {
    stub.__resetBodies();
    const world = voxels.generateWorld("subway", 424242);
    const scene = stub.makeScene();
    const camera = makeCamera();
    const audio = makeAudio();
    const view = viewMod.createView(scene);
    view.rebuildAll(world, phys);
    const toasts = [];
    const run = runMod.createRun({
      scene, camera, view, world, phys, mission: subway, character: content.CHARACTERS[2], save: content.defaultSave(), audio,
      mobile: false, reduce: false, onHurt() {}, onToast: (t) => toasts.push(t), onHit() {},
    });
    run.baseHp = 4000;
    run.passives = { damage: 10 };
    run.recompute();
    run.hp = run.maxHp;
    run.elapsed = 80;
    let elite = null;
    for (let i = 0; i < 40 && !elite; i++) {
      run.spawnZombie("brute", true);
      const z = run.zombies[run.zombies.length - 1];
      if (z.elite) elite = z;
      else run.killZombie(run.zombies.length - 1);
    }
    assert.ok(elite, "an elite surfaced within 40 spawns");
    const p = run.player.mesh.position;
    elite.mesh.position.set(p.x + 3, p.y, p.z);
    elite.spawnProt = 0;
    camera.rotation.y = Math.atan2(3, 0);
    camera.rotation.x = Math.atan2(-0.62, 3);
    const firing = { forward: 0, strafe: 0, sprint: false, jump: false, fire: true, mine: false, place: false, bomb: false, auto: false };
    const lootBefore = run.pickups.length;
    let eliteDown = false;
    for (let f = 0; f < 900 && !eliteDown; f++) {
      integrateBodies(world, 1 / 60);
      run.update(1 / 60, firing, true);
      if (run.offers) run.choose(0);
      if (elite.dead || !run.zombies.includes(elite)) eliteDown = true;
    }
    assert.ok(eliteDown, "focused fire puts the elite down");
    assert.ok(run.pickups.length > lootBefore, `elite death drops bonus loot (pickups ${lootBefore} -> ${run.pickups.length})`);
    console.log("  elite: bonus loot paid out on an elite kill");
  }
  }
  // 7g: hazards bite back — uranium blows, sludge burns, the void spits you out, screamers call friends.
  if (gate("p7g")) {
  {
    const mkRun = (biome, seed, charIdx = 0) => {
      stub.__resetBodies();
      const world = voxels.generateWorld(biome, seed);
      const scene = stub.makeScene();
      const camera = makeCamera();
      const audio = makeAudio();
      const view = viewMod.createView(scene);
      view.rebuildAll(world, phys);
      const save = content.defaultSave();
      save.shop = { hp: 0, speed: 0, magnet: 0, greed: 0, scrap: 0, vest: 0, pockets: 0, stims: 0 };
      const run = runMod.createRun({
        scene, camera, view, world, phys, mission: subway, character: content.CHARACTERS[charIdx], save, audio,
        mobile: false, reduce: false, onHurt() {}, onToast() {}, onHit() {},
      });
      return { run, world, camera, audio };
    };
    const idle = { forward: 0, strafe: 0, sprint: false, jump: false, fire: false, mine: false, place: false, bomb: false, auto: false };
    // Hot veins: break uranium until one blows.
    {
      let useed = 424242;
      for (const s of [424242, 7, 1337, 9001]) {
        const w = voxels.generateWorld("foundry", s);
        let n = 0;
        for (let x = 0; x < w.sx && n < 5; x++)
          for (let y = 0; y < w.sy && n < 5; y++)
            for (let z = 0; z < w.sz && n < 5; z++) if (w.get(x, y, z) === voxels.URANIUM) n++;
        if (n >= 5) { useed = s; break; }
      }
      const { run, world } = mkRun("foundry", useed);
      let booms = 0;
      const innerExplode = run.explode.bind(run);
      run.explode = (...args) => { booms++; return innerExplode(...args); };
      let broken = 0;
      for (let x = 0; x < world.sx && broken < 40; x++)
        for (let y = 0; y < world.sy && broken < 40; y++)
          for (let z = 0; z < world.sz && broken < 40; z++) {
            if (world.get(x, y, z) !== voxels.URANIUM) continue;
            const hit = run.breakBlock(x, y, z, 999);
            if (hit && hit.broken) broken++;
          }
      assert.ok(broken > 0, "uranium veins break open");
      assert.ok(booms > 0, `a hot vein blew (broke ${broken}, booms ${booms})`);
      console.log(`  hazards: uranium blew (seed ${useed})`);
    }
    // Sludge burns whatever stands in it.
    {
      const { run, world } = mkRun("sewer", 424242);
      let cell = null;
      for (let x = 0; x < world.sx && !cell; x++)
        for (let y = 0; y < world.sy && !cell; y++)
          for (let z = 0; z < world.sz && !cell; z++)
            if (world.get(x, y, z) === voxels.SLUDGE && world.solid(x, y - 1, z)) cell = { x, y, z };
      assert.ok(cell, "sewer has standing sludge");
      run.player.mesh.position.set(cell.x + 0.5, cell.y + 1.0, cell.z + 0.5);
      const hp0 = run.hp;
      for (let f = 0; f < 60; f++) {
        integrateBodies(world, 1 / 60);
        run.update(1 / 60, idle, true);
      }
      assert.ok(run.hp < hp0, `sludge burned the cleaner (hp ${hp0.toFixed(0)} -> ${run.hp.toFixed(0)})`);
      console.log("  hazards: sludge burns");
    }
    // The void spits you back out (minus some skin).
    {
      const { run, world } = mkRun("subway", 424242);
      run.hp = run.maxHp;
      run.player.mesh.position.set(world.spawn.x, -1, world.spawn.z);
      for (let f = 0; f < 3; f++) {
        integrateBodies(world, 1 / 60);
        run.update(1 / 60, idle, true);
      }
      const p = run.player.mesh.position;
      const home = Math.hypot(p.x - world.spawn.x, p.z - world.spawn.z);
      assert.ok(home < 1, "void fall respawns at the spawn pad");
      assert.equal(run.hp, run.maxHp - 12, "the void takes its toll");
      console.log("  hazards: void fall rescued with damage");
    }
    // A screamer in earshot calls the platform.
    {
      const { run, world } = mkRun("subway", 424242);
      run.baseHp = 4000;
      run.recompute();
      run.hp = run.maxHp;
      run.spawnZombie("screamer", true);
      const z = run.zombies[run.zombies.length - 1];
      const p = run.player.mesh.position;
      z.mesh.position.set(p.x + 10, p.y, p.z);
      z.spawnProt = 0;
      for (let f = 0; f < 600 && run.zombies.length < 3; f++) {
        integrateBodies(world, 1 / 60);
        run.update(1 / 60, idle, true);
        if (run.offers) run.choose(0);
      }
      assert.ok(run.zombies.length >= 3, `screamer called for backup (horde ${run.zombies.length})`);
      console.log("  hazards: screamer called the platform");
    }
  }
  }
  // 7h: procedural builders — every zombie gets a complete articulated body, every gun a viewmodel.
  if (gate("p7h")) {
  {
    stub.__resetBodies();
    const scene = stub.makeScene();
    const skin = new stub.StandardMaterial("zcc-test-skin", scene);
    let parts = 0;
    for (const id of Object.keys(content.ZOMBIES)) {
      const def = content.ZOMBIES[id];
      const root = viewMod.makeCreep(scene, skin, def, null);
      assert.ok(root && !root.isDisposed(), `${id} builds a live root`);
      const meshes = root.getChildMeshes();
      assert.ok(meshes.length >= 7, `${id} has a full body (got ${meshes.length} parts)`);
      for (const m of meshes) {
        assert.ok(Number.isFinite(m.position.x + m.position.y + m.position.z), `${id}.${m.name} positioned finitely`);
        assert.ok(Number.isFinite(m.rotation.x + m.rotation.y + m.rotation.z), `${id}.${m.name} rotated finitely`);
      }
      assert.ok(root.metadata && root.metadata.armL && root.metadata.armR, `${id} exposes anim arms`);
      const edge = meshes.find((m) => m.material && m.material.metadata && m.material.metadata.own);
      assert.ok(edge, `${id} gets its own cloned skin material`);
      parts += meshes.length;
      root.dispose();
    }
    const camera = makeCamera();
    const gunMat = new stub.StandardMaterial("zcc-test-gun", scene);
    for (const id of Object.keys(content.WEAPONS)) {
      const gun = viewMod.makeGun(scene, camera, gunMat, null, id);
      assert.ok(gun && gun.muzzle, `${id} builds a viewmodel with a muzzle`);
      assert.ok(Number.isFinite(gun.position.x + gun.position.y + gun.position.z), `${id} viewmodel placed finitely`);
      const bits = gun.getChildMeshes().length;
      assert.ok(bits >= 3, `${id} viewmodel has geometry (got ${bits} parts)`);
      gun.dispose();
    }
    console.log(`  builders: ${Object.keys(content.ZOMBIES).length} creeps (${parts} parts) + ${Object.keys(content.WEAPONS).length} viewmodels built clean`);
  }
  }
  // 7i: sprinting drains stamina, rest refills it, stim packs speed recovery.
  if (gate("p7i")) {
  {
    stub.__resetBodies();
    const world = voxels.generateWorld("subway", 424242);
    const scene = stub.makeScene();
    const camera = makeCamera();
    const audio = makeAudio();
    const view = viewMod.createView(scene);
    view.rebuildAll(world, phys);
    const save = content.defaultSave();
    save.shop = { hp: 0, speed: 0, magnet: 0, greed: 0, scrap: 0, vest: 0, pockets: 0, stims: 0 };
    const run = runMod.createRun({
      scene, camera, view, world, phys, mission: subway, character: content.CHARACTERS[0], save, audio,
      mobile: false, reduce: false, onHurt() {}, onToast() {}, onHit() {},
    });
    assert.equal(run.stamina, 100, "shifts start with full stamina");
    const sprint = { forward: 1, strafe: 0, sprint: true, jump: false, fire: false, mine: false, place: false, bomb: false, auto: false };
    const idle = { forward: 0, strafe: 0, sprint: false, jump: false, fire: false, mine: false, place: false, bomb: false, auto: false };
    for (let f = 0; f < 60; f++) {
      integrateBodies(world, 1 / 60);
      run.update(1 / 60, sprint, true);
    }
    assert.ok(run.stamina < 100, `sprinting drains stamina (now ${run.stamina.toFixed(1)})`);
    const drained = run.stamina;
    for (let f = 0; f < 120; f++) {
      integrateBodies(world, 1 / 60);
      run.update(1 / 60, idle, true);
    }
    assert.ok(run.stamina > drained, "resting refills stamina");
    assert.ok(Math.abs(run.stamina - run.staminaMax) < 1, "rest refills to full");
    run.stamina = 40;
    run.save.shop.stims = 2;
    for (let f = 0; f < 30; f++) {
      integrateBodies(world, 1 / 60);
      run.update(1 / 60, idle, true);
    }
    assert.ok(Math.abs(run.stamina - 57) < 1, `stim packs accelerate recovery (now ${run.stamina.toFixed(1)})`);
    console.log("  stamina: sprint drains, rest refills, stims accelerate");
  }
  }
  // 7j: overlay freeze — with offers (or death) on screen the world holds
  // still while the camera keeps tracking.
  if (gate("p7j")) {
  {
    stub.__resetBodies();
    const world = voxels.generateWorld("subway", 424242);
    const scene = stub.makeScene();
    const camera = makeCamera();
    const audio = makeAudio();
    const view = viewMod.createView(scene);
    view.rebuildAll(world, phys);
    const save = content.defaultSave();
    save.shop = { hp: 0, speed: 0, magnet: 0, greed: 0, scrap: 0, vest: 0, pockets: 0, stims: 0 };
    const run = runMod.createRun({
      scene, camera, view, world, phys, mission: subway, character: content.CHARACTERS[0], save, audio,
      mobile: false, reduce: false, onHurt() {}, onToast() {}, onHit() {},
    });
    run.spawnZombie("shambler", true);
    run.spawnZombie("jogger", true);
    run.spawnZombie("crawler", true);
    const idle = { forward: 0, strafe: 0, sprint: false, jump: false, fire: false, mine: false, place: false, bomb: false, auto: false };
    const p0 = run.player.mesh.position.clone();
    const z0 = run.zombies.map((z) => z.mesh.position.clone());
    run.offers = [{ kind: "heal" }];
    for (let f = 0; f < 120; f++) run.update(1 / 60, idle, false);
    assert.equal(run.elapsed, 0, "the clock holds while picking");
    assert.equal(run.zombies.length, z0.length, "nothing spawns while picking");
    {
      const p = run.player.mesh.position;
      assert.ok(Math.abs(p.x - p0.x) + Math.abs(p.y - p0.y) + Math.abs(p.z - p0.z) < 1e-9, "the cleaner holds still while picking");
    }
    for (let i = 0; i < z0.length; i++) {
      const q = run.zombies[i].mesh.position;
      assert.ok(Math.abs(q.x - z0[i].x) + Math.abs(q.y - z0[i].y) + Math.abs(q.z - z0[i].z) < 1e-9, "zombies hold still while picking");
    }
    const cp = run.camera.position;
    const pp = run.player.mesh.position;
    assert.ok(Math.abs(cp.x - pp.x) + Math.abs(cp.y - (pp.y + 0.62)) + Math.abs(cp.z - pp.z) < 1e-9, "camera keeps tracking while picking");
    assert.ok(run.offers && run.offers.length > 0, "the offer waits for the player");
    console.log("  freeze-frame: offers pause the world, not the camera");
  }
  }
  // 7d: the whole roster can draw blood with their own starting weapon.
  if (gate("p7d")) {
  {
    for (let i = 0; i < content.CHARACTERS.length; i++) {
      const ch = content.CHARACTERS[i];
      const r = await playRun({ mission: subway, character: ch, maxSeconds: 20, label: `phase7d-${ch.id}`, timeOverride: 12, tank: true });
      assert.ok(r.run.kills > 0, `${ch.id} got kills with ${ch.weapon} (got ${r.run.kills})`);
      console.log(`  ${ch.id} (${ch.weapon}): kills=${r.run.kills}`);
    }
  }
}
}
}

if (gate("p9")) {
console.log("phase 9: chaos monkey — random play must never crash or NaN");
{
  const biomes = ["subway", "sewer", "shelter", "cave", "morgue", "foundry"];
  for (const chaosSeed of [7001, 424242, 99]) {
    for (const biome of biomes) {
      const mission = { id: `chaos-${biome}`, name: "Chaos Shift", biome, time: 300, reward: 0, index: 0, fog: [0.05, 0.05, 0.06], density: 0.016 };
      const r = await playRun({ mission, character: content.CHARACTERS[3], maxSeconds: 30, label: `phase9-${biome}-${chaosSeed}`, chaosSeed });
      console.log(`  ${biome} (seed ${chaosSeed}): survived ${r.run.elapsed.toFixed(0)}s, kills=${r.run.kills}, over=${r.run.over}`);
    }
  }
}
}

if (gate("p10")) {
console.log("phase 10: variants — recruit eases in, nightmare punishes, mobile throttles spawns");
{
  const subway = content.MISSIONS.find((m) => m.id === "platform");
  assert.ok(subway, "platform mission exists");
  const r1 = await playRun({ mission: subway, character: content.CHARACTERS[0], maxSeconds: 60, label: "phase10-recruit", timeOverride: 25, difficulty: "recruit" });
  assert.ok(r1.run.over && r1.run.won, "recruit shift is winnable by a base cleaner");
  console.log(`  recruit: won, kills=${r1.run.kills}, level=${r1.run.level}`);
  const r2 = await playRun({ mission: subway, character: content.CHARACTERS[0], maxSeconds: 75, label: "phase10-nightmare", timeOverride: 40, tank: true, difficulty: "nightmare" });
  assert.ok(r2.run.over && r2.run.won, "nightmare shift completes end to end");
  assert.ok(r2.run.result.tokens > 0, `nightmare run pays out (got ${r2.run.result.tokens})`);
  console.log(`  nightmare: won, kills=${r2.run.kills}, tokens=${r2.run.result.tokens}`);
  const r3 = await playRun({ mission: subway, character: content.CHARACTERS[0], maxSeconds: 60, label: "phase10-mobile", timeOverride: 25, mobile: true });
  assert.ok(r3.run.cap < 18, `mobile run caps the horde lower (cap ${r3.run.cap})`);
  assert.ok(r3.run.over && r3.run.won, "mobile shift is winnable");
  console.log(`  mobile: won, kills=${r3.run.kills}, cap=${r3.run.cap}`);
  const r4 = await playRun({ mission: subway, character: content.CHARACTERS[0], maxSeconds: 60, label: "phase10-reduced", timeOverride: 25, reduce: true });
  assert.ok(r4.run.reduce === true, "reduced-motion flag reaches the run");
  assert.ok(r4.run.over && r4.run.won, "reduced-motion shift is winnable");
  console.log(`  reduced motion: won, kills=${r4.run.kills}`);
}
}

if (gate("p11")) {
console.log("phase 11: true fresh start — zero shop upgrades, base cleaner");
{
  const subway = content.MISSIONS.find((m) => m.id === "platform");
  assert.ok(subway, "platform mission exists");
  const r = await playRun({ mission: subway, character: content.CHARACTERS[0], maxSeconds: 60, label: "phase11", timeOverride: 25, freshSave: true });
  assert.ok(r.run.over && r.run.won, "a brand-new cleaner wins the first shift");
  assert.ok(r.run.kills > 0, `fresh save got kills (got ${r.run.kills})`);
  console.log(`  fresh: won, kills=${r.run.kills}, level=${r.run.level}`);
}
}

if (gate("p8")) {
console.log("phase 8: seed sweep — the win path holds on unfamiliar ground");
{
  const platform = content.MISSIONS.find((m) => m.id === "platform");
  const shelter = content.MISSIONS.find((m) => m.id === "shelter");
  assert.ok(platform && shelter, "sweep missions exist");
  for (const seed of [7, 1337, 9001, 555, 314159, 2024, 31337]) {
    const r = await playRun({ mission: platform, character: content.CHARACTERS[0], maxSeconds: 60, label: `phase8-platform-${seed}`, timeOverride: 25, seed });
    assert.ok(r.run.over && r.run.won, `platform seed ${seed} won`);
    assert.ok(r.run.kills > 0, `platform seed ${seed} got kills (got ${r.run.kills})`);
    console.log(`  platform seed ${seed}: won, kills=${r.run.kills}, level=${r.run.level}`);
  }
  for (const seed of [7, 1337, 9001, 555]) {
    const r = await playRun({ mission: shelter, character: content.CHARACTERS[1], maxSeconds: 60, label: `phase8-shelter-${seed}`, timeOverride: 25, seed });
    assert.ok(r.run.over && r.run.won, `shelter seed ${seed} won`);
    assert.ok(r.run.kills > 0, `shelter seed ${seed} got kills (got ${r.run.kills})`);
    console.log(`  shelter seed ${seed}: won, kills=${r.run.kills}, level=${r.run.level}`);
  }
}
}

if (gate("p8b")) {
console.log("phase 8b: roster sweep — every cleaner clears Lexington unassisted");
{
  const platform = content.MISSIONS.find((m) => m.id === "platform");
  assert.ok(platform, "platform mission exists");
  for (const ch of content.CHARACTERS) {
    let wins = 0;
    for (const seed of [424242, 7, 1337]) {
      const r = await playRun({ mission: platform, character: ch, maxSeconds: 200, label: `phase8b-${ch.id}-${seed}`, seed });
      if (r.run.over && r.run.won) wins++;
      console.log(`  ${ch.id} (${ch.weapon}) seed ${seed}: over=${r.run.over} won=${r.run.won} kills=${r.run.kills} level=${r.run.level}`);
    }
    assert.ok(wins >= 2, `${ch.id} clears the platform on most layouts (won ${wins}/3)`);
  }
}
}

if (gate("p8c")) {
console.log("phase 8c: campaign sweep — a prepared starter clears every timed shift unassisted");
{
  const ruiz = content.CHARACTERS[0];
  const prepared = (run) => {
    for (const item of content.SHOP) run.save.shop[item.id] = item.max;
    run.baseHp = run.character.hp + run.save.shop.hp * 12;
    run.recompute();
    run.hp = run.maxHp;
  };
  for (const id of ["platform", "drain", "shelter", "warren", "morgue", "foundry", "nest"]) {
    const mission = content.MISSIONS.find((m) => m.id === id);
    assert.ok(mission, `${id} mission exists`);
    const budget = mission.time > 0 ? mission.time + 120 : 600;
    // Late shifts assume permanent upgrades: max the shop so the sweep
    // tests mission fairness, not poverty. (baseHp is set at construction,
    // so refresh it too — recompute only derives maxHp from it.)
    const r = await playRun({ mission, character: ruiz, maxSeconds: budget, label: `phase8c-${id}`, setup: prepared });
    assert.ok(r.run.over && r.run.won, `${id} clears unassisted (over=${r.run.over} won=${r.run.won})`);
    console.log(`  ${id}: won, kills=${r.run.kills}, level=${r.run.level}`);
  }
  // Double Shift is an 8-minute marathon against a capped horde: the
  // mediocre driver wins some layouts and loses others, so the honest bar
  // here is existence — a prepared cleaner CAN clear it — not consistency.
  {
    const double = content.MISSIONS.find((m) => m.id === "double");
    let wins = 0;
    for (const seed of [424242, 7, 1337]) {
      const r = await playRun({ mission: double, character: ruiz, maxSeconds: double.time + 120, label: `phase8c-double-${seed}`, seed, setup: prepared });
      if (r.run.over && r.run.won) wins++;
      console.log(`  double seed ${seed}: over=${r.run.over} won=${r.run.won} kills=${r.run.kills} level=${r.run.level}`);
    }
    assert.ok(wins >= 1, `double shift is clearable unassisted (won ${wins}/3)`);
  }
}
}

if (gate("p8d")) {
console.log("phase 8d: career sweep — the starter clears the campaign on earned upgrades alone");
{
  // Own the global stream: the career's trajectories must not depend on
  // which phases ran before it (a shifted stream once flipped a drain leg).
  Math.random = voxels.mulberry32(0x8d);
  const ruiz = content.CHARACTERS[0];
  const career = content.defaultSave();
  const applyCareer = (run) => {
    run.save.shop = { ...career.shop };
    run.baseHp = run.character.hp + run.save.shop.hp * 12;
    run.recompute();
    run.hp = run.maxHp;
  };
  const buyCheapest = () => {
    for (;;) {
      const rank = (id) => career.shop[id] || 0;
      const cand = content.SHOP
        .filter((i) => rank(i.id) < i.max && career.tokens >= i.costs[rank(i.id)])
        .sort((a, b) => a.costs[rank(a.id)] - b.costs[rank(b.id)])[0];
      if (!cand) break;
      career.tokens -= cand.costs[rank(cand.id)];
      career.shop[cand.id] = rank(cand.id) + 1;
    }
  };
  for (const id of ["platform", "drain", "shelter", "warren", "morgue", "foundry", "nest", "double"]) {
    const mission = content.MISSIONS.find((m) => m.id === id);
    assert.ok(content.missionOpen(career, mission), `${id} unlocked by career progress`);
    const budget = mission.time > 0 ? mission.time + 120 : 600;
    // Grind like a player: a lost shift still pays its bounty, and the
    // retry is a fresh layout. A fair mission falls within 3 attempts.
    let won = false;
    for (const seed of [424242, 7, 1337]) {
      const r = await playRun({ mission, character: ruiz, maxSeconds: budget, label: `phase8d-${id}-${seed}`, seed, setup: applyCareer });
      career.tokens += r.run.result?.tokens || 0;
      if (r.run.over && r.run.won) {
        won = true;
        console.log(`  ${id}: won (seed ${seed}), kills=${r.run.kills}, level=${r.run.level}`);
        break;
      }
      console.log(`  ${id}: lost (seed ${seed}) — regrouping`);
    }
    assert.ok(won, `${id} clears on earned upgrades within 3 attempts`);
    if (!career.cleared.includes(id)) career.cleared.push(id);
    content.refreshUnlocks(career);
    buyCheapest();
    {
      const ranks = Object.values(career.shop).reduce((a, b) => a + b, 0);
      console.log(`  ${id}: career purse=${career.tokens}, ranks=${ranks}, unlocks=[${career.chars.join(",")}]`);
    }
  }
  // Endless Descent has no clock: a developed career must hold the line.
  {
    const descent = content.MISSIONS.find((m) => m.id === "descent");
    const r = await playRun({ mission: descent, character: ruiz, maxSeconds: 200, label: "phase8d-descent", setup: applyCareer });
    assert.ok(r.run.elapsed > 150, `endless pressures the career (elapsed ${r.run.elapsed.toFixed(0)})`);
    assert.ok(r.run.kills > 0, "career fights back in the deep");
    console.log(`  descent: survived ${r.run.elapsed.toFixed(0)}s, kills=${r.run.kills}, level=${r.run.level}`);
  }
}
}

console.log("ALL SIM CHECKS PASSED");
