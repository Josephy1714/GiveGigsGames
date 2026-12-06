// GraveGain3dD: 40 ms frame-generation pacer, pixel-budget scaling, and adaptive quality governor.
// Pure ES module (DOM/Babylon-free) so Node unit tests can exercise it directly.

export const TARGET_FRAME_MS = 40;
export const HARDWARE_FRAME_MS = 16.67;

const BASE_SCALES = [1.0, 1.18, 1.45, 1.8];
const PIXEL_BUDGETS = [2_300_000, 1_650_000, 1_150_000, 720_000];

export const QUALITY_PROFILES = Object.freeze([
  Object.freeze({
    tier: 0,
    name: 'Ultra',
    shadowRefreshRate: 2,
    glowEnabled: true,
    // Restrained bloom — photoreal civic dusk over neon wash.
    glowIntensity: 0.46,
    vehicleVisualRange: 240,
    volumetricCarBudget: 40,
    volumetricRange: 180,
    volumetricDualPass: true,
    cameraMaxZ: 1250,
    minimapInterval: 0.06,
    // Env realism flags consumed by env-materials / sky quality gates.
    envPbr: true,
    envBump: true,
    envBounceLight: true,
    waterDetail: true,
  }),
  Object.freeze({
    tier: 1,
    name: 'High',
    shadowRefreshRate: 4,
    glowEnabled: true,
    glowIntensity: 0.40,
    vehicleVisualRange: 195,
    volumetricCarBudget: 28,
    volumetricRange: 145,
    volumetricDualPass: true,
    cameraMaxZ: 980,
    minimapInterval: 0.08,
    envPbr: true,
    envBump: true,
    envBounceLight: true,
    waterDetail: true,
  }),
  Object.freeze({
    tier: 2,
    name: 'Balanced',
    shadowRefreshRate: 0,
    glowEnabled: false,
    glowIntensity: 0.30,
    vehicleVisualRange: 150,
    volumetricCarBudget: 18,
    volumetricRange: 115,
    volumetricDualPass: false,
    cameraMaxZ: 760,
    minimapInterval: 0.12,
    envPbr: false,
    envBump: false,
    envBounceLight: false,
    waterDetail: true,
  }),
  Object.freeze({
    tier: 3,
    name: 'MaxPerf',
    shadowRefreshRate: 0,
    glowEnabled: false,
    glowIntensity: 0.24,
    vehicleVisualRange: 115,
    volumetricCarBudget: 10,
    volumetricRange: 85,
    volumetricDualPass: false,
    cameraMaxZ: 580,
    minimapInterval: 0.16,
    envPbr: false,
    envBump: false,
    envBounceLight: false,
    waterDetail: false,
  }),
]);

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Computes hardwareScalingLevel per quality tier, respecting baseline scales
 * and capping total backing-store pixels to tier pixel budgets.
 */
export function computePixelBudgetScales(dpr = 1, width = 1280, height = 720) {
  const safeDpr = Number.isFinite(dpr) && dpr > 0 ? clamp(dpr, 1, 3) : 1;
  const safeW = Number.isFinite(width) && width > 0 ? width : 1280;
  const safeH = Number.isFinite(height) && height > 0 ? height : 720;
  // Engine runs with adaptToDeviceRatio=false, so CSS pixels map 1:1 before scaling;
  // lightly weight ultra-high-DPR (>2) viewports so mobile retina stays cool.
  const effectiveDprFactor = safeDpr > 2 ? 1.15 : 1.0;
  const rawPixels = safeW * safeH * effectiveDprFactor;

  const scales = [];
  let prev = 1.0;
  for (let i = 0; i < PIXEL_BUDGETS.length; i++) {
    const budgetScale = Math.sqrt(rawPixels / PIXEL_BUDGETS[i]);
    const raw = Math.max(BASE_SCALES[i], budgetScale, prev);
    const clamped = Math.round(clamp(raw, 1.0, 2.4) * 100) / 100;
    scales.push(clamped);
    prev = clamped;
  }
  return scales;
}

/**
 * Phase-locked frame pacer targeting 40 ms (25 Hz) frame generation without
 * catch-up bursts after long pauses or tab switches.
 */
export function createFramePacer({ targetFrameMs = TARGET_FRAME_MS, jitterToleranceMs = 3.5 } = {}) {
  const stepMs = Number.isFinite(targetFrameMs) && targetFrameMs > 0 ? targetFrameMs : TARGET_FRAME_MS;
  const tolMs = Number.isFinite(jitterToleranceMs) && jitterToleranceMs >= 0 ? jitterToleranceMs : 3.5;

  let initialized = false;
  let lastRenderMs = 0;
  let nextDueMs = 0;

  function reset() {
    initialized = false;
    lastRenderMs = 0;
    nextDueMs = 0;
  }

  function shouldRender(nowMs, force = false) {
    if (!Number.isFinite(nowMs)) return { render: true, frameSeconds: stepMs / 1000 };

    if (!initialized || force) {
      const frameSeconds = initialized ? Math.max(0.001, (nowMs - lastRenderMs) / 1000) : stepMs / 1000;
      initialized = true;
      lastRenderMs = nowMs;
      nextDueMs = nowMs + stepMs;
      return { render: true, frameSeconds };
    }

    if (nowMs + tolMs < nextDueMs) {
      return { render: false, frameSeconds: 0 };
    }

    const frameSeconds = Math.max(0.001, (nowMs - lastRenderMs) / 1000);
    lastRenderMs = nowMs;

    // Advance phase cleanly; resync if stalled more than one full target interval.
    nextDueMs += stepMs;
    if (nowMs - nextDueMs > stepMs) {
      nextDueMs = nowMs + stepMs;
    }

    return { render: true, frameSeconds };
  }

  return { shouldRender, reset, targetFrameMs: stepMs };
}

/**
 * Adaptive quality governor that monitors both CPU/GPU frame generation time
 * and actual inter-frame interval against the 40 ms target.
 */
export function createQualityGovernor({
  targetFrameMs = TARGET_FRAME_MS,
  initialTier = 0,
  minTier = 0,
  maxTier = 3,
} = {}) {
  const targetMs = Number.isFinite(targetFrameMs) && targetFrameMs > 0 ? targetFrameMs : TARGET_FRAME_MS;
  let loTier = clamp(minTier | 0, 0, QUALITY_PROFILES.length - 1);
  const hiTier = clamp(maxTier | 0, loTier, QUALITY_PROFILES.length - 1);
  let tier = clamp(initialTier | 0, loTier, hiTier);

  const ewmaAlpha = 0.15;
  let ewmaGenMs = targetMs * 0.5;
  let ewmaIntervalMs = targetMs;
  let hasEwma = false;

  let winGenSum = 0;
  let winIntervalSum = 0;
  let winWallMs = 0;
  let winFrames = 0;
  let slowWindows = 0;
  let fastWindows = 0;

  function resetWindow() {
    winGenSum = 0;
    winIntervalSum = 0;
    winWallMs = 0;
    winFrames = 0;
    slowWindows = 0;
    fastWindows = 0;
  }

  function setTier(nextTier) {
    const clamped = clamp(nextTier | 0, loTier, hiTier);
    const changed = clamped !== tier;
    tier = clamped;
    if (changed) resetWindow();
    return tier;
  }

  function setMinTier(nextMin) {
    loTier = clamp(nextMin | 0, 0, hiTier);
    if (tier < loTier) {
      tier = loTier;
      resetWindow();
    }
    return loTier;
  }

  function recordFrame(frameGenMs, frameIntervalMs) {
    const gen = Number.isFinite(frameGenMs) && frameGenMs >= 0 ? Math.min(frameGenMs, 250) : 0;
    const interval = Number.isFinite(frameIntervalMs) && frameIntervalMs > 0 ? Math.min(frameIntervalMs, 250) : targetMs;

    if (!hasEwma) {
      ewmaGenMs = gen;
      ewmaIntervalMs = interval;
      hasEwma = true;
    } else {
      ewmaGenMs = ewmaGenMs + (gen - ewmaGenMs) * ewmaAlpha;
      ewmaIntervalMs = ewmaIntervalMs + (interval - ewmaIntervalMs) * ewmaAlpha;
    }

    winGenSum += gen;
    winIntervalSum += interval;
    winWallMs += interval;
    winFrames++;

    let changed = false;
    if (winWallMs >= 850 && winFrames >= 8) {
      const genMean = winGenSum / winFrames;
      const intervalMean = winIntervalSum / winFrames;

      winGenSum = 0;
      winIntervalSum = 0;
      winWallMs = 0;
      winFrames = 0;

      const isSlow = genMean > targetMs * 0.75 || intervalMean > targetMs * 1.12;
      const isFast = genMean < targetMs * 0.50 && intervalMean <= targetMs * 1.06;

      slowWindows = isSlow ? slowWindows + 1 : 0;
      fastWindows = isFast ? fastWindows + 1 : 0;

      let nextTier = tier;
      if (slowWindows >= 2) {
        nextTier = Math.min(hiTier, tier + 1);
      } else if (fastWindows >= 4) {
        nextTier = Math.max(loTier, tier - 1);
      }

      if (nextTier !== tier) {
        tier = nextTier;
        changed = true;
        resetWindow();
      }
    }

    return {
      changed,
      tier,
      profile: QUALITY_PROFILES[tier],
      frameGenMs: ewmaGenMs,
      frameIntervalMs: ewmaIntervalMs,
    };
  }

  function getState() {
    return {
      tier,
      profile: QUALITY_PROFILES[tier],
      frameGenMs: ewmaGenMs,
      frameIntervalMs: ewmaIntervalMs,
      targetFrameMs: targetMs,
    };
  }

  return {
    recordFrame,
    setTier,
    setMinTier,
    resetWindow,
    getState,
  };
}
