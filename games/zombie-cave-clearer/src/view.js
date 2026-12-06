import {
  Color3,
  DynamicTexture,
  GlowLayer,
  MeshBuilder,
  ShadowGenerator,
  StandardMaterial,
  TransformNode,
} from "../../last-days-apocalypse/vendor/babylon-lda.js";
import { BLOCKS, chunkGeometry, chunkOrigin, eachChunkKey, greedyBoxes } from "./voxels.js";
import { disposeAggregate } from "./physics.js";

function paintPalette(texture) {
  const ctx = texture.getContext();
  const width = texture.getSize().width;
  const height = texture.getSize().height;
  const count = 18;
  const cell = width / count;
  const rowH = height / 3;
  for (let id = 0; id < count; id++) {
    const color = BLOCKS[id]?.color || [0, 0, 0];
    for (let row = 0; row < 3; row++) {
      const shade = row === 0 ? 1.18 : row === 1 ? 0.78 : 0.5;
      const r = Math.max(0, Math.min(255, Math.round(color[0] * shade)));
      const g = Math.max(0, Math.min(255, Math.round(color[1] * shade)));
      const b = Math.max(0, Math.min(255, Math.round(color[2] * shade)));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(id * cell, row * rowH, cell + 1, rowH + 1);
    }
  }
  texture.update(false);
}

function applyGeometry(mesh, positions, normals, uvs, indices) {
  mesh.setVerticesData("position", new Float32Array(positions));
  mesh.setVerticesData("normal", new Float32Array(normals));
  if (uvs?.length) mesh.setVerticesData("uv", new Float32Array(uvs));
  mesh.setIndices(indices);
  const SubMesh = mesh.subMeshes[0].constructor;
  mesh.subMeshes.length = 0;
  new SubMesh(0, 0, positions.length / 3, 0, indices.length, mesh);
  mesh.refreshBoundingInfo();
  mesh.isPickable = false;
}

function makeMesh(scene, name, positions, normals, uvs, indices, material) {
  if (!positions.length || !indices.length) return null;
  const mesh = MeshBuilder.CreateBox(name, { size: 0.05 }, scene);
  applyGeometry(mesh, positions, normals, uvs, indices);
  mesh.material = material;
  return mesh;
}

export function createView(scene) {
  const palette = new DynamicTexture("zcc-pal", { width: 288, height: 48 }, scene, false);
  palette.hasAlpha = false;
  paintPalette(palette);

  const opaqueMat = new StandardMaterial("zcc-opaque", scene);
  opaqueMat.diffuseTexture = palette;
  opaqueMat.emissiveTexture = palette;
  opaqueMat.specularColor = new Color3(0.04, 0.04, 0.045);
  opaqueMat.emissiveColor = new Color3(0.28, 0.25, 0.2);
  opaqueMat.backFaceCulling = true;

  const glowMat = new StandardMaterial("zcc-glow", scene);
  glowMat.emissiveTexture = palette;
  glowMat.diffuseColor = new Color3(0.05, 0.05, 0.05);
  glowMat.specularColor = new Color3(0, 0, 0);
  glowMat.emissiveColor = new Color3(1, 1, 1);

  const sludgeMat = new StandardMaterial("zcc-sludge", scene);
  sludgeMat.diffuseColor = new Color3(0.28, 0.72, 0.2);
  sludgeMat.emissiveColor = new Color3(0.12, 0.42, 0.08);
  sludgeMat.specularColor = new Color3(0.04, 0.08, 0.03);
  sludgeMat.alpha = 1;

  const highlightMat = new StandardMaterial("zcc-highlight", scene);
  highlightMat.diffuseColor = new Color3(0, 0, 0);
  highlightMat.emissiveColor = new Color3(1, 0.72, 0.28);
  highlightMat.disableLighting = true;

  const gunMat = new StandardMaterial("zcc-gun", scene);
  gunMat.diffuseColor = new Color3(0.045, 0.042, 0.038);
  gunMat.specularColor = new Color3(0.05, 0.045, 0.035);
  gunMat.emissiveColor = new Color3(0.32, 0.28, 0.22);

  const glow = new GlowLayer("zcc-glow-layer", scene, { mainTextureFixedSize: 256, blurKernelSize: 16 });
  glow.intensity = 0.1;

  const highlight = makeHighlight(scene, highlightMat);
  for (const edge of highlight.getChildMeshes()) glow.addExcludedMesh(edge);

  const chunks = new Map();
  let shadowGen = null;

  function forgetGlow(mesh) {
    if (!mesh) return;
    try { glow.removeExcludedMesh(mesh); } catch { /* glow optional */ }
  }
  function forgetGlowTree(node) {
    if (!node) return;
    forgetGlow(node);
    for (const mesh of node.getChildMeshes?.() || []) forgetGlow(mesh);
  }

  // Dynamic shadows from a single light (the player's flashlight). Casters
  // are tracked centrally so chunk rebuilds and dying zombies never leak
  // disposed meshes into the shadow render list.
  function shadowCastersOf(node) {
    if (!node) return [];
    if (typeof node.getChildMeshes === "function") return node.getChildMeshes(false);
    return [node];
  }
  function shadowForget(mesh) {
    try {
      const list = shadowGen?.getShadowMap()?.renderList;
      if (list && mesh) {
        const i = list.indexOf(mesh);
        if (i >= 0) list.splice(i, 1);
      }
    } catch { /* shadows optional */ }
  }

  function dropChunk(key) {
    const chunk = chunks.get(key);
    if (!chunk) return;
    for (const agg of chunk.aggs) disposeAggregate(agg);
    for (const mesh of chunk.meshes) {
      try {
        shadowForget(mesh);
        forgetGlow(mesh);
        if (mesh && mesh.isDisposed?.() !== true) mesh.dispose();
      } catch { /* released with the collider */ }
    }
    chunks.delete(key);
  }

  function rebuild(world, key, phys) {
    const { x0, y0, z0 } = chunkOrigin(key);
    if (x0 < 0 || y0 < 0 || z0 < 0 || x0 >= world.sx || y0 >= world.sy || z0 >= world.sz) {
      dropChunk(key);
      return;
    }
    dropChunk(key);
    const geo = chunkGeometry(world, key);
    const meshes = [];
    const aggs = [];
    const opaque = makeMesh(scene, `vox-${key}`, geo.opaque.positions, geo.opaque.normals, geo.opaque.uvs, geo.opaque.indices, opaqueMat);
    const glowMesh = makeMesh(scene, `glow-${key}`, geo.glow.positions, geo.glow.normals, geo.glow.uvs, geo.glow.indices, glowMat);
    const smooth = makeMesh(scene, `vox-smooth-${key}`, geo.smooth.positions, geo.smooth.normals, geo.smooth.uvs, geo.smooth.indices, opaqueMat);
    const sludge = makeMesh(scene, `mud-${key}`, geo.sludge.positions, geo.sludge.normals, null, geo.sludge.indices, sludgeMat);
    if (opaque) {
      glow.addExcludedMesh(opaque);
      try { opaque.receiveShadows = true; } catch { /* cosmetic */ }
      meshes.push(opaque);
      try { if (shadowGen) shadowGen.addShadowCaster(opaque); } catch { /* cosmetic */ }
    }
    if (smooth) {
      glow.addExcludedMesh(smooth);
      try { smooth.receiveShadows = true; } catch { /* cosmetic */ }
      meshes.push(smooth);
      try { if (shadowGen) shadowGen.addShadowCaster(smooth); } catch { /* cosmetic */ }
    }
    if (glowMesh) meshes.push(glowMesh);
    if (sludge) {
      glow.addExcludedMesh(sludge);
      meshes.push(sludge);
    }

    if (phys && (geo.opaque.positions.length || geo.glow.positions.length || geo.smooth.positions.length)) {
      const offset = geo.opaque.positions.length / 3;
      const glowOffset = offset;
      const smoothOffset = glowOffset + geo.glow.positions.length / 3;
      const positions = geo.opaque.positions.concat(geo.glow.positions, geo.smooth.positions);
      const indices = geo.opaque.indices
        .concat(geo.glow.indices.map((index) => index + glowOffset))
        .concat(geo.smooth.indices.map((index) => index + smoothOffset));
      const normals = new Array(positions.length).fill(0);
      const collider = makeMesh(scene, `col-${key}`, positions, normals, null, indices, opaqueMat);
      if (collider) {
        collider.layerMask = 0;
        meshes.push(collider);
        try {
          aggs.push(new phys.PhysicsAggregate(collider, phys.PhysicsShapeType.MESH, { mass: 0, friction: 0.85, restitution: 0 }, scene));
        } catch (err) {
          console.warn("Mesh collider failed, using boxes", err);
          collider.dispose();
          meshes.pop();
          for (const box of greedyBoxes(world, key)) {
            const mesh = MeshBuilder.CreateBox(`box-${key}-${aggs.length}`, {
              width: box.w,
              height: box.h,
              depth: box.d,
            }, scene);
            mesh.position.set(box.x + box.w / 2, box.y + box.h / 2, box.z + box.d / 2);
            mesh.layerMask = 0;
            mesh.isPickable = false;
            meshes.push(mesh);
            aggs.push(new phys.PhysicsAggregate(mesh, phys.PhysicsShapeType.BOX, { mass: 0, friction: 0.9, restitution: 0 }, scene));
          }
        }
      }
    }
    if (meshes.length || aggs.length) chunks.set(key, { meshes, aggs });
  }

  function colorMat(hex, emissive = 0) {
    const mat = new StandardMaterial(`z-${hex}-${emissive}`, scene);
    const n = parseInt(hex.slice(1), 16);
    const color = new Color3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
    mat.diffuseColor = color.scale(emissive ? 0.045 : 1);
    mat.specularColor = new Color3(0.02, 0.02, 0.02);
    if (emissive) mat.emissiveColor = color.scale(emissive);
    return mat;
  }

  const creepMats = new Map();
  function creepMat(hex, emissive = 0) {
    const key = `${hex}-${emissive}`;
    if (!creepMats.has(key)) creepMats.set(key, colorMat(hex, emissive));
    return creepMats.get(key);
  }

  return {
    opaqueMat,
    glowMat,
    gunMat,
    glow,
    forgetGlow,
    forgetGlowTree,
    highlight,
    creepMat,
    attachShadows(light) {
      try {
        if (shadowGen) { try { shadowGen.dispose(); } catch { /* gone */ } }
        shadowGen = null;
        if (!light) return null;
        shadowGen = new ShadowGenerator(1024, light);
        shadowGen.useBlurExponentialShadowMap = true;
        shadowGen.blurKernel = 16;
        shadowGen.bias = 0.002;
        shadowGen.normalBias = 1.5;
        shadowGen.setTransparencyShadow(false);
        for (const chunk of chunks.values()) {
          for (const mesh of chunk.meshes) {
            try { if (mesh && typeof mesh.name === "string" && mesh.name.indexOf("vox-") === 0) shadowGen.addShadowCaster(mesh); } catch { /* cosmetic */ }
          }
        }
      } catch { shadowGen = null; }
      return shadowGen;
    },
    shadowAdd(node) {
      if (!shadowGen || !node) return;
      try {
        for (const mesh of shadowCastersOf(node)) shadowGen.addShadowCaster(mesh);
      } catch { /* cosmetic */ }
    },
    shadowDrop(node) {
      if (!node) return;
      try {
        for (const mesh of shadowCastersOf(node)) shadowForget(mesh);
      } catch { /* cosmetic */ }
    },
    rebuildAll(world, phys) {
      for (const key of eachChunkKey(world)) rebuild(world, key, phys);
    },
    rebuild,
    dispose() {
      for (const key of [...chunks.keys()]) dropChunk(key);
      try { shadowGen?.dispose(); } catch { /* gone */ }
      shadowGen = null;
      highlight.dispose();
      glow.dispose();
      palette.dispose();
      opaqueMat.dispose();
      glowMat.dispose();
      sludgeMat.dispose();
      highlightMat.dispose();
      gunMat.dispose();
      for (const mat of creepMats.values()) mat.dispose();
    },
    pulse(time) {
      const n = 0.42 + Math.sin(time * 3.2) * 0.04;
      glowMat.emissiveColor.set(n, n * 0.78, n * 0.48);
      glow.intensity = 0.08 + Math.sin(time * 2.2) * 0.015;
    },
  };
}

function makeHighlight(scene, material) {
  const root = new TransformNode("highlight", scene);
  const t = 0.035;
  const s = 1.05;
  const h = s / 2;
  const beams = [
    [0, -h, -h, s, t, t], [0, -h, h, s, t, t], [0, h, -h, s, t, t], [0, h, h, s, t, t],
    [-h, -h, 0, t, t, s], [h, -h, 0, t, t, s], [-h, h, 0, t, t, s], [h, h, 0, t, t, s],
    [-h, 0, -h, t, s, t], [h, 0, -h, t, s, t], [-h, 0, h, t, s, t], [h, 0, h, t, s, t],
  ];
  for (const [x, y, z, w, height, d] of beams) {
    const edge = MeshBuilder.CreateBox("edge", { width: w, height, depth: d }, scene);
    edge.material = material;
    edge.parent = root;
    edge.position.set(x, y, z);
    edge.isPickable = false;
  }
  root.setEnabled(false);
  return root;
}

const eyeMats = new WeakMap();
function eyeMaterial(scene, toxic) {
  let materials = eyeMats.get(scene);
  if (!materials) {
    materials = new Map();
    eyeMats.set(scene, materials);
  }
  const key = toxic ? "toxic" : "blood";
  if (!materials.has(key)) {
    const mat = new StandardMaterial(`zcc-eye-${key}`, scene);
    mat.emissiveColor = toxic ? new Color3(0.65, 1, 0.25) : new Color3(1, 0.12, 0.06);
    mat.diffuseColor = mat.emissiveColor.clone();
    mat.disableLighting = true;
    materials.set(key, mat);
  }
  return materials.get(key);
}

export function makeCreep(scene, material, def, glow) {
  const skin = material.clone(`creep-skin-${def.id}`);
  skin.metadata = { own: true };
  material = skin;
  const root = new TransformNode(`creep-${def.id}`, scene);
  const tall = def.height;
  const slim = def.id === "jogger" || def.id === "stalker" || def.id === "dasher" ? 0.72 : def.id === "shambler" || def.id === "cop" ? 1.18 : 1;
  const wide = def.radius * 2 * slim;
  const low = def.height < 1;
  const part = (name, width, height, depth, x, y, z, mat) => {
    const mesh = MeshBuilder.CreateBox(name, { width, height, depth }, scene);
    mesh.material = mat || material;
    mesh.parent = root;
    mesh.position.set(x, y, z);
    mesh.isPickable = false;
    if (glow && (!mat || mat === material)) glow.addExcludedMesh(mesh);
    return mesh;
  };
  part("hips", wide * 0.7, tall * 0.16, wide * 0.42, 0, -tall * 0.28, 0);
  part("torso", wide * 0.86, tall * (low ? 0.34 : 0.36), wide * 0.5, 0, low ? -0.02 : 0.02, 0);
  part("head", def.radius * 0.9, def.radius * 0.82, def.radius * 0.86, 0, tall * (low ? 0.22 : 0.4), 0.02);
  const eye = eyeMaterial(scene, !!(def.aura || def.boss));
  const eyeY = tall * (low ? 0.24 : 0.42);
  const eyeZ = 0.05 + def.radius * 0.5;
  const ew = Math.max(0.12, def.radius * 0.55);
  part("eyeL", ew, ew * 0.62, 0.06, -def.radius * 0.48, eyeY, eyeZ, eye);
  part("eyeR", ew, ew * 0.62, 0.06, def.radius * 0.48, eyeY, eyeZ, eye);
  let legL = null;
  let legR = null;
  if (!low) {
    legL = part("legL", wide * 0.22, tall * 0.34, wide * 0.22, -wide * 0.22, -tall * 0.42, 0);
    legR = part("legR", wide * 0.22, tall * 0.34, wide * 0.22, wide * 0.22, -tall * 0.42, 0);
  }
  const armL = part("armL", def.radius * 0.32, tall * 0.4, def.radius * 0.3, -wide * 0.58, 0.02, 0.08);
  const armR = part("armR", def.radius * 0.32, tall * 0.4, def.radius * 0.3, wide * 0.58, 0.02, 0.08);
  armL.rotation.x = 1.15;
  armR.rotation.x = 1.15;
  root.metadata = { armL, armR, legL, legR, baseArmX: 1.15 };
  if (def.id === "jogger") {
    part("band", def.radius * 1.35, 0.045, 0.07, 0, eyeY + def.radius * 0.42, 0.02, eye);
    part("cupL", 0.06, 0.09, 0.06, -def.radius * 0.62, eyeY, 0.04, eye);
    part("cupR", 0.06, 0.09, 0.06, def.radius * 0.62, eyeY, 0.04, eye);
  }
  if (def.id === "shambler") {
    part("yoke", wide * 1.15, tall * 0.1, wide * 0.4, 0, tall * 0.2, 0);
    part("hump", wide * 0.5, tall * 0.18, wide * 0.38, 0, tall * 0.18, -wide * 0.22);
  }
  if (def.id === "cop" || def.id === "riot") {
    part("vest", wide * 0.72, tall * 0.24, wide * 0.32, 0, tall * 0.06, wide * 0.2);
    part("cap", def.radius, 0.07, def.radius, 0, tall * 0.55, 0.02);
  }
  if (def.spit) {
    part("sack", def.radius * 0.85, def.radius * 0.5, def.radius * 0.6, 0, eyeY - def.radius * 0.45, eyeZ + 0.06, eye);
  }
  if (def.explode) {
    part("gut", wide * 0.72, tall * 0.24, wide * 0.58, 0, -tall * 0.04, wide * 0.28);
  }
  if (def.scream) {
    armL.rotation.x = 0.25;
    armR.rotation.x = 0.25;
    root.metadata.baseArmX = 0.25;
    part("jaw", def.radius * 0.55, 0.07, 0.1, 0, eyeY - 0.1, eyeZ + 0.02, eye);
  }
  if (def.id === "brute" || def.id === "riot" || def.boss) {
    const spikeMat = armL.material;
    for (const sx of [-1, 0, 1]) {
      const spike = MeshBuilder.CreateCylinder(`spike-${def.id}-${sx}`, { height: tall * 0.22, diameterTop: 0, diameterBottom: def.radius * 0.22, tessellation: 4 }, scene);
      spike.material = spikeMat;
      spike.parent = root;
      spike.position.set(sx * wide * 0.28, tall * 0.3, -wide * 0.2);
      spike.rotation.x = -0.7;
      spike.isPickable = false;
    }
  }
  if (def.id === "stalker" || def.id === "dasher") {
    const finMat = eye;
    for (const sx of [-1, 1]) {
      const fin = MeshBuilder.CreateBox(`fin-${def.id}-${sx}`, { width: 0.05, height: tall * 0.16, depth: def.radius * 0.5 }, scene);
      fin.material = finMat;
      fin.parent = root;
      fin.position.set(sx * (wide * 0.5), tall * 0.28, -wide * 0.1);
      fin.isPickable = false;
    }
  }
  if (def.id === "crawler") {
    armL.rotation.x = 0.35;
    armR.rotation.x = 0.35;
    root.metadata.baseArmX = 0.35;
    const bone = new StandardMaterial(`bone-${def.id}`, scene);
    bone.emissiveColor = new Color3(0.9, 0.78, 0.48);
    bone.disableLighting = true;
    bone.metadata = { own: true };
    const spine = part("spine", wide * 0.4, 0.09, wide * 1.15, 0, tall * 0.22, 0.04, bone);
    if (glow) glow.addExcludedMesh(spine);
  }
  if (def.id === "smeary") {
    const can = new StandardMaterial("zcc-can", scene);
    can.emissiveColor = new Color3(0.98, 0.74, 0.08);
    can.disableLighting = true;
    can.metadata = { own: true };
    const tank = part("tank", def.radius * 1.15, tall * 0.22, def.radius * 0.46, 0, tall * 0.06, wide * 0.38, can);
    if (glow) glow.addExcludedMesh(tank);
  }
  if (def.id === "rad") {
    part("core", def.radius * 0.78, def.radius * 0.78, 0.08, 0, tall * 0.1, wide * 0.32, eye);
  }
  for (const m of root.getChildMeshes(false)) {
    try { m.receiveShadows = true; } catch { /* cosmetic */ }
  }
  return root;
}

const gunMaterials = new WeakMap();
const GUN_KITS = {
  pistol: {
    at: [0.28, -0.24, 0.52],
    parts: [
      ["receiver", 0.09, 0.11, 0.32, 0, 0, 0],
      ["barrel", 0.04, 0.04, 0.36, 0, 0.035, 0.3],
      ["grip", 0.055, 0.14, 0.07, 0, -0.1, -0.1],
    ],
  },
  revolver: {
    at: [0.26, -0.22, 0.48],
    parts: [
      ["frame", 0.08, 0.1, 0.22, 0, 0, 0],
      ["cylinder", 0.1, 0.1, 0.12, 0, 0.02, 0.08],
      ["barrel", 0.035, 0.035, 0.46, 0, 0.045, 0.34],
      ["grip", 0.05, 0.18, 0.06, 0, -0.13, -0.08],
    ],
  },
  shotgun: {
    at: [0.18, -0.16, 0.38],
    parts: [
      ["body", 0.16, 0.1, 0.28, 0, 0, -0.02],
      ["barrelL", 0.07, 0.07, 0.46, -0.055, 0.05, 0.3],
      ["barrelR", 0.07, 0.07, 0.46, 0.055, 0.05, 0.3],
      ["stock", 0.07, 0.08, 0.26, 0, 0, -0.26],
      ["grip", 0.055, 0.13, 0.06, 0, -0.1, -0.02],
    ],
  },
  smg: {
    at: [0.22, -0.18, 0.46],
    parts: [
      ["body", 0.08, 0.09, 0.26, 0, 0.02, 0.02],
      ["barrel", 0.03, 0.03, 0.2, 0, 0.04, 0.22],
      ["mag", 0.045, 0.22, 0.055, 0, -0.14, 0.02],
      ["grip", 0.045, 0.1, 0.05, 0, -0.06, -0.08],
    ],
  },
  rifle: {
    at: [0.2, -0.16, 0.34],
    parts: [
      ["receiver", 0.055, 0.06, 0.4, 0, 0, 0.02],
      ["barrel", 0.03, 0.03, 0.95, -0.16, 0.03, 0.42, false, 0.55],
      ["stock", 0.05, 0.08, 0.3, 0.04, 0, -0.28],
      ["scope", 0.04, 0.045, 0.16, 0, 0.07, 0.02],
      ["grip", 0.045, 0.11, 0.05, 0, -0.08, -0.04],
    ],
  },
  tube: {
    at: [0.18, -0.16, 0.4],
    parts: [
      ["tube", 0.14, 0.14, 0.55, 0, 0.03, 0.14],
      ["grip", 0.05, 0.14, 0.06, 0, -0.1, -0.04],
      ["tank", 0.09, 0.12, 0.18, 0.04, -0.02, -0.14],
    ],
  },
  tesla: {
    at: [0.24, -0.2, 0.48],
    parts: [
      ["body", 0.1, 0.1, 0.22, 0, 0, 0],
      ["coil", 0.08, 0.08, 0.18, 0, 0.05, 0.22, true],
      ["grip", 0.05, 0.13, 0.06, 0, -0.11, -0.06],
    ],
  },
};

function gunFamily(id) {
  if (id === "revolver") return "revolver";
  if (id === "shotgun" || id === "blunderbuss") return "shotgun";
  if (id === "smg" || id === "nailgun") return "smg";
  if (id === "rifle" || id === "crossbow") return "rifle";
  if (id === "launcher" || id === "flamer" || id === "frostbite") return "tube";
  if (id === "tesla") return "tesla";
  return "pistol";
}

export function makeGun(scene, camera, material, glow, kind = "pistol") {
  let kitMaterials = gunMaterials.get(scene);
  if (!kitMaterials) {
    const muzzle = new StandardMaterial("zcc-muzzle", scene);
    muzzle.emissiveColor = new Color3(1, 0.72, 0.28);
    muzzle.disableLighting = true;
    const wood = new StandardMaterial("zcc-wood", scene);
    wood.diffuseColor = new Color3(0.06, 0.035, 0.016);
    wood.specularColor = new Color3(0.03, 0.02, 0.01);
    wood.emissiveColor = new Color3(0.46, 0.26, 0.1);
    kitMaterials = { muzzle, wood };
    gunMaterials.set(scene, kitMaterials);
  }
  const root = new TransformNode("viewmodel", scene);
  root.parent = camera;
  const kit = GUN_KITS[gunFamily(kind)];
  root.position.set(kit.at[0], kit.at[1], kit.at[2]);
  let front = 0.4;
  for (const [name, width, height, depth, x, y, z, bloom, rotY] of kit.parts) {
    const mesh = MeshBuilder.CreateBox(name, { width, height, depth }, scene);
    const wood = name === "grip" || name === "stock";
    mesh.material = bloom ? kitMaterials.muzzle : wood ? kitMaterials.wood : material;
    mesh.parent = root;
    mesh.position.set(x, y, z);
    if (rotY) mesh.rotation.y = rotY;
    mesh.isPickable = false;
    if (glow && !bloom) glow.addExcludedMesh(mesh);
    front = Math.max(front, z + depth * 0.5);
  }
  const muzzle = MeshBuilder.CreateBox("muzzle", { width: 0.08, height: 0.08, depth: 0.05 }, scene);
  muzzle.material = kitMaterials.muzzle;
  muzzle.parent = root;
  muzzle.position.set(0, 0.03, front + 0.02);
  muzzle.isPickable = false;
  muzzle.setEnabled(false);
  root.muzzle = muzzle;
  return root;
}
