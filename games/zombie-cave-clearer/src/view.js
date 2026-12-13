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

function texHash(x, y, s) {
  let n = Math.imul(x + 37, 374761393) + Math.imul(y + 91, 668265263) + Math.imul(s + 13, 1442695041);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function rgbStr(r, g, b) {
  return `rgb(${Math.max(0, Math.min(255, Math.round(r)))},${Math.max(0, Math.min(255, Math.round(g)))},${Math.max(0, Math.min(255, Math.round(b)))})`;
}

function paintBlockCell(ctx, ox, oy, cell, id, base, shade) {
  const r = base[0] * shade;
  const g = base[1] * shade;
  const b = base[2] * shade;
  ctx.fillStyle = rgbStr(r, g, b);
  ctx.fillRect(ox, oy, cell + 1, cell + 1);
  const px = Math.max(1, Math.floor(cell / 16));
  const dot = (gx, gy, dr, dg, db, w = 1, h = 1) => {
    ctx.fillStyle = rgbStr(r + dr, g + dg, b + db);
    ctx.fillRect(ox + gx * px, oy + gy * px, w * px, h * px);
  };
  if (id === 5) {
    // Staggered brick courses with mortar seams and per-brick variation.
    for (let gy = 0; gy < 16; gy++) {
      for (let gx = 0; gx < 16; gx++) {
        const row = Math.floor(gy / 4);
        const mortar = gy % 4 === 0 || (gx + (row % 2) * 4) % 8 === 0;
        if (mortar) dot(gx, gy, -44, -26, -22);
        else {
          const brickId = Math.floor((gx + (row % 2) * 4) / 8) + row * 3;
          const v = (texHash(brickId, row, 5) - 0.5) * 26 + (texHash(gx, gy, 51) - 0.5) * 10;
          dot(gx, gy, v, v * 0.65, v * 0.55);
        }
      }
    }
  } else if (id === 6) {
    // 2x2 ceramic subway tiles with grout seams and corner shine.
    for (let gy = 0; gy < 16; gy++) {
      for (let gx = 0; gx < 16; gx++) {
        if (gy % 8 === 0 || gx % 8 === 0) dot(gx, gy, -34, -40, -38);
        else if (gy % 8 === 1 && gx % 8 === 1) dot(gx, gy, 24, 28, 28);
        else if (texHash(gx, gy, 6) < 0.14) dot(gx, gy, -14, -12, -10);
      }
    }
  } else if (id === 7) {
    // Horizontal wood planks with grain streaks and nails.
    for (let gy = 0; gy < 16; gy++) {
      for (let gx = 0; gx < 16; gx++) {
        if (gy % 4 === 0) dot(gx, gy, -36, -28, -18);
        else {
          const grain = (texHash(Math.floor(gx / 2), gy, 7) - 0.5) * 22;
          dot(gx, gy, grain, grain * 0.78, grain * 0.5);
        }
      }
    }
    for (const ny of [2, 6, 10, 14]) {
      dot(2, ny, -48, -38, -26);
      dot(13, ny, -48, -38, -26);
    }
  } else if (id === 15) {
    // Crate: frame border, diagonal cross-brace, and corner rivets.
    for (let i = 0; i < 16; i++) {
      dot(i, 0, -28, -20, -12);
      dot(i, 15, -28, -20, -12);
      dot(0, i, -28, -20, -12);
      dot(15, i, -28, -20, -12);
      if (i > 1 && i < 14) {
        dot(i, i, 22, 16, 8);
        dot(i, 15 - i, 22, 16, 8);
      }
    }
    for (const [rx, ry] of [[1, 1], [14, 1], [1, 14], [14, 14]]) dot(rx, ry, 40, 32, 18);
  } else if (id === 8) {
    // Metal plate: beveled rim, brushed streaks, corner rivets.
    for (let i = 0; i < 16; i++) {
      dot(i, 0, 22, 24, 26);
      dot(0, i, 22, 24, 26);
      dot(i, 15, -34, -36, -38);
      dot(15, i, -34, -36, -38);
    }
    for (let gy = 2; gy < 14; gy++) {
      const s = (texHash(0, gy, 8) - 0.5) * 18;
      dot(2, gy, s, s, s, 12, 1);
    }
    for (const [rx, ry] of [[2, 2], [13, 2], [2, 13], [13, 13]]) dot(rx, ry, -45, -45, -45);
  } else if (id === 9) {
    // Drywall plaster with subtle damp bottom seam.
    for (let gy = 0; gy < 16; gy++) {
      for (let gx = 0; gx < 16; gx++) {
        if (gy >= 13) dot(gx, gy, -18, -20, -22);
        else if (texHash(gx, gy, 9) < 0.25) {
          const d = (texHash(gx, gy, 91) - 0.5) * 14;
          dot(gx, gy, d, d, d);
        }
      }
    }
  } else if (id === 14) {
    // Fluorescent lamp housing with bright center tube bars.
    for (let i = 0; i < 16; i++) {
      dot(i, 0, -70, -60, -45);
      dot(i, 15, -70, -60, -45);
    }
    dot(1, 3, 28, 28, 32, 14, 4);
    dot(1, 9, 28, 28, 32, 14, 4);
    dot(1, 7, -45, -40, -30, 14, 2);
  } else if (id === 11 || id === 12 || id === 13) {
    // Ore veins embedded in dark rock speckle.
    for (let gy = 0; gy < 16; gy++) {
      for (let gx = 0; gx < 16; gx++) {
        const rock = (texHash(gx, gy, id) - 0.5) * 28;
        ctx.fillStyle = rgbStr(92 * shade + rock, 90 * shade + rock, 96 * shade + rock);
        ctx.fillRect(ox + gx * px, oy + gy * px, px, px);
      }
    }
    const ore = id === 11 ? [210, 148, 96] : id === 12 ? [246, 206, 62] : [132, 245, 78];
    const clusters = [[3, 3], [10, 4], [5, 10], [11, 11], [7, 7]];
    for (const [cx, cy] of clusters) {
      ctx.fillStyle = rgbStr(ore[0] * shade, ore[1] * shade, ore[2] * shade);
      ctx.fillRect(ox + cx * px, oy + cy * px, 2 * px, 2 * px);
      ctx.fillStyle = rgbStr(ore[0] * 1.15, ore[1] * 1.15, ore[2] * 1.15);
      ctx.fillRect(ox + cx * px, oy + cy * px, px, px);
    }
  } else if (id >= 1) {
    // Mineral / earth speckle for stone, dirt, concrete, gravel, asphalt, bedrock.
    const amp = id === 3 || id === 10 ? 28 : 18;
    for (let gy = 0; gy < 16; gy++) {
      for (let gx = 0; gx < 16; gx++) {
        const n = (texHash(gx, gy, id) - 0.5) * amp;
        if (Math.abs(n) > 3) dot(gx, gy, n, n, n);
      }
    }
  }
}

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
      paintBlockCell(ctx, id * cell, row * rowH, cell, id, color, shade);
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
  const palette = new DynamicTexture("zcc-pal", { width: 576, height: 96 }, scene, false);
  palette.hasAlpha = false;
  paintPalette(palette);
  palette.updateSamplingMode?.(1);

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
  gunMat.diffuseColor = new Color3(0.04, 0.045, 0.05);
  gunMat.specularColor = new Color3(0.08, 0.09, 0.1);
  gunMat.emissiveColor = new Color3(0.28, 0.31, 0.36);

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
  const hang = (mesh, height) => {
    const data = mesh.getVerticesData("position");
    const next = new Float32Array(data.length);
    for (let i = 0; i < data.length; i += 3) {
      next[i] = data[i];
      next[i + 1] = data[i + 1] - height / 2;
      next[i + 2] = data[i + 2];
    }
    mesh.setVerticesData("position", next);
    mesh.position.y += height / 2;
  };
  hang(armL, tall * 0.4);
  hang(armR, tall * 0.4);
  if (legL) hang(legL, tall * 0.34);
  if (legR) hang(legR, tall * 0.34);
  armL.rotation.x = 0.45;
  armR.rotation.x = 0.45;
  root.metadata = { armL, armR, legL, legR, baseArmX: 0.45 };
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
      ["barrel", 0.03, 0.03, 0.95, 0, 0.03, 0.42],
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
      ["body", 0.1, 0.1, 0.24, 0, 0, 0],
      ["coil", 0.085, 0.085, 0.2, 0, 0.045, 0.22, "cryo"],
      ["grip", 0.05, 0.13, 0.06, 0, -0.11, -0.06, "wood"],
    ],
  },
  blunderbuss: {
    at: [0.19, -0.17, 0.38],
    parts: [
      ["stock", 0.08, 0.1, 0.32, 0, -0.02, -0.18, "wood"],
      ["body", 0.11, 0.1, 0.28, 0, 0.01, 0.06],
      ["bell", 0.16, 0.15, 0.18, 0, 0.02, 0.28],
      ["grip", 0.055, 0.13, 0.06, 0, -0.1, -0.04, "wood"],
    ],
  },
  nailgun: {
    at: [0.22, -0.19, 0.46],
    parts: [
      ["body", 0.1, 0.12, 0.3, 0, 0.02, 0.02],
      ["mag", 0.04, 0.24, 0.08, 0, -0.13, 0.05, "industrial"],
      ["nose", 0.045, 0.05, 0.16, 0, 0.04, 0.24],
      ["grip", 0.05, 0.12, 0.055, 0, -0.09, -0.08],
    ],
  },
  crossbow: {
    at: [0.2, -0.17, 0.38],
    parts: [
      ["stock", 0.06, 0.08, 0.34, 0, -0.01, -0.18, "wood"],
      ["rail", 0.055, 0.05, 0.54, 0, 0.03, 0.12],
      ["limbL", 0.28, 0.03, 0.05, -0.14, 0.03, 0.34, false, 0.25],
      ["limbR", 0.28, 0.03, 0.05, 0.14, 0.03, 0.34, false, -0.25],
      ["bolt", 0.025, 0.025, 0.28, 0, 0.06, 0.28, "muzzle"],
    ],
  },
  flamer: {
    at: [0.19, -0.17, 0.4],
    parts: [
      ["tube", 0.11, 0.11, 0.56, 0, 0.03, 0.14],
      ["tank", 0.12, 0.14, 0.24, 0.04, -0.08, -0.04, "industrial"],
      ["pilot", 0.04, 0.04, 0.08, 0, 0.06, 0.44, "muzzle"],
      ["grip", 0.05, 0.13, 0.06, 0, -0.1, -0.12],
    ],
  },
  frostbite: {
    at: [0.19, -0.17, 0.4],
    parts: [
      ["tube", 0.12, 0.12, 0.5, 0, 0.03, 0.12],
      ["tank", 0.12, 0.14, 0.24, -0.04, -0.07, -0.04, "cryo"],
      ["nozzle", 0.15, 0.15, 0.1, 0, 0.03, 0.38, "cryo"],
      ["grip", 0.05, 0.13, 0.06, 0, -0.1, -0.12],
    ],
  },
  launcher: {
    at: [0.18, -0.16, 0.38],
    parts: [
      ["tube", 0.16, 0.16, 0.58, 0, 0.03, 0.14],
      ["sight", 0.04, 0.06, 0.05, 0, 0.13, 0.24, "muzzle"],
      ["grip", 0.055, 0.14, 0.06, 0, -0.11, -0.06, "wood"],
    ],
  },
};

function gunFamily(id) {
  return GUN_KITS[id] ? id : "pistol";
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
    const cryo = new StandardMaterial("zcc-cryo", scene);
    cryo.emissiveColor = new Color3(0.35, 0.88, 1);
    cryo.disableLighting = true;
    const industrial = new StandardMaterial("zcc-industrial", scene);
    industrial.diffuseColor = new Color3(0.12, 0.08, 0.01);
    industrial.specularColor = new Color3(0.06, 0.05, 0.02);
    industrial.emissiveColor = new Color3(0.85, 0.56, 0.08);
    kitMaterials = { muzzle, wood, cryo, industrial };
    gunMaterials.set(scene, kitMaterials);
  }
  const root = new TransformNode("viewmodel", scene);
  root.parent = camera;
  const kit = GUN_KITS[gunFamily(kind)];
  root.position.set(kit.at[0], kit.at[1], kit.at[2]);
  let front = 0.4;
  for (const [name, width, height, depth, x, y, z, tag, rotY] of kit.parts) {
    const mesh = MeshBuilder.CreateBox(name, { width, height, depth }, scene);
    const wood = tag === "wood" || (!tag && (name === "grip" || name === "stock"));
    const matTag = tag === true ? "muzzle" : tag;
    const mat = matTag === "muzzle" ? kitMaterials.muzzle
      : matTag === "cryo" ? kitMaterials.cryo
        : matTag === "industrial" ? kitMaterials.industrial
          : wood ? kitMaterials.wood : material;
    const emissivePart = matTag === "muzzle" || matTag === "cryo";
    mesh.material = mat;
    mesh.parent = root;
    mesh.position.set(x, y, z);
    if (rotY) mesh.rotation.y = rotY;
    mesh.isPickable = false;
    if (glow && !emissivePart) glow.addExcludedMesh(mesh);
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
