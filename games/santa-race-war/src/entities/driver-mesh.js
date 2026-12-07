import {
  MeshBuilder,
  TransformNode,
  StandardMaterial,
  PBRMaterial,
  Color3,
} from '../../vendor/babylon.js';
import { FACTION_IDS } from '../contracts.js';
import { clamp, damp } from '../core/math.js';

const FACTION_DEFAULTS = {
  [FACTION_IDS.ELVES]: {
    primary: '#1ea352',
    secondary: '#e63344',
    accent: '#ffd84d',
    skin: '#f5ccb0',
  },
  [FACTION_IDS.SANTAS]: {
    primary: '#d41c2c',
    secondary: '#f5f8fc',
    accent: '#f0b835',
    skin: '#f7c8b6',
  },
  [FACTION_IDS.YETIS]: {
    primary: '#dceeff',
    secondary: '#76b5e8',
    accent: '#4cf2ff',
    skin: '#94c5e8',
  },
  [FACTION_IDS.NUTCRACKERS]: {
    primary: '#b81d38',
    secondary: '#1d2d5c',
    accent: '#f2c144',
    skin: '#f5d2b8',
  },
};

const DRIVER_ID_HINTS = {
  // Santas
  'nick-prime': FACTION_IDS.SANTAS,
  'kris-blizzard': FACTION_IDS.SANTAS,
  'klaus-turbo': FACTION_IDS.SANTAS,
  'baba-frost': FACTION_IDS.SANTAS,
  // Elves
  'jingle-spark': FACTION_IDS.ELVES,
  'pip-tinker': FACTION_IDS.ELVES,
  'tinsel-dash': FACTION_IDS.ELVES,
  'sparky-volt': FACTION_IDS.ELVES,
  // Yetis
  'boulder-frost': FACTION_IDS.YETIS,
  'glacier-claw': FACTION_IDS.YETIS,
  'avalanche-rex': FACTION_IDS.YETIS,
  'snowdrift-koda': FACTION_IDS.YETIS,
  // Nutcrackers
  'captain-walnut': FACTION_IDS.NUTCRACKERS,
  'major-clara': FACTION_IDS.NUTCRACKERS,
  'general-brass': FACTION_IDS.NUTCRACKERS,
  'drummer-fritz': FACTION_IDS.NUTCRACKERS,
};

function resolveFaction(driverDef = {}) {
  const raw = String(driverDef.faction || driverDef.factionId || '').toLowerCase();
  if (raw.includes('elf') || raw.includes('elves')) return FACTION_IDS.ELVES;
  if (raw.includes('santa')) return FACTION_IDS.SANTAS;
  if (raw.includes('yeti')) return FACTION_IDS.YETIS;
  if (raw.includes('nutcracker')) return FACTION_IDS.NUTCRACKERS;

  const id = String(driverDef.id || driverDef.driverId || '').toLowerCase();
  if (DRIVER_ID_HINTS[id]) return DRIVER_ID_HINTS[id];
  if (id.includes('santa') || id.includes('nick') || id.includes('kris') || id.includes('klaus')) return FACTION_IDS.SANTAS;
  if (id.includes('yeti') || id.includes('frost') || id.includes('glacier') || id.includes('boulder')) return FACTION_IDS.YETIS;
  if (id.includes('nut') || id.includes('walnut') || id.includes('captain') || id.includes('major') || id.includes('clara')) return FACTION_IDS.NUTCRACKERS;
  return FACTION_IDS.ELVES;
}

function hexToColor3(hex, fallback = '#d41c2c') {
  const raw = typeof hex === 'string' && hex.startsWith('#') ? hex : fallback;
  const c = raw.slice(1);
  if (c.length === 3) {
    return new Color3(
      parseInt(c[0] + c[0], 16) / 255,
      parseInt(c[1] + c[1], 16) / 255,
      parseInt(c[2] + c[2], 16) / 255
    );
  }
  const n = parseInt(c.slice(0, 6), 16);
  if (Number.isNaN(n)) return new Color3(0.85, 0.15, 0.2);
  return new Color3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/**
 * Procedural Babylon.js seated driver builder for all 16 North Pole faction drivers.
 * Faces +Z in cockpit local coordinates.
 *
 * @param {import('../../vendor/babylon.js').Scene} scene
 * @param {object} driverDef
 */
export function buildDriverMesh(scene, driverDef = {}) {
  const faction = resolveFaction(driverDef);
  const palette = FACTION_DEFAULTS[faction] || FACTION_DEFAULTS[FACTION_IDS.SANTAS];
  const uid = `${driverDef.id || faction}_${Math.random().toString(36).slice(2, 6)}`;

  const meshes = [];
  const materials = [];
  const trackMesh = (m) => {
    m.isPickable = false;
    meshes.push(m);
    return m;
  };
  const trackMat = (mat) => {
    materials.push(mat);
    return mat;
  };

  const primaryMat = trackMat(new PBRMaterial(`drvPrimary_${uid}`, scene));
  primaryMat.albedoColor = hexToColor3(driverDef.primaryColor || driverDef.color || palette.primary);
  primaryMat.metallic = faction === FACTION_IDS.NUTCRACKERS ? 0.35 : 0.12;
  primaryMat.roughness = 0.62;

  const secondaryMat = trackMat(new PBRMaterial(`drvSecondary_${uid}`, scene));
  secondaryMat.albedoColor = hexToColor3(driverDef.secondaryColor || palette.secondary);
  secondaryMat.metallic = 0.08;
  secondaryMat.roughness = 0.72;

  const accentMat = trackMat(new PBRMaterial(`drvAccent_${uid}`, scene));
  accentMat.albedoColor = hexToColor3(driverDef.accentColor || palette.accent);
  accentMat.metallic = 0.85;
  accentMat.roughness = 0.22;

  const skinMat = trackMat(new PBRMaterial(`drvSkin_${uid}`, scene));
  skinMat.albedoColor = hexToColor3(driverDef.skinColor || palette.skin);
  skinMat.metallic = 0.02;
  skinMat.roughness = 0.68;

  const darkMat = trackMat(new PBRMaterial(`drvDark_${uid}`, scene));
  darkMat.albedoColor = new Color3(0.08, 0.09, 0.12);
  darkMat.metallic = 0.2;
  darkMat.roughness = 0.5;

  const glowEyeMat = trackMat(new StandardMaterial(`drvEye_${uid}`, scene));
  glowEyeMat.diffuseColor = faction === FACTION_IDS.YETIS ? new Color3(0.3, 0.92, 1) : new Color3(0.05, 0.06, 0.08);
  if (faction === FACTION_IDS.YETIS) {
    glowEyeMat.emissiveColor = new Color3(0.35, 0.95, 1.1);
  }

  const root = new TransformNode(`driverRoot_${uid}`, scene);
  const torsoNode = new TransformNode(`driverTorso_${uid}`, scene);
  torsoNode.parent = root;

  const survivorId = driverDef.survivorClassId || null;
  const isYeti = !survivorId && faction === FACTION_IDS.YETIS;
  const isSanta = (survivorId === 'santa') || (!survivorId && faction === FACTION_IDS.SANTAS);
  const isElf = (survivorId === 'elf') || (!survivorId && faction === FACTION_IDS.ELVES);
  const isNutcracker = (survivorId === 'nutcracker') || (!survivorId && faction === FACTION_IDS.NUTCRACKERS);
  const isReindeer = survivorId === 'reindeer';
  const isSnowman = survivorId === 'snowman';
  const isGingerbread = survivorId === 'gingerbread';
  const isCandyCane = survivorId === 'candycane';
  const isCarol = survivorId === 'carol';

  const shoulderWidth = isYeti ? 0.68 : (isSanta || isSnowman) ? 0.54 : isNutcracker ? 0.5 : isCandyCane ? 0.36 : 0.44;
  const torsoHeight = isYeti ? 0.5 : 0.44;

  // Torso (Snowman uses stacked snow sphere; others use sculpted torso)
  if (isSnowman) {
    const snowBody = trackMesh(MeshBuilder.CreateSphere(`snowBody_${uid}`, {
      diameter: 0.52,
      segments: 12,
    }, scene));
    snowBody.parent = torsoNode;
    snowBody.position.set(0, 0.24, 0);
    snowBody.material = primaryMat;
  } else {
    const torso = trackMesh(MeshBuilder.CreateBox(`torso_${uid}`, {
      width: shoulderWidth,
      height: torsoHeight,
      depth: isYeti ? 0.36 : 0.28,
    }, scene));
    torso.parent = torsoNode;
    torso.position.set(0, 0.24, 0);
    torso.material = isReindeer ? primaryMat : primaryMat;
  }

  // Faction torso details
  if (isSanta) {
    // Fur trim down center + black belt & gold buckle
    const furCollar = trackMesh(MeshBuilder.CreateTorus(`santaCollar_${uid}`, {
      diameter: 0.34,
      thickness: 0.08,
      tessellation: 12,
    }, scene));
    furCollar.parent = torsoNode;
    furCollar.position.set(0, 0.46, 0.02);
    furCollar.material = secondaryMat;

    const furHem = trackMesh(MeshBuilder.CreateBox(`santaHem_${uid}`, {
      width: shoulderWidth + 0.04,
      height: 0.09,
      depth: 0.31,
    }, scene));
    furHem.parent = torsoNode;
    furHem.position.set(0, 0.06, 0);
    furHem.material = secondaryMat;

    const belt = trackMesh(MeshBuilder.CreateBox(`santaBelt_${uid}`, {
      width: shoulderWidth + 0.03,
      height: 0.08,
      depth: 0.3,
    }, scene));
    belt.parent = torsoNode;
    belt.position.set(0, 0.16, 0);
    belt.material = darkMat;

    const buckle = trackMesh(MeshBuilder.CreateBox(`santaBuckle_${uid}`, {
      width: 0.12,
      height: 0.1,
      depth: 0.04,
    }, scene));
    buckle.parent = torsoNode;
    buckle.position.set(0, 0.16, 0.15);
    buckle.material = accentMat;
  } else if (isNutcracker) {
    // Gold shoulder epaulettes + brass chest buttons
    for (const side of [-1, 1]) {
      const epaulette = trackMesh(MeshBuilder.CreateBox(`epaulette_${side}_${uid}`, {
        width: 0.16,
        height: 0.07,
        depth: 0.22,
      }, scene));
      epaulette.parent = torsoNode;
      epaulette.position.set(side * (shoulderWidth * 0.52), 0.46, 0);
      epaulette.material = accentMat;
    }
    for (const by of [0.16, 0.28, 0.38]) {
      const btn = trackMesh(MeshBuilder.CreateSphere(`brassBtn_${by}_${uid}`, {
        diameter: 0.055,
        segments: 8,
      }, scene));
      btn.parent = torsoNode;
      btn.position.set(0, by, 0.15);
      btn.material = accentMat;
    }
  } else if (isYeti) {
    // Broad furry shoulder tufts
    for (const side of [-1, 1]) {
      const shoulder = trackMesh(MeshBuilder.CreateSphere(`yetiShoulder_${side}_${uid}`, {
        diameter: 0.26,
        segments: 10,
      }, scene));
      shoulder.parent = torsoNode;
      shoulder.position.set(side * (shoulderWidth * 0.48), 0.42, 0);
      shoulder.material = primaryMat;
    }
  } else if (isElf) {
    // Pointed festive jester/elf collar
    const collar = trackMesh(MeshBuilder.CreateCylinder(`elfCollar_${uid}`, {
      diameterTop: 0.32,
      diameterBottom: 0.42,
      height: 0.08,
      tessellation: 8,
    }, scene));
    collar.parent = torsoNode;
    collar.position.set(0, 0.45, 0);
    collar.material = secondaryMat;
  } else if (isSnowman) {
    // Cozy blue scarf + coal buttons
    const scarf = trackMesh(MeshBuilder.CreateTorus(`snowScarf_${uid}`, {
      diameter: 0.36,
      thickness: 0.09,
      tessellation: 12,
    }, scene));
    scarf.parent = torsoNode;
    scarf.position.set(0, 0.46, 0);
    scarf.material = secondaryMat;
    for (const by of [0.18, 0.31]) {
      const coal = trackMesh(MeshBuilder.CreateSphere(`snowCoal_${by}_${uid}`, { diameter: 0.06, segments: 8 }, scene));
      coal.parent = torsoNode;
      coal.position.set(0, by, 0.24);
      coal.material = darkMat;
    }
  } else if (isGingerbread) {
    // Icing zig-zag bands + colorful gumdrops
    const icingBand = trackMesh(MeshBuilder.CreateBox(`gingerIcing_${uid}`, {
      width: shoulderWidth + 0.03, height: 0.06, depth: 0.3,
    }, scene));
    icingBand.parent = torsoNode;
    icingBand.position.set(0, 0.14, 0);
    icingBand.material = secondaryMat;
    for (const by of [0.24, 0.36]) {
      const gum = trackMesh(MeshBuilder.CreateSphere(`gumdrop_${by}_${uid}`, { diameter: 0.065, segments: 8 }, scene));
      gum.parent = torsoNode;
      gum.position.set(0, by, 0.15);
      gum.material = accentMat;
    }
  } else if (isCandyCane) {
    // Alternating white peppermint stripes
    for (const by of [0.14, 0.28, 0.4]) {
      const stripe = trackMesh(MeshBuilder.CreateBox(`caneStripe_${by}_${uid}`, {
        width: shoulderWidth + 0.03, height: 0.055, depth: 0.3,
      }, scene));
      stripe.parent = torsoNode;
      stripe.position.set(0, by, 0);
      stripe.material = secondaryMat;
    }
  } else if (isCarol) {
    // Festive fur collar + gold belt
    const carolCollar = trackMesh(MeshBuilder.CreateTorus(`carolCollar_${uid}`, {
      diameter: 0.32, thickness: 0.075, tessellation: 12,
    }, scene));
    carolCollar.parent = torsoNode;
    carolCollar.position.set(0, 0.45, 0.01);
    carolCollar.material = accentMat;
  }

  // Head Node & articulated pom-pom bounce pivot
  const headBaseY = isYeti ? 0.64 : 0.59;
  const headNode = new TransformNode(`driverHead_${uid}`, scene);
  headNode.parent = torsoNode;
  headNode.position.set(0, headBaseY, 0.02);

  const pomPivot = new TransformNode(`driverPomPivot_${uid}`, scene);
  pomPivot.parent = headNode;
  pomPivot.position.set(0, 0.3, -0.08);

  const headSize = isYeti ? 0.34 : 0.28;
  const headMesh = isNutcracker
    ? trackMesh(MeshBuilder.CreateBox(`headBox_${uid}`, {
        width: 0.25,
        height: 0.3,
        depth: 0.25,
      }, scene))
    : trackMesh(MeshBuilder.CreateSphere(`headSphere_${uid}`, {
        diameter: headSize,
        segments: 12,
      }, scene));
  headMesh.parent = headNode;
  headMesh.material = isSnowman ? primaryMat : isGingerbread ? primaryMat : isCandyCane ? primaryMat : isReindeer ? primaryMat : skinMat;

  // Eyes
  for (const side of [-1, 1]) {
    const eye = trackMesh(MeshBuilder.CreateSphere(`eye_${side}_${uid}`, {
      diameter: 0.045,
      segments: 8,
    }, scene));
    eye.parent = headNode;
    eye.position.set(side * 0.06, 0.03, headSize * 0.44);
    eye.material = glowEyeMat;
  }

  // Faction Headgear & Facial Traits
  if (isElf) {
    // Pointy ears
    for (const side of [-1, 1]) {
      const ear = trackMesh(MeshBuilder.CreateCylinder(`elfEar_${side}_${uid}`, {
        diameterTop: 0.01,
        diameterBottom: 0.07,
        height: 0.16,
        tessellation: 6,
      }, scene));
      ear.parent = headNode;
      ear.position.set(side * 0.17, 0.02, -0.02);
      ear.rotation.z = -side * 1.15;
      ear.material = skinMat;
    }
    // Tall swept elf hat + pom-pom bell
    const brim = trackMesh(MeshBuilder.CreateTorus(`elfBrim_${uid}`, {
      diameter: 0.3,
      thickness: 0.06,
      tessellation: 12,
    }, scene));
    brim.parent = headNode;
    brim.position.set(0, 0.1, 0);
    brim.material = secondaryMat;

    const cone = trackMesh(MeshBuilder.CreateCylinder(`elfHat_${uid}`, {
      diameterTop: 0.03,
      diameterBottom: 0.26,
      height: 0.38,
      tessellation: 10,
    }, scene));
    cone.parent = headNode;
    cone.position.set(0, 0.28, -0.05);
    cone.rotation.x = -0.28;
    cone.material = primaryMat;

    const bell = trackMesh(MeshBuilder.CreateSphere(`elfBell_${uid}`, {
      diameter: 0.08,
      segments: 8,
    }, scene));
    bell.parent = pomPivot;
    bell.position.set(0, 0.15, -0.03);
    bell.material = accentMat;
  } else if (isSanta) {
    // Fluffy white beard & mustache
    const beard = trackMesh(MeshBuilder.CreateCylinder(`santaBeard_${uid}`, {
      diameterTop: 0.24,
      diameterBottom: 0.08,
      height: 0.26,
      tessellation: 10,
    }, scene));
    beard.parent = headNode;
    beard.position.set(0, -0.11, 0.09);
    beard.material = secondaryMat;

    const stache = trackMesh(MeshBuilder.CreateBox(`santaStache_${uid}`, {
      width: 0.22,
      height: 0.05,
      depth: 0.07,
    }, scene));
    stache.parent = headNode;
    stache.position.set(0, -0.02, 0.13);
    stache.material = secondaryMat;

    // Fur-trimmed Santa cap + white pom
    const hatBrim = trackMesh(MeshBuilder.CreateTorus(`santaBrim_${uid}`, {
      diameter: 0.3,
      thickness: 0.07,
      tessellation: 12,
    }, scene));
    hatBrim.parent = headNode;
    hatBrim.position.set(0, 0.1, 0);
    hatBrim.material = secondaryMat;

    const cap = trackMesh(MeshBuilder.CreateCylinder(`santaCap_${uid}`, {
      diameterTop: 0.04,
      diameterBottom: 0.27,
      height: 0.3,
      tessellation: 10,
    }, scene));
    cap.parent = headNode;
    cap.position.set(0, 0.23, -0.04);
    cap.rotation.x = -0.35;
    cap.material = primaryMat;

    const pom = trackMesh(MeshBuilder.CreateSphere(`santaPom_${uid}`, {
      diameter: 0.09,
      segments: 8,
    }, scene));
    pom.parent = pomPivot;
    pom.position.set(0, 0.05, -0.03);
    pom.material = secondaryMat;
  } else if (isYeti) {
    // Heavy brow ridge + curved ivory horns
    const brow = trackMesh(MeshBuilder.CreateBox(`yetiBrow_${uid}`, {
      width: 0.28,
      height: 0.07,
      depth: 0.14,
    }, scene));
    brow.parent = headNode;
    brow.position.set(0, 0.08, 0.12);
    brow.material = primaryMat;

    for (const side of [-1, 1]) {
      const hornBase = trackMesh(MeshBuilder.CreateCylinder(`yetiHorn_${side}_${uid}`, {
        diameterTop: 0.02,
        diameterBottom: 0.09,
        height: 0.24,
        tessellation: 8,
      }, scene));
      hornBase.parent = headNode;
      hornBase.position.set(side * 0.16, 0.16, 0);
      hornBase.rotation.z = -side * 0.65;
      hornBase.rotation.x = 0.25;
      hornBase.material = accentMat;
    }
  } else if (isNutcracker) {
    // Crisp rectangular mustache + tall cylindrical shako hat + gold crest
    const jaw = trackMesh(MeshBuilder.CreateBox(`nutJaw_${uid}`, {
      width: 0.16,
      height: 0.08,
      depth: 0.08,
    }, scene));
    jaw.parent = headNode;
    jaw.position.set(0, -0.1, 0.11);
    jaw.material = secondaryMat;

    const shako = trackMesh(MeshBuilder.CreateCylinder(`nutShako_${uid}`, {
      diameterTop: 0.29,
      diameterBottom: 0.25,
      height: 0.32,
      tessellation: 14,
    }, scene));
    shako.parent = headNode;
    shako.position.set(0, 0.24, 0);
    shako.material = darkMat;

    const visor = trackMesh(MeshBuilder.CreateBox(`nutVisor_${uid}`, {
      width: 0.24,
      height: 0.03,
      depth: 0.12,
    }, scene));
    visor.parent = headNode;
    visor.position.set(0, 0.1, 0.13);
    visor.material = accentMat;

    const crest = trackMesh(MeshBuilder.CreateSphere(`nutCrest_${uid}`, {
      diameter: 0.1,
      segments: 8,
    }, scene));
    crest.parent = pomPivot;
    crest.position.set(0, 0.06, 0.2);
    crest.material = accentMat;
  } else if (isReindeer) {
    // Snout + glowing red Rudolph nose + antlers
    const snout = trackMesh(MeshBuilder.CreateSphere(`reindeerSnout_${uid}`, { diameter: 0.14, segments: 8 }, scene));
    snout.parent = headNode;
    snout.position.set(0, -0.02, 0.14);
    snout.material = secondaryMat;

    const redNoseMat = trackMat(new StandardMaterial(`reindeerNoseMat_${uid}`, scene));
    redNoseMat.diffuseColor = new Color3(1, 0.12, 0.18);
    redNoseMat.emissiveColor = new Color3(1.1, 0.18, 0.25);
    const nose = trackMesh(MeshBuilder.CreateSphere(`reindeerNose_${uid}`, { diameter: 0.075, segments: 8 }, scene));
    nose.parent = headNode;
    nose.position.set(0, -0.01, 0.21);
    nose.material = redNoseMat;

    for (const side of [-1, 1]) {
      const antler = trackMesh(MeshBuilder.CreateCylinder(`antler_${side}_${uid}`, {
        diameterTop: 0.025, diameterBottom: 0.055, height: 0.34, tessellation: 6,
      }, scene));
      antler.parent = headNode;
      antler.position.set(side * 0.13, 0.22, -0.02);
      antler.rotation.z = -side * 0.45;
      antler.material = secondaryMat;
    }
  } else if (isSnowman) {
    // Carrot nose + black top hat
    const carrot = trackMesh(MeshBuilder.CreateCylinder(`carrotNose_${uid}`, {
      diameterTop: 0.01, diameterBottom: 0.06, height: 0.18, tessellation: 8,
    }, scene));
    carrot.parent = headNode;
    carrot.position.set(0, 0.0, 0.18);
    carrot.rotation.x = Math.PI / 2;
    carrot.material = accentMat;

    const hatBrim = trackMesh(MeshBuilder.CreateCylinder(`topHatBrim_${uid}`, {
      diameter: 0.36, height: 0.03, tessellation: 12,
    }, scene));
    hatBrim.parent = headNode;
    hatBrim.position.set(0, 0.13, 0);
    hatBrim.material = darkMat;

    const hatCrown = trackMesh(MeshBuilder.CreateCylinder(`topHatCrown_${uid}`, {
      diameter: 0.22, height: 0.24, tessellation: 12,
    }, scene));
    hatCrown.parent = headNode;
    hatCrown.position.set(0, 0.25, 0);
    hatCrown.material = darkMat;
  } else if (isGingerbread) {
    // Frosting eyebrows + frosting swirl cap
    const swirl = trackMesh(MeshBuilder.CreateTorus(`gingerSwirl_${uid}`, {
      diameter: 0.24, thickness: 0.05, tessellation: 12,
    }, scene));
    swirl.parent = headNode;
    swirl.position.set(0, 0.11, 0);
    swirl.material = secondaryMat;
  } else if (isCandyCane) {
    // Hooked candy-cane arch above head
    const caneHook = trackMesh(MeshBuilder.CreateTorus(`caneHook_${uid}`, {
      diameter: 0.22, thickness: 0.065, tessellation: 14,
    }, scene));
    caneHook.parent = headNode;
    caneHook.position.set(0, 0.2, 0);
    caneHook.material = secondaryMat;
  } else if (isCarol) {
    // Blonde hair locks + Santa-lite festive hat
    const hairMat = trackMat(new PBRMaterial(`carolHair_${uid}`, scene));
    hairMat.albedoColor = new Color3(0.96, 0.82, 0.38);
    hairMat.roughness = 0.45;
    for (const side of [-1, 1]) {
      const lock = trackMesh(MeshBuilder.CreateBox(`carolLock_${side}_${uid}`, {
        width: 0.08, height: 0.24, depth: 0.16,
      }, scene));
      lock.parent = headNode;
      lock.position.set(side * 0.13, -0.04, -0.02);
      lock.material = hairMat;
    }
    const hatBrim = trackMesh(MeshBuilder.CreateTorus(`carolBrim_${uid}`, {
      diameter: 0.29, thickness: 0.06, tessellation: 12,
    }, scene));
    hatBrim.parent = headNode;
    hatBrim.position.set(0, 0.1, 0);
    hatBrim.material = accentMat;
    const cap = trackMesh(MeshBuilder.CreateCylinder(`carolCap_${uid}`, {
      diameterTop: 0.04, diameterBottom: 0.25, height: 0.26, tessellation: 10,
    }, scene));
    cap.parent = headNode;
    cap.position.set(0, 0.21, -0.04);
    cap.rotation.x = -0.32;
    cap.material = primaryMat;
  }

  // Animated Steering Arms
  const armOffsetX = shoulderWidth * 0.56;
  const armOffsetY = 0.38;

  const leftArmPivot = new TransformNode(`leftArmPivot_${uid}`, scene);
  leftArmPivot.parent = torsoNode;
  leftArmPivot.position.set(-armOffsetX, armOffsetY, 0.03);

  const rightArmPivot = new TransformNode(`rightArmPivot_${uid}`, scene);
  rightArmPivot.parent = torsoNode;
  rightArmPivot.position.set(armOffsetX, armOffsetY, 0.03);

  for (const [side, pivot] of [[-1, leftArmPivot], [1, rightArmPivot]]) {
    const upperArm = trackMesh(MeshBuilder.CreateCapsule(`arm_${side}_${uid}`, {
      radius: isYeti ? 0.075 : 0.055,
      height: 0.34,
    }, scene));
    upperArm.parent = pivot;
    upperArm.position.set(-side * 0.05, -0.04, 0.16);
    upperArm.rotation.x = Math.PI / 2.25;
    upperArm.rotation.z = side * 0.22;
    upperArm.material = primaryMat;

    const glove = trackMesh(MeshBuilder.CreateSphere(`glove_${side}_${uid}`, {
      diameter: isYeti ? 0.14 : 0.11,
      segments: 8,
    }, scene));
    glove.parent = pivot;
    glove.position.set(-side * 0.09, -0.06, 0.32);
    glove.material = isSanta || isNutcracker ? secondaryMat : darkMat;
  }

  // Festive trailing scarf / cape segments (spring-damped bounce & wind flutter)
  const scarfPivot1 = new TransformNode(`scarfPivot1_${uid}`, scene);
  scarfPivot1.parent = torsoNode;
  scarfPivot1.position.set(0, 0.43, -0.14);

  const scarfSeg1 = trackMesh(MeshBuilder.CreateBox(`scarfSeg1_${uid}`, {
    width: 0.18,
    height: 0.045,
    depth: 0.26,
  }, scene));
  scarfSeg1.parent = scarfPivot1;
  scarfSeg1.position.set(0, -0.02, -0.12);
  scarfSeg1.material = isSanta || isElf || isCarol ? accentMat : secondaryMat;

  const scarfPivot2 = new TransformNode(`scarfPivot2_${uid}`, scene);
  scarfPivot2.parent = scarfPivot1;
  scarfPivot2.position.set(0, -0.03, -0.24);

  const scarfSeg2 = trackMesh(MeshBuilder.CreateBox(`scarfSeg2_${uid}`, {
    width: 0.15,
    height: 0.035,
    depth: 0.24,
  }, scene));
  scarfSeg2.parent = scarfPivot2;
  scarfSeg2.position.set(0, -0.01, -0.11);
  scarfSeg2.material = isSnowman || isYeti ? accentMat : secondaryMat;

  // Compact cockpit steering wheel between hands (properly pivoted around column axis)
  const steerWheelPivot = new TransformNode(`cockpitWheelPivot_${uid}`, scene);
  steerWheelPivot.parent = root;
  steerWheelPivot.position.set(0, 0.32, 0.36);
  steerWheelPivot.rotation.x = Math.PI / 3.2;

  const steerWheel = trackMesh(MeshBuilder.CreateTorus(`cockpitWheel_${uid}`, {
    diameter: 0.26,
    thickness: 0.035,
    tessellation: 14,
  }, scene));
  steerWheel.parent = steerWheelPivot;
  steerWheel.material = darkMat;

  const wheelSpoke = trackMesh(MeshBuilder.CreateBox(`cockpitWheelSpoke_${uid}`, {
    width: 0.22,
    height: 0.022,
    depth: 0.028,
  }, scene));
  wheelSpoke.parent = steerWheel;
  wheelSpoke.material = accentMat;

  const wheelCenter = trackMesh(MeshBuilder.CreateCylinder(`cockpitWheelHub_${uid}`, {
    diameter: 0.065,
    height: 0.04,
    tessellation: 10,
  }, scene));
  wheelCenter.parent = steerWheel;
  wheelCenter.material = darkMat;

  const wheelTopMarker = trackMesh(MeshBuilder.CreateBox(`cockpitWheelMarker_${uid}`, {
    width: 0.03,
    height: 0.042,
    depth: 0.045,
  }, scene));
  wheelTopMarker.parent = steerWheel;
  wheelTopMarker.position.set(0, 0, 0.13);
  wheelTopMarker.material = accentMat;

  let smoothSteer = 0;
  let prevTargetSteer = 0;
  let animTime = 0;
  let prevVelY = 0;
  let wasGrounded = true;
  let pomOffset = 0;
  let pomVel = 0;
  let scarfAngle = -0.35;
  let scarfVel = 0;

  function updateSteering(steerAngle = 0, dt = 1 / 60, vehicleState = null) {
    const safeDt = clamp(dt || 1 / 60, 0.0001, 0.1);
    animTime += safeDt;
    const state = vehicleState || root.parent?.metadata?.vehicleState || null;

    const target = clamp(steerAngle, -0.75, 0.75);
    const steerDelta = (target - prevTargetSteer) / safeDt;
    prevTargetSteer = target;
    smoothSteer = damp(smoothSteer, target, 14, safeDt);

    const speed = Math.abs(state?.forwardSpeedMps ?? state?.speedMps ?? state?.speed ?? 0);
    const speedRatio = clamp(speed / 45, 0, 1);
    const grounded = state?.grounded !== false;
    const velY = state?.velocity?.y ?? 0;
    const boosting = Boolean(
      state?.nitroActive ||
      (state?.miniTurboTimer && state.miniTurboTimer > 0) ||
      (state?.stuntBoostTimer && state.stuntBoostTimer > 0) ||
      (state?.rocketTimer && state.rocketTimer > 0)
    );
    const braking = Boolean(state?.braking || (state?.brake && state.brake > 0.15));

    // Arms push/pull opposite along Z and roll into the turn
    leftArmPivot.rotation.x = -smoothSteer * 0.45;
    rightArmPivot.rotation.x = smoothSteer * 0.45;
    leftArmPivot.rotation.y = smoothSteer * 0.25;
    rightArmPivot.rotation.y = smoothSteer * 0.25;

    // Driver head look-into-turn, torso lean & subtle high-speed vibration
    const vibAmp = speedRatio * 0.0085;
    const vibY = (Math.sin(animTime * 43) * 0.65 + Math.cos(animTime * 67) * 0.35) * vibAmp;
    const vibX = Math.sin(animTime * 53) * vibAmp * 0.5;

    torsoNode.rotation.z = -smoothSteer * (state?.driftActive ? 0.32 : 0.25);
    torsoNode.rotation.x = speedRatio * 0.09 + (boosting ? -0.06 : braking ? 0.1 : 0);
    torsoNode.position.y = vibY;

    headNode.rotation.y = smoothSteer * 0.46;
    headNode.rotation.z = -smoothSteer * 0.14;
    headNode.rotation.x = speedRatio * 0.06 + vibY * 1.4;
    headNode.position.set(vibX, headBaseY + vibY * 0.6, 0.02);

    // Cockpit steering wheel rim rotation around column axis
    steerWheel.rotation.y = smoothSteer * 1.65;

    // Bump & stunt impulse detection for scarf/pom-pom spring physics
    let impulse = 0;
    if (grounded && !wasGrounded && prevVelY < -2.2) {
      impulse += clamp(-prevVelY * 0.32, 0.6, 2.8);
    }
    if (state?.hopTimer && state.hopTimer > 0) {
      impulse += 0.45;
    }
    if (state?.stuntBoostTimer && state.stuntBoostTimer > 0) {
      impulse += 0.35;
    }
    impulse += clamp(Math.abs(steerDelta) * 0.03, 0, 0.35);
    wasGrounded = grounded;
    prevVelY = velY;

    // Damped spring-mass for pom-pom vertical/tilt bounce
    pomVel += (-115 * pomOffset - 11 * pomVel + impulse * 8.5 + (grounded ? 0 : 14)) * safeDt;
    pomOffset = clamp(pomOffset + pomVel * safeDt, -0.06, 0.11);
    pomPivot.position.y = 0.3 + pomOffset;
    pomPivot.rotation.x = clamp(-pomVel * 0.18 - speedRatio * 0.22, -0.45, 0.45);
    pomPivot.rotation.z = clamp(-smoothSteer * 0.32 + Math.sin(animTime * 12) * 0.04, -0.45, 0.45);

    // Damped spring + wind-flutter for festive trailing scarf
    const targetScarfAngle = clamp(-0.48 + speedRatio * 0.45 + (boosting ? 0.14 : 0), -0.65, 0.15);
    const flutter = Math.sin(animTime * (9 + speedRatio * 20)) * (0.04 + speedRatio * 0.16);
    scarfVel += (65 * (targetScarfAngle - scarfAngle) - 8.5 * scarfVel + impulse * 5.0) * safeDt;
    scarfAngle = clamp(scarfAngle + scarfVel * safeDt, -0.95, 0.45);

    scarfPivot1.rotation.x = scarfAngle + flutter;
    scarfPivot1.rotation.y = -smoothSteer * 0.45 + Math.cos(animTime * (7 + speedRatio * 14)) * (0.04 + speedRatio * 0.1);
    scarfPivot2.rotation.x = Math.sin(animTime * (11 + speedRatio * 22) - 1.1) * (0.08 + speedRatio * 0.24) + scarfVel * 0.05;
    scarfPivot2.rotation.y = -smoothSteer * 0.25;
  }

  function setVisible(visible) {
    for (let i = 0; i < meshes.length; i++) {
      meshes[i].isVisible = visible;
    }
  }

  function dispose() {
    for (let i = 0; i < meshes.length; i++) {
      meshes[i].dispose();
    }
    for (let i = 0; i < materials.length; i++) {
      materials[i].dispose();
    }
    pomPivot.dispose();
    scarfPivot2.dispose();
    scarfPivot1.dispose();
    steerWheelPivot.dispose();
    headNode.dispose();
    leftArmPivot.dispose();
    rightArmPivot.dispose();
    torsoNode.dispose();
    root.dispose();
  }

  return {
    root,
    headNode,
    leftArmPivot,
    rightArmPivot,
    updateSteering,
    setVisible,
    dispose,
  };
}
