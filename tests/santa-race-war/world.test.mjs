import test from 'node:test';
import assert from 'node:assert/strict';

import { SURFACE_IDS } from '../../games/santa-race-war/src/contracts.js';
import { dot3, dist3, len3 } from '../../games/santa-race-war/src/core/math.js';
import { TRACK_DEFS, ARENA_DEFS, WORLD_CONNECTOR_ROADS, sampleArenaRampHeight } from '../../games/santa-race-war/src/data/tracks.js';
import { TrackSpline } from '../../games/santa-race-war/src/world/track-spline.js';
import { createTerrainHeightSampler, createTerrainMeshSampler, projectToConnector, sampleRecoveryFloor } from '../../games/santa-race-war/src/world/world-builder.js';

test('North Pole GP TrackSpline: closed loop, ~2.45 km arc length, ~600 samples, smooth seam', () => {
  const def = TRACK_DEFS['north-pole-gp'];
  const spline = new TrackSpline(def);

  assert.ok(spline.totalLength >= 2200 && spline.totalLength <= 2700, `Expected 2200..2700m, got ${spline.totalLength}`);
  assert.ok(spline.samples.length >= 540 && spline.samples.length <= 680, `Expected ~600 samples, got ${spline.samples.length}`);
  assert.equal(spline.checkpoints.length, 24);

  // Seam closure between last sample and sample 0
  const first = spline.samples[0];
  const last = spline.samples[spline.samples.length - 1];
  const seamGap = dist3(last.pos, first.pos);
  assert.ok(seamGap > 2.5 && seamGap < 5.5, `Expected ~4m seam step, got ${seamGap}`);
  assert.ok(dot3(last.tangent, first.tangent) > 0.98, 'Seam tangent should be smooth');
  assert.ok(dot3(last.normal, first.normal) > 0.95, 'Seam normal should close smoothly');

  // Monotonic s and t in [0, 1)
  for (let i = 1; i < spline.samples.length; i++) {
    assert.ok(spline.samples[i].s > spline.samples[i - 1].s);
    assert.ok(spline.samples[i].t >= 0 && spline.samples[i].t < 1);
  }

  // Verify 4 sectors and key surface IDs exist on the circuit
  const sectors = new Set(spline.samples.map((s) => s.sector));
  assert.equal(sectors.size, 4);
  const surfaces = new Set(spline.samples.map((s) => s.surfaceId));
  assert.ok(surfaces.has(SURFACE_IDS.ASPHALT));
  assert.ok(surfaces.has(SURFACE_IDS.SNOW_DUSTED));
  assert.ok(surfaces.has(SURFACE_IDS.BRIDGE_TIMBER));
  assert.ok(surfaces.has(SURFACE_IDS.BLACK_ICE));

  // Verify Glacier Viaduct reaches ~30m (+28m above plaza Y=2)
  const maxY = Math.max(...spline.samples.map((s) => s.pos.y));
  assert.ok(maxY >= 29.0 && maxY <= 32.0, `Expected Glacier Viaduct apex ~30m, got ${maxY}`);
});

test('TrackSpline parallel-transport frames: orthonormal across all samples', () => {
  const spline = new TrackSpline(TRACK_DEFS['north-pole-gp']);

  for (let i = 0; i < spline.samples.length; i++) {
    const s = spline.samples[i];
    assert.ok(Math.abs(len3(s.tangent) - 1) < 1e-4, `Sample ${i} tangent not unit`);
    assert.ok(Math.abs(len3(s.normal) - 1) < 1e-4, `Sample ${i} normal not unit`);
    assert.ok(Math.abs(len3(s.binormal) - 1) < 1e-4, `Sample ${i} binormal not unit`);
    assert.ok(Math.abs(dot3(s.tangent, s.normal)) < 1e-4, `Sample ${i} tangent/normal not orthogonal`);
    assert.ok(Math.abs(dot3(s.tangent, s.binormal)) < 1e-4, `Sample ${i} tangent/binormal not orthogonal`);
    assert.ok(Math.abs(dot3(s.normal, s.binormal)) < 1e-4, `Sample ${i} normal/binormal not orthogonal`);
  }
});

test('TrackSpline O(1) spatial hash projectPoint locates points accurately & evaluates branches', () => {
  const spline = new TrackSpline(TRACK_DEFS['north-pole-gp']);

  // Test cold lookups (hintIdx = -1) and hinted lookups across 20 spots including lateral offsets
  for (let k = 0; k < 20; k++) {
    const t = k / 20;
    const expected = spline.sampleAtT(t);
    const lat = (k % 2 === 0 ? 1 : -1) * 4.5;
    const testPos = {
      x: expected.pos.x + expected.binormal.x * lat + expected.normal.x * 0.4,
      y: expected.pos.y + expected.binormal.y * lat + expected.normal.y * 0.4,
      z: expected.pos.z + expected.binormal.z * lat + expected.normal.z * 0.4,
    };

    const coldProj = spline.projectPoint(testPos, -1);
    const hintedProj = spline.projectPoint(testPos, expected.sampleIndex);

    assert.ok(Math.abs(coldProj.lateralOffset - lat) < 0.75, `Lateral mismatch at t=${t}: ${coldProj.lateralOffset} vs ${lat}`);
    assert.ok(Math.abs(hintedProj.lateralOffset - lat) < 0.75);
    assert.ok(coldProj.isOnTrack);
    assert.ok(dist3(coldProj.pos, expected.pos) < 3.5);
    assert.ok(dist3(hintedProj.pos, coldProj.pos) < 1.0);
  }

  // Alternate branch evaluation (Frost Shortcut & Ice Shelf)
  const branches = spline.getAllBranches();
  assert.equal(branches.length, 2);
  const frostMid = spline.sampleBranchAt('frost-shortcut', 0.5);
  assert.ok(frostMid && frostMid.surfaceId === SURFACE_IDS.BLACK_ICE);
  const bProj = spline.projectWithBranches(frostMid.pos);
  assert.equal(bProj.source, 'frost-shortcut');
  assert.ok(bProj.distanceToCenterline < 0.5);
});

test('TrackSpline anti-cut >= 80% checkpoint validation, forward & reverse laps, wrong-way, and recovery', () => {
  const spline = new TrackSpline(TRACK_DEFS['north-pole-gp']);

  // 1. Valid forward lap (stepping every ~15m around the full loop)
  const fwdState = spline.createProgressState(1);
  const grid0 = spline.getGridTransform(0, 1);
  spline.updateLapProgress(fwdState, grid0.pos, { forward: grid0.forward });

  let completedForward = false;
  const steps = 180;
  for (let i = 1; i <= steps + 4; i++) {
    const t = ((i / steps) % 1);
    const sp = spline.sampleAtT(t);
    const res = spline.updateLapProgress(fwdState, sp.pos, { forward: sp.tangent });
    assert.equal(res.wrongWay, false);
    if (res.lapCompleted) completedForward = true;
  }
  assert.equal(completedForward, true);
  assert.equal(fwdState.completedLaps, 1);
  assert.equal(fwdState.lap, 2);
  assert.equal(fwdState.lastLapRejected, false);

  // 2. Anti-cut rejection: skip 50% of track and cross start/finish -> must NOT award a lap
  const cutState = spline.createProgressState(1);
  spline.updateLapProgress(cutState, spline.sampleAtT(0.02).pos);
  // Drive to 20% then teleport across to 85% and drive over start/finish
  for (let i = 1; i <= 10; i++) {
    spline.updateLapProgress(cutState, spline.sampleAtT(0.02 + i * 0.015).pos);
  }
  spline.updateLapProgress(cutState, spline.sampleAtT(0.86).pos);
  for (let i = 1; i <= 12; i++) {
    const t = (0.86 + i * 0.015) % 1;
    spline.updateLapProgress(cutState, spline.sampleAtT(t).pos);
  }
  assert.equal(cutState.completedLaps, 0);
  assert.equal(cutState.lap, 1);
  assert.equal(cutState.lastLapRejected, true);

  // 3. Valid reverse lap (direction = -1)
  const revState = spline.createProgressState(-1);
  const revGrid = spline.getGridTransform(0, -1);
  spline.updateLapProgress(revState, revGrid.pos, { forward: revGrid.forward });

  let completedReverse = false;
  for (let i = 1; i <= steps + 4; i++) {
    const t = 1 - ((i / steps) % 1);
    const sp = spline.sampleAtT(t >= 1 ? 0 : t);
    const revForward = { x: -sp.tangent.x, y: -sp.tangent.y, z: -sp.tangent.z };
    const res = spline.updateLapProgress(revState, sp.pos, { forward: revForward });
    assert.equal(res.wrongWay, false);
    if (res.lapCompleted) completedReverse = true;
  }
  assert.equal(completedReverse, true);
  assert.equal(revState.completedLaps, 1);
  assert.equal(revState.lap, 2);

  // 4. Wrong-way detection & recovery transform
  const mid = spline.sampleAtT(0.25);
  const wrongRes = spline.updateLapProgress(fwdState, mid.pos, {
    forward: { x: -mid.tangent.x, y: -mid.tangent.y, z: -mid.tangent.z },
  });
  assert.equal(wrongRes.wrongWay, true);

  const recRev = spline.getRecoveryTransform(mid.pos, -1);
  assert.ok(dot3(recRev.forward, mid.tangent) < -0.99);
  assert.ok(recRev.pos.y > mid.pos.y);
});

test('ARENA_DEFS snowglobe-colosseum: 160m 3-tier arena, 8 spawns, 12 item boxes, 6 boost pads, 24 gift nodes', () => {
  const arena = ARENA_DEFS['snowglobe-colosseum'];
  assert.ok(arena);
  assert.equal(arena.size, 160);
  assert.equal(arena.sides, 8);
  assert.equal(arena.wallBankDeg, 12);
  assert.equal(arena.treeHeight, 90);

  assert.equal(arena.tiers.lowerRink.y, 0);
  assert.equal(arena.tiers.lowerRink.surfaceId, SURFACE_IDS.BLACK_ICE);
  assert.equal(arena.tiers.centralTurntable.y, 2.5);
  assert.equal(arena.tiers.midRing.y, 1.2);
  assert.equal(arena.tiers.cornerGiftDecks.length, 4);
  for (const deck of arena.tiers.cornerGiftDecks) {
    assert.equal(deck.y, 6.5);
  }

  assert.equal(arena.ramps.length, 8);
  assert.equal(arena.spawnPads.length, 8);
  assert.equal(arena.itemBoxes.length, 12);
  assert.equal(arena.boostPads.length, 6);
  assert.equal(arena.giftNodes.length, 24);
});

test('Terrain height sampler carves lake & arena basins and raises alpine perimeter ridges', () => {
  const spline = new TrackSpline(TRACK_DEFS['north-pole-gp']);
  const heightAt = createTerrainHeightSampler(spline);

  // Snowglobe Colosseum center carved below Y=0 rink
  assert.ok(heightAt(0, 0) < -1.0);
  // Frozen Lake basin carved below Y=0 ice sheet
  assert.ok(heightAt(-125, 220) < -3.0);
  // Outer alpine ridge rises dramatically
  assert.ok(heightAt(650, 0) > 35.0);
  // Start straight roadbed sits cleanly just under road surface (Y=2.0)
  const hStart = heightAt(0, -290);
  assert.ok(hStart > 0.5 && hStart < 1.9, `Expected roadbed under Y=2.0, got ${hStart}`);
});

test('Recovery sees all connector and Colosseum floors while preserving clearance under the viaduct', () => {
  const trackSpline = new TrackSpline(TRACK_DEFS['north-pole-gp']);
  const world = {
    trackSpline,
    arenaData: ARENA_DEFS['snowglobe-colosseum'],
    connectorRoads: WORLD_CONNECTOR_ROADS,
    meshHeightAt: createTerrainHeightSampler(trackSpline, { carveConnectors: true }),
  };
  for (const road of WORLD_CONNECTOR_ROADS) {
    const { x, y, z } = road.nodes[1];
    assert.ok(Math.abs(projectToConnector(x, z, road).y - y) < 0.001);
    assert.ok(sampleRecoveryFloor(world, { x, y: y - 1, z }) >= y - 0.001);
    const gate = road.nodes.at(-1);
    assert.ok(sampleRecoveryFloor(world, { ...gate, y: -1 }) >= 1.17);
  }
  assert.equal(sampleRecoveryFloor(world, { x: 0, y: -1, z: -25 }), 0);
  const bridge = trackSpline.samples.find((s) => s.zone === 'glacier-viaduct' && s.pos.y > 22);
  const under = { ...bridge.pos, y: bridge.pos.y - 5 };
  assert.ok(sampleRecoveryFloor(world, under) < under.y);
});

test('Ground-level shortcuts sit on the terrain and join the parent road', () => {
  for (const tid of Object.keys(TRACK_DEFS)) {
    const spline = new TrackSpline(TRACK_DEFS[tid]);
    spline.clampBranchHeightsToTerrain(createTerrainHeightSampler(spline));
    const heightAt = createTerrainHeightSampler(spline);
    for (const branch of spline.getAllBranches()) {
      const start = branch.samples[0];
      const end = branch.samples[branch.samples.length - 1];
      const startProj = spline.projectPoint(start.pos);
      const endProj = spline.projectPoint(end.pos);
      assert.ok(Math.hypot(start.pos.x - startProj.pos.x, start.pos.z - startProj.pos.z) < 1.2, `${tid} ${branch.id} entry must meet the parent road`);
      assert.ok(Math.hypot(end.pos.x - endProj.pos.x, end.pos.z - endProj.pos.z) < 1.2, `${tid} ${branch.id} exit must meet the parent road`);
      const startSurf = startProj.pos.y + (startProj.binormal?.y || 0) * (startProj.lateralOffset || 0);
      const endSurf = endProj.pos.y + (endProj.binormal?.y || 0) * (endProj.lateralOffset || 0);
      assert.ok(Math.abs(start.pos.y - startSurf) < 0.25, `${tid} ${branch.id} entry height must match the parent road`);
      assert.ok(Math.abs(end.pos.y - endSurf) < 0.25, `${tid} ${branch.id} exit height must match the parent road`);
      for (const join of [start, end]) {
        for (const lat of [-join.halfWidth, join.halfWidth]) {
          const x = join.pos.x + join.binormal.x * lat;
          const y = join.pos.y + join.binormal.y * lat;
          const z = join.pos.z + join.binormal.z * lat;
          const edgeProj = spline.projectPoint({ x, y, z });
          const edgeSurf = edgeProj.pos.y + (edgeProj.binormal?.y || 0) * (edgeProj.lateralOffset || 0);
          assert.ok(
            Math.abs(y - edgeSurf) < 0.16,
            `${tid} ${branch.id} join edge floats ${(y - edgeSurf).toFixed(2)}m off the parent road`
          );
        }
      }

      for (const sample of branch.samples) {
        if (sample.pos.y > 14.2) continue;
        const terr = heightAt(sample.pos.x, sample.pos.z);
        const gap = sample.pos.y - terr;
        assert.ok(gap >= 0.14 && gap <= 0.62, `${tid} ${branch.id} t=${sample.t.toFixed(2)} floats ${gap.toFixed(2)}m above terrain`);
      }
    }
  }
});

test('Shortcut joins merge with the parent heading and recovery stays on the cut', () => {
  for (const tid of Object.keys(TRACK_DEFS)) {
    const spline = new TrackSpline(TRACK_DEFS[tid]);
    for (const branch of spline.getAllBranches()) {
      const start = branch.samples[0];
      const end = branch.samples[branch.samples.length - 1];
      const startProj = spline.projectPoint(start.pos);
      const endProj = spline.projectPoint(end.pos);
      assert.ok(dot3(start.tangent, startProj.tangent) > 0.95, `${tid} ${branch.id} entry heading must follow the parent road`);
      assert.ok(dot3(end.tangent, endProj.tangent) > 0.95, `${tid} ${branch.id} exit heading must follow the parent road`);

      const early = spline.sampleBranchAtS(branch.id, 12);
      const late = spline.sampleBranchAtS(branch.id, Math.max(0, branch.totalLength - 12));
      const earlyParent = spline.projectPoint(early.pos);
      const lateParent = spline.projectPoint(late.pos);
      assert.ok(dot3(early.tangent, earlyParent.tangent) > 0.9, `${tid} ${branch.id} entry lead must stay aligned with the parent road`);
      assert.ok(dot3(late.tangent, lateParent.tangent) > 0.9, `${tid} ${branch.id} exit lead must stay aligned with the parent road`);

      let minRadius = Infinity;
      const samples = branch.samples;
      for (let i = 1; i < samples.length - 1; i++) {
        const a = samples[i - 1].pos;
        const b = samples[i].pos;
        const c = samples[i + 1].pos;
        const ab = Math.hypot(b.x - a.x, b.z - a.z);
        const bc = Math.hypot(c.x - b.x, c.z - b.z);
        const ca = Math.hypot(a.x - c.x, a.z - c.z);
        const area = Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)) * 0.5;
        if (area < 1e-6) continue;
        minRadius = Math.min(minRadius, (ab * bc * ca) / (4 * area));
      }
      assert.ok(minRadius >= 12, `${tid} ${branch.id} join radius ${minRadius.toFixed(1)}m is too tight to drive`);
    }
  }

  const village = new TrackSpline(TRACK_DEFS['village-colosseum-dash']);
  const mid = village.sampleBranchAt('gingerbread-alley', 0.62);
  const state = village.createProgressState(1);
  village.updateLapProgress(state, village.sampleAtT(0.05).pos, { forward: village.sampleAtT(0.05).tangent });
  const along = village.updateLapProgress(state, mid.pos, { forward: mid.tangent });
  assert.equal(along.wrongWay, false, 'Driving Gingerbread Market Cut must not flag wrong way');

  const rec = village.getRecoveryTransform(mid.pos, 1);
  const back = village.projectToBranch('gingerbread-alley', rec.pos);
  assert.ok(back.distanceToCenterline < 4, `Recovery left the shortcut, branch distance ${back.distanceToCenterline}`);
});

test('Rendered snow stays under shortcut pavement so the road can be driven cleanly', () => {
  for (const tid of Object.keys(TRACK_DEFS)) {
    const spline = new TrackSpline(TRACK_DEFS[tid]);
    spline.clampBranchHeightsToTerrain(createTerrainHeightSampler(spline));
    const heightAt = createTerrainHeightSampler(spline);
    const meshHeightAt = createTerrainMeshSampler(heightAt, spline);
    for (const branch of spline.getAllBranches()) {
      for (const sample of branch.samples) {
        for (const lat of [-sample.halfWidth, 0, sample.halfWidth]) {
          const x = sample.pos.x + (sample.binormal?.x || 0) * lat;
          const y = sample.pos.y + (sample.binormal?.y || 0) * lat;
          const z = sample.pos.z + (sample.binormal?.z || 0) * lat;
          const mesh = meshHeightAt(x, z);
          assert.ok(
            mesh <= y - 0.06,
            `${tid} ${branch.id} snow mesh cuts ${ (mesh - y).toFixed(2) }m through the shortcut`
          );
        }
      }
    }
  }
});

test('Colosseum ramps ease into the ring and overlap the deck edge at matching height', () => {
  const arena = ARENA_DEFS['snowglobe-colosseum'];
  for (const ramp of arena.ramps) {
    const deck = arena.tiers.cornerGiftDecks[ramp.cornerIndex];
    const endDist = Math.hypot(ramp.end.x - deck.x, ramp.end.z - deck.z);
    assert.ok(endDist < deck.width * 0.5 && endDist > deck.width * 0.5 - 0.1);
    assert.equal(sampleArenaRampHeight(ramp, 0), arena.tiers.midRing.y);
    assert.ok(Math.abs(sampleArenaRampHeight(ramp, 1) - deck.y) < 1e-6);
    assert.ok(sampleArenaRampHeight(ramp, 0.01) - ramp.start.y < 0.01);
    assert.ok(deck.y - sampleArenaRampHeight(ramp, 0.99) < 0.01);
  }
});
