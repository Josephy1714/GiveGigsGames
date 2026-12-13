// GraveGain3dD: Open-World 2D Minimap Radar & Full Interactive Washington, D.C. Map
import {
  ROADS, LANDMARKS, GARAGES, KIOSKS, SAFEHOUSES, WORLD_BOUNDS, ECONOMY, MISSIONS, buildRoadGraph,
  DISTRICTS, POTOMAC_CURVE, TIDAL_BASIN, REFLECTING_POOL, GEORGETOWN_CANAL, CIRCLES
} from './city-data.js';
import { QUEST_GIVERS } from './quests.js';

const DISTRICT_LABELS = DISTRICTS
  .filter((d) => d.id !== 'potomac')
  .map((d) => ({
    name: d.name,
    x: (d.x0 + d.x1) * 0.5,
    z: (d.z0 + d.z1) * 0.5
  }));

// Slice 9: colorblind-safe palette toggle for the heat ring + GPS route line.
// Standard keeps the legacy yellow route / red heat; colorblind uses Okabe-Ito
// blue (route) + vermillion/amber (heat/ghost), both readable under deuteranopia.
const ROUTE_PALETTES = {
  standard: { route: '#facc15', heat: '#ef4444', ghost: '#f87171' },
  colorblind: { route: '#0072B2', heat: '#D55E00', ghost: '#E69F00' }
};

const HIJACK_RADIUS = 7.2;
const ROUTE_RECOMPUTE_HZ = 2; // Slice 9: findRoadRoute runs at most 2Hz, never per-frame.
const ROUTE_CACHE_TTL = 1 / ROUTE_RECOMPUTE_HZ;
const ROUTE_WAYPOINT_MOVE_M = 4; // Cache survives until the waypoint moves more than 4m.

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
    if (Math.abs(angle) >= Math.PI * 0.62) {
      return { action: 'Turn around', distance };
    }
    if (Math.abs(angle) >= Math.PI * 0.18) {
      return { action: angle > 0 ? 'Turn right' : 'Turn left', distance };
    }
  }

  const last = road[road.length - 1];
  const destination = route[route.length - 1];
  distance += Math.hypot(last.x - destination.x, last.z - destination.z);
  if (distance > 35) return { action: 'Continue straight', distance };
  return { action: 'Destination ahead', distance };
}

/** Shared GPS label format (matches mission-bar distance rounding). */
export function formatGpsLabel(instruction) {
  if (!instruction) return '';
  const roundedDistance = Math.round(instruction.distance / 5) * 5;
  return instruction.action + (roundedDistance > 0 ? ' · ' + roundedDistance + ' m' : '');
}

export function createMinimap(miniCanvas, fullCanvas) {
  const mctx = miniCanvas.getContext('2d');
  const fctx = fullCanvas ? fullCanvas.getContext('2d') : null;

  const { nodes: roadNodes } = buildRoadGraph();

  // ---- Slice 9 addon state (additive; defaults reproduce legacy behavior) ----
  let northUp = true; // true = north-up radar; false = heading-up (world rotates, arrow points up).
  let colorblindMode = false; // true = Okabe-Ito safe heat ring + route line.
  let radarZoom = 1; // minimap zoom-scale multiplier (0.5..3).
  let cachedRoute = null;
  let cachedRouteKey = '';
  let cachedRouteAt = -Infinity;
  let cachedWaypoint = null;
  let lastSidebarAt = -Infinity;
  let gpsHudQueued = false;
  let pendingGpsInstruction = null;
  let hudChromeReady = false;

  const palette = () => (colorblindMode ? ROUTE_PALETTES.colorblind : ROUTE_PALETTES.standard);
  const nowOf = (state) => (state && typeof state.time === 'number' ? state.time : performance.now() / 1000);
  const wantedOf = (state) => (state ? (state.wantedLevel ?? state.wanted ?? 0) : 0);

  // Slice 9: fare + gig-step routing shares the drawWaypointRoute path.
  // Explicit waypoint wins (main.js already merges taxi/gig/custom into it);
  // otherwise fall back to the taxi fare spot, then any gig/objective/custom step.
  function resolveRouteTarget(state) {
    if (!state) return null;
    if (state.waypoint) return state.waypoint;
    const spot = state.taxiJob && state.taxiJob.spot;
    if (spot && typeof spot.x === 'number' && typeof spot.z === 'number') {
      return { x: spot.x, z: spot.z, color: '#facc15' };
    }
    for (const key of ['gigStep', 'objective', 'activeObjective', 'customWaypoint']) {
      const c = state[key];
      if (c && typeof c.x === 'number' && typeof c.z === 'number') return c;
    }
    return null;
  }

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
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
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
    const target = resolveRouteTarget(state);
    if (!target || !state.playerPos) return null;
    const color = target.color || palette().route;
    // Ground-only road routing; VTOL cabs fly straight. Guards missing spec hooks.
    const spec = state.playerVehicle ? state.playerVehicle.spec : null;
    const useRoad = Boolean(state.playerVehicle && spec && !spec.canFly);
    let route = null;
    if (useRoad) {
      // Slice 9 re-route throttle: recompute Dijkstra at most 2Hz and keep the
      // cached route until the waypoint moves more than 4m. Never per-frame.
      const now = nowOf(state);
      const key = Math.round(target.x * 10) + ':' + Math.round(target.z * 10);
      const moved = cachedWaypoint ? Math.hypot(target.x - cachedWaypoint.x, target.z - cachedWaypoint.z) : Infinity;
      const fresh = cachedRoute && key === cachedRouteKey && moved <= ROUTE_WAYPOINT_MOVE_M && (now - cachedRouteAt) < ROUTE_CACHE_TTL;
      if (fresh) {
        route = cachedRoute;
      } else {
        route = findRoadRoute(roadNodes, state.playerPos, target);
        cachedRoute = route;
        cachedRouteKey = key;
        cachedRouteAt = now;
        cachedWaypoint = { x: target.x, z: target.z };
      }
    }
    const end = directEnd || toScreen(target.x, target.z);
    let points;
    if (route) {
      points = new Array(route.length);
      for (let i = 0; i < route.length; i++) points[i] = toScreen(route[i].x, route[i].z);
    } else {
      points = [toScreen(state.playerPos.x, state.playerPos.z), end];
    }
    drawGpsLine(ctx, points, color, route ? [] : dash, -(state.time || 0) * speed, width);
    return route;
  }

  function clearRouteCache() {
    cachedRoute = null;
    cachedRouteKey = '';
    cachedRouteAt = -Infinity;
    cachedWaypoint = null;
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

  // Slice 9: Metro-Sec foot-officer sight-cone wedges (translucent; red while wanted).
  function drawSightCones(ctx, cops, toScreen, scale, wanted) {
    if (!Array.isArray(cops) || cops.length === 0) return;
    for (const cop of cops) {
      if (!cop || cop.active === false) continue;
      const cx = cop.pos ? cop.pos.x : cop.x;
      const cz = cop.pos ? cop.pos.z : cop.z;
      if (typeof cx !== 'number' || typeof cz !== 'number') continue;
      const yaw = cop.rotY ?? cop.yaw ?? 0;
      const range = cop.sightRange ?? cop.viewDist ?? 18;
      const fov = cop.fov ?? (Math.PI / 3);
      const p = toScreen(cx, cz);
      const dx = Math.sin(yaw);
      const dy = -Math.cos(yaw);
      const base = Math.atan2(dy, dx);
      ctx.save();
      ctx.globalAlpha = wanted > 0 ? 0.26 : 0.12;
      ctx.fillStyle = wanted > 0 ? palette().heat : '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.arc(p.x, p.y, Math.max(4, range * scale), base - fov / 2, base + fov / 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Slice 9: nearest enterable vehicle within hijack range (7.2m) for the outline.
  function nearestEnterableVehicle(state) {
    if (!state || !Array.isArray(state.vehicles) || !state.playerPos) return null;
    let best = null;
    let bestDist = HIJACK_RADIUS;
    for (const v of state.vehicles) {
      if (!v || v === state.playerVehicle || v.driver === 'player') continue;
      const vx = v.pos ? v.pos.x : v.x;
      const vz = v.pos ? v.pos.z : v.z;
      if (typeof vx !== 'number' || typeof vz !== 'number') continue;
      if (typeof v.hp === 'number' && v.hp <= 0) continue;
      const d = Math.hypot(vx - state.playerPos.x, vz - state.playerPos.z);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    return best;
  }

  function drawHijackOutline(ctx, state, toScreen, time) {
    const target = nearestEnterableVehicle(state);
    if (!target) return;
    const vx = target.pos ? target.pos.x : target.x;
    const vz = target.pos ? target.pos.z : target.z;
    const p = toScreen(vx, vz);
    const pulse = 0.5 + 0.5 * Math.sin((time || 0) * 9);
    ctx.save();
    ctx.strokeStyle = '#fde047';
    ctx.globalAlpha = 0.65 + pulse * 0.35;
    ctx.lineWidth = 2;
    if (target.spec && target.spec.canFly) {
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-5.5, -5.5, 11, 11);
    } else {
      ctx.strokeRect(p.x - 5.5, p.y - 5.5, 11, 11);
    }
    ctx.restore();
  }

  // Slice 9: heat layer — pulsing red ring scaled by wanted stars + lastKnownPos
  // ghost blip while Metro-Sec is searching.
  function drawHeatLayer(ctx, state, toScreen, W, H) {
    if (!state || !state.playerPos) return;
    const wanted = wantedOf(state);
    const time = state.time || 0;
    if (wanted > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 6);
      const r = (12 + wanted * 5) * radarZoom + pulse * 3;
      ctx.save();
      ctx.strokeStyle = palette().heat;
      ctx.globalAlpha = 0.55 + pulse * 0.35;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 4]);
      ctx.lineDashOffset = -time * 22;
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 0.5, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const lkp = state.lastKnownPos;
    const searching = state.heatState === 'search' || (state.searchTimer || 0) > 0 || (state.wantedCooldown || 0) > 0;
    if (lkp && typeof lkp.x === 'number' && typeof lkp.z === 'number' && searching) {
      const p = toScreen(lkp.x, lkp.z);
      if (p.x < -14 || p.x > W + 14 || p.y < -14 || p.y > H + 14) return;
      const blink = Math.floor(time * 3) % 2 === 0;
      ctx.save();
      ctx.strokeStyle = palette().ghost;
      ctx.globalAlpha = blink ? 0.95 : 0.45;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = palette().ghost;
      ctx.font = 'bold 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', p.x, p.y + 3.2);
      ctx.restore();
    }
  }

  function cloakPriceFor(state) {
    const wanted = wantedOf(state);
    const base = (ECONOMY && ECONOMY.cloakBase) || 75;
    const perStar = (ECONOMY && ECONOMY.cloakPerStar) || 60;
    return Math.max(base, wanted * perStar);
  }

  function drawGearGlyph(ctx, x, y, size, alpha, fill) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.fillStyle = fill || '#f97316';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = Math.max(1, size * 0.16);
    ctx.beginPath();
    const teeth = 6;
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = a0 + Math.PI / teeth * 0.55;
      const a2 = a0 + Math.PI / teeth;
      const outer = size * 0.46;
      const inner = size * 0.28;
      const x0 = Math.sin(a0) * outer;
      const y0 = -Math.cos(a0) * outer;
      if (i === 0) ctx.moveTo(x0, y0);
      else ctx.lineTo(x0, y0);
      ctx.lineTo(Math.sin(a1) * outer * 1.08, -Math.cos(a1) * outer * 1.08);
      ctx.lineTo(Math.sin(a2) * inner, -Math.cos(a2) * inner);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.14, 0, Math.PI * 2);
    ctx.fillStyle = '#0d1522';
    ctx.fill();
    ctx.restore();
  }

  function landmarkGlyph(lm) {
    const glyphs = {
      washington: '▲', capitol: '◉', lincoln: '▣', whitehouse: '★', jefferson: '◎',
      pentagon: '⬠', launchpad: '↑', airspace: '✦', union_station: '▤', supreme_court: '⚖',
      library_congress: '≡', archives: '▦', cathedral: '✝', kennedy_center: '♫',
      fdr_memorial: '◈', mlk_memorial: '✊', dupont_fountain: '◌', precinct_9: '◆',
      station_47: '✚', metro_center: '◇', vodafone: '⚓'
    };
    return glyphs[lm.id] || (lm.icon && lm.icon.length <= 2 ? lm.icon : '◆');
  }

  function drawLandmarkMarker(ctx, lm, p, mode) {
    const radar = mode === 'radar';
    const r = radar ? 3.4 : 5.2;
    const glyph = landmarkGlyph(lm);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = lm.color || '#38bdf8';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = radar ? 1.3 : 1.7;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const pulse = 0.35 + (radar ? 0.12 : 0.2);
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = lm.color || '#38bdf8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, r + (radar ? 2.2 : 3.4), 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.font = (radar ? 'bold 7px' : 'bold 9px') + ' system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#020617';
    ctx.fillText(glyph, 0, radar ? 0.4 : 0.6);
    ctx.restore();
    if (!radar && lm.name) {
      ctx.save();
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.strokeText(lm.name, p.x, p.y - 11);
      ctx.fillText(lm.name, p.x, p.y - 11);
      ctx.restore();
    }
  }

  function drawWrenchGlyph(ctx, x, y, size, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = Math.max(1.2, size * 0.18);
    ctx.lineCap = 'round';
    // Open-end wrench: small arc jaw + handle.
    ctx.beginPath();
    ctx.arc(x - size * 0.12, y - size * 0.14, size * 0.3, Math.PI * 0.75, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - size * 0.02, y - size * 0.02);
    ctx.lineTo(x + size * 0.3, y + size * 0.32);
    ctx.stroke();
    ctx.restore();
  }

  // QA-20: gun-shop + firing-range markers. Shops/ranges arrive via
  // state.gunShops / state.firingRanges (main.js passes GUN_SHOPS /
  // FIRING_RANGES) so this canvas-only module never imports the Babylon
  // vendor chain. Last-seen lists also back click/fast-travel lookup.
  let lastGunShops = [];
  let lastRanges = [];
  let lastGroceryStores = [];
  let lastQuestGivers = [];
  let lastMissionPins = [];
  let lastUnlockedSafehouses = [];

  function listOf(state, key) {
    return state && Array.isArray(state[key]) ? state[key] : [];
  }

  function rememberShops(state) {
    lastGunShops = listOf(state, 'gunShops');
    lastRanges = listOf(state, 'firingRanges');
    lastGroceryStores = listOf(state, 'groceryStores');
    lastQuestGivers = listOf(state, 'questGivers');
    if (!lastQuestGivers.length) lastQuestGivers = QUEST_GIVERS;
    lastMissionPins = listOf(state, 'missionPins');
    lastUnlockedSafehouses = listOf(state, 'unlockedSafehouses');
  }

  function unlockedSafehouseMarkers() {
    return SAFEHOUSES
      .filter((sh) => sh.unlockedByDefault || lastUnlockedSafehouses.includes(sh.id))
      .map((sh) => ({ ...sh, kind: 'safehouse', name: sh.name || 'Safehouse' }));
  }

  function drawSafehouses(ctx, toScreen, withLabels) {
    for (const sh of unlockedSafehouseMarkers()) {
      const p = toScreen(sh.x, sh.z);
      ctx.save();
      ctx.fillStyle = '#a78bfa';
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 6);
      ctx.lineTo(p.x + 5.5, p.y + 4);
      ctx.lineTo(p.x - 5.5, p.y + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (withLabels) {
        ctx.font = 'bold 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#e9d5ff';
        ctx.fillText('⌂', p.x, p.y - 8);
      }
      ctx.restore();
    }
  }

  function drawGroceryStores(ctx, state, toScreen, withLabels, W, H) {
    const shops = listOf(state, 'groceryStores');
    const list = shops.length ? shops : lastGroceryStores;
    const visible = (p) => W == null || (p.x >= -10 && p.x <= W + 10 && p.y >= -10 && p.y <= H + 10);
    for (const s of list) {
      if (typeof s.x !== 'number' || typeof s.z !== 'number') continue;
      const p = toScreen(s.x, s.z);
      if (!visible(p)) continue;
      ctx.save();
      ctx.fillStyle = '#86efac';
      ctx.strokeStyle = '#022c22';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.rect(p.x - 5, p.y - 5, 10, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#14532d';
      ctx.font = 'bold 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('G', p.x, p.y + 0.5);
      ctx.restore();
      if (withLabels && s.name) {
        ctx.save();
        ctx.font = 'bold 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#bbf7d0';
        ctx.strokeStyle = 'rgba(2, 6, 23, 0.75)';
        ctx.lineWidth = 3;
        ctx.strokeText(s.name, p.x, p.y + 14);
        ctx.fillText(s.name, p.x, p.y + 14);
        ctx.restore();
      }
    }
  }

  function drawQuestGivers(ctx, state, toScreen, withLabels, W, H) {
    const givers = listOf(state, 'questGivers');
    const list = givers.length ? givers : lastQuestGivers;
    const visible = (p) => W == null || (p.x >= -10 && p.x <= W + 10 && p.y >= -10 && p.y <= H + 10);
    for (const g of list) {
      const x = g.post?.x ?? g.x;
      const z = g.post?.z ?? g.z;
      if (typeof x !== 'number' || typeof z !== 'number') continue;
      const p = toScreen(x, z);
      if (!visible(p)) continue;
      const color = g.color || '#fb923c';
      ctx.save();
      ctx.fillStyle = color;
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 7);
      ctx.lineTo(p.x + 6, p.y + 5);
      ctx.lineTo(p.x - 6, p.y + 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      if (withLabels) {
        ctx.save();
        ctx.font = 'bold 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = color;
        ctx.strokeStyle = 'rgba(2, 6, 23, 0.8)';
        ctx.lineWidth = 3;
        const label = g.name || 'SIDE QUEST';
        ctx.strokeText(label, p.x, p.y - 10);
        ctx.fillText(label, p.x, p.y - 10);
        ctx.restore();
      }
    }
  }

  function drawMissionPins(ctx, state, toScreen, withLabels, W, H) {
    const pins = listOf(state, 'missionPins');
    const list = pins.length ? pins : lastMissionPins;
    const visible = (p) => W == null || (p.x >= -12 && p.x <= W + 12 && p.y >= -12 && p.y <= H + 12);
    for (const m of list) {
      if (typeof m.x !== 'number' || typeof m.z !== 'number') continue;
      const p = toScreen(m.x, m.z);
      if (!visible(p)) continue;
      const color = m.active ? '#38bdf8' : m.kind === 'gig' ? '#facc15' : '#a5b4fc';
      const r = m.active ? 6.5 : 4.5;
      ctx.save();
      ctx.globalAlpha = m.done && !m.active ? 0.45 : 1;
      ctx.fillStyle = color;
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (m.active) {
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      if (withLabels && (m.active || fullZoom >= 1.35)) {
        ctx.save();
        ctx.font = `${m.active ? 'bold 11px' : '9px'} system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = color;
        ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
        ctx.lineWidth = 3;
        const label = (m.name || m.id || 'MISSION').slice(0, 22);
        ctx.strokeText(label, p.x, p.y + (m.active ? 16 : 12));
        ctx.fillText(label, p.x, p.y + (m.active ? 16 : 12));
        ctx.restore();
      }
    }
  }

  function drawDistrictBorders(ctx, toScreen, scale) {
    ctx.save();
    ctx.lineWidth = Math.max(1, 1.2 * Math.min(2.2, scale * 40));
    ctx.setLineDash([6, 5]);
    for (const d of DISTRICTS) {
      if (d.id === 'potomac') continue;
      const a = toScreen(d.x0, d.z1);
      const b = toScreen(d.x1, d.z0);
      ctx.strokeStyle = `${d.accentColor || '#38bdf8'}55`;
      ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawDetailedRoads(ctx, toScreen, scale) {
    if (scale < 0.09) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
    ctx.lineCap = 'round';
    ctx.setLineDash([4, 10]);
    for (const r of ROADS) {
      if ((r.width || 0) < 18) continue;
      const p1 = toScreen(r.x1, r.z1);
      const p2 = toScreen(r.x2, r.z2);
      ctx.lineWidth = Math.max(0.8, Math.min(2.4, r.width * scale * 0.08));
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    if (scale >= 0.12) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
      for (const c of CIRCLES) {
        const p = toScreen(c.x, c.z);
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(2, c.innerR * scale * 0.35), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Shops: filled cyan squares; ranges: hollow cyan diamonds.
  // withLabels draws name text (tactical map); W/H enables radar culling.
  function drawGunShops(ctx, state, toScreen, withLabels, W, H) {
    const shops = listOf(state, 'gunShops');
    const ranges = listOf(state, 'firingRanges');
    const visible = (p) => W == null || (p.x >= -10 && p.x <= W + 10 && p.y >= -10 && p.y <= H + 10);
    for (const s of ranges) {
      if (typeof s.x !== 'number' || typeof s.z !== 'number') continue;
      const p = toScreen(s.x, s.z);
      if (!visible(p)) continue;
      ctx.save();
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 5);
      ctx.lineTo(p.x + 5, p.y);
      ctx.lineTo(p.x, p.y + 5);
      ctx.lineTo(p.x - 5, p.y);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
      if (withLabels && s.name) {
        ctx.save();
        ctx.font = '10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#a5f3fc';
        ctx.fillText(s.name, p.x, p.y + 14);
        ctx.restore();
      }
    }
    for (const s of shops) {
      if (typeof s.x !== 'number' || typeof s.z !== 'number') continue;
      const p = toScreen(s.x, s.z);
      if (!visible(p)) continue;
      ctx.save();
      ctx.fillStyle = '#22d3ee';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.6;
      ctx.fillRect(p.x - 3.5, p.y - 3.5, 7, 7);
      ctx.strokeRect(p.x - 3.5, p.y - 3.5, 7, 7);
      ctx.restore();
      if (withLabels && s.name) {
        ctx.save();
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(s.name, p.x, p.y - 10);
        ctx.restore();
      }
    }
  }

  // Slice 9: garage wrench icons dim when cash < price or garageCooldown is
  // active; kiosk bribe icon states reflect affordability/availability.
  function drawServiceStates(ctx, state, toScreen) {
    if (!state) return;
    const compact = ctx.canvas.width <= 220;
    const cash = state.cash ?? state.money ?? Infinity;
    const price = cloakPriceFor(state);
    const cooling = (state.garageCooldown || 0) > 0;
    const garageOk = cash >= price && !cooling;
    for (const g of GARAGES) {
      const p = toScreen(g.x, g.z);
      drawWrenchGlyph(ctx, p.x, p.y, 8, garageOk ? 1 : 0.32);
      if (!garageOk) {
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.8)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(p.x - 6, p.y + 6);
        ctx.lineTo(p.x + 6, p.y - 6);
        ctx.stroke();
        ctx.restore();
      }
    }
    const wanted = wantedOf(state);
    const bribeCost = (ECONOMY && ECONOMY.bribeCost) || 200;
    for (const k of KIOSKS) {
      const p = toScreen(k.x, k.z);
      drawGearGlyph(ctx, p.x, p.y, compact ? 7.5 : 9, 1, '#f97316');
      if (!k.services || !k.services.includes('bribe')) continue;
      // Bribes only clear heat while searching/evading, never mid-pursuit.
      const bribable = wanted > 0 && (state.heatState === 'search' || state.heatState === 'evaded') && cash >= bribeCost;
      ctx.save();
      ctx.globalAlpha = bribable ? 1 : 0.4;
      ctx.fillStyle = bribable ? '#22c55e' : '#64748b';
      ctx.font = 'bold 8px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.beginPath();
      ctx.arc(p.x + 5, p.y - 5, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#020617';
      ctx.fillText('$', p.x + 5, p.y - 2.2);
      ctx.restore();
    }
  }

  // Diet: static base shared by the live full-map draw and the baked radar layer.
  function paintStaticBase(ctx, toScreen, scale) {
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

    for (const id of ['mall', 'executive', 'tidal']) {
      const d = DISTRICTS.find((dist) => dist.id === id);
      if (d) rect(d.x0, d.z0, d.x1, d.z1, '#133827');
    }

    // Curved Potomac River, Georgetown Canal, Reflecting Pool & Tidal Basin
    if (POTOMAC_CURVE.length >= 2) {
      ctx.fillStyle = '#0e3c68';
      ctx.beginPath();
      for (let i = 0; i < POTOMAC_CURVE.length; i++) {
        const p = POTOMAC_CURVE[i];
        const s = toScreen(p.x, p.z + p.halfW);
        if (i === 0) ctx.moveTo(s.x, s.y);
        else ctx.lineTo(s.x, s.y);
      }
      for (let i = POTOMAC_CURVE.length - 1; i >= 0; i--) {
        const p = POTOMAC_CURVE[i];
        const s = toScreen(p.x, p.z - p.halfW);
        ctx.lineTo(s.x, s.y);
      }
      ctx.closePath();
      ctx.fill();
    }
    if (GEORGETOWN_CANAL) {
      rect(GEORGETOWN_CANAL.x0, GEORGETOWN_CANAL.z - GEORGETOWN_CANAL.halfW, GEORGETOWN_CANAL.x1, GEORGETOWN_CANAL.z + GEORGETOWN_CANAL.halfW, '#145285');
    }
    rect(REFLECTING_POOL.x0, REFLECTING_POOL.z0, REFLECTING_POOL.x1, REFLECTING_POOL.z1, '#19649c');
    const tb = toScreen(TIDAL_BASIN.x, TIDAL_BASIN.z);
    ctx.fillStyle = '#145285';
    ctx.beginPath();
    ctx.arc(tb.x, tb.y, TIDAL_BASIN.radius * scale, 0, Math.PI * 2);
    ctx.fill();
    if (TIDAL_BASIN.islandR) {
      const isl = toScreen(TIDAL_BASIN.islandX, TIDAL_BASIN.islandZ);
      ctx.fillStyle = '#133827';
      ctx.beginPath();
      ctx.arc(isl.x, isl.y, TIDAL_BASIN.islandR * scale, 0, Math.PI * 2);
      ctx.fill();
    }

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
    for (const c of CIRCLES) {
      const cp = toScreen(c.x, c.z);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = Math.max(2, (c.outerR - c.innerR) * scale * 0.72);
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, ((c.outerR + c.innerR) * 0.5) * scale, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Pay 'n' Cloak Garages (Green Wrench Squares)
    for (const g of GARAGES) {
      const p = toScreen(g.x, g.z);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(p.x - 4, p.y - 4, 8, 8);
    }

    // Gear kiosks render via drawServiceStates (orange cog glyph = HUD legend).
  }

  function drawWorldGeometry(ctx, toScreen, scale) {
    paintStaticBase(ctx, toScreen, scale);
  }

  // Diet: baked static radar base. World-space offscreen canvas, re-baked only
  // when the radar scale changes; each frame blits one drawImage subrect
  // instead of re-stroking every road/circle/water path. Canvas capped at 2048px.
  let staticBake = null;
  function ensureStaticBake(scale) {
    if (staticBake && Math.abs(staticBake.scale - scale) < 1e-6) return staticBake;
    if (typeof document === 'undefined') return null;
    let bs = scale;
    const worldW = WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX;
    const worldH = WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ;
    const shrink = Math.max(1, (worldW * bs) / 2048, (worldH * bs) / 2048);
    bs /= shrink;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(2, Math.ceil(worldW * bs));
    canvas.height = Math.max(2, Math.ceil(worldH * bs));
    const bctx = canvas.getContext('2d');
    paintStaticBase(bctx, (wx, wz) => ({
      x: (wx - WORLD_BOUNDS.minX) * bs,
      y: (WORLD_BOUNDS.maxZ - wz) * bs
    }), bs);
    staticBake = { canvas, scale, bs };
    return staticBake;
  }

  // Blits the player-centered radar rect (sized to cover heading-up rotation)
  // from the bake. Runs inside the caller's transform; falls back to a live
  // paint when baking is unavailable (no DOM) or out of world range.
  function drawBakedRadarBase(ctx, scale, W, H, px, pz) {
    const bake = ensureStaticBake(scale);
    if (!bake) { paintStaticBase(ctx, (wx, wz) => ({
      x: W * 0.5 + (wx - px) * scale,
      y: H * 0.5 - (wz - pz) * scale
    }), scale); return; }
    const bs = bake.bs;
    const half = Math.hypot(W, H) * 0.5 / scale;
    const cx0 = Math.max(px - half, WORLD_BOUNDS.minX);
    const cx1 = Math.min(px + half, WORLD_BOUNDS.maxX);
    const cz0 = Math.max(pz - half, WORLD_BOUNDS.minZ);
    const cz1 = Math.min(pz + half, WORLD_BOUNDS.maxZ);
    if (cx0 >= cx1 || cz0 >= cz1) return;
    ctx.drawImage(bake.canvas,
      (cx0 - WORLD_BOUNDS.minX) * bs, (WORLD_BOUNDS.maxZ - cz1) * bs,
      (cx1 - cx0) * bs, (cz1 - cz0) * bs,
      W * 0.5 + (cx0 - px) * scale, H * 0.5 - (cz1 - pz) * scale,
      (cx1 - cx0) * scale, (cz1 - cz0) * scale);
  }

  // Slice 9: clamp an off-screen POI to the radar edge + outward angle for the arrow.
  function clampToRadarEdge(p, W, H) {
    const dx = p.x - W * 0.5;
    const dy = p.y - H * 0.5;
    const maxR = W * 0.44;
    const dist = Math.hypot(dx, dy);
    if (dist <= maxR) return { p, clamped: false, angle: Math.atan2(dy, dx) };
    return {
      p: { x: W * 0.5 + (dx / dist) * maxR, y: H * 0.5 + (dy / dist) * maxR },
      clamped: true,
      angle: Math.atan2(dy, dx)
    };
  }

  function drawEdgeArrow(ctx, p, angle, color) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 5);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function ensureGpsHudDom() {
    if (typeof document === 'undefined') return null;
    const hint = document.getElementById('gps-instruction');
    if (!hint) return null;
    let turn = document.getElementById('gps-turn');
    let text = document.getElementById('gps-text');
    if (!turn || !text) {
      hint.replaceChildren();
      turn = document.createElement('span');
      turn.id = 'gps-turn';
      turn.setAttribute('aria-hidden', 'true');
      text = document.createElement('span');
      text.id = 'gps-text';
      hint.appendChild(turn);
      hint.appendChild(text);
    }
    return { hint, turn, text };
  }

  function gpsArrowFor(action) {
    if (!action) return '';
    const lower = action.toLowerCase();
    if (lower.includes('left')) return '◀';
    if (lower.includes('right')) return '▶';
    if (lower.includes('around') || lower.includes('u-turn')) return '↻';
    return '▲';
  }

  /** GPS HUD — #gps-text + #gps-turn; microtask runs after main.js overwrites parent textContent. */
  function updateGpsHud(instruction) {
    const dom = ensureGpsHudDom();
    if (!dom) return;
    const { hint, turn, text } = dom;
    const label = formatGpsLabel(instruction);
    if (text.textContent !== label) text.textContent = label;
    const arrow = gpsArrowFor(instruction ? instruction.action : '');
    if (turn.textContent !== arrow) turn.textContent = arrow;
    hint.classList.toggle('hidden', !instruction);
  }

  function scheduleGpsHud(instruction) {
    pendingGpsInstruction = instruction;
    if (gpsHudQueued) return;
    gpsHudQueued = true;
    queueMicrotask(() => {
      gpsHudQueued = false;
      updateGpsHud(pendingGpsInstruction);
    });
  }

  function ensureMinimapHudChrome() {
    if (typeof document === 'undefined' || hudChromeReady) return;
    const wrap = document.getElementById('minimap-wrap');
    if (!wrap) return;
    hudChromeReady = true;
    if (!wrap.querySelector('.north-ring')) {
      const ring = document.createElement('div');
      ring.className = 'north-ring';
      const tick = document.createElement('span');
      tick.className = 'north-tick';
      tick.textContent = 'N';
      ring.appendChild(tick);
      wrap.insertBefore(ring, wrap.firstChild);
    }
    if (!document.getElementById('minimap-zoom-in')) {
      const row = document.createElement('div');
      row.className = 'minimap-zoom-row';
      const out = document.createElement('button');
      out.type = 'button';
      out.id = 'minimap-zoom-out';
      out.className = 'minimap-zoom-btn';
      out.setAttribute('aria-label', 'Zoom radar out');
      out.textContent = '−';
      const inn = document.createElement('button');
      inn.type = 'button';
      inn.id = 'minimap-zoom-in';
      inn.className = 'minimap-zoom-btn';
      inn.setAttribute('aria-label', 'Zoom radar in');
      inn.textContent = '+';
      row.appendChild(out);
      row.appendChild(inn);
      wrap.appendChild(row);
      const applyZoom = (delta) => {
        const next = Math.max(0.5, Math.min(3, Math.round((radarZoom + delta) * 2) / 2));
        radarZoom = next;
        staticBake = null;
        const slider = document.getElementById('setting-minimap-zoom');
        if (slider) {
          slider.value = String(next);
          slider.dispatchEvent(new Event('input', { bubbles: true }));
        }
      };
      out.addEventListener('click', () => applyZoom(-0.5));
      inn.addEventListener('click', () => applyZoom(0.5));
    }
  }

  function syncNorthRingDom(yaw) {
    if (typeof document === 'undefined') return;
    const ring = document.querySelector('#minimap-wrap .north-ring');
    if (!ring) return;
    ring.style.transform = northUp ? 'rotate(0deg)' : 'rotate(' + (-yaw) + 'rad)';
  }

  function drawRadarBezel(ctx, W, H) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.62)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.5, W * 0.5 - 3.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 4]);
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.5, W * 0.44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(radarZoom.toFixed(1) + '×', W - 5, H - 3);
    ctx.restore();
  }

  function gigRequireVehicle(m) {
    if (!m || !Array.isArray(m.steps)) return 'any';
    for (const s of m.steps) {
      if (s && s.requireVehicle) return s.requireVehicle;
    }
    return 'any';
  }

  // Slice 9: full-map sidebar companion — gig board list (title/giver/reward/
  // requireVehicle/cooldown) + custom waypoint + fare history. Sidebar-only DOM
  // inside .map-sidebar; never touches or replaces the map canvas.
  function refreshMapSidebar(state) {
    if (typeof document === 'undefined' || !state) return;
    const sidebar = document.querySelector('.map-sidebar');
    if (!sidebar) return;
    let box = document.getElementById('slice9-gig-board');
    if (!box) {
      box = document.createElement('div');
      box.id = 'slice9-gig-board';
      box.className = 'slice9-board';
      sidebar.appendChild(box);
    }
    const timers = state.activeGigTimers || state.gigCooldowns || {};
    const offers = state.gigOffers || [];
    const done = state.completedMissions || [];
    const rows = (Array.isArray(MISSIONS) ? MISSIONS : []).map((m) => {
      const cd = Math.ceil(timers[m.id] || 0);
      const status = state.activeMissionIdx >= 0 && MISSIONS[state.activeMissionIdx] && MISSIONS[state.activeMissionIdx].id === m.id
        ? 'ACTIVE'
        : cd > 0 ? ('COOLDOWN ' + cd + 'S')
        : done.includes(m.id) ? 'DONE — REPLAYABLE'
        : offers.includes(m.id) ? 'OFFERED' : 'LOCKED';
      const req = gigRequireVehicle(m);
      return '<div class="slice9-gig" data-gig="' + m.id + '">' +
        '<strong>' + m.title + '</strong>' +
        '<span>' + m.giver + ' — $' + m.reward + ' — vehicle: ' + req + ' — ' + status + '</span>' +
        '</div>';
    }).join('');
    const cw = state.customWaypoint;
    const cwRow = '<div class="slice9-waypoint">CUSTOM WAYPOINT: ' +
      (cw && typeof cw.x === 'number' ? '(' + Math.round(cw.x) + ', ' + Math.round(cw.z) + ')' : 'none — click the map to set a GPS pin') +
      '</div>';
    const fares = Array.isArray(state.fareHistory) ? state.fareHistory : (Array.isArray(state.completedFares) ? state.completedFares : []);
    const fareRows = fares.length === 0
      ? '<div class="slice9-fare">No fares yet — run a cyber-cab fare [T].</div>'
      : fares.slice(-6).reverse().map((f) => '<div class="slice9-fare">' +
        (f.label || f.pickup || f.from || 'Fare') + ' → ' + (f.dropoff || f.to || '') +
        ' — $' + (f.fare ?? f.meter ?? 0) + (f.rating ? ' — ★' + Number(f.rating).toFixed(1) : '') + '</div>').join('');
    const html = '<h4>FIXER BOARD (LIVE)</h4>' + rows + cwRow + '<h4>FARE HISTORY</h4>' + fareRows;
    if (box.innerHTML !== html) box.innerHTML = html;
  }

  function drawMinimap(state) {
    ensureMinimapHudChrome();
    rememberShops(state);
    const W = miniCanvas.width;
    const H = miniCanvas.height;
    const scale = 0.62 * radarZoom; // Slice 9: zoom-scale multiplier (default 1).
    const px = state.playerPos.x;
    const pz = state.playerPos.z;

    const toScreen = (wx, wz) => ({
      x: W * 0.5 + (wx - px) * scale,
      y: H * 0.5 - (wz - pz) * scale
    });

      mctx.save();
    // Base fill stays unrotated so heading-up mode never leaves bare corners.
    mctx.fillStyle = '#0d1522';
    mctx.fillRect(0, 0, W, H);
    mctx.beginPath();
    mctx.arc(W * 0.5, H * 0.5, W * 0.5 - 2, 0, Math.PI * 2);
    mctx.clip();
    // Slice 9 north-up toggle: heading-up rotates the world so the arrow points up.
    if (!northUp) {
      mctx.translate(W * 0.5, H * 0.5);
      mctx.rotate(-(state.playerYaw || 0));
      mctx.translate(-W * 0.5, -H * 0.5);
    }
    drawBakedRadarBase(mctx, scale, W, H, px, pz);

    // Slice 9 service affordability overlays (wrench dim + kiosk bribe state).
    drawServiceStates(mctx, state, toScreen);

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

    // Slice 9: hijack outline on the nearest enterable vehicle within 7.2m.
    drawHijackOutline(mctx, state, toScreen, state.time);

    // Slice 9: cop sight-cone wedges under the foot-officer blips.
    drawSightCones(mctx, state.cops, toScreen, scale, wantedOf(state));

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

    // Neo-DC landmark diamonds (id-specific glyphs from city-data)
    for (const lm of LANDMARKS) {
      const p = toScreen(lm.x, lm.z);
      if (p.x < -12 || p.x > W + 12 || p.y < -12 || p.y > H + 12) continue;
      drawLandmarkMarker(mctx, lm, p, 'radar');
    }

    // Gun shops, groceries, side-quest posts, safehouses on the radar.
    drawGunShops(mctx, state, toScreen, false, W, H);
    drawGroceryStores(mctx, state, toScreen, false, W, H);
    drawQuestGivers(mctx, state, toScreen, false, W, H);
    drawSafehouses(mctx, toScreen, false);

    let instruction = null;

    // Slice 9: remaining gig-step dots share the route color (guarded, optional).
    if (Array.isArray(state.gigSteps)) {
      for (const step of state.gigSteps) {
        if (!step || typeof step.x !== 'number' || typeof step.z !== 'number') continue;
        const edge = clampToRadarEdge(toScreen(step.x, step.z), W, H);
        mctx.fillStyle = step.color || palette().route;
        mctx.beginPath();
        mctx.arc(edge.p.x, edge.p.y, 2.4, 0, Math.PI * 2);
        mctx.fill();
      }
    }

    // Active Mission / Taxi / Gig-step Waypoint (clamped to radar edge if off-screen!)
    const navTarget = resolveRouteTarget(state);
    if (navTarget) {
      const raw = toScreen(navTarget.x, navTarget.z);
      const edge = clampToRadarEdge(raw, W, H);
      const qp = edge.p;
      instruction = getRoadInstruction(drawWaypointRoute(mctx, state, toScreen, qp, [5, 4], 18, 2));
      const isGig = navTarget.color === '#38bdf8' || navTarget.step;
      const pulse = 5.5 + Math.sin(state.time * 6) * 1.5;
      if (isGig) {
        mctx.save();
        mctx.strokeStyle = '#22d3ee';
        mctx.globalAlpha = 0.55 + Math.sin(state.time * 5) * 0.25;
        mctx.lineWidth = 1.6;
        mctx.beginPath();
        mctx.arc(qp.x, qp.y, pulse + 3.2, 0, Math.PI * 2);
        mctx.stroke();
        mctx.restore();
      }
      mctx.fillStyle = isGig ? '#22d3ee' : (navTarget.color || palette().route);
      mctx.strokeStyle = '#020617';
      mctx.lineWidth = 2;
      mctx.beginPath();
      mctx.arc(qp.x, qp.y, pulse, 0, Math.PI * 2);
      mctx.fill();
      mctx.stroke();
      // Slice 9: off-screen gig/fare arrow clamps to the radar edge.
      if (edge.clamped) drawEdgeArrow(mctx, edge.p, edge.angle, navTarget.color || palette().route);
    }

    // Slice 9: heat layer (pulsing wanted ring + search ghost blip).
    drawHeatLayer(mctx, state, toScreen, W, H);

    // Player Directional Arrow at Center
    mctx.translate(W * 0.5, H * 0.5);
    mctx.rotate(northUp ? state.playerYaw : 0);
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

    // North indicator (orbits the dial in heading-up mode)
    const yaw = state.playerYaw || 0;
    const nPos = northUp
      ? { x: W * 0.5 - 3.5, y: 11 }
      : { x: W * 0.5 + Math.sin(yaw) * (H * 0.5 - 12) - 3.5, y: H * 0.5 - Math.cos(yaw) * (H * 0.5 - 12) };
    mctx.fillStyle = '#e2e8f0';
    mctx.font = 'bold 10px system-ui, sans-serif';
    mctx.fillText('N', nPos.x, nPos.y);

    drawRadarBezel(mctx, W, H);
    syncNorthRingDom(yaw);

    scheduleGpsHud(instruction);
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
    const groceryHits = lastGroceryStores.map((s) => ({ ...s, kind: 'grocery' }));
    const questHits = lastQuestGivers.map((g) => ({
      id: `qg-${g.id}`,
      name: g.name || 'Side quest',
      x: g.post?.x ?? g.x,
      z: g.post?.z ?? g.z,
      kind: 'sidequest',
    }));
    const missionHits = lastMissionPins.map((m) => ({ ...m, kind: m.kind || 'mission' }));
    for (const service of [
      ...GARAGES, ...KIOSKS, ...lastGunShops, ...lastRanges,
      ...groceryHits, ...questHits, ...missionHits,
    ]) {
      if (typeof service.x !== 'number' || typeof service.z !== 'number') continue;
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

  function findFastTravelTarget(clientX, clientY) {
    if (!fullCanvas) return null;
    const point = fullMapPoint(clientX, clientY);
    const rect = fullCanvas.getBoundingClientRect();
    const scale = baseMapScale() * fullZoom;
    let nearest = null;
    let best = 16;
    const candidates = [
      ...LANDMARKS.map((lm) => ({ ...lm, kind: 'landmark' })),
      ...GARAGES.map((g) => ({ ...g, name: g.name || "Pay 'n' Cloak", kind: 'garage' })),
      ...KIOSKS.map((k) => ({ ...k, name: k.name || 'Gear Kiosk', kind: 'kiosk' })),
      ...lastGunShops.map((s) => ({ ...s, kind: 'gunshop' })),
      ...lastRanges.map((s) => ({ ...s, kind: 'range' })),
      ...lastGroceryStores.map((s) => ({ ...s, kind: 'grocery' })),
      ...lastQuestGivers.map((g) => ({
        id: `qg-${g.id}`,
        name: `${g.name || 'Side quest'} · ${g.title || ''}`.trim(),
        x: g.post?.x ?? g.x,
        z: g.post?.z ?? g.z,
        kind: 'sidequest',
      })),
      ...lastMissionPins.map((m) => ({ ...m, kind: m.kind || 'mission' })),
      ...unlockedSafehouseMarkers()
    ];
    for (const item of candidates) {
      const x = fullCanvas.width / 2 + fullOffsetX + item.x * scale;
      const y = fullCanvas.height / 2 + fullOffsetY - item.z * scale;
      const distance = Math.hypot((point.x - x) * rect.width / fullCanvas.width, (point.y - y) * rect.height / fullCanvas.height);
      if (distance < best) {
        best = distance;
        nearest = item;
      }
    }
    return nearest;
  }

  function drawFullMap(state) {
    if (!fctx) return;
    rememberShops(state);
    const W = fullCanvas.width;
    const H = fullCanvas.height;
    const scale = baseMapScale() * fullZoom;
    const toScreen = (wx, wz) => ({
      x: W * 0.5 + fullOffsetX + wx * scale,
      y: H * 0.5 + fullOffsetY - wz * scale
    });

    fctx.save();
    drawWorldGeometry(fctx, toScreen, scale);
    drawDistrictBorders(fctx, toScreen, scale);
    drawDetailedRoads(fctx, toScreen, scale);

    // Slice 9: affordability overlays carry over to the tactical map.
    drawServiceStates(fctx, state || {}, toScreen);

    // Crisp District Zone Labels
    fctx.save();
    fctx.font = scale >= 0.14 ? '700 12px system-ui, sans-serif' : '700 10px system-ui, sans-serif';
    fctx.textAlign = 'center';
    fctx.textBaseline = 'middle';
    fctx.strokeStyle = 'rgba(2, 6, 23, 0.82)';
    fctx.lineWidth = 3;
    fctx.fillStyle = 'rgba(125, 211, 252, 0.72)';
    for (const d of DISTRICT_LABELS) {
      const p = toScreen(d.x, d.z);
      fctx.strokeText(d.name, p.x, p.y);
      fctx.fillText(d.name, p.x, p.y);
    }
    fctx.restore();

    for (const lm of LANDMARKS) {
      const p = toScreen(lm.x, lm.z);
      drawLandmarkMarker(fctx, lm, p, 'tactical');
    }

    // POIs: guns, groceries, side-quest posts, missions, safehouses.
    drawGunShops(fctx, state, toScreen, true);
    drawGroceryStores(fctx, state, toScreen, true);
    drawQuestGivers(fctx, state, toScreen, true);
    drawMissionPins(fctx, state, toScreen, true);
    drawSafehouses(fctx, toScreen, true);

    // Active Drones on Tactical Map
    drawDrones(fctx, state.drones, toScreen, state.time, W, H, 5.2);

    // Slice 9: search ghost blip on the tactical map while Metro-Sec hunts.
    const lkp = state.lastKnownPos;
    const searching = state.heatState === 'search' || (state.searchTimer || 0) > 0;
    if (lkp && typeof lkp.x === 'number' && searching) {
      const p = toScreen(lkp.x, lkp.z);
      fctx.save();
      fctx.strokeStyle = palette().ghost;
      fctx.lineWidth = 2;
      fctx.setLineDash([5, 4]);
      fctx.beginPath();
      fctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
      fctx.stroke();
      fctx.setLineDash([]);
      fctx.fillStyle = palette().ghost;
      fctx.font = 'bold 11px system-ui, sans-serif';
      fctx.textAlign = 'center';
      fctx.fillText('?', p.x, p.y + 4);
      fctx.restore();
    }

    const pp = toScreen(state.playerPos.x, state.playerPos.z);

    // Waypoint + Dashed GPS Navigation Line (fare/gig steps share this path)
    const navTarget = resolveRouteTarget(state);
    if (navTarget) {
      const p = toScreen(navTarget.x, navTarget.z);
      drawWaypointRoute(fctx, state, toScreen, p, [8, 6], 24, 2.4);
      fctx.fillStyle = navTarget.color || palette().route;
      fctx.strokeStyle = '#020617';
      fctx.lineWidth = 2;
      fctx.beginPath();
      fctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
      fctx.fill();
      fctx.stroke();
    }

    // Slice 9: remaining gig-step dots on the tactical map.
    if (Array.isArray(state.gigSteps)) {
      for (const step of state.gigSteps) {
        if (!step || typeof step.x !== 'number' || typeof step.z !== 'number') continue;
        const p = toScreen(step.x, step.z);
        fctx.fillStyle = step.color || palette().route;
        fctx.beginPath();
        fctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        fctx.fill();
      }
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

    // Slice 9: sidebar companion (gig board + custom waypoint + fare history),
    // throttled to 1Hz; sidebar-only DOM, never a map replacement.
    const now = nowOf(state);
    if (now - lastSidebarAt >= 1) {
      lastSidebarAt = now;
      try { refreshMapSidebar(state); } catch { /* DOM optional */ }
    }
  }

  function fullMapScreenToWorld(clientX, clientY) {
    if (!fullCanvas) return null;
    const { x, y } = fullMapPoint(clientX, clientY);
    const scale = baseMapScale() * fullZoom;
    const wx = Math.max(WORLD_BOUNDS.minX + 10, Math.min(WORLD_BOUNDS.maxX - 10, (x - fullCanvas.width * 0.5 - fullOffsetX) / scale));
    const wz = Math.max(WORLD_BOUNDS.minZ + 10, Math.min(WORLD_BOUNDS.maxZ - 10, (fullCanvas.height * 0.5 + fullOffsetY - y) / scale));
    return { x: Math.round(wx), z: Math.round(wz) };
  }

  return {
    drawMinimap,
    drawFullMap,
    fullMapScreenToWorld,
    fullMapPoint,
    zoomFullMap,
    panFullMap,
    findFullMapService,
    findFastTravelTarget,
    // Slice 9 hooks (all optional for main.js; guarded reads keep old calls safe).
    setNorthUp: (v) => { northUp = v !== false; },
    toggleNorthUp: () => { northUp = !northUp; return northUp; },
    isNorthUp: () => northUp,
    setColorblindMode: (v) => { colorblindMode = v === true; clearRouteCache(); },
    toggleColorblindMode: () => { colorblindMode = !colorblindMode; clearRouteCache(); return colorblindMode; },
    isColorblindMode: () => colorblindMode,
    setRadarZoom: (z) => {
      const nz = Math.max(0.5, Math.min(3, Number(z) || 1));
      if (Math.abs(nz - radarZoom) > 1e-6) staticBake = null;
      radarZoom = nz;
    },
    getRadarZoom: () => radarZoom,
    refreshMapSidebar,
    clearRouteCache
  };
}
