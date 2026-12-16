import { clamp } from '../core/math.js';

const DEFAULT_ARENA_RADIUS = 62;

/**
 * Compute uniform aspect-preserving bounds for 3D (x, z) -> 2D canvas (px, py) projection.
 * Pure function suitable for headless Node unit tests.
 */
export function computeMinimapBounds(pointsOrTrack, width = 164, height = 164, padding = 14, arenaRadius = null) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  const list = Array.isArray(pointsOrTrack)
    ? pointsOrTrack
    : (pointsOrTrack && Array.isArray(pointsOrTrack.samples) ? pointsOrTrack.samples : []);

  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    const p = item?.pos || item;
    if (!p || typeof p.x !== 'number' || typeof p.z !== 'number') continue;
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }

  if (!Number.isFinite(minX) || arenaRadius) {
    const r = arenaRadius || DEFAULT_ARENA_RADIUS;
    minX = -r;
    maxX = r;
    minZ = -r;
    maxZ = r;
  }

  const spanX = Math.max(10, maxX - minX);
  const spanZ = Math.max(10, maxZ - minZ);
  const pad = clamp(padding, 2, Math.min(width, height) * 0.4);
  const availW = Math.max(1, width - pad * 2);
  const availH = Math.max(1, height - pad * 2);
  const scale = Math.min(availW / spanX, availH / spanZ);

  return {
    minX,
    maxX,
    minZ,
    maxZ,
    centerX: (minX + maxX) * 0.5,
    centerZ: (minZ + maxZ) * 0.5,
    scale,
    width,
    height,
    padding: pad,
  };
}

/**
 * Project a world (x, z) coordinate onto 2D minimap canvas pixels (px, py).
 * North (+Z) maps upward (-Y in canvas space). Clamps cleanly inside canvas bounds.
 */
export function projectWorldToMinimap(x, z, bounds, clampMargin = 4) {
  const rawX = bounds.width * 0.5 + (x - bounds.centerX) * bounds.scale;
  const rawY = bounds.height * 0.5 - (z - bounds.centerZ) * bounds.scale;
  const m = Math.min(clampMargin, bounds.width * 0.1, bounds.height * 0.1);
  return {
    px: clamp(rawX, m, bounds.width - m),
    py: clamp(rawY, m, bounds.height - m),
  };
}

function extractPoints(track) {
  if (!track) return [];
  if (Array.isArray(track)) return track;
  if (Array.isArray(track.samples)) return track.samples;
  if (typeof track.getSamples === 'function') return track.getSamples();
  return [];
}

/**
 * Renders live 2D minimap onto #minimap-canvas (or #map fallback).
 * Safe in headless Node environments without DOM.
 */
export class MinimapRenderer {
  constructor(canvasOrSelector = null, options = {}) {
    this.canvas = null;
    this.ctx = null;
    this.width = options.width ?? 164;
    this.height = options.height ?? 164;
    this.padding = options.padding ?? 14;
    this.arenaMode = Boolean(options.arenaMode);
    this.arenaRadius = options.arenaRadius ?? DEFAULT_ARENA_RADIUS;

    if (typeof document !== 'undefined') {
      if (canvasOrSelector && typeof canvasOrSelector === 'object' && typeof canvasOrSelector.getContext === 'function') {
        this.canvas = canvasOrSelector;
      } else if (typeof canvasOrSelector === 'string') {
        this.canvas = document.querySelector(canvasOrSelector);
      } else {
        this.canvas = document.getElementById('minimap-canvas') || document.getElementById('map');
      }
      if (this.canvas) {
        this.width = this.canvas.width || this.width;
        this.height = this.canvas.height || this.height;
        this.ctx = this.canvas.getContext('2d');
      }
    }

    this._trackPoints = [];
    this._bounds = computeMinimapBounds([], this.width, this.height, this.padding, this.arenaRadius);
    if (options.track) {
      this.setTrack(options.track);
    } else if (options.arenaRadius) {
      this.setArena(options.arenaRadius);
    }
  }

  setTrack(track) {
    this.arenaMode = false;
    this._trackPoints = extractPoints(track);
    this._bounds = computeMinimapBounds(this._trackPoints, this.width, this.height, this.padding);
  }

  setArena(radius = DEFAULT_ARENA_RADIUS) {
    this.arenaMode = true;
    this.arenaRadius = radius;
    this._trackPoints = [];
    this._bounds = computeMinimapBounds([], this.width, this.height, this.padding, radius);
  }

  project(x, z) {
    return projectWorldToMinimap(x, z, this._bounds);
  }

  getBounds() {
    return this._bounds;
  }

  render(state = {}) {
    if (!this.ctx || !this.canvas) return;
    const ctx = this.ctx;
    const w = (this.width = this.canvas.width || this.width);
    const h = (this.height = this.canvas.height || this.height);
    if (this._bounds.width !== w || this._bounds.height !== h) {
      this._bounds = computeMinimapBounds(
        this._trackPoints,
        w,
        h,
        this.padding,
        this.arenaMode ? this.arenaRadius : null
      );
    }

    const t = typeof state.elapsedSec === 'number'
      ? state.elapsedSec
      : (typeof performance !== 'undefined' ? performance.now() * 0.001 : 0);
    const pulse = 0.5 + 0.5 * Math.sin(t * 5.2);

    ctx.clearRect(0, 0, w, h);

    // Subtle dark polar backdrop
    ctx.fillStyle = 'rgba(8, 17, 34, 0.86)';
    ctx.fillRect(0, 0, w, h);

    // 1. Track spline or Snowglobe Colosseum ring
    if (this.arenaMode || this._trackPoints.length < 2) {
      const center = this.project(0, 0);
      const rPx = this.arenaRadius * this._bounds.scale;
      ctx.beginPath();
      ctx.arc(center.px, center.py, rPx, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(42, 74, 114, 0.35)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#7bd9ff';
      ctx.stroke();

      // Inner battle rings
      ctx.beginPath();
      ctx.arc(center.px, center.py, rPx * 0.5, 0, Math.PI * 2);
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(170, 255, 237, 0.25)';
      ctx.stroke();
    } else {
      ctx.beginPath();
      const stride = Math.max(1, Math.floor(this._trackPoints.length / 180));
      for (let i = 0; i < this._trackPoints.length; i += stride) {
        const pt = this._trackPoints[i]?.pos || this._trackPoints[i];
        const { px, py } = this.project(pt.x, pt.z);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.lineWidth = 7;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(18, 35, 62, 0.95)';
      ctx.stroke();

      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#7ec8ff';
      ctx.stroke();

      // Open-world connector causeways + central Colosseum ring
      if (Array.isArray(state.connectorRoads) && state.connectorRoads.length > 0) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
        for (let r = 0; r < state.connectorRoads.length; r++) {
          const nodes = state.connectorRoads[r]?.nodes;
          if (!nodes || nodes.length < 2) continue;
          ctx.beginPath();
          for (let n = 0; n < nodes.length; n++) {
            const pt = this.project(nodes[n].x, nodes[n].z);
            if (n === 0) ctx.moveTo(pt.px, pt.py);
            else ctx.lineTo(pt.px, pt.py);
          }
          ctx.stroke();
        }
        const cPt = this.project(0, 0);
        const arenaR = 72 * this._bounds.scale;
        ctx.beginPath();
        ctx.arc(cPt.px, cPt.py, arenaR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
        ctx.stroke();
        ctx.restore();
      }

      // Checkered start/finish line tick perpendicular to track spline
      const p0 = this._trackPoints[0]?.pos || this._trackPoints[0];
      const p1 = this._trackPoints[1]?.pos || this._trackPoints[1];
      if (p0) {
        const s0 = this.project(p0.x, p0.z);
        let trackAngle = 0;
        if (this._trackPoints[0]?.tangent) {
          const tg = this._trackPoints[0].tangent;
          trackAngle = Math.atan2(-(tg.z ?? 0), tg.x ?? 0);
        } else if (p1) {
          const s1 = this.project(p1.x, p1.z);
          trackAngle = Math.atan2(s1.py - s0.py, s1.px - s0.px);
        }
        ctx.save();
        ctx.translate(s0.px, s0.py);
        ctx.rotate(trackAngle + Math.PI / 2);
        const cols = 4;
        const rows = 2;
        const cellW = 2.5;
        const cellH = 2.0;
        const startX = -(cols * cellW) * 0.5;
        const startY = -(rows * cellH) * 0.5;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#0b1526';
            ctx.fillRect(startX + c * cellW, startY + r * cellH, cellW, cellH);
          }
        }
        ctx.restore();
      }
    }

    // 2. Blizzard Storm shrinking dashed ring glow
    if (typeof state.stormRadius === 'number' && state.stormRadius > 0) {
      const sc = state.stormCenter || { x: 0, z: 0 };
      const cp = this.project(sc.x, sc.z);
      const rPx = state.stormRadius * this._bounds.scale;
      ctx.save();
      // Outer soft glow halo
      ctx.beginPath();
      ctx.arc(cp.px, cp.py, rPx, 0, Math.PI * 2);
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = `rgba(255, 77, 109, ${0.22 + pulse * 0.16})`;
      ctx.stroke();

      // Animated crisp dashed storm ring
      ctx.beginPath();
      ctx.arc(cp.px, cp.py, rPx, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 3]);
      ctx.lineDashOffset = -t * 14;
      ctx.shadowColor = 'rgba(255, 77, 109, 0.85)';
      ctx.shadowBlur = 5 + pulse * 4;
      ctx.strokeStyle = '#ff4d6d';
      ctx.stroke();
      ctx.restore();
    }

    // 3. Item Boxes
    const itemBoxes = state.itemBoxes || [];
    ctx.fillStyle = '#54f0ff';
    for (let i = 0; i < itemBoxes.length; i++) {
      const box = itemBoxes[i];
      if (box.active === false) continue;
      const { px, py } = this.project(box.x, box.z);
      ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
    }

    // 4. Pulsing Golden Presents & Star Crown pickup
    const presents = state.presents || [];
    for (let i = 0; i < presents.length; i++) {
      const pr = presents[i];
      if (pr.active === false) continue;
      const { px, py } = this.project(pr.x, pr.z);
      const pPhase = 0.5 + 0.5 * Math.sin(t * 5.2 + i * 0.9);
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, 3.6 + pPhase * 1.4, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 214, 68, ${0.22 + pPhase * 0.24})`;
      ctx.fill();
      ctx.fillStyle = '#ffd644';
      ctx.fillRect(px - 2, py - 2, 4, 4);
      ctx.restore();
    }

    if (state.crownPos) {
      const cp = this.project(state.crownPos.x, state.crownPos.z);
      ctx.save();
      // Pulsing golden halo ring
      ctx.beginPath();
      ctx.arc(cp.px, cp.py, 6.2 + pulse * 3.2, 0, Math.PI * 2);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = `rgba(255, 214, 68, ${0.4 + pulse * 0.45})`;
      ctx.stroke();

      // Star Crown icon
      ctx.translate(cp.px, cp.py);
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const ang = (k / 10) * Math.PI * 2 - Math.PI / 2;
        const rad = k % 2 === 0 ? 5.2 : 2.3;
        const sx = Math.cos(ang) * rad;
        const sy = Math.sin(ang) * rad;
        if (k === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fillStyle = '#ffd644';
      ctx.fill();
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.restore();
    }

    // 4b. Open World Explore Markers (Golden Presents, Aurora Rings, Undiscovered Landmarks)
    if (Array.isArray(state.exploreMarkers)) {
      for (let i = 0; i < state.exploreMarkers.length; i++) {
        const m = state.exploreMarkers[i];
        const { px, py } = this.project(m.x, m.z);
        if (m.kind === 'present') {
          ctx.fillStyle = '#fde047';
          ctx.fillRect(px - 2, py - 2, 4, 4);
        } else if (m.kind === 'ring') {
          ctx.beginPath();
          ctx.arc(px, py, 2.8, 0, Math.PI * 2);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        } else if (m.kind === 'landmark') {
          ctx.beginPath();
          ctx.arc(px, py, 3.6 + pulse * 1.2, 0, Math.PI * 2);
          ctx.strokeStyle = '#f472b6';
          ctx.lineWidth = 1.3;
          ctx.stroke();
        }
      }
    }

    // 5. Vehicles (directional triangle chevrons: P1 cyan, P2 gold, AI rivals; draw P1/P2 on top)
    const vehicles = state.vehicles || [];
    let p1Ref = null;
    for (let i = 0; i < vehicles.length; i++) {
      if (vehicles[i]?.isPlayer) {
        p1Ref = vehicles[i];
        break;
      }
    }
    const isP2Vehicle = (v) => Boolean(
      v && v.isPlayer && (
        v.id === 'player2' ||
        v.id === 'p2' ||
        v.playerIndex === 1 ||
        (p1Ref && v !== p1Ref)
      )
    );

    const drawVehicle = (v) => {
      if (!v || v.eliminated || !v.position) return;
      const { px, py } = this.project(v.position.x, v.position.z);
      const fwd = v.forward || { x: 0, z: 1 };
      // Canvas Y is flipped relative to +Z, and chevron tip points along local +X
      const angle = Math.atan2(-(fwd.z || 0), fwd.x || 0);
      const isP2 = isP2Vehicle(v);
      const isP1 = Boolean(v.isPlayer && !isP2);

      ctx.save();
      ctx.translate(px, py);

      if (v.hasCrown) {
        ctx.beginPath();
        ctx.arc(0, 0, 7 + pulse * 2.2, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 214, 68, ${0.55 + pulse * 0.4})`;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      if (isP1 || isP2) {
        ctx.beginPath();
        ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
        ctx.fillStyle = isP1 ? 'rgba(61, 245, 255, 0.22)' : 'rgba(255, 214, 68, 0.24)';
        ctx.fill();
      }

      ctx.rotate(angle);
      const sz = (isP1 || isP2) ? 5.8 : 3.9;
      ctx.beginPath();
      ctx.moveTo(sz * 1.32, 0);
      ctx.lineTo(-sz * 0.85, -sz * 0.82);
      ctx.lineTo(-sz * 0.42, 0);
      ctx.lineTo(-sz * 0.85, sz * 0.82);
      ctx.closePath();

      ctx.fillStyle = isP1 ? '#3df5ff' : isP2 ? '#ffd644' : (v.color || '#ff5e6c');
      ctx.fill();
      if (isP1 || isP2) {
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = isP1 ? '#041322' : '#261804';
        ctx.stroke();
      }
      ctx.restore();
    };

    for (let i = 0; i < vehicles.length; i++) {
      if (!vehicles[i]?.isPlayer) drawVehicle(vehicles[i]);
    }
    for (let i = 0; i < vehicles.length; i++) {
      if (isP2Vehicle(vehicles[i])) drawVehicle(vehicles[i]);
    }
    for (let i = 0; i < vehicles.length; i++) {
      if (vehicles[i]?.isPlayer && !isP2Vehicle(vehicles[i])) drawVehicle(vehicles[i]);
    }
  }
}
