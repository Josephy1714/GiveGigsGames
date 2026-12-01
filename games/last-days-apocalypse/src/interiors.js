/**
 * Enterable multi-story interiors with cutaway roofs — per-district shells.
 */

import { Color3, MeshBuilder, StandardMaterial, Vector3 } from '../vendor/babylon-lda.js';

function mat(scene, name, color, alpha = 1) {
  const m = new StandardMaterial(name, scene);
  m.diffuseColor = color;
  m.specularColor = new Color3(0.04, 0.04, 0.04);
  m.alpha = alpha;
  return m;
}

/**
 * Build an enterable shell: ground floor + optional upper, door gap on +Z, stairs, cutaway roof.
 * Returns { meshes, doors, floors, interactives, bounds, cutawayMeshes }
 */
export function buildEnterableBuilding(scene, {
  id,
  x,
  z,
  w = 10,
  d = 8,
  floors = 2,
  wallMat,
  floorMat,
  roofMat,
  woodMat,
  interiorLoot = [],
} = {}) {
  const meshes = [];
  const cutawayMeshes = [];
  const interactives = [];
  const floorH = 3.0;
  const wallT = 0.25;

  const walls = wallMat || mat(scene, `${id}_wall`, new Color3(0.6, 0.56, 0.48));
  const floorsM = floorMat || mat(scene, `${id}_floor`, new Color3(0.42, 0.36, 0.28));
  const roofM = roofMat || mat(scene, `${id}_roof`, new Color3(0.32, 0.18, 0.16));
  const wood = woodMat || mat(scene, `${id}_wood`, new Color3(0.4, 0.28, 0.16));

  for (let f = 0; f < floors; f++) {
    const y0 = f * floorH;
    const slab = MeshBuilder.CreateBox(`${id}_slab_${f}`, { width: w, height: 0.2, depth: d }, scene);
    slab.position = new Vector3(x, y0 + 0.1, z);
    slab.material = floorsM;
    if (f > 0) {
      slab.metadata = { cutaway: 'upper' };
      cutawayMeshes.push(slab);
    }
    meshes.push(slab);

    // Four walls; south (+Z) has doorway on ground floor
    const specs = [
      { ww: w, dd: wallT, ox: 0, oz: -d / 2 },
      { ww: w, dd: wallT, ox: 0, oz: d / 2, door: f === 0 },
      { ww: wallT, dd: d, ox: -w / 2, oz: 0 },
      { ww: wallT, dd: d, ox: w / 2, oz: 0 },
    ];
    for (const s of specs) {
      if (s.door) {
        const gap = 1.6;
        const side = (w - gap) / 2;
        for (const sx of [-1, 1]) {
          const panel = MeshBuilder.CreateBox(`${id}_door_${f}_${sx}`, {
            width: side,
            height: floorH - 0.2,
            depth: wallT,
          }, scene);
          panel.position = new Vector3(x + sx * (gap / 2 + side / 2), y0 + (floorH - 0.2) / 2, z + d / 2);
          panel.material = walls;
          if (f > 0) {
            panel.metadata = { cutaway: 'upper' };
            cutawayMeshes.push(panel);
          }
          meshes.push(panel);
        }
        continue;
      }
      const wall = MeshBuilder.CreateBox(`${id}_w_${f}_${s.ox}_${s.oz}`, {
        width: s.ww,
        height: floorH - 0.2,
        depth: s.dd,
      }, scene);
      wall.position = new Vector3(x + s.ox, y0 + (floorH - 0.2) / 2, z + s.oz);
      wall.material = walls;
      if (f > 0) {
        wall.metadata = { cutaway: 'upper' };
        cutawayMeshes.push(wall);
      }
      meshes.push(wall);
    }

    // Stairs between floors
    if (f < floors - 1) {
      for (let i = 0; i < 8; i++) {
        const step = MeshBuilder.CreateBox(`${id}_step_${f}_${i}`, {
          width: 1.2,
          height: 0.18,
          depth: 0.4,
        }, scene);
        step.position = new Vector3(
          x + w / 2 - 1.2,
          y0 + 0.2 + i * (floorH / 8),
          z - d / 2 + 1.2 + i * 0.35,
        );
        step.material = wood;
        meshes.push(step);
      }
    }
  }

  const roofY = floors * floorH + 0.15;
  const roof = MeshBuilder.CreateBox(`${id}_roof`, { width: w + 0.6, height: 0.3, depth: d + 0.6 }, scene);
  roof.position = new Vector3(x, roofY, z);
  roof.material = roofM;
  roof.metadata = { cutaway: 'roof' };
  cutawayMeshes.push(roof);
  meshes.push(roof);

  // Interior props / loot markers
  for (const loot of interiorLoot) {
    const crate = MeshBuilder.CreateBox(`${id}_crate_${loot.defId}`, {
      width: 0.5,
      height: 0.4,
      depth: 0.5,
    }, scene);
    crate.position = new Vector3(x + (loot.ox || 0), 0.35 + (loot.floor || 0) * floorH, z + (loot.oz || 0));
    crate.material = wood;
    crate.metadata = { interact: 'loot', defId: loot.defId };
    interactives.push({
      mesh: crate,
      x: crate.position.x,
      z: crate.position.z,
      y: crate.position.y,
      defId: loot.defId,
      taken: false,
    });
    meshes.push(crate);
  }

  // Sleep surface on top floor if multi-story
  if (floors >= 2) {
    const bed = MeshBuilder.CreateBox(`${id}_bed`, { width: 2, height: 0.35, depth: 1.3 }, scene);
    bed.position = new Vector3(x - w / 4, floors * floorH - floorH + 0.4, z - d / 4);
    bed.material = mat(scene, `${id}_bed`, new Color3(0.55, 0.55, 0.7));
    bed.metadata = { cutaway: 'upper', interact: 'sleep', surfaceMod: 1.05 };
    cutawayMeshes.push(bed);
    meshes.push(bed);
    interactives.push({
      mesh: bed,
      x: bed.position.x,
      z: bed.position.z,
      y: bed.position.y,
      interact: 'sleep',
      surfaceMod: 1.05,
    });
  }

  return {
    id,
    meshes,
    cutawayMeshes,
    interactives,
    bounds: {
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
      floors,
      floorH,
    },
    door: { x, z: z + d / 2 },
  };
}

export function playerFloorHeight(bounds, px, pz, pyHint = 0.9) {
  if (!bounds) return 0.9;
  const { minX, maxX, minZ, maxZ, floors, floorH } = bounds;
  if (px < minX || px > maxX || pz < minZ || pz > maxZ) return 0.9;
  // Prefer hint-based floor selection near stairs
  const floorIdx = Math.max(0, Math.min(floors - 1, Math.round((pyHint - 0.9) / floorH)));
  return 0.9 + floorIdx * floorH;
}

/** Climb landmark stairs / snap floor height when inside enterable shells. */
export function resolveBuildingFloor(buildings, px, pz, py) {
  for (const b of buildings) {
    const { minX, maxX, minZ, maxZ, floors, floorH } = b.bounds || {};
    if (!floors || px < minX || px > maxX || pz < minZ || pz > maxZ) continue;
    if (floors < 2) return 0.9;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const w = maxX - minX;
    const d = maxZ - minZ;
    // Stairs sit on +X / -Z corner (matches buildEnterableBuilding)
    const sx = cx + w / 2 - 1.2;
    const sz0 = cz - d / 2 + 1.2;
    const nearStairs = Math.hypot(px - sx, pz - (sz0 + 1.2)) < 2.2;
    if (nearStairs) {
      const t = Math.max(0, Math.min(1, (pz - sz0) / 2.8));
      return 0.9 + t * floorH;
    }
    if (py > 2) return 0.9 + floorH;
    return 0.9;
  }
  // Drop elevation after leaving landmark shells (starter house keeps its own upstairs zone)
  if (py > 2 && Math.hypot(px, pz + 2) >= 5.2) return 0.9;
  return py;
}

export function updateInteriorCutaway(buildings, playerY) {
  for (const b of buildings) {
    for (const mesh of b.cutawayMeshes || []) {
      const kind = mesh.metadata?.cutaway;
      if (!kind) continue;
      const hideUpper = playerY < 2.5 && (kind === 'upper' || kind === 'roof');
      const hideRoof = playerY >= 2.5 && playerY < b.bounds.floors * b.bounds.floorH && kind === 'roof';
      mesh.isVisible = !(hideUpper || hideRoof);
    }
  }
}
