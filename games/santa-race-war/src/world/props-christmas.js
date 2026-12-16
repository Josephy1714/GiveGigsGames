import {
  MeshBuilder,
  TransformNode,
  Vector3,
} from '../../vendor/babylon.js';
import { WORLD_CONNECTOR_ROADS } from '../data/tracks.js';
import { EXPLORE_RING_SPOTS } from '../modes/explore-world.js';
import { getWorldMaterials } from './textures.js';

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Pack a column-major 4x4 TRS matrix (Y-axis rotation) directly into a Float32Array.
 * No Babylon Matrix class required.
 */
function writeMatrix(buf, index, tx, ty, tz, yaw = 0, sx = 1, sy = 1, sz = sx) {
  const o = index * 16;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  buf[o + 0] = c * sx;
  buf[o + 1] = 0;
  buf[o + 2] = -s * sx;
  buf[o + 3] = 0;
  buf[o + 4] = 0;
  buf[o + 5] = sy;
  buf[o + 6] = 0;
  buf[o + 7] = 0;
  buf[o + 8] = s * sz;
  buf[o + 9] = 0;
  buf[o + 10] = c * sz;
  buf[o + 11] = 0;
  buf[o + 12] = tx;
  buf[o + 13] = ty;
  buf[o + 14] = tz;
  buf[o + 15] = 1;
}

function applyThinInstances(mesh, placements) {
  if (!placements.length) {
    mesh.isVisible = false;
    return;
  }
  const buf = new Float32Array(placements.length * 16);
  let hasColors = false;
  for (let i = 0; i < placements.length; i++) {
    const p = placements[i];
    if (p.color) hasColors = true;
    writeMatrix(buf, i, p.x, p.y, p.z, p.yaw ?? 0, p.sx ?? 1, p.sy ?? 1, p.sz ?? (p.sx ?? 1));
  }
  mesh.thinInstanceSetBuffer('matrix', buf, 16, true);
  if (hasColors) {
    const colorBuf = new Float32Array(placements.length * 4);
    for (let i = 0; i < placements.length; i++) {
      const c = placements[i].color || [1, 1, 1, 1];
      colorBuf[i * 4 + 0] = c[0];
      colorBuf[i * 4 + 1] = c[1];
      colorBuf[i * 4 + 2] = c[2];
      colorBuf[i * 4 + 3] = c[3] ?? 1;
    }
    mesh.thinInstanceSetBuffer('color', colorBuf, 4, true);
  }
  mesh.alwaysSelectAsActiveMesh = true;
  mesh.isPickable = false;
}

function localOffsetToWorld(p, lx, ly, lz) {
  const c = Math.cos(p.yaw ?? 0);
  const s = Math.sin(p.yaw ?? 0);
  const sx = p.sx ?? 1;
  const sy = p.sy ?? 1;
  const sz = p.sz ?? sx;
  return {
    x: p.x + lx * c * sx + lz * s * sz,
    y: p.y + ly * sy,
    z: p.z - lx * s * sx + lz * c * sz,
  };
}

function isInsideGatewayOrRingCorridor(x, z) {
  // Keep all 4 cardinal Snowglobe Colosseum entrance/exit corridors completely clear (+-16m wide)
  if ((Math.abs(x) < 16 && Math.abs(z) >= 44 && Math.abs(z) <= 118) ||
      (Math.abs(z) < 16 && Math.abs(x) >= 44 && Math.abs(x) <= 118)) {
    return true;
  }
  // Keep all 8 Aurora Stunt & Speed Ring approach/exit corridors unobstructed (+-13m lateral, +-26m long)
  for (let i = 0; i < EXPLORE_RING_SPOTS.length; i++) {
    const rg = EXPLORE_RING_SPOTS[i];
    const sy = Math.sin(rg.yaw || 0);
    const cy = Math.cos(rg.yaw || 0);
    const dx = x - rg.x;
    const dz = z - rg.z;
    const along = Math.abs(dx * sy + dz * cy);
    const across = Math.abs(dx * cy - dz * sy);
    if (along <= 26 && across <= 13) return true;
  }
  // Keep all Open World connector road surfaces & shoulders clear
  for (let r = 0; r < WORLD_CONNECTOR_ROADS.length; r++) {
    const nodes = WORLD_CONNECTOR_ROADS[r].nodes;
    const hw = (WORLD_CONNECTOR_ROADS[r].width ?? 16) * 0.5;
    for (let n = 0; n < nodes.length - 1; n++) {
      const a = nodes[n], b = nodes[n + 1];
      const dx = b.x - a.x, dz = b.z - a.z;
      const lenSq = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / lenSq));
      if (Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t)) < hw + 6.5) return true;
    }
  }
  return false;
}

function isClearOfTrackAndArena(x, z, trackSpline, minClearance = 19) {
  if (isInsideGatewayOrRingCorridor(x, z)) return false;
  // Keep out of Snowglobe Colosseum (r <= 90m)
  if (x * x + z * z < 92 * 92) return false;
  // Keep out of Frozen Lake basin
  if (x > -400 && x < 140 && z > 105 && z < 340) return false;

  const proj = trackSpline.projectPoint({ x, y: 0, z });
  const horizDist = Math.hypot(x - proj.pos.x, z - proj.pos.z);
  if (horizDist < proj.halfWidth + minClearance) return false;

  for (const branch of trackSpline.getAllBranches()) {
    const bProj = trackSpline.projectToBranch(branch.id, { x, y: 0, z });
    if (bProj && Math.hypot(x - bProj.pos.x, z - bProj.pos.z) < bProj.halfWidth + minClearance * 0.8) {
      return false;
    }
  }
  for (let r = 0; r < WORLD_CONNECTOR_ROADS.length; r++) {
    const nodes = WORLD_CONNECTOR_ROADS[r].nodes;
    const hw = (WORLD_CONNECTOR_ROADS[r].width ?? 16) * 0.5;
    for (let n = 0; n < nodes.length - 1; n++) {
      const a = nodes[n];
      const b = nodes[n + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const lenSq = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / lenSq));
      const d = Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t));
      if (d < hw + 11) return false;
    }
  }
  return true;
}

function createAuroraRibbonMesh(name, scene, radius, baseY, arcStart, arcEnd, height, segments = 32) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  const smoothstep01 = (e0, e1, t) => {
    const k = Math.max(0, Math.min(1, (t - e0) / (e1 - e0)));
    return k * k * (3 - 2 * k);
  };

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const angle = arcStart + (arcEnd - arcStart) * u;
    const wave = Math.sin(u * Math.PI * 3.0) * 32;
    const r = radius + wave;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    const y0 = baseY + Math.sin(u * Math.PI * 2.0) * 14;
    const y1 = y0 + height;

    const nx = -Math.cos(angle);
    const nz = -Math.sin(angle);
    // Feather both horizontal arc endpoints so scrolling UVs never create a sharp vertical seam (BUG-15)
    const edgeAlpha = smoothstep01(0.0, 0.22, u) * (1.0 - smoothstep01(0.78, 1.0, u));

    positions.push(x, y0, z, x, y1, z);
    normals.push(nx, 0, nz, nx, 0, nz);
    uvs.push(u * 2, 0, u * 2, 1);
    colors.push(1, 1, 1, edgeAlpha, 1, 1, 1, edgeAlpha);
  }

  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    const b = (i + 1) * 2;
    const c = b + 1;
    const d = a + 1;
    indices.push(a, b, c, a, c, d);
  }

  const mesh = MeshBuilder.CreatePlane(name, { size: 1 }, scene);
  mesh.setVerticesData('position', positions, false);
  mesh.setVerticesData('normal', normals, false);
  mesh.setVerticesData('uv', uvs, false);
  mesh.setVerticesData('color', colors, false);
  mesh.hasVertexAlpha = true;
  mesh.setIndices(indices);
  mesh.refreshBoundingInfo();
  mesh.isPickable = false;
  mesh.alwaysSelectAsActiveMesh = true;
  return mesh;
}

/**
 * Populate festive ThinInstance props, twilight starfield sky dome, and animated aurora ribbons.
 */
export function buildChristmasProps(scene, trackSpline, heightAt, options = {}) {
  const mats = getWorldMaterials(scene);
  const root = new TransformNode('christmasPropsRoot', scene);
  const rng = makeRng(20261225);
  const densityScale = options.quality === 'low' ? 0.6 : 1.0;

  const s0 = trackSpline.sampleAtS(0);
  const garageX = s0.pos.x + s0.binormal.x * 19;
  const garageZ = s0.pos.z + s0.binormal.z * 19;
  const isClearOfGarage = (x, z, pad = 12) => Math.hypot(x - garageX, z - garageZ) > pad;

  // 1. Twilight Sky Dome + Brighter Arctic Full Moon + Twinkling Starfield Cluster
  const skyDome = MeshBuilder.CreateSphere('twilightSkyDome', {
    diameter: 1880,
    segments: 20,
  }, scene);
  skyDome.material = mats.skyDome;
  skyDome.isPickable = false;
  skyDome.infiniteDistance = true;
  skyDome.parent = root;

  const moonMesh = MeshBuilder.CreateSphere('arcticFullMoon', {
    diameter: 76,
    segments: 18,
  }, scene);
  moonMesh.position = new Vector3(310, 395, 560);
  moonMesh.material = mats.moon;
  moonMesh.isPickable = false;
  moonMesh.alwaysSelectAsActiveMesh = true;
  moonMesh.parent = root;

  const moonHalo = MeshBuilder.CreateSphere('arcticMoonHalo', {
    diameter: 118,
    segments: 14,
  }, scene);
  moonHalo.position = new Vector3(310, 395, 560);
  moonHalo.material = mats.moonHalo;
  moonHalo.isPickable = false;
  moonHalo.alwaysSelectAsActiveMesh = true;
  moonHalo.parent = root;

  const starPlacements = [];
  const starCount = options.quality === 'low' ? 75 : 140;
  for (let i = 0; i < starCount; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = 0.14 + rng() * 0.95; // Upper twilight sky dome
    const r = 790 + rng() * 60;
    const sx = Math.cos(theta) * Math.sin(phi) * r;
    const sy = Math.cos(phi) * r + 70;
    const sz = Math.sin(theta) * Math.sin(phi) * r;
    const szScale = 0.7 + rng() * 1.45;
    const tint = rng();
    const col = tint > 0.72
      ? [0.68, 0.9, 1.0, 1.0]
      : (tint < 0.2 ? [1.0, 0.93, 0.65, 1.0] : [1.0, 1.0, 1.0, 1.0]);
    starPlacements.push({ x: sx, y: sy, z: sz, sx: szScale, sy: szScale, sz: szScale, color: col });
  }
  const twinkleStars = MeshBuilder.CreateSphere('propTwinkleStars', { diameter: 2.6, segments: 4 }, scene);
  twinkleStars.material = mats.vertexColorGlow;
  twinkleStars.parent = root;
  applyThinInstances(twinkleStars, starPlacements);

  // 2. Animated Aurora Borealis Ribbons
  const auroraA = createAuroraRibbonMesh('auroraRibbonA', scene, 640, 145, -Math.PI * 0.25, Math.PI * 0.78, 125, 36);
  auroraA.material = mats.aurora;
  auroraA.parent = root;

  const auroraB = createAuroraRibbonMesh('auroraRibbonB', scene, 560, 175, Math.PI * 0.15, Math.PI * 1.15, 110, 32);
  auroraB.material = mats.aurora;
  auroraB.parent = root;

  const auroraMeshes = [auroraA, auroraB];

  // 3. Snow-capped Pine Trees (ThinInstance: trunk + evergreen cone + snow cap cone = 3 draw calls)
  const treeCountTarget = Math.round(240 * densityScale);
  const treePlacements = [];
  let attempts = 0;
  while (treePlacements.length < treeCountTarget && attempts < treeCountTarget * 12) {
    attempts++;
    const x = (rng() * 2 - 1) * 630;
    const z = (rng() * 2 - 1) * 630;
    if (!isClearOfTrackAndArena(x, z, trackSpline, 17)) continue;
    if (!isClearOfGarage(x, z, 11)) continue;
    const y = heightAt(x, z);
    if (y < 0.2 || y > 78) continue;
    const scale = 0.8 + rng() * 1.15;
    treePlacements.push({
      x,
      y: y - 0.3,
      z,
      yaw: rng() * Math.PI * 2,
      sx: scale,
      sy: scale * (0.9 + rng() * 0.35),
    });
  }

  const pineTrunk = MeshBuilder.CreateCylinder('propPineTrunk', { diameterTop: 0.65, diameterBottom: 1.05, height: 3.2, tessellation: 6 }, scene);
  pineTrunk.setPivotPoint(new Vector3(0, -1.6, 0));
  pineTrunk.position.y = 1.6;
  pineTrunk.bakeCurrentTransformIntoVertices?.();
  pineTrunk.material = mats.treeTrunk;
  pineTrunk.parent = root;
  applyThinInstances(pineTrunk, treePlacements);

  const pineFoliage = MeshBuilder.CreateCylinder('propPineFoliage', { diameterTop: 0.4, diameterBottom: 5.4, height: 10.5, tessellation: 7 }, scene);
  pineFoliage.material = mats.treeFoliage;
  pineFoliage.parent = root;
  applyThinInstances(pineFoliage, treePlacements.map((p) => ({ ...p, y: p.y + 7.2 * p.sy })));

  const pineSnowCap = MeshBuilder.CreateCylinder('propPineSnowCap', { diameterTop: 0.25, diameterBottom: 3.6, height: 5.5, tessellation: 7 }, scene);
  pineSnowCap.material = mats.treeSnowCap;
  pineSnowCap.parent = root;
  applyThinInstances(pineSnowCap, treePlacements.map((p) => ({ ...p, y: p.y + 10.2 * p.sy })));

  // 4. Alpine Cottages + Warm Glowing Windows + Chimneys & Smoke (ThinInstance batched)
  const cottagePlacements = [];
  const cottageZones = [
    { tStart: 0.01, tEnd: 0.14, count: Math.round(14 * densityScale) },
    { tStart: 0.72, tEnd: 0.84, count: Math.round(10 * densityScale) },
  ];
  for (const cz of cottageZones) {
    for (let i = 0; i < cz.count; i++) {
      const t = cz.tStart + ((i + 0.3 + rng() * 0.4) / cz.count) * (cz.tEnd - cz.tStart);
      const sp = trackSpline.sampleAtT(t);
      const side = i % 2 === 0 ? 1 : -1;
      const dist = sp.halfWidth + 14 + rng() * 14;
      const cx = sp.pos.x + sp.binormal.x * side * dist;
      const czPos = sp.pos.z + sp.binormal.z * side * dist;
      if (!isClearOfTrackAndArena(cx, czPos, trackSpline, 11)) continue;
      if (!isClearOfGarage(cx, czPos, 13)) continue;
      const cy = heightAt(cx, czPos);
      const sc = 0.85 + rng() * 0.4;
      cottagePlacements.push({
        x: cx,
        y: cy,
        z: czPos,
        yaw: sp.yaw + (side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5),
        sx: sc,
        sy: sc,
      });
    }
  }

  const cottageWall = MeshBuilder.CreateBox('propCottageWall', { width: 8.5, height: 5.2, depth: 7.0 }, scene);
  cottageWall.material = mats.cottageWall;
  cottageWall.parent = root;
  applyThinInstances(cottageWall, cottagePlacements.map((p) => ({ ...p, y: p.y + 2.4 * p.sy })));

  const cottageRoof = MeshBuilder.CreateCylinder('propCottageRoof', { diameterTop: 0.4, diameterBottom: 11.4, height: 4.4, tessellation: 4 }, scene);
  cottageRoof.material = mats.cottageRoof;
  cottageRoof.parent = root;
  applyThinInstances(cottageRoof, cottagePlacements.map((p) => ({ ...p, y: p.y + 7.1 * p.sy, yaw: p.yaw + Math.PI * 0.25 })));

  // Warm glowing windows + chimney stacks + rising smoke puffs (1 draw call each!)
  const windowPlacements = [];
  const chimneyPlacements = [];
  const smokePlacements = [];
  for (const p of cottagePlacements) {
    const winOffsets = [
      { lx: -2.1, ly: 2.7, lz: 3.55, sx: 1.35, sy: 1.35, sz: 0.16 },
      { lx: 2.1, ly: 2.7, lz: 3.55, sx: 1.35, sy: 1.35, sz: 0.16 },
      { lx: -2.1, ly: 2.7, lz: -3.55, sx: 1.35, sy: 1.35, sz: 0.16 },
      { lx: 2.1, ly: 2.7, lz: -3.55, sx: 1.35, sy: 1.35, sz: 0.16 },
      { lx: 4.3, ly: 2.7, lz: 0, sx: 0.16, sy: 1.35, sz: 1.4 },
      { lx: -4.3, ly: 2.7, lz: 0, sx: 0.16, sy: 1.35, sz: 1.4 },
    ];
    for (const w of winOffsets) {
      const wp = localOffsetToWorld(p, w.lx, w.ly, w.lz);
      windowPlacements.push({
        x: wp.x,
        y: wp.y,
        z: wp.z,
        yaw: p.yaw,
        sx: w.sx * p.sx,
        sy: w.sy * p.sy,
        sz: w.sz * p.sx,
      });
    }
    const ch = localOffsetToWorld(p, 2.2, 8.1, 1.5);
    chimneyPlacements.push({ x: ch.x, y: ch.y, z: ch.z, yaw: p.yaw, sx: 1.15 * p.sx, sy: 2.5 * p.sy, sz: 1.15 * p.sx });
    const sm1 = localOffsetToWorld(p, 2.2, 10.3, 1.5);
    const sm2 = localOffsetToWorld(p, 2.6, 11.9, 1.8);
    smokePlacements.push({ x: sm1.x, y: sm1.y, z: sm1.z, sx: 1.2 * p.sx, sy: 1.0 * p.sy, sz: 1.2 * p.sx });
    smokePlacements.push({ x: sm2.x, y: sm2.y, z: sm2.z, sx: 1.8 * p.sx, sy: 1.4 * p.sy, sz: 1.8 * p.sx });
  }

  const cottageWindows = MeshBuilder.CreateBox('propCottageWindows', { size: 1 }, scene);
  cottageWindows.material = mats.lampGlow;
  cottageWindows.parent = root;
  applyThinInstances(cottageWindows, windowPlacements);

  const cottageChimneys = MeshBuilder.CreateBox('propCottageChimneys', { size: 1 }, scene);
  cottageChimneys.material = mats.lampPost;
  cottageChimneys.parent = root;
  applyThinInstances(cottageChimneys, chimneyPlacements);

  const chimneySmoke = MeshBuilder.CreateSphere('propChimneySmoke', { diameter: 1.1, segments: 6 }, scene);
  chimneySmoke.material = mats.smokePuff;
  chimneySmoke.parent = root;
  applyThinInstances(chimneySmoke, smokePlacements);

  // 5. Glowing Street Lamps along GP circuit & flanking Snowglobe Colosseum gateways (BUG-02)
  const isNearConnectorOrBranch = (px, pz, sample, includeConnectors = true) => {
    for (const branch of trackSpline.getAllBranches()) {
      const dEntry = Math.abs(sample.t - branch.entryT);
      const dExit = Math.abs(sample.t - branch.exitT);
      if (Math.min(dEntry, 1 - dEntry) < 0.026 || Math.min(dExit, 1 - dExit) < 0.026) {
        return true;
      }
      const bp = trackSpline.projectToBranch(branch.id, { x: px, y: sample.pos.y, z: pz });
      if (bp && bp.distanceToCenterline < bp.halfWidth + 3.0) {
        return true;
      }
    }
    if (includeConnectors && !isClearOfTrackAndArena(px, pz, trackSpline, -2)) {
      // Only skip if near connector causeways
      for (let r = 0; r < WORLD_CONNECTOR_ROADS.length; r++) {
        const nodes = WORLD_CONNECTOR_ROADS[r].nodes;
        const hw = (WORLD_CONNECTOR_ROADS[r].width ?? 16) * 0.5;
        for (let n = 0; n < nodes.length - 1; n++) {
          const a = nodes[n], b = nodes[n + 1];
          const dx = b.x - a.x, dz = b.z - a.z;
          const lenSq = dx * dx + dz * dz || 1;
          const u = Math.max(0, Math.min(1, ((px - a.x) * dx + (pz - a.z) * dz) / lenSq));
          if (Math.hypot(px - (a.x + dx * u), pz - (a.z + dz * u)) < hw + 5) return true;
        }
      }
    }
    return false;
  };

  const lampPlacements = [];
  const lampStep = options.quality === 'low' ? 18 : 13;
  for (let i = 0; i < trackSpline.samples.length; i += lampStep) {
    const s = trackSpline.samples[i];
    if (s.zone === 'aurora-cavern' || s.zone === 'frozen-lake') continue;
    const side = (i / lampStep) % 2 === 0 ? 1 : -1;
    const offset = s.halfWidth + 2.6;
    const lx = s.pos.x + s.binormal.x * side * offset;
    const lz = s.pos.z + s.binormal.z * side * offset;
    if (isInsideGatewayOrRingCorridor(lx, lz)) continue;
    if (side < 0 && isNearConnectorOrBranch(lx, lz, s, options.openWorld)) continue;
    lampPlacements.push({
      x: lx,
      y: s.pos.y,
      z: lz,
      yaw: s.yaw,
      sx: 1,
      sy: 1,
    });
  }
  // 8 lamps on Colosseum perimeter rim flanking the 4 cardinal gateways well outside +-16m corridors (BUG-02/19)
  for (let g = 0; g < 4; g++) {
    const baseA = g * (Math.PI / 2);
    for (const dA of [-0.36, 0.36]) {
      const a = baseA + dA;
      const lx = Math.cos(a) * 72;
      const lz = Math.sin(a) * 72;
      if (isInsideGatewayOrRingCorridor(lx, lz)) continue;
      lampPlacements.push({
        x: lx,
        y: 1.2,
        z: lz,
        yaw: a,
        sx: 1.1,
        sy: 1.1,
      });
    }
  }

  const lampPost = MeshBuilder.CreateCylinder('propLampPost', { diameterTop: 0.25, diameterBottom: 0.4, height: 6.2, tessellation: 6 }, scene);
  lampPost.material = mats.lampPost;
  lampPost.parent = root;
  applyThinInstances(lampPost, lampPlacements.map((p) => ({ ...p, y: p.y + 3.1 * p.sy })));

  const lampGlobe = MeshBuilder.CreateSphere('propLampGlobe', { diameter: 1.15, segments: 6 }, scene);
  lampGlobe.material = mats.lampGlow;
  lampGlobe.parent = root;
  applyThinInstances(lampGlobe, lampPlacements.map((p) => ({ ...p, y: p.y + 6.4 * p.sy })));

  // 6. Candy-Cane Posts along Hairpin, Start Straight & Arena corners
  const candyPlacements = [];
  for (let i = 0; i < trackSpline.samples.length; i += 22) {
    const s = trackSpline.samples[i];
    if (s.sector !== 'village-plaza' && s.sector !== 'starlight-ramp') continue;
    for (const side of [-1, 1]) {
      const off = s.halfWidth + 2.3;
      const cx = s.pos.x + s.binormal.x * side * off;
      const cz = s.pos.z + s.binormal.z * side * off;
      if (isInsideGatewayOrRingCorridor(cx, cz)) continue;
      if (side < 0 && isNearConnectorOrBranch(cx, cz, s, options.openWorld)) continue;
      candyPlacements.push({
        x: cx,
        y: s.pos.y + 2.0,
        z: cz,
        yaw: s.yaw,
        sx: 1,
        sy: 1,
      });
    }
  }
  const candyPost = MeshBuilder.CreateCylinder('propCandyPost', { diameter: 0.55, height: 4.0, tessellation: 8 }, scene);
  candyPost.material = mats.candyCurb;
  candyPost.parent = root;
  applyThinInstances(candyPost, candyPlacements);

  // 6b. Multi-color Festive String-Light Bulbs draped between village lampposts & candy posts (1 draw call)
  const stringBulbColors = [
    [1.0, 0.16, 0.25, 1.0],
    [1.0, 0.85, 0.18, 1.0],
    [0.16, 0.94, 0.44, 1.0],
    [0.18, 0.88, 1.0, 1.0],
    [0.95, 0.32, 1.0, 1.0],
  ];
  const stringBulbPlacements = [];
  const appendBulbSpan = (ax, ay, az, bx, by, bz, count, sag) => {
    for (let k = 1; k < count; k++) {
      const u = k / count;
      const arc = 4 * u * (1 - u) * sag;
      stringBulbPlacements.push({
        x: ax + (bx - ax) * u,
        y: ay + (by - ay) * u - arc,
        z: az + (bz - az) * u,
        sx: 1,
        sy: 1,
        color: stringBulbColors[(stringBulbPlacements.length + k) % stringBulbColors.length],
      });
    }
  };
  for (let i = 0; i < lampPlacements.length - 1; i++) {
    const a = lampPlacements[i];
    const b = lampPlacements[i + 1];
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    if (d >= 12 && d <= 68) {
      appendBulbSpan(a.x, a.y + 6.0 * a.sy, a.z, b.x, b.y + 6.0 * b.sy, b.z, 8, 1.35);
    }
  }
  for (let i = 0; i + 1 < candyPlacements.length; i += 2) {
    const a = candyPlacements[i];
    const b = candyPlacements[i + 1];
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    if (d >= 12 && d <= 36) {
      appendBulbSpan(a.x, a.y + 1.8, a.z, b.x, b.y + 1.8, b.z, 7, 1.2);
    }
  }
  const stringLightBulbs = MeshBuilder.CreateSphere('propStringLightBulbs', { diameter: 0.46, segments: 6 }, scene);
  stringLightBulbs.material = mats.vertexColorGlow;
  stringLightBulbs.parent = root;
  applyThinInstances(stringLightBulbs, stringBulbPlacements);

  // 7. Decorative Gift Stacks (placed around central Colosseum tree plinth & far village hillside, never trapped right behind guardrails)
  const redGifts = [];
  const greenGifts = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const r = 8.4 + (i % 2) * 1.8;
    const gx = Math.cos(a) * r;
    const gz = Math.sin(a) * r;
    const target = i % 2 === 0 ? redGifts : greenGifts;
    target.push({ x: gx, y: 3.15, z: gz, yaw: a + 0.4, sx: 1.35, sy: 1.35 });
  }
  // Decorative giant gift stacks cleanly atop the 4 Colosseum Corner Gift Decks
  for (let c = 0; c < 4; c++) {
    const a = ((45 + c * 90) * Math.PI) / 180;
    const gx = Math.cos(a) * 57.5;
    const gz = Math.sin(a) * 57.5;
    redGifts.push({ x: gx, y: 7.45, z: gz, yaw: a, sx: 1.5, sy: 1.5 });
    greenGifts.push({ x: gx + Math.cos(a + 0.4) * 2.2, y: 7.25, z: gz + Math.sin(a + 0.4) * 2.2, yaw: a + 0.5, sx: 1.25, sy: 1.25 });
  }

  const giftBoxRed = MeshBuilder.CreateBox('propGiftRed', { size: 1.2 }, scene);
  giftBoxRed.material = mats.giftRed;
  giftBoxRed.parent = root;
  applyThinInstances(giftBoxRed, redGifts);

  const giftBoxGreen = MeshBuilder.CreateBox('propGiftGreen', { size: 1.2 }, scene);
  giftBoxGreen.material = mats.giftGreen;
  giftBoxGreen.parent = root;
  applyThinInstances(giftBoxGreen, greenGifts);

  // 8. Festive Snowmen scattered cleanly outside track clearance via thinInstanceSetBuffer
  const snowmanTarget = Math.round(34 * densityScale);
  const snowmanBodies = [];
  const snowmanHats = [];
  const snowmanNoses = [];
  let snowAttempts = 0;
  let placedSnowmen = 0;
  while (placedSnowmen < snowmanTarget && snowAttempts < snowmanTarget * 18) {
    snowAttempts++;
    const x = (rng() * 2 - 1) * 510;
    const z = (rng() * 2 - 1) * 510;
    if (!isClearOfTrackAndArena(x, z, trackSpline, 17)) continue;
    if (!isClearOfGarage(x, z, 13)) continue;
    const y = heightAt(x, z);
    if (y < 0.3 || y > 48) continue;

    const sc = 0.85 + rng() * 0.45;
    const yaw = rng() * Math.PI * 2;
    placedSnowmen++;
    // 3 stacked snow spheres: base, torso, head
    snowmanBodies.push({ x, y: y + 0.9 * sc, z, yaw, sx: 2.0 * sc, sy: 1.85 * sc, sz: 2.0 * sc });
    snowmanBodies.push({ x, y: y + 2.35 * sc, z, yaw, sx: 1.45 * sc, sy: 1.4 * sc, sz: 1.45 * sc });
    snowmanBodies.push({ x, y: y + 3.55 * sc, z, yaw, sx: 1.05 * sc, sy: 1.05 * sc, sz: 1.05 * sc });
    // Top hat brim + crown
    snowmanHats.push({ x, y: y + 4.1 * sc, z, yaw, sx: 1.5 * sc, sy: 0.16 * sc, sz: 1.5 * sc });
    snowmanHats.push({ x, y: y + 4.65 * sc, z, yaw, sx: 0.95 * sc, sy: 1.05 * sc, sz: 0.95 * sc });
    // Carrot nose pointing forward along +Z in snowman local space
    const noseX = x + Math.sin(yaw) * (0.65 * sc);
    const noseZ = z + Math.cos(yaw) * (0.65 * sc);
    snowmanNoses.push({ x: noseX, y: y + 3.55 * sc, z: noseZ, yaw, sx: 0.24 * sc, sy: 0.24 * sc, sz: 0.72 * sc });
  }

  const propSnowmanBodies = MeshBuilder.CreateSphere('propSnowmanBodies', { diameter: 1.0, segments: 8 }, scene);
  propSnowmanBodies.material = mats.treeSnowCap;
  propSnowmanBodies.parent = root;
  applyThinInstances(propSnowmanBodies, snowmanBodies);

  const propSnowmanHats = MeshBuilder.CreateCylinder('propSnowmanHats', { diameter: 1.0, height: 1.0, tessellation: 10 }, scene);
  propSnowmanHats.material = mats.lampPost;
  propSnowmanHats.parent = root;
  applyThinInstances(propSnowmanHats, snowmanHats);

  const propSnowmanNoses = MeshBuilder.CreateBox('propSnowmanNoses', { size: 1.0 }, scene);
  propSnowmanNoses.material = mats.carrotOrange;
  propSnowmanNoses.parent = root;
  applyThinInstances(propSnowmanNoses, snowmanNoses);

  const propMeshes = [
    skyDome,
    moonMesh,
    moonHalo,
    twinkleStars,
    auroraA,
    auroraB,
    pineTrunk,
    pineFoliage,
    pineSnowCap,
    cottageWall,
    cottageRoof,
    cottageWindows,
    cottageChimneys,
    chimneySmoke,
    lampPost,
    lampGlobe,
    candyPost,
    stringLightBulbs,
    giftBoxRed,
    giftBoxGreen,
    propSnowmanBodies,
    propSnowmanHats,
    propSnowmanNoses,
  ];

  return {
    root,
    skyDome,
    moonMesh,
    auroraMeshes,
    propMeshes,
    update(dt, elapsed) {
      skyDome.rotation.y = elapsed * 0.004;
      twinkleStars.rotation.y = -elapsed * 0.0025;
      auroraA.position.y = Math.sin(elapsed * 0.35) * 6.0;
      auroraA.rotation.y = Math.sin(elapsed * 0.12) * 0.06;
      auroraB.position.y = Math.cos(elapsed * 0.28) * 7.0;
      auroraB.rotation.y = -Math.cos(elapsed * 0.1) * 0.05;

      // Vertical shimmer + multi-hue emerald / cyan / magenta aurora color drift
      if (mats.textures?.aurora) {
        mats.textures.aurora.uOffset = (elapsed * 0.022) % 1;
        mats.textures.aurora.vOffset = Math.sin(elapsed * 0.42) * 0.035;
      }
      if (mats.aurora?.emissiveColor) {
        const huePhase = elapsed * 0.25;
        const r = 0.28 + 0.36 * (0.5 + 0.5 * Math.sin(huePhase + 4.1));
        const g = 0.62 + 0.36 * (0.5 + 0.5 * Math.sin(huePhase + 0.2));
        const b = 0.72 + 0.28 * (0.5 + 0.5 * Math.sin(huePhase + 2.1));
        mats.aurora.emissiveColor.set(r, g, b);
      }
      mats.aurora.alpha = 0.64 + Math.sin(elapsed * 0.9) * 0.13;

      // Subtle starlight shimmer
      if (mats.skyDome?.emissiveColor) {
        const twinkle = 0.94 + 0.06 * Math.sin(elapsed * 2.1);
        mats.skyDome.emissiveColor.set(twinkle, twinkle, twinkle);
      }
    },
    dispose() {
      for (const m of propMeshes) {
        m.dispose?.();
      }
      root.dispose?.();
    },
  };
}
