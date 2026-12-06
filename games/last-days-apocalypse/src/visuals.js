/**
 * Atmosphere, procedural materials, stylized characters, combat VFX —
 * keeps the package texture-free (DynamicTexture canvas paint only).
 */

import {
  Color3, Color4, DirectionalLight, DynamicTexture, GlowLayer,
  HemisphericLight, MeshBuilder, PBRMaterial, ShadowGenerator, StandardMaterial,
  TransformNode, Vector3,
} from '../vendor/babylon-lda.js';

function paintNoise(ctx, w, h, base, variance, density = 0.35) {
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let i = 0; i < w * h; i++) {
    const n = Math.random();
    const v = n < density ? (Math.random() - 0.5) * variance : (Math.random() - 0.5) * variance * 0.25;
    d[i * 4] = Math.max(0, Math.min(255, base[0] + v));
    d[i * 4 + 1] = Math.max(0, Math.min(255, base[1] + v));
    d[i * 4 + 2] = Math.max(0, Math.min(255, base[2] + v));
    d[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

function makeTex(scene, name, size, painter) {
  const tex = new DynamicTexture(name, { width: size, height: size }, scene, false);
  const ctx = tex.getContext();
  painter(ctx, size, size);
  tex.update();
  tex.wrapU = 1;
  tex.wrapV = 1;
  return tex;
}

export function createMaterialLibrary(scene) {
  const grassTex = makeTex(scene, 'tex_grass', 128, (ctx, w, h) => {
    paintNoise(ctx, w, h, [62, 88, 48], 28, 0.55);
    ctx.fillStyle = 'rgba(40,70,30,0.35)';
    for (let i = 0; i < 80; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      ctx.fillRect(x, y, 1 + Math.random() * 2, 3 + Math.random() * 5);
    }
  });
  grassTex.uScale = 8;
  grassTex.vScale = 8;

  const asphaltTex = makeTex(scene, 'tex_asphalt', 128, (ctx, w, h) => {
    paintNoise(ctx, w, h, [48, 50, 52], 18, 0.4);
    ctx.strokeStyle = 'rgba(200,190,140,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.48, 0);
    ctx.lineTo(w * 0.52, h);
    ctx.setLineDash([10, 12]);
    ctx.stroke();
  });
  asphaltTex.uScale = 4;
  asphaltTex.vScale = 4;

  const dirtTex = makeTex(scene, 'tex_dirt', 128, (ctx, w, h) => {
    paintNoise(ctx, w, h, [78, 62, 42], 22, 0.5);
  });
  dirtTex.uScale = 6;
  dirtTex.vScale = 6;

  const sandTex = makeTex(scene, 'tex_sand', 128, (ctx, w, h) => {
    paintNoise(ctx, w, h, [196, 178, 128], 22, 0.45);
    ctx.fillStyle = 'rgba(210,190,140,0.25)';
    for (let i = 0; i < 120; i++) {
      ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1);
    }
  });
  sandTex.uScale = 7;
  sandTex.vScale = 7;

  const rockTex = makeTex(scene, 'tex_rock', 128, (ctx, w, h) => {
    paintNoise(ctx, w, h, [92, 88, 82], 28, 0.55);
    ctx.strokeStyle = 'rgba(60,58,54,0.35)';
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.random() * w, Math.random() * h);
      ctx.lineTo(Math.random() * w, Math.random() * h);
      ctx.stroke();
    }
  });
  rockTex.uScale = 5;
  rockTex.vScale = 5;

  const fieldTex = makeTex(scene, 'tex_field', 128, (ctx, w, h) => {
    paintNoise(ctx, w, h, [118, 108, 58], 20, 0.4);
    ctx.strokeStyle = 'rgba(90,75,35,0.35)';
    for (let y = 8; y < h; y += 10) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + 2);
      ctx.stroke();
    }
  });
  fieldTex.uScale = 6;
  fieldTex.vScale = 6;

  const forestFloorTex = makeTex(scene, 'tex_ffloor', 128, (ctx, w, h) => {
    paintNoise(ctx, w, h, [42, 62, 36], 24, 0.6);
    ctx.fillStyle = 'rgba(30,45,22,0.5)';
    for (let i = 0; i < 50; i++) {
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 4);
    }
  });
  forestFloorTex.uScale = 7;
  forestFloorTex.vScale = 7;

  const snowGrassTex = makeTex(scene, 'tex_snowgrass', 128, (ctx, w, h) => {
    paintNoise(ctx, w, h, [168, 176, 182], 18, 0.5);
    ctx.fillStyle = 'rgba(210,215,220,0.35)';
    for (let i = 0; i < 40; i++) {
      ctx.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 4, 2);
    }
  });
  snowGrassTex.uScale = 6;
  snowGrassTex.vScale = 6;

  const woodTex = makeTex(scene, 'tex_wood', 64, (ctx, w, h) => {
    paintNoise(ctx, w, h, [110, 78, 48], 16, 0.3);
    ctx.strokeStyle = 'rgba(60,40,20,0.35)';
    for (let y = 4; y < h; y += 8) {
      ctx.beginPath();
      ctx.moveTo(0, y + Math.sin(y) * 2);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  });

  const brickTex = makeTex(scene, 'tex_brick', 128, (ctx, w, h) => {
    ctx.fillStyle = '#6e5548';
    ctx.fillRect(0, 0, w, h);
    const bw = 16;
    const bh = 8;
    for (let row = 0; row < h / bh; row++) {
      const off = (row % 2) * (bw / 2);
      for (let col = -1; col < w / bw + 1; col++) {
        const x = col * bw + off;
        const y = row * bh;
        ctx.fillStyle = `rgb(${95 + (row * 7 + col * 3) % 30},${70 + (row * 5) % 20},${55 + (col * 4) % 18})`;
        ctx.fillRect(x + 1, y + 1, bw - 2, bh - 2);
      }
    }
  });
  brickTex.uScale = 3;
  brickTex.vScale = 2;

  const roofTex = makeTex(scene, 'tex_roof', 64, (ctx, w, h) => {
    paintNoise(ctx, w, h, [90, 48, 42], 14, 0.35);
    ctx.fillStyle = 'rgba(40,20,18,0.25)';
    for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);
  });

  const foliageTex = makeTex(scene, 'tex_foliage', 64, (ctx, w, h) => {
    paintNoise(ctx, w, h, [48, 92, 36], 36, 0.65);
    ctx.fillStyle = 'rgba(20,50,15,0.4)';
    for (let i = 0; i < 60; i++) {
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const plasterTex = makeTex(scene, 'tex_plaster', 64, (ctx, w, h) => {
    paintNoise(ctx, w, h, [168, 158, 138], 14, 0.4);
    ctx.strokeStyle = 'rgba(90,80,70,0.2)';
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.random() * w, Math.random() * h);
      ctx.lineTo(Math.random() * w, Math.random() * h);
      ctx.stroke();
    }
  });

  const mk = (name, color, tex = null, opts = {}) => {
    const m = new StandardMaterial(name, scene);
    m.diffuseColor = color;
    m.specularColor = opts.specular || new Color3(0.04, 0.04, 0.04);
    if (tex) m.diffuseTexture = tex;
    if (opts.emissive) m.emissiveColor = opts.emissive;
    if (opts.alpha != null) m.alpha = opts.alpha;
    if (opts.roughness != null) m.specularPower = Math.max(8, (1 - opts.roughness) * 128);
    return m;
  };

  const mkPbr = (name, color, tex = null, { metal = 0, rough = 0.75, alpha = 1 } = {}) => {
    const m = new PBRMaterial(name, scene);
    m.albedoColor = color;
    if (tex) m.albedoTexture = tex;
    m.metallic = metal;
    m.roughness = rough;
    m.environmentIntensity = 0.35;
    m.alpha = alpha;
    m.useRadianceOverAlpha = true;
    return m;
  };

  const metalGrainTex = makeTex(scene, 'tex_metalgrain', 64, (ctx, w, h) => {
    paintNoise(ctx, w, h, [128, 132, 138], 22, 0.55);
    ctx.strokeStyle = 'rgba(60,62,68,0.25)';
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.moveTo(0, (i + Math.random()) * (h / 18));
      ctx.lineTo(w, (i + 0.4 + Math.random() * 0.2) * (h / 18));
      ctx.stroke();
    }
  });
  metalGrainTex.uScale = 4;
  metalGrainTex.vScale = 4;

  return {
    grass: mk('v_grass', new Color3(0.55, 0.7, 0.45), grassTex),
    asphalt: mk('v_asphalt', new Color3(0.55, 0.55, 0.55), asphaltTex, { specular: new Color3(0.08, 0.08, 0.08) }),
    dirt: mk('v_dirt', new Color3(0.65, 0.55, 0.4), dirtTex),
    wood: mk('v_wood', new Color3(0.7, 0.55, 0.35), woodTex),
    wall: mk('v_wall', new Color3(0.78, 0.72, 0.62), brickTex),
    plaster: mk('v_plaster', new Color3(0.78, 0.74, 0.64), plasterTex),
    roof: mk('v_roof', new Color3(0.55, 0.32, 0.28), roofTex),
    floor: mk('v_floor', new Color3(0.55, 0.45, 0.32), woodTex),
    scrap: mk('v_scrap', new Color3(0.75, 0.65, 0.35), null, { emissive: new Color3(0.12, 0.1, 0.04) }),
    metal: mk('v_metal', new Color3(0.45, 0.48, 0.5), null, { specular: new Color3(0.35, 0.35, 0.38) }),
    foliage: mk('v_foliage', new Color3(0.45, 0.65, 0.35), foliageTex),
    foliageDry: mk('v_foliage_dry', new Color3(0.55, 0.52, 0.28), foliageTex),
    bark: mk('v_bark', new Color3(0.32, 0.22, 0.14), woodTex),
    glass: mk('v_glass', new Color3(0.45, 0.55, 0.65), null, { alpha: 0.45, specular: new Color3(0.5, 0.5, 0.55) }),
    mattress: mk('v_mattress', new Color3(0.45, 0.5, 0.62)),
    blood: mk('v_blood', new Color3(0.45, 0.05, 0.05), null, { emissive: new Color3(0.15, 0, 0) }),
    concrete: mk('v_concrete', new Color3(0.58, 0.56, 0.52), dirtTex, { specular: new Color3(0.1, 0.1, 0.1) }),
    rust: mk('v_rust', new Color3(0.55, 0.3, 0.18), dirtTex),
    water: mk('v_water', new Color3(0.22, 0.38, 0.48), null, {
      alpha: 0.82,
      specular: new Color3(0.45, 0.5, 0.55),
      emissive: new Color3(0.04, 0.08, 0.1),
    }),
    sand: mk('v_sand', new Color3(0.82, 0.74, 0.52), sandTex),
    rock: mk('v_rock', new Color3(0.52, 0.5, 0.46), rockTex, { specular: new Color3(0.12, 0.12, 0.12) }),
    field: mk('v_field', new Color3(0.58, 0.52, 0.32), fieldTex),
    forestFloor: mk('v_ffloor', new Color3(0.32, 0.48, 0.28), forestFloorTex),
    snowGrass: mk('v_snowgrass', new Color3(0.72, 0.76, 0.78), snowGrassTex, { emissive: new Color3(0.07, 0.08, 0.1) }),
    shore: mk('v_shore', new Color3(0.55, 0.62, 0.48), sandTex, { alpha: 0.92 }),
    pbrAsphalt: mkPbr('v_pbr_asphalt', new Color3(0.22, 0.23, 0.24), asphaltTex, { metal: 0.02, rough: 0.92 }),
    pbrConcrete: mkPbr('v_pbr_conc', new Color3(0.52, 0.5, 0.48), dirtTex, { metal: 0, rough: 0.82 }),
    pbrMetal: mkPbr('v_pbr_metal', new Color3(0.42, 0.44, 0.46), metalGrainTex, { metal: 0.92, rough: 0.38 }),
    pbrGlass: mkPbr('v_pbr_glass', new Color3(0.38, 0.52, 0.62), null, { metal: 0.05, rough: 0.06, alpha: 0.42 }),
    pbrBrick: mkPbr('v_pbr_brick', new Color3(0.55, 0.38, 0.32), brickTex, { metal: 0, rough: 0.78 }),
  };
}

const DRY_SPEC = {
  asphalt: new Color3(0.08, 0.08, 0.08),
  concrete: new Color3(0.1, 0.1, 0.1),
  grass: new Color3(0.03, 0.04, 0.03),
  rock: new Color3(0.12, 0.12, 0.12),
};

/** Rain/storm wet sheen across outdoor surfaces (StandardMaterial specular only). */
export function applyWeatherSurfaceGloss(mats, condition) {
  if (!mats) return;
  const wet = condition === 'rain' || condition === 'storm';
  const snow = condition === 'snow';
  const specAsphalt = wet ? new Color3(0.32, 0.34, 0.36) : DRY_SPEC.asphalt;
  const specConcrete = wet ? new Color3(0.24, 0.25, 0.26) : DRY_SPEC.concrete;
  const specGrass = wet ? new Color3(0.09, 0.11, 0.08) : DRY_SPEC.grass;
  const specRock = snow ? new Color3(0.22, 0.23, 0.25) : wet ? new Color3(0.18, 0.19, 0.2) : DRY_SPEC.rock;
  if (mats.asphalt) mats.asphalt.specularColor = specAsphalt;
  if (mats.concrete) mats.concrete.specularColor = specConcrete;
  if (mats.grass) mats.grass.specularColor = specGrass;
  if (mats.rock) mats.rock.specularColor = specRock;
  if (mats.water) {
    mats.water.specularColor = wet
      ? new Color3(0.62, 0.66, 0.7)
      : new Color3(0.45, 0.5, 0.55);
    mats.water.emissiveColor = wet
      ? new Color3(0.06, 0.1, 0.14)
      : new Color3(0.04, 0.08, 0.1);
  }
}

/** Zone/elevation emissive & diffuse accents — cheap biome variety. */
export function applyBiomeMaterialAccents(mats, { zoneId = 'wilds', elev = 0, night = false, season = 'autumn' } = {}) {
  if (!mats) return;
  const pine = zoneId === 'pinecrest';
  const peak = elev > 12;
  const urban = zoneId === 'downtown' || zoneId === 'harbor' || zoneId === 'industrial';

  if (mats.forestFloor) {
    mats.forestFloor.emissiveColor = night && pine
      ? new Color3(0.04, 0.07, 0.03)
      : new Color3(0.01, 0.02, 0.01);
  }
  if (mats.snowGrass) {
    mats.snowGrass.emissiveColor = peak
      ? new Color3(0.1, 0.11, 0.14)
      : new Color3(0.07, 0.08, 0.1);
  }
  if (mats.grass) {
    const autumn = season === 'autumn' || season === 'fall';
    mats.grass.diffuseColor = zoneId === 'oakridge' && autumn
      ? new Color3(0.52, 0.62, 0.38)
      : zoneId === 'farmland'
        ? new Color3(0.48, 0.58, 0.36)
        : new Color3(0.55, 0.7, 0.45);
  }
  if (mats.scrap) {
    mats.scrap.emissiveColor = urban
      ? new Color3(0.14, 0.11, 0.04)
      : new Color3(0.12, 0.1, 0.04);
  }
  if (mats.glass && night && urban) {
    mats.glass.emissiveColor = new Color3(0.06, 0.08, 0.12);
    mats.glass.specularColor = new Color3(0.55, 0.58, 0.62);
  } else if (mats.glass) {
    mats.glass.emissiveColor = new Color3(0, 0, 0);
    mats.glass.specularColor = new Color3(0.5, 0.5, 0.55);
  }
  if (mats.pbrAsphalt && urban) {
    mats.pbrAsphalt.roughness = night ? 0.9 : 0.86;
  }
  if (mats.foliage && pine) {
    mats.foliage.emissiveColor = night ? new Color3(0.03, 0.06, 0.02) : new Color3(0, 0, 0);
  }
}

/** Subtle trauma / weather color grade via ambient + sky lerp. */
export function applySceneColorGrade(scene, atmo, { night, condition, bloodLoss = 0, panic = 0 }) {
  if (!scene || !atmo?.hemi) return;
  let amb = night ? new Color3(0.09, 0.1, 0.14) : new Color3(0.18, 0.2, 0.22);
  if (condition === 'storm') amb = Color3.Lerp(amb, new Color3(0.12, 0.13, 0.15), 0.45);
  if (condition === 'fog') amb = Color3.Lerp(amb, new Color3(0.16, 0.17, 0.19), 0.35);
  const trauma = Math.min(1, bloodLoss * 1.1 + panic / 110);
  if (trauma > 0.08) {
    amb = Color3.Lerp(amb, new Color3(0.22, 0.1, 0.09), trauma * 0.55);
  }
  scene.ambientColor = amb;
}

export function setupAtmosphere(scene) {
  scene.clearColor = new Color4(0.42, 0.52, 0.58, 1);
  scene.fogMode = scene.constructor.FOGMODE_LINEAR || 1;
  scene.fogColor = new Color3(0.55, 0.62, 0.68);
  scene.fogStart = 35;
  scene.fogEnd = 140;
  scene.ambientColor = new Color3(0.18, 0.2, 0.22);

  const hemi = new HemisphericLight('sky', new Vector3(0.15, 1, 0.1), scene);
  hemi.intensity = 0.8;
  hemi.diffuse = new Color3(0.9, 0.93, 1);
  hemi.groundColor = new Color3(0.38, 0.32, 0.24);
  hemi.specular = new Color3(0.08, 0.08, 0.08);

  const sun = new DirectionalLight('sun', new Vector3(-0.55, -1.1, -0.35), scene);
  sun.position = new Vector3(60, 90, 40);
  sun.intensity = 1.25;
  sun.diffuse = new Color3(1, 0.93, 0.78);
  sun.specular = new Color3(1, 0.95, 0.85);

  const fill = new HemisphericLight('fill', new Vector3(-0.4, 0.2, 0.6), scene);
  fill.intensity = 0.18;
  fill.diffuse = new Color3(0.45, 0.55, 0.7);
  fill.groundColor = new Color3(0.1, 0.08, 0.06);

  const moon = new DirectionalLight('moon', new Vector3(0.35, -0.85, 0.45), scene);
  moon.position = new Vector3(-40, 70, -30);
  moon.intensity = 0;
  moon.diffuse = new Color3(0.55, 0.65, 0.95);
  moon.specular = new Color3(0.2, 0.25, 0.35);

  // Soft sky dome (inside-facing sphere)
  const sky = MeshBuilder.CreateSphere('skyDome', { diameter: 420, segments: 16 }, scene);
  sky.infiniteDistance = true;
  const skyMat = new StandardMaterial('skyMat', scene);
  skyMat.backFaceCulling = false;
  skyMat.disableLighting = true;
  skyMat.emissiveColor = new Color3(0.45, 0.58, 0.72);
  sky.material = skyMat;
  sky.isPickable = false;

  let shadowGen = null;
  try {
    shadowGen = new ShadowGenerator(1024, sun);
    shadowGen.useBlurExponentialShadowMap = true;
    shadowGen.blurKernel = 16;
    shadowGen.darkness = 0.35;
    shadowGen.bias = 0.0005;
  } catch (err) {
    console.warn('Shadows unavailable', err);
  }

  let glow = null;
  try {
    glow = new GlowLayer('glow', scene, { blurKernelSize: 24 });
    glow.intensity = 0.68;
  } catch (err) {
    console.warn('GlowLayer unavailable', err);
  }

  return { hemi, sun, fill, moon, sky, skyMat, shadowGen, glow };
}

export function updateAtmosphere(atmo, {
  night, condition, bloodLoss = 0, panic = 0, season = 'autumn', minutes = 12 * 60,
}) {
  const { sun, hemi, fill, moon, skyMat } = atmo;
  const storm = condition === 'storm';
  const fog = condition === 'fog';
  const rain = condition === 'rain';
  const snow = condition === 'snow';
  const hour = minutes / 60;
  const dawn = !night && hour >= 5 && hour < 8;
  const dusk = !night && hour >= 17 && hour < 20;
  const twilight = dawn || dusk;
  const twilightT = dawn ? (hour - 5) / 3 : dusk ? (hour - 17) / 3 : 0;

  if (moon) moon.intensity = 0;

  if (night) {
    sun.intensity = 0.06;
    hemi.intensity = 0.22;
    fill.intensity = 0.38;
    if (moon) {
      moon.intensity = 0.58;
      moon.diffuse = new Color3(0.62, 0.72, 0.98);
      moon.specular = new Color3(0.28, 0.32, 0.42);
    }
    sun.diffuse = new Color3(0.28, 0.34, 0.58);
    if (fill) fill.diffuse = new Color3(0.38, 0.45, 0.72);
    skyMat.emissiveColor = new Color3(0.035, 0.05, 0.12);
    atmo._fogColor = new Color3(0.05, 0.07, 0.13);
  } else if (storm) {
    sun.intensity = 0.28;
    hemi.intensity = 0.38;
    fill.intensity = 0.2;
    skyMat.emissiveColor = new Color3(0.22, 0.25, 0.28);
    atmo._fogColor = new Color3(0.28, 0.3, 0.32);
  } else if (fog) {
    // Cool grey haze — not a white-out
    sun.intensity = 0.55;
    hemi.intensity = 0.5;
    fill.intensity = 0.3;
    sun.diffuse = new Color3(0.78, 0.8, 0.82);
    skyMat.emissiveColor = new Color3(0.42, 0.46, 0.5);
    atmo._fogColor = new Color3(0.48, 0.52, 0.55);
  } else if (snow) {
    sun.intensity = 0.85;
    hemi.intensity = 0.7;
    fill.intensity = 0.25;
    sun.diffuse = new Color3(0.92, 0.94, 1);
    skyMat.emissiveColor = new Color3(0.7, 0.76, 0.84);
    atmo._fogColor = new Color3(0.62, 0.68, 0.74);
  } else if (rain) {
    sun.intensity = 0.55;
    hemi.intensity = 0.48;
    fill.intensity = 0.22;
    skyMat.emissiveColor = new Color3(0.34, 0.4, 0.44);
    atmo._fogColor = new Color3(0.38, 0.42, 0.46);
  } else {
    sun.intensity = twilight ? 0.92 + twilightT * 0.2 : 1.15;
    hemi.intensity = twilight ? 0.62 + twilightT * 0.08 : 0.68;
    fill.intensity = twilight ? 0.34 : 0.26;
    const daySun = new Color3(1, 0.93, 0.78);
    const duskSun = new Color3(1, 0.62, 0.38);
    sun.diffuse = twilight
      ? Color3.Lerp(duskSun, daySun, dawn ? twilightT : 1 - twilightT)
      : daySun;
    const seasonSky = season === 'winter'
      ? new Color3(0.55, 0.64, 0.78)
      : season === 'spring'
        ? new Color3(0.5, 0.66, 0.74)
        : season === 'summer'
          ? new Color3(0.42, 0.62, 0.82)
          : new Color3(0.52, 0.58, 0.68);
    const twiSky = new Color3(0.58, 0.42, 0.36);
    skyMat.emissiveColor = twilight
      ? Color3.Lerp(twiSky, seasonSky, dawn ? twilightT : 1 - twilightT)
      : seasonSky;
    atmo._fogColor = twilight
      ? Color3.Lerp(new Color3(0.52, 0.38, 0.32), new Color3(0.5, 0.58, 0.64), dawn ? twilightT : 1 - twilightT)
      : new Color3(0.5, 0.58, 0.64);
    if (twilight) {
      hemi.groundColor = new Color3(0.42, 0.3, 0.22);
      if (fill) fill.diffuse = new Color3(0.75, 0.52, 0.38);
    } else {
      hemi.groundColor = new Color3(0.38, 0.32, 0.24);
      if (fill) fill.diffuse = new Color3(0.45, 0.55, 0.7);
    }
  }

  // Trauma grading
  if (bloodLoss > 0.2 || panic > 40) {
    const t = Math.min(1, bloodLoss * 1.2 + panic / 120);
    skyMat.emissiveColor = Color3.Lerp(skyMat.emissiveColor, new Color3(0.35, 0.12, 0.1), t * 0.5);
  }

  const fogStart = bloodLoss > 0.25 ? 16 : fog ? 22 : snow ? 30 : 38;
  let fogEnd = night ? 85 : fog ? 78 : storm ? 95 : snow ? 120 : rain ? 130 : 165;
  if (fogEnd <= fogStart + 20) fogEnd = fogStart + 40;

  return {
    fogColor: atmo._fogColor,
    fogEnd,
    fogStart,
  };
}

/**
 * High-elevation haze tuning — keeps NW peaks readable (less white wash).
 * @param {number} elevM - sampleElevation at player XZ
 */
export function tintAtmosphereForElevation(atmo, fogState, elevM) {
  if (elevM < 11) return { ...fogState, clearMul: [0.85, 0.88, 0.9] };
  const t = Math.min(1, (elevM - 11) / 13);
  const fogColor = Color3.Lerp(
    fogState.fogColor,
    new Color3(0.36, 0.43, 0.5),
    t * 0.72,
  );
  const fogStart = fogState.fogStart + t * 14;
  let fogEnd = fogState.fogEnd + t * 62;
  if (fogEnd <= fogStart + 28) fogEnd = fogStart + 40;
  const clearMul = [
    0.85 - t * 0.12,
    0.88 - t * 0.1,
    0.9 - t * 0.06,
  ];
  return { fogColor, fogStart, fogEnd, clearMul };
}

export function castShadow(atmo, mesh) {
  if (!atmo?.shadowGen || !mesh) return;
  try {
    atmo.shadowGen.addShadowCaster(mesh);
  } catch { /* ignore */ }
}

export function receiveShadow(mesh) {
  if (mesh) mesh.receiveShadows = true;
}

/** Stylized survivor: torso + head + limbs under a TransformNode. */
export function createSurvivorVisual(scene, mats) {
  const root = new TransformNode('survivorRoot', scene);
  const bodyMat = new StandardMaterial('survBody', scene);
  bodyMat.diffuseColor = new Color3(0.18, 0.38, 0.52);
  bodyMat.specularColor = new Color3(0.08, 0.08, 0.1);
  const vestMat = new StandardMaterial('survVest', scene);
  vestMat.diffuseColor = new Color3(0.72, 0.38, 0.18);
  vestMat.specularColor = new Color3(0.05, 0.05, 0.05);
  const skinMat = new StandardMaterial('survSkin', scene);
  skinMat.diffuseColor = new Color3(0.72, 0.55, 0.42);
  const pantMat = new StandardMaterial('survPant', scene);
  pantMat.diffuseColor = new Color3(0.14, 0.16, 0.22);
  const capMat = new StandardMaterial('survCap', scene);
  capMat.diffuseColor = new Color3(0.25, 0.28, 0.32);

  const torso = MeshBuilder.CreateBox('survTorso', { width: 0.55, height: 0.7, depth: 0.32 }, scene);
  torso.position.y = 1.05;
  torso.material = bodyMat;
  torso.parent = root;

  const vest = MeshBuilder.CreateBox('survVest', { width: 0.58, height: 0.45, depth: 0.34 }, scene);
  vest.position.y = 1.12;
  vest.material = vestMat;
  vest.parent = root;

  const head = MeshBuilder.CreateSphere('survHead', { diameter: 0.36, segments: 8 }, scene);
  head.position.y = 1.55;
  head.material = skinMat;
  head.parent = root;

  const cap = MeshBuilder.CreateBox('survCap', { width: 0.38, height: 0.1, depth: 0.36 }, scene);
  cap.position.y = 1.76;
  cap.material = capMat;
  cap.parent = root;

  const pack = MeshBuilder.CreateBox('survPack', { width: 0.4, height: 0.45, depth: 0.18 }, scene);
  pack.position.set(0, 1.05, -0.28);
  pack.material = mats.wood || mats.bark;
  pack.parent = root;

  const strapMat = new StandardMaterial('survStrap', scene);
  strapMat.diffuseColor = new Color3(0.22, 0.2, 0.16);
  for (const sx of [-0.14, 0.14]) {
    const strap = MeshBuilder.CreateBox(`survStrap_${sx}`, { width: 0.06, height: 0.5, depth: 0.06 }, scene);
    strap.position.set(sx, 1.22, -0.08);
    strap.material = strapMat;
    strap.parent = root;
  }

  const belt = MeshBuilder.CreateBox('survBelt', { width: 0.54, height: 0.1, depth: 0.34 }, scene);
  belt.position.y = 0.82;
  belt.material = pantMat;
  belt.parent = root;

  const bootMat = new StandardMaterial('survBoot', scene);
  bootMat.diffuseColor = new Color3(0.18, 0.14, 0.1);
  bootMat.specularColor = new Color3(0.12, 0.1, 0.08);

  const arms = [];
  const legs = [];
  const boots = [];
  for (const [sx, name] of [[-0.22, 'L'], [0.22, 'R']]) {
    const leg = MeshBuilder.CreateCylinder(`survLeg${name}`, { height: 0.7, diameter: 0.16, tessellation: 6 }, scene);
    leg.position.set(sx, 0.35, 0);
    leg.material = pantMat;
    leg.parent = root;
    legs.push(leg);
    const boot = MeshBuilder.CreateBox(`survBoot${name}`, { width: 0.2, height: 0.14, depth: 0.28 }, scene);
    boot.position.set(sx, 0.07, 0.04);
    boot.material = bootMat;
    boot.parent = root;
    boots.push(boot);
    const arm = MeshBuilder.CreateCylinder(`survArm${name}`, { height: 0.55, diameter: 0.12, tessellation: 6 }, scene);
    arm.position.set(sx * 1.55, 1.1, 0);
    arm.rotation.z = sx > 0 ? -0.25 : 0.25;
    arm.material = skinMat;
    arm.parent = root;
    arms.push(arm);
  }

  const bat = MeshBuilder.CreateBox('survMachete', { width: 0.04, height: 0.82, depth: 0.14 }, scene);
  bat.position.set(0.42, 1.05, 0.28);
  bat.rotation.z = -0.62;
  bat.rotation.x = 0.2;
  const bladeMat = new StandardMaterial('survBlade', scene);
  bladeMat.diffuseColor = new Color3(0.52, 0.54, 0.56);
  bladeMat.specularColor = new Color3(0.35, 0.35, 0.38);
  bat.material = bladeMat;
  bat.parent = root;
  const batGrip = MeshBuilder.CreateCylinder('survGrip', { height: 0.2, diameter: 0.09, tessellation: 6 }, scene);
  batGrip.position.set(0.36, 0.68, 0.14);
  batGrip.rotation.z = -0.5;
  batGrip.material = mats.wood || mats.bark;
  batGrip.parent = root;
  const guard = MeshBuilder.CreateBox('survGuard', { width: 0.12, height: 0.03, depth: 0.06 }, scene);
  guard.position.set(0.38, 0.78, 0.2);
  guard.rotation.z = -0.5;
  guard.material = mats.metal || bladeMat;
  guard.parent = root;

  root.position = new Vector3(0, 0, 6);
  return {
    root,
    meshes: [torso, vest, head, cap, pack, belt, guard, bat, batGrip, ...boots, ...arms, ...legs],
    bodyMat,
    skinMat,
    arms,
    legs,
    bat,
    swingT: 0,
  };
}

/** Play a short arm/bat swing pose (call from melee). */
export function triggerSurvivorSwing(survivor, duration = 0.28) {
  if (!survivor) return;
  survivor.swingT = duration;
}

export function updateSurvivorAnim(survivor, dt, { moving = false, sprinting = false } = {}) {
  if (!survivor?.root) return;
  if (survivor.swingT > 0) {
    survivor.swingT = Math.max(0, survivor.swingT - dt);
    const u = 1 - survivor.swingT / 0.28;
    const arc = Math.sin(u * Math.PI);
    if (survivor.arms?.[1]) survivor.arms[1].rotation.x = -1.1 * arc;
    if (survivor.bat) {
      survivor.bat.rotation.y = -1.4 * arc;
      survivor.bat.rotation.z = -0.55 - 0.6 * arc;
    }
  } else {
    if (survivor.arms?.[1]) survivor.arms[1].rotation.x = 0;
    if (survivor.bat) {
      survivor.bat.rotation.y = 0;
      survivor.bat.rotation.z = -0.55;
    }
  }
  const t = performance.now() * 0.001;
  const bob = moving ? Math.sin(t * 12 * (sprinting ? 1.6 : 1)) : 0;
  if (survivor.legs?.[0]) survivor.legs[0].rotation.x = bob * 0.42;
  if (survivor.legs?.[1]) survivor.legs[1].rotation.x = -bob * 0.42;
  if (survivor.arms?.[0]) survivor.arms[0].rotation.x = bob * 0.15;
}

/** Multi-part infected with archetype silhouette cues. */
export function createZombieVisual(scene, archetypeId, archetype, mats) {
  const root = new TransformNode(`zRoot_${Math.random().toString(36).slice(2, 7)}`, scene);
  const scale = archetype.scale || 1;
  const col = archetype.color || [0.45, 0.55, 0.35];
  const bodyMat = new StandardMaterial(`zm_${root.name}`, scene);
  bodyMat.diffuseColor = new Color3(col[0], col[1], col[2]);
  bodyMat.specularColor = new Color3(0.03, 0.03, 0.03);
  bodyMat.emissiveColor = archetypeId === 'screamer'
    ? new Color3(0.25, 0.05, 0.08)
    : archetypeId === 'alpha'
      ? new Color3(0.12, 0.02, 0.02)
      : new Color3(0.02, 0.03, 0.01);

  const clothMat = new StandardMaterial(`zc_${root.name}`, scene);
  clothMat.diffuseColor = new Color3(col[0] * 0.55, col[1] * 0.5, col[2] * 0.45);
  clothMat.specularColor = new Color3(0.02, 0.02, 0.02);

  const h = (archetypeId === 'stalker' ? 0.95 : 1.55) * scale;
  const torsoLift = archetypeId === 'stalker' ? -0.22 : 0;
  const torso = MeshBuilder.CreateCapsule(`zt_${root.name}`, {
    height: h * 0.7,
    radius: (archetypeId === 'brute' ? 0.34 : 0.26) * scale,
  }, scene);
  torso.position.y = h * 0.45 + torsoLift;
  if (archetypeId === 'stalker') torso.rotation.x = 0.55;
  torso.material = bodyMat;
  torso.parent = root;

  if (archetypeId === 'brute') {
    for (const sx of [-0.32, 0.32]) {
      const pad = MeshBuilder.CreateBox(`zbrutePad_${sx}`, {
        width: 0.22 * scale,
        height: 0.18 * scale,
        depth: 0.28 * scale,
      }, scene);
      pad.position.set(sx * scale, h * 0.62, 0);
      pad.material = clothMat;
      pad.parent = root;
    }
  }

  const head = MeshBuilder.CreateSphere(`zh_${root.name}`, {
    diameter: (archetypeId === 'brute' ? 0.42 : 0.34) * scale,
    segments: 6,
  }, scene);
  head.position.y = h * 0.85;
  head.material = bodyMat;
  head.parent = root;

  const jacket = MeshBuilder.CreateBox(`zjacket_${root.name}`, {
    width: 0.38 * scale,
    height: h * 0.35,
    depth: 0.2 * scale,
  }, scene);
  jacket.position.y = h * 0.42;
  jacket.material = clothMat;
  jacket.parent = root;

  if (archetypeId === 'screamer') {
    for (const sx of [-0.06, 0.06]) {
      const eye = MeshBuilder.CreateSphere(`zeye_${sx}`, { diameter: 0.06 * scale, segments: 4 }, scene);
      eye.position.set(sx * scale, h * 0.86, 0.14 * scale);
      const eyeMat = new StandardMaterial(`zeyeM_${sx}`, scene);
      eyeMat.diffuseColor = new Color3(0.9, 0.15, 0.1);
      eyeMat.emissiveColor = new Color3(0.85, 0.2, 0.12);
      eye.material = eyeMat;
      eye.parent = root;
    }
  }

  if (archetypeId === 'bloater') {
    const gut = MeshBuilder.CreateSphere(`zg_${root.name}`, { diameter: 0.7 * scale, segments: 6 }, scene);
    gut.position.y = h * 0.35 + torsoLift;
    gut.scaling.z = 1.2;
    bodyMat.emissiveColor = new Color3(0.08, 0.22, 0.06);
    gut.material = bodyMat;
    gut.parent = root;
    for (let v = 0; v < 4; v++) {
      const vein = MeshBuilder.CreateBox(`zvein_${v}`, { width: 0.03, height: 0.35 * scale, depth: 0.03 }, scene);
      vein.position.set((v - 1.5) * 0.08, h * 0.5, 0.16 * scale);
      const veinMat = new StandardMaterial(`zveinM_${v}`, scene);
      veinMat.diffuseColor = new Color3(0.25, 0.55, 0.22);
      veinMat.emissiveColor = new Color3(0.12, 0.35, 0.1);
      vein.material = veinMat;
      vein.parent = root;
    }
  }
  if (archetypeId === 'alpha') {
    const crest = MeshBuilder.CreateBox(`zalphaCrest_${root.name}`, {
      width: 0.5 * scale,
      height: 0.08,
      depth: 0.28 * scale,
    }, scene);
    crest.position.set(0, h * 0.92, 0.02 * scale);
    const crestMat = new StandardMaterial(`zalphaM_${root.name}`, scene);
    crestMat.diffuseColor = new Color3(0.55, 0.12, 0.1);
    crestMat.emissiveColor = new Color3(0.35, 0.06, 0.04);
    crest.material = crestMat;
    crest.parent = root;
    const stripe = MeshBuilder.CreateBox(`zalphaStripe_${root.name}`, {
      width: 0.12 * scale,
      height: h * 0.5,
      depth: 0.22 * scale,
    }, scene);
    stripe.position.set(0, h * 0.45, 0.14 * scale);
    stripe.material = crestMat;
    stripe.parent = root;
  }
  if (archetypeId === 'stalker') {
    for (const sx of [-0.2, 0.2]) {
      const arm = MeshBuilder.CreateCylinder(`zstalkArm_${sx}`, {
        height: 0.65 * scale,
        diameter: 0.09 * scale,
        tessellation: 5,
      }, scene);
      arm.position.set(sx * scale, h * 0.38, 0.22 * scale);
      arm.rotation.x = 0.9;
      arm.material = bodyMat;
      arm.parent = root;
    }
  }
  if (archetypeId === 'screamer') {
    const jaw = MeshBuilder.CreateBox(`zj_${root.name}`, { width: 0.22, height: 0.08, depth: 0.2 }, scene);
    jaw.position.set(0, h * 0.78, 0.18 * scale);
    jaw.material = mats.blood;
    jaw.parent = root;
  }

  root.metadata = { bodyMat, flashUntil: 0 };
  return { root, bodyMat, height: h, hitReact: 0, corpseT: 0 };
}

/** Knock the zombie silhouette back briefly on hit. */
export function triggerZombieHitReact(zombie, strength = 1) {
  if (!zombie) return;
  zombie.hitReact = Math.max(zombie.hitReact || 0, 0.22 * strength);
}

export function spawnBloodDecal(scene, mats, x, z, pool = []) {
  const splat = MeshBuilder.CreateGround(`blood_${pool.length}`, { width: 0.55, height: 0.4 }, scene);
  splat.position = new Vector3(x + (Math.random() - 0.5) * 0.3, 0.03, z + (Math.random() - 0.5) * 0.3);
  splat.rotation.y = Math.random() * Math.PI;
  splat.material = mats.blood;
  splat.isPickable = false;
  pool.push(splat);
  if (pool.length > 40) {
    const old = pool.shift();
    old.dispose?.();
  }
  return splat;
}

export function spawnSporeCloudMesh(scene, x, z, radius = 4) {
  const cloud = MeshBuilder.CreateSphere(`spore_${x}_${z}`, {
    diameter: radius * 2,
    segments: 8,
  }, scene);
  cloud.position = new Vector3(x, 1.2, z);
  cloud.scaling.y = 0.55;
  const mat = new StandardMaterial(`sporeMat_${x}_${z}`, scene);
  mat.diffuseColor = new Color3(0.35, 0.7, 0.25);
  mat.emissiveColor = new Color3(0.12, 0.28, 0.08);
  mat.alpha = 0.35;
  mat.specularColor = new Color3(0, 0, 0);
  cloud.material = mat;
  cloud.isPickable = false;
  return { mesh: cloud, mat, radius };
}

/** Warm window fill near starter — emissive panes (no PointLight in LDA bundle). */
export function createWarmWindowLights(scene) {
  const spots = [
    { x: -4.5, z: 4.2, y: 2.2 },
    { x: 4.5, z: 4.2, y: 2.2 },
    { x: 0, z: -5.8, y: 2.4 },
  ];
  const panes = [];
  for (let i = 0; i < spots.length; i++) {
    const s = spots[i];
    const pane = MeshBuilder.CreatePlane(`winWarm_${i}`, { width: 0.55, height: 0.42 }, scene);
    pane.position = new Vector3(s.x, s.y, s.z);
    const mat = new StandardMaterial(`winWarmM_${i}`, scene);
    mat.diffuseColor = new Color3(0.85, 0.55, 0.28);
    mat.emissiveColor = new Color3(0, 0, 0);
    mat.disableLighting = true;
    mat.alpha = 0;
    pane.material = mat;
    panes.push({ mesh: pane, mat });
  }
  return {
    panes,
    update({ night, twilight = false } = {}) {
      const on = night || twilight;
      const e = twilight && !night ? 0.45 : 0.72;
      for (const p of panes) {
        p.mat.alpha = on ? 0.85 : 0;
        p.mat.emissiveColor = on ? new Color3(e, e * 0.65, e * 0.28) : new Color3(0, 0, 0);
      }
    },
  };
}

/** Tall boreal silhouette for pinecrest / highlands. */
export function buildPineTree(scene, x, z, mats, seed = 0.5) {
  const meshes = [];
  const h = 3.5 + seed * 3.5;
  const trunk = MeshBuilder.CreateCylinder(`pine_${x}_${z}`, {
    height: h,
    diameterTop: 0.14,
    diameterBottom: 0.32,
    tessellation: 6,
  }, scene);
  trunk.position = new Vector3(x, h / 2, z);
  trunk.material = mats.bark;
  meshes.push(trunk);
  const tiers = 3 + Math.floor(seed * 2);
  for (let i = 0; i < tiers; i++) {
    const cone = MeshBuilder.CreateCylinder(`pinec_${x}_${z}_${i}`, {
      height: 1.8 + seed * 0.5,
      diameterTop: 0.05,
      diameterBottom: 2.2 - i * 0.35,
      tessellation: 7,
    }, scene);
    cone.position = new Vector3(x, h * 0.35 + i * 1.1, z);
    cone.material = i % 2 ? mats.foliage : mats.foliageDry;
    meshes.push(cone);
  }
  return meshes;
}

export function buildImprovedTree(scene, x, z, mats, seed = 0.5) {
  const meshes = [];
  const dead = seed > 0.82;
  const h = 2.2 + seed * 2.4;
  const trunk = MeshBuilder.CreateCylinder(`tr_${x}_${z}`, {
    height: h,
    diameterTop: 0.18,
    diameterBottom: 0.38 + seed * 0.15,
    tessellation: 7,
  }, scene);
  trunk.position = new Vector3(x, h / 2, z);
  trunk.material = mats.bark;
  meshes.push(trunk);

  if (dead) {
    const snag = MeshBuilder.CreateCylinder(`sn_${x}_${z}`, {
      height: h * 0.5,
      diameterTop: 0.02,
      diameterBottom: 0.2,
      tessellation: 5,
    }, scene);
    snag.position = new Vector3(x + 0.4, h * 0.7, z);
    snag.rotation.z = 0.9;
    snag.material = mats.bark;
    meshes.push(snag);
  } else {
    const layers = 2 + Math.floor(seed * 2);
    for (let i = 0; i < layers; i++) {
      const d = 2.4 - i * 0.45 + seed;
      // Sphere canopies read softer from iso than stacked cones
      const canopy = MeshBuilder.CreateSphere(`can_${x}_${z}_${i}`, {
        diameter: d * (0.85 + i * 0.05),
        segments: 6,
      }, scene);
      canopy.position = new Vector3(x + (i - 1) * 0.15, h * 0.55 + i * 0.7, z + (seed - 0.5) * 0.2);
      canopy.scaling.y = 0.72;
      canopy.material = seed > 0.6 ? mats.foliageDry : mats.foliage;
      meshes.push(canopy);
    }
  }
  return meshes;
}

export function buildLootMarker(scene, x, z, mats, elev = 0) {
  const crate = MeshBuilder.CreateBox(`lootc_${x}_${z}`, { width: 0.45, height: 0.32, depth: 0.45 }, scene);
  crate.position = new Vector3(x, elev + 0.18, z);
  crate.rotation.y = (x * 12 + z) % 1.5;
  const scrapHue = (Math.abs(Math.sin(x * 0.17 + z * 0.23)) + 0.15) % 1;
  const crateMat = new StandardMaterial(`lootscrap_${x}_${z}`, scene);
  crateMat.diffuseColor = new Color3(0.68 + scrapHue * 0.08, 0.58, 0.32);
  crateMat.emissiveColor = scrapHue > 0.72
    ? new Color3(0.22, 0.16, 0.05)
    : scrapHue > 0.45
      ? new Color3(0.14, 0.11, 0.04)
      : new Color3(0.08, 0.09, 0.03);
  crateMat.specularColor = new Color3(0.18, 0.16, 0.12);
  crate.material = crateMat;

  const flag = MeshBuilder.CreatePlane(`lootf_${x}_${z}`, { width: 0.35, height: 0.35 }, scene);
  flag.billboardMode = 7;
  flag.position = new Vector3(x, elev + 0.85, z);
  const flagMat = new StandardMaterial(`lootfm_${x}_${z}`, scene);
  flagMat.diffuseColor = new Color3(0.9, 0.75, 0.2);
  flagMat.emissiveColor = new Color3(0.35, 0.28, 0.05);
  flagMat.backFaceCulling = false;
  flag.material = flagMat;

  return { crate, flag, flagMat, crateMat, baseY: elev + 0.85 };
}

/** Orange spark burst when brutes chew barricades. */
export function spawnBarricadeImpactSpark(scene, x, y, z) {
  const sparks = [];
  for (let i = 0; i < 5; i++) {
    const shard = MeshBuilder.CreateBox(`brksp_${x}_${i}_${Math.random().toString(36).slice(2, 5)}`, {
      width: 0.06,
      height: 0.06,
      depth: 0.14,
    }, scene);
    shard.position = new Vector3(
      x + (Math.random() - 0.5) * 0.4,
      y + 0.6 + Math.random() * 0.3,
      z + (Math.random() - 0.5) * 0.4,
    );
    shard.rotation.set(Math.random(), Math.random(), Math.random());
    const sm = new StandardMaterial(`brkspm_${shard.name}`, scene);
    sm.emissiveColor = new Color3(0.95, 0.55, 0.18);
    sm.diffuseColor = new Color3(0.5, 0.3, 0.1);
    sm.alpha = 0.9;
    shard.material = sm;
    shard.isPickable = false;
    sparks.push({ mesh: shard, mat: sm, vy: 1.2 + Math.random(), life: 0.22 + Math.random() * 0.12 });
  }
  return {
    update(dt) {
      let alive = false;
      for (const s of sparks) {
        s.life -= dt;
        if (s.life <= 0) {
          s.mesh.dispose?.();
          s.mat.dispose?.();
          continue;
        }
        alive = true;
        s.mesh.position.y += s.vy * dt;
        s.vy -= 4.5 * dt;
        s.mat.alpha = Math.max(0, s.life / 0.25);
      }
      return alive;
    },
  };
}

/** Brief slash arc in front of the survivor on melee swing. */
export function spawnMeleeTrail(scene, x, y, z, yaw) {
  const blade = MeshBuilder.CreateBox(`mtrail_${Math.random().toString(36).slice(2, 6)}`, {
    width: 0.05,
    height: 1.05,
    depth: 0.03,
  }, scene);
  const reach = 0.55;
  blade.position = new Vector3(
    x + Math.sin(yaw) * reach,
    y + 1.05,
    z + Math.cos(yaw) * reach,
  );
  blade.rotation.y = yaw;
  blade.rotation.z = -1.05;
  const m = new StandardMaterial(`mtrailm_${blade.name}`, scene);
  m.emissiveColor = new Color3(0.92, 0.78, 0.38);
  m.diffuseColor = new Color3(0.45, 0.38, 0.2);
  m.alpha = 0.82;
  m.specularColor = new Color3(0.35, 0.3, 0.15);
  blade.material = m;
  blade.isPickable = false;
  let life = 0.14;
  return {
    update(dt) {
      life -= dt;
      if (life <= 0) {
        blade.dispose?.();
        m.dispose?.();
        return false;
      }
      const u = life / 0.14;
      m.alpha = u * 0.85;
      blade.rotation.z -= dt * 5.5;
      blade.scaling.x = 1 + (1 - u) * 0.25;
      return true;
    },
  };
}

/** Brief ground ring when opening a ground loot pile. */
export function spawnScavengeSparkle(scene, x, z, mats) {
  const ring = MeshBuilder.CreateTorus(`scav_${x}_${z}`, {
    diameter: 1.6,
    thickness: 0.06,
    tessellation: 12,
  }, scene);
  ring.position = new Vector3(x, 0.12, z);
  ring.rotation.x = Math.PI / 2;
  const m = new StandardMaterial(`scavm_${x}`, scene);
  m.emissiveColor = new Color3(0.95, 0.82, 0.25);
  m.alpha = 0.85;
  m.diffuseColor = new Color3(0.6, 0.5, 0.15);
  ring.material = m;
  ring.isPickable = false;
  const life = { mesh: ring, mat: m, t: 0.55 };
  return {
    life,
    update(dt) {
      life.t -= dt;
      if (life.t <= 0) {
        ring.dispose?.();
        m.dispose?.();
        return false;
      }
      const u = life.t / 0.55;
      ring.scaling.set(1 + (1 - u) * 0.5, 1, 1 + (1 - u) * 0.5);
      m.alpha = u * 0.9;
      return true;
    },
  };
}

export function createFxSystem(scene, uiRoot) {
  const floats = document.createElement('div');
  floats.id = 'fx-floats';
  floats.className = 'fx-floats';
  uiRoot.appendChild(floats);

  const prompt = document.createElement('div');
  prompt.id = 'fx-prompt';
  prompt.className = 'fx-prompt';
  prompt.hidden = true;
  uiRoot.appendChild(prompt);

  const vignette = document.createElement('div');
  vignette.id = 'fx-vignette';
  vignette.className = 'fx-vignette';
  uiRoot.appendChild(vignette);

  const flash = document.createElement('div');
  flash.id = 'fx-flash';
  flash.className = 'fx-flash';
  uiRoot.appendChild(flash);

  const grabWarn = document.createElement('div');
  grabWarn.id = 'fx-grab';
  grabWarn.className = 'fx-grab';
  uiRoot.appendChild(grabWarn);

  const active = [];
  let pulseT = 0;

  return {
    prompt,
    vignette,
    flash,
    grabWarn,
    setPrompt(text) {
      if (!text) {
        prompt.hidden = true;
        prompt.textContent = '';
        return;
      }
      prompt.hidden = false;
      prompt.textContent = text;
    },
    floatText(engine, camera, x, y, z, text, kind = 'dmg') {
      const el = document.createElement('div');
      el.className = `fx-float ${kind}`;
      el.textContent = text;
      floats.appendChild(el);
      const life = { el, t: 0, x, y: y + 1.2, z, kind };
      active.push(life);
      const sync = () => {
        try {
          const m = camera.getTransformationMatrix();
          const clip = Vector3.TransformCoordinates(new Vector3(life.x, life.y + life.t * 0.8, life.z), m);
          const tw = engine.getRenderWidth();
          const th = engine.getRenderHeight();
          el.style.left = `${(clip.x * 0.5 + 0.5) * tw}px`;
          el.style.top = `${(1 - (clip.y * 0.5 + 0.5)) * th}px`;
          el.style.opacity = String(Math.max(0, 1 - life.t / 0.9));
        } catch { /* ignore */ }
      };
      life.sync = sync;
      sync();
    },
    flashMesh(bodyMat, ms = 120) {
      if (!bodyMat) return;
      const prev = bodyMat.emissiveColor.clone();
      bodyMat.emissiveColor = new Color3(0.9, 0.2, 0.1);
      setTimeout(() => {
        bodyMat.emissiveColor = prev;
      }, ms);
    },
    lightning(ms = 90) {
      flash.classList.add('on');
      setTimeout(() => flash.classList.remove('on'), ms);
    },
    setVignette(bloodLoss, panic, dt = 0) {
      pulseT += dt;
      const base = Math.min(0.82, bloodLoss * 0.95 + panic / 135);
      const pulse = (bloodLoss > 0.14 || panic > 45)
        ? Math.sin(pulseT * (5.8 + bloodLoss * 4 + panic * 0.02)) * (0.06 + bloodLoss * 0.14)
        : 0;
      vignette.style.opacity = String(Math.min(0.88, Math.max(0, base + pulse)));
      vignette.classList.toggle('panic-heavy', bloodLoss > 0.28 || panic > 70);
      vignette.classList.toggle('pulse', bloodLoss > 0.12 || panic > 42);
    },
    setGrabWarn(intensity) {
      const on = intensity > 0.08;
      grabWarn.classList.toggle('on', on);
      grabWarn.style.opacity = String(Math.min(0.92, intensity * 1.05));
    },
    setStaminaEdge(exhausted) {
      uiRoot.classList.toggle('stamina-low', !!exhausted);
    },
    hitStopFlash() {
      flash.classList.add('hit-stop');
      setTimeout(() => flash.classList.remove('hit-stop'), 70);
    },
    update(dt, engine, camera) {
      for (let i = active.length - 1; i >= 0; i--) {
        const f = active[i];
        f.t += dt;
        f.sync?.();
        if (f.t > 0.9) {
          f.el.remove();
          active.splice(i, 1);
        }
      }
    },
  };
}

/**
 * Lightweight rain/snow flakes that follow the camera — no ParticleSystem dependency.
 */
export function createWeatherVfx(scene) {
  const root = new TransformNode('weatherRoot', scene);
  const drops = [];
  const COUNT = 70;
  const rainMat = new StandardMaterial('rainMat', scene);
  rainMat.emissiveColor = new Color3(0.55, 0.62, 0.7);
  rainMat.disableLighting = true;
  rainMat.alpha = 0.55;
  const snowMat = new StandardMaterial('snowMat', scene);
  snowMat.emissiveColor = new Color3(0.92, 0.94, 0.98);
  snowMat.disableLighting = true;
  snowMat.alpha = 0.85;

  for (let i = 0; i < COUNT; i++) {
    const drop = MeshBuilder.CreateBox(`wx_${i}`, { width: 0.04, height: 0.55, depth: 0.04 }, scene);
    drop.parent = root;
    drop.material = rainMat;
    drop.isVisible = false;
    drop.isPickable = false;
    drops.push({
      mesh: drop,
      x: (Math.random() - 0.5) * 28,
      y: Math.random() * 14,
      z: (Math.random() - 0.5) * 28,
      speed: 8 + Math.random() * 10,
    });
  }

  let mode = 'clear';
  let lightningCd = 4;

  return {
    setMode(next) {
      mode = next;
      const show = next === 'rain' || next === 'storm' || next === 'snow';
      for (const d of drops) {
        d.mesh.isVisible = show;
        d.mesh.material = next === 'snow' ? snowMat : rainMat;
        if (next === 'snow') {
          d.mesh.scaling.set(2.2, 0.35, 2.2);
          d.speed = 1.2 + Math.random() * 1.5;
        } else {
          d.mesh.scaling.set(1, 1, 1);
          d.speed = 8 + Math.random() * 12;
        }
      }
    },
    update(dt, camTarget, fx) {
      if (mode === 'clear' || mode === 'fog') return;
      const cx = camTarget?.x ?? 0;
      const cz = camTarget?.z ?? 0;
      root.position.x = cx;
      root.position.z = cz;
      for (const d of drops) {
        d.y -= d.speed * dt;
        if (mode === 'storm') d.x -= 4 * dt;
        if (d.y < 0) {
          d.y = 10 + Math.random() * 6;
          d.x = (Math.random() - 0.5) * 28;
          d.z = (Math.random() - 0.5) * 28;
        }
        d.mesh.position.set(d.x, d.y, d.z);
      }
      if (mode === 'storm' && fx) {
        lightningCd -= dt;
        if (lightningCd <= 0) {
          lightningCd = 3.5 + Math.random() * 6;
          fx.lightning?.(70 + Math.random() * 60);
        }
      }
    },
  };
}
