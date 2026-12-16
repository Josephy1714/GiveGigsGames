import {
  MeshBuilder,
  TransformNode,
  StandardMaterial,
  PBRMaterial,
  DynamicTexture,
  Vector3,
  Color3,
} from '../../vendor/babylon.js';
import { clamp, damp, lerp } from '../core/math.js';
import { CAR_WRAPS, WHEEL_STYLES, UNDERGLOW_STYLES } from '../data/cars.js';

const WRAP_PATTERNS = {
  'candy-crimson': 'candy',
  'frosted-mint': 'candy',
  'glacier-cobalt': 'racing',
  'aurora-violet': 'frost',
  'krampus-obsidian': 'frost',
  'gilded-sleigh': 'solid',
  'gingerbread-rally': 'racing',
  'blizzard-pearl': 'racing',
  'peppermint-stripes': 'candy',
  'evergreen-tactical': 'racing',
  'polar-chrome': 'solid',
  'starlight-prism': 'frost',
};

export const WRAP_PALETTES = Object.fromEntries(
  CAR_WRAPS.map((w) => [
    w.id,
    {
      id: w.id,
      primary: w.primary,
      secondary: w.secondary,
      accent: w.accent,
      pattern: WRAP_PATTERNS[w.id] || 'racing',
      metallic: w.metallic ?? 0.55,
      roughness: w.roughness ?? 0.24,
    },
  ])
);

export const UNDERGLOW_PALETTES = Object.fromEntries(
  UNDERGLOW_STYLES.map((u) => [
    u.id,
    u.id === 'none' || !u.intensity ? null : { color: u.color, intensity: u.intensity },
  ])
);

const WHEEL_SURFACE = {
  'alloy-star': { metallic: 0.94, roughness: 0.16 },
  'candy-turbofan': { metallic: 0.84, roughness: 0.18 },
  'gold-spoke': { metallic: 0.92, roughness: 0.18 },
  'cryo-blade': { metallic: 0.90, roughness: 0.14 },
  'krampus-claw': { metallic: 0.80, roughness: 0.26 },
};

export const WHEEL_FINISHES = Object.fromEntries(
  WHEEL_STYLES.map((w) => [
    w.id,
    {
      id: w.id,
      color: w.rimColor,
      tireColor: w.tireColor || '#111827',
      glowColor: w.glowColor || null,
      metallic: WHEEL_SURFACE[w.id]?.metallic ?? 0.9,
      roughness: WHEEL_SURFACE[w.id]?.roughness ?? 0.18,
    },
  ])
);

const ARCHETYPE_DEFAULTS = {
  'sleigh-runner-90': {
    defaultWrap: 'candy-crimson',
    length: 4.15,
    width: 1.92,
    wheelBase: 2.58,
    trackWidth: 1.66,
    wheelRadius: 0.36,
    wheelWidth: 0.28,
    rideHeight: 0.36,
    noseType: 'sleigh',
    hasRunners: true,
    exhaustCount: 2,
    spoilerHeight: 0.76,
    spoilerWidth: 1.54,
  },
  'tinsel-turbo-s': {
    defaultWrap: 'evergreen-tactical',
    length: 4.05,
    width: 1.96,
    wheelBase: 2.52,
    trackWidth: 1.72,
    wheelRadius: 0.35,
    wheelWidth: 0.3,
    rideHeight: 0.32,
    noseType: 'coupe',
    hasRunners: false,
    exhaustCount: 2,
    spoilerHeight: 0.72,
    spoilerWidth: 1.66,
  },
  'krampus-gt': {
    defaultWrap: 'krampus-obsidian',
    length: 4.35,
    width: 2.12,
    wheelBase: 2.72,
    trackWidth: 1.84,
    wheelRadius: 0.41,
    wheelWidth: 0.36,
    rideHeight: 0.4,
    noseType: 'muscle',
    hasRunners: false,
    exhaustCount: 4,
    spoilerHeight: 0.78,
    spoilerWidth: 1.78,
  },
  'polar-prototype': {
    defaultWrap: 'glacier-cobalt',
    length: 4.45,
    width: 2.04,
    wheelBase: 2.82,
    trackWidth: 1.78,
    wheelRadius: 0.36,
    wheelWidth: 0.34,
    rideHeight: 0.28,
    noseType: 'lmp',
    hasRunners: false,
    exhaustCount: 2,
    spoilerHeight: 0.84,
    spoilerWidth: 1.86,
  },
  'blizzard-v12': {
    defaultWrap: 'blizzard-pearl',
    length: 4.5,
    width: 2.08,
    wheelBase: 2.84,
    trackWidth: 1.82,
    wheelRadius: 0.37,
    wheelWidth: 0.36,
    rideHeight: 0.29,
    noseType: 'hyper',
    hasRunners: false,
    exhaustCount: 3,
    spoilerHeight: 0.82,
    spoilerWidth: 1.9,
  },
  'north-star-x': {
    defaultWrap: 'starlight-prism',
    length: 4.55,
    width: 2.06,
    wheelBase: 2.86,
    trackWidth: 1.8,
    wheelRadius: 0.36,
    wheelWidth: 0.32,
    rideHeight: 0.34,
    noseType: 'hover',
    hasRunners: true,
    exhaustCount: 4,
    spoilerHeight: 0.88,
    spoilerWidth: 1.88,
  },
};

function parseHexColor(hex, fallback = '#d91c2b') {
  const raw = typeof hex === 'string' && hex.startsWith('#') ? hex : fallback;
  const clean = raw.slice(1);
  if (clean.length === 3) {
    return new Color3(
      parseInt(clean[0] + clean[0], 16) / 255,
      parseInt(clean[1] + clean[1], 16) / 255,
      parseInt(clean[2] + clean[2], 16) / 255
    );
  }
  const num = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(num)) return new Color3(0.85, 0.12, 0.18);
  return new Color3(((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255);
}

function createWrapTexture(scene, primaryHex, secondaryHex, accentHex, pattern) {
  const tex = new DynamicTexture('carWrap_' + Math.random().toString(36).slice(2, 7), { width: 256, height: 256 }, scene, true);
  const ctx = tex.getContext();
  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, 256, 256);

  if (pattern === 'candy') {
    ctx.fillStyle = secondaryHex || accentHex;
    for (let i = -256; i < 512; i += 44) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 14, 0);
      ctx.lineTo(i - 142, 256);
      ctx.lineTo(i - 156, 256);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = accentHex;
    ctx.fillRect(122, 0, 12, 256);
  } else if (pattern === 'racing') {
    ctx.fillStyle = secondaryHex || accentHex;
    ctx.fillRect(108, 0, 14, 256);
    ctx.fillRect(134, 0, 14, 256);
    ctx.fillStyle = accentHex;
    ctx.fillRect(98, 0, 5, 256);
    ctx.fillRect(153, 0, 5, 256);
  } else if (pattern === 'frost') {
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, primaryHex);
    grad.addColorStop(0.55, primaryHex);
    grad.addColorStop(1, secondaryHex || accentHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = accentHex || 'rgba(255,255,255,0.4)';
    for (let i = 0; i < 24; i++) {
      const x = ((i * 73) % 240) + 8;
      const y = ((i * 137) % 240) + 8;
      ctx.fillRect(x, y, 4, 4);
    }
  }
  tex.update();
  return tex;
}

function setMeshTreeVisible(rootMesh, visible) {
  if (!rootMesh) return;
  if ('isVisible' in rootMesh) rootMesh.isVisible = visible;
  const children = rootMesh.getChildMeshes ? rootMesh.getChildMeshes(false) : [];
  for (let i = 0; i < children.length; i++) {
    children[i].isVisible = visible;
  }
}

/**
 * Build a multi-part PBR vehicle mesh for any of the 6 Santa Race War archetypes.
 * Facing +Z forward, +Y up, +X right.
 *
 * @param {import('../../vendor/babylon.js').Scene} scene
 * @param {object} carSpec
 * @param {object} [customization]
 * @param {import('../../vendor/babylon.js').ShadowGenerator} [shadowGen]
 */
export function buildCarMesh(scene, carSpec = {}, customization = {}, shadowGen = null) {
  const carId = carSpec?.id || carSpec?.carId || 'sleigh-runner-90';
  const layout = ARCHETYPE_DEFAULTS[carId] || ARCHETYPE_DEFAULTS['sleigh-runner-90'];
  const uid = `${carId}_${Math.random().toString(36).slice(2, 6)}`;

  const meshes = [];
  const materials = [];
  let wrapTex = null;

  const trackMesh = (mesh, castShadow = true) => {
    mesh.isPickable = false;
    meshes.push(mesh);
    if (castShadow && shadowGen && shadowGen.addShadowCaster) {
      shadowGen.addShadowCaster(mesh, false);
    }
    return mesh;
  };

  const trackMat = (mat) => {
    materials.push(mat);
    return mat;
  };

  const root = new TransformNode(`carRoot_${uid}`, scene);
  const bodyNode = new TransformNode(`carBody_${uid}`, scene);
  bodyNode.parent = root;
  bodyNode.position.y = layout.rideHeight;

  // Materials
  const bodyMat = trackMat(new PBRMaterial(`carBodyMat_${uid}`, scene));
  bodyMat.metallic = 0.55;
  bodyMat.roughness = 0.22;
  bodyMat.clearCoat.isEnabled = true;
  bodyMat.clearCoat.intensity = 0.8;
  bodyMat.clearCoat.roughness = 0.12;

  const trimMat = trackMat(new PBRMaterial(`carTrimMat_${uid}`, scene));
  trimMat.albedoColor = parseHexColor('#f5c542');
  trimMat.metallic = 0.85;
  trimMat.roughness = 0.2;
  trimMat.clearCoat.isEnabled = true;
  trimMat.clearCoat.intensity = 0.5;
  trimMat.clearCoat.roughness = 0.15;

  const darkChassisMat = trackMat(new PBRMaterial(`carDarkMat_${uid}`, scene));
  darkChassisMat.albedoColor = new Color3(0.08, 0.1, 0.14);
  darkChassisMat.metallic = 0.45;
  darkChassisMat.roughness = 0.55;

  const windshieldMat = trackMat(new PBRMaterial(`carGlassMat_${uid}`, scene));
  windshieldMat.albedoColor = new Color3(0.04, 0.08, 0.15);
  windshieldMat.metallic = 0.22;
  windshieldMat.roughness = 0.06;
  windshieldMat.alpha = 0.86;
  windshieldMat.clearCoat.isEnabled = true;
  windshieldMat.clearCoat.intensity = 0.9;
  windshieldMat.clearCoat.roughness = 0.05;

  const tireMat = trackMat(new PBRMaterial(`carTireMat_${uid}`, scene));
  tireMat.albedoColor = new Color3(0.07, 0.08, 0.1);
  tireMat.metallic = 0.06;
  tireMat.roughness = 0.82;

  const rimMat = trackMat(new PBRMaterial(`carRimMat_${uid}`, scene));
  rimMat.albedoColor = parseHexColor('#e2eaf2');
  rimMat.metallic = 0.95;
  rimMat.roughness = 0.15;
  rimMat.clearCoat.isEnabled = true;
  rimMat.clearCoat.intensity = 0.4;

  const headlightMat = trackMat(new StandardMaterial(`carHeadMat_${uid}`, scene));
  headlightMat.diffuseColor = new Color3(1, 0.96, 0.85);
  headlightMat.emissiveColor = new Color3(1.2, 1.12, 0.88);
  headlightMat.disableLighting = true;

  const headBeamMat = trackMat(new StandardMaterial(`carBeamMat_${uid}`, scene));
  headBeamMat.diffuseColor = new Color3(1, 0.95, 0.8);
  headBeamMat.emissiveColor = new Color3(0.85, 0.8, 0.65);
  headBeamMat.alpha = 0.09;
  headBeamMat.disableLighting = true;

  const brakeMat = trackMat(new StandardMaterial(`carBrakeMat_${uid}`, scene));
  brakeMat.diffuseColor = new Color3(0.65, 0.04, 0.04);
  brakeMat.emissiveColor = new Color3(0.55, 0.03, 0.03);
  brakeMat.disableLighting = true;

  const brakeFlareMat = trackMat(new StandardMaterial(`carBrakeFlareMat_${uid}`, scene));
  brakeFlareMat.diffuseColor = new Color3(1.0, 0.14, 0.12);
  brakeFlareMat.emissiveColor = new Color3(2.4, 0.18, 0.14);
  brakeFlareMat.alpha = 0.0;
  brakeFlareMat.disableLighting = true;

  const reverseMat = trackMat(new StandardMaterial(`carRevMat_${uid}`, scene));
  reverseMat.diffuseColor = new Color3(0.7, 0.8, 0.9);
  reverseMat.emissiveColor = new Color3(0.04, 0.04, 0.05);
  reverseMat.disableLighting = true;

  const reverseFlareMat = trackMat(new StandardMaterial(`carRevFlareMat_${uid}`, scene));
  reverseFlareMat.diffuseColor = new Color3(0.92, 0.97, 1.0);
  reverseFlareMat.emissiveColor = new Color3(1.8, 1.95, 2.2);
  reverseFlareMat.alpha = 0.0;
  reverseFlareMat.disableLighting = true;

  const underglowMat = trackMat(new StandardMaterial(`carUnderglowMat_${uid}`, scene));
  underglowMat.diffuseColor = new Color3(0.2, 0.9, 1);
  underglowMat.emissiveColor = new Color3(0.3, 0.95, 1.1);
  underglowMat.disableLighting = true;

  const flameMat = trackMat(new StandardMaterial(`carFlameMat_${uid}`, scene));
  flameMat.diffuseColor = new Color3(1, 0.55, 0.1);
  flameMat.emissiveColor = new Color3(1.4, 0.75, 0.15);
  flameMat.alpha = 0.78;
  flameMat.disableLighting = true;

  const flameCoreMat = trackMat(new StandardMaterial(`carFlameCoreMat_${uid}`, scene));
  flameCoreMat.diffuseColor = new Color3(1, 0.96, 0.78);
  flameCoreMat.emissiveColor = new Color3(1.9, 1.75, 1.15);
  flameCoreMat.alpha = 0.95;
  flameCoreMat.disableLighting = true;

  const slipstreamMat = trackMat(new StandardMaterial(`carSlipMat_${uid}`, scene));
  slipstreamMat.diffuseColor = new Color3(0.65, 0.95, 1.0);
  slipstreamMat.emissiveColor = new Color3(0.55, 1.25, 1.6);
  slipstreamMat.alpha = 0.0;
  slipstreamMat.disableLighting = true;

  const holidayGlowMat = trackMat(new StandardMaterial(`carHolidayGlowMat_${uid}`, scene));
  holidayGlowMat.diffuseColor = new Color3(0.2, 0.95, 0.45);
  holidayGlowMat.emissiveColor = new Color3(0.22, 0.85, 0.38);
  holidayGlowMat.disableLighting = true;

  // Lower chassis tub & splitter
  const lowerTub = trackMesh(MeshBuilder.CreateBox(`lowerTub_${uid}`, {
    width: layout.width * 0.78,
    height: 0.24,
    depth: layout.length * 0.92,
  }, scene));
  lowerTub.parent = bodyNode;
  lowerTub.position.set(0, 0.12, 0);
  lowerTub.material = darkChassisMat;

  // Underglow strip underneath chassis
  const underglowStrip = trackMesh(MeshBuilder.CreateBox(`underglow_${uid}`, {
    width: layout.width * 0.72,
    height: 0.04,
    depth: layout.length * 0.76,
  }, scene), false);
  underglowStrip.parent = bodyNode;
  underglowStrip.position.set(0, -0.02, 0);
  underglowStrip.material = underglowMat;

  // Main Sculpted Body Hull (archetype-differentiated)
  const hullWidth = layout.width * 0.84;
  const mainHull = trackMesh(MeshBuilder.CreateBox(`mainHull_${uid}`, {
    width: hullWidth,
    height: layout.noseType === 'muscle' ? 0.48 : 0.36,
    depth: layout.length * 0.82,
  }, scene));
  mainHull.parent = bodyNode;
  mainHull.position.set(0, 0.36, -0.06);
  mainHull.material = bodyMat;

  // Nose & front aero sculpting per archetype
  if (layout.noseType === 'sleigh') {
    // Swept curved sleigh prow
    const prow = trackMesh(MeshBuilder.CreateBox(`prow_${uid}`, {
      width: hullWidth * 0.82,
      height: 0.34,
      depth: 1.05,
    }, scene));
    prow.parent = bodyNode;
    prow.position.set(0, 0.44, layout.length * 0.38);
    prow.rotation.x = -0.22;
    prow.material = bodyMat;

    const prowCurl = trackMesh(MeshBuilder.CreateCylinder(`prowCurl_${uid}`, {
      diameter: 0.34,
      height: hullWidth * 0.84,
      tessellation: 14,
    }, scene));
    prowCurl.parent = bodyNode;
    prowCurl.position.set(0, 0.57, layout.length * 0.48);
    prowCurl.rotation.z = Math.PI / 2;
    prowCurl.material = trimMat;
  } else if (layout.noseType === 'coupe') {
    const hood = trackMesh(MeshBuilder.CreateBox(`hood_${uid}`, {
      width: hullWidth * 0.9,
      height: 0.24,
      depth: 1.35,
    }, scene));
    hood.parent = bodyNode;
    hood.position.set(0, 0.38, layout.length * 0.27);
    hood.rotation.x = 0.09;
    hood.material = bodyMat;

    const hoodScoop = trackMesh(MeshBuilder.CreateBox(`scoop_${uid}`, {
      width: 0.46,
      height: 0.11,
      depth: 0.62,
    }, scene));
    hoodScoop.parent = bodyNode;
    hoodScoop.position.set(0, 0.51, layout.length * 0.2);
    hoodScoop.material = trimMat;
  } else if (layout.noseType === 'muscle') {
    const hood = trackMesh(MeshBuilder.CreateBox(`hood_${uid}`, {
      width: hullWidth * 0.94,
      height: 0.34,
      depth: 1.45,
    }, scene));
    hood.parent = bodyNode;
    hood.position.set(0, 0.44, layout.length * 0.28);
    hood.material = bodyMat;

    // Blower intake
    const blower = trackMesh(MeshBuilder.CreateBox(`blower_${uid}`, {
      width: 0.48,
      height: 0.22,
      depth: 0.66,
    }, scene));
    blower.parent = bodyNode;
    blower.position.set(0, 0.66, layout.length * 0.24);
    blower.material = rimMat;

    // Armored spiked bullbar
    const bullbar = trackMesh(MeshBuilder.CreateBox(`bullbar_${uid}`, {
      width: layout.width * 0.96,
      height: 0.2,
      depth: 0.18,
    }, scene));
    bullbar.parent = bodyNode;
    bullbar.position.set(0, 0.22, layout.length * 0.51);
    bullbar.material = trimMat;

    for (const sx of [-0.62, -0.22, 0.22, 0.62]) {
      const spike = trackMesh(MeshBuilder.CreateCylinder(`spike_${sx}_${uid}`, {
        diameterTop: 0.01,
        diameterBottom: 0.11,
        height: 0.24,
        tessellation: 8,
      }, scene));
      spike.parent = bullbar;
      spike.position.set(sx, 0, 0.14);
      spike.rotation.x = Math.PI / 2;
      spike.material = rimMat;
    }
  } else if (layout.noseType === 'lmp') {
    // Sculpted LMP wedge nose & front wheel fender pods
    const centerNose = trackMesh(MeshBuilder.CreateBox(`lmpNose_${uid}`, {
      width: 0.68,
      height: 0.24,
      depth: 1.4,
    }, scene));
    centerNose.parent = bodyNode;
    centerNose.position.set(0, 0.3, layout.length * 0.34);
    centerNose.rotation.x = 0.12;
    centerNose.material = bodyMat;

    for (const side of [-1, 1]) {
      const pod = trackMesh(MeshBuilder.CreateBox(`lmpPod_${side}_${uid}`, {
        width: 0.48,
        height: 0.34,
        depth: 1.32,
      }, scene));
      pod.parent = bodyNode;
      pod.position.set(side * (hullWidth * 0.42), 0.34, layout.length * 0.26);
      pod.material = bodyMat;
    }

    // Shark-fin stabilizer
    const fin = trackMesh(MeshBuilder.CreateBox(`sharkFin_${uid}`, {
      width: 0.06,
      height: 0.42,
      depth: 1.15,
    }, scene));
    fin.parent = bodyNode;
    fin.position.set(0, 0.72, -0.78);
    fin.material = trimMat;
  } else if (layout.noseType === 'hyper') {
    const wedge = trackMesh(MeshBuilder.CreateBox(`hyperWedge_${uid}`, {
      width: hullWidth * 0.88,
      height: 0.22,
      depth: 1.5,
    }, scene));
    wedge.parent = bodyNode;
    wedge.position.set(0, 0.3, layout.length * 0.32);
    wedge.rotation.x = 0.14;
    wedge.material = bodyMat;

    for (const side of [-1, 1]) {
      const sidepod = trackMesh(MeshBuilder.CreateBox(`sidepod_${side}_${uid}`, {
        width: 0.34,
        height: 0.32,
        depth: 2.2,
      }, scene));
      sidepod.parent = bodyNode;
      sidepod.position.set(side * (hullWidth * 0.48), 0.3, -0.1);
      sidepod.material = bodyMat;
    }
  } else if (layout.noseType === 'hover') {
    // North Star X diamond-prow & star-core reactor ring
    const starProw = trackMesh(MeshBuilder.CreateBox(`starProw_${uid}`, {
      width: 0.72,
      height: 0.26,
      depth: 1.55,
    }, scene));
    starProw.parent = bodyNode;
    starProw.position.set(0, 0.34, layout.length * 0.34);
    starProw.rotation.x = 0.08;
    starProw.material = bodyMat;

    const reactorRing = trackMesh(MeshBuilder.CreateTorus(`reactorRing_${uid}`, {
      diameter: 0.68,
      thickness: 0.09,
      tessellation: 18,
    }, scene));
    reactorRing.parent = bodyNode;
    reactorRing.position.set(0, 0.62, -1.05);
    reactorRing.rotation.x = Math.PI / 2.6;
    reactorRing.material = trimMat;

    const reactorCore = trackMesh(MeshBuilder.CreateSphere(`reactorCore_${uid}`, {
      diameter: 0.34,
      segments: 12,
    }, scene), false);
    reactorCore.parent = reactorRing;
    reactorCore.material = underglowMat;
  }

  // Front splitter & side festive trim strips
  const splitter = trackMesh(MeshBuilder.CreateBox(`splitter_${uid}`, {
    width: layout.width * 0.94,
    height: 0.07,
    depth: 0.42,
  }, scene));
  splitter.parent = bodyNode;
  splitter.position.set(0, 0.08, layout.length * 0.46);
  splitter.material = trimMat;

  const slipStreaks = [];
  for (const side of [-1, 1]) {
    const trimRail = trackMesh(MeshBuilder.CreateBox(`trimRail_${side}_${uid}`, {
      width: 0.08,
      height: 0.09,
      depth: layout.length * 0.78,
    }, scene));
    trimRail.parent = bodyNode;
    trimRail.position.set(side * (hullWidth * 0.51), 0.36, -0.05);
    trimRail.material = trimMat;

    // Aero side skirt blade with festive accent lip
    const sideSkirt = trackMesh(MeshBuilder.CreateBox(`sideSkirt_${side}_${uid}`, {
      width: 0.14,
      height: 0.05,
      depth: layout.length * 0.62,
    }, scene));
    sideSkirt.parent = bodyNode;
    sideSkirt.position.set(side * (layout.width * 0.44), 0.03, -0.04);
    sideSkirt.material = darkChassisMat;

    const skirtTrim = trackMesh(MeshBuilder.CreateBox(`skirtTrim_${side}_${uid}`, {
      width: 0.035,
      height: 0.03,
      depth: layout.length * 0.58,
    }, scene), false);
    skirtTrim.parent = sideSkirt;
    skirtTrim.position.set(side * 0.065, 0.015, 0);
    skirtTrim.material = trimMat;

    // Subtle slipstream wind-streak glow strips along front shoulders & rear haunches
    for (const zOff of [layout.length * 0.22, -layout.length * 0.22]) {
      const streak = trackMesh(MeshBuilder.CreateBox(`slipStreak_${side}_${zOff > 0 ? 'F' : 'R'}_${uid}`, {
        width: 0.028,
        height: 0.025,
        depth: layout.length * 0.28,
      }, scene), false);
      streak.parent = bodyNode;
      streak.position.set(side * (hullWidth * 0.53), 0.47, zOff);
      streak.material = slipstreamMat;
      streak.isVisible = false;
      slipStreaks.push(streak);
    }

    if (layout.hasRunners) {
      // Curved sleigh runners flanking the sills
      const runner = trackMesh(MeshBuilder.CreateBox(`runner_${side}_${uid}`, {
        width: 0.09,
        height: 0.08,
        depth: layout.length * 0.96,
      }, scene));
      runner.parent = bodyNode;
      runner.position.set(side * (layout.width * 0.5), -0.1, 0.04);
      runner.material = trimMat;

      const runnerTip = trackMesh(MeshBuilder.CreateBox(`runnerTip_${side}_${uid}`, {
        width: 0.09,
        height: 0.08,
        depth: 0.55,
      }, scene));
      runnerTip.parent = bodyNode;
      runnerTip.position.set(side * (layout.width * 0.5), 0.06, layout.length * 0.52);
      runnerTip.rotation.x = -0.58;
      runnerTip.material = trimMat;
    }
  }

  // Dark windshield & cockpit halo/rollbar
  const windshield = trackMesh(MeshBuilder.CreateBox(`windshield_${uid}`, {
    width: hullWidth * 0.68,
    height: 0.3,
    depth: 0.68,
  }, scene), false);
  windshield.parent = bodyNode;
  windshield.position.set(0, 0.6, 0.36);
  windshield.rotation.x = -0.52;
  windshield.material = windshieldMat;

  if (layout.noseType === 'coupe' || layout.noseType === 'muscle' || layout.noseType === 'lmp') {
    const canopy = trackMesh(MeshBuilder.CreateBox(`canopy_${uid}`, {
      width: hullWidth * 0.64,
      height: 0.26,
      depth: 1.05,
    }, scene));
    canopy.parent = bodyNode;
    canopy.position.set(0, 0.65, -0.2);
    canopy.material = layout.noseType === 'lmp' ? windshieldMat : bodyMat;

    // Roof holiday trim rails & festive jewel beacon
    for (const side of [-1, 1]) {
      const roofRail = trackMesh(MeshBuilder.CreateBox(`roofTrim_${side}_${uid}`, {
        width: 0.05,
        height: 0.04,
        depth: 0.92,
      }, scene), false);
      roofRail.parent = canopy;
      roofRail.position.set(side * (hullWidth * 0.28), 0.145, 0);
      roofRail.material = trimMat;
    }
    const roofBeacon = trackMesh(MeshBuilder.CreateBox(`roofHolidayBeacon_${uid}`, {
      width: 0.24,
      height: 0.045,
      depth: 0.14,
    }, scene), false);
    roofBeacon.parent = canopy;
    roofBeacon.position.set(0, 0.145, -0.35);
    roofBeacon.material = holidayGlowMat;
  } else {
    // Roll hoop behind open sleigh cockpit + festive holiday center crest
    const rollHoop = trackMesh(MeshBuilder.CreateTorus(`rollHoop_${uid}`, {
      diameter: hullWidth * 0.54,
      thickness: 0.07,
      tessellation: 14,
    }, scene));
    rollHoop.parent = bodyNode;
    rollHoop.position.set(0, 0.62, -0.55);
    rollHoop.material = trimMat;

    const hoopAccent = trackMesh(MeshBuilder.CreateSphere(`rollHoopGem_${uid}`, {
      diameter: 0.12,
      segments: 8,
    }, scene), false);
    hoopAccent.parent = rollHoop;
    hoopAccent.position.set(0, 0.04, -hullWidth * 0.26);
    hoopAccent.material = holidayGlowMat;
  }

  // Rear deck & diffuser
  const rearDiffuser = trackMesh(MeshBuilder.CreateBox(`diffuser_${uid}`, {
    width: hullWidth * 0.82,
    height: 0.16,
    depth: 0.34,
  }, scene));
  rearDiffuser.parent = bodyNode;
  rearDiffuser.position.set(0, 0.12, -layout.length * 0.45);
  rearDiffuser.material = darkChassisMat;

  // Active aero spoiler (with telescoping hydraulic actuators)
  const spoiler = new TransformNode(`spoiler_${uid}`, scene);
  spoiler.parent = bodyNode;
  spoiler.position.set(0, layout.spoilerHeight, -layout.length * 0.42);

  for (const side of [-0.42, 0.42]) {
    const strut = trackMesh(MeshBuilder.CreateBox(`spoilerStrut_${side}_${uid}`, {
      width: 0.06,
      height: 0.34,
      depth: 0.24,
    }, scene));
    strut.parent = bodyNode;
    strut.position.set(side, layout.spoilerHeight - 0.18, -layout.length * 0.4);
    strut.rotation.x = 0.18;
    strut.material = darkChassisMat;

    const innerActuator = trackMesh(MeshBuilder.CreateBox(`spoilerActuator_${side}_${uid}`, {
      width: 0.04,
      height: 0.22,
      depth: 0.12,
    }, scene), false);
    innerActuator.parent = spoiler;
    innerActuator.position.set(side, -0.1, 0.02);
    innerActuator.material = rimMat;
  }

  const wingBlade = trackMesh(MeshBuilder.CreateBox(`wingBlade_${uid}`, {
    width: layout.spoilerWidth,
    height: 0.06,
    depth: 0.34,
  }, scene));
  wingBlade.parent = spoiler;
  wingBlade.material = bodyMat;

  for (const side of [-1, 1]) {
    const endplate = trackMesh(MeshBuilder.CreateBox(`wingEnd_${side}_${uid}`, {
      width: 0.05,
      height: 0.22,
      depth: 0.4,
    }, scene));
    endplate.parent = spoiler;
    endplate.position.set(side * (layout.spoilerWidth * 0.5), 0.02, 0);
    endplate.material = trimMat;
  }

  // Headlights (front lenses + light beam cones)
  const headY = 0.36;
  const headZ = layout.length * 0.45;
  for (const side of [-1, 1]) {
    const lens = trackMesh(MeshBuilder.CreateBox(`headlight_${side}_${uid}`, {
      width: 0.24,
      height: 0.11,
      depth: 0.08,
    }, scene), false);
    lens.parent = bodyNode;
    lens.position.set(side * (hullWidth * 0.34), headY, headZ);
    lens.material = headlightMat;

    const beam = trackMesh(MeshBuilder.CreateCylinder(`headBeam_${side}_${uid}`, {
      diameterTop: 0.18,
      diameterBottom: 1.35,
      height: 4.5,
      tessellation: 10,
    }, scene), false);
    beam.parent = bodyNode;
    beam.position.set(side * (hullWidth * 0.34), headY - 0.12, headZ + 2.3);
    beam.rotation.x = Math.PI / 2 + 0.06;
    beam.material = headBeamMat;
  }

  // Brake & Reverse lights + emissive flare halos
  const brakeLights = [];
  const brakeFlares = [];
  const reverseLights = [];
  const reverseFlares = [];
  const rearZ = -layout.length * 0.47;
  for (const side of [-1, 1]) {
    const bLight = trackMesh(MeshBuilder.CreateBox(`brakeLight_${side}_${uid}`, {
      width: 0.28,
      height: 0.12,
      depth: 0.07,
    }, scene), false);
    bLight.parent = bodyNode;
    bLight.position.set(side * (hullWidth * 0.34), 0.42, rearZ);
    bLight.material = brakeMat;
    brakeLights.push(bLight);

    const bFlare = trackMesh(MeshBuilder.CreateBox(`brakeFlare_${side}_${uid}`, {
      width: 0.38,
      height: 0.2,
      depth: 0.04,
    }, scene), false);
    bFlare.parent = bodyNode;
    bFlare.position.set(side * (hullWidth * 0.34), 0.42, rearZ - 0.035);
    bFlare.material = brakeFlareMat;
    brakeFlares.push(bFlare);

    const rLight = trackMesh(MeshBuilder.CreateBox(`revLight_${side}_${uid}`, {
      width: 0.14,
      height: 0.08,
      depth: 0.07,
    }, scene), false);
    rLight.parent = bodyNode;
    rLight.position.set(side * (hullWidth * 0.16), 0.42, rearZ);
    rLight.material = reverseMat;
    reverseLights.push(rLight);

    const rFlare = trackMesh(MeshBuilder.CreateBox(`revFlare_${side}_${uid}`, {
      width: 0.22,
      height: 0.15,
      depth: 0.04,
    }, scene), false);
    rFlare.parent = bodyNode;
    rFlare.position.set(side * (hullWidth * 0.16), 0.42, rearZ - 0.035);
    rFlare.material = reverseFlareMat;
    reverseFlares.push(rFlare);
  }

  // Exhaust pipes + dual-core flame cones (outer plume + bright inner core)
  const flames = [];
  const flameCores = [];
  const exhaustOffsets = layout.exhaustCount === 4
    ? [-0.52, -0.34, 0.34, 0.52]
    : layout.exhaustCount === 3
      ? [-0.22, 0, 0.22]
      : [-0.32, 0.32];

  for (let i = 0; i < exhaustOffsets.length; i++) {
    const ex = exhaustOffsets[i];
    const pipe = trackMesh(MeshBuilder.CreateCylinder(`pipe_${i}_${uid}`, {
      diameter: 0.15,
      height: 0.28,
      tessellation: 10,
    }, scene));
    pipe.parent = bodyNode;
    pipe.position.set(ex, 0.22, rearZ - 0.05);
    pipe.rotation.x = Math.PI / 2;
    pipe.material = rimMat;

    const flame = trackMesh(MeshBuilder.CreateCylinder(`flame_${i}_${uid}`, {
      diameterTop: 0.01,
      diameterBottom: 0.17,
      height: 0.9,
      tessellation: 8,
    }, scene), false);
    flame.parent = bodyNode;
    flame.position.set(ex, 0.22, rearZ - 0.54);
    flame.rotation.x = -Math.PI / 2;
    flame.material = flameMat;
    flame.scaling.set(0.01, 0.01, 0.01);
    flame.isVisible = false;
    flames.push(flame);

    const core = trackMesh(MeshBuilder.CreateCylinder(`flameCore_${i}_${uid}`, {
      diameterTop: 0.01,
      diameterBottom: 0.095,
      height: 0.62,
      tessellation: 8,
    }, scene), false);
    core.parent = bodyNode;
    core.position.set(ex, 0.22, rearZ - 0.42);
    core.rotation.x = -Math.PI / 2;
    core.material = flameCoreMat;
    core.scaling.set(0.01, 0.01, 0.01);
    core.isVisible = false;
    flameCores.push(core);
  }

  // 4 Articulated Wheels (Front pivots + spinning wheel meshes)
  const frontZ = layout.wheelBase * 0.5;
  const rearZWheel = -layout.wheelBase * 0.5;
  const halfTrack = layout.trackWidth * 0.5;
  const wheelY = layout.wheelRadius;

  const frontWheelPivots = [];
  const wheels = [];

  const wheelDefs = [
    { name: 'FL', x: -halfTrack, z: frontZ, isFront: true },
    { name: 'FR', x: halfTrack, z: frontZ, isFront: true },
    { name: 'RL', x: -halfTrack, z: rearZWheel, isFront: false },
    { name: 'RR', x: halfTrack, z: rearZWheel, isFront: false },
  ];

  for (const wd of wheelDefs) {
    let parentNode = root;
    if (wd.isFront) {
      const pivot = new TransformNode(`wheelPivot_${wd.name}_${uid}`, scene);
      pivot.parent = root;
      pivot.position.set(wd.x, wheelY, wd.z);
      frontWheelPivots.push(pivot);
      parentNode = pivot;
    }

    const wheelSpinNode = new TransformNode(`wheelSpin_${wd.name}_${uid}`, scene);
    wheelSpinNode.parent = parentNode;
    if (!wd.isFront) {
      wheelSpinNode.position.set(wd.x, wheelY, wd.z);
    }

    const tire = trackMesh(MeshBuilder.CreateCylinder(`tire_${wd.name}_${uid}`, {
      diameter: layout.wheelRadius * 2,
      height: wd.isFront ? layout.wheelWidth : layout.wheelWidth * 1.15,
      tessellation: 18,
    }, scene));
    tire.parent = wheelSpinNode;
    tire.rotation.z = Math.PI / 2;
    tire.material = tireMat;

    const rim = trackMesh(MeshBuilder.CreateCylinder(`rim_${wd.name}_${uid}`, {
      diameter: layout.wheelRadius * 1.32,
      height: (wd.isFront ? layout.wheelWidth : layout.wheelWidth * 1.15) + 0.02,
      tessellation: 14,
    }, scene));
    rim.parent = wheelSpinNode;
    rim.rotation.z = Math.PI / 2;
    rim.material = rimMat;

    // Cross spokes so wheel spin is unmistakably visible
    for (let s = 0; s < 2; s++) {
      const spoke = trackMesh(MeshBuilder.CreateBox(`spoke_${wd.name}_${s}_${uid}`, {
        width: (wd.isFront ? layout.wheelWidth : layout.wheelWidth * 1.15) + 0.035,
        height: layout.wheelRadius * 1.24,
        depth: 0.06,
      }, scene), false);
      spoke.parent = wheelSpinNode;
      spoke.rotation.x = s * (Math.PI / 2);
      spoke.material = trimMat;
    }

    wheels.push(wheelSpinNode);
  }

  // Optional Floating Visual Attachments
  // 1. Star Crown
  const crownMat = trackMat(new StandardMaterial(`crownMat_${uid}`, scene));
  crownMat.diffuseColor = new Color3(1, 0.85, 0.22);
  crownMat.emissiveColor = new Color3(0.95, 0.72, 0.12);

  const crownMesh = trackMesh(MeshBuilder.CreateTorus(`crownBase_${uid}`, {
    diameter: 0.62,
    thickness: 0.09,
    tessellation: 16,
  }, scene), false);
  crownMesh.parent = root;
  crownMesh.position.set(0, 1.85, 0);
  crownMesh.material = crownMat;

  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const prong = trackMesh(MeshBuilder.CreateCylinder(`crownProng_${i}_${uid}`, {
      diameterTop: 0.01,
      diameterBottom: 0.14,
      height: 0.34,
      tessellation: 6,
    }, scene), false);
    prong.parent = crownMesh;
    prong.position.set(Math.cos(ang) * 0.26, 0.18, Math.sin(ang) * 0.26);
    prong.material = crownMat;
  }
  const crownGem = trackMesh(MeshBuilder.CreateSphere(`crownGem_${uid}`, {
    diameter: 0.22,
    segments: 10,
  }, scene), false);
  crownGem.parent = crownMesh;
  crownGem.position.set(0, 0.32, 0);
  crownGem.material = underglowMat;
  setMeshTreeVisible(crownMesh, false);

  // 2. Ornament Shield Bubble
  const shieldMat = trackMat(new StandardMaterial(`shieldMat_${uid}`, scene));
  shieldMat.diffuseColor = new Color3(0.25, 0.88, 1);
  shieldMat.emissiveColor = new Color3(0.2, 0.75, 1.0);
  shieldMat.alpha = 0.26;
  shieldMat.disableLighting = true;

  const shieldMesh = trackMesh(MeshBuilder.CreateSphere(`shieldBubble_${uid}`, {
    diameter: layout.length * 1.15,
    segments: 16,
  }, scene), false);
  shieldMesh.parent = root;
  shieldMesh.position.set(0, 0.75, 0);
  shieldMesh.scaling.set(0.66, 0.48, 1.0);
  shieldMesh.material = shieldMat;
  setMeshTreeVisible(shieldMesh, false);

  // 3. Frozen Ice Cube
  const iceMat = trackMat(new PBRMaterial(`iceCubeMat_${uid}`, scene));
  iceMat.albedoColor = new Color3(0.65, 0.92, 1.0);
  iceMat.emissiveColor = new Color3(0.16, 0.45, 0.65);
  iceMat.metallic = 0.1;
  iceMat.roughness = 0.08;
  iceMat.alpha = 0.56;

  const iceCubeMesh = trackMesh(MeshBuilder.CreateBox(`iceCube_${uid}`, {
    width: layout.width * 1.18,
    height: 1.55,
    depth: layout.length * 1.05,
  }, scene), false);
  iceCubeMesh.parent = root;
  iceCubeMesh.position.set(0, 0.78, 0);
  iceCubeMesh.material = iceMat;
  setMeshTreeVisible(iceCubeMesh, false);

  // 4. Sleigh Magnet Arc
  const magnetMat = trackMat(new StandardMaterial(`magnetMat_${uid}`, scene));
  magnetMat.diffuseColor = new Color3(0.95, 0.18, 0.24);
  magnetMat.emissiveColor = new Color3(0.85, 0.14, 0.2);

  const magnetMesh = trackMesh(MeshBuilder.CreateTorus(`magnetArc_${uid}`, {
    diameter: 0.78,
    thickness: 0.12,
    tessellation: 14,
  }, scene), false);
  magnetMesh.parent = root;
  magnetMesh.position.set(0, 1.55, -0.35);
  magnetMesh.rotation.x = Math.PI / 2;
  magnetMesh.material = magnetMat;

  for (const side of [-1, 1]) {
    const tip = trackMesh(MeshBuilder.CreateBox(`magnetTip_${side}_${uid}`, {
      width: 0.14,
      height: 0.14,
      depth: 0.22,
    }, scene), false);
    tip.parent = magnetMesh;
    tip.position.set(side * 0.38, 0, 0.2);
    tip.material = rimMat;
  }
  setMeshTreeVisible(magnetMesh, false);

  function applyCustomization(cust = {}) {
    const merged = cust || {};
    const wrapDef = WRAP_PALETTES[merged.wrapId] || WRAP_PALETTES[layout.defaultWrap] || WRAP_PALETTES['candy-crimson'];
    const primaryHex = merged.primaryColor || merged.paintColor || merged.color || wrapDef.primary;
    const secondaryHex = merged.secondaryColor || wrapDef.secondary || primaryHex;
    const accentHex = merged.accentColor || wrapDef.accent || secondaryHex;
    const pattern = merged.pattern || wrapDef.pattern;

    bodyMat.albedoColor = parseHexColor(primaryHex);
    bodyMat.metallic = merged.metallic ?? wrapDef.metallic;
    bodyMat.roughness = merged.roughness ?? wrapDef.roughness;

    if (wrapTex) {
      wrapTex.dispose();
      wrapTex = null;
    }
    if (pattern && pattern !== 'solid') {
      wrapTex = createWrapTexture(scene, primaryHex, secondaryHex, accentHex, pattern);
      bodyMat.albedoTexture = wrapTex;
      bodyMat.albedoColor = new Color3(1, 1, 1);
    } else {
      bodyMat.albedoTexture = null;
    }

    trimMat.albedoColor = parseHexColor(accentHex, '#f5c542');

    const wheelFinish = WHEEL_FINISHES[merged.wheelId] || WHEEL_FINISHES['alloy-star'];
    const rimHex = merged.rimColor || wheelFinish.color;
    rimMat.albedoColor = parseHexColor(rimHex, '#e2eaf2');
    rimMat.metallic = wheelFinish.metallic;
    rimMat.roughness = wheelFinish.roughness;
    if (wheelFinish.glowColor) {
      const gc = parseHexColor(wheelFinish.glowColor);
      rimMat.emissiveColor = new Color3(gc.r * 0.35, gc.g * 0.35, gc.b * 0.35);
    } else {
      rimMat.emissiveColor = new Color3(0, 0, 0);
    }
    tireMat.albedoColor = parseHexColor(wheelFinish.tireColor, '#111827');

    const hasExplicitUnderglow = Boolean(merged.underglowId && merged.underglowId in UNDERGLOW_PALETTES);
    const glowEntry = hasExplicitUnderglow ? UNDERGLOW_PALETTES[merged.underglowId] : UNDERGLOW_PALETTES['frost-cyan'];
    const underglowHex = merged.underglowColor || glowEntry?.color || null;
    const underglowIntensity = merged.underglowIntensity ?? glowEntry?.intensity ?? 1.0;

    if (underglowHex && underglowIntensity > 0) {
      const uc = parseHexColor(underglowHex);
      const scale = 1.15 * underglowIntensity;
      underglowStrip.isVisible = true;
      underglowMat.diffuseColor.copyFrom(uc);
      underglowMat.emissiveColor.set(uc.r * scale, uc.g * scale, uc.b * scale);
    } else {
      underglowStrip.isVisible = false;
    }
  }

  applyCustomization(customization);

  let wheelSpinRad = 0;
  let animTime = 0;
  let currentSteerRad = 0;
  let currentRoll = 0;
  let currentPitch = 0;
  let currentBodyY = layout.rideHeight;
  let currentDriftYaw = 0;
  let currentSpoilerPitch = 0;
  let currentSpoilerY = layout.spoilerHeight;
  let brakeFlareMix = 0;
  let reverseFlareMix = 0;
  let flameScaleMix = 0;
  let slipGlowMix = 0;
  const wheelSusOffsets = [0, 0, 0, 0];

  function updateVisuals(vehicleState = {}, dt = 1 / 60) {
    const safeDt = clamp(dt || 1 / 60, 0, 0.1);
    animTime += safeDt;

    // Share live state on bodyNode metadata so attached driver meshes can read speed/bumps
    bodyNode.metadata = bodyNode.metadata || {};
    bodyNode.metadata.vehicleState = vehicleState;

    const speed = vehicleState.forwardSpeedMps ?? vehicleState.speedMps ?? vehicleState.speed ?? 0;
    const rawSteer = vehicleState.steerAngle !== undefined
      ? vehicleState.steerAngle
      : (vehicleState.steer || 0) * 0.42;
    const isDrifting = Boolean(vehicleState.driftActive && vehicleState.driftDir);
    const driftSign = isDrifting ? Math.sign(vehicleState.driftDir) : 0;

    // Drift counter-steer blends front wheel angle opposite to slide direction
    const targetWheelSteer = isDrifting
      ? clamp(-driftSign * 0.34 + rawSteer * 0.52, -0.58, 0.58)
      : clamp(rawSteer, -0.58, 0.58);
    currentSteerRad = damp(currentSteerRad, targetWheelSteer, 16, safeDt);

    for (let i = 0; i < frontWheelPivots.length; i++) {
      frontWheelPivots[i].rotation.y = currentSteerRad;
    }

    // Spin wheels smoothly by linear forward velocity
    const omega = speed / Math.max(0.15, layout.wheelRadius);
    wheelSpinRad = (wheelSpinRad + omega * safeDt) % (Math.PI * 200);
    const wheelStates = Array.isArray(vehicleState.wheels) ? vehicleState.wheels : null;
    let compSum = 0;
    let compCount = 0;
    for (let i = 0; i < wheels.length; i++) {
      wheels[i].rotation.x = wheelSpinRad;

      // Wheel vertical suspension travel from state.wheels[i].compression
      let targetSusOffset = 0;
      if (wheelStates && wheelStates[i]) {
        const ws = wheelStates[i];
        if (ws.grounded === false) {
          targetSusOffset = -0.1;
        } else if (typeof ws.compression === 'number') {
          targetSusOffset = clamp((ws.compression - 0.22) * 0.48, -0.1, 0.16);
          compSum += ws.compression;
          compCount++;
        }
      }
      wheelSusOffsets[i] = damp(wheelSusOffsets[i], targetSusOffset, 18, safeDt);
      wheels[i].position.y = (i < 2 ? 0 : wheelY) + wheelSusOffsets[i];
    }

    // Body roll, drift chassis counter-lean & pitch suspension lean
    const speedFactor = clamp(Math.abs(speed) / 28, 0, 1);
    const turnRoll = -clamp(rawSteer, -0.58, 0.58) * speedFactor * 0.17;
    const driftCounterLean = isDrifting ? driftSign * 0.055 * speedFactor : 0;
    const lateralRoll = clamp(turnRoll + driftCounterLean, -0.11, 0.11);
    const braking = Boolean(
      vehicleState.braking ||
      (vehicleState.brake && vehicleState.brake > 0.15) ||
      (vehicleState.throttle && vehicleState.throttle < -0.1 && speed > 0.5)
    );
    const miniTurboActive = Boolean(
      (vehicleState.miniTurboTimer && vehicleState.miniTurboTimer > 0) ||
      (vehicleState.stuntBoostTimer && vehicleState.stuntBoostTimer > 0)
    );
    const hyperBoostActive = Boolean(
      (vehicleState.northStarTimer && vehicleState.northStarTimer > 0) ||
      vehicleState.hyperShuntActive
    );
    const nitroOrRocket = Boolean(
      vehicleState.nitroActive ||
      (vehicleState.rocketTimer && vehicleState.rocketTimer > 0) ||
      hyperBoostActive
    );
    const boosting = Boolean(nitroOrRocket || miniTurboActive);
    const targetPitch = braking ? 0.048 : boosting ? -0.042 : 0;

    const avgComp = compCount > 0 ? compSum / compCount : 0.22;
    const targetBodyY = layout.rideHeight - clamp((avgComp - 0.22) * 0.14, -0.05, 0.07);
    const targetDriftYaw = isDrifting ? driftSign * 0.065 * speedFactor : 0;

    currentRoll = damp(currentRoll, lateralRoll, 12, safeDt);
    currentPitch = damp(currentPitch, targetPitch, 10, safeDt);
    currentBodyY = damp(currentBodyY, targetBodyY, 16, safeDt);
    currentDriftYaw = damp(currentDriftYaw, targetDriftYaw, 11, safeDt);
    bodyNode.rotation.z = currentRoll;
    bodyNode.rotation.x = currentPitch;
    bodyNode.rotation.y = currentDriftYaw;
    bodyNode.position.y = currentBodyY;

    // Active aero spoiler pitch + height pop under braking and high speed
    const highSpeedNorm = clamp((Math.abs(speed) - 14) / 40, 0, 1);
    const aeroTarget = braking ? 0.48 : (boosting ? 0.06 : highSpeedNorm * 0.22);
    const aeroPopY = layout.spoilerHeight + (braking ? 0.11 : highSpeedNorm * 0.065);
    currentSpoilerPitch = damp(currentSpoilerPitch, aeroTarget, 12, safeDt);
    currentSpoilerY = damp(currentSpoilerY, aeroPopY, 14, safeDt);
    spoiler.rotation.x = currentSpoilerPitch;
    spoiler.position.y = currentSpoilerY;

    // Brighter emissive brake-light flare scaling + reverse-light glow
    brakeFlareMix = damp(brakeFlareMix, braking ? 1 : 0, 16, safeDt);
    brakeMat.emissiveColor.set(
      lerp(0.55, 2.6, brakeFlareMix),
      lerp(0.03, 0.16, brakeFlareMix),
      lerp(0.03, 0.12, brakeFlareMix)
    );
    brakeFlareMat.alpha = lerp(0.08, 0.62, brakeFlareMix);
    const bScale = lerp(0.65, 1.45, brakeFlareMix);
    for (let i = 0; i < brakeFlares.length; i++) {
      brakeFlares[i].scaling.set(bScale, bScale, 1 + brakeFlareMix * 0.4);
    }

    const fwdSpd = vehicleState.forwardSpeedMps ?? speed;
    const reversing = Boolean(
      vehicleState.reversing ||
      vehicleState.gear === 'R' ||
      vehicleState.gear === 0 ||
      vehicleState.gear === -1 ||
      (fwdSpd < -0.3)
    );
    reverseFlareMix = damp(reverseFlareMix, reversing ? 1 : 0, 16, safeDt);
    reverseMat.emissiveColor.set(
      lerp(0.04, 2.0, reverseFlareMix),
      lerp(0.04, 2.15, reverseFlareMix),
      lerp(0.05, 2.35, reverseFlareMix)
    );
    reverseFlareMat.alpha = reverseFlareMix * 0.58;
    const rScale = lerp(0.5, 1.35, reverseFlareMix);
    for (let i = 0; i < reverseFlares.length; i++) {
      reverseFlares[i].isVisible = reverseFlareMix > 0.02;
      reverseFlares[i].scaling.set(rScale, rScale, 1 + reverseFlareMix * 0.3);
    }

    // Dual-core nitro exhaust flames scaling smoothly with boost/mini-turbo (never during reverse without nitro)
    const rawThrottle = clamp(vehicleState.throttle ?? (fwdSpd > 2 ? 0.5 : 0), 0, 1);
    const throttleAmt = (reversing && !nitroOrRocket) ? 0 : rawThrottle;
    const targetFlame = nitroOrRocket ? 1.0 : miniTurboActive ? 0.84 : (!reversing && throttleAmt > 0.25 ? 0.32 + throttleAmt * 0.24 : 0);
    flameScaleMix = damp(flameScaleMix, targetFlame, 14, safeDt);
    if (flameScaleMix > 0.03) {
      if (nitroOrRocket) {
        flameMat.emissiveColor.set(0.18, 0.95, 1.75);
        flameMat.diffuseColor.set(0.16, 0.78, 1.0);
        flameCoreMat.emissiveColor.set(1.65, 1.9, 2.1);
        flameCoreMat.diffuseColor.set(0.9, 0.98, 1.0);
      } else if (miniTurboActive) {
        flameMat.emissiveColor.set(0.32, 0.88, 1.65);
        flameMat.diffuseColor.set(0.25, 0.75, 1.0);
        flameCoreMat.emissiveColor.set(2.0, 1.65, 0.55);
        flameCoreMat.diffuseColor.set(1.0, 0.9, 0.45);
      } else {
        flameMat.emissiveColor.set(1.4, 0.55, 0.1);
        flameMat.diffuseColor.set(1.0, 0.45, 0.08);
        flameCoreMat.emissiveColor.set(1.9, 1.45, 0.45);
        flameCoreMat.diffuseColor.set(1.0, 0.85, 0.35);
      }

      const lenBase = lerp(0.28, 1.65, flameScaleMix);
      const radBase = lerp(0.55, 1.22, flameScaleMix);
      for (let i = 0; i < flames.length; i++) {
        const flicker = 0.84 + Math.sin(animTime * 52 + i * 1.7) * 0.12 + Math.cos(animTime * 87 + i) * 0.06;
        const coreFlicker = 0.88 + Math.cos(animTime * 68 + i * 2.1) * 0.12;
        flames[i].isVisible = true;
        flames[i].scaling.set(radBase, lenBase * flicker, radBase);
        flames[i].position.z = rearZ - 0.16 - 0.36 * lenBase * flicker;

        flameCores[i].isVisible = true;
        flameCores[i].scaling.set(radBase * 0.78, lenBase * 0.82 * coreFlicker, radBase * 0.78);
        flameCores[i].position.z = rearZ - 0.14 - 0.24 * lenBase * coreFlicker;
      }
    } else {
      for (let i = 0; i < flames.length; i++) {
        flames[i].isVisible = false;
        flameCores[i].isVisible = false;
      }
    }

    // Subtle slipstream wind-streak glow on chassis
    const slipTarget = vehicleState.slipstreamActive
      ? 1.0
      : clamp(Math.max(vehicleState.slipstreamCharge || 0, boosting ? 0.65 : 0, (Math.abs(speed) - 28) / 22 * 0.45), 0, 1);
    slipGlowMix = damp(slipGlowMix, slipTarget, 8, safeDt);
    slipstreamMat.alpha = slipGlowMix * 0.46;
    const streakPulse = 0.9 + Math.sin(animTime * 16) * 0.1;
    for (let i = 0; i < slipStreaks.length; i++) {
      slipStreaks[i].isVisible = slipGlowMix > 0.05;
      if (slipStreaks[i].isVisible) {
        slipStreaks[i].scaling.set(1, 1, (0.65 + slipGlowMix * 0.55) * streakPulse);
      }
    }

    // Floating status attachments
    const hasCrown = Boolean(vehicleState.hasCrown);
    setMeshTreeVisible(crownMesh, hasCrown);
    if (hasCrown) {
      crownMesh.rotation.y += safeDt * 2.2;
      crownMesh.position.y = 1.85 + Math.sin(animTime * 3.5) * 0.08;
    }

    const hasShield = Boolean(vehicleState.hasShield || (vehicleState.shieldTimer && vehicleState.shieldTimer > 0));
    setMeshTreeVisible(shieldMesh, hasShield);
    if (hasShield) {
      const pulse = 1 + Math.sin(animTime * 8) * 0.03;
      shieldMesh.scaling.set(0.66 * pulse, 0.48 * pulse, 1.0 * pulse);
      shieldMesh.rotation.y += safeDt * 1.4;
    }

    const isFrozen = Boolean(vehicleState.frozen || (vehicleState.frozenTimer && vehicleState.frozenTimer > 0));
    setMeshTreeVisible(iceCubeMesh, isFrozen);

    const hasMagnet = Boolean(vehicleState.hasMagnet || (vehicleState.magnetTimer && vehicleState.magnetTimer > 0));
    setMeshTreeVisible(magnetMesh, hasMagnet);
    if (hasMagnet) {
      magnetMesh.rotation.z = Math.sin(animTime * 4) * 0.25;
      magnetMesh.position.y = 1.55 + Math.cos(animTime * 5) * 0.06;
    }
  }

  function dispose() {
    if (wrapTex) {
      wrapTex.dispose();
      wrapTex = null;
    }
    for (let i = 0; i < meshes.length; i++) {
      meshes[i].dispose();
    }
    for (let i = 0; i < materials.length; i++) {
      materials[i].dispose();
    }
    bodyNode.dispose();
    root.dispose();
  }

  return {
    root,
    bodyNode,
    meshes,
    materials,
    wheels,
    frontWheelPivots,
    spoiler,
    brakeLights,
    brakeFlares,
    reverseLights,
    reverseFlares,
    flames,
    flameCores,
    slipStreaks,
    shieldMesh,
    iceCubeMesh,
    crownMesh,
    magnetMesh,
    applyCustomization,
    updateVisuals,
    dispose,
  };
}
