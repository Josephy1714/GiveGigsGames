// GraveGain3dD: Procedural adult-human proportions + layered mesh helpers.
// Shared by characters.js (buildHumanoid / addHumanDetail) and human-realism.js
// grafts. Pivot contract is locked for Agent-3 animation / IK / ragdoll:
//   hipY 0.85, shoulderY 1.44, legLen 0.84, armLen 0.60, torso mesh scales.
// Visual silhouette is adult (~1.78 m) with gender variants — still box-built.

/** Locked rig pivots — do not change without Agent-3 coordination. */
export const RIG_CONTRACT = Object.freeze({
  hipY: 0.85,
  shoulderY: 1.44,
  torsoY: 1.18,
  headY: 1.72,
  collarY: 1.50,
  legLen: 0.84,
  armLen: 0.60,
  // Gender clinic / legacy torso base scale (male).
  torsoScaleM: Object.freeze([0.56, 0.66, 0.32]),
  torsoScaleF: Object.freeze([0.48, 0.62, 0.30]),
});

/** Adult visual proportions (meters-ish units matching existing avatar). */
export const HUMAN_PROP = Object.freeze({
  // Cranium (less cubic than the old 0.36³ head).
  headW: 0.28,
  headH: 0.30,
  headD: 0.30,
  jawW: 0.22,
  jawH: 0.10,
  jawD: 0.20,
  neckW: 0.12,
  neckH: 0.11,
  neckD: 0.13,
  // Chest / waist / pelvis layering over the animatable torso mesh.
  chestW: 0.50,
  chestH: 0.36,
  chestD: 0.27,
  waistW: 0.40,
  waistH: 0.22,
  waistD: 0.24,
  pelvisW: 0.44,
  pelvisH: 0.14,
  pelvisD: 0.26,
  // Limb cross-sections (thinner than the old 0.18/0.21 boxes).
  armW: 0.145,
  armD: 0.155,
  legW: 0.175,
  legD: 0.195,
  shoulderX: 0.395,
  hipX: 0.145,
  // Footwear / hand extents relative to limb pivots.
  handY: -0.68,
  shoeY: -0.90,
});

const GENDER_MOD = Object.freeze({
  m: Object.freeze({
    shoulderX: 0.42,
    chestW: 0.54,
    waistW: 0.38,
    pelvisW: 0.42,
    headW: 0.29,
    armW: 0.155,
    legW: 0.185,
    torsoScale: RIG_CONTRACT.torsoScaleM,
  }),
  f: Object.freeze({
    shoulderX: 0.36,
    chestW: 0.46,
    waistW: 0.36,
    pelvisW: 0.48,
    headW: 0.27,
    armW: 0.130,
    legW: 0.165,
    torsoScale: RIG_CONTRACT.torsoScaleF,
  }),
});

/**
 * Resolve gender key + merged proportion table.
 * @param {'m'|'f'|'male'|'female'|string|null} gender
 */
export function resolveProps(gender = 'm') {
  const g = gender === 'f' || gender === 'female' || gender === 'trans-woman' ? 'f' : 'm';
  const mod = GENDER_MOD[g];
  return {
    gender: g,
    ...HUMAN_PROP,
    shoulderX: mod.shoulderX,
    chestW: mod.chestW,
    waistW: mod.waistW,
    pelvisW: mod.pelvisW,
    headW: mod.headW,
    armW: mod.armW,
    legW: mod.legW,
    torsoScale: mod.torsoScale,
  };
}

/**
 * Attach a layered adult body under `root` using a caller-supplied boxInst.
 * Returns { torso, head, neck } mesh refs. Limb pivots are created separately
 * so characters.js can keep its mkLimb + articulation contract.
 *
 * @param {object} ctx
 * @param {Function} ctx.boxInst  (mat, parent, x,y,z, w,h,d) => mesh
 * @param {object} ctx.root
 * @param {object} ctx.skinMat
 * @param {object} ctx.jacketMat
 * @param {object|null} ctx.visorMat
 * @param {string|null} ctx.headGear  'cap' | 'hood' | null
 * @param {object} ctx.props  from resolveProps()
 * @param {boolean} [ctx.swim] bare-chest swim mode
 */
export function buildBodyShell(ctx) {
  const {
    boxInst, root, skinMat, jacketMat, visorMat, headGear, props, swim = false,
  } = ctx;
  const C = RIG_CONTRACT;
  const P = props;

  // Soft oval ground contact (slightly longer Z for walking silhouette).
  // Caller still owns the shadow material instance.
  // Torso: single animatable mesh — gender clinic scales this node.
  const [tw, th, td] = P.torsoScale;
  const torso = boxInst(jacketMat, root, 0, C.torsoY, 0, tw, th, td);

  // Waist taper + pelvis shelf — breaks the single-box stack read.
  if (!swim) {
    boxInst(jacketMat, root, 0, C.torsoY - 0.22, 0.01, P.waistW, P.waistH, P.waistD);
    boxInst(jacketMat, root, 0, 0.96, 0, P.pelvisW * 0.92, P.pelvisH, P.pelvisD);
  } else {
    // Swim: thin waist band under trunks handled by addHumanDetail; keep pelvis hint.
    boxInst(jacketMat, root, 0, 1.02, 0, P.pelvisW * 0.88, 0.10, P.pelvisD * 0.92);
  }

  // Soft chest plate (front volume) — sits slightly proud of the torso.
  boxInst(jacketMat, root, 0, C.torsoY + 0.06, 0.12, P.chestW * 0.72, P.chestH * 0.72, 0.06);

  if (visorMat) {
    boxInst(visorMat, root, 0, C.collarY - 0.02, 0, Math.max(tw + 0.04, 0.58), 0.06, td + 0.04);
  }

  // Neck cylinder-ish stack.
  const neck = boxInst(skinMat, root, 0, C.headY - 0.18, 0.01, P.neckW, P.neckH, P.neckD);

  // Cranium + jaw taper (egg silhouette instead of cube).
  const head = boxInst(skinMat, root, 0, C.headY, 0, P.headW, P.headH, P.headD);
  boxInst(skinMat, root, 0, C.headY - 0.14, 0.02, P.jawW, P.jawH, P.jawD);
  // Cheek / temporal plates (subtle width at eye line).
  boxInst(skinMat, root, -P.headW * 0.42, C.headY - 0.02, 0.02, 0.05, 0.12, 0.16);
  boxInst(skinMat, root, P.headW * 0.42, C.headY - 0.02, 0.02, 0.05, 0.12, 0.16);

  if (visorMat) {
    boxInst(visorMat, root, 0, C.headY + 0.02, P.headD * 0.52, P.headW * 0.92, 0.09, 0.05);
  }

  if (headGear === 'cap') {
    boxInst(jacketMat, root, 0, C.headY + 0.20, 0.02, P.headW + 0.10, 0.08, P.headD + 0.08);
    boxInst(jacketMat, root, 0, C.headY + 0.16, P.headD * 0.85, P.headW * 0.95, 0.045, 0.18);
  } else if (headGear === 'hood') {
    boxInst(jacketMat, root, 0, C.headY + 0.04, -0.06, P.headW + 0.16, P.headH + 0.12, P.headD + 0.14);
  }

  return { torso, head, neck };
}

/**
 * Rich anatomy / clothing layers under detailRoot (LOD'd by crowds).
 * Uses the same D() helper signature as characters.addHumanDetail.
 *
 * @param {Function} D  (mat, x,y,z, w,h,d, rx?, ry?, rz?, parent?) => mesh
 * @param {object} rig
 * @param {object} o  addHumanDetail options (+ resolved props)
 * @param {object} mats  { skin, hair, jacket, pants, accent, eyeWhite, pupil, helmet, kitDark, kitBrass }
 */
export function buildDetailLayers(D, rig, o, mats) {
  const C = RIG_CONTRACT;
  const P = o.props || resolveProps(o.gender);
  const {
    skin, hair, jacket, pants, accent, eyeWhite, pupil, helmet, kitDark, kitBrass,
  } = mats;
  const style = o.hairStyle ?? 0;
  const female = P.gender === 'f';

  // ---- Facial structure (jaw / cheek / brow / nose / ears / eyes) ----
  D(skin, 0, C.headY - 0.16, 0.04, P.jawW * 0.95, 0.09, P.jawD * 0.9);
  D(skin, 0, C.headY - 0.20, 0.10, 0.11, 0.055, 0.07); // chin
  D(skin, 0, C.headY - 0.05, 0.14, 0.16, 0.08, 0.06); // midface
  // Cheekbones.
  D(skin, -0.11, C.headY - 0.04, 0.12, 0.08, 0.06, 0.07);
  D(skin, 0.11, C.headY - 0.04, 0.12, 0.08, 0.06, 0.07);
  // Brow ridge.
  D(skin, 0, C.headY + 0.06, 0.13, 0.22, 0.035, 0.05);
  // Nose bridge + tip.
  D(skin, 0, C.headY - 0.02, 0.17, 0.035, 0.08, 0.05);
  D(skin, 0, C.headY - 0.07, 0.185, 0.045, 0.04, 0.04);
  // Ears (slightly cupped).
  D(skin, -P.headW * 0.55, C.headY - 0.02, 0, 0.035, 0.09, 0.06);
  D(skin, P.headW * 0.55, C.headY - 0.02, 0, 0.035, 0.09, 0.06);
  // Lips.
  D(skin, 0, C.headY - 0.145, 0.155, 0.10, 0.025, 0.03);

  for (const s of [-1, 1]) {
    D(eyeWhite, s * 0.075, C.headY + 0.02, 0.155, 0.065, 0.042, 0.02);
    D(pupil, s * 0.075, C.headY + 0.02, 0.168, 0.024, 0.024, 0.01);
  }

  // ---- Hair ----
  if (o.hat) {
    D(hair, 0, C.headY - 0.12, -P.headD * 0.55, 0.26, 0.34, 0.055);
  } else if (style === 3) {
    D(helmet, 0, C.headY + 0.18, 0, P.headW + 0.10, 0.14, P.headD + 0.08);
    D(accent, 0, C.headY + 0.14, P.headD * 0.55, 0.26, 0.04, 0.03);
    D(helmet, 0, C.headY + 0.02, -P.headD * 0.55, P.headW + 0.06, 0.20, 0.05);
  } else {
    D(hair, 0, C.headY + 0.18, -0.01, P.headW + 0.08, 0.09, P.headD + 0.06);
    D(hair, 0, C.headY + 0.08, -P.headD * 0.52, P.headW + 0.06, 0.22, 0.06);
    if (style === 1) {
      D(hair, -0.14, C.headY - 0.08, -0.14, 0.07, 0.40, 0.06);
      D(hair, 0.14, C.headY - 0.08, -0.14, 0.07, 0.40, 0.06);
      D(hair, 0, C.headY - 0.10, -0.16, 0.30, 0.42, 0.055);
    } else if (style === 2) {
      D(hair, 0, C.headY + 0.26, -0.04, 0.13, 0.11, 0.13);
      D(accent, 0, C.headY + 0.255, -0.04, 0.14, 0.025, 0.14);
    }
    D(hair, 0, C.headY + 0.12, P.headD * 0.48, 0.26, 0.045, 0.03); // fringe
  }

  // ---- Layered clothing silhouette ----
  if (!o.swimsuit) {
    // Collar stand + lapel hints.
    D(jacket, 0, C.collarY, 0.02, 0.30, 0.09, 0.28);
    D(accent, 0, C.collarY + 0.04, 0.03, 0.32, 0.018, 0.30);
    // Chest panel + placket.
    D(jacket, 0, C.torsoY + 0.04, 0.145, P.chestW * 0.55, P.chestH * 0.7, 0.035);
    D(accent, 0, C.torsoY + 0.08, 0.165, 0.08, 0.08, 0.012);
    // Belt + buckle.
    D(kitDark(), 0, 0.98, 0, P.pelvisW + 0.04, 0.08, P.pelvisD + 0.02);
    D(kitBrass(), 0, 0.98, P.pelvisD * 0.52, 0.08, 0.045, 0.02);
    // Shoulder epaulettes / pads.
    D(jacket, -P.shoulderX * 0.95, C.shoulderY + 0.04, 0, 0.18, 0.09, 0.24);
    D(jacket, P.shoulderX * 0.95, C.shoulderY + 0.04, 0, 0.18, 0.09, 0.24);
    D(accent, -P.shoulderX * 0.95, C.shoulderY + 0.09, 0, 0.19, 0.018, 0.25);
    D(accent, P.shoulderX * 0.95, C.shoulderY + 0.09, 0, 0.19, 0.018, 0.25);
    // Side panels for jacket volume.
    D(jacket, -P.chestW * 0.48, C.torsoY, 0, 0.05, P.chestH * 0.85, P.chestD * 0.85);
    D(jacket, P.chestW * 0.48, C.torsoY, 0, 0.05, P.chestH * 0.85, P.chestD * 0.85);
  }

  if (!o.swimsuit && o.pack === 'backpack') {
    D(jacket, 0, C.torsoY + 0.02, -0.24, 0.32, 0.42, 0.16);
    D(accent, -0.11, C.torsoY + 0.02, -0.33, 0.045, 0.28, 0.02);
    D(accent, 0.11, C.torsoY + 0.02, -0.33, 0.045, 0.28, 0.02);
    D(pants, 0, C.collarY - 0.08, -0.28, 0.28, 0.09, 0.12);
  } else if (!o.swimsuit && o.pack === 'vest') {
    for (const px of [-0.13, 0, 0.13]) {
      D(kitDark(), px, C.torsoY - 0.04, 0.16, 0.10, 0.13, 0.045);
      D(kitBrass(), px, C.torsoY + 0.01, 0.185, 0.045, 0.018, 0.018);
    }
    D(accent, -0.18, C.torsoY + 0.14, 0.155, 0.055, 0.028, 0.02);
  } else if (o.swimsuit) {
    D(pants, 0, 1.02, 0.02, P.pelvisW + 0.02, 0.09, P.pelvisD + 0.02);
    D(jacket, 0, C.torsoY + 0.12, 0.14, female ? 0.40 : 0.26, female ? 0.15 : 0.07, 0.04);
    if (female) {
      D(accent, 0, C.torsoY + 0.20, 0.155, 0.16, 0.035, 0.025);
      D(skin, 0, C.torsoY + 0.08, 0.13, 0.34, 0.16, 0.08);
    }
  }

  // ---- Limb attachments (follow pivots) ----
  for (const key of ['armL', 'armR']) {
    const pivot = rig[key];
    if (!pivot || o.swimsuit) continue;
    // Upper-arm volume + elbow cuff.
    D(jacket, 0, -0.18, 0, P.armW + 0.02, 0.22, P.armD + 0.02, 0, 0, 0, pivot);
    D(jacket, 0, -0.32, -0.01, P.armW + 0.04, 0.12, P.armD + 0.04, 0, 0, 0, pivot);
  }

  for (const key of ['legL', 'legR']) {
    const pivot = rig[key];
    if (!pivot) continue;
    if (o.swimsuit || o.barefoot) {
      D(pants, 0, -0.10, 0.02, P.legW + 0.03, 0.09, P.legD + 0.04, 0, 0, 0, pivot);
      // Bare foot: sole + toes.
      D(skin, 0, -0.88, 0.04, P.legW * 0.95, 0.06, 0.22, 0, 0, 0, pivot);
      D(skin, 0, -0.90, 0.14, P.legW * 0.85, 0.045, 0.10, 0, 0, 0, pivot);
      continue;
    }
    // Thigh / knee / shin layering + boot.
    D(pants, 0, -0.22, 0.01, P.legW + 0.02, 0.28, P.legD + 0.02, 0, 0, 0, pivot);
    D(pants, 0, -0.46, 0.08, P.legW + 0.04, 0.16, 0.055, 0, 0, 0, pivot);
    D(kitDark(), 0, -0.78, 0.02, P.legW + 0.04, 0.11, 0.28, 0, 0, 0, pivot);
    D(kitDark(), 0, -0.84, 0.14, P.legW + 0.03, 0.07, 0.12, 0, 0, 0, pivot);
    D(accent, 0, -0.72, -0.12, P.legW * 0.9, 0.035, 0.02, 0, 0, 0, pivot);
  }
}

/**
 * Articulated hand on an arm pivot (palm + fingers + thumb).
 * Used by applyArmHandVariant and realism grafts.
 */
export function buildHandDetail(boxInst, pivot, mat, sideSign = 1, props = HUMAN_PROP) {
  const y = props.handY;
  const palm = boxInst(mat, pivot, 0, y, 0.01, 0.15, 0.12, 0.18);
  palm.name = 'glove-var';
  const fingers = boxInst(mat, pivot, 0, y - 0.08, 0.04, 0.14, 0.055, 0.14);
  fingers.name = 'glove-var';
  for (const fx of [-0.05, -0.017, 0.017, 0.05]) {
    const seg = boxInst(mat, pivot, fx, y - 0.10, 0.11, 0.035, 0.05, 0.055);
    seg.name = 'glove-var';
  }
  const thumb = boxInst(mat, pivot, sideSign * 0.085, y - 0.02, 0.07, 0.038, 0.08, 0.045);
  thumb.name = 'glove-var';
  return palm;
}
