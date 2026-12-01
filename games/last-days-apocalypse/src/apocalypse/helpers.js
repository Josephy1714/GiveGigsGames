/**
 * Shared low-poly mesh helpers for Simple Apocalypse procedural assets.
 */

import {
  Color3, MeshBuilder, StandardMaterial, TransformNode, Vector3,
} from '../../vendor/babylon-lda.js';
import { sampleElevation } from '../env-terrain.js';

const matCache = new Map();

export function solidMat(scene, key, r, g, b, opts = {}) {
  const cacheKey = `${key}_${r}_${g}_${b}_${opts.alpha ?? 1}_${opts.spec ?? 0.04}`;
  if (matCache.has(cacheKey)) return matCache.get(cacheKey);
  const m = new StandardMaterial(`apoc_${cacheKey}`, scene);
  m.diffuseColor = new Color3(r, g, b);
  m.specularColor = new Color3(opts.spec ?? 0.04, opts.spec ?? 0.04, opts.spec ?? 0.04);
  if (opts.alpha != null) m.alpha = opts.alpha;
  if (opts.emissive) m.emissiveColor = opts.emissive;
  matCache.set(cacheKey, m);
  return m;
}

export function rootAt(scene, name, x, z, yaw = 0) {
  const root = new TransformNode(name, scene);
  root.position = new Vector3(x, sampleElevation(x, z), z);
  root.rotation.y = yaw;
  return root;
}

export function addBox(parent, scene, name, w, h, d, lx, ly, lz, material) {
  const m = MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
  m.parent = parent;
  m.position.set(lx, ly, lz);
  m.material = material;
  return m;
}

export function addCyl(parent, scene, name, height, diameter, lx, ly, lz, material, tess = 8) {
  const m = MeshBuilder.CreateCylinder(name, { height, diameter, tessellation: tess }, scene);
  m.parent = parent;
  m.position.set(lx, ly, lz);
  m.material = material;
  return m;
}

export function addSphere(parent, scene, name, diameter, lx, ly, lz, material, segments = 6) {
  const m = MeshBuilder.CreateSphere(name, { diameter, segments }, scene);
  m.parent = parent;
  m.position.set(lx, ly, lz);
  m.material = material;
  return m;
}

export function addWheel(parent, scene, name, lx, ly, lz, diameter, material, width = 0.28, tess = 12) {
  const w = addCyl(parent, scene, name, width, diameter, lx, ly, lz, material, tess);
  w.rotation.z = Math.PI / 2;
  return w;
}

export function addWheels(parent, scene, id, positions, diameter, material, width = 0.28, tess = 12) {
  return positions.map(([lx, ly, lz], i) =>
    addWheel(parent, scene, `${id}_w${i}`, lx, ly, lz, diameter, material, width, tess));
}

/** Tire + rim disc + hub + lug nuts (returns mesh array). */
export function addRimWheel(
  parent, scene, name, lx, ly, lz, diameter, tireMat, rimMat, hubMat,
  width = 0.28, tess = 14,
) {
  const out = [];
  out.push(addWheel(parent, scene, `${name}_t`, lx, ly, lz, diameter, tireMat, width, tess));
  const rimD = diameter * 0.62;
  const rimW = width * 0.55;
  const rim = addCyl(parent, scene, `${name}_r`, rimW, rimD, lx, ly, lz, rimMat, tess);
  rim.rotation.z = Math.PI / 2;
  out.push(rim);
  const hubD = rimD * 0.38;
  const hub = addCyl(parent, scene, `${name}_h`, rimW * 1.1, hubD, lx, ly, lz, hubMat, tess);
  hub.rotation.z = Math.PI / 2;
  out.push(hub);
  const lugN = 5;
  const lugR = hubD * 0.32;
  for (let i = 0; i < lugN; i++) {
    const a = (i / lugN) * Math.PI * 2;
    const ox = lx;
    const oy = ly + Math.cos(a) * lugR;
    const oz = lz + Math.sin(a) * lugR;
    out.push(addBox(parent, scene, `${name}_lug${i}`, 0.06, 0.06, 0.04, ox, oy, oz, hubMat));
  }
  return out;
}

export function addBumper(parent, scene, name, w, lx, ly, lz, mat, h = 0.2, d = 0.24) {
  return addBox(parent, scene, name, w, h, d, lx, ly, lz, mat);
}

export function addMirror(parent, scene, name, lx, ly, lz, mat, glassMat, side = 1) {
  const out = [];
  out.push(addBox(parent, scene, `${name}_arm`, 0.08, 0.06, 0.22, lx, ly + 0.02 * side, lz - 0.08, mat));
  out.push(addBox(parent, scene, `${name}_gl`, 0.14, 0.1, 0.06, lx + 0.04 * side, ly + 0.06 * side, lz, glassMat));
  return out;
}

/** Door lines, hood crease, trunk gap — thin inset boxes. */
export function addPanelSeams(parent, scene, idPrefix, meshes, bodyW, bodyH, bodyD, bodyY, bodyZ, seamMat) {
  const hw = bodyW / 2;
  const inset = 0.02;
  meshes.push(addBox(parent, scene, `${idPrefix}_hood`, bodyW - 0.12, 0.03, bodyD * 0.38, 0, bodyY + bodyH * 0.45, bodyZ + bodyD * 0.28, seamMat));
  meshes.push(addBox(parent, scene, `${idPrefix}_trnk`, bodyW - 0.1, 0.025, 0.04, 0, bodyY + bodyH * 0.42, bodyZ - bodyD * 0.42, seamMat));
  meshes.push(addBox(parent, scene, `${idPrefix}_dL`, inset, bodyH * 0.72, bodyD * 0.22, -hw + 0.04, bodyY + bodyH * 0.08, bodyZ + bodyD * 0.05, seamMat));
  meshes.push(addBox(parent, scene, `${idPrefix}_dR`, inset, bodyH * 0.72, bodyD * 0.22, hw - 0.04, bodyY + bodyH * 0.08, bodyZ + bodyD * 0.05, seamMat));
  meshes.push(addBox(parent, scene, `${idPrefix}_dL2`, inset, bodyH * 0.68, bodyD * 0.2, -hw + 0.04, bodyY + bodyH * 0.06, bodyZ - bodyD * 0.18, seamMat));
  meshes.push(addBox(parent, scene, `${idPrefix}_dR2`, inset, bodyH * 0.68, bodyD * 0.2, hw - 0.04, bodyY + bodyH * 0.06, bodyZ - bodyD * 0.18, seamMat));
}

/** Flat ground plaque under showcase items so they read on grass. */
export function addPlaque(parent, scene, name, w, d, material) {
  return addBox(parent, scene, name, w, 0.05, d, 0, 0.025, 0, material);
}

export function rgb(hex) {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255,
  ];
}
