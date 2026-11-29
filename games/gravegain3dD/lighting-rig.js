// GraveGain3dD BUILD-17: cinematic lighting rig — rim/fill, tuned shadows,
// ACES (or equivalent) tone mapping, and contact AO for humans.
// Additive by design: the hemi key + dir sun stay owned by city-builder /
// main.js; this module only adds lights and drives their intensities.
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import {
  computeDaylight,
  computeRimIntensity,
  computeFillIntensity,
  computeBlobAlpha,
  applyToneMappingDefaults,
  tuneShadowGenerator,
} from './lighting-curves.js';

const AO_BLOB_PREFIX = 'ao-blob-';

export function isAoBlobMesh(mesh) {
  try {
    return typeof mesh?.name === 'string' && mesh.name.startsWith(AO_BLOB_PREFIX);
  } catch {
    return false;
  }
}

function makeBlobTexture(scene) {
  const tex = new BABYLON.DynamicTexture('ao-blob-tex', { width: 128, height: 128 }, scene, true);
  try {
    const ctx = tex.getContext();
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(0,0,0,0.85)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.42)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    tex.update();
    tex.hasAlpha = true;
  } catch { /* headless canvas: keep unpainted texture */ }
  return tex;
}

export function createLightingRig(scene, { dirLight = null, shadowGen = null, camera = null } = {}) {
  if (!scene) return null;
  const rig = {
    rim: null,
    fill: null,
    ssao: null,
    blobMat: null,
    blobTex: null,
    blobCount: 0,
    toneMapping: null,
    shadowTune: {},
  };

  // Cool rim/back light from the opposite side of the key sun.
  try {
    const rim = new BABYLON.DirectionalLight('build17-rim',
      new BABYLON.Vector3(0.55, -0.35, 0.62), scene);
    rim.diffuse = new BABYLON.Color3(0.45, 0.62, 1.0);
    rim.specular = new BABYLON.Color3(0.25, 0.35, 0.6);
    rim.intensity = 0.6;
    rig.rim = rim;
  } catch { /* minimal build without lights */ }

  // Soft neutral fill from the camera side so faces never go flat black.
  try {
    const fill = new BABYLON.DirectionalLight('build17-fill',
      new BABYLON.Vector3(-0.25, -0.55, 1.0), scene);
    fill.diffuse = new BABYLON.Color3(1.0, 0.92, 0.82);
    fill.specular = new BABYLON.Color3(0.2, 0.2, 0.2);
    fill.intensity = 0.35;
    rig.fill = fill;
  } catch { /* minimal build without lights */ }

  // Shadow-map quality: tighten depth bounds + bias/darkness (guarded).
  try {
    if (dirLight && typeof dirLight.autoCalcShadowZBounds !== 'undefined') {
      dirLight.autoCalcShadowZBounds = true;
    }
  } catch { /* leave frustum alone */ }
  try {
    if (shadowGen) rig.shadowTune = tuneShadowGenerator(shadowGen, 1) || {};
  } catch { /* keep host shadow settings */ }

  // ACES (or equivalent): enable + type, never clobber artist exposure.
  try {
    const ip = scene.imageProcessingConfiguration;
    let aces = 1;
    try {
      const cfg = BABYLON.ImageProcessingConfiguration;
      if (cfg && Number.isFinite(cfg.TONEMAPPING_ACES)) aces = cfg.TONEMAPPING_ACES;
    } catch { /* fall back to numeric ACES id */ }
    rig.toneMapping = applyToneMappingDefaults(ip, aces);
  } catch { /* no post-processing in this build */ }

  // Screen-space AO when the vendor bundle ships it; blob contact AO below
  // is the guaranteed path, so SSAO stays a guarded bonus.
  try {
    const Ctor = BABYLON.SSAO2RenderingPipeline;
    if (typeof Ctor === 'function' && camera) {
      const ssao = new Ctor('build17-ssao', scene, 0.75, [camera]);
      if (typeof ssao.totalStrength === 'number') ssao.totalStrength = 0.6;
      if (typeof ssao.radius === 'number') ssao.radius = 2.5;
      rig.ssao = ssao;
    }
  } catch {
    rig.ssao = null;
  }

  // Shared blob-AO material for every human contact disc.
  try {
    rig.blobTex = typeof BABYLON.DynamicTexture === 'function' ? makeBlobTexture(scene) : null;
    const mat = new BABYLON.StandardMaterial('ao-blob-mat', scene);
    mat.diffuseColor = new BABYLON.Color3(0, 0, 0);
    mat.specularColor = new BABYLON.Color3(0, 0, 0);
    mat.disableLighting = true;
    mat.backFaceCulling = false;
    if (rig.blobTex) {
      mat.diffuseTexture = rig.blobTex;
      mat.opacityTexture = rig.blobTex;
    } else {
      mat.alpha = 0.4;
    }
    rig.blobMat = mat;
  } catch {
    rig.blobMat = null;
  }

  return rig;
}

// Idempotent: rigs already carrying a blob (metadata flag) are skipped, so
// respawned civilians can be re-scanned with refreshCharacterAO().
export function attachCharacterAO(scene, rig, charMgr) {
  if (!scene || !rig || !rig.blobMat || !charMgr) return 0;
  const roots = [];
  try {
    if (charMgr.playerAvatar?.root) roots.push({ root: charMgr.playerAvatar.root, size: 1.5 });
    for (const c of charMgr.civilians || []) {
      const r = c?.rig?.root || c?.root;
      if (r) roots.push({ root: r, size: 1.35 });
    }
    for (const c of charMgr.cops || []) {
      const r = c?.rig?.root || c?.root;
      if (r) roots.push({ root: r, size: 1.45 });
    }
  } catch {
    return 0;
  }
  let added = 0;
  for (const { root, size } of roots) {
    try {
      if (!root || root.metadata?.aoBlob) continue;
      const blob = BABYLON.MeshBuilder.CreatePlane(AO_BLOB_PREFIX + added, { size }, scene);
      blob.material = rig.blobMat;
      blob.parent = root;
      blob.position.set(0, -0.02, 0);
      blob.rotation.x = Math.PI / 2;
      blob.isPickable = false;
      try { blob.receiveShadows = false; } catch { /* optional flag */ }
      root.metadata = { ...(root.metadata || {}), aoBlob: true };
      added++;
    } catch { /* keep upgrading the rest */ }
  }
  rig.blobCount += added;
  return added;
}

export function refreshCharacterAO(scene, rig, charMgr) {
  return attachCharacterAO(scene, rig, charMgr);
}

export function setRigQualityTier(rig, tierIndex) {
  if (!rig) return;
  try {
    if (rig.ssao && typeof rig.ssao.dispose === 'function' && tierIndex >= 2) {
      // Lowest tiers drop full-screen SSAO; blob AO keeps grounding humans.
      rig.ssao.dispose();
      rig.ssao = null;
    }
  } catch { /* keep rendering without SSAO */ }
}

export function updateLightingRig(rig, dayPhase, { stormCover = 0 } = {}) {
  if (!rig) return null;
  const daylight = computeDaylight(dayPhase);
  const s = Math.max(0, Math.min(1, Number(stormCover) || 0));
  try {
    if (rig.rim) rig.rim.intensity = computeRimIntensity(daylight, s);
  } catch { /* frozen light */ }
  try {
    if (rig.fill) rig.fill.intensity = computeFillIntensity(daylight, s);
  } catch { /* frozen light */ }
  try {
    if (rig.blobMat && !rig.blobTex) rig.blobMat.alpha = computeBlobAlpha(daylight, s);
    else if (rig.blobMat && rig.blobTex) {
      // Texture path: drive the shared material level instead of per-mesh alpha.
      rig.blobMat.alpha = 0.35 + computeBlobAlpha(daylight, s) * 0.65;
    }
  } catch { /* headless material */ }
  return { daylight, rim: rig.rim?.intensity ?? 0, fill: rig.fill?.intensity ?? 0 };
}
