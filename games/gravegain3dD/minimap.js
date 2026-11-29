// GraveGain3dD: GTA-Style 2D Minimap Radar & Full Interactive Washington, D.C. Map
import { ROADS, LANDMARKS, GARAGES, KIOSKS, WORLD_BOUNDS, buildRoadGraph } from './city-data.js';

const DISTRICT_LABELS = [
  { name: 'NATIONAL MALL', x: -68, z: 22 },
  { name: 'K STREET', x: 18, z: 162 },
  { name: 'GEORGETOWN', x: -168, z: 118 },
  { name: 'CAPITOL HILL', x: 172, z: 48 },
  { name: 'TIDAL BASIN', x: -46, z: -54 },
  { name: 'NEO-PENTAGON', x: -142, z: -168 },
  { name: 'PAD 420', x: 158, z: -194 }
];

function projectOntoRoad(nodes, point) {
  let closest = null;
  let bestDistance = Infinity;
  for (const a of nodes) {
    for (const id of a.neighbors) {
      if (id <= a.id) continue;
      const b = nodes[id];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const lengthSquared = dx * dx + dz * dz;
      if (lengthSquared === 0) continue;
      const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.z - a.z) * dz) / lengthSquared));
      const x = a.x + dx * t;
      const z = a.z + dz * t;
      const distance = Math.hypot(point.x - x, point.z - z);
      if (distance < bestDistance) {
        bestDistance = distance;
        closest = { x, z, a: a.id, b: id, t, length: Math.sqrt(lengthSquared) };
      }
    }
  }
  return closest;
}

export function findRoadRoute(nodes, start, destination) {
  const from = projectOntoRoad(nodes, start);
  const to = projectOntoRoad(nodes, destination);
  if (!from || !to) return null;
  if (from.a === to.a && from.b === to.b) return [start, from, to, destination];

  const distances = new Float64Array(nodes.length).fill(Infinity);
  const previous = new Int32Array(nodes.length).fill(-1);
  const visited = new Uint8Array(nodes.length);
  distances[from.a] = from.t * from.length;
  distances[from.b] = (1 - from.t) * from.length;

  let bestEnd = -1;
  let bestCost = Infinity;
  for (;;) {
    let id = -1;
    let cost = bestCost;
    for (let i = 0; i < nodes.length; i++) {
      if (!visited[i] && distances[i] < cost) {
        id = i;
        cost = distances[i];
      }
    }
    if (id === -1) break;
    visited[id] = 1;
    const node = nodes[id];
    if (id === to.a || id === to.b) {
      const total = cost + (id === to.a ? to.t : 1 - to.t) * to.length;
      if (total < bestCost) {
        bestCost = total;
        bestEnd = id;
      }
    }
    for (const next of node.neighbors) {
      if (visited[next]) continue;
      const neighbor = nodes[next];
      const distance = cost + Math.hypot(neighbor.x - node.x, neighbor.z - node.z);
      if (distance < distances[next]) {
        distances[next] = distance;
        previous[next] = id;
      }
    }
  }

  if (bestEnd === -1) return null;
  const route = [destination, to];
  for (let id = bestEnd; id !== -1; id = previous[id]) route.push(nodes[id]);
  route.push(from, start);
  return route.reverse();
}

export function getRoadInstruction(route) {
  if (!route || route.length < 4) return null;
  const road = [route[1]];
  for (const point of route.slice(2, -1)) {
    const previous = road[road.length - 1];
    if (Math.hypot(point.x - previous.x, point.z - previous.z) > 0.2) road.push(point);
  }

  let distance = Math.hypot(road[0].x - route[0].x, road[0].z - route[0].z);
  for (let i = 1; i < road.length; i++) {
    const dx = road[i].x - road[i - 1].x;
    const dz = road[i].z - road[i - 1].z;
    distance += Math.hypot(dx, dz);
    if (i === road.length - 1) break;
    const nextX = road[i + 1].x - road[i].x;
    const nextZ = road[i + 1].z - road[i].z;
    const angle = Math.atan2(dz * nextX - dx * nextZ, dx * nextX + dz * nextZ);
    if (Math.abs(angle) >= Math.PI * 0.18) {
      return { action: angle > 0 ? 'Turn right' : 'Turn left', distance };
    }
  }

  const last = road[road.length - 1];
  const destination = route[route.length - 1];
  distance += Math.hypot(last.x - destination.x, last.z - destination.z);
  return { action: 'Destination ahead', distance };
}

export function createMinimap(miniCanvas, fullCanvas) {
  const mctx = miniCanvas.getContext('2d');
  const fctx = fullCanvas ? fullCanvas.getContext('2d') : null;

  const roadNodes = buildRoadGraph();

  function drawGpsLine(ctx, points, color, dash, dashOffset, lineWidth) {
    ctx.save();
    ctx.strokeStyle = color || '#facc15';
    ctx.lineWidth = lineWidth;
    ctx.globalAlpha = 0.88;
    ctx.setLineDash(dash);
    ctx.lineDashOffset = dashOffset;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.lineJoin = 'round';
    ctx.moveTo(points[0].x, points[0].y);
    for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
    if (!dash.length) {
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = lineWidth + 2;
      ctx.stroke();
      ctx.strokeStyle = color || '#facc15';
      ctx.lineWidth = lineWidth;
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawWaypointRoute(ctx, state, toScreen, directEnd, dash, speed, width) {
    const route = state.playerVehicle && !state.playerVehicle.spec.canFly
      ? findRoadRoute(roadNodes, state.playerPos, state.waypoint)
      : null;
    const points = route
      ? route.map(point => toScreen(point.x, point.z))
      : [toScreen(state.playerPos.x, state.playerPos.z), directEnd];
    drawGpsLine(ctx, points, state.waypoint.color, route ? [] : dash, -(state.time || 0) * speed, width);
    return route;
  }

  function drawDrones(ctx, drones, toScreen, time, maxW, maxH, baseRadius = 4.6) {
    if (!Array.isArray(drones) || drones.length === 0) return;
    const t = time || 0;
    const pulse = 0.5 + 0.5 * Math.sin(t * 11);
    const r = baseRadius + pulse * 1.4;
    const fill = Math.floor(t * 8) % 2 === 0 ? '#e879f9' : '#f43f5e';
    for (const drone of drones) {
      if (!drone || drone.active === false) continue;
      const dx = drone.pos ? drone.pos.x : drone.x;
      const dz = drone.pos ? drone.pos.z : drone.z;
      if (typeof dx !== 'number' || typeof dz !== 'number') continue;
      const p = toScreen(dx, dz);
      if (p.x < -10 || p.x > maxW + 10 || p.y < -10 || p.y > maxH + 10) continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      if (typeof drone.rotY === 'number') ctx.rotate(drone.rotY);
      else if (typeof drone.yaw === 'number') ctx.rotate(drone.yaw);
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.88, r * 0.78);
      ctx.lineTo(-r * 0.88, r * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawWorldGeometry(ctx, toScreen, scale) {
    // Background city base
    ctx.fillStyle = '#0d1522';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    // National Mall Lawn
    const rect = (x0, z0, x1, z1, color) => {
      const a = toScreen(x0, z1);
      const b = toScreen(x1, z0);
      ctx.fillStyle = color;
      ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
    };

    rect(-142, -30, 122, 30, '#133827'); // National Mall
    rect(-50, 46, 16, 110, '#133827');   // White House Lawns
    rect(-105, -122, 13, -46, '#133827'); // Tidal Basin Park

    // Potomac River & Reflecting Pool & Tidal Basin
    rect(-235, -131, 235, -101, '#0e3c68'); // Potomac River
    rect(-118, -5.5, -30, 5.5, '#19649c');  // Reflecting Pool
    const tb = toScreen(-46, -78);
    ctx.fillStyle = '#145285';
    ctx.beginPath();
    ctx.arc(tb.x, tb.y, 24 * scale, 0, Math.PI * 2);
    ctx.fill();

    // DC Road Network
    ctx.strokeStyle = '#334155';
    ctx.lineCap = 'round';
    for (const r of ROADS) {
      const p1 = toScreen(r.x1, r.z1);
      const p2 = toScreen(r.x2, r.z2);
      ctx.lineWidth = Math.max(2, r.width * scale * 0.72);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    // Pay 'n' Cloak Garages (Green Wrench Squares)
    for (const g of GARAGES) {
      const p = toScreen(g.x, g.z);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(p.x - 4, p.y - 4, 8, 8);
    }

    // Black-Market Kiosks (Orange Dots)
    for (const k of KIOSKS) {
      const p = toScreen(k.x, k.z);
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMinimap(state) {
    const W = miniCanvas.width;
    const H = miniCanvas.height;
    const scale = 0.62; // World units -> radar pixels
    const px = state.playerPos.x;
    const pz = state.playerPos.z;

    const toScreen = (wx, wz) => ({
      x: W * 0.5 + (wx - px) * scale,
      y: H * 0.5 - (wz - pz) * scale
    });

    mctx.save();
    drawWorldGeometry(mctx, toScreen, scale);

    // Nearby Vehicles (Squares for regular cars, Diamonds for flying cars)
    for (const v of state.vehicles) {
      if (v === state.playerVehicle) continue;
      const p = toScreen(v.pos.x, v.pos.z);
      if (p.x < -8 || p.x > W + 8 || p.y < -8 || p.y > H + 8) continue;
      if (v.spec.isPolice && state.wantedLevel > 0) {
        mctx.fillStyle = Math.floor(state.time * 8) % 2 === 0 ? '#ef4444' : '#3b82f6';
        mctx.beginPath();
        mctx.arc(p.x, p.y, v.spec.canFly ? 4.3 : 3.8, 0, Math.PI * 2);
        mctx.fill();
      } else if (v.spec.canFly) {
        mctx.save();
        mctx.translate(p.x, p.y);
        mctx.rotate(Math.PI / 4);
        mctx.fillStyle = v.spec.isTaxi ? '#fde047' : '#22d3ee';
        mctx.fillRect(-2.6, -2.6, 5.2, 5.2);
        mctx.restore();
      } else {
        mctx.fillStyle = v.spec.isTaxi ? '#facc15' : '#94a3b8';
        mctx.fillRect(p.x - 2, p.y - 2, 4, 4);
      }
    }

    // Active Metro-Sec Foot Officers
    for (const cop of state.cops) {
      if (!cop.active) continue;
      const p = toScreen(cop.pos.x, cop.pos.z);
      mctx.fillStyle = Math.floor(state.time * 10) % 2 === 0 ? '#ef4444' : '#38bdf8';
      mctx.beginPath();
      mctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
      mctx.fill();
    }

    // Active Metro-Sec Aerial Pursuit Drones (pulsing magenta/red triangles)
    drawDrones(mctx, state.drones, toScreen, state.time, W, H, 4.6);

    // Landmarks (tiny glowing diamond markers)
    for (const lm of LANDMARKS) {
      const p = toScreen(lm.x, lm.z);
      if (p.x < -10 || p.x > W + 10 || p.y < -10 || p.y > H + 10) continue;
      mctx.fillStyle = lm.color;
      mctx.beginPath();
      mctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      mctx.fill();
    }

    let instruction = null;

    // Active Mission / Taxi Waypoint (clamped to radar edge if off-screen!)
    if (state.waypoint) {
      let p = toScreen(state.waypoint.x, state.waypoint.z);
      const dx = p.x - W * 0.5;
      const dy = p.y - H * 0.5;
      const maxR = W * 0.44;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        p = { x: W * 0.5 + (dx / dist) * maxR, y: H * 0.5 + (dy / dist) * maxR };
      }
      instruction = getRoadInstruction(drawWaypointRoute(mctx, state, toScreen, p, [5, 4], 18, 2));
      const pulse = 5.5 + Math.sin(state.time * 6) * 1.5;
      mctx.fillStyle = state.waypoint.color || '#facc15';
      mctx.strokeStyle = '#020617';
      mctx.lineWidth = 2;
      mctx.beginPath();
      mctx.arc(p.x, p.y, pulse, 0, Math.PI * 2);
      mctx.fill();
      mctx.stroke();
    }

    // Player Directional Arrow at Center
    mctx.translate(W * 0.5, H * 0.5);
    mctx.rotate(state.playerYaw);
    mctx.fillStyle = '#38bdf8';
    mctx.strokeStyle = '#ffffff';
    mctx.lineWidth = 1.6;
    mctx.beginPath();
    mctx.moveTo(0, -7);
    mctx.lineTo(5.5, 6);
    mctx.lineTo(0, 3);
    mctx.lineTo(-5.5, 6);
    mctx.closePath();
    mctx.fill();
    mctx.stroke();
    mctx.restore();

    // North indicator
    mctx.fillStyle = '#e2e8f0';
    mctx.font = 'bold 10px system-ui, sans-serif';
    mctx.fillText('N', W * 0.5 - 3.5, 11);
    return instruction;
  }

  let fullZoom = 1;
  let fullOffsetX = 0;
  let fullOffsetY = 0;
  const baseMapScale = () => Math.min(
    (fullCanvas.width - 36) / (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX),
    (fullCanvas.height - 36) / (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ)
  );

  function fullMapPoint(clientX, clientY) {
    const rect = fullCanvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * fullCanvas.width / rect.width,
      y: (clientY - rect.top) * fullCanvas.height / rect.height
    };
  }

  function clampMapOffset() {
    const maxX = fullCanvas.width * (fullZoom - 1) * 0.5;
    const maxY = fullCanvas.height * (fullZoom - 1) * 0.5;
    fullOffsetX = Math.max(-maxX, Math.min(maxX, fullOffsetX));
    fullOffsetY = Math.max(-maxY, Math.min(maxY, fullOffsetY));
  }

  function zoomFullMap(multiplier, point = { x: fullCanvas.width / 2, y: fullCanvas.height / 2 }) {
    const next = Math.max(1, Math.min(3.5, fullZoom * multiplier));
    const ratio = next / fullZoom;
    const x = point.x - fullCanvas.width / 2;
    const y = point.y - fullCanvas.height / 2;
    fullOffsetX = x - (x - fullOffsetX) * ratio;
    fullOffsetY = y - (y - fullOffsetY) * ratio;
    fullZoom = next;
    clampMapOffset();
  }

  function panFullMap(x, y) {
    fullOffsetX += x;
    fullOffsetY += y;
    clampMapOffset();
  }

  function findFullMapService(clientX, clientY) {
    const point = fullMapPoint(clientX, clientY);
    const rect = fullCanvas.getBoundingClientRect();
    const scale = baseMapScale() * fullZoom;
    let nearest = null;
    let best = 13;
    for (const service of [...GARAGES, ...KIOSKS]) {
      const x = fullCanvas.width / 2 + fullOffsetX + service.x * scale;
      const y = fullCanvas.height / 2 + fullOffsetY - service.z * scale;
      const distance = Math.hypot((point.x - x) * rect.width / fullCanvas.width, (point.y - y) * rect.height / fullCanvas.height);
      if (distance < best) {
        best = distance;
        nearest = service;
      }
    }
    return nearest;
  }

  function drawFullMap(state) {
    if (!fctx) return;
    const W = fullCanvas.width;
    const H = fullCanvas.height;
    const scale = baseMapScale() * fullZoom;
    const toScreen = (wx, wz) => ({
      x: W * 0.5 + fullOffsetX + wx * scale,
      y: H * 0.5 + fullOffsetY - wz * scale
    });

    fctx.save();
    drawWorldGeometry(fctx, toScreen, scale);

    // Crisp District Zone Labels
    fctx.save();
    fctx.font = '700 11px system-ui, sans-serif';
    fctx.textAlign = 'center';
    fctx.textBaseline = 'middle';
    fctx.strokeStyle = 'rgba(2, 6, 23, 0.82)';
    fctx.lineWidth = 3;
    fctx.fillStyle = 'rgba(125, 211, 252, 0.68)';
    for (const d of DISTRICT_LABELS) {
      const p = toScreen(d.x, d.z);
      fctx.strokeText(d.name, p.x, p.y);
      fctx.fillText(d.name, p.x, p.y);
    }
    fctx.restore();

    // Landmarks with labels
    fctx.font = 'bold 11px system-ui, sans-serif';
    fctx.textAlign = 'center';
    for (const lm of LANDMARKS) {
      const p = toScreen(lm.x, lm.z);
      fctx.fillStyle = lm.color;
      fctx.beginPath();
      fctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      fctx.fill();
      fctx.fillStyle = '#f8fafc';
      fctx.fillText(lm.name, p.x, p.y - 8);
    }

    // Active Drones on Tactical Map
    drawDrones(fctx, state.drones, toScreen, state.time, W, H, 5.2);

    const pp = toScreen(state.playerPos.x, state.playerPos.z);

    // Waypoint + Dashed GPS Navigation Line
    if (state.waypoint) {
      const p = toScreen(state.waypoint.x, state.waypoint.z);
      drawWaypointRoute(fctx, state, toScreen, p, [8, 6], 24, 2.4);
      fctx.fillStyle = state.waypoint.color || '#facc15';
      fctx.strokeStyle = '#020617';
      fctx.lineWidth = 2;
      fctx.beginPath();
      fctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
      fctx.fill();
      fctx.stroke();
    }

    // Player Marker
    fctx.fillStyle = '#38bdf8';
    fctx.strokeStyle = '#ffffff';
    fctx.lineWidth = 2;
    fctx.beginPath();
    fctx.arc(pp.x, pp.y, 6, 0, Math.PI * 2);
    fctx.fill();
    fctx.stroke();
    fctx.restore();
  }

  function fullMapScreenToWorld(clientX, clientY) {
    if (!fullCanvas) return null;
    const { x, y } = fullMapPoint(clientX, clientY);
    const scale = baseMapScale() * fullZoom;
    const wx = Math.max(WORLD_BOUNDS.minX + 10, Math.min(WORLD_BOUNDS.maxX - 10, (x - fullCanvas.width * 0.5 - fullOffsetX) / scale));
    const wz = Math.max(WORLD_BOUNDS.minZ + 10, Math.min(WORLD_BOUNDS.maxZ - 10, (fullCanvas.height * 0.5 + fullOffsetY - y) / scale));
    return { x: Math.round(wx), z: Math.round(wz) };
  }

  return { drawMinimap, drawFullMap, fullMapScreenToWorld, fullMapPoint, zoomFullMap, panFullMap, findFullMapService };
}
