/**
 * Procedural mid-rise street canyon facades — fills skylines between landmark towers.
 */

import {
  Color3, MeshBuilder, PBRMaterial, StandardMaterial, Vector3,
} from '../vendor/babylon-lda.js';
import { sampleElevation } from './env-terrain.js';

function canyonRand(districtId, blockIdx, salt = 0) {
  const h = districtId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  return Math.abs(Math.sin(h * 0.061 + blockIdx * 17.31 + salt * 9.877));
}

function push(mesh, list, castShadow) {
  list.push(mesh);
  mesh.receiveShadows = true;
  castShadow?.(mesh);
  return mesh;
}

/**
 * @typedef {{ register: (pane: { mat: StandardMaterial|PBRMaterial, mesh: import('../vendor/babylon-lda.js').Mesh }) => void, update: (o: { night?: boolean, twilight?: boolean }) => void }} CanyonLightRegistry
 */

export function createCanyonLightRegistry(glow) {
  const panes = [];
  return {
    register(entry) {
      if (!entry?.mesh || !entry?.mat) return;
      panes.push(entry);
      if (glow) {
        try { glow.addIncludedOnlyMesh(entry.mesh); } catch { /* */ }
      }
    },
    update({ night = false, twilight = false } = {}) {
      const on = night || twilight;
      const eBase = twilight && !night ? 0.38 : 0.62;
      for (const p of panes) {
        const seed = p.seed ?? 0.5;
        const lit = on && seed > 0.22;
        if (p.mat instanceof PBRMaterial) {
          if (lit) {
            const warm = seed > 0.55;
            const c = warm
              ? new Color3(eBase, eBase * 0.62, eBase * 0.22)
              : new Color3(eBase * 0.45, eBase * 0.68, eBase * 0.95);
            p.mat.emissiveColor = c;
            p.mat.emissiveIntensity = twilight && !night ? 1.2 : 1.85;
            p.mat.alpha = 0.92;
          } else {
            p.mat.emissiveColor = new Color3(0, 0, 0);
            p.mat.emissiveIntensity = 0;
            p.mat.alpha = 0.35;
          }
        } else if (p.mat instanceof StandardMaterial) {
          if (lit) {
            p.mat.emissiveColor = new Color3(eBase * 0.85, eBase * 0.55, eBase * 0.2);
            p.mat.alpha = 0.88;
          } else {
            p.mat.emissiveColor = new Color3(0, 0, 0);
            p.mat.alpha = 0.4;
          }
        }
      }
    },
    count: () => panes.length,
  };
}

function facadeWallMat(scene, districtId, idx, mats) {
  if (mats.pbrBrick && districtId === 'downtown' && idx % 3 !== 1) {
    const m = mats.pbrBrick.clone(`canyon_brick_${districtId}_${idx}`);
    m.roughness = 0.82 + (idx % 5) * 0.02;
    return m;
  }
  if (mats.pbrConcrete) {
    const m = mats.pbrConcrete.clone(`canyon_conc_${districtId}_${idx}`);
    m.roughness = 0.75 + canyonRand(districtId, idx, 2) * 0.12;
    return m;
  }
  const sm = new StandardMaterial(`canyon_wall_${districtId}_${idx}`, scene);
  sm.diffuseColor = districtId === 'harbor'
    ? new Color3(0.48, 0.5, 0.52)
    : new Color3(0.58, 0.42, 0.36);
  sm.specularColor = new Color3(0.08, 0.08, 0.09);
  return sm;
}

function windowPaneMat(scene, name, mats, seed) {
  if (mats.pbrGlass) {
    const m = mats.pbrGlass.clone(name);
    m.roughness = 0.08 + seed * 0.06;
    m.metallic = 0.15;
    return m;
  }
  const m = new StandardMaterial(name, scene);
  m.diffuseColor = new Color3(0.35, 0.48, 0.58);
  m.specularColor = new Color3(0.45, 0.48, 0.52);
  m.alpha = 0.45;
  return m;
}

function neonScrapMat(scene, name, seed) {
  const m = new StandardMaterial(name, scene);
  const hue = seed > 0.66 ? new Color3(0.9, 0.15, 0.45) : seed > 0.33 ? new Color3(0.2, 0.85, 0.75) : new Color3(0.95, 0.7, 0.15);
  m.diffuseColor = hue.scale(0.4);
  m.emissiveColor = hue.scale(0.55);
  m.specularColor = new Color3(0.2, 0.2, 0.2);
  return m;
}

/**
 * One mid-rise block along a street axis.
 */
function buildFacadeBlock(scene, districtId, blockIdx, ox, oz, yaw, side, mats, lights, out, castShadow, groundY) {
  const seed = canyonRand(districtId, blockIdx);
  if (seed < 0.06) return; // alley gap
  const floors = districtId === 'downtown' ? 4 + Math.floor(seed * 5) : 3 + Math.floor(seed * 3);
  const floorH = 2.75;
  const h = floors * floorH;
  const w = 9 + (blockIdx % 3) * 1.5;
  const d = 8 + (blockIdx % 2) * 1.2;

  const wallMat = facadeWallMat(scene, districtId, blockIdx, mats);
  const shell = MeshBuilder.CreateBox(`cn_${districtId}_${blockIdx}_shell`, { width: w, height: h, depth: d }, scene);
  shell.position = new Vector3(ox, groundY + h / 2, oz);
  shell.rotation.y = yaw;
  shell.material = wallMat;
  push(shell, out, castShadow);

  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const streetDir = side === 'north' || side === 'south' ? 1 : 0;
  const faceX = streetDir ? ox + (side === 'east' ? w / 2 : -w / 2) * cos : ox;
  const faceZ = streetDir ? oz : oz + (side === 'north' ? d / 2 : -d / 2);

  for (let fl = 0; fl < floors; fl++) {
    const cols = 3 + (blockIdx % 2);
    for (let c = 0; c < cols; c++) {
      const wSeed = canyonRand(districtId, blockIdx, fl * 11 + c);
      const pane = MeshBuilder.CreatePlane(`cn_win_${districtId}_${blockIdx}_${fl}_${c}`, {
        width: 1.05,
        height: 1.35,
      }, scene);
      const rowY = groundY + fl * floorH + 1.35;
      const along = (c - (cols - 1) / 2) * 2.1;
      if (streetDir) {
        pane.position = new Vector3(faceX + sin * 0.12, rowY, faceZ + cos * along);
        pane.rotation.y = yaw + (side === 'east' ? Math.PI / 2 : -Math.PI / 2);
      } else {
        pane.position = new Vector3(faceX + cos * along, rowY, faceZ + sin * 0.12);
        pane.rotation.y = yaw + (side === 'north' ? 0 : Math.PI);
      }
      const winMat = windowPaneMat(scene, `cn_winm_${districtId}_${blockIdx}_${fl}_${c}`, mats, wSeed);
      pane.material = winMat;
      push(pane, out, castShadow);
      lights?.register({ mat: winMat, mesh: pane, seed: wSeed });
    }
    if (fl === 0 && wSeedHeavy(districtId, blockIdx, fl)) {
      const aw = MeshBuilder.CreateBox(`cn_aw_${districtId}_${blockIdx}_${fl}`, { width: 2.8, height: 0.1, depth: 1.35 }, scene);
      const lip = 0.55;
      if (streetDir) {
        aw.position = new Vector3(faceX + Math.cos(yaw + (side === 'east' ? 0 : Math.PI)) * lip, groundY + 2.55, oz);
      } else {
        aw.position = new Vector3(ox, groundY + 2.55, faceZ + Math.sin(yaw + (side === 'north' ? 0 : Math.PI)) * lip);
      }
      aw.rotation.y = yaw;
      const awM = new StandardMaterial(`cn_awm_${blockIdx}`, scene);
      awM.diffuseColor = new Color3(0.42 + seed * 0.2, 0.18, 0.14);
      awM.specularColor = new Color3(0.03, 0.03, 0.03);
      aw.material = awM;
      push(aw, out, castShadow);
    }
  }

  // Rooftop AC / vent clusters
  const acN = 1 + Math.floor(seed * 2);
  for (let a = 0; a < acN; a++) {
    const ac = MeshBuilder.CreateBox(`cn_ac_${districtId}_${blockIdx}_${a}`, { width: 1.2, height: 0.55, depth: 0.9 }, scene);
    ac.position = new Vector3(
      ox + (a - 0.5) * 2.4 + (seed - 0.5) * 2,
      groundY + h + 0.28,
      oz + (canyonRand(districtId, blockIdx, a + 7) - 0.5) * (d * 0.35),
    );
    ac.rotation.y = yaw + seed * 0.3;
    if (mats.pbrMetal) {
      const acM = mats.pbrMetal.clone(`cn_acm_${districtId}_${blockIdx}_${a}`);
      acM.roughness = 0.55;
      ac.material = acM;
    } else {
      ac.material = mats.metal || mats.scrap;
    }
    push(ac, out, castShadow);
  }

  if (districtId === 'downtown' && seed > 0.78) {
    const neon = MeshBuilder.CreateBox(`cn_neon_${blockIdx}`, { width: 2.4, height: 0.35, depth: 0.08 }, scene);
    neon.position = new Vector3(ox, groundY + 2.2, oz + (side === 'north' ? d / 2 + 0.2 : -d / 2 - 0.2));
    neon.rotation.y = yaw;
    const neonMat = neonScrapMat(scene, `cn_neonm_${blockIdx}`, seed);
    neon.material = neonMat;
    push(neon, out, castShadow);
    lights?.register({ mat: neonMat, mesh: neon, seed: 0.95 });
  }
}

function wSeedHeavy(districtId, blockIdx, fl) {
  return canyonRand(districtId, blockIdx, fl + 99) > 0.35;
}

const CANYON_LAYOUTS = {
  downtown: {
    span: 110,
    spacing: 11,
    strips: [
      { axis: 'x', z: 0, side: 'north' },
      { axis: 'x', z: 0, side: 'south', offset: 1 },
      { axis: 'z', x: -42, side: 'west' },
      { axis: 'z', x: 42, side: 'east' },
    ],
  },
  harbor: {
    span: 88,
    spacing: 10,
    strips: [
      { axis: 'x', z: -18, side: 'south' },
      { axis: 'x', z: 22, side: 'north' },
      { axis: 'z', x: -36, side: 'west' },
    ],
  },
  industrial: {
    span: 72,
    spacing: 12,
    strips: [
      { axis: 'x', z: 8, side: 'north' },
      { axis: 'x', z: -6, side: 'south' },
    ],
  },
  campVance: {
    span: 64,
    spacing: 13,
    strips: [
      { axis: 'x', z: -22, side: 'south' },
    ],
  },
};

/**
 * Street asphalt ribbon between facade rows (PBR when available).
 */
function buildCanyonStreet(scene, districtId, ox, oz, mats, out, castShadow) {
  const layout = CANYON_LAYOUTS[districtId];
  if (!layout) return;
  const streetW = districtId === 'downtown' ? 14 : 11;
  const streetL = layout.span;
  const mat = mats.pbrAsphalt?.clone(`cn_street_${districtId}`) || mats.asphalt;
  if (mat?.roughness != null) mat.roughness = 0.88;

  const strip = MeshBuilder.CreateBox(`cn_street_${districtId}`, { width: streetW, height: 0.14, depth: streetL }, scene);
  const gy = sampleElevation(ox, oz);
  strip.position = new Vector3(ox, gy + 0.07, oz);
  strip.material = mat;
  push(strip, out, castShadow);

  const cross = MeshBuilder.CreateBox(`cn_cross_${districtId}`, { width: streetL, height: 0.12, depth: streetW * 0.85 }, scene);
  cross.position = new Vector3(ox, gy + 0.065, oz);
  cross.material = mat;
  push(cross, out, castShadow);
}

/**
 * @param {CanyonLightRegistry|null} lights
 */
export function buildStreetCanyon(scene, districtId, ox, oz, mats, lights, out, castShadow) {
  const layout = CANYON_LAYOUTS[districtId];
  if (!layout) return [];
  buildCanyonStreet(scene, districtId, ox, oz, mats, out, castShadow);

  let blockIdx = 0;
  for (const strip of layout.strips) {
    const n = Math.floor(layout.span / layout.spacing);
    const start = -n / 2;
    for (let i = 0; i < n; i++) {
      const t = (start + i) * layout.spacing + layout.spacing * 0.5;
      let bx = ox;
      let bz = oz;
      let yaw = 0;
      if (strip.axis === 'x') {
        bx = ox + t;
        bz = oz + (strip.side === 'north' ? 20 : -20) + (strip.offset || 0) * 3;
        yaw = 0;
      } else {
        bx = ox + (strip.x ?? 0) + (strip.side === 'east' ? 14 : -14);
        bz = oz + t;
        yaw = Math.PI / 2;
      }
      const gy = sampleElevation(bx, bz);
      buildFacadeBlock(scene, districtId, blockIdx++, bx, bz, yaw, strip.side, mats, lights, out, castShadow, gy);
    }
  }

  return out;
}