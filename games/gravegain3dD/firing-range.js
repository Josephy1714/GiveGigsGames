// GraveGain3dD: Firing Ranges + Hologram-People test targets
// Builds one range per gun shop: booths, lanes, backstop, distance markers,
// animated hologram humans with head/torso/limb hit zones + scoring API.
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import { GUN_SHOPS } from './gunshop.js';

const RANGE_BEHIND_SHOP = 22;

export const RANGE_ZONE_MULT = { head: 3, torso: 2, arm: 1, leg: 1 };

export const FIRING_RANGES = GUN_SHOPS.map((s) => {
  const rot = s.rotY || 0;
  const sin = Math.sin(rot);
  const cos = Math.cos(rot);
  return {
    id: 'fr-' + s.id,
    name: s.name + ' RANGE',
    shopId: s.id,
    x: s.x - sin * RANGE_BEHIND_SHOP,
    z: s.z - cos * RANGE_BEHIND_SHOP,
    rotY: rot,
  };
});

export function findNearestFiringRange(px, pz, radius = 18) {
  let best = null;
  let bestD = radius;
  for (const r of FIRING_RANGES) {
    const d = Math.hypot(r.x - px, r.z - pz);
    if (d < bestD) { bestD = d; best = r; }
  }
  return best ? { range: best, dist: bestD } : null;
}

function mkMat(scene, name, diff, emis, alpha = 1) {
  const m = new BABYLON.StandardMaterial(name, scene);
  m.diffuseColor = new BABYLON.Color3(...diff);
  m.emissiveColor = new BABYLON.Color3(...emis);
  m.specularColor = new BABYLON.Color3(0.3, 0.35, 0.4);
  if (alpha < 1) m.alpha = alpha;
  m.disableLighting = true;
  m.backFaceCulling = false;
  return m;
}

function buildHologramPerson(scene, suffix) {
  const holoMat = mkMat(scene, 'fr-holo-' + suffix, [0.2, 0.9, 1.0], [0.25, 0.9, 1.0], 0.55);
  const ringMat = mkMat(scene, 'fr-ring-' + suffix, [0.3, 1.0, 0.9], [0.3, 1.0, 0.9]);
  const hitMat = mkMat(scene, 'fr-hit-' + suffix, [1.0, 0.95, 0.8], [1.0, 0.9, 0.6], 0.85);
  const root = new BABYLON.TransformNode('holo-target-' + suffix, scene);
  const parts = [];
  const add = (mat, x, y, z, w, h, d, zone) => {
    const mesh = BABYLON.MeshBuilder.CreateBox('holo-part', { size: 1 }, scene);
    mesh.material = mat;
    mesh.position.set(x, y, z);
    mesh.scaling.set(w, h, d);
    mesh.isPickable = false;
    mesh.parent = root;
    mesh.metadata = { zone };
    parts.push(mesh);
    return mesh;
  };
  add(holoMat, 0, 1.68, 0, 0.34, 0.34, 0.34, 'head');
  add(holoMat, 0, 1.18, 0, 0.56, 0.62, 0.32, 'torso');
  add(holoMat, -0.38, 1.18, 0, 0.17, 0.58, 0.18, 'arm');
  add(holoMat, 0.38, 1.18, 0, 0.17, 0.58, 0.18, 'arm');
  add(holoMat, -0.15, 0.45, 0, 0.2, 0.8, 0.22, 'leg');
  add(holoMat, 0.15, 0.45, 0, 0.2, 0.8, 0.22, 'leg');
  const ring = BABYLON.MeshBuilder.CreateTorus('holo-ring', { diameter: 1.3, thickness: 0.09, tessellation: 20 }, scene);
  ring.material = ringMat;
  ring.position.set(0, 0.08, 0);
  ring.rotation.x = Math.PI / 2;
  ring.isPickable = false;
  ring.parent = root;
  const scan = BABYLON.MeshBuilder.CreatePlane('holo-scan', { width: 1.1, height: 0.1 }, scene);
  scan.material = hitMat;
  scan.position.set(0, 1.1, 0.2);
  scan.isPickable = false;
  scan.parent = root;
  return { root, parts, ring, scan, holoMat, ringMat, hitMat };
}

function classifyZone(worldY, groundY = 0) {
  const y = worldY - groundY;
  if (y > 1.55) return 'head';
  if (y > 0.95) return 'torso';
  if (y < 0.55) return 'leg';
  return 'arm';
}

export function buildFiringRanges(scene, city) {
  const floor = mkMat(scene, 'fr-floor', [0.12, 0.14, 0.18], [0.02, 0.03, 0.05], 1);
  const booth = mkMat(scene, 'fr-booth', [0.18, 0.2, 0.26], [0.03, 0.04, 0.06], 1);
  const backstop = mkMat(scene, 'fr-back', [0.22, 0.16, 0.12], [0.04, 0.02, 0.01], 1);
  const laneCyan = mkMat(scene, 'fr-lane-c', [0.1, 0.85, 1.0], [0.12, 0.8, 1.0], 1);
  const laneGold = mkMat(scene, 'fr-lane-g', [1.0, 0.78, 0.22], [0.8, 0.55, 0.1], 1);
  const markerWhite = mkMat(scene, 'fr-marker', [0.8, 0.85, 0.9], [0.2, 0.25, 0.3], 1);

  const ranges = [];
  const allTargets = [];

  FIRING_RANGES.forEach((range, ri) => {
    const root = new BABYLON.TransformNode('range-' + range.id, scene);
    const cos = Math.cos(range.rotY || 0);
    const sin = Math.sin(range.rotY || 0);
    const place = (lx, y, lz) => new BABYLON.Vector3(
      range.x + lx * cos + lz * sin, y, range.z - lx * sin + lz * cos);

    const box = (m, lx, y, lz, w, h, d, collide = false) => {
      const mesh = BABYLON.MeshBuilder.CreateBox('fr-' + range.id, { size: 1 }, scene);
      mesh.material = m;
      mesh.position.copyFrom(place(lx, y, lz));
      mesh.scaling.set(w, h, d);
      mesh.rotation.y = range.rotY || 0;
      mesh.isPickable = false;
      mesh.freezeWorldMatrix();
      mesh.parent = root;
      if (collide && city?.addOBB) {
        city.addOBB(mesh.position.x, mesh.position.z, w * 0.5, d * 0.5,
          range.rotY || 0, y - h * 0.5, y + h * 0.5, { kind: 'range' });
      }
      return mesh;
    };

    box(floor, 0, 0.05, 0, 20, 0.15, 34);
    box(backstop, 0, 3, -15.5, 20, 6, 1.4, true);
    box(laneCyan, 0, 6.3, -15.5, 20.4, 0.35, 1.8);
    for (let lane = -1; lane <= 1; lane++) {
      const lx = lane * 5;
      box(booth, lx, 1.1, 14, 3.6, 2.2, 1.2, true);
      box(booth, lx - 1.7, 1.0, 12, 0.25, 2.0, 4.5, true);
      box(booth, lx + 1.7, 1.0, 12, 0.25, 2.0, 4.5, true);
      box(laneGold, lx, 0.14, 2, 0.28, 0.06, 22);
      for (const [, lz] of [[5, 8], [10, 3], [25, -8]]) {
        box(markerWhite, lx + 1.9, 0.35, lz, 1.3, 0.5, 0.18);
      }
    }
    box(markerWhite, 0, 0.14, 14.8, 18, 0.06, 0.3);

    const targets = [];
    for (let lane = -1; lane <= 1; lane++) {
      const h = buildHologramPerson(scene, `${range.id}-L${lane + 1}`);
      const lz = lane === 0 ? -10 : lane < 0 ? -7 : -12;
      const worldPos = place(lane * 5, 0.1, lz);
      h.root.position.copyFrom(worldPos);
      h.root.rotation.y = range.rotY || 0;
      h.root.parent = root;
      const target = {
        id: `${range.id}-lane${lane + 1}`,
        lane, rangeId: range.id, node: h, parts: h.parts,
        hp: 100, alive: true, respawnT: 0,
        hitFlash: 0, baseY: 0.1,
        homeX: worldPos.x,
        homeZ: worldPos.z,
        strafeAmp: 0.22 + Math.abs(lane) * 0.08,
        strafePhase: ri * 2.1 + lane * 1.7,
        combo: 0,
        pos: worldPos.clone(),
      };
      targets.push(target);
      allTargets.push(target);
    }
    ranges.push({ data: range, root, targets, place });
  });

  let score = 0;
  let shotsFired = 0;
  let shotsHit = 0;
  let streak = 0;

  function nearestTarget(point, maxDist = 2.4) {
    let best = null;
    let bestD = maxDist;
    for (const t of allTargets) {
      if (!t.alive) continue;
      const d = Math.hypot(t.pos.x - point.x, t.pos.z - point.z);
      const dy = Math.abs((point.y ?? 1.2) - (t.pos.y + 1.1));
      if (d < bestD && dy < 1.5) { bestD = d; best = t; }
    }
    return best ? { target: best, dist: bestD } : null;
  }

  function damageTarget(t, zone) {
    const mult = RANGE_ZONE_MULT[zone] ?? 1;
    const pts = 25 * mult;
    score += pts;
    shotsHit += 1;
    streak += 1;
    if (streak >= 3) score += 5 * (streak - 2);
    t.hp -= zone === 'head' ? 100 : zone === 'torso' ? 50 : 25;
    t.hitFlash = 0.35;
    if (t.hp <= 0 && t.alive) {
      t.alive = false;
      t.respawnT = 2.2;
      t.combo = 0;
      t.node.root.setEnabled(false);
      score += 50 + streak * 5;
      streak = 0;
    }
    return pts;
  }

  function update(t, dt) {
    for (const tg of allTargets) {
      if (!tg.alive) {
        tg.respawnT -= dt;
        if (tg.respawnT <= 0) {
          tg.alive = true;
          tg.hp = 100;
          tg.node.root.setEnabled(true);
          tg.hitFlash = 0.2;
        }
        continue;
      }
      const holo = tg.node.holoMat;
      const flick = 0.48 + Math.sin(t * 21 + tg.strafePhase) * 0.07 + Math.sin(t * 47 + tg.lane) * 0.04;
      holo.alpha = Math.max(0.32, flick);
      const sway = Math.sin(t * 1.4 + tg.strafePhase) * tg.strafeAmp;
      const bob = Math.sin(t * 2.2 + tg.homeZ) * 0.06;
      tg.node.root.position.x = tg.homeX + sway;
      tg.node.root.position.y = tg.baseY + bob;
      tg.node.root.position.z = tg.homeZ;
      tg.pos.x = tg.node.root.position.x;
      tg.pos.y = tg.node.root.position.y;
      tg.pos.z = tg.node.root.position.z;
      tg.node.ring.rotation.z = t * 2.0;
      tg.node.scan.position.y = 0.4 + ((t * 0.9 + tg.lane) % 1.6);
      tg.node.hitMat.alpha = 0.55 + Math.sin(t * 28 + tg.lane) * 0.25;
      if (tg.hitFlash > 0) {
        tg.hitFlash -= dt;
        const s = tg.hitFlash > 0 ? 1.22 : 1.0;
        tg.node.root.scaling.set(s, s, s);
        if (tg.hitFlash > 0) holo.emissiveColor.set(1, 1, 1);
        else holo.emissiveColor.set(0.25, 0.9, 1);
      } else {
        tg.node.root.scaling.setAll(1.0);
        holo.emissiveColor.set(0.25, 0.9, 1);
      }
    }
  }

  return {
    ranges, targets: allTargets,
    getStats: () => ({
      score, shotsFired, shotsHit,
      accuracy: shotsFired ? shotsHit / shotsFired : 0,
      streak,
    }),
    addShotsFired: (n = 1) => {
      shotsFired += n;
      if (n > 0) streak = 0;
    },
    tryHit: (point) => {
      const hit = nearestTarget(point);
      if (!hit) return null;
      const zone = classifyZone(point.y ?? 1.2, hit.target.pos.y);
      const pts = damageTarget(hit.target, zone);
      return { targetId: hit.target.id, zone, pts, score, mult: RANGE_ZONE_MULT[zone] ?? 1 };
    },
    resetScore: () => {
      score = 0; shotsFired = 0; shotsHit = 0; streak = 0;
    },
    update,
  };
}