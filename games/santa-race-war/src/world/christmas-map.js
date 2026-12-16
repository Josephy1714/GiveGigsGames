import {
  MeshBuilder,
  PhysicsAggregate,
  PhysicsShapeType,
  TransformNode,
  Vector3,
} from '../../vendor/babylon.js';
import { SURFACE_IDS } from '../contracts.js';
import { sampleArenaRampHeight, SURFACE_PROPERTIES, WORLD_CONNECTOR_ROADS } from '../data/tracks.js';
import { getWorldMaterials } from './textures.js';

/**
 * Create a custom Babylon mesh from raw geometry buffers (no Mesh/VertexData export needed).
 */
export function createCustomMesh(name, { positions, normals, uvs, indices }, scene) {
  const mesh = MeshBuilder.CreatePlane(name, { size: 1 }, scene);
  mesh.setVerticesData('position', positions, false);
  mesh.setVerticesData('normal', normals, false);
  mesh.setVerticesData('uv', uvs, false);
  mesh.setIndices(indices);
  mesh.refreshBoundingInfo();
  return mesh;
}

function attachStaticMeshCollider(mesh, surfaceId, surfaceZone, scene, { friction, restitution } = {}) {
  mesh.metadata = { surfaceId, surfaceZone };
  if (!scene.isPhysicsEnabled?.()) return null;
  const props = SURFACE_PROPERTIES[surfaceId] || SURFACE_PROPERTIES[SURFACE_IDS.ASPHALT];
  const f = friction ?? (1 - props.grip * 0.7) * 0.25 + 0.04;
  const r = restitution ?? props.restitution;
  return new PhysicsAggregate(
    mesh,
    PhysicsShapeType.MESH,
    { mass: 0, friction: f, restitution: r },
    scene
  );
}

/**
 * Append a quad-strip ribbon from an array of spline samples (or segment pairs) into raw buffers.
 */
function appendRibbonRange(buf, samples, startIdx, endIdx, closed, {
  latLeftFn,
  latRightFn,
  yOffsetLeft = 0,
  yOffsetRight = 0,
  uvWidth = 1,
  vScale = 0.08,
  flipWinding = false,
}) {
  const N = samples.length;
  const count = endIdx - startIdx + 1;
  if (count < 2) return;

  const baseVertex = buf.positions.length / 3;
  let vCoord = 0;

  for (let k = 0; k < count; k++) {
    const idx = closed ? ((startIdx + k) % N + N) % N : Math.min(N - 1, Math.max(0, startIdx + k));
    const s = samples[idx];
    if (k > 0) {
      const prevIdx = closed ? ((startIdx + k - 1) % N + N) % N : Math.min(N - 1, Math.max(0, startIdx + k - 1));
      const p = samples[prevIdx];
      vCoord += Math.hypot(s.pos.x - p.pos.x, s.pos.y - p.pos.y, s.pos.z - p.pos.z) * vScale;
    }

    const latL = latLeftFn(s);
    const latR = latRightFn(s);

    const offsetL = typeof yOffsetLeft === 'function' ? yOffsetLeft(s) : yOffsetLeft;
    const offsetR = typeof yOffsetRight === 'function' ? yOffsetRight(s) : yOffsetRight;
    const lx = s.pos.x + s.binormal.x * latL + s.normal.x * offsetL;
    const ly = s.pos.y + s.binormal.y * latL + s.normal.y * offsetL;
    const lz = s.pos.z + s.binormal.z * latL + s.normal.z * offsetL;

    const rx = s.pos.x + s.binormal.x * latR + s.normal.x * offsetR;
    const ry = s.pos.y + s.binormal.y * latR + s.normal.y * offsetR;
    const rz = s.pos.z + s.binormal.z * latR + s.normal.z * offsetR;

    buf.positions.push(lx, ly, lz, rx, ry, rz);
    buf.normals.push(s.normal.x, s.normal.y, s.normal.z, s.normal.x, s.normal.y, s.normal.z);
    buf.uvs.push(0, vCoord, uvWidth, vCoord);
  }

  for (let k = 0; k < count - 1; k++) {
    const a = baseVertex + k * 2;
    const b = baseVertex + (k + 1) * 2;
    const c = b + 1;
    const d = a + 1;
    if (flipWinding) {
      buf.indices.push(a, b, c, a, c, d);
    } else {
      buf.indices.push(a, c, b, a, d, c);
    }
  }
}

function createBuffer() {
  return { positions: [], normals: [], uvs: [], indices: [] };
}

function appendRailEnd(buf, s, side, facing, innerBottom, outerBottom) {
  const base = buf.positions.length / 3;
  for (const [width, height] of [
    [1.46, innerBottom], [2.36, outerBottom], [2.36, 2.65], [1.46, 2.65],
  ]) {
    const lat = side * (s.halfWidth + width);
    buf.positions.push(
      s.pos.x + s.binormal.x * lat + s.normal.x * height,
      s.pos.y + s.binormal.y * lat + s.normal.y * height,
      s.pos.z + s.binormal.z * lat + s.normal.z * height
    );
    buf.normals.push(s.tangent.x * facing, s.tangent.y * facing, s.tangent.z * facing);
  }
  buf.uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
  const a = base, b = base + 1, c = base + 2, d = base + 3;
  if (side * facing > 0) buf.indices.push(a, c, b, a, d, c);
  else buf.indices.push(a, b, c, a, c, d);
}

function appendBoxToBuffer(buf, cx, cy, cz, sx, sy, sz, yaw = 0) {
  const hx = sx * 0.5;
  const hy = sy * 0.5;
  const hz = sz * 0.5;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);

  const corners = [
    [-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz],
    [-hx, -hy, hz],  [hx, -hy, hz],  [hx, hy, hz],  [-hx, hy, hz],
  ].map(([lx, ly, lz]) => [
    cx + lx * c + lz * s,
    cy + ly,
    cz - lx * s + lz * c,
  ]);

  const faces = [
    { verts: [0, 3, 2, 1], n: [0, 0, -1] }, // back (-Z)
    { verts: [5, 6, 7, 4], n: [0, 0, 1] },  // front (+Z)
    { verts: [4, 7, 3, 0], n: [-1, 0, 0] }, // left (-X)
    { verts: [1, 2, 6, 5], n: [1, 0, 0] },  // right (+X)
    { verts: [3, 7, 6, 2], n: [0, 1, 0] },  // top (+Y)
    { verts: [4, 0, 1, 5], n: [0, -1, 0] }, // bottom (-Y)
  ];

  for (const face of faces) {
    const base = buf.positions.length / 3;
    const nx = face.n[0] * c + face.n[2] * s;
    const ny = face.n[1];
    const nz = -face.n[0] * s + face.n[2] * c;
    const faceUVs = [0, 0, 0, 1, 1, 1, 1, 0];
    for (let i = 0; i < 4; i++) {
      const p = corners[face.verts[i]];
      buf.positions.push(p[0], p[1], p[2]);
      buf.normals.push(nx, ny, nz);
      buf.uvs.push(faceUVs[i * 2], faceUVs[i * 2 + 1]);
    }
    buf.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}

function appendPaletteBoxToBuffer(buf, cx, cy, cz, sx, sy, sz, yaw = 0, bandIdx = 0, pitch = 0) {
  const hx = sx * 0.5;
  const hy = sy * 0.5;
  const hz = sz * 0.5;
  const cyaw = Math.cos(yaw);
  const syaw = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);

  const xform = (lx, ly, lz) => {
    // Pitch around local X, then yaw around world Y
    const py = ly * cp - lz * sp;
    const pz = ly * sp + lz * cp;
    return [
      cx + lx * cyaw + pz * syaw,
      cy + py,
      cz - lx * syaw + pz * cyaw,
    ];
  };

  const corners = [
    [-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz],
    [-hx, -hy, hz],  [hx, -hy, hz],  [hx, hy, hz],  [-hx, hy, hz],
  ].map(([lx, ly, lz]) => xform(lx, ly, lz));

  const u0 = (bandIdx + 0.25) / 8;
  const u1 = (bandIdx + 0.75) / 8;
  const faces = [
    { verts: [0, 3, 2, 1], n: [0, 0, -1] },
    { verts: [5, 6, 7, 4], n: [0, 0, 1] },
    { verts: [4, 7, 3, 0], n: [-1, 0, 0] },
    { verts: [1, 2, 6, 5], n: [1, 0, 0] },
    { verts: [3, 7, 6, 2], n: [0, 1, 0] },
    { verts: [4, 0, 1, 5], n: [0, -1, 0] },
  ];

  for (const face of faces) {
    const base = buf.positions.length / 3;
    const [nx, ny, nz] = xform(face.n[0], face.n[1], face.n[2]);
    const nxRel = nx - cx;
    const nyRel = ny - cy;
    const nzRel = nz - cz;
    const faceUVs = [u0, 0.25, u0, 0.75, u1, 0.75, u1, 0.25];
    for (let i = 0; i < 4; i++) {
      const p = corners[face.verts[i]];
      buf.positions.push(p[0], p[1], p[2]);
      buf.normals.push(nxRel, nyRel, nzRel);
      buf.uvs.push(faceUVs[i * 2], faceUVs[i * 2 + 1]);
    }
    buf.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}

function appendBeamBetween(buf, ax, ay, az, bx, by, bz, width, height) {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const horiz = Math.hypot(dx, dz) || 1e-4;
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-3) return;

  const rx = -dz / horiz;
  const rz = dx / horiz;
  const hw = width * 0.5;
  const hh = height * 0.5;

  // Cross-section at A and B (4 verts each: BL, BR, TR, TL)
  const pts = [
    [ax - rx * hw, ay - hh, az - rz * hw],
    [ax + rx * hw, ay - hh, az + rz * hw],
    [ax + rx * hw, ay + hh, az + rz * hw],
    [ax - rx * hw, ay + hh, az - rz * hw],
    [bx - rx * hw, by - hh, bz - rz * hw],
    [bx + rx * hw, by - hh, bz + rz * hw],
    [bx + rx * hw, by + hh, bz + rz * hw],
    [bx - rx * hw, by + hh, bz - rz * hw],
  ];

  const sides = [
    { idx: [0, 3, 7, 4], n: [-rx, 0, -rz] },
    { idx: [1, 5, 6, 2], n: [rx, 0, rz] },
    { idx: [3, 2, 6, 7], n: [0, 1, 0] },
    { idx: [0, 4, 5, 1], n: [0, -1, 0] },
  ];

  for (const s of sides) {
    const base = buf.positions.length / 3;
    const uvs = [0, 0, 1, 0, 1, 1, 0, 1];
    for (let i = 0; i < 4; i++) {
      const p = pts[s.idx[i]];
      buf.positions.push(p[0], p[1], p[2]);
      buf.normals.push(s.n[0], s.n[1], s.n[2]);
      buf.uvs.push(uvs[i * 2], uvs[i * 2 + 1]);
    }
    buf.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}

function appendIcicleToBuffer(buf, tipX, tipY, tipZ, baseX, baseY, baseZ, radius, sides = 5) {
  const dx = baseX - tipX;
  const dy = baseY - tipY;
  const dz = baseZ - tipZ;
  const len = Math.hypot(dx, dy, dz) || 1;
  const ux = dx / len, uy = dy / len, uz = dz / len;
  // Build orthonormal basis perpendicular to (ux, uy, uz)
  const refX = Math.abs(uy) < 0.9 ? 0 : 1;
  const refY = Math.abs(uy) < 0.9 ? 1 : 0;
  const refZ = 0;
  let px = uy * refZ - uz * refY;
  let py = uz * refX - ux * refZ;
  let pz = ux * refY - uy * refX;
  const pLen = Math.hypot(px, py, pz) || 1;
  px /= pLen; py /= pLen; pz /= pLen;
  const qx = uy * pz - uz * py;
  const qy = uz * px - ux * pz;
  const qz = ux * py - uy * px;

  const baseIdx = buf.positions.length / 3;
  // Base ring vertices + tip vertex
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const nx = px * ca + qx * sa;
    const ny = py * ca + qy * sa;
    const nz = pz * ca + qz * sa;
    buf.positions.push(baseX + nx * radius, baseY + ny * radius, baseZ + nz * radius);
    buf.normals.push(nx, ny, nz);
    buf.uvs.push(i / sides, 0.2);
  }
  const tipIdx = buf.positions.length / 3;
  buf.positions.push(tipX, tipY, tipZ);
  buf.normals.push(-ux, -uy, -uz);
  buf.uvs.push(0.5, 0.95);

  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    buf.indices.push(baseIdx + i, baseIdx + next, tipIdx);
  }
}

const branchOpeningCache = new WeakMap();

function wrapUnit(t) {
  return ((t % 1) + 1) % 1;
}

function tInOpening(t, range) {
  const tt = wrapUnit(t);
  if (range.a < 0) return tt >= range.a + 1 || tt <= range.b;
  if (range.b > 1) return tt >= range.a || tt <= range.b - 1;
  return tt >= range.a && tt <= range.b;
}

function openingRangesFor(trackSpline, branch) {
  const total = Math.max(200, trackSpline.totalLength || 1200);
  const pad = 10 / total;
  const hits = [];
  for (const sample of branch.samples || []) {
    const proj = trackSpline.projectPoint(sample.pos);
    if (!proj) continue;
    const reach = (proj.halfWidth || 10) + (sample.halfWidth || 6) + 3.6;
    if (proj.distanceToCenterline <= reach) hits.push(wrapUnit(proj.t));
  }
  if (hits.length === 0) {
    const half = Math.min(0.055, Math.max(0.024, 36 / total));
    return [
      { a: branch.entryT - half, b: branch.entryT + half },
      { a: branch.exitT - half, b: branch.exitT + half },
    ];
  }
  hits.sort((a, b) => a - b);
  const ranges = [];
  let start = hits[0];
  let prev = hits[0];
  for (let i = 1; i < hits.length; i++) {
    if (hits[i] - prev > 0.035) {
      ranges.push({ a: start - pad, b: prev + pad });
      start = hits[i];
    }
    prev = hits[i];
  }
  ranges.push({ a: start - pad, b: prev + pad });
  if (ranges.length > 1 && hits[0] < 0.04 && hits[hits.length - 1] > 0.96) {
    const first = ranges.shift();
    const last = ranges.pop();
    ranges.push({ a: last.a, b: first.b + 1 });
  }
  return ranges;
}

function isInBranchOpening(t, branch, side, totalLength = 1200, trackSpline = null) {
  if (!branch || branch.side !== side) return false;
  if (trackSpline) {
    let byBranch = branchOpeningCache.get(trackSpline);
    if (!byBranch) {
      byBranch = new Map();
      for (const item of trackSpline.getAllBranches()) {
        byBranch.set(item.id, openingRangesFor(trackSpline, item));
      }
      branchOpeningCache.set(trackSpline, byBranch);
    }
    const ranges = byBranch.get(branch.id);
    if (ranges?.some((range) => tInOpening(t, range))) return true;
  }
  const entry = branch.entryT;
  const exit = branch.exitT;
  const windowHalf = Math.min(0.055, Math.max(0.024, 36 / Math.max(200, totalLength)));
  const dEntry = Math.abs(t - entry);
  const dExit = Math.abs(t - exit);
  return Math.min(dEntry, 1 - dEntry) < windowHalf || Math.min(dExit, 1 - dExit) < windowHalf;
}

function isInOpenWorldPortal(sample, sideName, openWorld) {
  if (!openWorld || sideName !== 'inside' || !sample) return false;
  if (sample.zone === 'frozen-lake') return true;
  for (let i = 0; i < WORLD_CONNECTOR_ROADS.length; i++) {
    const end0 = WORLD_CONNECTOR_ROADS[i].nodes[0];
    const d = Math.hypot(sample.pos.x - end0.x, sample.pos.z - end0.z);
    if (d < 22) return true;
  }
  return false;
}

function buildCircuitMeshes(scene, trackSpline, mats, root, colliders, meshes, options = {}) {
  const samples = trackSpline.samples;
  const N = samples.length;
  const branches = trackSpline.getAllBranches();
  const openWorld = Boolean(options.openWorld);

  // 1. Group main track road ribbons by surfaceId (contiguous runs with 1-sample overlap)
  const surfaceBuffers = new Map();
  const getBuf = (surfaceId) => {
    let b = surfaceBuffers.get(surfaceId);
    if (!b) {
      b = createBuffer();
      surfaceBuffers.set(surfaceId, b);
    }
    return b;
  };

  let runStart = 0;
  while (runStart < N) {
    const surf = samples[runStart].surfaceId;
    let runEnd = runStart;
    while (runEnd + 1 < N && samples[runEnd + 1].surfaceId === surf) {
      runEnd++;
    }
    // Extend 1 sample forward so adjacent surface ribbons meet cleanly without gaps
    const endIdx = runEnd + 1;
    appendRibbonRange(getBuf(surf), samples, runStart, endIdx, true, {
      latLeftFn: (s) => -s.halfWidth,
      latRightFn: (s) => s.halfWidth,
      yOffsetLeft: 0,
      yOffsetRight: 0,
      uvWidth: 1,
      vScale: 0.055,
    });
    runStart = runEnd + 1;
  }

  for (const [surfaceId, buf] of surfaceBuffers.entries()) {
    const mesh = createCustomMesh(`gpRoad_${surfaceId}`, buf, scene);
    mesh.material = mats.getMaterialForSurface(surfaceId);
    mesh.receiveShadows = true;
    mesh.parent = root;
    const agg = attachStaticMeshCollider(mesh, surfaceId, 'gp-circuit', scene);
    if (agg) colliders.push(agg);
    meshes.push(mesh);
  }

  // 2. Shortcut ribbons, including the seated join onto the parent road.
  const branchBufs = new Map();
  const branchBermBuf = createBuffer();
  for (const branch of branches) {
    const bs = branch.samples;
    let bStart = 0;
    while (bStart < bs.length - 1) {
      const surf = bs[bStart].surfaceId;
      let bEnd = bStart + 1;
      while (bEnd < bs.length - 1 && bs[bEnd].surfaceId === surf) bEnd++;
      let buf = branchBufs.get(surf);
      if (!buf) {
        buf = createBuffer();
        branchBufs.set(surf, buf);
      }
      appendRibbonRange(buf, bs, bStart, bEnd, false, {
        latLeftFn: (s) => -s.halfWidth,
        latRightFn: (s) => s.halfWidth,
        yOffsetLeft: 0.02,
        yOffsetRight: 0.02,
        uvWidth: 1,
        vScale: 0.06,
      });
      bStart = bEnd;
    }
    if (bs.length >= 2) {
      const shoulderDrop = (s, lat) => {
        const x = s.pos.x + s.binormal.x * lat;
        const z = s.pos.z + s.binormal.z * lat;
        const ground = options.meshHeightAt?.(x, z) ?? options.heightAt?.(x, z);
        if (!Number.isFinite(ground)) return -0.28;
        const edgeY = s.pos.y + (s.binormal?.y || 0) * Math.sign(lat) * s.halfWidth;
        return Math.min(-0.08, ground - edgeY - 0.03);
      };
      const shoulderReach = 4.8;
      appendRibbonRange(branchBermBuf, bs, 0, bs.length - 1, false, {
        latLeftFn: (s) => -(s.halfWidth + shoulderReach),
        latRightFn: (s) => -s.halfWidth,
        yOffsetLeft: (s) => shoulderDrop(s, -(s.halfWidth + shoulderReach)),
        yOffsetRight: 0.0,
        vScale: 0.08,
      });
      appendRibbonRange(branchBermBuf, bs, 0, bs.length - 1, false, {
        latLeftFn: (s) => s.halfWidth,
        latRightFn: (s) => s.halfWidth + shoulderReach,
        yOffsetLeft: 0.0,
        yOffsetRight: (s) => shoulderDrop(s, s.halfWidth + shoulderReach),
        vScale: 0.08,
      });
    }
  }
  for (const [surfaceId, buf] of branchBufs.entries()) {
    const mesh = createCustomMesh(`gpBranch_${surfaceId}`, buf, scene);
    mesh.material = mats.getMaterialForSurface(surfaceId);
    mesh.receiveShadows = true;
    mesh.parent = root;
    const agg = attachStaticMeshCollider(mesh, surfaceId, 'gp-branch', scene);
    if (agg) colliders.push(agg);
    meshes.push(mesh);
  }
  if (branchBermBuf.positions.length > 0) {
    const branchBerm = createCustomMesh('gpBranchShoulders', branchBermBuf, scene);
    branchBerm.material = mats.snowTerrain;
    branchBerm.receiveShadows = true;
    branchBerm.isPickable = false;
    branchBerm.parent = root;
    meshes.push(branchBerm);
  }

  // 2b. Checkered Finish-Line Strip at s = 0
  const s0 = samples[0];
  const finishBuf = createBuffer();
  const halfLen = 2.25;
  const hw = s0.halfWidth;
  const offY = 0.035;
  for (const [longSign, latSign, u, v] of [
    [-1, -1, 0, 0],
    [-1,  1, 1, 0],
    [ 1, -1, 0, 1],
    [ 1,  1, 1, 1],
  ]) {
    const px = s0.pos.x + s0.tangent.x * (longSign * halfLen) + s0.binormal.x * (latSign * hw) + s0.normal.x * offY;
    const py = s0.pos.y + s0.tangent.y * (longSign * halfLen) + s0.binormal.y * (latSign * hw) + s0.normal.y * offY;
    const pz = s0.pos.z + s0.tangent.z * (longSign * halfLen) + s0.binormal.z * (latSign * hw) + s0.normal.z * offY;
    finishBuf.positions.push(px, py, pz);
    finishBuf.normals.push(s0.normal.x, s0.normal.y, s0.normal.z);
    finishBuf.uvs.push(u, v);
  }
  finishBuf.indices.push(0, 3, 2, 0, 1, 3);
  const finishStrip = createCustomMesh('finishStrip', finishBuf, scene);
  finishStrip.material = mats.finishLine;
  finishStrip.receiveShadows = true;
  finishStrip.isPickable = false;
  finishStrip.parent = root;
  meshes.push(finishStrip);

  // 3. Candy-Cane Rumble Curbs (low-profile shoulder strips so curbs never act as launch ramps into walls)
  // Open the curb wherever a shortcut joins so the mouth is a flush road, not a lip.
  const curbBuf = createBuffer();
  const appendCurbSide = (sideSign) => {
    const sideName = sideSign < 0 ? 'inside' : 'outside';
    let segStart = -1;
    for (let i = 0; i <= N; i++) {
      const idx = i % N;
      const s = samples[idx];
      const skip = i < N && branches.some((b) => isInBranchOpening(s.t, b, sideName, trackSpline.totalLength, trackSpline));
      if (!skip && segStart < 0) {
        segStart = i;
      } else if ((skip || i === N) && segStart >= 0) {
        if (i - segStart >= 2) {
          const end = Math.min(i, N);
          if (sideSign < 0) {
            appendRibbonRange(curbBuf, samples, segStart, end, true, {
              latLeftFn: (sp) => -sp.halfWidth - 1.5,
              latRightFn: (sp) => -sp.halfWidth + 0.15,
              yOffsetLeft: 0.05,
              yOffsetRight: 0.01,
              vScale: 0.14,
            });
          } else {
            appendRibbonRange(curbBuf, samples, segStart, end, true, {
              latLeftFn: (sp) => sp.halfWidth - 0.15,
              latRightFn: (sp) => sp.halfWidth + 1.5,
              yOffsetLeft: 0.01,
              yOffsetRight: 0.05,
              vScale: 0.14,
            });
          }
        }
        segStart = -1;
      }
    }
  };
  appendCurbSide(-1);
  appendCurbSide(1);
  const curbMesh = createCustomMesh('gpCurbs', curbBuf, scene);
  curbMesh.material = mats.candyCurb;
  curbMesh.receiveShadows = true;
  curbMesh.parent = root;
  const curbAgg = attachStaticMeshCollider(curbMesh, SURFACE_IDS.RUMBLE_CURB, 'gp-curb', scene, {
    friction: 0.05,
    restitution: 0.02,
  });
  if (curbAgg) colliders.push(curbAgg);
  meshes.push(curbMesh);

  // 3b. Crisp Snowbank Berm Transition along ground-level road edges
  const bermBuf = createBuffer();
  const buildBermSide = (sideSign) => {
    const sideName = sideSign < 0 ? 'inside' : 'outside';
    let segStart = -1;
    for (let i = 0; i <= N; i++) {
      const idx = i % N;
      const s = samples[idx];
      const skip = i < N && (
        (s.zone === 'glacier-viaduct' && s.pos.y > 14) ||
        (s.zone === 'starlight-ramp-crest' && s.pos.y > 16) ||
        s.zone === 'aurora-cavern' ||
        branches.some((b) => isInBranchOpening(s.t, b, sideName, trackSpline.totalLength, trackSpline)) ||
        isInOpenWorldPortal(s, sideName, openWorld)
      );
      if (!skip && segStart < 0) {
        segStart = i;
      } else if ((skip || i === N) && segStart >= 0) {
        if (i - segStart >= 2) {
          const end = Math.min(i, N);
          if (sideSign < 0) {
            appendRibbonRange(bermBuf, samples, segStart, end, true, {
              latLeftFn: (sp) => -(sp.halfWidth + 6.2),
              latRightFn: (sp) => -(sp.halfWidth + 2.65),
              yOffsetLeft: -0.9,
              yOffsetRight: 0.56,
              vScale: 0.08,
            });
            appendRibbonRange(bermBuf, samples, segStart, end, true, {
              latLeftFn: (sp) => -(sp.halfWidth + 2.65),
              latRightFn: (sp) => -(sp.halfWidth + 1.35),
              yOffsetLeft: 0.56,
              yOffsetRight: 0.04,
              vScale: 0.08,
            });
          } else {
            appendRibbonRange(bermBuf, samples, segStart, end, true, {
              latLeftFn: (sp) => sp.halfWidth + 1.35,
              latRightFn: (sp) => sp.halfWidth + 2.65,
              yOffsetLeft: 0.04,
              yOffsetRight: 0.56,
              vScale: 0.08,
            });
            appendRibbonRange(bermBuf, samples, segStart, end, true, {
              latLeftFn: (sp) => sp.halfWidth + 2.65,
              latRightFn: (sp) => sp.halfWidth + 6.2,
              yOffsetLeft: 0.56,
              yOffsetRight: -0.9,
              vScale: 0.08,
            });
          }
        }
        segStart = -1;
      }
    }
  };
  buildBermSide(-1);
  buildBermSide(1);
  if (bermBuf.positions.length > 0) {
    const bermMesh = createCustomMesh('gpSnowBerms', bermBuf, scene);
    bermMesh.material = mats.snowTerrain;
    bermMesh.receiveShadows = true;
    bermMesh.isPickable = false;
    bermMesh.parent = root;
    meshes.push(bermMesh);
  }

  // 4. Closed 3D box-profile vertical containment guardrails (0.90m thick, 2.65m tall, opens at shortcut forks)
  const railBuf = createBuffer();
  const buildRailSide = (sideSign) => {
    const sideName = sideSign < 0 ? 'inside' : 'outside';
    const isOpen = (s) => branches.some((b) => isInBranchOpening(s.t, b, sideName, trackSpline.totalLength, trackSpline)) ||
      isInOpenWorldPortal(s, sideName, openWorld);
    const bottomAt = (s, width) => {
      const lat = sideSign * (s.halfWidth + width);
      const terrain = options.heightAt?.(s.pos.x + s.binormal.x * lat, s.pos.z + s.binormal.z * lat);
      const offset = (terrain - s.pos.y - s.binormal.y * lat) / s.normal.y;
      return offset > -2.5 ? Math.min(-0.3, offset - 0.4) : -0.3;
    };
    const innerBottom = (s) => bottomAt(s, 1.46);
    const outerBottom = (s) => bottomAt(s, 2.36);
    let segStart = -1;
    for (let i = 0; i <= N; i++) {
      const idx = i % N;
      const open = i < N && isOpen(samples[idx]);
      if (!open && segStart < 0) {
        segStart = i;
      } else if ((open || i === N) && segStart >= 0) {
        if (i - segStart >= 2) {
          const endIdx = Math.min(i, N);
          // Inner vertical road-facing containment face
          appendRibbonRange(railBuf, samples, segStart, endIdx, true, {
            latLeftFn: (s) => sideSign * (s.halfWidth + 1.46),
            latRightFn: (s) => sideSign * (s.halfWidth + 1.46),
            yOffsetLeft: innerBottom,
            yOffsetRight: 2.65,
            vScale: 0.12,
            flipWinding: sideSign < 0,
          });
          // Solid top cap
          appendRibbonRange(railBuf, samples, segStart, endIdx, true, {
            latLeftFn: (s) => sideSign * (s.halfWidth + 1.46),
            latRightFn: (s) => sideSign * (s.halfWidth + 2.36),
            yOffsetLeft: 2.65,
            yOffsetRight: 2.65,
            vScale: 0.12,
            flipWinding: sideSign < 0,
          });
          // Outer back face
          appendRibbonRange(railBuf, samples, segStart, endIdx, true, {
            latLeftFn: (s) => sideSign * (s.halfWidth + 2.36),
            latRightFn: (s) => sideSign * (s.halfWidth + 2.36),
            yOffsetLeft: 2.65,
            yOffsetRight: outerBottom,
            vScale: 0.12,
            flipWinding: sideSign < 0,
          });
          if (segStart > 0 || isOpen(samples[N - 1])) {
            const s = samples[segStart];
            appendRailEnd(railBuf, s, sideSign, -1, innerBottom(s), outerBottom(s));
          }
          if (open || isOpen(samples[0])) {
            const s = samples[endIdx % N];
            appendRailEnd(railBuf, s, sideSign, 1, innerBottom(s), outerBottom(s));
          }
        }
        segStart = -1;
      }
    }
  };
  buildRailSide(-1);
  buildRailSide(1);

  const railMesh = createCustomMesh('gpGuardrails', railBuf, scene);
  railMesh.material = mats.guardrail;
  railMesh.parent = root;
  const railAgg = attachStaticMeshCollider(railMesh, SURFACE_IDS.BLACK_ICE, 'gp-guardrail', scene, {
    friction: 0.01,
    restitution: 0.03,
  });
  if (railAgg) colliders.push(railAgg);
  meshes.push(railMesh);

  // 4b. Illuminated Glowing Turn-Apex Chevrons along sharp corners (|curvature| > 0.018, single merged buffer)
  const chevronBuf = createBuffer();
  for (let i = 0; i < N; i++) {
    const s = samples[i];
    if (Math.abs(s.curvature) <= 0.018) continue;
    const outerSide = s.curvature > 0 ? -1 : 1;
    const lat = outerSide * (s.halfWidth + 2.55);
    const bx = s.pos.x + s.binormal.x * lat + s.normal.x * 2.35;
    const by = s.pos.y + s.binormal.y * lat + s.normal.y * 2.35;
    const bz = s.pos.z + s.binormal.z * lat + s.normal.z * 2.35;
    // Face oncoming traffic and tilt slightly inward toward apex
    const signYaw = s.yaw + outerSide * 0.25;
    const arrowTilt = outerSide * 0.55;
    // Upper & lower glowing chevron wings + bright amber-gold accent rib
    appendPaletteBoxToBuffer(chevronBuf, bx, by + 0.55, bz, 1.85, 0.42, 0.22, signYaw, 6, arrowTilt);
    appendPaletteBoxToBuffer(chevronBuf, bx, by - 0.35, bz, 1.85, 0.42, 0.22, signYaw, 6, -arrowTilt);
    appendPaletteBoxToBuffer(chevronBuf, bx, by + 0.1, bz, 0.34, 2.3, 0.18, signYaw, 1, 0);
  }
  if (chevronBuf.positions.length > 0) {
    const chevronMesh = createCustomMesh('gpTurnChevrons', chevronBuf, scene);
    chevronMesh.material = mats.paletteGlow;
    chevronMesh.isPickable = false;
    chevronMesh.parent = root;
    meshes.push(chevronMesh);
  }

  // 5. Glacier Viaduct underside trusses, cross-girders, X-braces & guard rails (merged buffer)
  // Keep rails/posts outside the smooth gpGuardrails barrier (halfWidth + 1.78) and keep all
  // sub-deck beams strictly below the banked road underside (BUG-09 & BUG-11).
  const trussBuf = createBuffer();
  const isViaductSample = (s) => {
    if (s.zone === 'starlight-ramp' || s.zone === 'starlight-ramp-crest') return false;
    const terrainY = options.heightAt ? options.heightAt(s.pos.x, s.pos.z) : 0;
    return (s.zone === 'glacier-viaduct' && s.pos.y >= 7.5) || (s.pos.y - terrainY >= 4.0 && s.pos.y >= 9.0);
  };
  const getBankSafeUndersideY = (s) =>
    s.pos.y - Math.abs(s.binormal?.y || 0) * (s.halfWidth + 2.0);

  for (let i = 0; i < N; i++) {
    const s = samples[i];
    if (!isViaductSample(s)) continue;
    const next = samples[(i + 1) % N];
    const sLowY = getBankSafeUndersideY(s);

    // Longitudinal steel/timber under-deck stringer girders & deck guard rails
    if (isViaductSample(next)) {
      const nLowY = getBankSafeUndersideY(next);
      for (const latFrac of [-0.66, 0, 0.66]) {
        const ax = s.pos.x + s.binormal.x * (s.halfWidth * latFrac);
        const ay = sLowY - 1.2;
        const az = s.pos.z + s.binormal.z * (s.halfWidth * latFrac);
        const bx = next.pos.x + next.binormal.x * (next.halfWidth * latFrac);
        const by = nLowY - 1.2;
        const bz = next.pos.z + next.binormal.z * (next.halfWidth * latFrac);
        appendBeamBetween(trussBuf, ax, ay, az, bx, by, bz, 0.72, 1.0);
      }
      // Viaduct outer decorative & top/mid timber guard rails placed cleanly behind gpGuardrails (halfWidth + 1.78)
      for (const side of [-1, 1]) {
        const sideName = side < 0 ? 'inside' : 'outside';
        if (branches.some((b) => isInBranchOpening(s.t, b, sideName, trackSpline.totalLength, trackSpline) || isInBranchOpening(next.t, b, sideName, trackSpline.totalLength, trackSpline))) {
          continue;
        }
        const ax = s.pos.x + s.binormal.x * side * (s.halfWidth + 1.78);
        const az = s.pos.z + s.binormal.z * side * (s.halfWidth + 1.78);
        const bx = next.pos.x + next.binormal.x * side * (next.halfWidth + 1.78);
        const bz = next.pos.z + next.binormal.z * side * (next.halfWidth + 1.78);
        appendBeamBetween(trussBuf, ax, s.pos.y + 1.45, az, bx, next.pos.y + 1.45, bz, 0.34, 0.36);
        appendBeamBetween(trussBuf, ax, s.pos.y + 0.75, az, bx, next.pos.y + 0.75, bz, 0.28, 0.24);
      }
    }

    // Rail vertical posts every 2 samples (outside gpGuardrails)
    if (i % 2 === 0) {
      for (const side of [-1, 1]) {
        const sideName = side < 0 ? 'inside' : 'outside';
        if (branches.some((b) => isInBranchOpening(s.t, b, sideName, trackSpline.totalLength, trackSpline))) continue;
        const px = s.pos.x + s.binormal.x * side * (s.halfWidth + 1.78);
        const pz = s.pos.z + s.binormal.z * side * (s.halfWidth + 1.78);
        appendBoxToBuffer(trussBuf, px, s.pos.y + 0.78, pz, 0.4, 1.65, 0.4, s.yaw);
      }
    }

    // Support piers, cross-girders, X-braces, and cantilevered knee-braces every 4 samples (bank-safe Y)
    const sampleTerrainY = options.heightAt ? options.heightAt(s.pos.x, s.pos.z) : 0;
    if (i % 4 === 0 && (sLowY - sampleTerrainY) >= 4.0) {
      const pierHeight = Math.max(4.0, sLowY + 5.2);
      const pierY = sLowY - pierHeight * 0.5 - 0.65;
      const pierOffset = s.halfWidth - 1.6;
      const lx = s.pos.x - s.binormal.x * pierOffset;
      const lz = s.pos.z - s.binormal.z * pierOffset;
      const rx = s.pos.x + s.binormal.x * pierOffset;
      const rz = s.pos.z + s.binormal.z * pierOffset;

      appendBoxToBuffer(trussBuf, lx, pierY, lz, 1.55, pierHeight, 1.55, s.yaw);
      appendBoxToBuffer(trussBuf, rx, pierY, rz, 1.55, pierHeight, 1.55, s.yaw);
      // Cross deck girder beam safely below lowest banked lane underside
      appendBoxToBuffer(trussBuf, s.pos.x, sLowY - 1.38, s.pos.z, s.width + 1.6, 1.05, 1.75, s.yaw);

      // Diagonal X-brace struts between twin piers
      const braceTopY = sLowY - 2.3;
      const braceBotY = Math.max(2.0, sLowY - 13.5);
      if (braceTopY - braceBotY > 3.5) {
        appendBeamBetween(trussBuf, lx, braceTopY, lz, rx, braceBotY, rz, 0.55, 0.55);
        appendBeamBetween(trussBuf, rx, braceTopY, rz, lx, braceBotY, lz, 0.55, 0.55);
        appendBeamBetween(trussBuf, lx, braceBotY, lz, rx, braceBotY, rz, 0.65, 0.7);
      }

      // Angled knee-braces supporting outer cantilevered deck edges
      for (const side of [-1, 1]) {
        const px = s.pos.x + s.binormal.x * side * pierOffset;
        const pz = s.pos.z + s.binormal.z * side * pierOffset;
        const ex = s.pos.x + s.binormal.x * side * (s.halfWidth + 0.6);
        const ez = s.pos.z + s.binormal.z * side * (s.halfWidth + 0.6);
        appendBeamBetween(trussBuf, px, sLowY - 4.4, pz, ex, sLowY - 1.15, ez, 0.5, 0.5);
      }
    }
  }
  if (trussBuf.positions.length > 0) {
    const trussMesh = createCustomMesh('gpViaductTrusses', trussBuf, scene);
    trussMesh.material = mats.bridgeTimber;
    trussMesh.receiveShadows = true;
    trussMesh.parent = root;
    const trussAgg = attachStaticMeshCollider(trussMesh, SURFACE_IDS.BRIDGE_TIMBER, 'gp-viaduct-pier', scene);
    if (trussAgg) colliders.push(trussAgg);
    meshes.push(trussMesh);
  }

  // 6. Aurora Ice Cavern Vault + Glowing Icy Stalactite/Icicle Arches (Sector 3 tunnel arch)
  const cavernSamples = samples.filter((s) => s.zone === 'aurora-cavern');
  if (cavernSamples.length >= 4) {
    const cavBuf = createBuffer();
    const archSteps = 10;
    const baseV = 0;
    for (let i = 0; i < cavernSamples.length; i++) {
      const s = cavernSamples[i];
      const archR = s.halfWidth + 2.8;
      const archH = 12.0;
      const vCoord = i * 0.12;
      for (let a = 0; a <= archSteps; a++) {
        const theta = (a / archSteps) * Math.PI;
        const lat = -Math.cos(theta) * archR;
        const h = Math.sin(theta) * archH;
        const px = s.pos.x + s.binormal.x * lat + s.normal.x * h;
        const py = s.pos.y + s.binormal.y * lat + s.normal.y * h;
        const pz = s.pos.z + s.binormal.z * lat + s.normal.z * h;
        const nx = (s.binormal.x * Math.cos(theta) - s.normal.x * Math.sin(theta));
        const ny = (s.binormal.y * Math.cos(theta) - s.normal.y * Math.sin(theta));
        const nz = (s.binormal.z * Math.cos(theta) - s.normal.z * Math.sin(theta));
        cavBuf.positions.push(px, py, pz);
        cavBuf.normals.push(nx, ny, nz);
        cavBuf.uvs.push(a / archSteps, vCoord);
      }
    }
    const cols = archSteps + 1;
    for (let i = 0; i < cavernSamples.length - 1; i++) {
      const portalCut = openWorld && (
        isInOpenWorldPortal(cavernSamples[i], 'inside', true) ||
        isInOpenWorldPortal(cavernSamples[i + 1], 'inside', true)
      );
      for (let a = 0; a < archSteps; a++) {
        if (portalCut && a < Math.floor(archSteps * 0.45)) continue;
        const p0 = baseV + i * cols + a;
        const p1 = baseV + (i + 1) * cols + a;
        const p2 = p1 + 1;
        const p3 = p0 + 1;
        cavBuf.indices.push(p0, p1, p2, p0, p2, p3);
      }
    }

    // Merge crystalline stalactites / icicle arches inside the cavern vault (0 extra draw calls)
    for (let i = 1; i < cavernSamples.length - 1; i++) {
      const s = cavernSamples[i];
      const archR = s.halfWidth + 2.6;
      const archH = 11.8;
      const portalCut = openWorld && isInOpenWorldPortal(s, 'inside', true);

      if (i % 3 === 0) {
        for (const frac of [0.26, 0.4, 0.5, 0.6, 0.74]) {
          if (portalCut && frac < 0.45) continue;
          const theta = frac * Math.PI;
          const lat = -Math.cos(theta) * archR;
          const h = Math.sin(theta) * archH;
          const bx = s.pos.x + s.binormal.x * lat + s.normal.x * h;
          const by = s.pos.y + s.binormal.y * lat + s.normal.y * h;
          const bz = s.pos.z + s.binormal.z * lat + s.normal.z * h;
          const icicleLen = 2.4 + ((i + Math.round(frac * 10)) % 3) * 0.9;
          // Hang inward/downward toward cavern center
          const tipX = bx - s.normal.x * icicleLen - s.binormal.x * (lat * 0.08);
          const tipY = by - s.normal.y * icicleLen;
          const tipZ = bz - s.normal.z * icicleLen - s.binormal.z * (lat * 0.08);
          appendIcicleToBuffer(cavBuf, tipX, tipY, tipZ, bx, by + 0.3, bz, 0.52, 5);
        }
      }

      // Faceted glowing ice rib arches every 5 cavern samples
      if (i % 5 === 0) {
        const ribSegs = 8;
        for (let r = 0; r < ribSegs; r++) {
          if (portalCut && r < Math.floor(ribSegs * 0.45)) continue;
          const th0 = (r / ribSegs) * Math.PI;
          const th1 = ((r + 1) / ribSegs) * Math.PI;
          const x0 = s.pos.x - s.binormal.x * Math.cos(th0) * (archR - 0.3) + s.normal.x * Math.sin(th0) * (archH - 0.3);
          const y0 = s.pos.y - s.binormal.y * Math.cos(th0) * (archR - 0.3) + s.normal.y * Math.sin(th0) * (archH - 0.3);
          const z0 = s.pos.z - s.binormal.z * Math.cos(th0) * (archR - 0.3) + s.normal.z * Math.sin(th0) * (archH - 0.3);
          const x1 = s.pos.x - s.binormal.x * Math.cos(th1) * (archR - 0.3) + s.normal.x * Math.sin(th1) * (archH - 0.3);
          const y1 = s.pos.y - s.binormal.y * Math.cos(th1) * (archR - 0.3) + s.normal.y * Math.sin(th1) * (archH - 0.3);
          const z1 = s.pos.z - s.binormal.z * Math.cos(th1) * (archR - 0.3) + s.normal.z * Math.sin(th1) * (archH - 0.3);
          appendBeamBetween(cavBuf, x0, y0, z0, x1, y1, z1, 0.8, 0.95);
        }
      }
    }

    const cavMesh = createCustomMesh('gpAuroraCavernVault', cavBuf, scene);
    cavMesh.material = mats.iceCavern;
    cavMesh.parent = root;
    cavMesh.isPickable = false;
    meshes.push(cavMesh);
  }

  // 7. Candy-Cane Start Gantry & Star Arch
  const gantryNode = new TransformNode('gpStartGantry', scene);
  gantryNode.parent = root;
  const gantrySpan = s0.width + 4.5;

  for (const side of [-1, 1]) {
    const col = MeshBuilder.CreateCylinder(`startCol_${side}`, { diameter: 1.6, height: 12, tessellation: 12 }, scene);
    col.position = new Vector3(
      s0.pos.x + s0.binormal.x * side * (gantrySpan * 0.5),
      s0.pos.y + 6,
      s0.pos.z + s0.binormal.z * side * (gantrySpan * 0.5)
    );
    col.material = mats.candyCurb;
    col.parent = gantryNode;
    meshes.push(col);
  }
  const banner = MeshBuilder.CreateBox('startBanner', { width: gantrySpan + 2, height: 2.8, depth: 1.6 }, scene);
  banner.position = new Vector3(s0.pos.x, s0.pos.y + 11.2, s0.pos.z);
  banner.rotation.y = s0.yaw;
  banner.material = mats.festiveTrim;
  banner.parent = gantryNode;
  meshes.push(banner);

  const gantryStar = MeshBuilder.CreateSphere('startGantryStar', { diameter: 3.4, segments: 4 }, scene);
  gantryStar.scaling.set(1.2, 1.35, 0.55);
  gantryStar.position = new Vector3(s0.pos.x, s0.pos.y + 14.2, s0.pos.z);
  gantryStar.material = mats.goldGlow;
  gantryStar.parent = gantryNode;
  meshes.push(gantryStar);

  // Star Arch over Starlight Mega-Ramp crest (only if circuit includes a starlight ramp)
  const rampCrestSamples = samples.filter((s) => s.zone === 'starlight-ramp-crest' || s.zone === 'starlight-ramp');
  if (rampCrestSamples.length > 0) {
    let rampSample = rampCrestSamples[0];
    for (let i = 1; i < rampCrestSamples.length; i++) {
      if (rampCrestSamples[i].pos.y > rampSample.pos.y) rampSample = rampCrestSamples[i];
    }
    const archSpan = rampSample.width + 5;
    for (const side of [-1, 1]) {
      const pillar = MeshBuilder.CreateCylinder(`starArchPillar_${side}`, { diameter: 1.4, height: 11, tessellation: 10 }, scene);
      pillar.position = new Vector3(
        rampSample.pos.x + rampSample.binormal.x * side * (archSpan * 0.5),
        rampSample.pos.y + 5.5,
        rampSample.pos.z + rampSample.binormal.z * side * (archSpan * 0.5)
      );
      pillar.material = mats.goldGlow;
      pillar.parent = root;
      meshes.push(pillar);
    }
    const starBeam = MeshBuilder.CreateBox('starArchBeam', { width: archSpan + 2, height: 1.5, depth: 1.4 }, scene);
    starBeam.position = new Vector3(rampSample.pos.x, rampSample.pos.y + 11.2, rampSample.pos.z);
    starBeam.rotation.y = rampSample.yaw;
    starBeam.material = mats.goldGlow;
    starBeam.parent = root;
    meshes.push(starBeam);
  }

  // 8. Boost pads are rendered & triggered directly by InteractablesManager (BUG-14: no static non-functional flat cyan slabs)
}

/**
 * Build an octagonal flat or sloped ring buffer around (0, 0) in XZ.
 */
function appendOctagonRing(buf, innerR, outerR, yInner, yOuter, sides = 8, subdivsPerSide = 4, uvScale = 0.06, skipCardinalCenters = false, flipWinding = false) {
  const totalCols = sides * subdivsPerSide;
  const base = buf.positions.length / 3;
  const angleOffset = Math.PI / sides; // flat faces on N/S/E/W

  for (let i = 0; i <= totalCols; i++) {
    const seg = Math.floor(i / subdivsPerSide) % sides;
    const localU = (i % subdivsPerSide) / subdivsPerSide;
    const a0 = seg * ((Math.PI * 2) / sides) + angleOffset;
    const a1 = ((seg + 1) % sides) * ((Math.PI * 2) / sides) + angleOffset;

    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);

    const ux = c0 + (c1 - c0) * localU;
    const uz = s0 + (s1 - s0) * localU;

    const ix = ux * innerR;
    const iz = uz * innerR;
    const ox = ux * outerR;
    const oz = uz * outerR;

    const dr = outerR - innerR;
    const dy = yOuter - yInner;
    const slopeLen = Math.hypot(dr, dy) || 1;
    const ny = dr / slopeLen;
    const nr = -dy / slopeLen;

    const nSign = flipWinding ? -1 : 1;
    buf.positions.push(ix, yInner, iz, ox, yOuter, oz);
    buf.normals.push(ux * nr * nSign, ny * nSign, uz * nr * nSign, ux * nr * nSign, ny * nSign, uz * nr * nSign);
    buf.uvs.push(i * 0.4, 0, i * 0.4, dr * uvScale);
  }

  for (let i = 0; i < totalCols; i++) {
    if (skipCardinalCenters) {
      const seg = Math.floor(i / subdivsPerSide);
      const sub = i % subdivsPerSide;
      const isCardinalSide = seg === 1 || seg === 3 || seg === 5 || seg === 7;
      if (isCardinalSide && (sub === 1 || sub === 2)) {
        continue;
      }
    }
    const a = base + i * 2;
    const b = base + (i + 1) * 2;
    const c = b + 1;
    const d = a + 1;
    if (flipWinding) {
      buf.indices.push(a, c, b, a, d, c);
    } else {
      buf.indices.push(a, b, c, a, c, d);
    }
  }
}

function buildArenaMeshes(scene, arenaDef, mats, root, colliders, meshes, options = {}) {
  const { tiers, wallBankDeg, wallHeight, ramps, boostPads } = arenaDef;
  const openWorld = Boolean(options.openWorld);

  // 1. Lower BLACK_ICE Rink (Y = 0)
  const lowerBuf = createBuffer();
  appendOctagonRing(lowerBuf, 15.5, tiers.lowerRink.outerRadius + 0.5, tiers.lowerRink.y, tiers.lowerRink.y, 8, 4, 0.08);
  const lowerMesh = createCustomMesh('arenaLowerRink', lowerBuf, scene);
  lowerMesh.material = mats.blackIce;
  lowerMesh.receiveShadows = true;
  lowerMesh.parent = root;
  const lowerAgg = attachStaticMeshCollider(lowerMesh, SURFACE_IDS.BLACK_ICE, 'arena-lower-rink', scene, {
    friction: 0.04,
    restitution: 0.05,
  });
  if (lowerAgg) colliders.push(lowerAgg);
  meshes.push(lowerMesh);

  // 2. Central Tree Turntable (Y = +2.5m) + smooth apron ramp down to Y = 0
  const ttBuf = createBuffer();
  appendOctagonRing(ttBuf, tiers.centralTurntable.innerRadius, tiers.centralTurntable.outerRadius, tiers.centralTurntable.y, tiers.centralTurntable.y, 24, 1, 0.1);
  appendOctagonRing(ttBuf, tiers.centralTurntable.outerRadius, tiers.centralTurntable.apronOuterRadius, tiers.centralTurntable.y, tiers.lowerRink.y, 24, 1, 0.1);
  const ttMesh = createCustomMesh('arenaCentralTurntable', ttBuf, scene);
  ttMesh.material = mats.cobblestone;
  ttMesh.receiveShadows = true;
  ttMesh.parent = root;
  const ttAgg = attachStaticMeshCollider(ttMesh, SURFACE_IDS.ASPHALT, 'arena-turntable', scene);
  if (ttAgg) colliders.push(ttAgg);
  meshes.push(ttMesh);

  // 2b. Glowing Central Turntable Trim Ring
  const turntableTrimRing = MeshBuilder.CreateTorus('arenaTurntableTrimRing', {
    diameter: tiers.centralTurntable.outerRadius * 2,
    thickness: 0.52,
    tessellation: 48,
  }, scene);
  turntableTrimRing.position = new Vector3(0, tiers.centralTurntable.y + 0.06, 0);
  turntableTrimRing.material = mats.goldGlow;
  turntableTrimRing.parent = root;
  turntableTrimRing.isPickable = false;
  meshes.push(turntableTrimRing);

  // 3. Mid Snow-Cobblestone Ring (Y = +1.2m) + beveled transition from Lower Rink (Y = 0)
  const midBuf = createBuffer();
  appendOctagonRing(midBuf, tiers.lowerRink.outerRadius - 2.5, tiers.lowerRink.outerRadius + 1.5, tiers.lowerRink.y, tiers.midRing.y, 8, 4, 0.07);
  appendOctagonRing(midBuf, tiers.lowerRink.outerRadius + 1.5, tiers.midRing.outerRadius, tiers.midRing.y, tiers.midRing.y, 8, 4, 0.06);
  const midMesh = createCustomMesh('arenaMidRing', midBuf, scene);
  midMesh.material = mats.cobblestone;
  midMesh.receiveShadows = true;
  midMesh.parent = root;
  const midAgg = attachStaticMeshCollider(midMesh, SURFACE_IDS.SNOW_DUSTED, 'arena-mid-ring', scene);
  if (midAgg) colliders.push(midAgg);
  meshes.push(midMesh);

  // 4. Solid 3D closed Candy-Cane Perimeter Walls (inward wall + top cap + back wall; cardinal gateways open in Explore)
  const wallBuf = createBuffer();
  const wallInnerR = tiers.midRing.outerRadius - 0.55;
  const wallOuterR = tiers.midRing.outerRadius + 1.25;
  const wallBottomY = tiers.midRing.y - 4.2;
  const wallTopY = tiers.midRing.y + wallHeight;
  appendOctagonRing(wallBuf, wallInnerR, wallInnerR, wallBottomY, wallTopY, 8, 4, 0.14, openWorld, false);
  appendOctagonRing(wallBuf, wallInnerR, wallOuterR, wallTopY, wallTopY, 8, 4, 0.14, openWorld, false);
  appendOctagonRing(wallBuf, wallOuterR, wallOuterR, wallBottomY, wallTopY, 8, 4, 0.14, openWorld, true);
  const wallMesh = createCustomMesh('arenaBankedWalls', wallBuf, scene);
  wallMesh.material = mats.guardrail;
  wallMesh.receiveShadows = true;
  wallMesh.parent = root;
  const wallAgg = attachStaticMeshCollider(wallMesh, SURFACE_IDS.RUMBLE_CURB, 'arena-wall', scene, {
    friction: 0.01,
    restitution: 0.04,
  });
  if (wallAgg) colliders.push(wallAgg);
  meshes.push(wallMesh);

  if (openWorld) {
    // Frame the 4 cardinal Colosseum entrances with Golden Festive Gateway Pillars (wide +-12.4m clear corridor)
    const gateBuf = createBuffer();
    const gateAngles = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];
    const gateR = (tiers.midRing.outerRadius - 0.55) * Math.cos(Math.PI / 8);
    for (let g = 0; g < gateAngles.length; g++) {
      const a = gateAngles[g];
      const gx = Math.cos(a) * gateR;
      const gz = Math.sin(a) * gateR;
      const tx = -Math.sin(a);
      const tz = Math.cos(a);
      for (const s of [-1, 1]) {
        appendBoxToBuffer(gateBuf, gx + tx * s * 12.4, 5.2, gz + tz * s * 12.4, 2.0, 12.8, 2.0, a);
      }
      appendBoxToBuffer(gateBuf, gx, 11.4, gz, 2.2, 1.5, 27.0, a);
    }
    const gateMesh = createCustomMesh('arenaOpenGateways', gateBuf, scene);
    gateMesh.material = mats.goldGlow;
    gateMesh.isPickable = false;
    gateMesh.parent = root;
    meshes.push(gateMesh);
  }

  // 5. 4 Corner Gift Decks (Y = +6.5m) + support pillars + solid Launch Ramp support abutments (BUG-04)
  const deckBuf = createBuffer();
  for (const deck of tiers.cornerGiftDecks) {
    appendBoxToBuffer(deckBuf, deck.x, deck.y - 0.4, deck.z, deck.width, 0.8, deck.depth, deck.yaw);
    appendBoxToBuffer(deckBuf, deck.x, (deck.y - 0.8 + tiers.midRing.y) * 0.5, deck.z, 5.5, deck.y - tiers.midRing.y - 0.8, 5.5, deck.yaw);
  }
  for (const r of ramps) {
    const dx = r.end.x - r.start.x;
    const dz = r.end.z - r.start.z;
    const suppX = r.start.x + dx * 0.82;
    const suppZ = r.start.z + dz * 0.82;
    const supportDepth = r.length * 0.28;
    // Fit the whole support under the uphill surface, including its downhill edge.
    const topY = sampleArenaRampHeight(r, 0.82 - supportDepth / (2 * r.length));
    const suppH = topY - tiers.midRing.y - 0.18;
    appendBoxToBuffer(
      deckBuf,
      suppX,
      tiers.midRing.y + suppH * 0.5,
      suppZ,
      Math.max(2.5, r.width - 0.8),
      suppH,
      supportDepth,
      Math.atan2(dx, dz)
    );
  }
  const deckMesh = createCustomMesh('arenaCornerGiftDecks', deckBuf, scene);
  deckMesh.material = mats.bridgeTimber;
  deckMesh.receiveShadows = true;
  deckMesh.parent = root;
  const deckAgg = attachStaticMeshCollider(deckMesh, SURFACE_IDS.BRIDGE_TIMBER, 'arena-gift-deck', scene);
  if (deckAgg) colliders.push(deckAgg);
  meshes.push(deckMesh);

  // 6. 8 Launch Ramps connecting Mid Ring (Y = 1.2m) up to Corner Gift Decks (Y = 6.5m)
  const rampBuf = createBuffer();
  for (const r of ramps) {
    const dx = r.end.x - r.start.x;
    const dz = r.end.z - r.start.z;
    const ux = dx / r.length;
    const uz = dz / r.length;
    const segments = 20;
    const samples = Array.from({ length: segments + 1 }, (_, i) => {
      const t = i / segments;
      const before = Math.max(0, t - 1 / segments);
      const after = Math.min(1, t + 1 / segments);
      const rise = sampleArenaRampHeight(r, after) - sampleArenaRampHeight(r, before);
      const run = (after - before) * r.length;
      const len = Math.hypot(rise, run);
      return {
        pos: { x: r.start.x + dx * t, y: sampleArenaRampHeight(r, t), z: r.start.z + dz * t },
        normal: { x: -ux * rise / len, y: run / len, z: -uz * rise / len },
        binormal: { x: uz, y: 0, z: -ux },
        halfWidth: r.width * 0.5,
      };
    });
    appendRibbonRange(rampBuf, samples, 0, segments, false, {
      latLeftFn: (s) => -s.halfWidth,
      latRightFn: (s) => s.halfWidth,
      vScale: 0.16,
    });
  }
  const rampMesh = createCustomMesh('arenaLaunchRamps', rampBuf, scene);
  rampMesh.material = mats.bridgeTimber;
  rampMesh.receiveShadows = true;
  rampMesh.parent = root;
  const rampAgg = attachStaticMeshCollider(rampMesh, SURFACE_IDS.BRIDGE_TIMBER, 'arena-ramp', scene);
  if (rampAgg) colliders.push(rampAgg);
  meshes.push(rampMesh);

  // 7. Arena Boost Pads are rendered & triggered directly by InteractablesManager (BUG-14)

  // 8. Snowglobe Glass Ring + Rim Beacon Spotlight Pylons
  const glassRing = MeshBuilder.CreateTorus('snowglobeGlassRing', {
    diameter: arenaDef.domeRadius * 2,
    thickness: 2.2,
    tessellation: 32,
  }, scene);
  glassRing.position = new Vector3(0, wallHeight + 1.5, 0);
  glassRing.material = mats.glassDome;
  glassRing.parent = root;
  glassRing.isPickable = false;
  meshes.push(glassRing);

  const domeUpper = MeshBuilder.CreateSphere('snowglobeDomeShell', {
    diameter: arenaDef.domeRadius * 2,
    segments: 16,
    slice: 0.42,
  }, scene);
  domeUpper.position = new Vector3(0, wallHeight + 1.5, 0);
  domeUpper.material = mats.glassDome;
  domeUpper.parent = root;
  domeUpper.isPickable = false;
  meshes.push(domeUpper);

  const pylonBuf = createBuffer();
  const beaconBuf = createBuffer();
  const rimR = arenaDef.domeRadius - 1.2;
  const baseRinkY = tiers.midRing.y + wallHeight;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const px = Math.cos(a) * rimR;
    const pz = Math.sin(a) * rimR;
    const yaw = Math.atan2(-px, -pz);
    const pylonH = 7.5;
    appendBoxToBuffer(pylonBuf, px, baseRinkY + pylonH * 0.5 - 1.2, pz, 1.9, pylonH, 1.9, yaw);
    // Glowing spotlight beacon emitter head + angled inward spotlight beam fin
    appendPaletteBoxToBuffer(beaconBuf, px, baseRinkY + pylonH - 0.6, pz, 2.3, 1.4, 2.3, yaw, i % 2 === 0 ? 3 : 1, 0);
    const beamX = Math.cos(a) * (rimR - 7.5);
    const beamZ = Math.sin(a) * (rimR - 7.5);
    appendPaletteBoxToBuffer(beaconBuf, beamX, baseRinkY + pylonH + 4.5, beamZ, 1.2, 16.0, 0.3, yaw, 7, -0.58);
  }
  const pylonMesh = createCustomMesh('arenaRimPylons', pylonBuf, scene);
  pylonMesh.material = mats.lampPost;
  pylonMesh.parent = root;
  pylonMesh.isPickable = false;
  meshes.push(pylonMesh);

  const beaconMesh = createCustomMesh('arenaRimBeacons', beaconBuf, scene);
  beaconMesh.material = mats.paletteGlow;
  beaconMesh.parent = root;
  beaconMesh.isPickable = false;
  meshes.push(beaconMesh);
}

function writeThinMatrix(buf, index, tx, ty, tz, yaw = 0, sx = 1, sy = 1, sz = sx) {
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

function buildGiantChristmasTree(scene, mats, root, colliders, meshes) {
  const treeNode = new TransformNode('giantChristmasTree90m', scene);
  treeNode.position = new Vector3(0, 2.5, 0);
  treeNode.parent = root;

  // Trunk (radius 4.2m, height 16m)
  const trunk = MeshBuilder.CreateCylinder('giantTreeTrunk', {
    diameterTop: 5.5,
    diameterBottom: 8.4,
    height: 16,
    tessellation: 12,
  }, scene);
  trunk.position.y = 8;
  trunk.material = mats.treeTrunk;
  trunk.parent = treeNode;
  if (scene.isPhysicsEnabled?.()) {
    colliders.push(new PhysicsAggregate(trunk, PhysicsShapeType.CYLINDER, { mass: 0, friction: 0.2, restitution: 0.2 }, scene));
  }
  trunk.metadata = { surfaceId: SURFACE_IDS.BRIDGE_TIMBER, surfaceZone: 'arena-tree-trunk' };
  meshes.push(trunk);

  // 6 tiered evergreen cones rising to 90m
  const tiers = [
    { y: 24, h: 24, d: 40 },
    { y: 38, h: 22, d: 34 },
    { y: 51, h: 20, d: 28 },
    { y: 63, h: 18, d: 22 },
    { y: 74, h: 16, d: 16 },
    { y: 83, h: 14, d: 10 },
  ];
  tiers.forEach((tier, idx) => {
    const cone = MeshBuilder.CreateCylinder(`giantTreeTier_${idx}`, {
      diameterTop: 0.5,
      diameterBottom: tier.d,
      height: tier.h,
      tessellation: 14,
    }, scene);
    cone.position.y = tier.y;
    cone.material = mats.treeFoliage;
    cone.parent = treeNode;
    cone.isPickable = false;
    meshes.push(cone);
  });

  // Colorful ornament baubles batched via thinInstanceSetBuffer (1 draw call)
  const ornamentPalette = [
    [1.0, 0.14, 0.24, 1.0], // Ruby Red
    [1.0, 0.84, 0.18, 1.0], // Warm Gold
    [0.14, 0.92, 0.44, 1.0], // Emerald
    [0.16, 0.88, 1.0, 1.0], // Frost Cyan
    [0.92, 0.28, 1.0, 1.0], // Magenta
  ];
  const ornamentPlacements = [];
  tiers.forEach((tier, tIdx) => {
    const count = 24 - tIdx * 2;
    const yBottom = tier.y - tier.h * 0.42;
    const yTop = tier.y + tier.h * 0.28;
    for (let i = 0; i < count; i++) {
      const frac = ((i * 0.6180339) % 1);
      const y = yBottom + frac * (yTop - yBottom);
      const slopeFrac = Math.max(0.1, 1 - (y - (tier.y - tier.h * 0.5)) / tier.h);
      const r = tier.d * 0.5 * slopeFrac + 0.55;
      const angle = (i / count) * Math.PI * 2 + tIdx * 0.55;
      const sc = 0.8 + ((i + tIdx) % 3) * 0.22;
      ornamentPlacements.push({
        x: Math.cos(angle) * r,
        y,
        z: Math.sin(angle) * r,
        sc,
        color: ornamentPalette[(i + tIdx) % ornamentPalette.length],
      });
    }
  });
  const ornaments = MeshBuilder.CreateSphere('giantTreeOrnaments', { diameter: 2.1, segments: 8 }, scene);
  ornaments.material = mats.vertexColorGlow;
  ornaments.parent = treeNode;
  ornaments.isPickable = false;
  ornaments.alwaysSelectAsActiveMesh = true;
  const ornMatBuf = new Float32Array(ornamentPlacements.length * 16);
  const ornColBuf = new Float32Array(ornamentPlacements.length * 4);
  for (let i = 0; i < ornamentPlacements.length; i++) {
    const o = ornamentPlacements[i];
    writeThinMatrix(ornMatBuf, i, o.x, o.y, o.z, 0, o.sc, o.sc, o.sc);
    ornColBuf[i * 4 + 0] = o.color[0];
    ornColBuf[i * 4 + 1] = o.color[1];
    ornColBuf[i * 4 + 2] = o.color[2];
    ornColBuf[i * 4 + 3] = o.color[3];
  }
  ornaments.thinInstanceSetBuffer('matrix', ornMatBuf, 16, true);
  ornaments.thinInstanceSetBuffer('color', ornColBuf, 4, true);
  meshes.push(ornaments);

  // Spiraling glowing garland lights (single merged buffer)
  const garlandBuf = createBuffer();
  const garlandSteps = 160;
  const turns = 6.5;
  for (let i = 0; i < garlandSteps; i++) {
    const u = i / garlandSteps;
    const y = 13.5 + u * 73.5;
    // Approximate outer silhouette radius of the 6-tier cone stack
    const r = 20.2 * (1 - u * 0.84) + 0.65;
    const angle = u * Math.PI * 2 * turns;
    const gx = Math.cos(angle) * r;
    const gz = Math.sin(angle) * r;
    const band = [1, 0, 3, 2][i % 4];
    appendPaletteBoxToBuffer(garlandBuf, gx, y, gz, 0.95, 0.95, 0.95, -angle, band, 0.4);
  }
  const garlandMesh = createCustomMesh('giantTreeGarland', garlandBuf, scene);
  garlandMesh.material = mats.paletteGlow;
  garlandMesh.parent = treeNode;
  garlandMesh.isPickable = false;
  meshes.push(garlandMesh);

  // Glowing 6m Golden Star Topper at Y = 90m
  const star = MeshBuilder.CreateSphere('giantTreeStar', { diameter: 8.2, segments: 4 }, scene);
  star.scaling.set(1.15, 1.3, 0.55);
  star.position.y = 91.5;
  star.material = mats.goldGlow;
  star.parent = treeNode;
  star.isPickable = false;
  meshes.push(star);

  return { treeNode, star, ornaments, garlandMesh };
}

function buildFrozenLakeSheet(scene, mats, root, colliders, meshes) {
  // Keep Frozen Lake strictly inside the inner basin (x: [-315, +75], z: [127.5, 322.5]) so its
  // slab edges never slice across the banked Frozen Lake -> Aurora Cavern GP curve (BUG-18).
  const lake = MeshBuilder.CreateBox('frozenLakeIceSheet', {
    width: 390,
    height: 0.8,
    depth: 195,
  }, scene);
  lake.position = new Vector3(-120, -0.35, 225);
  lake.material = mats.blackIce;
  lake.receiveShadows = true;
  lake.parent = root;
  const agg = attachStaticMeshCollider(lake, SURFACE_IDS.BLACK_ICE, 'frozen-lake-basin', scene, {
    friction: 0.03,
    restitution: 0.05,
  });
  if (agg) colliders.push(agg);
  meshes.push(lake);
}

/**
 * Build the persistent 3D meshes and Havok static colliders for both North Pole GP
 * and Snowglobe Colosseum inside one unified 3D world.
 */
function buildConnectorCauseways(scene, mats, root, colliders, meshes, heightAt, trackSpline = null) {
  const bySurface = new Map();
  const archBuf = createBuffer();
  const shoulderBuf = createBuffer();

  for (let r = 0; r < WORLD_CONNECTOR_ROADS.length; r++) {
    const road = WORLD_CONNECTOR_ROADS[r];
    const hw = (road.width ?? 16) * 0.5;
    const nodes = road.nodes.map((nd) => ({ ...nd }));
    if (trackSpline && nodes.length > 0 && road.id !== 'north-lake-causeway') {
      const proj = trackSpline.projectPoint(nodes[0]);
      if (proj && proj.distanceToCenterline <= proj.halfWidth + 12) {
        nodes[0].y = proj.pos.y + (proj.binormal?.y || 0) * (proj.lateralOffset || 0);
      }
    }
    const pts = [];
    for (let n = 0; n < nodes.length - 1; n++) {
      const a = nodes[n];
      const b = nodes[n + 1];
      const steps = 6;
      for (let s = 0; s < steps; s++) {
        const u = s / steps;
        pts.push({
          x: a.x + (b.x - a.x) * u,
          y: a.y + (b.y - a.y) * u,
          z: a.z + (b.z - a.z) * u,
        });
      }
    }
    pts.push({ ...nodes[nodes.length - 1] });

    const samples = pts.map((p, idx) => {
      const prev = pts[Math.max(0, idx - 1)];
      const next = pts[Math.min(pts.length - 1, idx + 1)];
      const dx = next.x - prev.x;
      const dz = next.z - prev.z;
      const len = Math.hypot(dx, dz) || 1;
      const tx = dx / len;
      const tz = dz / len;
      return {
        pos: p,
        tangent: { x: tx, y: 0, z: tz },
        normal: { x: 0, y: 1, z: 0 },
        binormal: { x: tz, y: 0, z: -tx },
        halfWidth: hw,
      };
    });

    let buf = bySurface.get(road.surfaceId);
    if (!buf) {
      buf = createBuffer();
      bySurface.set(road.surfaceId, buf);
    }
    appendRibbonRange(buf, samples, 0, samples.length - 1, false, {
      latLeftFn: (s) => -s.halfWidth,
      latRightFn: (s) => s.halfWidth,
      yOffsetLeft: 0.0,
      yOffsetRight: 0.0,
      uvWidth: 1,
      vScale: 0.06,
    });
    if (heightAt) {
      const shoulderWidth = 11;
      for (const side of [-1, 1]) {
        const edge = () => side * hw;
        const outer = () => side * (hw + shoulderWidth);
        const drop = (s) => {
          const x = s.pos.x + s.binormal.x * outer();
          const z = s.pos.z + s.binormal.z * outer();
          return Math.min(-0.35, heightAt(x, z) - s.pos.y - 0.5);
        };
        appendRibbonRange(shoulderBuf, samples, 0, samples.length - 1, false, {
          latLeftFn: side < 0 ? outer : edge,
          latRightFn: side < 0 ? edge : outer,
          yOffsetLeft: side < 0 ? drop : -0.02,
          yOffsetRight: side < 0 ? -0.02 : drop,
        });
      }
    }

    // Portal archway near the outer GP turn-off so the connector road is unmistakable
    const portalSample = samples[Math.min(2, samples.length - 1)];
    const yaw = Math.atan2(portalSample.tangent.x, portalSample.tangent.z);
    for (const side of [-1, 1]) {
      appendBoxToBuffer(
        archBuf,
        portalSample.pos.x + portalSample.binormal.x * side * (hw + 1.8),
        portalSample.pos.y + 4.4,
        portalSample.pos.z + portalSample.binormal.z * side * (hw + 1.8),
        1.2,
        8.8,
        1.2,
        yaw
      );
    }
    appendBoxToBuffer(archBuf, portalSample.pos.x, portalSample.pos.y + 9.0, portalSample.pos.z, hw * 2 + 5.0, 1.3, 1.3, yaw);
  }

  if (shoulderBuf.positions.length > 0) {
    const mesh = createCustomMesh('worldConnectorSnowShoulders', shoulderBuf, scene);
    mesh.material = mats.snowTerrain;
    mesh.receiveShadows = true;
    mesh.parent = root;
    const agg = attachStaticMeshCollider(mesh, SURFACE_IDS.DEEP_SNOW_OFFROAD, 'world-connector-shoulder', scene);
    if (agg) colliders.push(agg);
    meshes.push(mesh);
  }

  for (const [surfaceId, buf] of bySurface.entries()) {
    const mesh = createCustomMesh(`worldConnector_${surfaceId}`, buf, scene);
    mesh.material = mats.getMaterialForSurface(surfaceId);
    mesh.receiveShadows = true;
    mesh.parent = root;
    const agg = attachStaticMeshCollider(mesh, surfaceId, 'world-connector', scene);
    if (agg) colliders.push(agg);
    meshes.push(mesh);
  }

  if (archBuf.positions.length > 0) {
    const archMesh = createCustomMesh('worldConnectorArches', archBuf, scene);
    archMesh.material = mats.goldGlow;
    archMesh.isPickable = false;
    archMesh.parent = root;
    meshes.push(archMesh);
  }
}

export function buildChristmasMap(scene, trackSpline, arenaDef, options = {}) {
  const mats = getWorldMaterials(scene);
  const root = new TransformNode('christmasWorldMap', scene);
  const meshes = [];
  const colliders = [];

  buildCircuitMeshes(scene, trackSpline, mats, root, colliders, meshes, options);
  buildArenaMeshes(scene, arenaDef, mats, root, colliders, meshes, options);
  const tree = buildGiantChristmasTree(scene, mats, root, colliders, meshes);
  buildFrozenLakeSheet(scene, mats, root, colliders, meshes);
  if (options.openWorld) {
    buildConnectorCauseways(scene, mats, root, colliders, meshes, options.heightAt, trackSpline);
  }

  return {
    root,
    meshes,
    colliders,
    treeStar: tree.star,
    update(dt, elapsed) {
      if (tree.star) {
        tree.star.rotation.y = elapsed * 0.6;
      }
      if (mats.vertexColorGlow?.emissiveColor) {
        const twinkle = 0.42 + 0.18 * Math.sin(elapsed * 3.1);
        mats.vertexColorGlow.emissiveColor.set(twinkle, twinkle, twinkle);
      }
    },
    dispose() {
      for (const agg of colliders) {
        agg.dispose?.();
      }
      for (const m of meshes) {
        m.dispose?.();
      }
      root.dispose?.();
    },
  };
}
