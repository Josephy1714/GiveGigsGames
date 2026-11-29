// GraveGain3dD: Realistic PBR human materials + procedural detail grafts.
// Upgrades the box-built avatar/civilians/cops with:
//  - Real BABYLON.PBRMaterial skin (subsurface-style translucency, pore bump,
//    procedural albedo with pores/blotches) in 5 skin tones.
//  - PBR eyes: sclera + iris (procedural radial-fiber texture) + glossy pupil
//    + corneal glint, plus nose/lips/ears for the player.
//  - PBR hair with procedural strand texture (shared helper also used by the
//    gender clinic), grafted per-rig in several styles/colors.
//  - PBR fabric clothing (procedural weave albedo + bump, sheen where
//    supported) replacing every shared cloth material in place.
//  - Hands + shoes grafted onto every rig's limb pivots.
// All textures are canvas-procedural (DynamicTexture): zero image files, the
// game stays fully offline-friendly. If the vendor bundle ever lacks
// PBRMaterial/DynamicTexture, the pass falls back to tuned StandardMaterials
// so the game never breaks.
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';

const PBR_OK = typeof BABYLON.PBRMaterial === 'function'
  && typeof BABYLON.DynamicTexture === 'function';

export const SKIN_TONES = [
  { id: 'porcelain', base: [0.93, 0.78, 0.68], deep: [0.78, 0.58, 0.47] },
  { id: 'sand', base: [0.82, 0.62, 0.48], deep: [0.66, 0.45, 0.33] },
  { id: 'bronze', base: [0.66, 0.46, 0.34], deep: [0.50, 0.32, 0.22] },
  { id: 'umber', base: [0.48, 0.32, 0.23], deep: [0.34, 0.21, 0.14] },
  { id: 'espresso', base: [0.32, 0.21, 0.15], deep: [0.21, 0.13, 0.09] },
];

export const HAIR_COLORS = {
  noir: [0.10, 0.08, 0.07],
  brown: [0.25, 0.14, 0.08],
  blonde: [0.72, 0.54, 0.29],
  red: [0.55, 0.20, 0.10],
  grey: [0.60, 0.60, 0.63],
  pink: [0.85, 0.44, 0.60],
};

const IRIS_COLORS = [
  { id: 'hazel', base: [0.42, 0.28, 0.14], ring: [0.30, 0.18, 0.08] },
  { id: 'green', base: [0.25, 0.45, 0.28], ring: [0.12, 0.28, 0.16] },
  { id: 'blue', base: [0.25, 0.45, 0.60], ring: [0.12, 0.28, 0.42] },
];

const texCache = new Map();
const matCache = new Map();
const srcCache = new Map();
let humanQualityTier = 0;

export function setHumanQualityTier(tier) {
  humanQualityTier = Math.max(0, tier | 0);
  for (const m of matCache.values()) {
    if (m?.sclera) {
      retunePbrForTier(m.sclera, humanQualityTier);
      retunePbrForTier(m.iris, humanQualityTier);
      retunePbrForTier(m.pupil, humanQualityTier);
    } else {
      retunePbrForTier(m, humanQualityTier);
    }
  }
}

export function getHumanQualityTier() {
  return humanQualityTier;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const css = (rgb, a = 1) => `rgba(${(rgb[0] * 255) | 0},${(rgb[1] * 255) | 0},${(rgb[2] * 255) | 0},${a})`;

function canvasTexture(scene, name, w, h, paint, alpha = false) {
  if (texCache.has(name)) return texCache.get(name);
  const tex = new BABYLON.DynamicTexture(name, { width: w, height: h }, scene, true);
  const ctx = tex.getContext();
  paint(ctx, w, h);
  tex.update();
  tex.hasAlpha = alpha;
  texCache.set(name, tex);
  return tex;
}

function paintSkin(ctx, w, h, tone, seed) {
  const rnd = mulberry32(seed);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, css(tone.base));
  g.addColorStop(1, css(tone.deep));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Soft blotches (undertone variation).
  for (let i = 0; i < 26; i++) {
    const x = rnd() * w; const y = rnd() * h; const r = 8 + rnd() * 26;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    const warm = rnd() > 0.5;
    rg.addColorStop(0, warm ? 'rgba(190,90,70,0.07)' : 'rgba(120,70,90,0.06)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Pores + fine speckle.
  for (let i = 0; i < 1400; i++) {
    const x = rnd() * w; const y = rnd() * h; const r = 0.4 + rnd() * 1.1;
    ctx.fillStyle = rnd() > 0.45 ? 'rgba(60,30,20,0.10)' : 'rgba(255,235,220,0.08)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.2832);
    ctx.fill();
  }
}

function paintPoreBump(ctx, w, h, seed) {
  const rnd = mulberry32(seed);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    const x = rnd() * w; const y = rnd() * h; const r = 0.5 + rnd() * 1.4;
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(40,40,40,0.55)' : 'rgba(200,200,200,0.4)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.2832);
    ctx.fill();
  }
}

function paintIris(ctx, w, h, iris) {
  const rnd = mulberry32(iris.base[0] * 1e6 | 0);
  const cx = w / 2; const cy = h / 2; const R = w / 2;
  ctx.clearRect(0, 0, w, h);
  // Limbal ring.
  ctx.fillStyle = css(iris.ring);
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, 6.2832);
  ctx.fill();
  // Radial fibers.
  for (let i = 0; i < 220; i++) {
    const a = rnd() * 6.2832;
    const r0 = R * (0.30 + rnd() * 0.12);
    const r1 = R * (0.92 + rnd() * 0.06);
    const light = rnd() > 0.5;
    ctx.strokeStyle = light ? css(iris.base, 0.75) : css(iris.ring, 0.8);
    ctx.lineWidth = 0.8 + rnd() * 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }
  // Collarette ring.
  ctx.strokeStyle = css(iris.base, 0.9);
  ctx.lineWidth = R * 0.07;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.38, 0, 6.2832);
  ctx.stroke();
}

function paintStrands(ctx, w, h, color, seed) {
  const rnd = mulberry32(seed);
  ctx.fillStyle = css(color);
  ctx.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 2) {
    const l = (rnd() - 0.5) * 0.22;
    ctx.fillStyle = l > 0
      ? `rgba(255,240,220,${l})`
      : `rgba(0,0,0,${-l * 1.4})`;
    ctx.fillRect(x, 0, 1 + ((rnd() * 2) | 0), h);
  }
  // A few flyaway highlights.
  for (let i = 0; i < 40; i++) {
    const x = rnd() * w;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(x, rnd() * h * 0.4, 1, h * (0.3 + rnd() * 0.5));
  }
}

function paintLeather(ctx, w, h, seed) {
  const rnd = mulberry32(seed);
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#1a1a1f');
  g.addColorStop(1, '#0b0b0d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) {
    const y = (i / 160) * h;
    ctx.strokeStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 0.6 + rnd() * 0.8;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + (rnd() - 0.5) * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 300; i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1);
  }
}

function paintWeave(ctx, w, h, color, seed) {
  const rnd = mulberry32(seed);
  const dark = color.map((c) => c * 0.82);
  const light = color.map((c) => Math.min(1, c * 1.12 + 0.03));
  const cell = 4;
  for (let y = 0; y < h; y += cell) {
    for (let x = 0; x < w; x += cell) {
      ctx.fillStyle = ((x + y) / cell) % 2 === 0 ? css(dark) : css(light);
      ctx.fillRect(x, y, cell, cell);
    }
  }
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(rnd() * w, rnd() * h, 2, 2);
  }
}

// --- PBR material factories (cached per scene) -------------------------------

function retunePbrForTier(m, tier = humanQualityTier) {
  if (!m || m.getClassName?.() !== 'PBRMaterial') return m;
  try {
    m.maxSimultaneousLights = tier >= 2 ? 2 : 4;
    if (m.bumpTexture && typeof m.bumpTexture.level === 'number') {
      const base = m.metadata?.bumpBase ?? m.bumpTexture.level;
      m.bumpTexture.level = base * (tier >= 2 ? 0.72 : 1);
    }
    if (tier >= 3 && m.clearCoat && typeof m.clearCoat === 'object') {
      m.clearCoat.isEnabled = false;
    }
    if (tier >= 3 && m.anisotropy && typeof m.anisotropy === 'object') {
      m.anisotropy.isEnabled = false;
    }
    if (tier >= 3 && m.subSurface && typeof m.subSurface === 'object') {
      m.subSurface.isTranslucencyEnabled = false;
    }
  } catch { /* headless */ }
  return m;
}

function pbr(scene, name) {
  const m = new BABYLON.PBRMaterial(name, scene);
  m.metallic = 0;
  try { m.environmentIntensity = 0.85; } catch { /* optional */ }
  retunePbrForTier(m);
  return m;
}

function withClearCoat(m, intensity, roughness = 0.25) {
  if (m.clearCoat && typeof m.clearCoat === 'object') {
    m.clearCoat.isEnabled = true;
    m.clearCoat.intensity = intensity;
    m.clearCoat.roughness = roughness;
  }
  return m;
}

function withSubSurface(m, intensity = 0.4, tint = [0.55, 0.16, 0.10]) {
  if (m.subSurface && typeof m.subSurface === 'object') {
    m.subSurface.isTranslucencyEnabled = true;
    m.subSurface.translucencyIntensity = intensity;
    if (m.subSurface.tintColor?.set) m.subSurface.tintColor.set(...tint);
  }
  return m;
}

export function getSkinMaterial(scene, toneIdx = 2) {
  const tone = SKIN_TONES[toneIdx % SKIN_TONES.length];
  const key = 'real-skin-' + tone.id;
  if (matCache.has(key)) return matCache.get(key);
  const m = pbr(scene, key);
  m.albedoTexture = canvasTexture(scene, key + '-albedo', 256, 256,
    (c, w, h) => paintSkin(c, w, h, tone, 1000 + toneIdx));
  m.bumpTexture = canvasTexture(scene, key + '-bump', 128, 128,
    (c, w, h) => paintPoreBump(c, w, h, 2000 + toneIdx));
  m.bumpTexture.level = 0.35;
  m.metadata = { ...(m.metadata || {}), bumpBase: 0.35 };
  m.roughness = 0.52;
  try {
    if (typeof m.microSurface === 'number') m.microSurface = 0.42;
    if (typeof m.indexOfRefraction === 'number') m.indexOfRefraction = 1.4;
  } catch { /* optional PBR fields */ }
  m.emissiveColor = new BABYLON.Color3(0.05, 0.022, 0.014);
  withSubSurface(m, 0.38);
  matCache.set(key, m);
  return m;
}

export function getEyeMaterials(scene, irisIdx = 0) {
  const iris = IRIS_COLORS[irisIdx % IRIS_COLORS.length];
  const key = 'real-eye-' + iris.id;
  if (matCache.has(key + '-set')) return matCache.get(key + '-set');
  const sclera = pbr(scene, key + '-sclera');
  sclera.albedoColor = new BABYLON.Color3(0.92, 0.93, 0.95);
  sclera.roughness = 0.18;
  withClearCoat(sclera, 0.8, 0.12);
  const irisMat = pbr(scene, key + '-iris');
  irisMat.albedoTexture = canvasTexture(scene, key + '-tex', 128, 128,
    (c, w, h) => paintIris(c, w, h, iris), true);
  irisMat.roughness = 0.35;
  irisMat.emissiveColor = new BABYLON.Color3(iris.base[0] * 0.25, iris.base[1] * 0.25, iris.base[2] * 0.25);
  const pupil = pbr(scene, key + '-pupil');
  pupil.albedoColor = new BABYLON.Color3(0.01, 0.01, 0.012);
  pupil.roughness = 0.08;
  withClearCoat(pupil, 1.0, 0.06);
  const glint = new BABYLON.StandardMaterial(key + '-glint', scene);
  glint.diffuseColor = new BABYLON.Color3(1, 1, 1);
  glint.emissiveColor = new BABYLON.Color3(1, 1, 1);
  glint.disableLighting = true;
  glint.alpha = 0.9;
  const set = { sclera, iris: irisMat, pupil, glint };
  matCache.set(key + '-set', set);
  return set;
}

export function getHairMaterial(scene, colorKey = 'noir') {
  const color = HAIR_COLORS[colorKey] || HAIR_COLORS.noir;
  const key = 'real-hair-' + colorKey;
  if (matCache.has(key)) return matCache.get(key);
  const m = pbr(scene, key);
  m.albedoTexture = canvasTexture(scene, key + '-albedo', 128, 128,
    (c, w, h) => paintStrands(c, w, h, color, 3000 + colorKey.length));
  m.bumpTexture = canvasTexture(scene, key + '-bump', 128, 128,
    (c, w, h) => paintStrands(c, w, h, [0.5, 0.5, 0.5], 4000 + colorKey.length));
  m.bumpTexture.level = 0.5;
  m.metadata = { ...(m.metadata || {}), bumpBase: 0.5 };
  m.roughness = 0.42;
  if (m.anisotropy && typeof m.anisotropy === 'object') {
    m.anisotropy.isEnabled = true;
    m.anisotropy.intensity = 0.6;
  }
  withClearCoat(m, 0.3, 0.35);
  matCache.set(key, m);
  return m;
}

export function getFabricMaterial(scene, baseColor, tag = 'cloth') {
  const key = 'real-fabric-' + tag + '-' + baseColor.map((c) => Math.round(c * 255)).join('-');
  if (matCache.has(key)) return matCache.get(key);
  const m = pbr(scene, key);
  const texScale = humanQualityTier >= 2 ? 96 : 128;
  m.albedoTexture = canvasTexture(scene, key + '-albedo', texScale, texScale,
    (c, w, h) => paintWeave(c, w, h, baseColor, key.length * 7919));
  m.bumpTexture = canvasTexture(scene, key + '-bump', texScale, texScale,
    (c, w, h) => paintWeave(c, w, h, [0.5, 0.5, 0.5], key.length * 104729));
  const bump = tag === 'ch-pants' ? 0.48 : tag === 'ch-cop' ? 0.72 : 0.6;
  m.bumpTexture.level = bump;
  m.metadata = { ...(m.metadata || {}), bumpBase: bump };
  m.roughness = tag === 'ch-cop' ? 0.76 : tag === 'ch-pants' ? 0.92 : 0.88;
  if (tag === 'ch-cop') {
    m.metallic = 0.08;
    m.roughness = 0.68;
  }
  if (m.sheen && typeof m.sheen === 'object') {
    m.sheen.isEnabled = tag !== 'ch-pants';
    m.sheen.intensity = tag === 'ch-cop' ? 0.28 : 0.45;
    if (m.sheen.color?.set) m.sheen.color.set(0.7, 0.72, 0.75);
  } else {
    m.emissiveColor = new BABYLON.Color3(baseColor[0] * 0.06, baseColor[1] * 0.06, baseColor[2] * 0.06);
  }
  matCache.set(key, m);
  return m;
}

export function getLipMaterial(scene) {
  if (matCache.has('real-lip')) return matCache.get('real-lip');
  const m = pbr(scene, 'real-lip');
  m.albedoColor = new BABYLON.Color3(0.52, 0.25, 0.23);
  m.roughness = 0.38;
  m.emissiveColor = new BABYLON.Color3(0.06, 0.015, 0.015);
  withClearCoat(m, 0.5, 0.3);
  matCache.set('real-lip', m);
  return m;
}

export function getShoeMaterial(scene) {
  if (matCache.has('real-shoe')) return matCache.get('real-shoe');
  const m = pbr(scene, 'real-shoe');
  m.albedoTexture = canvasTexture(scene, 'real-shoe-albedo', 96, 96,
    (c, w, h) => paintLeather(c, w, h, 8801));
  m.bumpTexture = canvasTexture(scene, 'real-shoe-bump', 64, 64,
    (c, w, h) => paintLeather(c, w, h, 8802));
  m.bumpTexture.level = 0.45;
  m.metadata = { ...(m.metadata || {}), bumpBase: 0.45 };
  m.roughness = 0.48;
  withClearCoat(m, 0.35, 0.42);
  matCache.set('real-shoe', m);
  return m;
}

// --- Instanced graft helpers --------------------------------------------------

function partInst(scene, layer, kind, mat, meshKind, seg, x, y, z, sx, sy, sz, iname) {
  const key = kind + '|' + mat.name;
  let src = srcCache.get(key);
  if (!src) {
    if (meshKind === 'box') src = BABYLON.MeshBuilder.CreateBox('real-' + kind, { size: 1 }, scene);
    else if (meshKind === 'plane') src = BABYLON.MeshBuilder.CreatePlane('real-' + kind, { size: 1 }, scene);
    else src = BABYLON.MeshBuilder.CreateSphere('real-' + kind, { diameter: 1, segments: seg || 8 }, scene);
    src.material = mat;
    src.isVisible = false;
    src.isPickable = false;
    srcCache.set(key, src);
  }
  const inst = src.createInstance(iname || 'rf');
  inst.parent = layer;
  inst.position.set(x, y, z);
  inst.scaling.set(sx, sy, sz);
  inst.isPickable = false;
  return inst;
}

const HAIR_STYLES = ['crop', 'mop', 'bun', 'fade', 'long'];

export function graftHair(scene, layer, style = 'crop', colorKey = 'noir') {
  const hair = getHairMaterial(scene, colorKey);
  const H = 'rf-hair';
  if (style === 'long') {
    partInst(scene, layer, 'hair-top-' + colorKey, hair, 'box', 0, 0, 1.93, -0.02, 0.40, 0.12, 0.40, H);
    partInst(scene, layer, 'hair-back-' + colorKey, hair, 'box', 0, 0, 1.68, -0.24, 0.42, 0.62, 0.16, H);
    partInst(scene, layer, 'hair-side-' + colorKey, hair, 'box', 0, -0.22, 1.66, 0.02, 0.10, 0.38, 0.34, H);
    partInst(scene, layer, 'hair-side2-' + colorKey, hair, 'box', 0, 0.22, 1.66, 0.02, 0.10, 0.38, 0.34, H);
  } else if (style === 'bun') {
    partInst(scene, layer, 'hair-top-' + colorKey, hair, 'box', 0, 0, 1.93, -0.02, 0.40, 0.12, 0.40, H);
    partInst(scene, layer, 'hair-bun-' + colorKey, hair, 'sphere', 8, 0, 2.02, -0.20, 0.16, 0.16, 0.16, H);
  } else if (style === 'fade') {
    partInst(scene, layer, 'hair-fade-' + colorKey, hair, 'box', 0, 0, 1.90, -0.02, 0.38, 0.07, 0.38, H);
  } else if (style === 'mop') {
    partInst(scene, layer, 'hair-mop-' + colorKey, hair, 'sphere', 8, 0, 1.90, -0.03, 0.42, 0.22, 0.42, H);
  } else {
    // crop: short textured cap.
    partInst(scene, layer, 'hair-top-' + colorKey, hair, 'box', 0, 0, 1.93, -0.02, 0.40, 0.12, 0.40, H);
  }
}

function graftEyes(scene, layer, irisIdx) {
  const E = getEyeMaterials(scene, irisIdx);
  for (const sx of [-1, 1]) {
    partInst(scene, layer, 'eye-white', E.sclera, 'sphere', 8, sx * 0.09, 1.74, 0.178, 0.078, 0.052, 0.032);
    partInst(scene, layer, 'eye-iris-' + (irisIdx % 3), E.iris, 'plane', 0, sx * 0.09, 1.74, 0.196, 0.052, 0.042, 1);
    partInst(scene, layer, 'eye-pupil', E.pupil, 'plane', 0, sx * 0.09, 1.74, 0.198, 0.024, 0.024, 1);
    partInst(scene, layer, 'eye-glint', E.glint, 'plane', 0, sx * 0.09 + 0.012, 1.752, 0.199, 0.012, 0.012, 1);
  }
}

function graftBrows(scene, layer, toneIdx) {
  const skin = getSkinMaterial(scene, toneIdx);
  for (const sx of [-1, 1]) {
    partInst(scene, layer, 'brow-' + toneIdx, skin, 'box', 0, sx * 0.07, 1.786, 0.171, 0.10, 0.022, 0.030);
  }
}

function graftFaceDetails(scene, layer, toneIdx) {
  const skin = getSkinMaterial(scene, toneIdx);
  const lip = getLipMaterial(scene);
  graftBrows(scene, layer, toneIdx);
  partInst(scene, layer, 'nose', skin, 'sphere', 6, 0, 1.665, 0.185, 0.035, 0.055, 0.030);
  partInst(scene, layer, 'lip', lip, 'sphere', 8, 0, 1.595, 0.182, 0.13, 0.032, 0.025);
  for (const sx of [-1, 1]) {
    partInst(scene, layer, 'ear-' + (toneIdx % SKIN_TONES.length), skin, 'sphere', 6, sx * 0.20, 1.70, 0, 0.045, 0.095, 0.075);
  }
}

// Tone cap: slightly oversized head shell carrying the per-person skin tone
// (the shared head box keeps one material; the cap gives cheap variety since
// instances batch per tone: 5 extra draw calls for the whole crowd).
function graftToneCap(scene, layer, toneIdx) {
  const skin = getSkinMaterial(scene, toneIdx);
  partInst(scene, layer, 'tonecap-' + skin.name, skin, 'box', 0, 0, 1.70, 0, 0.375, 0.375, 0.375);
}

function graftHandsShoes(scene, rig, toneIdx) {
  const skin = getSkinMaterial(scene, toneIdx);
  const shoe = getShoeMaterial(scene);
  for (const arm of [rig.armL, rig.armR]) {
    if (!arm) continue;
    const hand = partInst(scene, arm, 'hand-' + skin.name, skin, 'box', 0, 0, -0.68, 0, 0.16, 0.15, 0.19);
    void hand;
  }
  for (const leg of [rig.legL, rig.legR]) {
    if (!leg) continue;
    partInst(scene, leg, 'shoe', shoe, 'box', 0, 0, -0.90, 0.06, 0.23, 0.12, 0.34);
  }
}

function replaceMaterial(scene, oldName, newMat) {
  const old = scene.getMaterialByName(oldName);
  if (!old) return false;
  for (const mesh of scene.meshes) {
    if (mesh.material === old) mesh.material = newMat;
  }
  old.dispose();
  newMat.name = oldName;
  return true;
}

// --- Legacy StandardMaterial fallback (no PBR in bundle) ----------------------

function tune(mat, { diff, emis, spec, specPower, alpha } = {}) {
  if (!mat) return;
  if (diff) mat.diffuseColor.set(...diff);
  if (emis) mat.emissiveColor.set(...emis);
  if (spec) mat.specularColor.set(...spec);
  if (typeof specPower === 'number') mat.specularPower = specPower;
  if (typeof alpha === 'number') mat.alpha = alpha;
}

function legacyRetune(scene) {
  const M = (n) => scene.getMaterialByName(n);
  tune(M('ch-skin'), { diff: [0.76, 0.56, 0.45], emis: [0.09, 0.045, 0.03], spec: [0.42, 0.36, 0.32], specPower: 48 });
  for (const n of ['ch-pjacket', 'civ-0', 'civ-1', 'civ-2', 'civ-3', 'civ-4',
    'civ-kstreet', 'civ-gtown', 'civ-tourist', 'ch-cop', 'ch-pants']) {
    tune(M(n), { spec: [0.35, 0.38, 0.42], specPower: 24 });
  }
  tune(M('ch-pvisor'), { emis: [0.25, 0.9, 1.0], specPower: 64 });
  tune(M('ch-cvisor'), { emis: [1.0, 0.25, 0.2], specPower: 64 });
}

// --- Main entry ---------------------------------------------------------------

export function applyRealisticHumanGraphics(scene, charMgr) {
  if (!scene) return { applied: false };
  if (!PBR_OK) {
    legacyRetune(scene);
    return { applied: true, pbr: false, fallback: true };
  }
  const M = (n) => scene.getMaterialByName(n);
  const colorOf = (mat, fb) => {
    try {
      const d = mat?.diffuseColor;
      if (d && typeof d.r === 'number') return [d.r, d.g, d.b];
    } catch (e) { /* headless */ }
    return fb;
  };

  // Skin: mid-bronze PBR shared head/hands base.
  replaceMaterial(scene, 'ch-skin', getSkinMaterial(scene, 2));

  // Clothing: weave-textured PBR per shared cloth material, tinted from its
  // current diffuse color so district outfits keep their identity.
  for (const n of ['ch-pjacket', 'civ-0', 'civ-1', 'civ-2', 'civ-3', 'civ-4',
    'civ-kstreet', 'civ-gtown', 'civ-tourist', 'civ-exodus', 'civ-metro',
    'ch-cop', 'ch-pants']) {
    const old = M(n);
    if (!old) continue;
    const fabric = getFabricMaterial(scene, colorOf(old, [0.5, 0.5, 0.55]), n);
    replaceMaterial(scene, n, fabric);
  }

  // Visors stay emissive glow (Standard) with extra punch vs PBR skin.
  tune(M('ch-pvisor'), { emis: [0.25, 0.9, 1.0], specPower: 64 });
  tune(M('ch-cvisor'), { emis: [1.0, 0.25, 0.2], specPower: 64 });

  let faces = 0;
  const liteCrowd = humanQualityTier >= 2;
  const upgradeRig = (rig, { detail, tone, hairStyle, hairColor, iris, headGear, hasVisor }) => {
    if (!rig?.root) return false;
    if (rig.root.metadata?.realism) return false;
    rig.root.metadata = { ...(rig.root.metadata || {}), realism: true };
    const layer = new BABYLON.TransformNode('face-realism', scene);
    layer.parent = rig.root;
    graftToneCap(scene, layer, tone);
    const showFace = !liteCrowd || detail === 'full';
    if (showFace && !hasVisor) graftEyes(scene, layer, iris);
    if (showFace && headGear !== 'hood') graftHair(scene, layer, hairStyle, hairColor);
    if (detail === 'full') graftFaceDetails(scene, layer, tone);
    else if (!liteCrowd && !hasVisor) graftBrows(scene, layer, tone);
    graftHandsShoes(scene, rig, tone);
    faces++;
    return true;
  };

  // Player: full detail (eyes even under the visor band read as glow depth).
  const avatar = charMgr?.playerAvatar;
  if (avatar) {
    if (avatar.root) {
      avatar.root.metadata = { ...(avatar.root.metadata || {}), realism: true };
      const layer = new BABYLON.TransformNode('face-realism', scene);
      layer.parent = avatar.root;
      graftToneCap(scene, layer, 2);
      graftEyes(scene, layer, 2);
      graftFaceDetails(scene, layer, 2);
      graftHair(scene, layer, 'crop', 'noir');
      graftHandsShoes(scene, avatar, 2);
      faces++;
    }
  }

  // Civilians: deterministic variety by index (stable across respawns).
  const civs = Array.isArray(charMgr?.civilians) ? charMgr.civilians : [];
  civs.forEach((c, i) => {
    const rig = c.rig || c;
    const headGear = c.isProtester ? 'cap'
      : c.district === 'georgetown' && i % 2 === 0 ? 'cap'
      : i % 4 === 3 ? 'hood' : null;
    upgradeRig(rig, {
      detail: 'lite',
      tone: i % SKIN_TONES.length,
      hairStyle: headGear === 'cap' ? 'crop' : HAIR_STYLES[i % HAIR_STYLES.length],
      hairColor: Object.keys(HAIR_COLORS)[i % Object.keys(HAIR_COLORS).length],
      iris: i % IRIS_COLORS.length,
      headGear,
      hasVisor: i % 3 === 0,
    });
  });

  // Cops: visors cover eyes; tone + hair + hands/shoes still apply.
  const cops = Array.isArray(charMgr?.cops) ? charMgr.cops : [];
  cops.forEach((c, i) => {
    upgradeRig(c.rig || c, {
      detail: 'lite',
      tone: (i * 2 + 1) % SKIN_TONES.length,
      hairStyle: 'fade',
      hairColor: 'noir',
      iris: 0,
      headGear: null,
      hasVisor: true,
    });
  });

  return { applied: true, pbr: true, facesUpgraded: faces, civiliansTagged: civs.length + cops.length };
}
