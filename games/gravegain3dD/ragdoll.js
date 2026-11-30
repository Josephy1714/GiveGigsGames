// GraveGain 3dD — lightweight Verlet ragdoll for humanoid box-rigs.
// Particles: hips, chest, head, handL/R, footL/R. Distance constraints + ground.
// Used after kill so corpses tumble, settle, and react to further shots.
// Agent-3: soft bone sync + energy-linked limp so settle reads less snappy
// without changing hijack throw impulse / API.

const G = 28;
const DAMP = 0.986;
const GROUND_FRICT = 0.78;
const GROUND_REST = 0.18;
const ITERS = 4;

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hypot3(x, y, z) {
  return Math.hypot(x, y, z) || 1e-6;
}

function makeParticle(name, x, y, z, invMass = 1) {
  return { name, x, y, z, px: x, py: y, pz: z, invMass };
}

function constrain(a, b, rest, stiffness = 1) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  const dist = hypot3(dx, dy, dz);
  if (dist < 1e-6) return;
  const diff = (dist - rest) / dist;
  const w = a.invMass + b.invMass;
  if (w <= 0) return;
  const corr = diff * stiffness;
  const ax = dx * corr * (a.invMass / w);
  const ay = dy * corr * (a.invMass / w);
  const az = dz * corr * (a.invMass / w);
  a.x += ax; a.y += ay; a.z += az;
  b.x -= dx * corr * (b.invMass / w);
  b.y -= dy * corr * (b.invMass / w);
  b.z -= dz * corr * (b.invMass / w);
}

/** Build ragdoll from world pose of a standing/falling humanoid. */
export function createRagdoll(entity, dirX = 0, dirZ = -1, force = 12) {
  const pos = entity.pos;
  const yaw = entity.rotY || entity.rig?.root?.rotation?.y || 0;
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  const ox = pos.x;
  const oy = pos.y;
  const oz = pos.z;
  // Local offsets in character space (y up, +z forward).
  const local = (lx, ly, lz) => ({
    x: ox + cos * lx + sin * lz,
    y: oy + ly,
    z: oz - sin * lx + cos * lz,
  });
  const hips = local(0, 0.85, 0);
  const chest = local(0, 1.35, 0.02);
  const head = local(0, 1.72, 0.04);
  const handL = local(-0.55, 1.05, 0.1);
  const handR = local(0.55, 1.05, 0.1);
  const footL = local(-0.16, 0.08, 0.05);
  const footR = local(0.16, 0.08, 0.05);

  const particles = [
    makeParticle('hips', hips.x, hips.y, hips.z, 0.55),
    makeParticle('chest', chest.x, chest.y, chest.z, 0.7),
    makeParticle('head', head.x, head.y, head.z, 1.1),
    makeParticle('handL', handL.x, handL.y, handL.z, 1.35),
    makeParticle('handR', handR.x, handR.y, handR.z, 1.35),
    makeParticle('footL', footL.x, footL.y, footL.z, 1.0),
    makeParticle('footR', footR.x, footR.y, footR.z, 1.0),
  ];
  const by = Object.fromEntries(particles.map((p) => [p.name, p]));
  const constraints = [
    { a: 'hips', b: 'chest', rest: 0.52, k: 1 },
    { a: 'chest', b: 'head', rest: 0.38, k: 1 },
    { a: 'chest', b: 'handL', rest: 0.62, k: 0.95 },
    { a: 'chest', b: 'handR', rest: 0.62, k: 0.95 },
    { a: 'hips', b: 'footL', rest: 0.82, k: 1 },
    { a: 'hips', b: 'footR', rest: 0.82, k: 1 },
    { a: 'handL', b: 'handR', rest: 0.95, k: 0.35 },
    { a: 'footL', b: 'footR', rest: 0.38, k: 0.45 },
    { a: 'hips', b: 'head', rest: 0.9, k: 0.4 },
  ].map((c) => ({ a: by[c.a], b: by[c.b], rest: c.rest, k: c.k }));

  const len = Math.hypot(dirX, dirZ) || 1;
  const nx = dirX / len;
  const nz = dirZ / len;
  // Launch impulse — torso harder, extremities whip.
  for (const p of particles) {
    let mult = 1;
    if (p.name === 'head') mult = 1.35;
    else if (p.name.startsWith('hand')) mult = 1.55;
    else if (p.name.startsWith('foot')) mult = 0.75;
    else if (p.name === 'chest') mult = 1.15;
    const ix = nx * force * mult;
    const iy = force * 0.22 * mult;
    const iz = nz * force * mult;
    p.px = p.x - ix * 0.016;
    p.py = p.y - iy * 0.016;
    p.pz = p.z - iz * 0.016;
  }

  return {
    active: true,
    settled: false,
    settleTimer: 0,
    particles,
    constraints,
    energy: force,
  };
}

export function impulseRagdoll(ragdoll, hitY, dirX, dirZ, force = 10, hitX = null, hitZ = null) {
  if (!ragdoll?.active || !ragdoll.particles?.length) return;
  const len = Math.hypot(dirX, dirZ) || 1;
  const nx = dirX / len;
  const nz = dirZ / len;
  ragdoll.settled = false;
  ragdoll.settleTimer = 0;
  ragdoll.energy = Math.max(ragdoll.energy || 0, force);
  for (const p of ragdoll.particles) {
    // Bias impulse toward particles near the hit height / lateral point.
    const dy = Math.abs(p.y - (hitY ?? p.y));
    const heightW = 1 / (1 + dy * 1.8);
    let lateralW = 1;
    if (hitX != null && hitZ != null) {
      const d = Math.hypot(p.x - hitX, p.z - hitZ);
      lateralW = 1 / (1 + d * 1.2);
    }
    const w = heightW * lateralW * (p.invMass || 1);
    const ix = nx * force * w;
    const iy = (force * 0.18 + Math.max(0, (hitY ?? 1) - 0.6) * 0.4) * w;
    const iz = nz * force * w;
    p.px -= ix * 0.016;
    p.py -= iy * 0.016;
    p.pz -= iz * 0.016;
  }
}

function integrate(p, dt) {
  if (p.invMass <= 0) return;
  const vx = (p.x - p.px) * DAMP;
  const vy = (p.y - p.py) * DAMP;
  const vz = (p.z - p.pz) * DAMP;
  p.px = p.x;
  p.py = p.y;
  p.pz = p.z;
  p.x += vx;
  p.y += vy - G * dt * dt;
  p.z += vz;
}

function collideGround(p, floorY) {
  const minY = floorY + (p.name?.startsWith('foot') ? 0.05 : p.name === 'head' ? 0.12 : 0.08);
  if (p.y < minY) {
    const vy = p.y - p.py;
    p.y = minY;
    // Soft restitution so limbs don't stick instantly; feet bounce less than hands.
    const rest = p.name?.startsWith('foot') ? GROUND_REST * 0.45 : GROUND_REST;
    if (vy < 0) p.py = p.y + vy * rest;
    p.px = p.x - (p.x - p.px) * GROUND_FRICT;
    p.pz = p.z - (p.z - p.pz) * GROUND_FRICT;
  }
}

function kinetic(ragdoll) {
  let e = 0;
  for (const p of ragdoll.particles) {
    const vx = p.x - p.px;
    const vy = p.y - p.py;
    const vz = p.z - p.pz;
    e += vx * vx + vy * vy + vz * vz;
  }
  return e;
}

/** Approximate the hood, cabin and trunk as a moving support surface. */
export function vehicleRagdollSurface(vehicle) {
  const { spec, pos, rotY } = vehicle;
  if (spec.isMicro) return () => -Infinity;
  const cos = Math.cos(rotY), sin = Math.sin(rotY);
  const halfLength = spec.l * 0.5;
  const halfWidth = spec.w * 0.5;
  const cabinHalfLength = spec.l * (spec.id === 'van' ? 0.41 : 0.26);
  const cabinCenter = spec.id === 'van' ? -0.15 : -0.22;
  return (x, z) => {
    const dx = x - pos.x, dz = z - pos.z;
    const side = Math.abs(dx * cos - dz * sin);
    const front = Math.abs(dx * sin + dz * cos);
    if (side > halfWidth || front > halfLength) return -Infinity;
    const cabinDistance = Math.abs(dx * sin + dz * cos - cabinCenter);
    const roof = Math.max(0, 1 - Math.max(0, cabinDistance - cabinHalfLength) / 0.7);
    const cabinWidth = Math.max(0, 1 - Math.max(0, side - halfWidth * 0.8) / (halfWidth * 0.2));
    return pos.y + spec.h * (0.68 + 0.5 * roof * cabinWidth);
  };
}

/** Step physics; syncs entity.pos + bone rotations. getFloor(x,z,y) -> surface y. */
export function updateRagdoll(entity, dt, getFloor) {
  const rag = entity.ragdoll;
  if (!rag?.active) return true;
  const step = Math.min(0.033, Math.max(0.008, dt || 0.016));
  for (const p of rag.particles) integrate(p, step);
  for (let i = 0; i < ITERS; i += 1) {
    for (const c of rag.constraints) constrain(c.a, c.b, c.rest, c.k);
    for (const p of rag.particles) {
      const floor = typeof getFloor === 'function'
        ? getFloor(p.x, p.z, p.y)
        : (entity.pos?.y ?? 0.12) - 0.12;
      collideGround(p, floor);
    }
  }

  const hips = rag.particles.find((p) => p.name === 'hips');
  const chest = rag.particles.find((p) => p.name === 'chest');
  const head = rag.particles.find((p) => p.name === 'head');
  const handL = rag.particles.find((p) => p.name === 'handL');
  const handR = rag.particles.find((p) => p.name === 'handR');
  const footL = rag.particles.find((p) => p.name === 'footL');
  const footR = rag.particles.find((p) => p.name === 'footR');
  if (!hips || !chest) return false;

  entity.pos.x = hips.x;
  entity.pos.z = hips.z;
  entity.pos.y = Math.min(hips.y, footL?.y ?? hips.y, footR?.y ?? hips.y) - 0.05;

  const dx = chest.x - hips.x;
  const dz = chest.z - hips.z;
  const yaw = Math.atan2(dx, dz);
  entity.rotY = yaw;

  const rig = entity.rig;
  if (rig?.root) {
    rig.root.position.x = hips.x;
    rig.root.position.z = hips.z;
    rig.root.rotation.y = yaw;
    // As the spine tips over, the root and hips approach the same height.
    const pitch = Math.atan2(Math.hypot(dx, dz), chest.y - hips.y);
    rig.root.rotation.x = pitch;
    rig.root.position.y = hips.y - 0.75 * Math.max(0, Math.cos(pitch));
    rig.root.rotation.z *= 0.85;
  }

  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  // Soft sync weight rises as kinetic energy drops (less twitch near settle).
  const ePrev = rag.energy ?? 1;
  const syncK = Math.min(0.85, 0.28 + (1 / (1 + ePrev * 40)) * 0.55);
  const aimBone = (bone, from, to, sideSign = 0) => {
    if (!bone || !from || !to) return;
    const bx = to.x - from.x;
    const by = to.y - from.y;
    const bz = to.z - from.z;
    const localX = cosYaw * bx + sinYaw * bz;
    const localZ = -sinYaw * bx + cosYaw * bz;
    const tx = Math.atan2(localZ, -by) - Math.PI / 2;
    const tz = sideSign * Math.atan2(localX, Math.hypot(localZ, by));
    bone.rotation.x = lerp(bone.rotation.x, tx, syncK);
    bone.rotation.z = lerp(bone.rotation.z, tz, syncK);
    bone.rotation.y = lerp(bone.rotation.y, 0, syncK);
  };

  if (rig?.torso && chest) {
    const bx = chest.x - hips.x;
    const by = chest.y - hips.y;
    const bz = chest.z - hips.z;
    const localZ = -sinYaw * bx + cosYaw * bz;
    rig.torso.rotation.x = lerp(rig.torso.rotation.x, Math.atan2(localZ, by) * 0.35, syncK);
    rig.torso.rotation.z = lerp(rig.torso.rotation.z, Math.atan2(cosYaw * bx + sinYaw * bz, by) * 0.45, syncK);
  }
  aimBone(rig?.armL, chest, handL, -1);
  aimBone(rig?.armR, chest, handR, 1);
  aimBone(rig?.legL, hips, footL, -0.4);
  aimBone(rig?.legR, hips, footR, 0.4);

  // Energy-linked limp: high energy → slightly straighter mid-air; settle → folded.
  const limp = Math.min(1, 1 / (1 + ePrev * 25));
  const elbowLimp = lerp(-0.55, -1.05, limp);
  const kneeLimp = lerp(-0.65, -1.2, limp);
  if (rig?.elbowL) rig.elbowL.rotation.x = lerp(rig.elbowL.rotation.x, elbowLimp, syncK * 0.8);
  if (rig?.elbowR) rig.elbowR.rotation.x = lerp(rig.elbowR.rotation.x, elbowLimp, syncK * 0.8);
  if (rig?.kneeL) rig.kneeL.rotation.x = lerp(rig.kneeL.rotation.x, kneeLimp, syncK * 0.8);
  if (rig?.kneeR) rig.kneeR.rotation.x = lerp(rig.kneeR.rotation.x, kneeLimp, syncK * 0.8);
  if (rig?.footL) {
    try { softFoot(rig.footL, limp, syncK); } catch { /* no feet */ }
  }
  if (rig?.footR) {
    try { softFoot(rig.footR, limp, syncK); } catch { /* no feet */ }
  }

  // Optional head nod from chest→head.
  if (head && (rig?.face?.layer || rig?.head)) {
    try {
      const hx = head.x - chest.x;
      const hy = head.y - chest.y;
      const hz = head.z - chest.z;
      const nod = Math.atan2(-Math.hypot(hx, hz), hy) * 0.5;
      const hNode = rig.head || rig.face.layer;
      hNode.rotation.x = lerp(hNode.rotation.x || 0, nod, syncK * 0.7);
    } catch { /* no face */ }
  }

  const e = kinetic(rag);
  rag.energy = e;
  // Slightly longer settle window so micro-jitter drains before freeze.
  if (e < 0.00028) {
    rag.settleTimer += step;
    if (rag.settleTimer > 0.65) rag.settled = true;
  } else {
    rag.settleTimer = 0;
    rag.settled = false;
  }
  return rag.settled;
}

function softFoot(foot, limp, k) {
  if (!foot?.rotation) return;
  foot.rotation.x = lerp(foot.rotation.x, 0.2 * limp, k * 0.6);
}

export function clearRagdoll(entity) {
  if (!entity) return;
  entity.ragdoll = null;
  if (entity.rig?.root) {
    entity.rig.root.rotation.x = 0;
    entity.rig.root.rotation.z = 0;
  }
}

export function startEntityRagdoll(entity, dirX, dirZ, force = 14) {
  entity.ragdoll = createRagdoll(entity, dirX, dirZ, force);
  return entity.ragdoll;
}

/**
 * Hijack throw: after charMgr.ejectDriver places the victim at the door,
 * start a ragdoll with an outward impulse. Sets state='down' so characters.js
 * will step the Verlet body via stepRagdollPhysics (no characters.js edit).
 * Call finishHijackRagdoll once settled / cinematic moves on.
 */
export function applyHijackThrowRagdoll(entity, vehicle, force = 16) {
  if (!entity?.pos || !entity.rig) return null;
  let dirX = 1;
  let dirZ = 0;
  if (vehicle?.pos) {
    // Outward from cabin through the driver door (vehicle left = -right).
    const cos = Math.cos(vehicle.rotY || 0);
    const sin = Math.sin(vehicle.rotY || 0);
    dirX = -cos;
    dirZ = sin;
    // Bias slightly rearward so they clear the A-pillar.
    dirX += -sin * 0.35;
    dirZ += -cos * 0.35;
    const len = Math.hypot(dirX, dirZ) || 1;
    dirX /= len;
    dirZ /= len;
  }
  entity.state = 'down';
  entity.respawnTimer = Math.max(entity.respawnTimer || 0, 18);
  entity.corpseTimer = Math.max(entity.corpseTimer || 0, 10);
  entity.knockX = dirX * force * 0.4;
  entity.knockZ = dirZ * force * 0.4;
  entity.flinchTimer = 0.2;
  try { entity.rig.root.setEnabled(true); } catch { /* headless */ }
  const rag = startEntityRagdoll(entity, dirX, dirZ, force);
  if (rag && vehicle) rag.impactVehicle = vehicle;
  entity._hijackRagdoll = true;
  return rag;
}

/** Clear hijack ragdoll and restore a cowering / fleeing civilian. */
export function finishHijackRagdoll(entity, nextState = 'cower', timer = 6) {
  if (!entity) return;
  clearRagdoll(entity);
  entity._hijackRagdoll = false;
  entity.respawnTimer = 0;
  entity.corpseTimer = 0;
  entity.flinchTimer = 0;
  entity.knockX = 0;
  entity.knockZ = 0;
  if (entity.rig?.root) {
    entity.rig.root.rotation.x = 0;
    entity.rig.root.rotation.z = 0;
    try { entity.rig.root.setEnabled(true); } catch { /* ok */ }
  }
  if (entity.rig?.anim) {
    entity.rig.anim.deathT = -1;
    entity.rig.anim.dead = false;
    entity.rig.anim.mood = nextState === 'flee' ? 'fear' : 'fear';
  }
  entity.state = nextState || 'cower';
  entity.timer = timer;
  entity.hp = Math.max(entity.hp || 0, 20);
}
