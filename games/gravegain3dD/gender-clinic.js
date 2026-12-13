// GraveGain3dD: Playable genders + Sex-Change Clinic (Envoy healthcare covers it — free, anytime)
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import { getHairMaterial } from './human-realism.js';
import { registerTerrainPad } from './city-data.js';

/** World-space radius for [E] interact + findNearestGenderClinic (matches gun shops). */
export const CLINIC_INTERACT_RADIUS = 9;

export const ENVOY_HEALTHCARE_TAG = 'Envoy healthcare covers it — free, anytime.';

export const GENDER_OPTIONS = [
  {
    id: 'male',
    label: 'Male',
    pronouns: 'he/him',
    desc: 'Masculine frame, short crop, broad shoulders.',
    voice: 'am_michael',
  },
  {
    id: 'female',
    label: 'Female',
    pronouns: 'she/her',
    desc: 'Feminine frame, long hair, narrower shoulders.',
    voice: 'af_heart',
  },
  {
    id: 'trans-woman',
    label: 'Trans Woman',
    pronouns: 'she/her',
    desc: 'Same feminine frame & face pool as Female — that is the joke.',
    voice: 'af_bella',
  },
];

/** Plastic surgery / affirmation centers (gender, skin, face). */
export const GENDER_CLINICS = [
  {
    id: 'gc-dupont',
    name: 'DUPONT PLASTIC SURGERY',
    short: 'DUPONT',
    x: -120,
    z: 620,
    rotY: 0,
    district: 'dupont',
  },
  {
    id: 'gc-downtown',
    name: 'PENN QUARTER SURGERY CENTER',
    short: 'PENN QTR',
    x: 240,
    z: 320,
    rotY: Math.PI,
    district: 'downtown',
  },
  {
    id: 'gc-tidal',
    name: 'TIDAL BASIN FACE LAB',
    short: 'TIDAL BASIN',
    x: -108,
    z: -248,
    rotY: Math.PI / 2,
    district: 'tidal',
  },
  {
    id: 'gc-capitol',
    name: 'SPIRE COSMETIC WING',
    short: 'SPIRE',
    x: 680,
    z: 120,
    rotY: -Math.PI / 2,
    district: 'capitol',
  },
];

// Keep clinic doorways on a flat pad.
for (const c of GENDER_CLINICS) registerTerrainPad(c.x, c.z, 20, 16);

/** Per-clinic overlay copy (main.js openClinicMenu — optional accent lines). */
export const GENDER_CLINIC_COPY = {
  'gc-dupont': {
    tagline: 'Dupont Circle — plastic surgery + affirmation suites.',
    accent: '#f472b6',
    plaque: 'Open 24/7 · gender · skin · face kits · ₡0 under envoy plan',
  },
  'gc-downtown': {
    tagline: 'Penn Quarter — federal-adjacent face lab under Article 12.',
    accent: '#67e8f9',
    plaque: 'Metro-Sec cleared · skin tone · animated faces · walk in',
  },
  'gc-tidal': {
    tagline: 'Tidal Basin — blossom med-wing for full face rebuilds.',
    accent: '#a7f3d0',
    plaque: '5 male faces · 5 shared feminine faces · free for envoys',
  },
  'gc-capitol': {
    tagline: 'Spire cosmetic wing — Senate selfie lighting included.',
    accent: '#fde68a',
    plaque: 'Jaw kits · brow morphs · same look for women & trans women',
  },
};

/** Minimap / lore POI stubs (main.js or minimap.js can map these to blips). */
export const GENDER_CLINIC_POIS = GENDER_CLINICS.map((c) => ({
  id: c.id,
  name: c.name,
  x: c.x,
  z: c.z,
  icon: '⚧',
  color: (GENDER_CLINIC_COPY[c.id] || {}).accent || '#f472b6',
  plaque: (GENDER_CLINIC_COPY[c.id] || {}).plaque || ENVOY_HEALTHCARE_TAG,
}));

export function clinicCopyFor(clinicId) {
  return GENDER_CLINIC_COPY[clinicId] || {
    tagline: 'Envoy-licensed affirmation care.',
    accent: '#f472b6',
    plaque: ENVOY_HEALTHCARE_TAG,
  };
}

export function isValidGenderId(id) {
  return GENDER_OPTIONS.some((g) => g.id === id);
}

export function normalizeGenderId(id, fallback = 'male') {
  return isValidGenderId(id) ? id : (isValidGenderId(fallback) ? fallback : 'male');
}

/** Maps playable gender to Kokoro voice id (player-voice-lines.js). */
export function playerVoiceTimbre(genderId) {
  const g = GENDER_OPTIONS.find((x) => x.id === normalizeGenderId(genderId));
  return g?.voice || 'am_michael';
}

export function findNearestGenderClinic(px, pz, radius = CLINIC_INTERACT_RADIUS) {
  let best = null;
  let bestD = radius;
  for (const c of GENDER_CLINICS) {
    const d = Math.hypot(c.x - px, c.z - pz);
    if (d < bestD) { bestD = d; best = c; }
  }
  return best;
}

function mkMat(scene, name, diff, emis, alpha = 1, spec = [0.4, 0.42, 0.45]) {
  const m = new BABYLON.StandardMaterial(name, scene);
  m.diffuseColor = new BABYLON.Color3(...diff);
  m.emissiveColor = new BABYLON.Color3(...emis);
  m.specularColor = new BABYLON.Color3(...spec);
  if (alpha < 1) m.alpha = alpha;
  return m;
}

function clinicSignMaterial(scene, clinicId, accentRgb) {
  const name = 'gc-signmat-' + clinicId;
  if (!BABYLON.DynamicTexture) {
    const m = mkMat(scene, name, accentRgb, accentRgb.map((v) => v * 0.85));
    m.disableLighting = true;
    m.backFaceCulling = false;
    return m;
  }
  const tex = new BABYLON.DynamicTexture(name + '-tex', { width: 512, height: 128 }, scene, true);
  const ctx = tex.getContext();
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, 512, 128);
  const [r, g, b] = accentRgb.map((v) => Math.round(v * 255));
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, `rgba(${r},${g},${b},0.15)`);
  grad.addColorStop(0.5, `rgba(${r},${g},${b},0.55)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0.15)`);
  ctx.fillStyle = grad;
  ctx.fillRect(8, 8, 496, 112);
  ctx.strokeStyle = `rgb(${r},${g},${b})`;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AFFIRMATION CLINIC', 256, 52);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '22px sans-serif';
  ctx.fillText('ENVOY HEALTH · FULL COVERAGE · ₡0', 256, 92);
  tex.update();
  const mat = new BABYLON.StandardMaterial(name, scene);
  mat.diffuseTexture = tex;
  mat.emissiveTexture = tex;
  mat.disableLighting = true;
  mat.backFaceCulling = false;
  mat.useAlphaFromDiffuseTexture = false;
  return mat;
}

function addPrideBand(scene, parent, place, rotY, y) {
  const colors = [
    [1.0, 0.45, 0.7], [1.0, 1.0, 1.0], [0.35, 0.85, 1.0],
    [0.55, 0.95, 0.45], [1.0, 0.95, 0.35], [1.0, 0.55, 0.2],
  ];
  colors.forEach((rgb, i) => {
    const m = mkMat(scene, 'gc-pride-' + i, rgb, rgb.map((v) => v * 0.75));
    m.disableLighting = true;
    const stripe = BABYLON.MeshBuilder.CreateBox('gc-pride', { size: 1 }, scene);
    stripe.material = m;
    stripe.position.copyFrom(place(-5.8 + i * 1.15, y, 6.55));
    stripe.scaling.set(1.0, 0.08, 0.12);
    stripe.rotation.y = rotY;
    stripe.isPickable = false;
    stripe.parent = parent;
  });
}

export function buildGenderClinics(scene, city) {
  const wall = mkMat(scene, 'gc-wall', [0.9, 0.92, 0.95], [0.12, 0.14, 0.16]);
  const trimPink = mkMat(scene, 'gc-pink', [1.0, 0.45, 0.7], [0.9, 0.25, 0.5]);
  const trimCyan = mkMat(scene, 'gc-cyan', [0.25, 0.85, 1.0], [0.15, 0.8, 1.0]);
  const glass = mkMat(scene, 'gc-glass', [0.15, 0.35, 0.5], [0.1, 0.3, 0.45], 0.5);
  const desk = mkMat(scene, 'gc-desk', [0.82, 0.86, 0.9], [0.06, 0.08, 0.1]);
  const floorGlow = mkMat(scene, 'gc-floor', [0.2, 0.9, 0.85], [0.12, 0.75, 0.7]);
  trimPink.disableLighting = true;
  trimCyan.disableLighting = true;
  floorGlow.disableLighting = true;

  const animated = [];
  const clinics = [];

  for (let ci = 0; ci < GENDER_CLINICS.length; ci++) {
    const clinic = GENDER_CLINICS[ci];
    const copy = clinicCopyFor(clinic.id);
    const accent = hexToRgb(copy.accent || '#f472b6');
    const signMat = clinicSignMaterial(scene, clinic.id, accent);

    const root = new BABYLON.TransformNode('clinic-' + clinic.id, scene);
    const cos = Math.cos(clinic.rotY || 0);
    const sin = Math.sin(clinic.rotY || 0);
    const place = (lx, y, lz) => new BABYLON.Vector3(
      clinic.x + lx * cos + lz * sin, y, clinic.z - lx * sin + lz * cos);

    const box = (m, lx, y, lz, w, h, d, collide = false) => {
      const mesh = BABYLON.MeshBuilder.CreateBox('gc-' + clinic.id, { size: 1 }, scene);
      mesh.material = m;
      mesh.position.copyFrom(place(lx, y, lz));
      mesh.scaling.set(w, h, d);
      mesh.rotation.y = clinic.rotY || 0;
      mesh.isPickable = false;
      mesh.freezeWorldMatrix();
      mesh.parent = root;
      if (collide && city?.addOBB) {
        city.addOBB(mesh.position.x, mesh.position.z, w * 0.5, d * 0.5,
          clinic.rotY || 0, y - h * 0.5, y + h * 0.5, { kind: 'clinic' });
      }
      return mesh;
    };

    box(wall, 0, 2.5, -2, 12, 5, 1.2, true);
    box(wall, -6, 2.5, 2, 1.2, 5, 9, true);
    box(wall, 6, 2.5, 2, 1.2, 5, 9, true);
    box(wall, 0, 5.2, 2, 13, 0.7, 10);
    box(glass, 0, 2.2, 6.4, 9, 3.6, 0.3);
    box(trimPink, -3, 4.4, 6.5, 3, 0.3, 0.3);
    box(trimCyan, 0, 4.4, 6.5, 3, 0.3, 0.3);
    box(trimPink, 3, 4.4, 6.5, 3, 0.3, 0.3);
    box(trimCyan, 0, 0.08, 10.2, 7, 0.14, 3.2);
    box(desk, 0, 1.05, 3.8, 5.5, 2.1, 1.2, true);
    box(trimCyan, 0, 2.12, 3.8, 5.6, 0.1, 1.25);

    const crossV = box(trimPink, 0, 6.2, -1.2, 0.7, 2.2, 0.3);
    const crossH = box(trimCyan, 0, 6.2, -1.2, 2.2, 0.7, 0.3);
    void crossV; void crossH;

    box(wall, 0, 7.4, -1.5, 1.0, 3.6, 1.0);
    const sign = BABYLON.MeshBuilder.CreatePlane('gc-sign-' + clinic.id, { width: 11, height: 2.4 }, scene);
    sign.material = signMat;
    sign.position.copyFrom(place(0, 8.8, -1.5));
    sign.rotation.y = clinic.rotY || 0;
    sign.isPickable = false;
    sign.parent = root;

    addPrideBand(scene, root, place, clinic.rotY || 0, 3.55);

    const halo = BABYLON.MeshBuilder.CreateTorus('gc-halo-' + clinic.id,
      { diameter: 5.2, thickness: 0.12, tessellation: 24 }, scene);
    halo.material = floorGlow;
    halo.position.copyFrom(place(0, 0.12, 8.8));
    halo.rotation.x = Math.PI / 2;
    halo.rotation.y = clinic.rotY || 0;
    halo.isPickable = false;
    halo.parent = root;

    animated.push((t) => {
      const pulse = 0.88 + Math.sin(t * 2.5 + ci * 1.3) * 0.1;
      trimPink.emissiveColor.set(0.9, 0.25 + Math.sin(t * 2.5) * 0.08, 0.5);
      floorGlow.emissiveColor.set(0.12 * pulse, 0.75 * pulse, 0.7 * pulse);
      if (signMat.emissiveTexture) signMat.alpha = 0.92 + Math.sin(t * 3 + ci) * 0.06;
    });

    clinics.push({
      data: clinic,
      root,
      counterPos: place(0, 0, 5.8),
      copy,
    });
  }

  return {
    clinics,
    update(t) { for (const fn of animated) fn(t); },
  };
}

function hexToRgb(hex) {
  const h = String(hex || '#f472b6').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  if (Number.isNaN(n)) return [0.96, 0.45, 0.71];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function mkPridePin(scene, layer, mk, x, y, z) {
  const pink = new BABYLON.StandardMaterial('tpin-p-' + layer.name, scene);
  pink.diffuseColor = new BABYLON.Color3(1, 0.45, 0.7);
  pink.emissiveColor = new BABYLON.Color3(0.9, 0.25, 0.5);
  const white = new BABYLON.StandardMaterial('tpin-w-' + layer.name, scene);
  white.diffuseColor = new BABYLON.Color3(1, 1, 1);
  white.emissiveColor = new BABYLON.Color3(0.8, 0.8, 0.85);
  const cyan = new BABYLON.StandardMaterial('tpin-c-' + layer.name, scene);
  cyan.diffuseColor = new BABYLON.Color3(0.35, 0.85, 1);
  cyan.emissiveColor = new BABYLON.Color3(0.2, 0.8, 1);
  mk(pink, x, y, z, 0.1, 0.04, 0.02);
  mk(white, x, y - 0.04, z, 0.1, 0.04, 0.02);
  mk(cyan, x, y - 0.08, z, 0.1, 0.04, 0.02);
}

// Swap feminine/masculine presentation on the box-built avatar without
// touching its rig (armL/armR/legL/torso pivots stay intact for animation).
// Female + trans-woman share the identical feminine frame (unifyFeminine).
export function applyGenderToAvatar(charMgr, genderId, opts = {}) {
  const avatar = charMgr?.playerAvatar;
  const id = normalizeGenderId(genderId);
  if (!avatar?.root) return id;
  const scene = avatar.root.getScene();
  let layer = scene.getTransformNodeByName('avatar-gender-layer');
  if (!layer) {
    layer = new BABYLON.TransformNode('avatar-gender-layer', scene);
    layer.parent = avatar.root;
  }
  for (const child of [...layer.getChildren()]) child.dispose();
  if (!opts.skipHair) {
    try {
      const face = scene.getTransformNodeByName('face-realism');
      if (face) for (const child of [...face.getChildren()]) {
        if (child.name === 'rf-hair') child.dispose();
      }
    } catch (e) { /* headless */ }
  }

  const skin = scene.getMaterialByName('ch-skin');
  const jacket = scene.getMaterialByName('ch-pjacket');
  const mk = (mat, x, y, z, w, h, d) => {
    const m = BABYLON.MeshBuilder.CreateBox('gfea', { size: 1 }, scene);
    m.material = mat || skin;
    m.position.set(x, y, z);
    m.scaling.set(w, h, d);
    m.isPickable = false;
    m.parent = layer;
    m.metadata = { ...(m.metadata || {}), playerCloth: mat === jacket ? 'jacket' : null };
    return m;
  };

  // Feminine pool is shared — no separate trans-woman silhouette or pride pin.
  const feminine = id !== 'male';
  if (!feminine) {
    avatar.torso.scaling.set(0.56, 0.66, 0.32);
    if (!opts.skipHair) {
      const hairMat = (typeof getHairMaterial === 'function' && BABYLON.PBRMaterial)
        ? getHairMaterial(scene, 'noir')
        : new BABYLON.StandardMaterial('gender-hair-m', scene);
      mk(hairMat, 0, 1.93, -0.02, 0.38, 0.12, 0.38);
    }
    mk(jacket, 0, 1.18, 0.17, 0.5, 0.5, 0.06);
  } else {
    avatar.torso.scaling.set(0.48, 0.62, 0.3);
    if (!opts.skipHair) {
      const hairMat = (typeof getHairMaterial === 'function' && BABYLON.PBRMaterial)
        ? getHairMaterial(scene, 'brown')
        : new BABYLON.StandardMaterial('gender-hair-f', scene);
      mk(hairMat, 0, 1.82, -0.22, 0.4, 0.55, 0.16);
      mk(hairMat, -0.22, 1.7, 0.02, 0.1, 0.35, 0.34);
      mk(hairMat, 0.22, 1.7, 0.02, 0.1, 0.35, 0.34);
    }
    mk(skin, 0, 1.28, 0.18, 0.42, 0.22, 0.1);
    mk(jacket, -0.2, 1.32, 0.16, 0.2, 0.16, 0.08);
    mk(jacket, 0.2, 1.32, 0.16, 0.2, 0.16, 0.08);
  }
  avatar.genderId = id;
  void mkPridePin; // kept for optional lore props; not used on feminine unify path
  return id;
}

export function genderLabel(id) {
  return (GENDER_OPTIONS.find((g) => g.id === id) || GENDER_OPTIONS[0]).label;
}

export function genderPronouns(id) {
  return (GENDER_OPTIONS.find((g) => g.id === id) || GENDER_OPTIONS[0]).pronouns;
}

/** HUD [E] prompt — main.js can replace inline string with this. */
export function clinicInteractPrompt(clinic, genderId) {
  if (!clinic) return '';
  const label = genderLabel(genderId);
  return `[E] ${clinic.name} — AFFIRM GENDER (CURRENT: ${label.toUpperCase()}) · FREE`;
}

/** Shop card header HTML for ensureMenuRoot / #ggd-shop-card. */
export function buildClinicMenuHeader(clinic) {
  const copy = clinicCopyFor(clinic?.id);
  const accent = copy.accent || '#f472b6';
  return `<h3 style="margin:0 0 4px;color:${accent}">${clinic?.name || 'AFFIRMATION CLINIC'}</h3>
    <p style="margin:0 0 4px;color:#94a3b8">${ENVOY_HEALTHCARE_TAG}</p>
  <p style="margin:0 0 8px;color:#cbd5e1;font-size:0.9em">${copy.tagline || ''}</p>`;
}

/** Option rows HTML (buttons use data-gender="${id}"). */
export function buildClinicMenuRows(currentGenderId) {
  const curId = normalizeGenderId(currentGenderId);
  return GENDER_OPTIONS.map((g) => {
    const cur = curId === g.id;
    return `<div style="display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid rgba(148,163,184,0.2)">
      <div><strong>${g.label}</strong> <small style="color:#94a3b8">${g.pronouns}</small><br/><small style="color:#94a3b8">${g.desc}</small></div>
      <button data-gender="${g.id}" ${cur ? 'disabled' : ''} style="min-width:110px">${cur ? 'CURRENT' : 'AFFIRM'}</button>
    </div>`;
  }).join('');
}

export function buildClinicMenuHtml(clinic, currentGenderId) {
  return buildClinicMenuHeader(clinic) + buildClinicMenuRows(currentGenderId);
}