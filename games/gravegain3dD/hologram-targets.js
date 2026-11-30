// GraveGain3dD BUILD-13: Metro-Sec Hologram Firing Range.
// Holographic human targets with an animated holo look (scanlines / flicker /
// transparency via StandardMaterial animation — the vendored Babylon arena
// build has no ShaderMaterial), white hit-flash, ragdoll-lite tip-over fall
// with dissolve, and escalating respawn waves.
//
// Wiring (main.js):
//   import { createHologramRange } from './hologram-targets.js';
//   const holoRange = createHologramRange(scene, city, { onBanner, onTargetDown, onWaveClear });
//   holoRange.update(dt, t, playerPos);                       // per-frame, next to charMgr.update
//   holoRange.damageFromSegment(a, b, dmg);                   // player projectiles
//   holoRange.damageMelee(center, range, dmg, dirX, dirZ);    // melee swings
//   holoRange.findAimTarget(origin, maxDist);                 // mobile aim-lock assist
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';

// Firing-range anchor: open plaza ground south-east of the Neo-Capitol district,
// clear of the Tidal Basin water band (z in -98..-133) and the Mall crowds.
export const HOLO_RANGE_ANCHOR = { x: 96, z: -60 };
const FALLBACK_ANCHORS = [
  { x: 96, z: -60 },
  { x: 80, z: -48 },
  { x: 112, z: -72 },
  { x: 64, z: -60 },
  { x: 96, z: -44 }
];
const MAX_SLOTS = 6;
const SLOT_SPACING = 3.4;

// Escalating respawn waves. Past the table, waves loop with hp scaling.
export const HOLO_WAVES = [
  { count: 3, hp: 30, strafe: 0, reward: 40 },
  { count: 4, hp: 45, strafe: 1.1, reward: 50 },
  { count: 5, hp: 60, strafe: 1.9, reward: 60 },
  { count: 6, hp: 80, strafe: 2.7, reward: 75 }
];
const INTER_WAVE_DELAY = 2.5;
const HOLO_TINT = [0.25, 0.9, 1.0];

/** Damage multipliers vs torso for projectile hits (head rewards crisp aim). */
export const HOLO_HIT_MULT = { head: 1.45, torso: 1, limb: 0.88 };

const SEG_HIT_RADIUS = 1.12;

export function waveConfig(wave) {
  const base = HOLO_WAVES[Math.min(wave - 1, HOLO_WAVES.length - 1)];
  const loops = Math.max(0, wave - HOLO_WAVES.length);
  return { ...base, hp: Math.round(base.hp * (1 + loops * 0.35)) };
}

function segmentPointDistSq(px, py, pz, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  const lenSq = dx * dx + dy * dy + dz * dz;
  const t = lenSq > 1e-8
    ? Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy + (pz - a.z) * dz) / lenSq))
    : 0;
  const ox = a.x + dx * t - px;
  const oy = a.y + dy * t - py;
  const oz = a.z + dz * t - pz;
  return ox * ox + oy * oy + oz * oz;
}

function closestPointOnSegment(px, py, pz, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  const lenSq = dx * dx + dy * dy + dz * dz;
  const t = lenSq > 1e-8
    ? Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy + (pz - a.z) * dz) / lenSq))
    : 0;
  return { x: a.x + dx * t, y: a.y + dy * t, z: a.z + dz * t, t };
}

function holoHitZone(target, hitY) {
  const base = target.pos.y;
  const rel = hitY - base;
  if (rel > 1.52) return 'head';
  if (rel > 0.92) return 'torso';
  return 'limb';
}

export function createHologramRange(scene, city = null, opts = {}) {
  const onBanner = typeof opts.onBanner === 'function' ? opts.onBanner : () => {};
  const onTargetDown = typeof opts.onTargetDown === 'function' ? opts.onTargetDown : () => {};
  const onWaveClear = typeof opts.onWaveClear === 'function' ? opts.onWaveClear : () => {};
  const startWave = Number.isFinite(opts.startWave) && opts.startWave >= 1 ? Math.floor(opts.startWave) : 1;

  const groundY = (x, z) => {
    try {
      if (city && typeof city.getSurfaceHeight === 'function') {
        const y = city.getSurfaceHeight(x, z, 30, 0.6);
        if (Number.isFinite(y)) return y;
      }
    } catch (e) { /* headless / pre-city */ }
    return 0.12;
  };
  const blockedAt = (x, z) => {
    try {
      if (city && typeof city.resolveCircleCollision === 'function') {
        const probe = new BABYLON.Vector3(x, groundY(x, z) + 1.0, z);
        return !!city.resolveCircleCollision(probe, 1.4, 2.2);
      }
    } catch (e) { /* treat as free */ }
    return false;
  };

  let anchor = FALLBACK_ANCHORS[0];
  for (const cand of FALLBACK_ANCHORS) {
    if (!blockedAt(cand.x, cand.z)) { anchor = cand; break; }
  }

  // ---- Shared holo materials (cloned per target so flash/dissolve are independent) ----
  function makeBodyMaterial(name) {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = new BABYLON.Color3(...HOLO_TINT);
    m.emissiveColor = new BABYLON.Color3(HOLO_TINT[0] * 0.9, HOLO_TINT[1] * 0.9, HOLO_TINT[2] * 0.9);
    m.specularColor = new BABYLON.Color3(0.05, 0.08, 0.1);
    m.disableLighting = true;
    m.backFaceCulling = false;
    m.alpha = 0.55;
    return m;
  }
  const padMat = new BABYLON.StandardMaterial('holo-pad', scene);
  padMat.diffuseColor = new BABYLON.Color3(0.08, 0.12, 0.18);
  padMat.emissiveColor = new BABYLON.Color3(0.1, 0.55, 0.7);
  padMat.specularColor = new BABYLON.Color3(0.1, 0.12, 0.14);
  const beamMat = new BABYLON.StandardMaterial('holo-beam', scene);
  beamMat.diffuseColor = new BABYLON.Color3(...HOLO_TINT);
  beamMat.emissiveColor = new BABYLON.Color3(HOLO_TINT[0] * 0.7, HOLO_TINT[1] * 0.7, HOLO_TINT[2] * 0.7);
  beamMat.disableLighting = true;
  beamMat.backFaceCulling = false;
  beamMat.alpha = 0.10;
  const scanMat = new BABYLON.StandardMaterial('holo-scan', scene);
  scanMat.diffuseColor = new BABYLON.Color3(0.9, 1.0, 1.0);
  scanMat.emissiveColor = new BABYLON.Color3(0.85, 1.0, 1.0);
  scanMat.disableLighting = true;
  scanMat.backFaceCulling = false;
  scanMat.alpha = 0.5;
  const backstopMat = new BABYLON.StandardMaterial('holo-backstop', scene);
  backstopMat.diffuseColor = new BABYLON.Color3(0.05, 0.08, 0.13);
  backstopMat.emissiveColor = new BABYLON.Color3(0.03, 0.22, 0.30);
  backstopMat.specularColor = new BABYLON.Color3(0.1, 0.12, 0.14);

  // ---- Range furniture: backstop wall + lane pads with projector beams ----
  const furniture = [];
  const backstop = BABYLON.MeshBuilder.CreateBox('holo-backstop', {
    width: MAX_SLOTS * SLOT_SPACING + 4, height: 3.4, depth: 0.6
  }, scene);
  backstop.material = backstopMat;
  backstop.isPickable = false;
  {
    const bx = anchor.x;
    const bz = anchor.z - 3.2;
    backstop.position.set(bx, groundY(bx, bz) + 1.7, bz);
  }
  furniture.push(backstop);

  function slotPos(i, count) {
    const x = anchor.x + (i - (count - 1) / 2) * SLOT_SPACING;
    const z = anchor.z + ((i * 37) % 3) * 0.35;
    return { x, z, y: groundY(x, z) };
  }

  const slots = [];
  for (let i = 0; i < MAX_SLOTS; i++) {
    const p = slotPos(i, MAX_SLOTS);
    const pad = BABYLON.MeshBuilder.CreateCylinder('holo-pad-' + i, {
      diameter: 1.5, height: 0.12, tessellation: 20
    }, scene);
    pad.material = padMat;
    pad.position.set(p.x, p.y + 0.06, p.z);
    pad.isPickable = false;
    const beam = BABYLON.MeshBuilder.CreateBox('holo-beam-' + i, {
      width: 0.9, height: 2.2, depth: 0.9
    }, scene);
    beam.material = beamMat;
    beam.position.set(p.x, p.y + 1.15, p.z);
    beam.isPickable = false;
    furniture.push(pad, beam);
    slots.push({ pad, beam, baseX: p.x, baseZ: p.z, baseY: p.y });
  }

  // ---- Holographic humanoid targets ----
  function buildTargetMeshes(suffix) {
    const root = new BABYLON.TransformNode('holo-target-' + suffix, scene);
    const bodyMat = makeBodyMaterial('holo-body-' + suffix);
    const mk = (name, w, h, d, x, y, z, parent = root) => {
      const m = BABYLON.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
      m.material = bodyMat;
      m.parent = parent;
      m.position.set(x, y, z);
      m.isPickable = false;
      return m;
    };
    // Feet together on the pad, ~1.9m humanoid silhouette.
    mk('holo-torso-' + suffix, 0.56, 0.66, 0.32, 0, 1.18, 0);
    mk('holo-trim-' + suffix, 0.60, 0.07, 0.36, 0, 1.48, 0);
    mk('holo-head-' + suffix, 0.36, 0.36, 0.36, 0, 1.70, 0);
    mk('holo-visor-' + suffix, 0.34, 0.11, 0.06, 0, 1.72, 0.18);
    const mkLimb = (name, x, y, w, h, d) => {
      const pivot = new BABYLON.TransformNode(name + '-pivot', scene);
      pivot.parent = root;
      pivot.position.set(x, y, 0);
      mk(name, w, h, d, 0, -h * 0.5, 0, pivot);
      return pivot;
    };
    const armL = mkLimb('holo-armL-' + suffix, -0.37, 1.44, 0.18, 0.60, 0.20);
    const armR = mkLimb('holo-armR-' + suffix, 0.37, 1.44, 0.18, 0.60, 0.20);
    const legL = mkLimb('holo-legL-' + suffix, -0.15, 0.85, 0.21, 0.84, 0.24);
    const legR = mkLimb('holo-legR-' + suffix, 0.15, 0.85, 0.21, 0.84, 0.24);
    // Scrolling scanline bands across the torso/head column.
    const bands = [];
    for (let b = 0; b < 3; b++) {
      const band = BABYLON.MeshBuilder.CreateBox('holo-scan-' + suffix + '-' + b, {
        width: 0.72, height: 0.055, depth: 0.44
      }, scene);
      band.material = scanMat;
      band.parent = root;
      band.position.set(0, 0.6 + b * 0.55, 0);
      band.isPickable = false;
      bands.push(band);
    }
    return { root, bodyMat, armL, armR, legL, legR, bands };
  }

  const targets = [];
  for (let i = 0; i < MAX_SLOTS; i++) {
    const view = buildTargetMeshes(i);
    view.root.setEnabled(false);
    targets.push({
      index: i,
      view,
      pos: new BABYLON.Vector3(slots[i].baseX, slots[i].baseY, slots[i].baseZ),
      homeX: slots[i].baseX,
      homeZ: slots[i].baseZ,
      hp: 0,
      maxHp: 1,
      state: 'off', // off | spawning | active | falling | dissolving
      stateT: 0,
      flash: 0,
      phase: Math.random() * Math.PI * 2,
      strafeAmp: 0,
      strafeSpeed: 1.4,
      reward: 40,
      posProxy: null
    });
  }

  let enabled = true;
  let wave = 0;
  let interWaveT = 0;
  let announced = false;
  const stats = { kills: 0, hits: 0, wavesCleared: 0 };

  function aliveCount() {
    let n = 0;
    for (const t of targets) if (t.state === 'active' || t.state === 'spawning' || t.state === 'falling' || t.state === 'dissolving') n++;
    return n;
  }

  function spawnWave(n) {
    wave = n;
    const cfg = waveConfig(n);
    for (let i = 0; i < targets.length; i++) {
      const t = targets[i];
      if (i < cfg.count) {
        const s = slots[i];
        t.homeX = s.baseX + (Math.random() - 0.5) * 0.8;
        t.homeZ = s.baseZ + (Math.random() - 0.5) * 0.8;
        const gy = groundY(t.homeX, t.homeZ);
        t.pos.set(t.homeX, gy, t.homeZ);
        t.hp = cfg.hp;
        t.maxHp = cfg.hp;
        t.reward = cfg.reward;
        t.strafeAmp = cfg.strafe;
        t.strafeSpeed = 1.1 + Math.random() * 0.9 + n * 0.08;
        t.phase = Math.random() * Math.PI * 2;
        t.state = 'spawning';
        t.stateT = 0;
        t.flash = 0;
        t.view.root.position.copyFrom(t.pos);
        t.view.root.rotation.set(0, Math.PI + (Math.random() - 0.5) * 0.4, 0);
        t.view.root.setEnabled(true);
        t.view.root.scaling.setAll(1);
      } else {
        t.state = 'off';
        t.view.root.setEnabled(false);
      }
    }
    onBanner(`HOLO RANGE — WAVE ${n} (${cfg.count} TARGETS)`, '#22d3ee', 2.6);
  }

  function startFalling(t) {
    t.state = 'falling';
    t.stateT = 0;
    stats.kills++;
    onTargetDown({ index: t.index, wave, reward: t.reward, x: t.pos.x, y: t.pos.y, z: t.pos.z, kills: stats.kills });
  }

  // Low-level damage; returns { target, killed } or null. Feedback (hitmarker,
  // sparks, cash) is the caller's job via onTargetDown + return value.
  function damageTarget(t, dmg, dirX = 0, dirZ = 0, zone = 'torso') {
    if (!t || (t.state !== 'active' && t.state !== 'spawning')) return null;
    const mult = HOLO_HIT_MULT[zone] ?? 1;
    const dealt = Math.max(1, Math.round(dmg * mult));
    t.hp -= dealt;
    t.flash = zone === 'head' ? 1.25 : 1;
    stats.hits++;
    const killed = t.hp <= 0;
    if (killed) startFalling(t);
    return { target: t, killed, zone, dmgDealt: dealt };
  }

  function damageFromSegment(a, b, dmg) {
    if (!enabled) return null;
    let best = null;
    let bestDist = Infinity;
    let bestHit = null;
    for (const t of targets) {
      if (t.state !== 'active' && t.state !== 'spawning') continue;
      const cx = t.pos.x;
      const cy = t.pos.y + 1.15;
      const cz = t.pos.z;
      const dSq = segmentPointDistSq(cx, cy, cz, a, b);
      if (dSq < SEG_HIT_RADIUS * SEG_HIT_RADIUS && dSq < bestDist) {
        bestDist = dSq;
        best = t;
        bestHit = closestPointOnSegment(cx, cy, cz, a, b);
      }
    }
    if (!best) return null;
    const dirX = (b.x - a.x);
    const dirZ = (b.z - a.z);
    const len = Math.hypot(dirX, dirZ) || 1;
    const zone = holoHitZone(best, bestHit?.y ?? best.pos.y + 1.15);
    return damageTarget(best, dmg, dirX / len, dirZ / len, zone);
  }

  function damageMelee(center, range, dmg, dirX = 0, dirZ = 0, canHit = null) {
    if (!enabled) return [];
    const out = [];
    for (const t of targets) {
      if (t.state !== 'active' && t.state !== 'spawning') continue;
      if (Math.hypot(t.pos.x - center.x, t.pos.z - center.z) > range) continue;
      if (canHit && !canHit(t.pos)) continue;
      const res = damageTarget(t, dmg, dirX, dirZ);
      if (res) out.push(res);
    }
    return out;
  }

  function findAimTarget(origin, maxDist) {
    if (!enabled) return null;
    let best = null;
    let bestD = maxDist;
    for (const t of targets) {
      if (t.state !== 'active' && t.state !== 'spawning') continue;
      const d = Math.hypot(t.pos.x - origin.x, t.pos.z - origin.z);
      if (d < bestD) {
        bestD = d;
        best = t;
      }
    }
    if (!best) return null;
    if (!best.posProxy) {
      best.posProxy = { x: 0, y: 0, z: 0, pos: null, isHolo: true, holoRef: null };
    }
    best.posProxy.x = best.pos.x;
    best.posProxy.y = best.pos.y;
    best.posProxy.z = best.pos.z;
    best.posProxy.pos = best.pos;
    best.posProxy.holoRef = best;
    return {
      target: best,
      character: best.posProxy,
      point: new BABYLON.Vector3(best.pos.x, best.pos.y + 1.15, best.pos.z)
    };
  }

  function applyHoloLook(t, time) {
    const m = t.view.bodyMat;
    // Transparency + flicker: layered sines with a seeded dropout.
    const wobble = Math.sin(time * 37 + t.phase) * Math.sin(time * 13.7 + t.phase * 2.3);
    let alpha = 0.55 + wobble * 0.10;
    if (wobble < -0.90) alpha *= 0.35; // signal dropout
    let emis = 0.9 + Math.sin(time * 23 + t.phase) * 0.12;
    // Hit flash: bloom to white, then decay.
    if (t.flash > 0) {
      const f = t.flash;
      m.emissiveColor.set(
        HOLO_TINT[0] * 0.9 + (1 - HOLO_TINT[0] * 0.9) * f,
        HOLO_TINT[1] * 0.9 + (1 - HOLO_TINT[1] * 0.9) * f,
        HOLO_TINT[2] * 0.9 + (1 - HOLO_TINT[2] * 0.9) * f
      );
      alpha = Math.min(0.97, alpha + f * 0.45);
      emis = 0.9 + f * 1.6;
    } else {
      m.emissiveColor.set(HOLO_TINT[0] * emis, HOLO_TINT[1] * emis, HOLO_TINT[2] * emis);
    }
    m.alpha = alpha;
    // Scanline bands scroll down the body column and loop.
    const bands = t.view.bands;
    for (let b = 0; b < bands.length; b++) {
      const y = 0.35 + (((time * 0.9 + t.phase * 0.2 + b * 0.62) % 1.7));
      bands[b].position.y = y;
      bands[b].setEnabled(t.state === 'active' || t.state === 'spawning');
    }
  }

  function update(dt, time, playerPos = null) {
    if (!enabled) return;
    if (wave < 1) {
      spawnWave(startWave);
      return;
    }
    const dtC = Math.max(0, Math.min(dt, 0.1));
    // Emitter pads breathe; beams shimmer.
    padMat.emissiveColor.set(0.1, 0.45 + Math.sin(time * 3.1) * 0.15, 0.6 + Math.sin(time * 3.1) * 0.15);
    beamMat.alpha = 0.08 + Math.sin(time * 9.0) * 0.025 + 0.025;

    for (const t of targets) {
      const v = t.view;
      if (t.flash > 0) t.flash = Math.max(0, t.flash - dtC * 3.5);
      if (t.state === 'off') continue;

      if (t.state === 'spawning') {
        // Materialize: fade + grow out of the pad projector beam.
        t.stateT += dtC;
        const k = Math.min(1, t.stateT / 0.6);
        v.root.scaling.set(1, Math.max(0.05, k), 1);
        v.bodyMat.alpha = 0.55 * k;
        applyHoloLook(t, time);
        v.bodyMat.alpha *= Math.max(0.15, k);
        if (k >= 1) { t.state = 'active'; t.stateT = 0; v.root.scaling.setAll(1); }
        v.root.position.copyFrom(t.pos);
        continue;
      }

      if (t.state === 'active') {
        // Idle strafe drift + facing the range line.
        if (t.strafeAmp > 0) {
          t.pos.x = t.homeX + Math.sin(time * t.strafeSpeed + t.phase) * t.strafeAmp;
        }
        v.root.position.copyFrom(t.pos);
        v.root.rotation.y = Math.PI + Math.sin(time * 0.8 + t.phase) * 0.12;
        const sway = Math.sin(time * 2.2 + t.phase) * 0.08;
        v.armL.rotation.x = sway;
        v.armR.rotation.x = -sway;
        v.legL.rotation.x = sway * 0.5;
        v.legR.rotation.x = -sway * 0.5;
        applyHoloLook(t, time);
        continue;
      }

      if (t.state === 'falling') {
        // Ragdoll-lite tip-over: pivot back with a soft bounce, limbs splay.
        t.stateT += dtC;
        const k = Math.min(1, t.stateT / 0.5);
        const ease = 1 - (1 - k) * (1 - k);
        v.root.rotation.x = -ease * Math.PI / 2;
        v.armL.rotation.z = ease * 1.1;
        v.armR.rotation.z = -ease * 1.1;
        v.root.position.copyFrom(t.pos);
        v.root.position.y = t.pos.y + Math.sin(k * Math.PI) * 0.18;
        applyHoloLook(t, time);
        if (k >= 1) { t.state = 'dissolving'; t.stateT = 0; }
        continue;
      }

      if (t.state === 'dissolving') {
        // Dissolve: flicker out while rising + shrinking into the projector.
        t.stateT += dtC;
        const k = Math.min(1, t.stateT / 0.9);
        applyHoloLook(t, time);
        v.bodyMat.alpha *= (1 - k);
        scanMat.alpha = 0.5;
        v.root.position.copyFrom(t.pos);
        v.root.position.y = t.pos.y + k * 1.4;
        const s = Math.max(0.05, 1 - k * 0.7);
        v.root.scaling.set(s, Math.max(0.05, 1 - k), s);
        if (k >= 1) {
          t.state = 'off';
          v.root.setEnabled(false);
          v.root.rotation.x = 0;
          v.root.scaling.setAll(1);
        }
      }
    }

    // Respawn waves: when the whole wave is down, pause, then materialize next.
    if (aliveCount() === 0) {
      if (!announced) {
        announced = true;
        interWaveT = INTER_WAVE_DELAY;
        const bonus = 25 * wave;
        stats.wavesCleared++;
        onWaveClear(wave, bonus);
        onBanner(`WAVE ${wave} CLEARED — BONUS ₡${bonus} — NEXT WAVE INCOMING`, '#4ade80', 2.6);
      } else {
        interWaveT -= dtC;
        if (interWaveT <= 0) {
          announced = false;
          spawnWave(wave + 1);
        }
      }
    }
    void playerPos;
  }

  function setEnabled(v) {
    enabled = !!v;
    for (const t of targets) {
      if (!enabled) t.view.root.setEnabled(false);
      else if (t.state !== 'off') t.view.root.setEnabled(true);
    }
    for (const f of furniture) f.setEnabled(enabled);
  }

  function reset(toWave = 1) {
    announced = false;
    interWaveT = 0;
    spawnWave(Math.max(1, Math.floor(toWave) || 1));
  }

  function getState() {
    return {
      enabled,
      wave,
      alive: aliveCount(),
      kills: stats.kills,
      hits: stats.hits,
      wavesCleared: stats.wavesCleared,
      anchor: { ...anchor },
      targets: targets.map((t) => ({
        index: t.index, state: t.state, hp: Math.max(0, Math.round(t.hp)),
        maxHp: t.maxHp, x: +t.pos.x.toFixed(2), y: +t.pos.y.toFixed(2), z: +t.pos.z.toFixed(2)
      }))
    };
  }

  // Boot the first wave immediately so telemetry/tests see live targets.
  spawnWave(startWave);

  return {
    targets,
    slots,
    anchor: { ...anchor },
    update,
    damageTarget,
    damageFromSegment,
    damageMelee,
    findAimTarget,
    setEnabled,
    reset,
    getState,
    waveConfig
  };
}
