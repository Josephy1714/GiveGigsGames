// GraveGain3dD BUILD-17: cinematic lighting curves (DOM/Babylon-free).
// Pure scalar helpers for the lighting rig in lighting-rig.js. Kept free of
// engine imports so Node unit tests can cover the curves directly.

export const TAU = Math.PI * 2;

// Same daylight definition the sky + Slice 7 loop use:
// sin(dayPhase * 2PI) eased into 0..1. Noon -> 1, midnight -> 0.
export function computeDaylight(dayPhase) {
  const p = Number(dayPhase);
  if (!Number.isFinite(p)) return 0.5;
  const sunY = Math.sin(p * TAU);
  return Math.max(0, Math.min(1, (sunY + 0.25) / 1.1));
}

function clamp01(v) {
  return Math.max(0, Math.min(1, Number(v)));
}

// Cool rim/back light: strongest at dusk/night so human silhouettes keep an
// edge when the key goes down. Never fully off (keeps night reads).
export function computeRimIntensity(daylight, stormCover = 0) {
  const d = clamp01(daylight);
  const s = clamp01(stormCover);
  return (0.30 + (1 - d) * 0.85) * (1 - s * 0.35);
}

// Soft frontal fill: steadies faces under harsh noon and lifts night shadows.
// Lower amplitude than the key so modeling stays directional.
export function computeFillIntensity(daylight, stormCover = 0) {
  const d = clamp01(daylight);
  const s = clamp01(stormCover);
  return (0.22 + d * 0.30) * (1 - s * 0.25);
}

// Shadow darkness scalar: deep shadows at noon, lifted at night so PBR skin
// and fabric never crush to black when dir intensity is low.
export function computeShadowDarkness(daylight) {
  const d = clamp01(daylight);
  return 0.22 + d * 0.38;
}

// Blob-AO alpha under humans: contact reads hardest in bright sun, softer at
// night when the real shadow map is already faint.
export function computeBlobAlpha(daylight, stormCover = 0) {
  const d = clamp01(daylight);
  const s = clamp01(stormCover);
  return (0.30 + d * 0.28) * (1 - s * 0.30);
}

// ACES defaults applied only when the scene config is missing them or still
// holds engine defaults, so artist-tuned values are never clobbered.
// Exposure is kept conservative (1.08) so noon daylight on pale stone
// (capitol plaza, blast pad) keeps highlight headroom instead of clipping.
export const ACES_EXPOSURE = 1.08;
export const ACES_CONTRAST = 1.12;
// Hard ceiling for daylight exposure: any scene exposure above this is
// clamped back so bright-noon reads stay under clip.
export const MAX_EXPOSURE = 1.12;

export function applyToneMappingDefaults(ip, acesType) {
  if (!ip || typeof ip !== 'object') return { applied: false, reason: 'no-ip' };
  const out = { applied: true, enabled: false, type: false, exposure: false, contrast: false };
  try {
    if (!ip.toneMappingEnabled) {
      ip.toneMappingEnabled = true;
      out.enabled = true;
    }
    const want = Number.isFinite(acesType) ? acesType : 1;
    if (ip.toneMappingType !== want) {
      ip.toneMappingType = want;
      out.type = true;
    }
    if (!Number.isFinite(ip.exposure) || ip.exposure === 1.0) {
      ip.exposure = ACES_EXPOSURE;
      out.exposure = true;
    } else if (ip.exposure > MAX_EXPOSURE) {
      ip.exposure = MAX_EXPOSURE;
      out.exposure = true;
    }
    if (!Number.isFinite(ip.contrast) || ip.contrast === 1.0) {
      ip.contrast = ACES_CONTRAST;
      out.contrast = true;
    }
  } catch {
    return { applied: false, reason: 'throws' };
  }
  return out;
}

// Shadow-generator tuning guarded for partial Babylon builds: only touches
// properties that already exist on the object, returns what was applied.
export function tuneShadowGenerator(sg, daylight = 1) {
  const applied = {};
  if (!sg || typeof sg !== 'object') return applied;
  const set = (key, value) => {
    try {
      if (typeof sg[key] === 'number') {
        sg[key] = value;
        applied[key] = value;
      }
    } catch { /* read-only build: skip */ }
  };
  set('bias', 0.002);
  if (!('normalBias' in Object(sg)) || typeof sg.normalBias !== 'number') {
    // blur-exponential path: keep blurKernel where the host set it.
  } else {
    set('normalBias', 0.02);
  }
  set('darkness', computeShadowDarkness(daylight));
  return applied;
}
