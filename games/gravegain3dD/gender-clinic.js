// GraveGain3dD: Playable genders + Sex-Change Clinic (Envoy healthcare covers it — free, anytime)
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import { getHairMaterial } from './human-realism.js';

export const GENDER_OPTIONS = [
  { id: 'male', label: 'Male', pronouns: 'he/him', desc: 'Masculine frame, short crop, broad shoulders.' },
  { id: 'female', label: 'Female', pronouns: 'she/her', desc: 'Feminine frame, long hair, narrower shoulders.' },
  { id: 'trans-woman', label: 'Trans Woman', pronouns: 'she/her', desc: 'Transfeminine — feminine frame, long hair, pride pin.' },
];

export const GENDER_CLINICS = [
  { id: 'gc-dupont', name: 'DUPONT AFFIRMATION CLINIC', x: -120, z: 620, rotY: 0 },
  { id: 'gc-downtown', name: 'PENN QUARTER CARE CENTER', x: 240, z: 320, rotY: Math.PI },
];

export function findNearestGenderClinic(px, pz, radius = 9) {
  let best = null;
  let bestD = radius;
  for (const c of GENDER_CLINICS) {
    const d = Math.hypot(c.x - px, c.z - pz);
    if (d < bestD) { bestD = d; best = c; }
  }
  return best;
}

function mkMat(scene, name, diff, emis, alpha = 1) {
  const m = new BABYLON.StandardMaterial(name, scene);
  m.diffuseColor = new BABYLON.Color3(...diff);
  m.emissiveColor = new BABYLON.Color3(...emis);
  m.specularColor = new BABYLON.Color3(0.4, 0.42, 0.45);
  if (alpha < 1) m.alpha = alpha;
  return m;
}

export function buildGenderClinics(scene, city) {
  const wall = mkMat(scene, 'gc-wall', [0.9, 0.92, 0.95], [0.12, 0.14, 0.16]);
  const trimPink = mkMat(scene, 'gc-pink', [1.0, 0.45, 0.7], [0.9, 0.25, 0.5]);
  const trimCyan = mkMat(scene, 'gc-cyan', [0.25, 0.85, 1.0], [0.15, 0.8, 1.0]);
  const glass = mkMat(scene, 'gc-glass', [0.15, 0.35, 0.5], [0.1, 0.3, 0.45], 0.5);
  trimPink.disableLighting = true;
  trimCyan.disableLighting = true;
  const animated = [];
  for (const clinic of GENDER_CLINICS) {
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
    const crossV = box(trimPink, 0, 6.2, -1.2, 0.7, 2.2, 0.3);
    const crossH = box(trimCyan, 0, 6.2, -1.2, 2.2, 0.7, 0.3);
    void crossV; void crossH;
    animated.push((t) => {
      trimPink.emissiveColor.set(0.9, 0.25 + Math.sin(t * 2.5) * 0.08, 0.5);
    });
  }
  return { update(t) { for (const fn of animated) fn(t); } };
}

// Swap feminine/masculine presentation on the box-built avatar without
// touching its rig (armL/armR/legL/torso pivots stay intact for animation).
export function applyGenderToAvatar(charMgr, genderId) {
  const avatar = charMgr?.playerAvatar;
  if (!avatar?.root) return genderId;
  const scene = avatar.root.getScene();
  let layer = scene.getTransformNodeByName('avatar-gender-layer');
  if (!layer) {
    layer = new BABYLON.TransformNode('avatar-gender-layer', scene);
    layer.parent = avatar.root;
  }
  // Clear previous accessories.
  for (const child of [...layer.getChildren()]) child.dispose();
  // The realism pass grafts default player hair; the gendered style replaces
  // it so the two shells never z-fight.
  try {
    const face = scene.getTransformNodeByName('face-realism');
    if (face) for (const child of [...face.getChildren()]) {
      if (child.name === 'rf-hair') child.dispose();
    }
  } catch (e) { /* headless */ }
  const id = GENDER_OPTIONS.some((g) => g.id === genderId) ? genderId : 'male';
  const skin = scene.getMaterialByName('ch-skin');
  const jacket = scene.getMaterialByName('ch-pjacket');
  const visor = scene.getMaterialByName('ch-pvisor');
  const mk = (mat, x, y, z, w, h, d) => {
    const m = BABYLON.MeshBuilder.CreateBox('gfea', { size: 1 }, scene);
    m.material = mat || skin;
    m.position.set(x, y, z);
    m.scaling.set(w, h, d);
    m.isPickable = false;
    m.parent = layer;
    return m;
  };
  // PBR strand-textured hair shared with the realism pass (falls back to a
  // tuned StandardMaterial only when the vendor bundle lacks PBR support).
  const hairMat = (typeof getHairMaterial === 'function' && BABYLON.PBRMaterial)
    ? getHairMaterial(scene, id === 'male' ? 'noir' : id === 'trans-woman' ? 'pink' : 'brown')
    : new BABYLON.StandardMaterial('gender-hair-' + id, scene);
  if (id === 'male') {
    avatar.torso.scaling.set(0.56, 0.66, 0.32);
    mk(hairMat, 0, 1.93, -0.02, 0.38, 0.12, 0.38); // short crop
    mk(jacket, 0, 1.18, 0.17, 0.5, 0.5, 0.06); // broad chest plate
  } else {
    avatar.torso.scaling.set(0.48, 0.62, 0.3);
    mk(hairMat, 0, 1.82, -0.22, 0.4, 0.55, 0.16); // long hair down back
    mk(hairMat, -0.22, 1.7, 0.02, 0.1, 0.35, 0.34);
    mk(hairMat, 0.22, 1.7, 0.02, 0.1, 0.35, 0.34);
    mk(skin, 0, 1.28, 0.18, 0.42, 0.22, 0.1); // feminine chest shape
    mk(jacket, -0.2, 1.32, 0.16, 0.2, 0.16, 0.08);
    mk(jacket, 0.2, 1.32, 0.16, 0.2, 0.16, 0.08);
    if (id === 'trans-woman') {
      // Small pride pin: pink / white / cyan stack on the collar.
      const pink = new BABYLON.StandardMaterial('tpin-p', scene);
      pink.diffuseColor = new BABYLON.Color3(1, 0.45, 0.7);
      pink.emissiveColor = new BABYLON.Color3(0.9, 0.25, 0.5);
      const white = new BABYLON.StandardMaterial('tpin-w', scene);
      white.diffuseColor = new BABYLON.Color3(1, 1, 1);
      white.emissiveColor = new BABYLON.Color3(0.8, 0.8, 0.85);
      const cyan = new BABYLON.StandardMaterial('tpin-c', scene);
      cyan.diffuseColor = new BABYLON.Color3(0.35, 0.85, 1);
      cyan.emissiveColor = new BABYLON.Color3(0.2, 0.8, 1);
      mk(pink, 0.18, 1.5, 0.17, 0.1, 0.04, 0.02);
      mk(white, 0.18, 1.46, 0.17, 0.1, 0.04, 0.02);
      mk(cyan, 0.18, 1.42, 0.17, 0.1, 0.04, 0.02);
      void visor;
    }
  }
  avatar.genderId = id;
  return id;
}

export function genderLabel(id) {
  return (GENDER_OPTIONS.find((g) => g.id === id) || GENDER_OPTIONS[0]).label;
}

export function genderPronouns(id) {
  return (GENDER_OPTIONS.find((g) => g.id === id) || GENDER_OPTIONS[0]).pronouns;
}
