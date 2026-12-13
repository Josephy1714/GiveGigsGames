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
import { RIG_CONTRACT, HUMAN_PROP, resolveProps } from './human-model.js';

const PBR_OK = typeof BABYLON.PBRMaterial === 'function'
  && typeof BABYLON.DynamicTexture === 'function';

/** Texture resolution for quality tiers: 0 = high, 1 = med, 2+ = lite. */
function texRes(hi, mid = hi >> 1, lo = mid >> 1) {
  if (humanQualityTier >= 3) return Math.max(32, lo >> 1);
  if (humanQualityTier >= 2) return lo;
  if (humanQualityTier >= 1) return mid;
  return hi;
}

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
  g.addColorStop(0.45, css(tone.base.map((c, i) => c * 0.96 + tone.deep[i] * 0.04)));
  g.addColorStop(1, css(tone.deep));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Cheek / forehead warmth zones.
  for (const zone of [
    [w * 0.28, h * 0.42, w * 0.18], [w * 0.72, h * 0.42, w * 0.18],
    [w * 0.5, h * 0.22, w * 0.22], [w * 0.5, h * 0.72, w * 0.16],
  ]) {
    const [x, y, r] = zone;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, 'rgba(200,90,70,0.09)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Soft blotches (undertone variation).
  const blotchN = Math.max(18, (w * h / 2800) | 0);
  for (let i = 0; i < blotchN; i++) {
    const x = rnd() * w; const y = rnd() * h; const r = 6 + rnd() * 28;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    const warm = rnd() > 0.5;
    rg.addColorStop(0, warm ? 'rgba(190,90,70,0.08)' : 'rgba(120,70,90,0.07)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Freckle scatter.
  for (let i = 0; i < Math.min(220, (w * 0.4) | 0); i++) {
    ctx.fillStyle = `rgba(90,45,30,${0.08 + rnd() * 0.12})`;
    ctx.fillRect(rnd() * w, rnd() * h * 0.55, 1, 1);
  }
  // Pores + fine speckle (scales with resolution).
  const poreN = Math.min(4200, (w * h * 0.035) | 0);
  for (let i = 0; i < poreN; i++) {
    const x = rnd() * w; const y = rnd() * h; const r = 0.35 + rnd() * 1.15;
    ctx.fillStyle = rnd() > 0.45 ? 'rgba(60,30,20,0.11)' : 'rgba(255,235,220,0.09)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.2832);
    ctx.fill();
  }
}

function paintPoreBump(ctx, w, h, seed) {
  const rnd = mulberry32(seed);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, w, h);
  // Low-frequency skin undulation.
  for (let i = 0; i < 40; i++) {
    const x = rnd() * w; const y = rnd() * h; const r = 10 + rnd() * 28;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, rnd() > 0.5 ? 'rgba(100,100,100,0.35)' : 'rgba(160,160,160,0.3)');
    rg.addColorStop(1, 'rgba(128,128,128,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const n = Math.min(2800, (w * h * 0.03) | 0);
  for (let i = 0; i < n; i++) {
    const x = rnd() * w; const y = rnd() * h; const r = 0.45 + rnd() * 1.5;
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
  // Mid iris disc.
  const mid = ctx.createRadialGradient(cx, cy, R * 0.22, cx, cy, R * 0.92);
  mid.addColorStop(0, css(iris.base, 0.95));
  mid.addColorStop(0.55, css(iris.base, 0.85));
  mid.addColorStop(1, css(iris.ring, 0.95));
  ctx.fillStyle = mid;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.92, 0, 6.2832);
  ctx.fill();
  // Radial fibers (dense).
  for (let i = 0; i < 320; i++) {
    const a = rnd() * 6.2832;
    const r0 = R * (0.28 + rnd() * 0.14);
    const r1 = R * (0.88 + rnd() * 0.1);
    const light = rnd() > 0.5;
    ctx.strokeStyle = light ? css(iris.base, 0.78) : css(iris.ring, 0.82);
    ctx.lineWidth = 0.6 + rnd() * 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }
  // Collarette ring.
  ctx.strokeStyle = css(iris.base.map((c) => Math.min(1, c * 1.25)), 0.85);
  ctx.lineWidth = R * 0.06;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.40, 0, 6.2832);
  ctx.stroke();
  // Pupil cutout (transparent center for layered pupil mesh).
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.22, 0, 6.2832);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}

function paintStrands(ctx, w, h, color, seed) {
  const rnd = mulberry32(seed);
  ctx.fillStyle = css(color);
  ctx.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 1) {
    const l = (rnd() - 0.5) * 0.28;
    ctx.fillStyle = l > 0
      ? `rgba(255,240,220,${l})`
      : `rgba(0,0,0,${-l * 1.5})`;
    ctx.fillRect(x, 0, 1 + ((rnd() * 2) | 0), h);
  }
  // Specular flyaways + clump shadows.
  for (let i = 0; i < 70; i++) {
    const x = rnd() * w;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x, rnd() * h * 0.35, 1, h * (0.25 + rnd() * 0.55));
  }
  for (let i = 0; i < 30; i++) {
    const x = rnd() * w;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x, 0, 2 + rnd() * 3, h);
  }
}

function paintLeather(ctx, w, h, seed) {
  const rnd = mulberry32(seed);
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#222228');
  g.addColorStop(0.5, '#141418');
  g.addColorStop(1, '#0a0a0c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 200; i++) {
    const y = (i / 200) * h;
    ctx.strokeStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.14)';
    ctx.lineWidth = 0.5 + rnd() * 1.0;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(w * 0.5, y + (rnd() - 0.5) * 4, w, y + (rnd() - 0.5) * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 450; i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,0.09)' : 'rgba(255,255,255,0.055)';
    ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1);
  }
}

function paintWeave(ctx, w, h, color, seed) {
  const rnd = mulberry32(seed);
  const dark = color.map((c) => c * 0.78);
  const light = color.map((c) => Math.min(1, c * 1.14 + 0.03));
  const mid = color.map((c) => c * 0.94);
  const cell = Math.max(2, (w / 48) | 0);
  for (let y = 0; y < h; y += cell) {
    for (let x = 0; x < w; x += cell) {
      const twill = ((x / cell) + 2 * (y / cell)) % 3;
      ctx.fillStyle = twill === 0 ? css(dark) : twill === 1 ? css(mid) : css(light);
      ctx.fillRect(x, y, cell, cell);
    }
  }
  // Yarn noise.
  for (let i = 0; i < Math.min(900, (w * h) / 40); i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,0.09)' : 'rgba(255,255,255,0.07)';
    ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
  }
}

function paintDenim(ctx, w, h, color, seed) {
  paintWeave(ctx, w, h, color, seed);
  const rnd = mulberry32(seed + 17);
  for (let y = 0; y < h; y += 3) {
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(20,30,60,${0.05 + rnd() * 0.08})`;
    ctx.fillRect(rnd() * w, rnd() * h, 4 + rnd() * 12, 1);
  }
}

function paintSclera(ctx, w, h, seed) {
  const rnd = mulberry32(seed);
  const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, w * 0.55);
  g.addColorStop(0, '#f4f5f7');
  g.addColorStop(0.7, '#e8eaee');
  g.addColorStop(1, '#d0d4dc');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Subtle vessel tint near edges.
  for (let i = 0; i < 18; i++) {
    ctx.strokeStyle = `rgba(180,60,60,${0.04 + rnd() * 0.06})`;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(rnd() * w, rnd() * h);
    ctx.quadraticCurveTo(w * 0.5, h * 0.5, rnd() * w, rnd() * h);
    ctx.stroke();
  }
}

// --- PBR material factories (cached per scene) -------------------------------

function retunePbrForTier(m, tier = humanQualityTier) {
  if (!m || m.getClassName?.() !== 'PBRMaterial') return m;
  try {
    // Align with env-materials / Ultra lighting: 4 lights on Ultra+High (tier 0–1),
    // 2 on Medium/Low so bounce+key+fill+rim don't get silently dropped.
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
  // Slightly conservative vs bounce hemi — skin overrides lower still.
  try { m.environmentIntensity = 0.72; } catch { /* optional */ }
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
  const aRes = texRes(512, 256, 128);
  const bRes = texRes(256, 128, 64);
  m.albedoTexture = canvasTexture(scene, key + '-albedo', aRes, aRes,
    (c, w, h) => paintSkin(c, w, h, tone, 1000 + toneIdx));
  m.bumpTexture = canvasTexture(scene, key + '-bump', bRes, bRes,
    (c, w, h) => paintPoreBump(c, w, h, 2000 + toneIdx));
  m.bumpTexture.level = 0.40;
  m.metadata = { ...(m.metadata || {}), bumpBase: 0.40 };
  m.roughness = 0.52;
  try {
    if (typeof m.microSurface === 'number') m.microSurface = 0.44;
    if (typeof m.indexOfRefraction === 'number') m.indexOfRefraction = 1.38;
    // Ground bounce (build17-bounce) already lifts faces — keep env soft.
    m.environmentIntensity = 0.58;
  } catch { /* optional PBR fields */ }
  // Low local emissive so night bounce doesn't wash cheeks/forehead white.
  m.emissiveColor = new BABYLON.Color3(
    tone.base[0] * 0.016, tone.base[1] * 0.008, tone.base[2] * 0.005);
  withSubSurface(m, 0.28, [0.58, 0.16, 0.10]);
  matCache.set(key, m);
  return m;
}

export function getEyeMaterials(scene, irisIdx = 0) {
  const iris = IRIS_COLORS[irisIdx % IRIS_COLORS.length];
  const key = 'real-eye-' + iris.id;
  if (matCache.has(key + '-set')) return matCache.get(key + '-set');
  const sclera = pbr(scene, key + '-sclera');
  const sRes = texRes(128, 96, 64);
  sclera.albedoTexture = canvasTexture(scene, key + '-sclera-tex', sRes, sRes,
    (c, w, h) => paintSclera(c, w, h, 5100 + irisIdx));
  sclera.roughness = 0.14;
  withClearCoat(sclera, 0.92, 0.08);
  const irisMat = pbr(scene, key + '-iris');
  const iRes = texRes(256, 128, 64);
  irisMat.albedoTexture = canvasTexture(scene, key + '-tex', iRes, iRes,
    (c, w, h) => paintIris(c, w, h, iris), true);
  irisMat.roughness = 0.28;
  // Modest iris glow — bloom is ~0.46 on Ultra, so keep local punch without wash.
  irisMat.emissiveColor = new BABYLON.Color3(
    iris.base[0] * 0.16, iris.base[1] * 0.16, iris.base[2] * 0.16);
  withClearCoat(irisMat, 0.55, 0.18);
  const pupil = pbr(scene, key + '-pupil');
  pupil.albedoColor = new BABYLON.Color3(0.008, 0.008, 0.01);
  pupil.roughness = 0.05;
  withClearCoat(pupil, 1.0, 0.04);
  const glint = new BABYLON.StandardMaterial(key + '-glint', scene);
  glint.diffuseColor = new BABYLON.Color3(1, 1, 1);
  glint.emissiveColor = new BABYLON.Color3(1, 1, 1);
  glint.disableLighting = true;
  glint.alpha = 0.92;
  const set = { sclera, iris: irisMat, pupil, glint };
  matCache.set(key + '-set', set);
  return set;
}

export function getHairMaterial(scene, colorKey = 'noir') {
  const color = HAIR_COLORS[colorKey] || HAIR_COLORS.noir;
  const key = 'real-hair-' + colorKey;
  if (matCache.has(key)) return matCache.get(key);
  const m = pbr(scene, key);
  const res = texRes(256, 128, 64);
  m.albedoTexture = canvasTexture(scene, key + '-albedo', res, res,
    (c, w, h) => paintStrands(c, w, h, color, 3000 + colorKey.length));
  m.bumpTexture = canvasTexture(scene, key + '-bump', res, res,
    (c, w, h) => paintStrands(c, w, h, [0.5, 0.5, 0.5], 4000 + colorKey.length));
  m.bumpTexture.level = 0.58;
  m.metadata = { ...(m.metadata || {}), bumpBase: 0.58 };
  m.roughness = 0.38;
  if (m.anisotropy && typeof m.anisotropy === 'object') {
    m.anisotropy.isEnabled = true;
    m.anisotropy.intensity = 0.72;
  }
  withClearCoat(m, 0.38, 0.28);
  matCache.set(key, m);
  return m;
}

export function getFabricMaterial(scene, baseColor, tag = 'cloth') {
  const key = 'real-fabric-' + tag + '-' + baseColor.map((c) => Math.round(c * 255)).join('-');
  if (matCache.has(key)) return matCache.get(key);
  const m = pbr(scene, key);
  const texScale = texRes(256, 128, 96);
  const isDenim = /pants|denim|khaki/i.test(tag);
  const isArmor = /cop|armor|vest/i.test(tag);
  const isSwim = /swim/i.test(tag);
  const painter = isDenim ? paintDenim : paintWeave;
  m.albedoTexture = canvasTexture(scene, key + '-albedo', texScale, texScale,
    (c, w, h) => painter(c, w, h, baseColor, key.length * 7919));
  m.bumpTexture = canvasTexture(scene, key + '-bump', texScale, texScale,
    (c, w, h) => paintWeave(c, w, h, [0.5, 0.5, 0.5], key.length * 104729));
  const bump = isDenim ? 0.52 : isArmor ? 0.78 : isSwim ? 0.35 : 0.62;
  m.bumpTexture.level = bump;
  m.metadata = { ...(m.metadata || {}), bumpBase: bump };
  m.roughness = isArmor ? 0.66 : isDenim ? 0.90 : isSwim ? 0.55 : 0.84;
  if (isArmor) m.metallic = 0.10;
  if (isSwim) {
    m.metallic = 0.04;
    withClearCoat(m, 0.45, 0.22);
  }
  try { m.environmentIntensity = isArmor ? 0.68 : 0.62; } catch { /* optional */ }
  if (m.sheen && typeof m.sheen === 'object') {
    m.sheen.isEnabled = !isDenim;
    m.sheen.intensity = isArmor ? 0.28 : isSwim ? 0.48 : 0.40;
    // Slate sheen highlight — civic cool, not purple.
    if (m.sheen.color?.set) m.sheen.color.set(0.62, 0.68, 0.72);
  } else {
    m.emissiveColor = new BABYLON.Color3(
      baseColor[0] * 0.03, baseColor[1] * 0.03, baseColor[2] * 0.03);
  }
  matCache.set(key, m);
  return m;
}

export function getLipMaterial(scene) {
  if (matCache.has('real-lip')) return matCache.get('real-lip');
  const m = pbr(scene, 'real-lip');
  m.albedoColor = new BABYLON.Color3(0.55, 0.26, 0.24);
  m.roughness = 0.34;
  m.emissiveColor = new BABYLON.Color3(0.028, 0.008, 0.007);
  try { m.environmentIntensity = 0.55; } catch { /* optional */ }
  withClearCoat(m, 0.55, 0.24);
  withSubSurface(m, 0.18, [0.7, 0.15, 0.12]);
  matCache.set('real-lip', m);
  return m;
}

export function getShoeMaterial(scene) {
  if (matCache.has('real-shoe')) return matCache.get('real-shoe');
  const m = pbr(scene, 'real-shoe');
  const aRes = texRes(192, 96, 64);
  const bRes = texRes(128, 64, 48);
  m.albedoTexture = canvasTexture(scene, 'real-shoe-albedo', aRes, aRes,
    (c, w, h) => paintLeather(c, w, h, 8801));
  m.bumpTexture = canvasTexture(scene, 'real-shoe-bump', bRes, bRes,
    (c, w, h) => paintLeather(c, w, h, 8802));
  m.bumpTexture.level = 0.52;
  m.metadata = { ...(m.metadata || {}), bumpBase: 0.52 };
  m.roughness = 0.44;
  withClearCoat(m, 0.42, 0.36);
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

export const HAIR_STYLES = ['crop', 'mop', 'bun', 'fade', 'long'];
export { IRIS_COLORS };

/**
 * Rebuild the player's face-realism layer (skin tone, eyes, hair, face detail).
 * Used by creation, clothing/surgery menus, and boot.
 */
export function applyPlayerFaceRebuild(scene, avatar, opts = {}) {
  if (!scene || !avatar?.root) return false;
  const skinTone = Math.max(0, Math.min(SKIN_TONES.length - 1, Number(opts.skinTone) | 0));
  const hairStyle = HAIR_STYLES.includes(opts.hairStyle) ? opts.hairStyle : 'crop';
  const hairColor = HAIR_COLORS[opts.hairColor] ? opts.hairColor : 'noir';
  const iris = Math.max(0, Math.min(IRIS_COLORS.length - 1, Number(opts.iris) | 0));
  const jawScale = Number.isFinite(opts.jawScale) ? opts.jawScale : 1;
  const browHeavy = Number.isFinite(opts.browHeavy) ? opts.browHeavy : 1;
  const gender = opts.gender === 'f' || opts.gender === 'female' || opts.gender === 'trans-woman'
    ? 'f' : (opts.gender === 'm' || opts.gender === 'male' ? 'm' : (avatar.genderId === 'male' ? 'm' : 'f'));

  let layer = null;
  try {
    const kids = avatar.root.getChildren?.() || [];
    layer = kids.find((n) => n?.name === 'face-realism') || null;
  } catch { layer = null; }
  if (layer) {
    for (const child of [...layer.getChildren()]) {
      try { child.dispose(); } catch { /* ok */ }
    }
  } else {
    layer = new BABYLON.TransformNode('face-realism', scene);
    layer.parent = avatar.root;
  }
  avatar.root.metadata = { ...(avatar.root.metadata || {}), realism: true, presenceLayer: layer };

  graftToneCap(scene, layer, skinTone);
  graftEyes(scene, layer, iris);
  graftFaceDetails(scene, layer, skinTone);
  graftHair(scene, layer, hairStyle, hairColor);
  graftHandsShoes(scene, avatar, skinTone, { gender });

  // Face kit morph: jaw / brow scaling on grafted parts.
  try {
    for (const child of layer.getChildren()) {
      const n = child?.name || '';
      if (/chin|jaw|tonejaw/i.test(n) && child.scaling) {
        child.scaling.x *= jawScale;
        child.scaling.z *= jawScale;
      }
      if (/brow/i.test(n) && child.scaling) {
        child.scaling.y *= browHeavy;
        child.scaling.x *= 0.95 + browHeavy * 0.05;
      }
    }
  } catch { /* morph optional */ }

  // Animated lids/brows/jaw for updateFace (realistic-animation).
  try {
    ensureAnimatedFaceParts(scene, avatar, layer, skinTone);
  } catch { /* animated face optional */ }

  return true;
}

function ensureAnimatedFaceParts(scene, avatar, layer, skinTone) {
  if (avatar.face?.lidL && avatar.face?.lidR) return;
  const skin = getSkinMaterial(scene, skinTone);
  const hy = RIG_CONTRACT.headY;
  const mk = (name, mat, x, y, z, sx, sy, sz) => {
    const m = BABYLON.MeshBuilder.CreateBox(name, { size: 1 }, scene);
    m.material = mat;
    m.position.set(x, y, z);
    m.scaling.set(sx, sy, sz);
    m.isPickable = false;
    m.parent = layer;
    m.metadata = { baseY: sy };
    return m;
  };
  const lidL = mk('anim-lid-L', skin, -0.072, hy + 0.035, 0.175, 0.07, 0.035, 0.025);
  const lidR = mk('anim-lid-R', skin, 0.072, hy + 0.035, 0.175, 0.07, 0.035, 0.025);
  const browL = mk('anim-brow-L', skin, -0.07, hy + 0.07, 0.155, 0.09, 0.02, 0.03);
  const browR = mk('anim-brow-R', skin, 0.07, hy + 0.07, 0.155, 0.09, 0.02, 0.03);
  browL.metadata.baseY = hy + 0.07;
  browR.metadata.baseY = hy + 0.07;
  const jaw = mk('anim-jaw', skin, 0, hy - 0.18, 0.08, 0.16, 0.07, 0.12);
  avatar.face = {
    ...(avatar.face || {}),
    layer,
    lidL,
    lidR,
    browL,
    browR,
    jaw,
  };
}

export function graftHair(scene, layer, style = 'crop', colorKey = 'noir') {
  const hair = getHairMaterial(scene, colorKey);
  const H = 'rf-hair';
  const hy = RIG_CONTRACT.headY;
  const hw = HUMAN_PROP.headW;
  const hd = HUMAN_PROP.headD;
  if (style === 'long') {
    partInst(scene, layer, 'hair-top-' + colorKey, hair, 'box', 0, 0, hy + 0.18, -0.02, hw + 0.10, 0.11, hd + 0.08, H);
    partInst(scene, layer, 'hair-back-' + colorKey, hair, 'box', 0, 0, hy - 0.08, -hd * 0.7, hw + 0.12, 0.58, 0.14, H);
    partInst(scene, layer, 'hair-side-' + colorKey, hair, 'box', 0, -hw * 0.75, hy - 0.06, 0.02, 0.09, 0.36, 0.30, H);
    partInst(scene, layer, 'hair-side2-' + colorKey, hair, 'box', 0, hw * 0.75, hy - 0.06, 0.02, 0.09, 0.36, 0.30, H);
  } else if (style === 'bun') {
    partInst(scene, layer, 'hair-top-' + colorKey, hair, 'box', 0, 0, hy + 0.18, -0.02, hw + 0.10, 0.10, hd + 0.06, H);
    partInst(scene, layer, 'hair-bun-' + colorKey, hair, 'sphere', 8, 0, hy + 0.28, -0.16, 0.15, 0.15, 0.15, H);
  } else if (style === 'fade') {
    partInst(scene, layer, 'hair-fade-' + colorKey, hair, 'box', 0, 0, hy + 0.16, -0.02, hw + 0.06, 0.065, hd + 0.04, H);
  } else if (style === 'mop') {
    partInst(scene, layer, 'hair-mop-' + colorKey, hair, 'sphere', 8, 0, hy + 0.16, -0.02, hw + 0.14, 0.20, hd + 0.12, H);
  } else {
    partInst(scene, layer, 'hair-top-' + colorKey, hair, 'box', 0, 0, hy + 0.18, -0.02, hw + 0.08, 0.10, hd + 0.06, H);
  }
}

function graftEyes(scene, layer, irisIdx) {
  const E = getEyeMaterials(scene, irisIdx);
  const ey = RIG_CONTRACT.headY + 0.02;
  const ez = HUMAN_PROP.headD * 0.52;
  const segs = humanQualityTier >= 2 ? 6 : 10;
  for (const sx of [-1, 1]) {
    partInst(scene, layer, 'eye-white', E.sclera, 'sphere', segs, sx * 0.072, ey, ez, 0.068, 0.044, 0.030);
    partInst(scene, layer, 'eye-iris-' + (irisIdx % 3), E.iris, 'plane', 0, sx * 0.072, ey, ez + 0.016, 0.048, 0.038, 1);
    partInst(scene, layer, 'eye-pupil', E.pupil, 'plane', 0, sx * 0.072, ey, ez + 0.018, 0.020, 0.020, 1);
    partInst(scene, layer, 'eye-glint', E.glint, 'plane', 0, sx * 0.072 + 0.010, ey + 0.010, ez + 0.019, 0.011, 0.011, 1);
  }
}

function graftBrows(scene, layer, toneIdx) {
  const skin = getSkinMaterial(scene, toneIdx);
  const by = RIG_CONTRACT.headY + 0.065;
  for (const sx of [-1, 1]) {
    partInst(scene, layer, 'brow-' + toneIdx, skin, 'box', 0, sx * 0.065, by, 0.148, 0.09, 0.018, 0.028);
  }
}

function graftFaceDetails(scene, layer, toneIdx) {
  const skin = getSkinMaterial(scene, toneIdx);
  const lip = getLipMaterial(scene);
  const hy = RIG_CONTRACT.headY;
  const segs = humanQualityTier >= 2 ? 6 : 8;
  graftBrows(scene, layer, toneIdx);
  // Brow ridge plate + cheekbones + chin for less box-face read.
  partInst(scene, layer, 'browridge', skin, 'box', 0, 0, hy + 0.05, 0.12, 0.20, 0.03, 0.04);
  partInst(scene, layer, 'cheek-L', skin, 'sphere', segs, -0.10, hy - 0.04, 0.11, 0.07, 0.055, 0.05);
  partInst(scene, layer, 'cheek-R', skin, 'sphere', segs, 0.10, hy - 0.04, 0.11, 0.07, 0.055, 0.05);
  partInst(scene, layer, 'chin', skin, 'sphere', segs, 0, hy - 0.20, 0.10, 0.09, 0.05, 0.06);
  partInst(scene, layer, 'nose', skin, 'sphere', segs, 0, hy - 0.05, 0.168, 0.032, 0.052, 0.034);
  partInst(scene, layer, 'nosetip', skin, 'sphere', 6, 0, hy - 0.09, 0.182, 0.028, 0.024, 0.026);
  partInst(scene, layer, 'lip', lip, 'sphere', segs, 0, hy - 0.145, 0.155, 0.11, 0.028, 0.024);
  partInst(scene, layer, 'lip-lower', lip, 'sphere', 6, 0, hy - 0.162, 0.148, 0.09, 0.02, 0.02);
  for (const sx of [-1, 1]) {
    partInst(scene, layer, 'ear-' + (toneIdx % SKIN_TONES.length), skin, 'sphere', segs,
      sx * HUMAN_PROP.headW * 0.55, hy - 0.02, 0, 0.04, 0.09, 0.065);
  }
}

// Tone cap: oval head shell carrying per-person skin tone (batch by tone).
function graftToneCap(scene, layer, toneIdx) {
  const skin = getSkinMaterial(scene, toneIdx);
  const hy = RIG_CONTRACT.headY;
  const segs = humanQualityTier >= 2 ? 6 : 10;
  partInst(scene, layer, 'tonecap-' + skin.name, skin, 'sphere', segs,
    0, hy, 0, HUMAN_PROP.headW + 0.04, HUMAN_PROP.headH + 0.02, HUMAN_PROP.headD + 0.04);
  // Soft jaw fill so sphere + jaw don't leave a hard cube edge.
  partInst(scene, layer, 'tonejaw-' + skin.name, skin, 'box', 0,
    0, hy - 0.14, 0.02, HUMAN_PROP.jawW + 0.02, HUMAN_PROP.jawH, HUMAN_PROP.jawD);
}

function graftHandsShoes(scene, rig, toneIdx, opts = {}) {
  const skin = getSkinMaterial(scene, toneIdx);
  const shoe = getShoeMaterial(scene);
  const props = rig.props || resolveProps(opts.gender || rig.gender || 'm');
  const barefoot = !!opts.barefoot || !!opts.swimsuit;
  const hiDetail = !opts.lite && humanQualityTier < 2;
  for (const key of ['armL', 'armR']) {
    const arm = rig[key];
    if (!arm) continue;
    const side = key === 'armL' ? -1 : 1;
    const y = props.handY;
    partInst(scene, arm, 'hand-' + skin.name, skin, 'box', 0, 0, y, 0.01, 0.145, 0.11, 0.17);
    if (hiDetail) {
      partInst(scene, arm, 'palm-' + skin.name, skin, 'box', 0, 0, y - 0.06, 0.04, 0.13, 0.05, 0.12);
      for (const fx of [-0.048, -0.016, 0.016, 0.048]) {
        partInst(scene, arm, 'finger-' + skin.name, skin, 'box', 0, fx, y - 0.09, 0.10, 0.032, 0.045, 0.05);
      }
      partInst(scene, arm, 'thumb-' + skin.name, skin, 'box', 0, side * 0.08, y - 0.02, 0.06, 0.035, 0.07, 0.04);
    }
  }
  for (const leg of [rig.legL, rig.legR]) {
    if (!leg) continue;
    if (barefoot) {
      partInst(scene, leg, 'foot-' + skin.name, skin, 'box', 0, 0, -0.88, 0.04, props.legW * 0.95, 0.055, 0.22);
      if (hiDetail) {
        partInst(scene, leg, 'toes-' + skin.name, skin, 'box', 0, 0, -0.90, 0.14, props.legW * 0.8, 0.04, 0.09);
      }
      continue;
    }
    // Layered boot: sole + upper + toe + heel.
    partInst(scene, leg, 'shoe', shoe, 'box', 0, 0, -0.90, 0.05, props.legW + 0.04, 0.10, 0.32);
    if (hiDetail) {
      partInst(scene, leg, 'shoe-toe', shoe, 'box', 0, 0, -0.88, 0.16, props.legW + 0.02, 0.07, 0.10);
      partInst(scene, leg, 'shoe-heel', shoe, 'box', 0, 0, -0.94, -0.08, props.legW * 0.9, 0.06, 0.08);
    }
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

/**
 * Subtle idle presence: soft chest/shoulder breathe on realism face layer.
 * Keeps grafted humans from reading as frozen statues between locomotion frames.
 * Safe no-op when the rig has no realism layer.
 */
export function tickHumanPresence(rig, t = 0, dt = 0.016, amount = 1) {
  if (!rig?.root || !(amount > 0)) return;
  const meta = rig.root.metadata;
  let layer = meta?.presenceLayer;
  if (!layer) {
    try {
      const kids = rig.root.getChildren?.() || [];
      layer = kids.find((n) => n?.name === 'face-realism') || null;
      if (layer) {
        rig.root.metadata = { ...(meta || {}), presenceLayer: layer };
        if (layer.metadata?.baseScaleY == null) {
          layer.metadata = { ...(layer.metadata || {}), baseScaleY: layer.scaling?.y ?? 1 };
        }
      }
    } catch { return; }
  }
  if (!layer?.scaling) return;
  const base = layer.metadata?.baseScaleY ?? 1;
  const breath = 1 + Math.sin((t || 0) * 1.65) * 0.012 * amount;
  const k = Math.min(1, (dt > 0 ? dt : 0.016) * 6);
  const target = base * breath;
  layer.scaling.y += (target - layer.scaling.y) * k;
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

  // Skin: mid-bronze PBR shared head/hands base + named tone variants.
  replaceMaterial(scene, 'ch-skin', getSkinMaterial(scene, 2));
  const toneNameIdx = { 'ch-skin-pale': 0, 'ch-skin-tan': 1, 'ch-skin-deep': 3 };
  for (const [name, idx] of Object.entries(toneNameIdx)) {
    if (M(name)) replaceMaterial(scene, name, getSkinMaterial(scene, idx));
  }

  // Clothing: weave/denim/armor/swim PBR per shared cloth material.
  const clothNames = [
    'ch-pjacket', 'civ-0', 'civ-1', 'civ-2', 'civ-3', 'civ-4',
    'civ-kstreet', 'civ-gtown', 'civ-tourist', 'civ-exodus', 'civ-metro',
    'ch-cop', 'ch-pants', 'ch-pants-denim', 'ch-pants-khaki',
  ];
  // Dynamically include swimsuit palette mats if present.
  for (let i = 0; i < 12; i++) {
    clothNames.push('civ-swim-top-' + i, 'civ-swim-bot-' + i);
  }
  for (const n of clothNames) {
    const old = M(n);
    if (!old) continue;
    const fabric = getFabricMaterial(scene, colorOf(old, [0.5, 0.5, 0.55]), n);
    replaceMaterial(scene, n, fabric);
  }

  // Visors / cyber accents: local emissive compensates for lower bloom (~0.46 Ultra).
  // Civic teal + amber-red — no purple shift.
  tune(M('ch-pvisor'), { emis: [0.18, 0.95, 1.0], spec: [0.35, 0.55, 0.6], specPower: 72 });
  tune(M('ch-cvisor'), { emis: [1.0, 0.32, 0.18], spec: [0.55, 0.28, 0.2], specPower: 72 });
  // Player jacket (now PBR fabric): slight local emis so cyan collar reads under soft bloom.
  {
    const pj = M('ch-pjacket');
    if (pj?.emissiveColor?.set) pj.emissiveColor.set(0.035, 0.18, 0.28);
  }
  tune(M('ch-cyglow'), { emis: [0.2, 0.98, 1.0] });
  // Amber pulse (not magenta) to stay in civic palette under bounce light.
  tune(M('ch-cypulse'), { emis: [0.95, 0.42, 0.18] });

  let faces = 0;
  const liteCrowd = humanQualityTier >= 2;
  const upgradeRig = (rig, opts) => {
    const {
      detail, tone, hairStyle, hairColor, iris, headGear, hasVisor,
      gender, swimsuit, barefoot,
    } = opts;
    if (!rig?.root) return false;
    if (rig.root.metadata?.realism) return false;
    rig.root.metadata = { ...(rig.root.metadata || {}), realism: true };
    const layer = new BABYLON.TransformNode('face-realism', scene);
    // Prefer detailRoot so existing crowd LOD (45m) drops face grafts with anatomy.
    layer.parent = rig.detailRoot || rig.root;
    graftToneCap(scene, layer, tone);
    const showFace = !liteCrowd || detail === 'full';
    if (showFace && !hasVisor) graftEyes(scene, layer, iris);
    if (showFace && headGear !== 'hood') graftHair(scene, layer, hairStyle, hairColor);
    if (detail === 'full') graftFaceDetails(scene, layer, tone);
    else if (!liteCrowd && !hasVisor) graftBrows(scene, layer, tone);
    graftHandsShoes(scene, rig, tone, {
      gender: gender || rig.gender,
      swimsuit, barefoot,
      lite: detail !== 'full' && liteCrowd,
    });
    faces++;
    return true;
  };

  // Player: full detail — initial mid tone; creation / surgery rebuilds via applyPlayerFaceRebuild.
  const avatar = charMgr?.playerAvatar;
  if (avatar?.root) {
    avatar.root.metadata = { ...(avatar.root.metadata || {}), realism: true };
    applyPlayerFaceRebuild(scene, avatar, {
      skinTone: 2,
      hairStyle: 'crop',
      hairColor: 'noir',
      iris: 2,
      gender: avatar.genderId || avatar.gender || 'm',
    });
    faces++;
  }

  // Civilians: deterministic variety by index (stable across respawns).
  const civs = Array.isArray(charMgr?.civilians) ? charMgr.civilians : [];
  civs.forEach((c, i) => {
    const rig = c.rig || c;
    const headGear = c.isProtester ? 'cap'
      : c.district === 'georgetown' && i % 2 === 0 ? 'cap'
      : i % 4 === 3 ? 'hood' : null;
    const hairStyle = c.gender === 'f'
      ? (i % 2 === 0 ? 'long' : 'bun')
      : (headGear === 'cap' ? 'crop' : HAIR_STYLES[i % HAIR_STYLES.length]);
    upgradeRig(rig, {
      detail: c.isSwimmer ? 'full' : 'lite',
      tone: i % SKIN_TONES.length,
      hairStyle,
      hairColor: Object.keys(HAIR_COLORS)[i % Object.keys(HAIR_COLORS).length],
      iris: i % IRIS_COLORS.length,
      headGear: c.isSwimmer ? null : headGear,
      hasVisor: !c.isSwimmer && i % 3 === 0,
      gender: c.gender || rig.gender,
      swimsuit: !!c.isSwimmer,
      barefoot: !!c.isSwimmer,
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
      gender: c.gender,
    });
  });

  return { applied: true, pbr: true, facesUpgraded: faces, civiliansTagged: civs.length + cops.length };
}
