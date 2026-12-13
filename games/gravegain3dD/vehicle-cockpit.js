// GraveGain3dD: per-vehicle cockpit interiors + waypoint self-driving.
//
// - cockpitLayoutFor(spec): procedural driver-cabin dimensions from any
//   enclosed vehicle spec (cars, flyers, vans, taxis, police). Micros (bikes,
//   boards, hover) are open rides and return null.
// - buildCockpit(scene, B, spec, opts): builds the interior mesh group
//   (floor, seats, dashboard with live canvas cluster, steering wheel,
//   console, pillars, mirror; flyers get a holo canopy + holo dash).
//   Uses the dual-texture clinic recipe (diffuseTexture + emissiveTexture)
//   so the dash cluster renders in this Babylon fork.
// - updateCockpitDash(iv, data): redraws the cluster (speed, boost,
//   waypoint arrow + distance, AUTO badge). Throttle calls to ~10Hz.
// - disposeCockpit(iv): disposes meshes + canvas texture.
// - cockpitStreamDecision(...): pure streaming planner (build near the
//   player car / within 45m, dispose beyond 150m).
// - setCockpitShellVisible(v, cockpitCam): hides the exterior cabin glass +
//   roof shell while the driver camera sits inside the car.
// - findRouteOnGraph(graph, from, to): Dijkstra over the road graph.
// - followRouteStep(...): pure-pursuit steering/throttle toward a route.
//
// The module is import-free (scene + Babylon namespace are parameters) so
// the layout / routing / pursuit math stays unit-testable in node.

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ---- Cockpit layouts (vehicle-local coords: +Z forward, y up from ground) ----
export function cockpitClassOf(spec) {
  if (!spec || spec.isMicro) return null;
  if (spec.canFly) return 'flyer';
  if (spec.id === 'van') return 'van';
  return 'car';
}

export function cockpitLayoutFor(spec) {
  const cls = cockpitClassOf(spec);
  if (!cls) return null;
  const w = spec.w || 2.3;
  const h = spec.h || 1.2;
  const l = spec.l || 4.8;
  const cabLen = spec.id === 'van' ? l * 0.82 : l * 0.52;
  const cabZ = spec.id === 'van' ? -0.15 : -0.22;
  const floorY = h * 0.42 + 0.08;
  const seatZ = cabZ + cabLen * 0.12;
  const eye = {
    x: -w * 0.20,
    y: floorY + Math.min(1.12, h * 0.72) + 0.10,
    z: seatZ - 0.02,
  };
  return {
    cls,
    floorY,
    seatZ,
    eye,
    wheel: { x: eye.x, y: floorY + 0.60, z: seatZ + 0.34, r: 0.19 },
    dash: { x: eye.x, y: floorY + 0.62, z: seatZ + 0.58, w: w * 0.62, h: 0.30 },
    cluster: { w: 0.42, h: 0.20 },
    seatW: Math.min(0.62, w * 0.30),
    mirror: { x: 0, y: eye.y + 0.28, z: seatZ + 0.72 },
    cabLen,
    cabZ,
  };
}

// ---- Road-graph routing (Dijkstra; graph = { nodes: [{x,z}], adj: [[{to,len}]] }) ----
export function nearestGraphNode(graph, x, z) {
  let best = -1;
  let bestD = Infinity;
  const nodes = graph.nodes || [];
  for (let i = 0; i < nodes.length; i++) {
    const dx = nodes[i].x - x;
    const dz = nodes[i].z - z;
    const d = dx * dx + dz * dz;
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

export function findRouteOnGraph(graph, fromX, fromZ, toX, toZ) {
  const nodes = graph.nodes || [];
  const adj = graph.adj || [];
  if (!nodes.length || !adj.length) return null;
  const start = nearestGraphNode(graph, fromX, fromZ);
  const goal = nearestGraphNode(graph, toX, toZ);
  if (start < 0 || goal < 0) return null;
  if (start === goal) return { nodes: [{ x: toX, z: toZ }], direct: true };
  const dist = new Array(nodes.length).fill(Infinity);
  const prev = new Array(nodes.length).fill(-1);
  const done = new Array(nodes.length).fill(false);
  dist[start] = 0;
  for (;;) {
    let u = -1;
    let ud = Infinity;
    for (let i = 0; i < nodes.length; i++) {
      if (!done[i] && dist[i] < ud) { ud = dist[i]; u = i; }
    }
    if (u < 0 || u === goal) break;
    done[u] = true;
    const links = adj[u] || [];
    for (let k = 0; k < links.length; k++) {
      const link = links[k];
      const nd = ud + (link.len || 0);
      if (nd < dist[link.to]) { dist[link.to] = nd; prev[link.to] = u; }
    }
  }
  if (!Number.isFinite(dist[goal])) return null;
  const path = [];
  let cur = goal;
  while (cur >= 0) { path.push(cur); cur = prev[cur]; }
  path.reverse();
  const pts = path.map((i) => ({ x: nodes[i].x, z: nodes[i].z }));
  pts.push({ x: toX, z: toZ });
  return { nodes: pts, direct: false };
}

// ---- Path pure-pursuit. The route is a road polyline: project onto it,
// then chase a lookahead point walked along the path (hugs road curves
// instead of beelining node-to-node through trees and corners).
// Returns { throttle, steer, arrived }. ----
export function followRouteStep(pos, rotY, speed, route, opts = {}) {
  const pts = route && route.nodes ? route.nodes : [];
  if (!pts.length) return { throttle: 0, steer: 0, arrived: true };
  const maxSpeed = Math.max(6, opts.maxSpeed || 24);
  const cruise = Math.max(4, Math.min(maxSpeed, opts.cruiseSpeed || maxSpeed * 0.55));
  const arriveR = opts.arriveRadius || 8;
  const px = pos.x || 0;
  const pz = pos.z || 0;
  const last = pts[pts.length - 1];
  const endDist = Math.hypot(last.x - px, last.z - pz);
  if (endDist < arriveR) return { throttle: 0, steer: 0, arrived: true };
  if (pts.length === 1) {
    const yawErr0 = wrapAngle(Math.atan2(last.x - px, last.z - pz) - rotY);
    const steer0 = clamp(yawErr0 * 2.2, -1, 1);
    let target0 = cruise * Math.max(0.25, Math.cos(yawErr0));
    target0 = Math.min(target0, Math.max(5, endDist * 0.7));
    let throttle0 = 0;
    if (speed < target0 - 0.5) throttle0 = 1;
    else if (speed > target0 + 6) throttle0 = -0.4;
    return { throttle: throttle0, steer: steer0, arrived: false };
  }
  // Nearest projection on the remaining polyline (monotonic segment index).
  let seg = clamp(route.idx || 0, 0, pts.length - 2);
  let bestT = 0;
  let bestD2 = Infinity;
  let bestSeg = seg;
  for (let i = seg; i < pts.length - 1; i++) {
    const ax = pts[i].x, az = pts[i].z;
    const bx = pts[i + 1].x, bz = pts[i + 1].z;
    const abx = bx - ax, abz = bz - az;
    const len2 = abx * abx + abz * abz;
    let t = 0;
    if (len2 > 1e-9) t = clamp(((px - ax) * abx + (pz - az) * abz) / len2, 0, 1);
    const qx = ax + abx * t, qz = az + abz * t;
    const d2 = (px - qx) * (px - qx) + (pz - qz) * (pz - qz);
    if (d2 < bestD2) { bestD2 = d2; bestT = t; bestSeg = i; }
  }
  route.idx = Math.max(seg, bestSeg);
  // Walk the lookahead distance along the path from the projection.
  let L = Math.max(10, Math.abs(speed) * 0.9);
  let wi = bestSeg;
  let wt = bestT;
  let tx = pts[wi].x + (pts[wi + 1].x - pts[wi].x) * wt;
  let tz = pts[wi].z + (pts[wi + 1].z - pts[wi].z) * wt;
  while (L > 0 && wi < pts.length - 1) {
    const ax = pts[wi].x, az = pts[wi].z;
    const bx = pts[wi + 1].x, bz = pts[wi + 1].z;
    const segLen = Math.hypot(bx - ax, bz - az);
    const remain = segLen * (1 - wt);
    if (remain >= L) {
      const nt = wt + L / (segLen || 1);
      tx = ax + (bx - ax) * nt;
      tz = az + (bz - az) * nt;
      L = 0;
    } else {
      L -= remain;
      wi++;
      wt = 0;
      tx = pts[Math.min(wi, pts.length - 1)].x;
      tz = pts[Math.min(wi, pts.length - 1)].z;
    }
  }
  const yawErr = wrapAngle(Math.atan2(tx - px, tz - pz) - rotY);
  const steer = clamp(yawErr * 2.2, -1, 1);
  const cornerFactor = Math.max(0.25, Math.cos(yawErr));
  let target = cruise * cornerFactor;
  if (endDist < 30) target = Math.min(target, Math.max(5, endDist * 0.7));
  let throttle = 0;
  if (speed < target - 0.5) throttle = 1;
  else if (speed > target + 6) throttle = -0.4;
  return { throttle, steer, arrived: false };
}

// ---- Interior construction ----
function mkStd(B, scene, name, diff, emis) {
  const m = new B.StandardMaterial(name + '-' + Math.random().toString(36).slice(2, 7), scene);
  m.diffuseColor = new B.Color3(diff[0], diff[1], diff[2]);
  m.emissiveColor = new B.Color3(emis[0], emis[1], emis[2]);
  m.specularColor = new B.Color3(0.25, 0.26, 0.3);
  return m;
}

export function buildCockpit(scene, B, spec, opts = {}) {
  const layout = cockpitLayoutFor(spec);
  if (!layout || !B) return null;
  const glow = (spec.glow || [0.2, 0.7, 1.0]).slice(0, 3);
  const accent = opts.accent || glow;
  const root = new B.TransformNode('cockpit-' + spec.id, scene);
  const disposables = [];
  const track = (m) => { disposables.push(m); return m; };
  const plastic = track(mkStd(B, scene, 'ck-plastic', [0.16, 0.18, 0.23], [0.04, 0.045, 0.06]));
  const fabric = track(mkStd(B, scene, 'ck-fabric', [0.26, 0.27, 0.33], [0.06, 0.06, 0.075]));
  const trim = track(mkStd(B, scene, 'ck-trim', [accent[0] * 0.4, accent[1] * 0.4, accent[2] * 0.4], accent));
  trim.backFaceCulling = false;

  const box = (name, w, h, d, mat, x, y, z, rx = 0) => {
    const m = B.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
    m.parent = root;
    m.material = mat;
    m.position.set(x, y, z);
    if (rx) m.rotation.x = rx;
    m.isPickable = false;
    return m;
  };

  const w2 = (spec.w || 2.3) / 2;
  // Floor pan + transmission tunnel
  box('ck-floor', w2 * 2 * 0.92, 0.06, layout.cabLen * 0.95, plastic, 0, layout.floorY - 0.03, layout.cabZ);
  box('ck-tunnel', 0.3, 0.22, layout.cabLen * 0.7, plastic, 0, layout.floorY + 0.08, layout.cabZ - 0.2);
  // Dashboard block + glove trim light strip (kept low so the road reads over it)
  const dashY = layout.dash.y;
  const dashBlockMat = track(mkStd(B, scene, 'ck-dashmat', [0.09, 0.10, 0.13], [0.028, 0.03, 0.038]));
  box('ck-dash', w2 * 2 * 0.9, 0.20, 0.40, dashBlockMat, 0, dashY - 0.05, layout.dash.z + 0.18);
  box('ck-dashpad', w2 * 2 * 0.88, 0.05, 0.30, fabric, 0, dashY + 0.07, layout.dash.z + 0.20);
  box('ck-dashstrip', w2 * 2 * 0.86, 0.035, 0.03, trim, 0, dashY + 0.01, layout.dash.z - 0.02);
  // Seats: driver + passenger buckets, rear bench, headrests
  const seatY = layout.floorY + 0.30;
  for (const sx of [-1, 1]) {
    const px = sx * w2 * 0.48;
    box('ck-seat', layout.seatW, 0.16, 0.55, fabric, px, seatY, layout.seatZ - 0.35);
    const back = box('ck-seatback', layout.seatW, 0.62, 0.16, fabric, px, seatY + 0.36, layout.seatZ - 0.62);
    back.rotation.x = 0.12;
    box('ck-head', 0.24, 0.16, 0.12, fabric, px, seatY + 0.75, layout.seatZ - 0.66);
  }
  box('ck-bench', w2 * 2 * 0.8, 0.18, 0.5, fabric, 0, seatY - 0.04, layout.seatZ - 1.35);
  // Center console + shifter nub
  box('ck-console', 0.26, 0.3, 0.7, plastic, 0, layout.floorY + 0.12, layout.seatZ - 0.15);
  const knob = B.MeshBuilder.CreateSphere('ck-knob', { diameter: 0.09, segments: 8 }, scene);
  knob.parent = root; knob.material = trim;
  knob.position.set(0, layout.floorY + 0.34, layout.seatZ - 0.05);
  knob.isPickable = false;
  // A-pillars + rear-view mirror
  for (const sx of [-1, 1]) {
    const pillar = box('ck-pillar', 0.07, 0.8, 0.07, plastic, sx * w2 * 0.88, dashY + 0.40, layout.dash.z + 0.30);
    pillar.rotation.x = -0.18;
    pillar.rotation.z = sx * -0.12;
  }
  box('ck-mirror', 0.24, 0.07, 0.03, plastic, layout.mirror.x, layout.mirror.y + 0.08, layout.mirror.z);
  const mirrorGlass = box('ck-mirrorglass', 0.22, 0.05, 0.01, trim, layout.mirror.x, layout.mirror.y + 0.08, layout.mirror.z - 0.02);
  mirrorGlass.material = trim;
  // Steering wheel: column + rim + spokes (rim spins with steering input)
  const col = B.MeshBuilder.CreateCylinder('ck-column', { diameter: 0.07, height: 0.4, tessellation: 8 }, scene);
  col.parent = root; col.material = plastic;
  col.position.set(layout.wheel.x, layout.wheel.y - 0.12, layout.wheel.z + 0.14);
  col.rotation.x = 1.05;
  col.isPickable = false;
  const wheelRoot = new B.TransformNode('ck-wheel', scene);
  wheelRoot.parent = root;
  wheelRoot.position.set(layout.wheel.x, layout.wheel.y, layout.wheel.z);
  wheelRoot.rotation.x = -0.42;
  const rim = B.MeshBuilder.CreateTorus('ck-rim', { diameter: layout.wheel.r * 2, thickness: 0.045, tessellation: 20 }, scene);
  rim.parent = wheelRoot; rim.material = plastic; rim.isPickable = false;
  for (let s = 0; s < 3; s++) {
    const spoke = B.MeshBuilder.CreateBox('ck-spoke', { width: 0.05, height: layout.wheel.r * 1.8, depth: 0.03 }, scene);
    spoke.parent = wheelRoot; spoke.material = plastic; spoke.isPickable = false;
    spoke.rotation.z = (s / 3) * Math.PI * 2;
  }
  const hub = B.MeshBuilder.CreateSphere('ck-hub', { diameter: 0.11, segments: 8 }, scene);
  hub.parent = wheelRoot; hub.material = trim; hub.isPickable = false;

  // Live cluster: canvas texture on a tilted plane facing the driver
  const tex = new B.DynamicTexture('ck-cluster-tex', { width: 256, height: 128 }, scene, true);
  const dashMat = new B.StandardMaterial('ck-cluster-mat', scene);
  dashMat.diffuseTexture = tex;
  dashMat.emissiveTexture = tex;
  dashMat.disableLighting = true;
  dashMat.backFaceCulling = false;
  disposables.push(dashMat, tex);
  box('ck-binnacle', 0.30, 0.16, 0.10, plastic, layout.dash.x, layout.dash.y + 0.16, layout.dash.z + 0.02);
  const cluster = B.MeshBuilder.CreatePlane('ck-cluster', { width: 0.62, height: 0.31 }, scene);
  cluster.parent = root;
  cluster.material = dashMat;
  // Tablet-style binnacle on top of the dash, tipped back to face the driver
  // directly so the cluster reads at a glance instead of at a glancing angle.
  cluster.position.set(layout.dash.x, layout.dash.y + 0.30, layout.dash.z + 0.02);
  cluster.rotation.x = 0.62;
  cluster.rotation.y = Math.PI;
  cluster.isPickable = false;

  let flyerHalo = null;
  if (layout.cls === 'flyer') {
    const haloMat = track(mkStd(B, scene, 'ck-halo', [0.05, 0.2, 0.3], [accent[0] * 0.8, accent[1] * 0.8, accent[2] * 0.9]));
    haloMat.alpha = 0.5;
    haloMat.backFaceCulling = false;
    flyerHalo = B.MeshBuilder.CreatePlane('ck-halo', { width: w2 * 2 * 0.95, height: 0.9 }, scene);
    flyerHalo.parent = root;
    flyerHalo.material = haloMat;
    flyerHalo.position.set(0, dashY + 0.55, layout.dash.z + 0.35);
    flyerHalo.rotation.x = -0.25;
    flyerHalo.isPickable = false;
  }

  const iv = {
    root, wheel: wheelRoot, tex, layout, specId: spec.id,
    mats: disposables, cluster, flyerHalo,
    accents: accent.slice(0, 3),
    taxi: !!spec.isTaxi, police: !!spec.isPolice,
    lastDraw: -1,
  };
  drawCockpitDash(iv, { speed: 0, boost: 1, wpAngle: 0, wpDist: 0, autopilot: false, label: spec.name || '' });
  return iv;
}

export function disposeCockpit(iv) {
  if (!iv) return;
  try { iv.root.dispose(); } catch (e) { /* already gone */ }
  if (Array.isArray(iv.mats)) {
    for (const m of iv.mats) { try { m.dispose(); } catch (e) { /* noop */ } }
  }
}

export function drawCockpitDash(iv, data = {}) {
  if (!iv || !iv.tex) return false;
  const ctx = iv.tex.getContext ? iv.tex.getContext() : null;
  if (!ctx) return false;
  const W = 256;
  const H = 128;
  const speed = Math.max(0, Math.round(Math.abs(data.speed || 0) * 3.2));
  const boost = clamp(data.boost == null ? 1 : data.boost, 0, 1);
  const [ar, ag, ab] = iv.accents.map((v) => Math.round(clamp(v, 0, 1) * 255));
  ctx.fillStyle = '#05080f';
  ctx.fillRect(0, 0, W, H);
  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, `rgba(${ar},${ag},${ab},0.10)`);
  grad.addColorStop(0.5, `rgba(${ar},${ag},${ab},0.30)`);
  grad.addColorStop(1, `rgba(${ar},${ag},${ab},0.10)`);
  ctx.fillStyle = grad;
  ctx.fillRect(4, 4, W - 8, H - 8);
  ctx.strokeStyle = `rgb(${ar},${ag},${ab})`;
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, W - 8, H - 8);
  // Speed readout
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 56px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(String(speed), 14, 62);
  ctx.fillStyle = `rgb(${ar},${ag},${ab})`;
  ctx.font = '16px sans-serif';
  ctx.fillText('KM/H', 18, 78);
  // Boost bar
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(16, 88, 120, 12);
  ctx.fillStyle = boost > 0.18 ? `rgb(${ar},${ag},${ab})` : '#ef4444';
  ctx.fillRect(16, 88, Math.round(120 * boost), 12);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px sans-serif';
  ctx.fillText('BOOST', 16, 112);
  // Waypoint compass arrow + distance
  const cx = 196;
  const cy = 52;
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.stroke();
  const ang = data.wpAngle || 0;
  const ax = cx + Math.sin(ang) * 15;
  const ay = cy - Math.cos(ang) * 15;
  ctx.fillStyle = '#f472b6';
  ctx.beginPath();
  ctx.moveTo(ax, ay - 0);
  ctx.lineTo(cx - Math.sin(ang) * 10 - Math.cos(ang) * 6, cy + Math.cos(ang) * 10 - Math.sin(ang) * 6);
  ctx.lineTo(cx - Math.sin(ang) * 10 + Math.cos(ang) * 6, cy + Math.cos(ang) * 10 + Math.sin(ang) * 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  const dist = data.wpDist == null ? '--' : (data.wpDist >= 1000 ? (data.wpDist / 1000).toFixed(1) + 'k' : String(Math.round(data.wpDist)));
  ctx.fillText(dist + 'm', cx, 104);
  // Status tags
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px sans-serif';
  let tagX = 150;
  if (iv.taxi) { ctx.fillStyle = '#facc15'; ctx.fillText('TAXI', tagX, 22); tagX += 44; }
  if (iv.police) { ctx.fillStyle = '#60a5fa'; ctx.fillText('SEC', tagX, 22); tagX += 36; }
  if (data.autopilot) { ctx.fillStyle = '#22d3ee'; ctx.fillText('AUTO', 150, 122); }
  if (typeof iv.tex.update === 'function') iv.tex.update();
  iv.lastDraw = data.t != null ? data.t : iv.lastDraw;
  return true;
}

export function updateCockpitDash(iv, data = {}) {
  if (!iv) return false;
  const t = data.t == null ? 0 : data.t;
  if (t - iv.lastDraw < 0.1) return false;
  return drawCockpitDash(iv, data);
}

export function setCockpitWheel(iv, steer) {
  if (!iv || !iv.wheel) return;
  iv.wheel.rotation.z = clamp(steer || 0, -1, 1) * -1.9;
}

// ---- Streaming planner (pure): which interiors to build / dispose ----
export const COCKPIT_BUILD_DIST_SQ = 45 * 45;
export const COCKPIT_DROP_DIST_SQ = 150 * 150;

export function cockpitStreamDecision(vehicles, playerPos, playerVehicle) {
  const build = [];
  const drop = [];
  const px = playerPos ? playerPos.x || 0 : 0;
  const pz = playerPos ? playerPos.z || 0 : 0;
  for (const v of vehicles || []) {
    if (!v || !v.spec || !v.root) continue;
    if (!cockpitLayoutFor(v.spec)) continue;
    const dx = (v.pos ? v.pos.x : 0) - px;
    const dz = (v.pos ? v.pos.z : 0) - pz;
    const d2 = dx * dx + dz * dz;
    if (v === playerVehicle) {
      if (!v.cockpit) build.push(v);
      continue;
    }
    if (!v.cockpit && d2 <= COCKPIT_BUILD_DIST_SQ) build.push(v);
    else if (v.cockpit && d2 > COCKPIT_DROP_DIST_SQ) drop.push(v);
  }
  return { build, drop };
}

// Cabin/roof stay rendered at all times (ground + flying). Earlier builds hid
// the shell in cockpit cam, which made flyers look half-missing.
const SHELL_NAMES = new Set(['cabin', 'roof']);
export function setCockpitShellVisible(v, visible = true) {
  if (!v || !v.root || typeof v.root.getChildMeshes !== 'function') return false;
  // Always force exterior shell on — ignore requests to hide.
  const show = true;
  void visible;
  if (v._shellHidden === !show && v._shellForced) return true;
  v._shellHidden = false;
  v._shellForced = true;
  let found = false;
  for (const m of v.root.getChildMeshes(false)) {
    if (SHELL_NAMES.has(m.name)) {
      m.setEnabled(show);
      found = true;
    }
  }
  return found;
}

