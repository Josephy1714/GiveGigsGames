// GraveGain3dD: Firing Ranges + Hologram-People test targets
// Builds one range per gun shop: booths, lanes, backstop, distance markers,
// animated hologram humans with head/torso/limb hit zones + scoring API.
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import { GUN_SHOPS } from './gunshop.js';

export const FIRING_RANGES = GUN_SHOPS.map((s) => ({
  id: 'fr-' + s.id,
  name: s.name + ' RANGE',
  shopId: s.id,
  // Range sits behind the shop (local -z), 3 lanes wide
  x: s.x + (s.rotY ? 0 : 0),
  z: s.z - 22,
  rotY: s.rotY || 0,
}));

function mkMat(scene, name, diff, emis, alpha = 1) {
  const m = new BABYLON.StandardMaterial(name, scene);
  m.diffuseColor = new BABYLON.Color3(...diff);
  m.emissiveColor = new BABYLON.Color3(...emis);
  m.specularColor = new BABYLON.Color3(0.3, 0.35, 0.4);
  if (alpha < 1) m.alpha = alpha;
  return m;
}

function buildHologramPerson(scene, holoMat, ringMat, hitMat) {
  const root = new BABYLON.TransformNode('holo-target', scene);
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
  // Humanoid hologram ~1.8m: head / torso / arms / legs
  add(holoMat, 0, 1.68, 0, 0.34, 0.34, 0.34, 'head');
  add(holoMat, 0, 1.18, 0, 0.56, 0.62, 0.32, 'torso');
  add(holoMat, -0.38, 1.18, 0, 0.17, 0.58, 0.18, 'arm');
  add(holoMat, 0.38, 1.18, 0, 0.17, 0.58, 0.18, 'arm');
  add(holoMat, -0.15, 0.45, 0, 0.2, 0.8, 0.22, 'leg');
  add(holoMat, 0.15, 0.45, 0, 0.2, 0.8, 0.22, 'leg');
  // Base ring + scanline bar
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
  return { root, parts, ring, scan };
}

export function buildFiringRanges(scene, city) {
  const floor = mkMat(scene, 'fr-floor', [0.12, 0.14, 0.18], [0.02, 0.03, 0.05]);
  const booth = mkMat(scene, 'fr-booth', [0.18, 0.2, 0.26], [0.03, 0.04, 0.06]);
  const backstop = mkMat(scene, 'fr-back', [0.22, 0.16, 0.12], [0.04, 0.02, 0.01]);
  const laneCyan = mkMat(scene, 'fr-lane-c', [0.1, 0.85, 1.0], [0.12, 0.8, 1.0]);
  const laneGold = mkMat(scene, 'fr-lane-g', [1.0, 0.78, 0.22], [0.8, 0.55, 0.1]);
  const markerWhite = mkMat(scene, 'fr-marker', [0.8, 0.85, 0.9], [0.2, 0.25, 0.3]);
  const holoMat = mkMat(scene, 'fr-holo', [0.2, 0.9, 1.0], [0.25, 0.9, 1.0], 0.55);
  holoMat.backFaceCulling = false;
  holoMat.disableLighting = true;
  const ringMat = mkMat(scene, 'fr-ring', [0.3, 1.0, 0.9], [0.3, 1.0, 0.9]);
  ringMat.disableLighting = true;
  const hitMat = mkMat(scene, 'fr-hit', [1.0, 0.95, 0.8], [1.0, 0.9, 0.6]);
  hitMat.disableLighting = true;
  hitMat.backFaceCulling = false;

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

    // Floor pad 20 x 30, backstop wall, 3 booths, lane dividers
    box(floor, 0, 0.05, 0, 20, 0.15, 34);
    box(backstop, 0, 3, -15.5, 20, 6, 1.4, true);
    box(laneCyan, 0, 6.3, -15.5, 20.4, 0.35, 1.8);
    for (let lane = -1; lane <= 1; lane++) {
      const lx = lane * 5;
      box(booth, lx, 1.1, 14, 3.6, 2.2, 1.2, true);
      box(booth, lx - 1.7, 1.0, 12, 0.25, 2.0, 4.5, true);
      box(booth, lx + 1.7, 1.0, 12, 0.25, 2.0, 4.5, true);
      box(laneGold, lx, 0.14, 2, 0.28, 0.06, 22);
      for (const [dist, lz] of [[5, 8], [10, 3], [25, -8]]) {
        box(markerWhite, lx + 1.9, 0.35, lz, 1.3, 0.5, 0.18);
      }
    }
    box(markerWhite, 0, 0.14, 14.8, 18, 0.06, 0.3);

    // 3 hologram people, one per lane, staggered depth
    const targets = [];
    for (let lane = -1; lane <= 1; lane++) {
      const h = buildHologramPerson(scene, holoMat, ringMat, hitMat);
      const lz = lane === 0 ? -10 : lane < 0 ? -7 : -12;
      h.root.position.copyFrom(place(lane * 5, 0.1, lz));
      h.root.rotation.y = range.rotY || 0;
      h.root.parent = root;
      const target = {
        id: `${range.id}-lane${lane + 1}`,
        lane, rangeId: range.id, node: h, parts: h.parts,
        hp: 100, alive: true, respawnT: 0,
        hitFlash: 0, baseY: 0.1,
        pos: h.root.position.clone(),
      };
      targets.push(target);
      allTargets.push(target);
    }
    ranges.push({ data: range, root, targets, place });
  });

  let score = 0;
  let shotsFired = 0;
  let shotsHit = 0;

  function nearestTarget(point, maxDist = 2.2) {
    let best = null;
    let bestD = maxDist;
    for (const t of allTargets) {
      if (!t.alive) continue;
      const d = Math.hypot(t.pos.x - point.x, t.pos.z - point.z);
      const dy = Math.abs((point.y ?? 1.2) - 1.1);
      if (d < bestD && dy < 1.4) { bestD = d; best = t; }
    }
    return best ? { target: best, dist: bestD } : null;
  }

  function damageTarget(t, zone) {
    const mult = zone === 'head' ? 3 : zone === 'torso' ? 2 : 1;
    const pts = 25 * mult;
    score += pts;
    shotsHit += 1;
    t.hp -= zone === 'head' ? 100 : zone === 'torso' ? 50 : 25;
    t.hitFlash = 0.35;
    if (t.hp <= 0 && t.alive) {
      t.alive = false;
      t.respawnT = 2.5;
      t.node.root.setEnabled(false);
      score += 50;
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
        }
        continue;
      }
      // Hologram flicker + float + scanline sweep
      const flick = 0.45 + Math.sin(t * 21 + tg.pos.x) * 0.08 + Math.sin(t * 47) * 0.04;
      holoMat.alpha = Math.max(0.3, flick);
      tg.node.root.position.y = tg.baseY + Math.sin(t * 2.2 + tg.pos.z) * 0.06;
      tg.node.ring.rotation.z = t * 2.0;
      tg.node.scan.position.y = 0.4 + ((t * 0.9 + tg.lane) % 1.6);
      if (tg.hitFlash > 0) {
        tg.hitFlash -= dt;
        const s = tg.hitFlash > 0 ? 1.25 : 1.0;
        tg.node.root.scaling.set(s, s, s);
      } else {
        tg.node.root.scaling.setAll(1.0);
      }
    }
  }

  return {
    ranges, targets: allTargets,
    getStats: () => ({ score, shotsFired, shotsHit, accuracy: shotsFired ? shotsHit / shotsFired : 0 }),
    addShotsFired: (n = 1) => { shotsFired += n; },
    tryHit: (point) => {
      const hit = nearestTarget(point);
      if (!hit) return null;
      const zone = Math.abs((point.y ?? 1.2) - 1.68) < 0.3 ? 'head'
        : Math.abs((point.y ?? 1.1) - 1.18) < 0.45 ? 'torso'
        : (point.y ?? 1.0) < 0.9 ? 'leg' : 'arm';
      const pts = damageTarget(hit.target, zone);
      return { targetId: hit.target.id, zone, pts, score };
    },
    resetScore: () => { score = 0; shotsFired = 0; shotsHit = 0; },
    update,
  };
}
