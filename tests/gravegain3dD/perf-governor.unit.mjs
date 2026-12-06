// Unit tests for the 40 ms frame pacer, pixel budget scales, and quality governor.
// Run: node tests/gravegain3dD/perf-governor.unit.mjs
import { strict as assert } from 'node:assert';
import {
  TARGET_FRAME_MS,
  QUALITY_PROFILES,
  computePixelBudgetScales,
  createFramePacer,
  createQualityGovernor,
} from '../../games/gravegain3dD/perf-governor.js';

assert.equal(TARGET_FRAME_MS, 40, 'target frame generation must be 40 ms');
assert.equal(QUALITY_PROFILES.length, 4, 'must expose 4 quality tiers');

// 1. Pixel budget scales: monotonic, clamped [1.0, 2.4], respects large 4K displays
{
  const hd = computePixelBudgetScales(1, 1280, 720);
  assert.deepEqual(hd, [1.0, 1.18, 1.45, 1.8], '1280x720 retains crisp baseline scales');

  const uhd = computePixelBudgetScales(1, 3840, 2160);
  assert.ok(uhd[0] >= 1.85 && uhd[0] <= 2.4, `4K tier 0 (${uhd[0]}) should downscale to pixel budget`);
  for (let i = 1; i < uhd.length; i++) {
    assert.ok(uhd[i] >= uhd[i - 1], 'scales must be monotonically non-decreasing');
    assert.ok(uhd[i] <= 2.4, 'scales must stay clamped <= 2.4');
  }
}

// 2. Frame pacer: 60Hz (16.67 ms) and 120Hz (8.33 ms) pace to ~40 ms average without catch-up bursts
{
  for (const rAfStep of [1000 / 60, 1000 / 120]) {
    const pacer = createFramePacer({ targetFrameMs: 40 });
    const renderTimes = [];
    for (let t = 0; t <= 4000; t += rAfStep) {
      const res = pacer.shouldRender(t);
      if (res.render) renderTimes.push(t);
    }
    const intervals = [];
    for (let i = 1; i < renderTimes.length; i++) {
      intervals.push(renderTimes[i] - renderTimes[i - 1]);
    }
    const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    assert.ok(Math.abs(mean - 40) <= 2.0, `rAF step ${rAfStep.toFixed(2)}ms paced to ${mean.toFixed(2)}ms`);

    // Simulate a 500 ms tab-switch pause: must render once on wake, then skip the next <36 ms tick
    const lastT = renderTimes[renderTimes.length - 1];
    const wake = pacer.shouldRender(lastT + 500);
    assert.equal(wake.render, true, 'first tick after long pause renders immediately');
    const immediateNext = pacer.shouldRender(lastT + 500 + rAfStep);
    assert.equal(immediateNext.render, false, 'must not burst catch-up frames after long pause');
  }
}

// 3. Frame pacer: slow frames (55 ms, SwiftShader) never skip a frame
{
  const pacer = createFramePacer({ targetFrameMs: 40 });
  for (let i = 0; i < 20; i++) {
    const res = pacer.shouldRender(i * 55);
    assert.equal(res.render, true, `slow 55ms frame #${i} must always render`);
  }
}

// 4. Quality governor: degrades on >30 ms gen or >45 ms interval, upgrades with hysteresis
{
  const gov = createQualityGovernor({ targetFrameMs: 40, initialTier: 0, minTier: 0, maxTier: 3 });

  // 2 slow windows (~2s of 36 ms gen time at 40 ms interval) -> degrade from tier 0 to 1
  let degradedTo = 0;
  for (let i = 0; i < 60; i++) {
    const res = gov.recordFrame(36, 40);
    if (res.changed) degradedTo = res.tier;
  }
  assert.equal(degradedTo, 1, 'must degrade to tier 1 after sustained >30ms frame gen');

  // 1 slow window with interval > 44.8ms, then keep degrading up to 3
  for (let i = 0; i < 160; i++) {
    gov.recordFrame(22, 48);
  }
  assert.equal(gov.getState().tier, 3, 'must degrade to maxTier 3 when frame interval exceeds 44.8ms');

  // Fast frames (<20ms gen, 40ms interval): should stay at 3 for 1 window, then upgrade smoothly after 4 fast windows
  gov.resetWindow();
  for (let i = 0; i < 22; i++) {
    gov.recordFrame(12, 40);
  }
  assert.equal(gov.getState().tier, 3, 'hysteresis prevents immediate upgrade after single fast window');

  for (let i = 0; i < 100; i++) {
    gov.recordFrame(12, 40);
  }
  assert.ok(gov.getState().tier < 3, `must upgrade tier when fast frames sustain (got ${gov.getState().tier})`);

  // Respect minTier floor
  gov.setTier(2);
  gov.setMinTier(2);
  for (let i = 0; i < 200; i++) gov.recordFrame(5, 40);
  assert.equal(gov.getState().tier, 2, 'must never upgrade below minTier');
}

console.log('perf-governor.unit.mjs: all 40 ms pacer and quality governor tests passed.');
