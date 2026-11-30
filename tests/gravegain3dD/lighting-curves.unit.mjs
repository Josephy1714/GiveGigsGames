// BUILD-17 lighting-curve unit tests (Node, no browser/Babylon needed).
// Run: node tests/gravegain3dD/lighting-curves.unit.mjs
import { strict as assert } from 'node:assert';
import {
  computeDaylight,
  computeRimIntensity,
  computeFillIntensity,
  computeShadowDarkness,
  computeBlobAlpha,
  applyToneMappingDefaults,
  tuneShadowGenerator,
  ACES_EXPOSURE,
  ACES_CONTRAST,
  MAX_EXPOSURE,
} from '../../games/gravegain3dD/lighting-curves.js';

const approx = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

// Daylight: noon ~1, midnight ~0, matches the sky/Slice7 formula.
assert.ok(approx(computeDaylight(0.25), 1), 'noon daylight must be 1');
assert.ok(approx(computeDaylight(0.75), 0), 'midnight daylight must be 0');
assert.ok(computeDaylight(0) > 0 && computeDaylight(0) < 1, 'horizon is mid');
assert.equal(computeDaylight(NaN), 0.5, 'non-finite dayPhase falls back neutral');

// Rim: stronger at night than at noon, storm damps it, never zero/negative.
{
  const noon = computeRimIntensity(1, 0);
  const night = computeRimIntensity(0, 0);
  const storm = computeRimIntensity(0, 1);
  assert.ok(night > noon, `rim night (${night}) must exceed noon (${noon})`);
  assert.ok(storm < night && storm > 0, 'storm damps rim but keeps it positive');
  assert.ok(noon > 0, 'rim never fully off');
}

// Fill: steadier than rim across the cycle, always positive.
{
  const noon = computeFillIntensity(1, 0);
  const night = computeFillIntensity(0, 0);
  assert.ok(noon > 0 && night > 0, 'fill always positive');
  assert.ok(Math.abs(noon - night) < Math.abs(computeRimIntensity(1, 0) - computeRimIntensity(0, 0)),
    'fill swing must be smaller than rim swing');
}

// Shadow darkness + blob alpha scale with daylight, storm softens blobs.
{
  assert.ok(computeShadowDarkness(1) > computeShadowDarkness(0), 'noon shadows deeper');
  assert.ok(computeBlobAlpha(1, 0) > computeBlobAlpha(0, 0), 'blob stronger in sun');
  assert.ok(computeBlobAlpha(1, 1) < computeBlobAlpha(1, 0), 'storm softens blob');
}

// Tone mapping: fills defaults, never clobbers artist values within cap, clamps over-bright exposure.
{
  const ip = { toneMappingEnabled: false, toneMappingType: 0, exposure: 1.0, contrast: 1.0 };
  const r = applyToneMappingDefaults(ip, 1);
  assert.ok(r.applied && r.enabled && r.type && r.exposure && r.contrast, 'defaults applied');
  assert.equal(ip.toneMappingType, 1);
  assert.equal(ip.exposure, ACES_EXPOSURE);
  assert.equal(ip.contrast, ACES_CONTRAST);
  const tuned = { toneMappingEnabled: true, toneMappingType: 1, exposure: 1.05, contrast: 1.1 };
  const r2 = applyToneMappingDefaults(tuned, 1);
  assert.ok(r2.applied && !r2.exposure && !r2.contrast, 'artist values preserved');
  assert.equal(tuned.exposure, 1.05, 'in-range artist exposure untouched');
  const over = { toneMappingEnabled: true, toneMappingType: 1, exposure: 1.4, contrast: 1.1 };
  const r3 = applyToneMappingDefaults(over, 1);
  assert.ok(r3.applied && r3.exposure && !r3.contrast, 'over-bright exposure clamped');
  assert.equal(over.exposure, MAX_EXPOSURE, 'exposure clamped to MAX_EXPOSURE');
  assert.equal(applyToneMappingDefaults(null, 1).applied, false, 'missing ip is safe');
}

// Shadow tuning: only touches existing numeric props.
{
  const sg = { bias: 0, darkness: 0 };
  const applied = tuneShadowGenerator(sg, 1);
  assert.equal(sg.bias, 0.0016);
  assert.ok(sg.darkness > 0, 'darkness set from daylight curve');
  assert.ok(!('normalBias' in applied), 'absent normalBias untouched');
  assert.deepEqual(tuneShadowGenerator(null), {}, 'null generator is safe');
  const sg2 = { bias: 0, normalBias: 0, darkness: 0 };
  tuneShadowGenerator(sg2, 0.5);
  assert.equal(sg2.normalBias, 0.018);
}

console.log('lighting-curves.unit.mjs: all BUILD-17 lighting curve tests passed.');
