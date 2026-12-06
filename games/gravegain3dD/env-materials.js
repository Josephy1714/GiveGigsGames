// GraveGain3dD: environment material realism (ground / water / civic surfaces).
// Upgrades shared city StandardMaterials in place with PBR when the vendor
// ships it, else enriched StandardMaterial specular + procedural bump.
// Soft-GL and high quality tiers fall back to lightweight color/specular only.
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';

const PBR_OK = typeof BABYLON.PBRMaterial === 'function'
  && typeof BABYLON.DynamicTexture === 'function';

const ENV_NAMES = Object.freeze([
  'dc-water',
  'dc-ground',
  'dc-asphalt',
  'dc-sidewalk',
  'dc-grass',
  'dc-glass',
  'dc-steel',
  'dc-concrete',
  'dc-marble',
  'dc-marble-dk',
  'dc-cobble',
  'dc-blastpad',
  'dc-capplaza',
  'dc-brick',
  'dc-pentagon',
  'dc-armordeck',
  'dc-arcology-fl',
  'dc-blossom-fl',
  'dc-foliage',
  'dc-trunk',
]);

function isSoftwareGL(scene) {
  try {
    const renderer = String(scene?.getEngine?.()?.getGlInfo?.()?.renderer || '');
    return /SwiftShader|llvmpipe|Software/i.test(renderer);
  } catch {
    return false;
  }
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paintNoiseBump(ctx, w, h, seed, grain = 1) {
  const rnd = mulberry32(seed);
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (128 + (rnd() - 0.5) * 70 * grain) | 0;
    d[i] = n; d[i + 1] = n; d[i + 2] = n; d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // Soft large-scale undulation so terrain/water doesn't look like pure sand noise.
  for (let i = 0; i < 18; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = 10 + rnd() * 36;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const bright = rnd() > 0.5;
    g.addColorStop(0, bright ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

function paintWaterRipple(ctx, w, h, seed) {
  const rnd = mulberry32(seed);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = 8 + rnd() * 28;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.28)');
    g.addColorStop(0.45, 'rgba(160,160,160,0.12)');
    g.addColorStop(1, 'rgba(80,80,80,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, r * (0.7 + rnd() * 0.8), r * 0.35, rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintAsphaltGrain(ctx, w, h, seed) {
  const rnd = mulberry32(seed);
  ctx.fillStyle = '#787878';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 2200; i++) {
    const v = (90 + rnd() * 70) | 0;
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect((rnd() * w) | 0, (rnd() * h) | 0, 1 + (rnd() * 2) | 0, 1);
  }
  for (let i = 0; i < 40; i++) {
    ctx.strokeStyle = `rgba(40,40,40,${0.08 + rnd() * 0.12})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rnd() * w, rnd() * h);
    ctx.lineTo(rnd() * w, rnd() * h);
    ctx.stroke();
  }
}

const texCache = new Map();

function canvasTex(scene, name, w, h, paint) {
  if (texCache.has(name)) return texCache.get(name);
  const tex = new BABYLON.DynamicTexture(name, { width: w, height: h }, scene, true);
  paint(tex.getContext(), w, h);
  tex.update();
  tex.wrapU = BABYLON.Texture?.WRAP_ADDRESSMODE ?? 1;
  tex.wrapV = BABYLON.Texture?.WRAP_ADDRESSMODE ?? 1;
  texCache.set(name, tex);
  return tex;
}

function safeUnfreeze(mat) {
  try {
    if (typeof mat.unfreeze === 'function') mat.unfreeze();
  } catch { /* frozen or headless */ }
}

function safeFreeze(mat) {
  try {
    if (typeof mat.freeze === 'function' && !(mat.name || '').includes('water')) mat.freeze();
  } catch { /* ignore */ }
}

function findMat(scene, name) {
  try {
    return (scene.materials || []).find((m) => m && m.name === name) || null;
  } catch {
    return null;
  }
}

function rgbOf(c, fallback = [0.2, 0.22, 0.26]) {
  if (!c) return fallback.slice();
  return [c.r ?? fallback[0], c.g ?? fallback[1], c.b ?? fallback[2]];
}

function convertToPbr(scene, std, opts) {
  if (!PBR_OK || !std) return null;
  const name = (std.name || 'env') + '-pbr';
  // Idempotent: skip if a prior pass already swapped this surface.
  const existing = findMat(scene, name);
  if (existing) return existing;

  const m = new BABYLON.PBRMaterial(name, scene);
  const albedo = opts.albedo || rgbOf(std.diffuseColor);
  m.albedoColor = new BABYLON.Color3(albedo[0], albedo[1], albedo[2]);
  m.metallic = opts.metallic ?? 0;
  m.roughness = opts.roughness ?? 0.65;
  try {
    if (typeof m.environmentIntensity === 'number') m.environmentIntensity = opts.envIntensity ?? 0.72;
    if (typeof m.metallicF0Factor === 'number' && opts.f0 != null) m.metallicF0Factor = opts.f0;
    if (typeof m.indexOfRefraction === 'number' && opts.ior != null) m.indexOfRefraction = opts.ior;
    if (typeof m.alpha === 'number' && opts.alpha != null) m.alpha = opts.alpha;
  } catch { /* optional fields */ }

  if (opts.emissive) {
    m.emissiveColor = new BABYLON.Color3(opts.emissive[0], opts.emissive[1], opts.emissive[2]);
  } else if (std.emissiveColor) {
    // Crush flat emissive spam — keep a whisper of bounce, not a self-lit surface.
    const e = rgbOf(std.emissiveColor, [0, 0, 0]);
    m.emissiveColor = new BABYLON.Color3(e[0] * 0.35, e[1] * 0.35, e[2] * 0.35);
  }

  if (opts.bump) {
    m.bumpTexture = opts.bump;
    m.bumpTexture.level = opts.bumpLevel ?? 0.45;
    m.metadata = { ...(m.metadata || {}), bumpBase: m.bumpTexture.level };
  }

  if (opts.clearCoat && m.clearCoat && typeof m.clearCoat === 'object') {
    m.clearCoat.isEnabled = true;
    m.clearCoat.intensity = opts.clearCoat;
    m.clearCoat.roughness = opts.clearCoatRough ?? 0.22;
  }

  if (opts.alpha != null && opts.alpha < 1) {
    try { m.transparencyMode = BABYLON.PBRMaterial.PBRMATERIAL_ALPHABLEND ?? 2; } catch { /* optional */ }
  }

  return m;
}

function enrichStandard(std, opts) {
  if (!std) return;
  safeUnfreeze(std);
  if (opts.diffuse) std.diffuseColor.set(opts.diffuse[0], opts.diffuse[1], opts.diffuse[2]);
  if (opts.specular) std.specularColor.set(opts.specular[0], opts.specular[1], opts.specular[2]);
  if (opts.emissive) std.emissiveColor.set(opts.emissive[0], opts.emissive[1], opts.emissive[2]);
  if (opts.specularPower != null && typeof std.specularPower === 'number') {
    std.specularPower = opts.specularPower;
  }
  if (opts.alpha != null) std.alpha = opts.alpha;
  if (opts.bump && !std.bumpTexture) {
    std.bumpTexture = opts.bump;
    std.bumpTexture.level = opts.bumpLevel ?? 0.4;
  }
  // Reduce flat self-light on civic surfaces so directional/rim can model them.
  if (!opts.emissive && std.emissiveColor && opts.crushEmissive) {
    std.emissiveColor.scaleInPlace(0.45);
  }
  safeFreeze(std);
}

function rebindMeshes(scene, fromMat, toMat) {
  if (!fromMat || !toMat || fromMat === toMat) return 0;
  let n = 0;
  try {
    for (const mesh of scene.meshes || []) {
      if (mesh?.material === fromMat) {
        mesh.material = toMat;
        n++;
      }
    }
  } catch { /* headless */ }
  return n;
}

function retunePbrTier(m, tier) {
  if (!m || m.getClassName?.() !== 'PBRMaterial') return;
  try {
    m.maxSimultaneousLights = tier >= 2 ? 2 : 4;
    if (m.bumpTexture && typeof m.bumpTexture.level === 'number') {
      const base = m.metadata?.bumpBase ?? m.bumpTexture.level;
      m.bumpTexture.level = base * (tier >= 2 ? 0.55 : tier >= 1 ? 0.82 : 1);
    }
    if (tier >= 3 && m.clearCoat) m.clearCoat.isEnabled = false;
  } catch { /* ignore */ }
}

/**
 * One-shot upgrade of shared city env materials. Safe to call after city build
 * (createAtmosphericSky already runs post-detailReady).
 */
export function upgradeEnvironmentMaterials(scene, { qualityTier = 0 } = {}) {
  if (!scene) return { upgraded: 0, mode: 'none' };
  const soft = isSoftwareGL(scene);
  const tier = Math.max(0, qualityTier | 0);
  const usePbr = PBR_OK && !soft && tier < 2;
  const useBump = !soft && tier < 2 && typeof BABYLON.DynamicTexture === 'function';
  const mode = usePbr ? 'pbr' : useBump ? 'standard-bump' : 'standard-lite';

  const bumps = {};
  if (useBump) {
    bumps.ground = canvasTex(scene, 'env-bump-ground', 128, 128, (c, w, h) => paintNoiseBump(c, w, h, 11, 1.1));
    bumps.asphalt = canvasTex(scene, 'env-bump-asphalt', 128, 128, (c, w, h) => paintAsphaltGrain(c, w, h, 22));
    bumps.water = canvasTex(scene, 'env-bump-water', 128, 128, (c, w, h) => paintWaterRipple(c, w, h, 33));
    bumps.stone = canvasTex(scene, 'env-bump-stone', 128, 128, (c, w, h) => paintNoiseBump(c, w, h, 44, 0.85));
    bumps.grass = canvasTex(scene, 'env-bump-grass', 96, 96, (c, w, h) => paintNoiseBump(c, w, h, 55, 1.35));
  }

  const specs = {
    'dc-water': {
      albedo: [0.035, 0.18, 0.34],
      metallic: 0.08,
      roughness: 0.18,
      alpha: 0.90,
      ior: 1.33,
      clearCoat: 0.55,
      clearCoatRough: 0.08,
      emissive: [0.01, 0.05, 0.09],
      bump: bumps.water,
      bumpLevel: 0.55,
      std: {
        diffuse: [0.04, 0.20, 0.38],
        specular: [0.55, 0.72, 0.92],
        emissive: [0.02, 0.10, 0.18],
        specularPower: 96,
        alpha: 0.90,
        bump: bumps.water,
        bumpLevel: 0.5,
      },
    },
    'dc-ground': {
      albedo: [0.11, 0.13, 0.16],
      metallic: 0,
      roughness: 0.88,
      emissive: [0.006, 0.008, 0.012],
      bump: bumps.ground,
      bumpLevel: 0.38,
      std: {
        diffuse: [0.11, 0.13, 0.17],
        specular: [0.12, 0.14, 0.18],
        emissive: [0.006, 0.008, 0.012],
        specularPower: 18,
        bump: bumps.ground,
        crushEmissive: true,
      },
    },
    'dc-asphalt': {
      albedo: [0.08, 0.09, 0.11],
      metallic: 0.02,
      roughness: 0.78,
      emissive: [0.004, 0.005, 0.007],
      bump: bumps.asphalt,
      bumpLevel: 0.42,
      std: {
        diffuse: [0.085, 0.095, 0.12],
        specular: [0.20, 0.22, 0.26],
        emissive: [0.004, 0.005, 0.007],
        specularPower: 32,
        bump: bumps.asphalt,
        crushEmissive: true,
      },
    },
    'dc-sidewalk': {
      albedo: [0.28, 0.30, 0.34],
      metallic: 0,
      roughness: 0.72,
      bump: bumps.stone,
      bumpLevel: 0.32,
      std: {
        diffuse: [0.28, 0.30, 0.34],
        specular: [0.22, 0.24, 0.28],
        specularPower: 28,
        crushEmissive: true,
        bump: bumps.stone,
      },
    },
    'dc-grass': {
      albedo: [0.12, 0.34, 0.18],
      metallic: 0,
      roughness: 0.92,
      bump: bumps.grass,
      bumpLevel: 0.48,
      std: {
        diffuse: [0.12, 0.34, 0.18],
        specular: [0.08, 0.12, 0.08],
        specularPower: 12,
        crushEmissive: true,
        bump: bumps.grass,
      },
    },
    'dc-glass': {
      albedo: [0.06, 0.12, 0.18],
      metallic: 0.15,
      roughness: 0.12,
      clearCoat: 0.85,
      clearCoatRough: 0.05,
      emissive: [0.012, 0.03, 0.05],
      std: {
        diffuse: [0.07, 0.13, 0.20],
        specular: [0.72, 0.82, 0.92],
        emissive: [0.015, 0.04, 0.07],
        specularPower: 128,
      },
    },
    'dc-steel': {
      albedo: [0.24, 0.27, 0.32],
      metallic: 0.82,
      roughness: 0.38,
      std: {
        diffuse: [0.24, 0.27, 0.32],
        specular: [0.55, 0.58, 0.62],
        specularPower: 64,
        crushEmissive: true,
      },
    },
    'dc-concrete': {
      albedo: [0.36, 0.38, 0.42],
      metallic: 0,
      roughness: 0.82,
      bump: bumps.stone,
      bumpLevel: 0.28,
      std: {
        diffuse: [0.36, 0.38, 0.42],
        specular: [0.18, 0.19, 0.22],
        specularPower: 22,
        crushEmissive: true,
        bump: bumps.stone,
      },
    },
    'dc-marble': {
      albedo: [0.86, 0.88, 0.90],
      metallic: 0.04,
      roughness: 0.28,
      clearCoat: 0.35,
      clearCoatRough: 0.15,
      bump: bumps.stone,
      bumpLevel: 0.18,
      std: {
        diffuse: [0.86, 0.88, 0.90],
        specular: [0.42, 0.44, 0.48],
        specularPower: 72,
        crushEmissive: true,
        bump: bumps.stone,
      },
    },
    'dc-marble-dk': {
      albedo: [0.55, 0.58, 0.64],
      metallic: 0.05,
      roughness: 0.36,
      bump: bumps.stone,
      bumpLevel: 0.22,
      std: {
        diffuse: [0.55, 0.58, 0.64],
        specular: [0.32, 0.34, 0.38],
        specularPower: 56,
        crushEmissive: true,
        bump: bumps.stone,
      },
    },
    'dc-cobble': {
      albedo: [0.24, 0.20, 0.22],
      metallic: 0,
      roughness: 0.8,
      bump: bumps.stone,
      bumpLevel: 0.5,
      std: {
        diffuse: [0.24, 0.20, 0.22],
        specular: [0.16, 0.15, 0.16],
        specularPower: 24,
        crushEmissive: true,
        bump: bumps.stone,
      },
    },
    'dc-blastpad': {
      albedo: [0.12, 0.14, 0.17],
      metallic: 0.1,
      roughness: 0.7,
      bump: bumps.asphalt,
      bumpLevel: 0.3,
      std: {
        diffuse: [0.12, 0.14, 0.17],
        specular: [0.2, 0.22, 0.26],
        specularPower: 36,
        crushEmissive: true,
        bump: bumps.asphalt,
      },
    },
    'dc-capplaza': {
      albedo: [0.22, 0.24, 0.28],
      metallic: 0.02,
      roughness: 0.55,
      bump: bumps.stone,
      bumpLevel: 0.24,
      std: {
        diffuse: [0.22, 0.24, 0.28],
        specular: [0.28, 0.30, 0.34],
        specularPower: 48,
        crushEmissive: true,
        bump: bumps.stone,
      },
    },
    'dc-brick': {
      albedo: [0.46, 0.24, 0.20],
      metallic: 0,
      roughness: 0.86,
      bump: bumps.stone,
      bumpLevel: 0.4,
      std: {
        diffuse: [0.46, 0.24, 0.20],
        specular: [0.14, 0.10, 0.09],
        specularPower: 18,
        crushEmissive: true,
        bump: bumps.stone,
      },
    },
    'dc-pentagon': {
      albedo: [0.30, 0.32, 0.36],
      metallic: 0.05,
      roughness: 0.74,
      bump: bumps.stone,
      bumpLevel: 0.26,
      std: {
        diffuse: [0.30, 0.32, 0.36],
        specular: [0.2, 0.21, 0.24],
        specularPower: 30,
        crushEmissive: true,
        bump: bumps.stone,
      },
    },
    'dc-armordeck': {
      albedo: [0.16, 0.15, 0.17],
      metallic: 0.55,
      roughness: 0.48,
      std: {
        diffuse: [0.16, 0.15, 0.17],
        specular: [0.4, 0.38, 0.36],
        specularPower: 52,
        crushEmissive: true,
      },
    },
    'dc-arcology-fl': {
      albedo: [0.08, 0.10, 0.15],
      metallic: 0.2,
      roughness: 0.55,
      std: {
        diffuse: [0.08, 0.10, 0.15],
        specular: [0.35, 0.4, 0.5],
        specularPower: 48,
        crushEmissive: true,
      },
    },
    'dc-blossom-fl': {
      albedo: [0.14, 0.26, 0.22],
      metallic: 0,
      roughness: 0.9,
      bump: bumps.grass,
      bumpLevel: 0.35,
      std: {
        diffuse: [0.14, 0.26, 0.22],
        specular: [0.1, 0.12, 0.1],
        specularPower: 14,
        crushEmissive: true,
        bump: bumps.grass,
      },
    },
    'dc-foliage': {
      albedo: [0.11, 0.40, 0.22],
      metallic: 0,
      roughness: 0.95,
      std: {
        diffuse: [0.11, 0.40, 0.22],
        specular: [0.06, 0.1, 0.06],
        specularPower: 10,
        crushEmissive: true,
      },
    },
    'dc-trunk': {
      albedo: [0.26, 0.17, 0.12],
      metallic: 0,
      roughness: 0.9,
      bump: bumps.stone,
      bumpLevel: 0.55,
      std: {
        diffuse: [0.26, 0.17, 0.12],
        specular: [0.08, 0.06, 0.05],
        specularPower: 12,
        crushEmissive: true,
        bump: bumps.stone,
      },
    },
  };

  const handle = {
    mode,
    soft,
    tier,
    mats: {},
    water: null,
    asphalt: null,
    upgraded: 0,
  };

  for (const name of ENV_NAMES) {
    const std = findMat(scene, name);
    if (!std) continue;
    const spec = specs[name];
    if (!spec) continue;

    // Keep asphalt on StandardMaterial so city.setRoadWetness() keeps working.
    const forceStd = name === 'dc-asphalt';
    if (usePbr && !forceStd) {
      const pbr = convertToPbr(scene, std, spec);
      if (pbr) {
        rebindMeshes(scene, std, pbr);
        retunePbrTier(pbr, tier);
        handle.mats[name] = pbr;
        handle.upgraded++;
        if (name === 'dc-water') handle.water = pbr;
        continue;
      }
    }

    enrichStandard(std, spec.std || {});
    handle.mats[name] = std;
    handle.upgraded++;
    if (name === 'dc-water') handle.water = std;
    if (name === 'dc-asphalt') handle.asphalt = std;
  }

  handle._baseWaterEmissive = handle.water?.emissiveColor
    ? rgbOf(handle.water.emissiveColor, [0.02, 0.1, 0.18])
    : [0.02, 0.1, 0.18];
  handle._baseWaterRough = handle.water?.roughness ?? 0.18;
  handle._baseAsphaltRough = handle.asphalt?.roughness ?? 0.78;

  return handle;
}

/**
 * Per-frame env response: water sparkle, wet asphalt sheen, quality retune.
 */
export function updateEnvironmentMaterials(handle, dayPhase, stormCover = 0, wetness = 0, qualityTier = undefined) {
  if (!handle || !handle.mats) return;
  if (qualityTier !== undefined) {
    const tier = Math.max(0, qualityTier | 0);
    if (tier !== handle.tier) {
      handle.tier = tier;
      for (const m of Object.values(handle.mats)) retunePbrTier(m, tier);
    }
  }

  const sunY = Math.sin((Number(dayPhase) || 0) * Math.PI * 2);
  const daylight = Math.max(0, Math.min(1, (sunY + 0.25) / 1.1));
  const sunset = Math.max(0, 1 - Math.abs(sunY) * 4.2);
  const storm = Math.max(0, Math.min(1, Number(stormCover) || 0));
  const wet = Math.max(0, Math.min(1, Number(wetness) || 0));

  const water = handle.water;
  if (water) {
    try {
      if (water.getClassName?.() === 'PBRMaterial') {
        // Day: darker deeper water; dusk: amber rim catch; night: teal civic reflect.
        const r = 0.03 + sunset * 0.04 + (1 - daylight) * 0.01;
        const g = 0.16 + daylight * 0.05 + sunset * 0.02;
        const b = 0.30 + daylight * 0.08 + (1 - daylight) * 0.06;
        if (water.albedoColor) water.albedoColor.set(r, g, b);
        water.roughness = Math.max(0.08, handle._baseWaterRough - wet * 0.06 - sunset * 0.04 + storm * 0.05);
        if (water.emissiveColor) {
          const e = handle._baseWaterEmissive;
          water.emissiveColor.set(
            e[0] * (0.7 + daylight * 0.4 + sunset * 0.5),
            e[1] * (0.7 + daylight * 0.5 + sunset * 0.25),
            e[2] * (0.75 + daylight * 0.45 + (1 - daylight) * 0.35),
          );
        }
        if (water.clearCoat) {
          water.clearCoat.intensity = 0.45 + wet * 0.25 + sunset * 0.15;
        }
      } else {
        safeUnfreeze(water);
        if (water.specularColor) {
          water.specularColor.set(
            0.48 + sunset * 0.25 + wet * 0.12,
            0.62 + daylight * 0.12 + wet * 0.1,
            0.82 + (1 - daylight) * 0.1 + wet * 0.08,
          );
        }
        if (typeof water.specularPower === 'number') {
          water.specularPower = 72 + daylight * 40 + wet * 36 - storm * 20;
        }
        if (water.emissiveColor) {
          const e = handle._baseWaterEmissive;
          water.emissiveColor.set(
            e[0] * (0.8 + sunset * 0.6),
            e[1] * (0.85 + daylight * 0.35),
            e[2] * (0.9 + (1 - daylight) * 0.25),
          );
        }
      }
    } catch { /* frozen/headless */ }
  }

  // Asphalt stays Standard (city.setRoadWetness owns diffuse/specular); only nudge bump.
  const asphalt = handle.asphalt;
  if (asphalt && asphalt.bumpTexture && typeof asphalt.bumpTexture.level === 'number') {
    try {
      asphalt.bumpTexture.level = 0.42 + wet * 0.18;
    } catch { /* ignore */ }
  }
}

export function getEnvMaterialMode(handle) {
  return handle?.mode || 'none';
}
