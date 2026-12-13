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

// Sun elevation -1..1; matches city-builder / sky sunY.
export function computeSunY(dayPhase) {
  const p = Number(dayPhase);
  if (!Number.isFinite(p)) return 0;
  return Math.sin(p * TAU);
}

// Golden-hour weight: peaks when |sunY| is small (horizon). Same 4.5 scale as city-builder.
export function computeSunsetFactor(dayPhase) {
  return Math.max(0, 1 - Math.abs(computeSunY(dayPhase)) * 4.5);
}

// Afternoon warmth before the horizon band: keeps default dayPhase ~0.38 cinematic.
export function computeCinematicWarmth(dayPhase) {
  const sunY = computeSunY(dayPhase);
  const goldenHour = Math.max(0, 1 - Math.abs(sunY) * 4.2);
  const lateDay = sunY > 0.08
    ? Math.pow(Math.max(0, Math.min(1, (0.92 - sunY) / 0.72)), 1.12)
    : 0;
  return Math.max(goldenHour, lateDay * 0.78);
}

// Aligns with graphics-upgrade computeNightWindowLevel (Slice 8).
export function computeNeonNightFactor(daylight, stormCover = 0) {
  const d = clamp01(daylight);
  const s = clamp01(stormCover);
  const night = Math.max(0, Math.min(1, (0.62 - d) * 2.2));
  return night * (1 - s * 0.35);
}

function phaseBoost(dayPhase, daylight) {
  if (dayPhase == null || !Number.isFinite(dayPhase)) return { warmth: 0, neon: 0 };
  return {
    warmth: computeCinematicWarmth(dayPhase),
    neon: computeNeonNightFactor(daylight),
  };
}

// Cool rim/back light: strongest at dusk/night so silhouettes keep an edge
// when the key goes down. Never fully off (keeps night reads).
// Optional dayPhase adds golden-hour warmth + teal-night edge.
export function computeRimIntensity(daylight, stormCover = 0, dayPhase = null) {
  const d = clamp01(daylight);
  const s = clamp01(stormCover);
  let v = 0.34 + (1 - d) * 0.92;
  const { warmth, neon } = phaseBoost(dayPhase, d);
  v += warmth * 0.14;
  v += neon * 0.18;
  return v * (1 - s * 0.35);
}

// Soft frontal fill: steadies faces under harsh noon and lifts night shadows.
// Lower amplitude than the key so modeling stays directional.
export function computeFillIntensity(daylight, stormCover = 0, dayPhase = null) {
  const d = clamp01(daylight);
  const s = clamp01(stormCover);
  let v = 0.26 + d * 0.28;
  const { warmth, neon } = phaseBoost(dayPhase, d);
  v += warmth * 0.12;
  v += neon * 0.12;
  return v * (1 - s * 0.25);
}

// Shadow darkness scalar: deep shadows at noon, lifted at night so PBR skin
// and fabric never crush to black when dir intensity is low.
export function computeShadowDarkness(daylight, dayPhase = null) {
  const d = clamp01(daylight);
  let dark = 0.26 + d * 0.36;
  if (dayPhase != null && Number.isFinite(dayPhase)) {
    const warmth = computeCinematicWarmth(dayPhase);
    const neon = computeNeonNightFactor(d);
    dark -= warmth * 0.06;
    dark -= neon * 0.08;
  }
  return Math.max(0.14, Math.min(0.64, dark));
}

// ACES exposure nudge: magic-hour pop + civic-night lift (on top of artist base).
export function computeExposureOffset(daylight, dayPhase, stormCover = 0) {
  const d = clamp01(daylight);
  const s = clamp01(stormCover);
  const sunset = computeSunsetFactor(dayPhase);
  const neon = computeNeonNightFactor(d, s);
  return sunset * 0.055 + neon * 0.048 - s * 0.032;
}

// Rim RGB: cool noon edge → amber sunset → teal civic night (no magenta).
export function computeRimDiffuse(dayPhase, daylight, stormCover = 0) {
  const d = clamp01(daylight);
  const s = clamp01(stormCover);
  const warmth = computeCinematicWarmth(dayPhase);
  const neon = computeNeonNightFactor(d, s);
  let r = 0.32 + warmth * 0.48 + neon * 0.08;
  let g = 0.54 + warmth * 0.14 + neon * 0.12;
  let b = 0.88 - warmth * 0.38 + neon * 0.16;
  const stormGray = 1 - s * 0.22;
  r *= stormGray;
  g = (g + s * 0.05) * stormGray;
  b = (b + s * 0.10) * stormGray;
  return {
    r: Math.max(0.12, Math.min(1, r)),
    g: Math.max(0.12, Math.min(1, g)),
    b: Math.max(0.12, Math.min(1, b)),
  };
}

// Fill RGB: warm afternoon → sunset peach → cool slate bounce (photoreal civic).
export function computeFillDiffuse(dayPhase, daylight, stormCover = 0) {
  const d = clamp01(daylight);
  const s = clamp01(stormCover);
  const warmth = computeCinematicWarmth(dayPhase);
  const neon = computeNeonNightFactor(d, s);
  let r = 1.0 + warmth * 0.08 + neon * 0.02;
  let g = 0.92 + warmth * 0.05 + neon * 0.05;
  let b = 0.82 - warmth * 0.18 + neon * 0.16;
  const stormCool = 1 - s * 0.12;
  r *= stormCool;
  g *= stormCool;
  b = (b + s * 0.06) * stormCool;
  return {
    r: Math.max(0.2, Math.min(1, r)),
    g: Math.max(0.2, Math.min(1, g)),
    b: Math.max(0.2, Math.min(1, b)),
  };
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
// Exposure kept conservative so noon daylight on pale stone
// (capitol plaza, blast pad) keeps highlight headroom instead of clipping.
export const ACES_EXPOSURE = 1.05;
export const ACES_CONTRAST = 1.20;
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
export function tuneShadowGenerator(sg, daylight = 1, dayPhase = null, stormCover = 0) {
  const applied = {};
  if (!sg || typeof sg !== 'object') return applied;
  const d = clamp01(daylight);
  const s = clamp01(stormCover);
  const set = (key, value) => {
    try {
      if (typeof sg[key] === 'number') {
        sg[key] = value;
        applied[key] = value;
      }
    } catch { /* read-only build: skip */ }
  };
  // Higher bias — low values speckled every flat plaza/road with shadow acne.
  set('bias', 0.0045 + s * 0.0025);
  if (!('normalBias' in Object(sg)) || typeof sg.normalBias !== 'number') {
    // blur-exponential path: keep blurKernel where the host set it.
  } else {
    set('normalBias', 0.035);
  }
  set('darkness', computeShadowDarkness(daylight, dayPhase));
  if (typeof sg.blurKernel === 'number') {
    // Softer dusk/storm penumbra; tighter noon contact for photoreal civic stone.
    const soft = 12 + (1 - d) * 10 + s * 6;
    set('blurKernel', soft);
  }
  return applied;
}
