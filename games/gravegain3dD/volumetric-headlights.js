// GraveGain3dD: GPU-instanced volumetric fog headlight cones for all cars.
// Uses only 3 Babylon thin-instanced draw calls total (civilian outer fog cone,
// civilian forward-scattering inner core, and police cyan-white fog cone).
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';

const MAX_CARS = 48;
const CONES_PER_CAR = 2;
const MAX_CONES = MAX_CARS * CONES_PER_CAR;

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function buildVolumetricConeMesh(name, scene, {
  nearDiam,
  farDiam,
  tessellation = 12,
  subdivisions = 6,
  coreBoost = 1.0,
}) {
  const mesh = BABYLON.MeshBuilder.CreateCylinder(name, {
    diameterTop: farDiam,
    diameterBottom: nearDiam,
    height: 1,
    tessellation,
    subdivisions,
  }, scene);

  const pos = mesh.getVerticesData('position');
  const colors = new Float32Array((pos.length / 3) * 4);

  for (let i = 0, c = 0; i < pos.length; i += 3, c += 4) {
    const ox = pos[i];
    const oy = pos[i + 1]; // -0.5 .. +0.5 along cylinder axis
    const oz = pos[i + 2];
    const t = clamp01(oy + 0.5); // 0 at headlight lens, 1 at far tip

    // Re-orient cylinder from +Y axis to +Z forward with subtle road-skimming pitch.
    const yLocal = -oz;
    pos[i] = ox;
    pos[i + 1] = yLocal - 0.35 * t;
    pos[i + 2] = t;

    const radial = Math.hypot(ox, oz);
    let alpha = 0;
    if (radial > 0.001 && t > 0.001 && t < 0.999) {
      const rampIn = Math.min(1, t / 0.09);
      const mieFalloff = Math.pow(1 - t, 1.35);
      const mistBias = yLocal < 0 ? 1.15 : 0.85;
      alpha = clamp01(rampIn * mieFalloff * mistBias * coreBoost);
    }

    colors[c] = 1;
    colors[c + 1] = 1;
    colors[c + 2] = 1;
    colors[c + 3] = alpha;
  }

  mesh.setVerticesData('position', pos);
  mesh.setVerticesData('color', colors);
  mesh.hasVertexAlpha = true;
  mesh.isPickable = false;
  mesh.applyFog = false;
  mesh.doNotSyncBoundingInfo = true;
  try { mesh.receiveShadows = false; } catch { /* optional flag */ }
  return mesh;
}

function makeFogBeamMaterial(name, scene, emissiveRgb) {
  const mat = new BABYLON.StandardMaterial(name, scene);
  mat.diffuseColor = new BABYLON.Color3(0, 0, 0);
  mat.specularColor = new BABYLON.Color3(0, 0, 0);
  mat.emissiveColor = new BABYLON.Color3(emissiveRgb[0], emissiveRgb[1], emissiveRgb[2]);
  mat.disableLighting = true;
  mat.disableDepthWrite = true;
  mat.backFaceCulling = false;
  mat.alphaMode = BABYLON.Engine.ALPHA_ADD;
  mat.alpha = 0;
  return mat;
}

function writeConeMatrix(buf, coneIdx, wx, wy, wz, yaw, wScale, len) {
  const o = coneIdx * 16;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  buf[o] = cy * wScale;
  buf[o + 1] = 0;
  buf[o + 2] = -sy * wScale;
  buf[o + 3] = 0;

  buf[o + 4] = 0;
  buf[o + 5] = wScale;
  buf[o + 6] = 0;
  buf[o + 7] = 0;

  buf[o + 8] = sy * len;
  buf[o + 9] = 0;
  buf[o + 10] = cy * len;
  buf[o + 11] = 0;

  buf[o + 12] = wx;
  buf[o + 13] = wy;
  buf[o + 14] = wz;
  buf[o + 15] = 1;
}

export function createVolumetricHeadlights(scene) {
  // Warm tungsten civ beams + cool slate-teal police wash (photoreal civic night)
  const civOuterMat = makeFogBeamMaterial('vol-headlight-civ-outer-mat', scene, [1.0, 0.86, 0.62]);
  const civCoreMat = makeFogBeamMaterial('vol-headlight-civ-core-mat', scene, [1.0, 0.93, 0.80]);
  const polOuterMat = makeFogBeamMaterial('vol-headlight-pol-outer-mat', scene, [0.48, 0.72, 0.88]);

  const civOuterMesh = buildVolumetricConeMesh('vol-headlight-civ-outer', scene, {
    nearDiam: 0.32,
    farDiam: 3.15,
    tessellation: 14,
    subdivisions: 7,
    coreBoost: 1.05,
  });
  civOuterMesh.material = civOuterMat;

  const civCoreMesh = buildVolumetricConeMesh('vol-headlight-civ-core', scene, {
    nearDiam: 0.16,
    farDiam: 1.35,
    tessellation: 12,
    subdivisions: 5,
    coreBoost: 1.22,
  });
  civCoreMesh.material = civCoreMat;

  const polOuterMesh = buildVolumetricConeMesh('vol-headlight-pol-outer', scene, {
    nearDiam: 0.34,
    farDiam: 3.35,
    tessellation: 14,
    subdivisions: 7,
    coreBoost: 1.08,
  });
  polOuterMesh.material = polOuterMat;

  const civOuterBuf = new Float32Array(MAX_CONES * 16);
  const civCoreBuf = new Float32Array(MAX_CONES * 16);
  const polOuterBuf = new Float32Array(MAX_CONES * 16);

  const batches = [
    { mesh: civOuterMesh, buf: civOuterBuf, count: 0 },
    { mesh: civCoreMesh, buf: civCoreBuf, count: 0 },
    { mesh: polOuterMesh, buf: polOuterBuf, count: 0 },
  ];

  for (const b of batches) {
    b.mesh.thinInstanceSetBuffer('matrix', b.buf, 16, false);
    b.mesh.thinInstanceCount = 0;
    b.mesh.alwaysSelectAsActiveMesh = true;
    b.mesh.renderingGroupId = 1;
    b.mesh.setEnabled(false);
  }

  // Reusable candidate pool to keep per-frame allocations at zero.
  const candidates = [];
  let candidateCount = 0;
  let lastActiveCars = 0;
  let lastFogFactor = 0;

  function flushBatch(batch) {
    const { mesh, count } = batch;
    if (count > 0) {
      mesh.thinInstanceCount = count;
      mesh.thinInstanceBufferUpdated('matrix');
      if (!mesh.isEnabled()) mesh.setEnabled(true);
    } else if (mesh.isEnabled()) {
      mesh.thinInstanceCount = 0;
      mesh.setEnabled(false);
    }
  }

  function update(
    vehicles,
    playerVehicle,
    viewPos,
    dayPhase,
    stormCover = 0,
    districtHaze = 0,
    quality = {},
    playerBeamDist = null,
  ) {
    const daylight = clamp01((Math.sin((Number(dayPhase) || 0) * Math.PI * 2) + 0.25) / 1.1);
    const nightF = Math.pow(1 - daylight, 1.35);
    const storm = clamp01(Number(stormCover) || 0);
    const haze = Math.min(0.35, Math.max(0, Number(districtHaze) || 0) * 420);
    // No daylight floor — afternoon used to keep ~32% fog and paint solid cone walls
    // through cars/trees. Match spot-light gating: beams only when night/storm matter.
    // Square the night term so late-afternoon (dayPhase≈0.38) drops under the cutoff.
    const fogFactor = Math.min(1, nightF * nightF * 1.35 + storm * 0.55 + haze * 0.85);
    lastFogFactor = fogFactor;

    // Softer scatter so beams read as mist, not neon walls.
    civOuterMat.alpha = 0.18 * fogFactor;
    civCoreMat.alpha = 0.14 * fogFactor;
    polOuterMat.alpha = 0.22 * fogFactor;

    const budget = Math.max(0, Math.min(MAX_CARS, quality?.volumetricCarBudget ?? 32));
    const maxRange = Math.max(30, quality?.volumetricRange ?? 160);
    const dualPass = quality?.volumetricDualPass !== false && (quality?.tier ?? 0) < 2;
    const maxRangeSq = maxRange * maxRange;
    const vx = viewPos?.x ?? playerVehicle?.pos?.x ?? 0;
    const vz = viewPos?.z ?? playerVehicle?.pos?.z ?? 0;

    candidateCount = 0;
    if (vehicles && budget > 0 && fogFactor > 0.05) {
      for (let i = 0; i < vehicles.length; i++) {
        const v = vehicles[i];
        if (!v || !v.root || !v.root.isEnabled()) continue;
        if (v.headlightsOn === false || v.spec?.isMicro) continue;
        if (v.spec?.canFly && v.grounded === false && v.pos.y >= 12) continue;

        const dx = v.pos.x - vx;
        const dz = v.pos.z - vz;
        const distSq = dx * dx + dz * dz;
        if (v !== playerVehicle && distSq > maxRangeSq) continue;

        let slot = candidates[candidateCount];
        if (!slot) {
          slot = { v: null, distSq: 0 };
          candidates[candidateCount] = slot;
        }
        slot.v = v;
        slot.distSq = v === playerVehicle ? -1 : distSq;
        candidateCount++;
      }
    }

    // Insertion-select/sort only active slots up to candidateCount (typically <= 48).
    for (let i = 1; i < candidateCount; i++) {
      const cur = candidates[i];
      const curDist = cur.distSq;
      let j = i - 1;
      while (j >= 0 && candidates[j].distSq > curDist) {
        candidates[j + 1] = candidates[j];
        j--;
      }
      candidates[j + 1] = cur;
    }

    const selected = Math.min(candidateCount, budget);
    let civCount = 0;
    let coreCount = 0;
    let polCount = 0;

    for (let i = 0; i < selected; i++) {
      const { v, distSq } = candidates[i];
      const spec = v.spec;
      const rotY = v.rotY || 0;
      const sinY = Math.sin(rotY);
      const cosY = Math.cos(rotY);
      const ly = spec.h * 0.46;
      const lz = spec.l * 0.505;
      const lxOff = spec.w * 0.34;
      const baseY = v.pos.y + (v.suspensionDip || 0) + ly;

      // Length scales smoothly with speed; player car respects occlusion raycast distance.
      const spdBonus = Math.min(6.5, Math.abs(v.speed || 0) * 0.14);
      let beamLen = (v === playerVehicle ? 16.5 : 13.5) + spdBonus;
      if (v === playerVehicle && Number.isFinite(playerBeamDist) && playerBeamDist > 0.5) {
        beamLen = Math.min(beamLen, playerBeamDist);
      }

      // Soft distance fade on width & length near the volumetric culling horizon.
      let rangeFade = 1;
      if (distSq > 0) {
        const distRatio = Math.sqrt(distSq) / maxRange;
        if (distRatio > 0.72) {
          rangeFade = Math.max(0.2, 1 - (distRatio - 0.72) / 0.28);
        }
      }

      const wScale = (0.85 + (spec.w || 2.0) * 0.14) * rangeFade;
      const len = beamLen * rangeFade;
      const isPolice = !!spec.isPolice;

      for (let side = -1; side <= 1; side += 2) {
        const lx = side * lxOff;
        const wx = v.pos.x + lx * cosY + lz * sinY;
        const wz = v.pos.z - lx * sinY + lz * cosY;
        const coneYaw = rotY + side * 0.035;

        if (isPolice) {
          writeConeMatrix(polOuterBuf, polCount, wx, baseY, wz, coneYaw, wScale, len);
          polCount++;
          if (dualPass) {
            writeConeMatrix(civCoreBuf, coreCount, wx, baseY, wz, coneYaw, wScale * 0.92, len * 0.88);
            coreCount++;
          }
        } else {
          writeConeMatrix(civOuterBuf, civCount, wx, baseY, wz, coneYaw, wScale, len);
          civCount++;
          if (dualPass) {
            writeConeMatrix(civCoreBuf, coreCount, wx, baseY, wz, coneYaw, wScale * 0.9, len * 0.85);
            coreCount++;
          }
        }
      }
    }

    lastActiveCars = selected;
    batches[0].count = civCount;
    batches[1].count = coreCount;
    batches[2].count = polCount;

    flushBatch(batches[0]);
    flushBatch(batches[1]);
    flushBatch(batches[2]);

    return selected;
  }

  function getStats() {
    return {
      activeCars: lastActiveCars,
      civCones: batches[0].count,
      policeCones: batches[2].count,
      fogFactor: lastFogFactor,
    };
  }

  return { update, getStats };
}
