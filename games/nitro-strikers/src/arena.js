import {
  MeshBuilder,
  StandardMaterial,
  PBRMaterial,
  DynamicTexture,
  Color3,
  Vector3,
  PhysicsAggregate,
  PhysicsShapeType,
} from '../vendor/babylon.js';

export const ARENA = {
  HX: 56,
  HZ: 80,
  H: 34,
  CORNER_R: 18,
  WALL_FILLET: 7.0,
  CEIL_FILLET: 6.5,
  GOAL_HALF_W: 11.2,
  GOAL_H: 9.0,
  GOAL_DEPTH: 10.0,
};

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

/**
 * Analytical signed distance & smooth inward normal for the Hyperion Dome stadium.
 * Used for 60Hz car suspension & smooth wall/ceiling adhesion without triangle-seam snags.
 */
export function sampleStadiumSurface(p) {
  const { HX, HZ, H, CORNER_R, WALL_FILLET, CEIL_FILLET, GOAL_HALF_W, GOAL_H, GOAL_DEPTH } = ARENA;
  const x = p.x;
  const y = p.y;
  const z = p.z;
  const absX = Math.abs(x);
  const absZ = Math.abs(z);

  // Inside recessed goal pocket
  if (absZ >= HZ - 0.15 && absX <= GOAL_HALF_W + 0.5 && y <= GOAL_H + 0.5) {
    const dFloor = y;
    const dCeil = GOAL_H - y;
    const dSide = GOAL_HALF_W - absX;
    const dBack = (HZ + GOAL_DEPTH) - absZ;
    let minD = dFloor;
    let nx = 0, ny = 1, nz = 0;
    if (dCeil < minD) { minD = dCeil; nx = 0; ny = -1; nz = 0; }
    if (dSide < minD) { minD = dSide; nx = x >= 0 ? -1 : 1; ny = 0; nz = 0; }
    if (dBack < minD) { minD = dBack; nx = 0; ny = 0; nz = z >= 0 ? -1 : 1; }
    return { dist: minD, normal: new Vector3(nx, ny, nz), inGoal: true };
  }

  // XZ rounded rectangle signed distance (positive = inside)
  const bx = HX - CORNER_R;
  const bz = HZ - CORNER_R;
  const qx = absX - bx;
  const qz = absZ - bz;

  let dXZ;
  let inX = 0;
  let inZ = 0;
  if (qx > 0 && qz > 0) {
    const len = Math.hypot(qx, qz) || 1;
    dXZ = CORNER_R - len;
    inX = -(x >= 0 ? 1 : -1) * (qx / len);
    inZ = -(z >= 0 ? 1 : -1) * (qz / len);
  } else if (qx > qz) {
    dXZ = HX - absX;
    inX = x >= 0 ? -1 : 1;
    inZ = 0;
  } else {
    const inOpenGoalCorridor = absX < GOAL_HALF_W - 0.15 && y < GOAL_H - 0.15;
    dXZ = inOpenGoalCorridor ? ((HZ + GOAL_DEPTH) - absZ) : (HZ - absZ);
    inX = 0;
    inZ = z >= 0 ? -1 : 1;
  }

  // Floor-to-wall curved fillet (absent across the goal opening)
  const inGoalLane = absX < GOAL_HALF_W + 0.45 && absZ > HZ - WALL_FILLET - 1.0;
  if (!inGoalLane && dXZ < WALL_FILLET && y < WALL_FILLET) {
    const dx = WALL_FILLET - dXZ;
    const dy = WALL_FILLET - y;
    const len = Math.hypot(dx, dy) || 1;
    const nxz = dx / len;
    const ny = dy / len;
    return {
      dist: WALL_FILLET - len,
      normal: new Vector3(inX * nxz, ny, inZ * nxz).normalize(),
      inGoal: false,
    };
  }

  // Wall-to-ceiling curved fillet
  if (dXZ < CEIL_FILLET && y > H - CEIL_FILLET) {
    const dx = CEIL_FILLET - dXZ;
    const dy = y - (H - CEIL_FILLET);
    const len = Math.hypot(dx, dy) || 1;
    const nxz = dx / len;
    const ny = -(dy / len);
    return {
      dist: CEIL_FILLET - len,
      normal: new Vector3(inX * nxz, ny, inZ * nxz).normalize(),
      inGoal: false,
    };
  }

  // Flat floor, vertical wall, or flat ceiling
  const dFloor = y;
  const dCeil = H - y;
  if (dFloor <= dXZ && dFloor <= dCeil) {
    return { dist: dFloor, normal: new Vector3(0, 1, 0), inGoal: false };
  }
  if (dCeil <= dXZ && dCeil < dFloor) {
    return { dist: dCeil, normal: new Vector3(0, -1, 0), inGoal: false };
  }
  return { dist: dXZ, normal: new Vector3(inX, 0, inZ).normalize(), inGoal: false };
}

/**
 * Generates perimeter points + inward normals along one side of the stadium
 * between goal post (GOAL_HALF_W) on one end and (-GOAL_HALF_W) on the other.
 */
function buildHalfPerimeterPoints(sideSign) {
  const { HX, HZ, CORNER_R, GOAL_HALF_W } = ARENA;
  const bx = HX - CORNER_R;
  const bz = HZ - CORNER_R;
  const pts = [];

  const pushPt = (x, z, nx, nz) => {
    pts.push({ x, z, nx, nz });
  };

  // Start at Z = -HZ, X = sideSign * (GOAL_HALF_W + 0.5)
  const gx = sideSign * (GOAL_HALF_W + 0.25);
  const segCorner = 8;

  if (sideSign > 0) {
    // East side: (-HZ, +GW) -> (+X straight) -> (+HZ, +GW)
    pushPt(gx, -HZ, 0, 1);
    pushPt(bx, -HZ, 0, 1);
    for (let i = 1; i <= segCorner; i++) {
      const a = -Math.PI / 2 + (i / segCorner) * (Math.PI / 2);
      const x = bx + Math.cos(a) * CORNER_R;
      const z = -bz + Math.sin(a) * CORNER_R;
      pushPt(x, z, -Math.cos(a), -Math.sin(a));
    }
    pushPt(HX, -bz * 0.5, -1, 0);
    pushPt(HX, 0, -1, 0);
    pushPt(HX, bz * 0.5, -1, 0);
    pushPt(HX, bz, -1, 0);
    for (let i = 1; i <= segCorner; i++) {
      const a = 0 + (i / segCorner) * (Math.PI / 2);
      const x = bx + Math.cos(a) * CORNER_R;
      const z = bz + Math.sin(a) * CORNER_R;
      pushPt(x, z, -Math.cos(a), -Math.sin(a));
    }
    pushPt(gx, HZ, 0, -1);
  } else {
    // West side: (+HZ, -GW) -> (-X straight) -> (-HZ, -GW)
    pushPt(gx, HZ, 0, -1);
    pushPt(-bx, HZ, 0, -1);
    for (let i = 1; i <= segCorner; i++) {
      const a = Math.PI / 2 + (i / segCorner) * (Math.PI / 2);
      const x = -bx + Math.cos(a) * CORNER_R;
      const z = bz + Math.sin(a) * CORNER_R;
      pushPt(x, z, -Math.cos(a), -Math.sin(a));
    }
    pushPt(-HX, bz * 0.5, 1, 0);
    pushPt(-HX, 0, 1, 0);
    pushPt(-HX, -bz * 0.5, 1, 0);
    pushPt(-HX, -bz, 1, 0);
    for (let i = 1; i <= segCorner; i++) {
      const a = Math.PI + (i / segCorner) * (Math.PI / 2);
      const x = -bx + Math.cos(a) * CORNER_R;
      const z = -bz + Math.sin(a) * CORNER_R;
      pushPt(x, z, -Math.cos(a), -Math.sin(a));
    }
    pushPt(gx, -HZ, 0, 1);
  }
  return pts;
}

/**
 * Generates vertical cross-section profile samples (offset inward from outer wall, y, inward normal in profile plane)
 */
function buildWallProfile(includeFloorFillet = true) {
  const { H, WALL_FILLET, CEIL_FILLET, GOAL_H } = ARENA;
  const profile = [];

  if (includeFloorFillet) {
    const segs = 7;
    for (let i = 0; i <= segs; i++) {
      const t = (i / segs) * (Math.PI / 2);
      const d = WALL_FILLET * (1 - Math.sin(t));
      const y = WALL_FILLET * (1 - Math.cos(t));
      profile.push({ d, y, nd: Math.sin(t), ny: Math.cos(t) });
    }
  } else {
    profile.push({ d: 0, y: GOAL_H, nd: 1, ny: 0 });
  }

  // Upper vertical wall midpoint
  const midY = includeFloorFillet ? (WALL_FILLET + (H - CEIL_FILLET)) * 0.5 : (GOAL_H + (H - CEIL_FILLET)) * 0.5;
  profile.push({ d: 0, y: midY, nd: 1, ny: 0 });

  // Ceiling fillet
  const cSegs = 6;
  for (let i = 0; i <= cSegs; i++) {
    const t = (i / cSegs) * (Math.PI / 2);
    const d = CEIL_FILLET * (1 - Math.cos(t));
    const y = H - CEIL_FILLET + CEIL_FILLET * Math.sin(t);
    profile.push({ d, y, nd: Math.cos(t), ny: -Math.sin(t) });
  }

  return profile;
}

function buildLoftedShellMesh(name, perimeterPts, profile, scene) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  const cols = profile.length;

  for (let i = 0; i < perimeterPts.length; i++) {
    const p = perimeterPts[i];
    for (let j = 0; j < cols; j++) {
      const pr = profile[j];
      const wx = p.x + p.nx * pr.d;
      const wz = p.z + p.nz * pr.d;
      const wy = pr.y;
      positions.push(wx, wy, wz);

      const nx = p.nx * pr.nd;
      const ny = pr.ny;
      const nz = p.nz * pr.nd;
      const len = Math.hypot(nx, ny, nz) || 1;
      normals.push(nx / len, ny / len, nz / len);
      uvs.push(i * 0.5, pr.y / 6.0);
    }
  }

  for (let i = 0; i < perimeterPts.length - 1; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, b, c, a, c, d);
    }
  }

  const mesh = MeshBuilder.CreatePlane(name, { size: 1 }, scene);
  mesh.setVerticesData('position', positions);
  mesh.setVerticesData('normal', normals);
  mesh.setVerticesData('uv', uvs);
  mesh.setIndices(indices);
  mesh.refreshBoundingInfo();
  return mesh;
}

function createPitchTexture(scene) {
  const tex = new DynamicTexture('pitchTex', { width: 1024, height: 1024 }, scene, true);
  const ctx = tex.getContext();
  const W = 1024;
  const H = 1024;

  // Base dark synthetic stadium turf with alternating stripes
  for (let i = 0; i < 16; i++) {
    const y = (i / 16) * H;
    ctx.fillStyle = i % 2 === 0 ? '#0d1b2e' : '#102138';
    ctx.fillRect(0, y, W, H / 16 + 1);
  }

  // Subtle team-half atmospheric tinting (top = Solar Z+, bottom = Cobalt Z-)
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(255, 122, 26, 0.16)');
  grad.addColorStop(0.45, 'rgba(15, 23, 42, 0.0)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.0)');
  grad.addColorStop(1, 'rgba(0, 229, 255, 0.16)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle hexagonal tech grid overlay
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= W; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y <= H; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  // Pitch markings
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
  ctx.lineWidth = 5;

  // Center line
  ctx.beginPath();
  ctx.moveTo(40, H / 2);
  ctx.lineTo(W - 40, H / 2);
  ctx.stroke();

  // Center circle
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 132, 0, Math.PI * 2);
  ctx.stroke();

  // Inner neon kickoff ring
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 28, 0, Math.PI * 2);
  ctx.stroke();

  // Penalty boxes
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.55)';
  ctx.lineWidth = 5;
  ctx.strokeRect(W * 0.27, H - 180, W * 0.46, 176);

  ctx.strokeStyle = 'rgba(255, 122, 26, 0.55)';
  ctx.strokeRect(W * 0.27, 4, W * 0.46, 176);

  tex.update();
  return tex;
}

function createWallHexTexture(scene) {
  const tex = new DynamicTexture('wallHexTex', { width: 512, height: 512 }, scene, true);
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, 512, 512);
  ctx.fillStyle = 'rgba(15, 28, 56, 0.35)';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
  ctx.lineWidth = 2;
  const step = 64;
  for (let y = 0; y <= 512; y += step) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }
  for (let x = 0; x <= 512; x += step) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
  }
  tex.hasAlpha = true;
  tex.update();
  return tex;
}

export function createArena(scene, physics) {
  const { HX, HZ, H, GOAL_HALF_W, GOAL_H, GOAL_DEPTH } = ARENA;

  // 1. Visual Pitch Floor
  const floorMat = new PBRMaterial('pitchMat', scene);
  floorMat.albedoTexture = createPitchTexture(scene);
  floorMat.metallic = 0.15;
  floorMat.roughness = 0.55;

  const pitchFloor = MeshBuilder.CreateGround('pitchFloor', { width: HX * 2 + 6, height: (HZ + GOAL_DEPTH) * 2 + 4 }, scene);
  pitchFloor.position.y = 0;
  pitchFloor.material = floorMat;

  // Solid Havok Floor & Ceiling slabs
  const physFloor = MeshBuilder.CreateBox('physFloor', { width: HX * 2 + 12, height: 2, depth: (HZ + GOAL_DEPTH) * 2 + 10 }, scene);
  physFloor.position.y = -1.0;
  physFloor.isVisible = false;
  if (physics?.ok) {
    new PhysicsAggregate(physFloor, PhysicsShapeType.BOX, { mass: 0, friction: 0.08, restitution: 0.02 }, scene);
  }

  const physCeil = MeshBuilder.CreateBox('physCeil', { width: HX * 2 + 12, height: 2, depth: HZ * 2 + 12 }, scene);
  physCeil.position.y = H + 1.0;
  physCeil.isVisible = false;
  if (physics?.ok) {
    new PhysicsAggregate(physCeil, PhysicsShapeType.BOX, { mass: 0, friction: 0.08, restitution: 0.02 }, scene);
  }

  // 2. Curved Stadium Perimeter Walls (East & West halves + above-goal headers)
  const wallMat = new StandardMaterial('wallGlassMat', scene);
  wallMat.diffuseColor = new Color3(0.12, 0.28, 0.48);
  wallMat.emissiveColor = new Color3(0.03, 0.09, 0.18);
  wallMat.alpha = 0.28;
  wallMat.backFaceCulling = false;

  const wallTex = createWallHexTexture(scene);
  wallMat.diffuseTexture = wallTex;

  const fullProfile = buildWallProfile(true);
  const headerProfile = buildWallProfile(false);

  const eastPts = buildHalfPerimeterPoints(1);
  const westPts = buildHalfPerimeterPoints(-1);

  const eastWall = buildLoftedShellMesh('eastCurvedWall', eastPts, fullProfile, scene);
  eastWall.material = wallMat;
  const westWall = buildLoftedShellMesh('westCurvedWall', westPts, fullProfile, scene);
  westWall.material = wallMat;

  // Above-goal end headers
  const northHeaderPts = [
    { x: GOAL_HALF_W + 0.25, z: HZ, nx: 0, nz: -1 },
    { x: -GOAL_HALF_W - 0.25, z: HZ, nx: 0, nz: -1 },
  ];
  const southHeaderPts = [
    { x: -GOAL_HALF_W - 0.25, z: -HZ, nx: 0, nz: 1 },
    { x: GOAL_HALF_W + 0.25, z: -HZ, nx: 0, nz: 1 },
  ];
  const northHeader = buildLoftedShellMesh('northGoalHeader', northHeaderPts, headerProfile, scene);
  northHeader.material = wallMat;
  const southHeader = buildLoftedShellMesh('southGoalHeader', southHeaderPts, headerProfile, scene);
  southHeader.material = wallMat;

  if (physics?.ok) {
    for (const m of [eastWall, westWall, northHeader, southHeader]) {
      new PhysicsAggregate(m, PhysicsShapeType.MESH, { mass: 0, friction: 0.08, restitution: 0.02 }, scene);
    }
  }

  // 3. Recessed Goal Pockets & Rounded Physical Goalposts (Team 0 = Cobalt at Z=-60, Team 1 = Solar at Z=+60)
  const buildGoal = (teamIdx) => {
    const zSign = teamIdx === 0 ? -1 : 1;
    const accent = teamIdx === 0 ? new Color3(0.0, 0.9, 1.0) : new Color3(1.0, 0.48, 0.1);

    const frameMat = new StandardMaterial(`goalFrameMat_${teamIdx}`, scene);
    frameMat.diffuseColor = accent;
    frameMat.emissiveColor = accent.scale(0.85);

    const netMat = new StandardMaterial(`goalNetMat_${teamIdx}`, scene);
    netMat.diffuseColor = accent.scale(0.35);
    netMat.emissiveColor = accent.scale(0.25);
    netMat.alpha = 0.35;
    netMat.backFaceCulling = false;

    const zCenter = zSign * (HZ + GOAL_DEPTH * 0.5);
    const zBack = zSign * (HZ + GOAL_DEPTH);
    const zFront = zSign * HZ;

    // Physical Goal Interior Walls
    const backWall = MeshBuilder.CreateBox(`goalBack_${teamIdx}`, { width: GOAL_HALF_W * 2 + 1.2, height: GOAL_H + 1, depth: 1.0 }, scene);
    backWall.position = new Vector3(0, GOAL_H * 0.5, zBack + zSign * 0.5);
    backWall.material = netMat;

    const leftWall = MeshBuilder.CreateBox(`goalLeft_${teamIdx}`, { width: 1.0, height: GOAL_H + 1, depth: GOAL_DEPTH + 1 }, scene);
    leftWall.position = new Vector3(-GOAL_HALF_W - 0.5, GOAL_H * 0.5, zCenter);
    leftWall.material = netMat;

    const rightWall = MeshBuilder.CreateBox(`goalRight_${teamIdx}`, { width: 1.0, height: GOAL_H + 1, depth: GOAL_DEPTH + 1 }, scene);
    rightWall.position = new Vector3(GOAL_HALF_W + 0.5, GOAL_H * 0.5, zCenter);
    rightWall.material = netMat;

    const roofWall = MeshBuilder.CreateBox(`goalRoof_${teamIdx}`, { width: GOAL_HALF_W * 2 + 1.2, height: 1.0, depth: GOAL_DEPTH + 1 }, scene);
    roofWall.position = new Vector3(0, GOAL_H + 0.5, zCenter);
    roofWall.material = netMat;

    // Rounded Goalposts & Crossbar (physical + neon)
    const postL = MeshBuilder.CreateCylinder(`postL_${teamIdx}`, { diameter: 1.1, height: GOAL_H + 0.5, tessellation: 12 }, scene);
    postL.position = new Vector3(-GOAL_HALF_W - 0.25, GOAL_H * 0.5, zFront);
    postL.material = frameMat;

    const postR = MeshBuilder.CreateCylinder(`postR_${teamIdx}`, { diameter: 1.1, height: GOAL_H + 0.5, tessellation: 12 }, scene);
    postR.position = new Vector3(GOAL_HALF_W + 0.25, GOAL_H * 0.5, zFront);
    postR.material = frameMat;

    const crossbar = MeshBuilder.CreateCylinder(`crossbar_${teamIdx}`, { diameter: 1.1, height: GOAL_HALF_W * 2 + 1.6, tessellation: 12 }, scene);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position = new Vector3(0, GOAL_H + 0.15, zFront);
    crossbar.material = frameMat;

    // Goal-line neon floor strip
    const lineStrip = MeshBuilder.CreateBox(`goalLine_${teamIdx}`, { width: GOAL_HALF_W * 2, height: 0.06, depth: 0.35 }, scene);
    lineStrip.position = new Vector3(0, 0.03, zFront);
    lineStrip.material = frameMat;

    if (physics?.ok) {
      for (const m of [backWall, leftWall, rightWall, roofWall]) {
        new PhysicsAggregate(m, PhysicsShapeType.BOX, { mass: 0, friction: 0.15, restitution: 0.02 }, scene);
      }
      for (const p of [postL, postR, crossbar]) {
        new PhysicsAggregate(p, PhysicsShapeType.CYLINDER, { mass: 0, friction: 0.1, restitution: 0.05 }, scene);
      }
    }
  };
  buildGoal(0);
  buildGoal(1);

  // 4. Exterior Stadium Atmosphere (Neon Rim Rings, Light Pylons, Skyline Towers)
  const rimMatC = new StandardMaterial('rimC', scene);
  rimMatC.emissiveColor = new Color3(0.0, 0.85, 1.0);
  rimMatC.disableLighting = true;

  const rimMatS = new StandardMaterial('rimS', scene);
  rimMatS.emissiveColor = new Color3(1.0, 0.45, 0.08);
  rimMatS.disableLighting = true;

  // Overhead sky truss arches
  for (let i = -3; i <= 3; i++) {
    const z = i * 24;
    const beam = MeshBuilder.CreateBox(`truss_${i}`, { width: HX * 2 + 12, height: 0.9, depth: 1.6 }, scene);
    beam.position = new Vector3(0, H + 3.6, z);
    beam.material = i < 0 ? rimMatC : i > 0 ? rimMatS : rimMatC;
    beam.isPickable = false;
  }

  // Stadium side floodlight pylons outside transparent dome
  const pylonMat = new StandardMaterial('pylonMat', scene);
  pylonMat.diffuseColor = new Color3(0.1, 0.14, 0.24);
  pylonMat.emissiveColor = new Color3(0.08, 0.16, 0.32);

  for (const sx of [-1, 1]) {
    for (const sz of [-56, 0, 56]) {
      const pylon = MeshBuilder.CreateBox(`pylon_${sx}_${sz}`, { width: 2.4, height: H + 8, depth: 3.6 }, scene);
      pylon.position = new Vector3(sx * (HX + 7), (H + 8) * 0.5, sz);
      pylon.material = pylonMat;

      const lightPanel = MeshBuilder.CreateBox(`lightPanel_${sx}_${sz}`, { width: 0.5, height: 6.5, depth: 2.8 }, scene);
      lightPanel.position = new Vector3(sx * (HX + 5.7), H + 1.5, sz);
      lightPanel.material = sz < 0 ? rimMatC : sz > 0 ? rimMatS : rimMatC;
    }
  }

  // 5. 14 Nitro Boost Pads (4 Big 100-Boost Orbs + 10 Small +12 Pads)
  const padMatActive = new StandardMaterial('padActive', scene);
  padMatActive.emissiveColor = new Color3(1.0, 0.72, 0.12);
  padMatActive.diffuseColor = new Color3(1.0, 0.85, 0.3);

  const padMatBig = new StandardMaterial('padBig', scene);
  padMatBig.emissiveColor = new Color3(1.0, 0.58, 0.05);
  padMatBig.diffuseColor = new Color3(1.0, 0.9, 0.4);

  const padMatRing = new StandardMaterial('padRing', scene);
  padMatRing.emissiveColor = new Color3(0.2, 0.3, 0.48);
  padMatRing.diffuseColor = new Color3(0.1, 0.15, 0.25);

  const padCoords = [
    // 6 Big 100-Boost Orbs: corners + midfield sidelines
    { x: -46, z: -67, big: true },
    { x: 46, z: -67, big: true },
    { x: -46, z: 67, big: true },
    { x: 46, z: 67, big: true },
    { x: -50, z: 0, big: true },
    { x: 50, z: 0, big: true },
    // Small +12 pads across both halves
    { x: 0, z: -66, big: false },
    { x: 0, z: 66, big: false },
    { x: -18, z: -58, big: false },
    { x: 18, z: -58, big: false },
    { x: -18, z: 58, big: false },
    { x: 18, z: 58, big: false },
    { x: -32, z: -42, big: false },
    { x: 32, z: -42, big: false },
    { x: -32, z: 42, big: false },
    { x: 32, z: 42, big: false },
    { x: -46, z: -28, big: false },
    { x: 46, z: -28, big: false },
    { x: -46, z: 28, big: false },
    { x: 46, z: 28, big: false },
    { x: 0, z: -24, big: false },
    { x: 0, z: 24, big: false },
    { x: -18, z: 0, big: false },
    { x: 18, z: 0, big: false },
    { x: -32, z: 0, big: false },
    { x: 32, z: 0, big: false },
    { x: -18, z: -24, big: false },
    { x: 18, z: -24, big: false },
    { x: -18, z: 24, big: false },
    { x: 18, z: 24, big: false },
  ];

  const boostPads = padCoords.map((cfg, idx) => {
    const base = MeshBuilder.CreateCylinder(`padBase_${idx}`, {
      diameter: cfg.big ? 3.2 : 2.1,
      height: 0.14,
      tessellation: 16,
    }, scene);
    base.position = new Vector3(cfg.x, 0.07, cfg.z);
    base.material = padMatRing;

    const orb = MeshBuilder.CreateSphere(`padOrb_${idx}`, {
      diameter: cfg.big ? 1.55 : 0.72,
      segments: 10,
    }, scene);
    orb.position = new Vector3(cfg.x, cfg.big ? 1.35 : 0.45, cfg.z);
    orb.material = cfg.big ? padMatBig : padMatActive;

    return {
      x: cfg.x,
      z: cfg.z,
      big: cfg.big,
      amount: cfg.big ? 100 : 12,
      respawnTime: cfg.big ? 10.0 : 4.0,
      radiusSq: cfg.big ? 7.8 : 4.8,
      active: true,
      timer: 0,
      orb,
      base,
    };
  });

  return {
    boostPads,
    resetPads() {
      for (const p of boostPads) {
        p.active = true;
        p.timer = 0;
        p.orb.setEnabled(true);
      }
    },
    updatePads(dt, t) {
      for (const p of boostPads) {
        if (!p.active) {
          p.timer -= dt;
          if (p.timer <= 0) {
            p.active = true;
            p.orb.setEnabled(true);
          }
        } else if (p.big) {
          p.orb.position.y = 1.35 + Math.sin(t * 3.5 + p.x) * 0.22;
        }
      }
    },
  };
}
