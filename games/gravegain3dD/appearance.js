// GraveGain3dD: Envoy appearance — faces, skin, hair, clothes colors.
// Female + trans-woman share one face/body pool (same look — the woke joke).
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import {
  SKIN_TONES, HAIR_COLORS, getSkinMaterial, getHairMaterial, getEyeMaterials,
  graftHair, applyPlayerFaceRebuild,
} from './human-realism.js';
import { applyGenderToAvatar, normalizeGenderId } from './gender-clinic.js';

export const HAIR_STYLE_IDS = ['crop', 'mop', 'bun', 'fade', 'long'];
export const HAIR_COLOR_IDS = Object.keys(HAIR_COLORS);

/** 5 animated male face kits. */
export const MALE_FACES = [
  { id: 'm-clean', label: 'Clean Cut', hairStyle: 'crop', hairColor: 'noir', iris: 2, jawScale: 1.05, browHeavy: 0.9, anim: 'steady' },
  { id: 'm-rugged', label: 'Rugged', hairStyle: 'fade', hairColor: 'brown', iris: 0, jawScale: 1.12, browHeavy: 1.15, anim: 'smirk' },
  { id: 'm-tech', label: 'Tech Fade', hairStyle: 'fade', hairColor: 'grey', iris: 2, jawScale: 1.0, browHeavy: 0.85, anim: 'alert' },
  { id: 'm-mop', label: 'Canal Mop', hairStyle: 'mop', hairColor: 'brown', iris: 1, jawScale: 0.98, browHeavy: 0.8, anim: 'soft' },
  { id: 'm-bun', label: 'Pad Bun', hairStyle: 'bun', hairColor: 'noir', iris: 0, jawScale: 1.08, browHeavy: 1.0, anim: 'intense' },
];

/** 5 faces shared by Female and Trans Woman (identical presentation). */
export const FEMALE_FACES = [
  { id: 'f-glam', label: 'Soft Glam', hairStyle: 'long', hairColor: 'brown', iris: 1, jawScale: 0.92, browHeavy: 0.75, anim: 'soft' },
  { id: 'f-neon', label: 'Neon Fringe', hairStyle: 'long', hairColor: 'pink', iris: 2, jawScale: 0.9, browHeavy: 0.7, anim: 'smirk' },
  { id: 'f-crop', label: 'Embassy Crop', hairStyle: 'crop', hairColor: 'noir', iris: 0, jawScale: 0.95, browHeavy: 0.85, anim: 'alert' },
  { id: 'f-bun', label: 'Spire Bun', hairStyle: 'bun', hairColor: 'blonde', iris: 1, jawScale: 0.93, browHeavy: 0.8, anim: 'steady' },
  { id: 'f-mop', label: 'Go-Go Mop', hairStyle: 'mop', hairColor: 'red', iris: 2, jawScale: 0.94, browHeavy: 0.78, anim: 'intense' },
];

export const CLOTHES_COLORS = [
  { id: 'cyan', label: 'Street Cyan', rgb: [0.08, 0.62, 0.88] },
  { id: 'noir', label: 'Arcology Noir', rgb: [0.12, 0.14, 0.20] },
  { id: 'crimson', label: 'Canal Crimson', rgb: [0.62, 0.16, 0.22] },
  { id: 'jade', label: 'Mall Jade', rgb: [0.12, 0.55, 0.38] },
  { id: 'gold', label: 'Capitol Gold', rgb: [0.78, 0.58, 0.18] },
  { id: 'violet', label: 'K-Street Violet', rgb: [0.42, 0.28, 0.72] },
  { id: 'white', label: 'Embassy White', rgb: [0.86, 0.88, 0.92] },
  { id: 'orange', label: 'Exodus Orange', rgb: [0.95, 0.42, 0.12] },
];

export const ACCENT_COLORS = [
  { id: 'neon', label: 'Neon Visor', rgb: [0.2, 0.95, 1.0] },
  { id: 'gold', label: 'Gold Trim', rgb: [1.0, 0.78, 0.22] },
  { id: 'pink', label: 'Hot Pink', rgb: [1.0, 0.35, 0.65] },
  { id: 'lime', label: 'Lime Pulse', rgb: [0.45, 0.95, 0.35] },
  { id: 'red', label: 'Alert Red', rgb: [1.0, 0.25, 0.2] },
];

export function facesForGender(genderId) {
  return normalizeGenderId(genderId) === 'male' ? MALE_FACES : FEMALE_FACES;
}

export function faceById(faceId, genderId) {
  const pool = facesForGender(genderId);
  return pool.find((f) => f.id === faceId) || pool[0];
}

export function defaultAppearance(genderId = 'male') {
  const g = normalizeGenderId(genderId);
  const faces = facesForGender(g);
  return {
    genderId: g,
    outfitId: 'street',
    skinTone: 2,
    hairStyle: faces[0].hairStyle,
    hairColor: faces[0].hairColor,
    faceId: faces[0].id,
    iris: faces[0].iris,
    clothesColor: 'cyan',
    accentColor: 'neon',
  };
}

export function normalizeAppearance(raw, fallbackGender = 'male') {
  const base = defaultAppearance(fallbackGender);
  if (!raw || typeof raw !== 'object') return base;
  const genderId = normalizeGenderId(raw.genderId || fallbackGender);
  const faces = facesForGender(genderId);
  const face = faces.find((f) => f.id === raw.faceId) || faces[0];
  const skinTone = Math.max(0, Math.min(SKIN_TONES.length - 1, Number(raw.skinTone) | 0));
  const hairStyle = HAIR_STYLE_IDS.includes(raw.hairStyle) ? raw.hairStyle : face.hairStyle;
  const hairColor = HAIR_COLOR_IDS.includes(raw.hairColor) ? raw.hairColor : face.hairColor;
  const clothesColor = CLOTHES_COLORS.some((c) => c.id === raw.clothesColor) ? raw.clothesColor : base.clothesColor;
  const accentColor = ACCENT_COLORS.some((c) => c.id === raw.accentColor) ? raw.accentColor : base.accentColor;
  const iris = Number.isFinite(raw.iris) ? Math.max(0, Math.min(2, raw.iris | 0)) : face.iris;
  return {
    genderId,
    outfitId: typeof raw.outfitId === 'string' ? raw.outfitId : base.outfitId,
    skinTone,
    hairStyle,
    hairColor,
    faceId: face.id,
    iris,
    clothesColor,
    accentColor,
  };
}

/** Feminine presentation is shared — female and trans-woman are identical. */
export function presentationGender(genderId) {
  return normalizeGenderId(genderId) === 'male' ? 'male' : 'female';
}

function tintMat(mat, rgb, emisScale = 0.2) {
  if (!mat || !rgb) return;
  try {
    if (mat.albedoColor?.set) mat.albedoColor.set(rgb[0], rgb[1], rgb[2]);
    if (mat.diffuseColor?.set) mat.diffuseColor.set(rgb[0], rgb[1], rgb[2]);
    if (mat.emissiveColor?.set) {
      mat.emissiveColor.set(rgb[0] * emisScale, rgb[1] * emisScale, rgb[2] * emisScale);
    }
  } catch { /* material flavor */ }
}

function collectMeshes(root, out = []) {
  if (!root) return out;
  if (root.getClassName?.()?.includes('Mesh') || root.material) out.push(root);
  const kids = root.getChildren?.() || [];
  for (const c of kids) collectMeshes(c, out);
  return out;
}

/**
 * Full appearance apply: gender proportions, face rebuild, outfit meshes, color tints.
 */
export function applyPlayerAppearance(charMgr, appearance, opts = {}) {
  const app = normalizeAppearance(appearance);
  const avatar = charMgr?.playerAvatar;
  if (!avatar?.root) return app;
  const scene = avatar.root.getScene();

  // Gender body — female/trans-woman share the feminine frame (no pride-pin split).
  applyGenderToAvatar(charMgr, app.genderId, { unifyFeminine: true, skipHair: true });

  const face = faceById(app.faceId, app.genderId);
  const hairStyle = app.hairStyle || face.hairStyle;
  const hairColor = app.hairColor || face.hairColor;
  const iris = app.iris ?? face.iris;

  applyPlayerFaceRebuild(scene, avatar, {
    skinTone: app.skinTone,
    hairStyle,
    hairColor,
    iris,
    jawScale: face.jawScale,
    browHeavy: face.browHeavy,
    gender: presentationGender(app.genderId),
  });

  // Outfit mesh swap (full clothes, not just sleeves).
  if (typeof charMgr.setPlayerOutfit === 'function') {
    charMgr.setPlayerOutfit(app.outfitId, { fullBody: true });
  }

  // Clothes / accent color tints on player cloth mats.
  const cloth = CLOTHES_COLORS.find((c) => c.id === app.clothesColor) || CLOTHES_COLORS[0];
  const accent = ACCENT_COLORS.find((c) => c.id === app.accentColor) || ACCENT_COLORS[0];
  const jacket = scene.getMaterialByName('ch-pjacket');
  const pants = scene.getMaterialByName('ch-pants');
  const visor = scene.getMaterialByName('ch-pvisor');
  tintMat(jacket, cloth.rgb, 0.18);
  tintMat(pants, [cloth.rgb[0] * 0.35, cloth.rgb[1] * 0.35, cloth.rgb[2] * 0.4], 0.05);
  tintMat(visor, accent.rgb, 0.85);

  // Face anim personality stored on avatar for updateFace mood bias.
  avatar.appearance = { ...app, hairStyle, hairColor, iris };
  avatar.faceAnim = face.anim || 'steady';
  if (avatar.anim) {
    const moodMap = { smirk: 'alert', soft: 'neutral', alert: 'alert', intense: 'angry', steady: 'neutral' };
    try { avatar.anim.mood = moodMap[face.anim] || 'neutral'; } catch { /* ok */ }
  }

  if (opts.saveFaceMats) {
    // Keep skin tone on shared ch-skin for non-PBR fallback meshes.
    const skin = getSkinMaterial(scene, app.skinTone);
    for (const mesh of collectMeshes(avatar.root)) {
      if (mesh.material?.name === 'ch-skin' || mesh.material?.name?.startsWith('ch-skin')) {
        mesh.material = skin;
      }
    }
  }

  return app;
}

export { SKIN_TONES, HAIR_COLORS, getSkinMaterial, getHairMaterial, getEyeMaterials, graftHair };
