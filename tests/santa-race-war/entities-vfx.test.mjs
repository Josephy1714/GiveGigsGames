import test from 'node:test';
import assert from 'node:assert/strict';

import { computeChaseCameraTarget, computeSplitViewports } from '../../games/santa-race-war/src/world/camera.js';
import {
  MinimapRenderer,
  computeMinimapBounds,
  projectWorldToMinimap,
} from '../../games/santa-race-war/src/world/minimap.js';
import {
  InteractablesManager,
  computeTrainCrossingState,
} from '../../games/santa-race-war/src/entities/interactables.js';
import { VfxParticles } from '../../games/santa-race-war/src/world/particles.js';
import { createTrackSample, createVehicleState, DRIFT_TIERS, SURFACE_IDS } from '../../games/santa-race-war/src/contracts.js';

function makeOvalTrack(count = 64, rx = 120, rz = 80) {
  const samples = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const x = Math.cos(a) * rx;
    const z = Math.sin(a) * rz;
    const tx = -Math.sin(a) * rx;
    const tz = Math.cos(a) * rz;
    const tLen = Math.hypot(tx, tz) || 1;
    const tangent = { x: tx / tLen, y: 0, z: tz / tLen };
    const binormal = { x: tangent.z, y: 0, z: -tangent.x };
    const s = createTrackSample();
    s.t = i / count;
    s.pos = { x, y: Math.sin(a * 2) * 3, z };
    s.tangent = tangent;
    s.binormal = binormal;
    s.width = 16;
    samples.push(s);
  }
  return { samples };
}

test('computeChaseCameraTarget expands FOV from 58° to 74° on nitro', () => {
  const base = computeChaseCameraTarget({
    pos: { x: 0, y: 0, z: 0 },
    forward: { x: 0, y: 0, z: 1 },
    velocity: { x: 0, y: 0, z: 0 },
    speed: 0,
    nitroActive: false,
    aspect: 16 / 9,
  });
  assert.ok(Math.abs(base.fovDeg - 58) < 0.01, `expected ~58 deg, got ${base.fovDeg}`);

  const nitro = computeChaseCameraTarget({
    pos: { x: 0, y: 0, z: 0 },
    forward: { x: 0, y: 0, z: 1 },
    velocity: { x: 0, y: 0, z: 48 },
    speed: 48,
    nitroActive: true,
    aspect: 16 / 9,
  });
  assert.ok(Math.abs(nitro.fovDeg - 74) < 0.01, `expected ~74 deg on nitro, got ${nitro.fovDeg}`);
  assert.ok(nitro.fovRad > base.fovRad);
});

test('computeChaseCameraTarget rear-view flip puts camera in front looking back', () => {
  const normal = computeChaseCameraTarget({
    pos: { x: 10, y: 2, z: 20 },
    forward: { x: 0, y: 0, z: 1 },
    lookBack: false,
  });
  const rear = computeChaseCameraTarget({
    pos: { x: 10, y: 2, z: 20 },
    forward: { x: 0, y: 0, z: 1 },
    lookBack: true,
  });

  // Normal chase camera sits behind the car (z < 20) and looks ahead (z > 20)
  assert.ok(normal.position.z < 20);
  assert.ok(normal.target.z > 20);

  // Rear-view flips 180 degrees: sits in front (z > 20) and looks behind (z < 20)
  assert.ok(rear.position.z > 20);
  assert.ok(rear.target.z < 20);
  assert.equal(rear.lookBack, true);
});

test('computeChaseCameraTarget adapts distance/FOV on portrait mobile and applies Battle Lock-On bias', () => {
  const landscape = computeChaseCameraTarget({
    pos: { x: 0, y: 0, z: 0 },
    forward: { x: 0, y: 0, z: 1 },
    speed: 20,
    aspect: 16 / 9,
  });
  const portrait = computeChaseCameraTarget({
    pos: { x: 0, y: 0, z: 0 },
    forward: { x: 0, y: 0, z: 1 },
    speed: 20,
    aspect: 9 / 19.5,
  });
  assert.ok(portrait.fovDeg > landscape.fovDeg, 'portrait mobile should widen FOV');
  assert.ok(Math.abs(portrait.position.z) > Math.abs(landscape.position.z), 'portrait mobile should pull camera back');

  const locked = computeChaseCameraTarget({
    pos: { x: 0, y: 0, z: 0 },
    forward: { x: 0, y: 0, z: 1 },
    lockOnTarget: { x: 15, y: 0, z: 30 },
  });
  assert.ok(locked.lockOnBiasRad > 0, 'lock-on bias should steer toward rival on +X');
  assert.ok(locked.target.x > 0, 'camera look target should bias toward rival');
});

test('computeSplitViewports splits side-by-side on landscape and stacked on portrait', () => {
  const land = computeSplitViewports(16 / 9);
  assert.equal(land.length, 2);
  assert.deepEqual(land[0], { x: 0, y: 0, width: 0.5, height: 1 });
  assert.deepEqual(land[1], { x: 0.5, y: 0, width: 0.5, height: 1 });

  const port = computeSplitViewports(9 / 16);
  assert.equal(port.length, 2);
  assert.deepEqual(port[0], { x: 0, y: 0.5, width: 1, height: 0.5 });
  assert.deepEqual(port[1], { x: 0, y: 0, width: 1, height: 0.5 });
});

test('MinimapRenderer projects track and arena coordinates strictly inside canvas bounds', () => {
  const track = makeOvalTrack(80, 140, 90);
  const bounds = computeMinimapBounds(track, 164, 164, 14);

  for (const s of track.samples) {
    const { px, py } = projectWorldToMinimap(s.pos.x, s.pos.z, bounds);
    assert.ok(px >= 0 && px <= 164, `px out of bounds: ${px}`);
    assert.ok(py >= 0 && py <= 164, `py out of bounds: ${py}`);
  }

  // Verify +X maps right and +Z maps up (smaller py)
  const east = projectWorldToMinimap(140, 0, bounds);
  const west = projectWorldToMinimap(-140, 0, bounds);
  const north = projectWorldToMinimap(0, 90, bounds);
  const south = projectWorldToMinimap(0, -90, bounds);
  assert.ok(east.px > west.px);
  assert.ok(north.py < south.py);

  // Far out-of-bounds point must still clamp inside canvas bounds
  const extreme = projectWorldToMinimap(9999, -9999, bounds);
  assert.ok(extreme.px >= 0 && extreme.px <= 164);
  assert.ok(extreme.py >= 0 && extreme.py <= 164);

  // Headless MinimapRenderer safety
  const minimap = new MinimapRenderer(null, { track, width: 180, height: 180 });
  const proj = minimap.project(50, -30);
  assert.ok(proj.px >= 0 && proj.px <= 180);
  assert.ok(proj.py >= 0 && proj.py <= 180);
  minimap.setArena(62);
  const arenaProj = minimap.project(62, 0);
  assert.ok(arenaProj.px > 90 && arenaProj.px <= 180);
  minimap.render({ vehicles: [createVehicleState('p1', true)], stormRadius: 45 });
});

test('computeTrainCrossingState cycles cleanly through idle -> warning -> crossing -> idle', () => {
  const cfg = { periodSec: 24, warningSec: 3.5, crossingSec: 6.5, startOffsetSec: 0, crossingWidth: 46 };
  // idle window: 0 .. 14
  const sIdle = computeTrainCrossingState(2.0, cfg);
  assert.equal(sIdle.phase, 'idle');
  assert.equal(sIdle.gateClosedRatio, 0);
  assert.equal(sIdle.lampsActive, false);
  assert.equal(sIdle.trainVisible, false);

  // warning window: 14 .. 17.5
  const sWarn = computeTrainCrossingState(15.5, cfg);
  assert.equal(sWarn.phase, 'warning');
  assert.ok(sWarn.gateClosedRatio > 0 && sWarn.gateClosedRatio <= 1);
  assert.equal(sWarn.lampsActive, true);
  assert.equal(sWarn.trainVisible, true);
  assert.equal(sWarn.trainProgress, 0);

  // crossing window: 17.5 .. 24
  const sCrossStart = computeTrainCrossingState(17.51, cfg);
  const sCrossMid = computeTrainCrossingState(20.75, cfg);
  const sCrossEnd = computeTrainCrossingState(23.95, cfg);
  assert.equal(sCrossStart.phase, 'crossing');
  assert.equal(sCrossMid.phase, 'crossing');
  assert.equal(sCrossEnd.phase, 'crossing');
  assert.equal(sCrossMid.gateClosedRatio, 1);
  assert.ok(sCrossStart.trainProgress < sCrossMid.trainProgress);
  assert.ok(sCrossMid.trainProgress < sCrossEnd.trainProgress);
  assert.ok(sCrossMid.lateralOffset > -23 && sCrossMid.lateralOffset < 23);

  // wraps back to idle after periodSec
  const sWrap = computeTrainCrossingState(26.0, cfg);
  assert.equal(sWrap.phase, 'idle');
});

test('InteractablesManager spawns track interactables and handles item box respawn cycle', () => {
  const track = makeOvalTrack(80, 120, 80);
  const mgr = new InteractablesManager(null, {
    track,
    itemBoxRespawnSec: 4.5,
  });

  assert.equal(mgr.itemBoxes.length, 16, '4 clusters x 4 boxes = 16 item boxes');
  assert.equal(mgr.boostPads.length, 5);
  assert.equal(mgr.stuntRamps.length, 3);
  assert.equal(mgr.coins.length, 20);
  assert.equal(mgr.snowmen.length, 4);
  assert.equal(mgr.giftStacks.length, 3);
  assert.ok(mgr.train !== null, 'Sector 3 train crossing should be created');

  const box0 = mgr.itemBoxes[0];
  const player = createVehicleState('player', true);
  player.position = { x: box0.x, y: box0.y, z: box0.z };

  let picked = 0;
  mgr.update(0.05, [player], {
    onItemBoxPickup: () => {
      picked++;
    },
  });
  assert.equal(picked, 1);
  assert.equal(box0.active, false);

  // Move player away and advance 4.6s for respawn (step <= 0.1s per update)
  player.position = { x: 999, y: 0, z: 999 };
  for (let i = 0; i < 46; i++) {
    mgr.update(0.1, [player]);
  }
  assert.equal(box0.active, true, 'item box should respawn after 4.5s');
});

test('VfxParticles pooled emitters update cleanly without WebGL/DOM', () => {
  const vfx = new VfxParticles(null, { snowCount: 120, maxParticles: 96, maxSkidmarks: 64 });
  const veh = createVehicleState('p1', true);
  veh.position = { x: 4, y: 0, z: 12 };
  veh.speedMps = 25;
  veh.grounded = true;
  veh.driftActive = true;
  veh.driftTier = DRIFT_TIERS.MAGENTA;
  veh.nitroActive = true;
  veh.surfaceId = SURFACE_IDS.SNOW_DUSTED;

  vfx.emitExplosion({ x: 10, y: 1, z: 20 }, null, 16);
  vfx.update(1 / 60, { x: 0, y: 3, z: 0 }, [veh]);
  veh.position.z += 2.0;
  vfx.update(1 / 60, { x: 0, y: 3, z: 0 }, [veh]);

  assert.equal(vfx._snowMatrices.length, 120 * 16);
  assert.equal(vfx._pMatrices.length, 96 * 16);
  assert.equal(vfx._skidMatrices.length, 64 * 16);
  vfx.dispose();
});
