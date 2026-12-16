import { createTrackSample, SURFACE_IDS } from '../contracts.js';
import {
  buildParallelTransportFrames,
  catmullRomPointTo,
  catmullRomTangentTo,
  clamp,
  crossTo,
  dist3,
  distSq3,
  dot3,
  lerp,
  normalizeTo,
  vec3,
} from '../core/math.js';

function mod(a, n) {
  return ((a % n) + n) % n;
}

function wrapSigned(delta, length) {
  let d = delta;
  while (d > length * 0.5) d -= length;
  while (d < -length * 0.5) d += length;
  return d;
}

function smoothstep01(u) {
  const t = clamp(u, 0, 1);
  return t * t * (3 - 2 * t);
}

function isArcCrossed(cpS, prevS, currS, direction, totalLength) {
  if (direction >= 0) {
    if (currS >= prevS) {
      return cpS >= prevS && cpS <= currS;
    }
    // Wrapped across totalLength -> 0
    return cpS >= prevS || cpS <= currS;
  } else {
    if (currS <= prevS) {
      return cpS <= prevS && cpS >= currS;
    }
    // Wrapped across 0 -> totalLength
    return cpS <= prevS || cpS >= currS;
  }
}

/**
 * Pure 3D closed-loop Catmull-Rom track spline with parallel-transport frames,
 * O(1) spatial hash projection, 24 oriented checkpoints, >= 80% anti-cut validation,
 * reverse lap direction, wrong-way detection, recovery transforms, and branch splines.
 */
export class TrackSpline {
  /**
   * @param {object} trackDef
   */
  constructor(trackDef) {
    if (!trackDef || !Array.isArray(trackDef.nodes) || trackDef.nodes.length < 4) {
      throw new Error('TrackSpline requires at least 4 control nodes.');
    }

    this.id = trackDef.id || 'track';
    this.name = trackDef.name || this.id;
    this.closed = trackDef.closed !== false;
    this.sampleStepMeters = trackDef.sampleStepMeters || 4.0;
    this.checkpointCount = trackDef.checkpointCount || 24;
    this.defaultWidth = trackDef.defaultWidth || 20;
    this.sectors = trackDef.sectors || [];
    this.boostPads = trackDef.boostPads || [];
    this.itemBoxes = trackDef.itemBoxes || [];
    this.startGrid = trackDef.startGrid || [];
    this.nodes = trackDef.nodes;

    this.samples = [];
    this.totalLength = 0;
    this.checkpoints = [];
    this.branches = new Map();
    this._cellSize = 24;
    this._grid = new Map();

    this._buildMainSpline(trackDef);
    this._buildCheckpoints();
    this._buildSpatialHash();
    this._buildBranches(trackDef.branches || {});
  }

  _buildMainSpline(trackDef) {
    const nodes = trackDef.nodes;
    const n = nodes.length;
    const substeps = 40;
    const raw = [];
    const pTmp = vec3();
    const prevTmp = vec3();
    let accum = 0;

    for (let i = 0; i < n; i++) {
      const p0 = nodes[mod(i - 1, n)];
      const p1 = nodes[i];
      const p2 = nodes[mod(i + 1, n)];
      const p3 = nodes[mod(i + 2, n)];
      for (let k = 0; k < substeps; k++) {
        const u = k / substeps;
        catmullRomPointTo(pTmp, p0, p1, p2, p3, u);
        if (raw.length > 0) {
          accum += dist3(prevTmp, pTmp);
        }
        raw.push({ s: accum, nodeIdx: i, u, x: pTmp.x, y: pTmp.y, z: pTmp.z });
        prevTmp.x = pTmp.x;
        prevTmp.y = pTmp.y;
        prevTmp.z = pTmp.z;
      }
    }

    // Add closing length back to node 0
    const closingDist = dist3(prevTmp, nodes[0]);
    const rawTotalLength = accum + closingDist;
    raw.push({ s: rawTotalLength, nodeIdx: n - 1, u: 1, x: nodes[0].x, y: nodes[0].y, z: nodes[0].z });

    const sampleCount = Math.max(48, Math.round(rawTotalLength / this.sampleStepMeters));
    const step = rawTotalLength / sampleCount;

    const samples = [];
    let rawCursor = 0;

    for (let i = 0; i < sampleCount; i++) {
      const targetS = i * step;
      while (rawCursor < raw.length - 2 && raw[rawCursor + 1].s < targetS) {
        rawCursor++;
      }
      const r0 = raw[rawCursor];
      const r1 = raw[rawCursor + 1];
      const segLen = Math.max(1e-6, r1.s - r0.s);
      const frac = clamp((targetS - r0.s) / segLen, 0, 1);

      const nodeIdx = r0.nodeIdx;
      const uEnd = r1.nodeIdx === nodeIdx ? r1.u : 1;
      const u = lerp(r0.u, uEnd, frac);

      const p0 = nodes[mod(nodeIdx - 1, n)];
      const p1 = nodes[nodeIdx];
      const p2 = nodes[mod(nodeIdx + 1, n)];
      const p3 = nodes[mod(nodeIdx + 2, n)];

      const pos = vec3();
      const tangent = vec3();
      catmullRomPointTo(pos, p0, p1, p2, p3, u);
      catmullRomTangentTo(tangent, p0, p1, p2, p3, u);

      const smoothU = smoothstep01(u);
      const width = lerp(p1.width ?? this.defaultWidth, p2.width ?? this.defaultWidth, smoothU);
      const bankDeg = lerp(p1.bankDeg ?? 0, p2.bankDeg ?? 0, smoothU);

      const sample = createTrackSample();
      sample.index = i;
      sample.s = targetS;
      sample.t = targetS / rawTotalLength;
      sample.pos = pos;
      sample.tangent = tangent;
      sample.width = width;
      sample.halfWidth = width * 0.5;
      sample.bankRad = (bankDeg * Math.PI) / 180;
      sample.surfaceId = p1.surfaceId || SURFACE_IDS.ASPHALT;
      sample.sector = p1.sector || 'default';
      sample.zone = p1.zone || 'road';
      sample.x = pos.x;
      sample.y = pos.y;
      sample.z = pos.z;
      sample.yaw = Math.atan2(tangent.x, tangent.z);
      sample.distance = targetS;

      samples.push(sample);
    }

    // Recompute exact piecewise arc length across uniform samples for precision
    let exactS = 0;
    for (let i = 0; i < samples.length; i++) {
      if (i > 0) {
        exactS += dist3(samples[i - 1].pos, samples[i].pos);
      }
      samples[i].s = exactS;
      samples[i].distance = exactS;
    }
    const lastSeg = dist3(samples[samples.length - 1].pos, samples[0].pos);
    this.totalLength = exactS + lastSeg;

    for (let i = 0; i < samples.length; i++) {
      samples[i].t = samples[i].s / this.totalLength;
    }

    buildParallelTransportFrames(samples);

    // Compute curvature after frames are built
    const count = samples.length;
    for (let i = 0; i < count; i++) {
      const prev = samples[mod(i - 1, count)];
      const next = samples[mod(i + 1, count)];
      const span = Math.max(1e-3, dist3(prev.pos, samples[i].pos) + dist3(samples[i].pos, next.pos));
      const dtx = next.tangent.x - prev.tangent.x;
      const dty = next.tangent.y - prev.tangent.y;
      const dtz = next.tangent.z - prev.tangent.z;
      const dtMag = Math.hypot(dtx, dty, dtz);
      const sign = (dtx * samples[i].binormal.x + dty * samples[i].binormal.y + dtz * samples[i].binormal.z) >= 0 ? 1 : -1;
      samples[i].curvature = (dtMag / span) * sign;
      // Clean temporary scratch field from math.js helper
      delete samples[i]._baseNormal;
    }

    this.samples = samples;
  }

  _buildCheckpoints() {
    this.checkpoints = [];
    for (let i = 0; i < this.checkpointCount; i++) {
      const t = i / this.checkpointCount;
      const s = t * this.totalLength;
      const sampled = this.sampleAtS(s);
      this.checkpoints.push({
        index: i,
        s,
        t,
        sampleIndex: sampled.sampleIndex,
        pos: { ...sampled.pos },
        tangent: { ...sampled.tangent },
        normal: { ...sampled.normal },
        binormal: { ...sampled.binormal },
        width: sampled.width,
        halfWidth: sampled.halfWidth,
      });
    }
  }

  _cellKey(cx, cz) {
    return `${cx},${cz}`;
  }

  _buildSpatialHash() {
    this._grid.clear();
    const cs = this._cellSize;
    for (let i = 0; i < this.samples.length; i++) {
      const s = this.samples[i];
      const pad = s.halfWidth + 10;
      const minX = Math.floor((s.pos.x - pad) / cs);
      const maxX = Math.floor((s.pos.x + pad) / cs);
      const minZ = Math.floor((s.pos.z - pad) / cs);
      const maxZ = Math.floor((s.pos.z + pad) / cs);
      for (let cx = minX; cx <= maxX; cx++) {
        for (let cz = minZ; cz <= maxZ; cz++) {
          const key = this._cellKey(cx, cz);
          let bucket = this._grid.get(key);
          if (!bucket) {
            bucket = [];
            this._grid.set(key, bucket);
          }
          bucket.push(i);
        }
      }
    }
  }

  _interpBranchSamples(samples, s) {
    const last = samples.length - 1;
    const target = clamp(s, 0, samples[last].s || 0);
    let i1 = 1;
    while (i1 < last && samples[i1].s < target) i1++;
    const i0 = Math.max(0, i1 - 1);
    const s0 = samples[i0];
    const s1 = samples[i1];
    const span = Math.max(1e-4, (s1.s || 0) - (s0.s || 0));
    const u = clamp((target - (s0.s || 0)) / span, 0, 1);
    return {
      pos: {
        x: lerp(s0.pos.x, s1.pos.x, u),
        y: lerp(s0.pos.y, s1.pos.y, u),
        z: lerp(s0.pos.z, s1.pos.z, u),
      },
      tangent: normalizeTo(vec3(), {
        x: lerp(s0.tangent.x, s1.tangent.x, u),
        y: lerp(s0.tangent.y, s1.tangent.y, u),
        z: lerp(s0.tangent.z, s1.tangent.z, u),
      }, s0.tangent),
      width: lerp(s0.width, s1.width, u),
    };
  }

  _bezierPoint(p0, c0, c1, p1, u) {
    const v = 1 - u;
    const a = v * v * v;
    const b = 3 * v * v * u;
    const c = 3 * v * u * u;
    const d = u * u * u;
    return {
      x: a * p0.x + b * c0.x + c * c1.x + d * p1.x,
      y: a * p0.y + b * c0.y + c * c1.y + d * p1.y,
      z: a * p0.z + b * c0.z + c * c1.z + d * p1.z,
    };
  }

  _polylineLength(points) {
    let length = 0;
    for (let i = 1; i < points.length; i++) length += dist3(points[i - 1], points[i]);
    return length;
  }

  _polylineRadius(points) {
    let minR = Infinity;
    for (let i = 1; i < points.length - 1; i++) {
      const a = points[i - 1];
      const b = points[i];
      const c = points[i + 1];
      const ab = Math.hypot(b.x - a.x, b.z - a.z);
      const bc = Math.hypot(c.x - b.x, c.z - b.z);
      const ca = Math.hypot(a.x - c.x, a.z - c.z);
      const area = Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)) * 0.5;
      if (area < 1e-5 || ab < 1e-4 || bc < 1e-4) continue;
      const radius = (ab * bc * ca) / (4 * area);
      if (radius < minR) minR = radius;
    }
    return Number.isFinite(minR) ? minR : 999;
  }

  _samplePolyline(points, distance) {
    if (!points.length) return { x: 0, y: 0, z: 0 };
    if (distance <= 0) return { ...points[0] };
    let walked = 0;
    for (let i = 1; i < points.length; i++) {
      const seg = dist3(points[i - 1], points[i]);
      if (walked + seg >= distance || i === points.length - 1) {
        const u = seg > 1e-6 ? clamp((distance - walked) / seg, 0, 1) : 0;
        return {
          x: lerp(points[i - 1].x, points[i].x, u),
          y: lerp(points[i - 1].y, points[i].y, u),
          z: lerp(points[i - 1].z, points[i].z, u),
        };
      }
      walked += seg;
    }
    return { ...points[points.length - 1] };
  }

  _appendPoints(target, points, skipFirst) {
    const start = skipFirst ? 1 : 0;
    for (let i = start; i < points.length; i++) target.push(points[i]);
  }

  _parentSpanPoints(fromS, toS) {
    const length = Math.abs(toS - fromS);
    const steps = Math.max(2, Math.ceil(length / 2));
    const points = [];
    for (let i = 0; i <= steps; i++) {
      const sample = this.sampleAtS(fromS + (toS - fromS) * (i / steps));
      points.push({ x: sample.pos.x, y: sample.pos.y, z: sample.pos.z });
    }
    return points;
  }

  /**
   * Heading-matched curve between two road frames. Handle lengths are chosen
   * so the peel keeps a wide radius instead of hooking at the join.
   */
  _fitHeadingCurve(startPos, startTan, endPos, endTan) {
    const chord = Math.hypot(endPos.x - startPos.x, endPos.z - startPos.z);
    if (chord < 1.5) {
      return { points: [{ ...startPos }, { ...endPos }], minRadius: 999, length: chord };
    }
    let best = null;
    const steps = Math.max(18, Math.ceil(chord / 1.6));
    for (let a = 0.22; a <= 1.42; a += 0.06) {
      for (let b = 0.22; b <= 1.42; b += 0.06) {
        const h0 = Math.max(6, chord * a);
        const h1 = Math.max(6, chord * b);
        const c0 = {
          x: startPos.x + startTan.x * h0,
          y: startPos.y + (startTan.y || 0) * h0,
          z: startPos.z + startTan.z * h0,
        };
        const c1 = {
          x: endPos.x - endTan.x * h1,
          y: endPos.y - (endTan.y || 0) * h1,
          z: endPos.z - endTan.z * h1,
        };
        const points = [];
        let reverse = false;
        let prevDir = null;
        for (let i = 0; i <= steps; i++) {
          const point = this._bezierPoint(startPos, c0, c1, endPos, i / steps);
          if (points.length) {
            const prev = points[points.length - 1];
            const dx = point.x - prev.x;
            const dz = point.z - prev.z;
            const span = Math.hypot(dx, dz);
            if (span > 1e-4) {
              const dir = { x: dx / span, z: dz / span };
              if (prevDir && dir.x * prevDir.x + dir.z * prevDir.z < 0.2) reverse = true;
              prevDir = dir;
            }
          }
          points.push(point);
        }
        if (reverse) continue;
        const length = this._polylineLength(points);
        const minRadius = this._polylineRadius(points);
        const score = minRadius - Math.max(0, length - chord * 1.45) * 0.2;
        if (!best || score > best.score) best = { points, minRadius, length, score };
      }
    }
    return best || { points: [{ ...startPos }, { ...endPos }], minRadius: 1, length: chord };
  }

  _chooseJoinMerge(samples, lead, fromEnd) {
    const total = samples[samples.length - 1].s || 0;
    const maxMerge = Math.min(total * 0.46, Math.max(lead + 28, total - lead - 24));
    let best = null;
    for (let merge = lead + 32; merge <= maxMerge + 0.01; merge += 8) {
      let curve;
      if (!fromEnd) {
        const startProj = this.projectPoint(samples[0].pos);
        const start = this.sampleAtS(startProj.s + lead);
        const inner = this._interpBranchSamples(samples, merge);
        curve = this._fitHeadingCurve(start.pos, start.tangent, inner.pos, inner.tangent);
      } else {
        const endProj = this.projectPoint(samples[samples.length - 1].pos);
        const end = this.sampleAtS(endProj.s - lead);
        const inner = this._interpBranchSamples(samples, total - merge);
        curve = this._fitHeadingCurve(inner.pos, inner.tangent, end.pos, end.tangent);
      }
      const candidate = { merge, curve, minRadius: curve.minRadius };
      if (!best || candidate.minRadius > best.minRadius + 0.4) best = candidate;
      if (candidate.minRadius >= 16) return candidate;
    }
    return best;
  }

  _fitShortcutThroughMid(samples, lead) {
    const total = samples[samples.length - 1].s || 0;
    const startProj = this.projectPoint(samples[0].pos);
    const endProj = this.projectPoint(samples[samples.length - 1].pos);
    const start = this.sampleAtS(startProj.s + lead);
    const end = this.sampleAtS(endProj.s - lead);
    let best = null;
    for (const frac of [0.5, 0.42, 0.58]) {
      const mid = this._interpBranchSamples(samples, total * frac);
      const before = this._interpBranchSamples(samples, Math.max(0, total * frac - 8));
      const after = this._interpBranchSamples(samples, Math.min(total, total * frac + 8));
      const midTan = normalizeTo(vec3(), {
        x: after.pos.x - before.pos.x,
        y: after.pos.y - before.pos.y,
        z: after.pos.z - before.pos.z,
      }, mid.tangent);
      const first = this._fitHeadingCurve(start.pos, start.tangent, mid.pos, midTan);
      const second = this._fitHeadingCurve(mid.pos, midTan, end.pos, end.tangent);
      const points = first.points.concat(second.points.slice(1));
      const minRadius = Math.min(first.minRadius, second.minRadius, this._polylineRadius(points));
      if (!best || minRadius > best.minRadius) {
        best = { points, minRadius, start, end, startProj, endProj };
      }
    }
    return best;
  }

  _redistributeBranch(samples, points) {
    const source = samples.map((sample) => ({
      width: sample.width,
      halfWidth: sample.halfWidth,
      surfaceId: sample.surfaceId,
      bankRad: sample.bankRad,
    }));
    const length = Math.max(1e-3, this._polylineLength(points));
    const last = samples.length - 1;
    for (let i = 0; i <= last; i++) {
      const u = last > 0 ? i / last : 0;
      const pos = this._samplePolyline(points, length * u);
      const src = source[Math.round(u * last)];
      const sample = samples[i];
      sample.pos.x = pos.x;
      sample.pos.y = pos.y;
      sample.pos.z = pos.z;
      sample.x = pos.x;
      sample.y = pos.y;
      sample.z = pos.z;
      sample.width = src.width;
      sample.halfWidth = src.halfWidth;
      sample.surfaceId = src.surfaceId;
      sample.bankRad = src.bankRad;
      sample.s = length * u;
      sample.distance = sample.s;
      sample.t = u;
    }
    const mergedLen = samples[last].s || length;
    for (let i = 0; i <= last; i++) {
      const fromEnd = mergedLen - samples[i].s;
      if (samples[i].surfaceId === SURFACE_IDS.BLACK_ICE && (samples[i].s < 56 || fromEnd < 56)) {
        samples[i].surfaceId = SURFACE_IDS.SNOW_DUSTED;
      }
    }
  }

  /**
   * Replace the first and last stretch of a shortcut with a merge curve.
   * The curve leaves and rejoins along the parent heading, so a car can peel
   * off and rejoin without crossing the circuit sideways.
   */
  _mergeBranchJoins(samples) {
    if (!Array.isArray(samples) || samples.length < 6 || this.samples.length < 2) return;
    const last = samples.length - 1;
    const total = Math.max(1e-3, samples[last].s || 0);
    if (total < 56) return;
    const lead = 14;
    const startProj = this.projectPoint(samples[0].pos);
    const endProj = this.projectPoint(samples[last].pos);
    if (!startProj?.pos || !endProj?.pos || !startProj.tangent || !endProj.tangent) return;

    const entry = this._chooseJoinMerge(samples, lead, false);
    const exit = this._chooseJoinMerge(samples, lead, true);
    const room = total - 28;
    const endRadius = Math.min(entry?.minRadius || 0, exit?.minRadius || 0);
    const endsFit = entry && exit && entry.merge + exit.merge <= room;
    let points = null;

    if (endsFit && endRadius >= 13.5) {
      const entryLead = this._parentSpanPoints(startProj.s, startProj.s + lead);
      const exitLead = this._parentSpanPoints(endProj.s - lead, endProj.s);
      points = [];
      this._appendPoints(points, entryLead, false);
      this._appendPoints(points, entry.curve.points, true);
      const interiorFrom = entry.merge;
      const interiorTo = total - exit.merge;
      if (interiorTo - interiorFrom > 6) {
        const steps = Math.max(2, Math.ceil((interiorTo - interiorFrom) / 3));
        for (let i = 1; i < steps; i++) {
          const hit = this._interpBranchSamples(samples, interiorFrom + (interiorTo - interiorFrom) * (i / steps));
          points.push({ x: hit.pos.x, y: hit.pos.y, z: hit.pos.z });
        }
        const innerEnd = this._interpBranchSamples(samples, interiorTo);
        points.push({ x: innerEnd.pos.x, y: innerEnd.pos.y, z: innerEnd.pos.z });
      }
      this._appendPoints(points, exit.curve.points, true);
      this._appendPoints(points, exitLead, true);
    } else {
      const full = this._fitShortcutThroughMid(samples, lead);
      if (full && (!endsFit || full.minRadius >= endRadius)) {
        points = [];
        this._appendPoints(points, this._parentSpanPoints(full.startProj.s, full.startProj.s + lead), false);
        this._appendPoints(points, full.points, true);
        this._appendPoints(points, this._parentSpanPoints(full.endProj.s - lead, full.endProj.s), true);
      } else if (endsFit) {
        points = [];
        this._appendPoints(points, this._parentSpanPoints(startProj.s, startProj.s + lead), false);
        this._appendPoints(points, entry.curve.points, true);
        this._appendPoints(points, exit.curve.points, true);
        this._appendPoints(points, this._parentSpanPoints(endProj.s - lead, endProj.s), true);
      }
    }
    if (!points || points.length < 4) return;
    this._redistributeBranch(samples, points);
  }

  _smoothBranchHeights(samples) {
    if (!Array.isArray(samples) || samples.length < 6) return;
    const last = samples.length - 1;
    const heightAt = (i) => samples[i].pos.y;
    const span = (i, j) => Math.max(0.4, Math.hypot(samples[j].pos.x - samples[i].pos.x, samples[j].pos.z - samples[i].pos.z));
    for (let pass = 0; pass < 10; pass++) {
      const next = samples.map((sample) => sample.pos.y);
      for (let i = 2; i <= last - 2; i++) {
        const gradeIn = Math.abs(heightAt(i) - heightAt(i - 1)) / span(i - 1, i);
        const gradeOut = Math.abs(heightAt(i + 1) - heightAt(i)) / span(i, i + 1);
        if (gradeIn < 0.11 && gradeOut < 0.11) continue;
        next[i] = heightAt(i - 2) * 0.12 + heightAt(i - 1) * 0.28 + heightAt(i) * 0.2 + heightAt(i + 1) * 0.28 + heightAt(i + 2) * 0.12;
      }
      for (let i = 2; i <= last - 2; i++) {
        samples[i].pos.y = next[i];
        samples[i].y = next[i];
      }
    }
  }

  clampBranchHeightsToTerrain(heightAt) {
    if (typeof heightAt !== 'function') return;
    for (const branch of this.getAllBranches()) {
      const samples = branch.samples;
      if (!samples || samples.length < 3) continue;
      let changed = false;
      for (let i = 1; i < samples.length - 1; i++) {
        const sample = samples[i];
        if (sample.pos.y > 14.2) continue;
        const terr = heightAt(sample.pos.x, sample.pos.z);
        if (!Number.isFinite(terr)) continue;
        const maxY = terr + 0.56;
        if (sample.pos.y > maxY) {
          sample.pos.y = maxY;
          sample.y = maxY;
          changed = true;
        }
      }
      if (!changed) continue;
      const last = samples.length - 1;
      for (let i = 0; i <= last; i++) {
        const prev = samples[Math.max(0, i - 1)];
        const next = samples[Math.min(last, i + 1)];
        normalizeTo(samples[i].tangent, {
          x: next.pos.x - prev.pos.x,
          y: next.pos.y - prev.pos.y,
          z: next.pos.z - prev.pos.z,
        }, samples[i].tangent);
        samples[i].yaw = Math.atan2(samples[i].tangent.x, samples[i].tangent.z);
      }
    }
  }

  /**
   * Seat shortcut joins on the parent road, then merge heading so the ribbon
   * peels off and rejoins along the circuit instead of crossing it sideways.
   */
  _seatBranchEndsOnParent(samples) {
    if (!Array.isArray(samples) || samples.length < 3 || this.samples.length < 2) return;
    this._mergeBranchJoins(samples);
    const last = samples.length - 1;
    for (let i = 0; i <= last; i++) {
      const sample = samples[i];
      const seated = this.projectPoint(sample.pos);
      if (!seated?.pos) continue;
      const dist = Math.hypot(sample.pos.x - seated.pos.x, sample.pos.z - seated.pos.z);
      if (dist > (seated.halfWidth || 10) + 8) continue;
      const surfY = seated.pos.y + (seated.binormal?.y || 0) * (seated.lateralOffset || 0);
      const w = 1 - smoothstep01((dist - (seated.halfWidth || 10)) / 8);
      sample.pos.y = lerp(sample.pos.y, surfY, Math.max(0, w));
      sample.y = sample.pos.y;
    }

    this._smoothBranchHeights(samples);

    for (let i = 0; i <= last; i++) {
      const prev = samples[Math.max(0, i - 1)];
      const next = samples[Math.min(last, i + 1)];
      const tx = next.pos.x - prev.pos.x;
      const ty = next.pos.y - prev.pos.y;
      const tz = next.pos.z - prev.pos.z;
      normalizeTo(samples[i].tangent, { x: tx, y: ty, z: tz }, samples[i].tangent);
      samples[i].yaw = Math.atan2(samples[i].tangent.x, samples[i].tangent.z);
    }
    const startProj = this.projectPoint(samples[0].pos);
    const endProj = this.projectPoint(samples[last].pos);
    if (startProj?.tangent) {
      samples[0].tangent.x = startProj.tangent.x;
      samples[0].tangent.y = startProj.tangent.y;
      samples[0].tangent.z = startProj.tangent.z;
      samples[0].yaw = Math.atan2(samples[0].tangent.x, samples[0].tangent.z);
    }
    if (endProj?.tangent) {
      samples[last].tangent.x = endProj.tangent.x;
      samples[last].tangent.y = endProj.tangent.y;
      samples[last].tangent.z = endProj.tangent.z;
      samples[last].yaw = Math.atan2(samples[last].tangent.x, samples[last].tangent.z);
    }
    buildParallelTransportFrames(samples);
    this._alignBranchFramesToParent(samples);
    for (let i = 0; i <= last; i++) {
      const prev = samples[Math.max(0, i - 1)];
      const next = samples[Math.min(last, i + 1)];
      const span = Math.max(1e-3, dist3(prev.pos, samples[i].pos) + dist3(samples[i].pos, next.pos));
      const dtx = next.tangent.x - prev.tangent.x;
      const dty = next.tangent.y - prev.tangent.y;
      const dtz = next.tangent.z - prev.tangent.z;
      const dtMag = Math.hypot(dtx, dty, dtz);
      const sign = (dtx * samples[i].binormal.x + dty * samples[i].binormal.y + dtz * samples[i].binormal.z) >= 0 ? 1 : -1;
      samples[i].curvature = (dtMag / span) * sign;
      delete samples[i]._baseNormal;
    }
  }

  /**
   * Lay the shortcut ribbon on the parent road plane at each join.
   * Matching only the centerline left a flat shortcut crossing a banked road,
   * so one edge hovered and the other cut into the circuit.
   */
  _alignBranchFramesToParent(samples) {
    if (!Array.isArray(samples) || samples.length < 2 || this.samples.length < 2) return;
    const joinMeters = 36;
    const last = samples.length - 1;
    const total = Math.max(1e-3, samples[last].s || 0);
    const targetBin = vec3();
    const targetNrm = vec3();
    const blendedBin = vec3();
    const blendedNrm = vec3();

    for (let i = 0; i <= last; i++) {
      const sample = samples[i];
      const edge = Math.min(sample.s || 0, total - (sample.s || 0));
      const nearEnd = 1 - smoothstep01(edge / joinMeters);
      const proj = this.projectPoint(sample.pos);
      if (!proj?.normal || !proj?.binormal || !sample.tangent) continue;
      const dist = Math.hypot(sample.pos.x - proj.pos.x, sample.pos.z - proj.pos.z);
      const half = proj.halfWidth || 10;
      const overlap = 1 - smoothstep01((dist - half) / 8);
      const peel = nearEnd * (1 - smoothstep01(Math.max(0, dist - half) / 14));
      const blend = Math.max(dist <= half + 0.75 ? 1 : 0, peel);
      if (blend <= 0.001) continue;

      crossTo(targetBin, proj.normal, sample.tangent);
      normalizeTo(targetBin, targetBin, sample.binormal);
      if (dot3(targetBin, sample.binormal) < 0) {
        targetBin.x *= -1;
        targetBin.y *= -1;
        targetBin.z *= -1;
      }
      crossTo(targetNrm, sample.tangent, targetBin);
      normalizeTo(targetNrm, targetNrm, sample.normal);
      if (targetNrm.y < 0 && sample.normal.y >= 0) {
        targetNrm.x *= -1;
        targetNrm.y *= -1;
        targetNrm.z *= -1;
        targetBin.x *= -1;
        targetBin.y *= -1;
        targetBin.z *= -1;
      }

      blendedBin.x = lerp(sample.binormal.x, targetBin.x, blend);
      blendedBin.y = lerp(sample.binormal.y, targetBin.y, blend);
      blendedBin.z = lerp(sample.binormal.z, targetBin.z, blend);
      const along = dot3(blendedBin, sample.tangent);
      blendedBin.x -= sample.tangent.x * along;
      blendedBin.y -= sample.tangent.y * along;
      blendedBin.z -= sample.tangent.z * along;
      normalizeTo(sample.binormal, blendedBin, sample.binormal);

      crossTo(sample.normal, sample.tangent, sample.binormal);
      normalizeTo(sample.normal, sample.normal, sample.normal.y < 0 ? blendedNrm : sample.normal);
      if (sample.normal.y < 0) {
        sample.normal.x *= -1;
        sample.normal.y *= -1;
        sample.normal.z *= -1;
        sample.binormal.x *= -1;
        sample.binormal.y *= -1;
        sample.binormal.z *= -1;
      }
      sample.bankRad = Math.atan2(sample.binormal.y, Math.max(0.15, sample.normal.y));
    }
  }

  _buildBranches(branchDefs) {
    this.branches.clear();
    for (const [key, def] of Object.entries(branchDefs)) {
      if (!def || !Array.isArray(def.nodes) || def.nodes.length < 2) continue;
      const branch = this._compileOpenBranch(key, def);
      this.branches.set(branch.id, branch);
      if (key !== branch.id) {
        this.branches.set(key, branch);
      }
    }
  }

  _compileOpenBranch(key, def) {
    const nodes = def.nodes;
    const n = nodes.length;
    const substeps = 24;
    const raw = [];
    const pTmp = vec3();
    const prevTmp = vec3();
    let accum = 0;

    for (let i = 0; i < n - 1; i++) {
      const p0 = nodes[Math.max(0, i - 1)];
      const p1 = nodes[i];
      const p2 = nodes[i + 1];
      const p3 = nodes[Math.min(n - 1, i + 2)];
      for (let k = 0; k < substeps; k++) {
        const u = k / substeps;
        catmullRomPointTo(pTmp, p0, p1, p2, p3, u);
        if (raw.length > 0) accum += dist3(prevTmp, pTmp);
        raw.push({ s: accum, nodeIdx: i, u });
        prevTmp.x = pTmp.x;
        prevTmp.y = pTmp.y;
        prevTmp.z = pTmp.z;
      }
    }
    const endNode = nodes[n - 1];
    accum += dist3(prevTmp, endNode);
    raw.push({ s: accum, nodeIdx: n - 2, u: 1 });

    const sampleCount = Math.max(12, Math.round(accum / this.sampleStepMeters));
    const step = accum / sampleCount;
    const samples = [];
    let cursor = 0;

    for (let i = 0; i <= sampleCount; i++) {
      const targetS = Math.min(accum, i * step);
      while (cursor < raw.length - 2 && raw[cursor + 1].s < targetS) cursor++;
      const r0 = raw[cursor];
      const r1 = raw[cursor + 1];
      const segLen = Math.max(1e-6, r1.s - r0.s);
      const frac = clamp((targetS - r0.s) / segLen, 0, 1);
      const nodeIdx = r0.nodeIdx;
      const uEnd = r1.nodeIdx === nodeIdx ? r1.u : 1;
      const u = lerp(r0.u, uEnd, frac);

      const p0 = nodes[Math.max(0, nodeIdx - 1)];
      const p1 = nodes[nodeIdx];
      const p2 = nodes[nodeIdx + 1];
      const p3 = nodes[Math.min(n - 1, nodeIdx + 2)];

      const pos = vec3();
      const tangent = vec3();
      catmullRomPointTo(pos, p0, p1, p2, p3, u);
      catmullRomTangentTo(tangent, p0, p1, p2, p3, u);

      const width = lerp(p1.width ?? 12, p2.width ?? 12, smoothstep01(u));
      const bankDeg = lerp(p1.bankDeg ?? 0, p2.bankDeg ?? 0, smoothstep01(u));
      const sample = createTrackSample();
      sample.index = i;
      sample.s = targetS;
      sample.t = accum > 0 ? targetS / accum : 0;
      sample.pos = pos;
      sample.tangent = tangent;
      sample.width = width;
      sample.halfWidth = width * 0.5;
      sample.bankRad = (bankDeg * Math.PI) / 180;
      sample.surfaceId = p1.surfaceId || def.surfaceId || SURFACE_IDS.BLACK_ICE;
      sample.zone = 'branch';
      sample.x = pos.x;
      sample.y = pos.y;
      sample.z = pos.z;
      sample.yaw = Math.atan2(tangent.x, tangent.z);
      sample.distance = targetS;
      samples.push(sample);
    }

    buildParallelTransportFrames(samples);
    for (const s of samples) delete s._baseNormal;
    this._seatBranchEndsOnParent(samples);
    const seatedLength = samples.length ? samples[samples.length - 1].s : accum;

    let entryT = def.entryT ?? 0;
    let exitT = def.exitT ?? 0;
    if (samples.length >= 2 && this.samples.length > 0 && this.totalLength > 0) {
      const pEntry = this.projectPoint(samples[0].pos);
      const pExit = this.projectPoint(samples[samples.length - 1].pos);
      if (Number.isFinite(pEntry?.t)) entryT = pEntry.t;
      if (Number.isFinite(pExit?.t)) exitT = pExit.t;
    }

    return {
      id: def.id || key,
      name: def.name || key,
      entryT,
      exitT,
      side: def.side || 'inside',
      surfaceId: def.surfaceId || SURFACE_IDS.BLACK_ICE,
      totalLength: seatedLength,
      samples,
    };
  }

  /**
   * Sample interpolated spline frame at arc length s (wraps smoothly on closed track).
   * @param {number} s
   */
  sampleAtS(s) {
    const N = this.samples.length;
    const wrappedS = mod(s, this.totalLength);
    // Binary search by s
    let lo = 0;
    let hi = N - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (this.samples[mid].s <= wrappedS) lo = mid;
      else hi = mid - 1;
    }
    const i0 = lo;
    const i1 = (i0 + 1) % N;
    const s0 = this.samples[i0];
    const s1 = this.samples[i1];
    const segLen = i1 === 0 ? this.totalLength - s0.s : s1.s - s0.s;
    const u = segLen > 1e-6 ? clamp((wrappedS - s0.s) / segLen, 0, 1) : 0;

    return this._interpolateSamples(s0, s1, u, wrappedS, i0);
  }

  /**
   * Sample interpolated spline frame at normalized progress t in [0, 1).
   * @param {number} t
   */
  sampleAtT(t) {
    return this.sampleAtS(mod(t, 1) * this.totalLength);
  }

  _interpolateSamples(s0, s1, u, sValue, sampleIndex) {
    const pos = {
      x: lerp(s0.pos.x, s1.pos.x, u),
      y: lerp(s0.pos.y, s1.pos.y, u),
      z: lerp(s0.pos.z, s1.pos.z, u),
    };
    const tangent = normalizeTo(
      vec3(),
      {
        x: lerp(s0.tangent.x, s1.tangent.x, u),
        y: lerp(s0.tangent.y, s1.tangent.y, u),
        z: lerp(s0.tangent.z, s1.tangent.z, u),
      },
      s0.tangent
    );
    const normal = normalizeTo(
      vec3(),
      {
        x: lerp(s0.normal.x, s1.normal.x, u),
        y: lerp(s0.normal.y, s1.normal.y, u),
        z: lerp(s0.normal.z, s1.normal.z, u),
      },
      s0.normal
    );
    const binormal = normalizeTo(
      vec3(),
      {
        x: lerp(s0.binormal.x, s1.binormal.x, u),
        y: lerp(s0.binormal.y, s1.binormal.y, u),
        z: lerp(s0.binormal.z, s1.binormal.z, u),
      },
      s0.binormal
    );
    const width = lerp(s0.width, s1.width, u);
    return {
      sampleIndex,
      s: sValue,
      t: sValue / this.totalLength,
      pos,
      tangent,
      normal,
      binormal,
      width,
      halfWidth: width * 0.5,
      bankRad: lerp(s0.bankRad, s1.bankRad, u),
      curvature: lerp(s0.curvature, s1.curvature, u),
      surfaceId: u < 0.5 ? s0.surfaceId : s1.surfaceId,
      sector: u < 0.5 ? s0.sector : s1.sector,
      zone: u < 0.5 ? s0.zone : s1.zone,
      x: pos.x,
      y: pos.y,
      z: pos.z,
      yaw: Math.atan2(tangent.x, tangent.z),
      distance: sValue,
    };
  }

  /**
   * O(1) spatial hash projection of a 3D world point onto the closed spline.
   * @param {{x:number,y:number,z:number}} pos
   * @param {number} [hintIdx=-1]
   */
  projectPoint(pos, hintIdx = -1) {
    const N = this.samples.length;
    if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y) || !Number.isFinite(pos.z)) {
      return this._refineProjection(this.samples[0].pos, 0);
    }
    let bestIdx = -1;
    let bestDistSq = Infinity;

    // 1. O(1) temporal hint window
    if (hintIdx >= 0 && hintIdx < N) {
      const windowRadius = 10;
      let bestOffset = 0;
      for (let off = -windowRadius; off <= windowRadius; off++) {
        const idx = mod(hintIdx + off, N);
        const dSq = distSq3(pos, this.samples[idx].pos);
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = idx;
          bestOffset = off;
        }
      }
      // Accept hint if interior to window and reasonably close to the road
      const bound = this.samples[bestIdx].halfWidth + 14;
      if (Math.abs(bestOffset) < windowRadius && bestDistSq <= bound * bound) {
        return this._refineProjection(pos, bestIdx);
      }
    }

    // 2. O(1) spatial hash grid lookup (center cell, then 3x3 neighborhood)
    const cx = Math.floor(pos.x / this._cellSize);
    const cz = Math.floor(pos.z / this._cellSize);
    const centerBucket = this._grid.get(this._cellKey(cx, cz));
    if (centerBucket && centerBucket.length > 0) {
      for (let k = 0; k < centerBucket.length; k++) {
        const idx = centerBucket[k];
        const dSq = distSq3(pos, this.samples[idx].pos);
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = idx;
        }
      }
    }

    if (bestIdx < 0 || bestDistSq > 400) {
      for (let ox = -1; ox <= 1; ox++) {
        for (let oz = -1; oz <= 1; oz++) {
          if (ox === 0 && oz === 0) continue;
          const bucket = this._grid.get(this._cellKey(cx + ox, cz + oz));
          if (!bucket) continue;
          for (let k = 0; k < bucket.length; k++) {
            const idx = bucket[k];
            const dSq = distSq3(pos, this.samples[idx].pos);
            if (dSq < bestDistSq) {
              bestDistSq = dSq;
              bestIdx = idx;
            }
          }
        }
      }
    }

    // 3. Fallback full scan only when far outside all track corridors
    if (bestIdx < 0) {
      for (let i = 0; i < N; i++) {
        const dSq = distSq3(pos, this.samples[i].pos);
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = i;
        }
      }
    }

    return this._refineProjection(pos, bestIdx);
  }

  _refineProjection(pos, bestIdx) {
    const N = this.samples.length;
    const prevIdx = mod(bestIdx - 1, N);
    const nextIdx = mod(bestIdx + 1, N);

    const candA = this._projectOnSegment(pos, prevIdx, bestIdx);
    const candB = this._projectOnSegment(pos, bestIdx, nextIdx);
    const chosen = candA.distSq <= candB.distSq ? candA : candB;

    const frame = this._interpolateSamples(
      this.samples[chosen.i0],
      this.samples[chosen.i1],
      chosen.u,
      chosen.s,
      chosen.u < 0.5 ? chosen.i0 : chosen.i1
    );

    const dx = pos.x - frame.pos.x;
    const dy = pos.y - frame.pos.y;
    const dz = pos.z - frame.pos.z;
    const lateralOffset = dx * frame.binormal.x + dy * frame.binormal.y + dz * frame.binormal.z;
    const verticalOffset = dx * frame.normal.x + dy * frame.normal.y + dz * frame.normal.z;
    const distToCenter = Math.hypot(dx, dy, dz);

    return {
      ...frame,
      lateralOffset,
      verticalOffset,
      distanceToCenterline: distToCenter,
      isOnTrack: Math.abs(lateralOffset) <= frame.halfWidth + 1.5 && Math.abs(verticalOffset) <= 8.0,
    };
  }

  _projectOnSegment(pos, i0, i1) {
    const a = this.samples[i0];
    const b = this.samples[i1];
    const abx = b.pos.x - a.pos.x;
    const aby = b.pos.y - a.pos.y;
    const abz = b.pos.z - a.pos.z;
    const apx = pos.x - a.pos.x;
    const apy = pos.y - a.pos.y;
    const apz = pos.z - a.pos.z;
    const abLenSq = abx * abx + aby * aby + abz * abz;
    const u = abLenSq > 1e-7 ? clamp((apx * abx + apy * aby + apz * abz) / abLenSq, 0, 1) : 0;

    const px = a.pos.x + abx * u;
    const py = a.pos.y + aby * u;
    const pz = a.pos.z + abz * u;
    const dx = pos.x - px;
    const dy = pos.y - py;
    const dz = pos.z - pz;
    const segArc = i1 === 0 ? this.totalLength - a.s : b.s - a.s;
    const s = mod(a.s + segArc * u, this.totalLength);

    return {
      i0,
      i1,
      u,
      s,
      distSq: dx * dx + dy * dy + dz * dz,
    };
  }

  /**
   * Retrieve an alternate shortcut/shelf branch by id.
   * @param {string} branchId
   */
  getBranch(branchId) {
    return this.branches.get(branchId) || null;
  }

  /**
   * Return unique list of compiled branch descriptors.
   */
  getAllBranches() {
    const seen = new Set();
    const out = [];
    for (const branch of this.branches.values()) {
      if (!seen.has(branch.id)) {
        seen.add(branch.id);
        out.push(branch);
      }
    }
    return out;
  }

  /**
   * Sample a branch spline at normalized u in [0, 1].
   * @param {string} branchId
   * @param {number} t
   */
  sampleBranchAt(branchId, t) {
    const branch = this.getBranch(branchId);
    if (!branch || branch.samples.length === 0) return null;
    const clampedT = clamp(t, 0, 1);
    const fIdx = clampedT * (branch.samples.length - 1);
    const i0 = Math.floor(fIdx);
    const i1 = Math.min(branch.samples.length - 1, i0 + 1);
    const u = fIdx - i0;
    const s0 = branch.samples[i0];
    const s1 = branch.samples[i1];
    return {
      branchId: branch.id,
      s: lerp(s0.s, s1.s, u),
      t: clampedT,
      pos: {
        x: lerp(s0.pos.x, s1.pos.x, u),
        y: lerp(s0.pos.y, s1.pos.y, u),
        z: lerp(s0.pos.z, s1.pos.z, u),
      },
      tangent: normalizeTo(
        vec3(),
        {
          x: lerp(s0.tangent.x, s1.tangent.x, u),
          y: lerp(s0.tangent.y, s1.tangent.y, u),
          z: lerp(s0.tangent.z, s1.tangent.z, u),
        },
        s0.tangent
      ),
      normal: normalizeTo(
        vec3(),
        {
          x: lerp(s0.normal.x, s1.normal.x, u),
          y: lerp(s0.normal.y, s1.normal.y, u),
          z: lerp(s0.normal.z, s1.normal.z, u),
        },
        s0.normal
      ),
      binormal: normalizeTo(
        vec3(),
        {
          x: lerp(s0.binormal.x, s1.binormal.x, u),
          y: lerp(s0.binormal.y, s1.binormal.y, u),
          z: lerp(s0.binormal.z, s1.binormal.z, u),
        },
        s0.binormal
      ),
      width: lerp(s0.width, s1.width, u),
      halfWidth: lerp(s0.halfWidth, s1.halfWidth, u),
      surfaceId: u < 0.5 ? s0.surfaceId : s1.surfaceId,
    };
  }

  /**
   * Sample a branch at arc length s, clamped to the shortcut.
   * @param {string} branchId
   * @param {number} s
   */
  sampleBranchAtS(branchId, s) {
    const branch = this.getBranch(branchId);
    if (!branch || branch.samples.length === 0) return null;
    const hit = this._interpBranchSamples(branch.samples, s);
    const clampedS = clamp(s, 0, branch.totalLength || 0);
    const t = branch.totalLength > 0 ? clampedS / branch.totalLength : 0;
    const framed = this.sampleBranchAt(branchId, t);
    return {
      ...framed,
      s: clampedS,
      t,
      pos: hit.pos,
      tangent: hit.tangent,
      width: hit.width,
      halfWidth: hit.width * 0.5,
    };
  }

  /**
   * Project a world position onto a specific alternate branch.
   * @param {string} branchId
   * @param {{x:number,y:number,z:number}} pos
   */
  projectToBranch(branchId, pos) {
    const branch = this.getBranch(branchId);
    if (!branch || !pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y) || !Number.isFinite(pos.z)) return null;
    const samples = branch.samples;
    let bestIdx = 0;
    let bestDistSq = Infinity;
    for (let i = 0; i < samples.length; i++) {
      const dSq = distSq3(pos, samples[i].pos);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }
    const projectSeg = (i0, i1) => {
      const a = samples[i0];
      const b = samples[i1];
      const abx = b.pos.x - a.pos.x;
      const aby = b.pos.y - a.pos.y;
      const abz = b.pos.z - a.pos.z;
      const lenSq = abx * abx + aby * aby + abz * abz;
      const u = lenSq > 1e-7
        ? clamp(((pos.x - a.pos.x) * abx + (pos.y - a.pos.y) * aby + (pos.z - a.pos.z) * abz) / lenSq, 0, 1)
        : 0;
      const px = a.pos.x + abx * u;
      const py = a.pos.y + aby * u;
      const pz = a.pos.z + abz * u;
      const dx = pos.x - px;
      const dy = pos.y - py;
      const dz = pos.z - pz;
      return { i0, i1, u, distSq: dx * dx + dy * dy + dz * dz };
    };
    const candA = bestIdx > 0 ? projectSeg(bestIdx - 1, bestIdx) : projectSeg(0, Math.min(1, samples.length - 1));
    const candB = bestIdx < samples.length - 1 ? projectSeg(bestIdx, bestIdx + 1) : candA;
    const chosen = candA.distSq <= candB.distSq ? candA : candB;
    const s0 = samples[chosen.i0];
    const s1 = samples[chosen.i1];
    const u = chosen.u;
    const samplePos = {
      x: lerp(s0.pos.x, s1.pos.x, u),
      y: lerp(s0.pos.y, s1.pos.y, u),
      z: lerp(s0.pos.z, s1.pos.z, u),
    };
    const tangent = normalizeTo(vec3(), {
      x: lerp(s0.tangent.x, s1.tangent.x, u),
      y: lerp(s0.tangent.y, s1.tangent.y, u),
      z: lerp(s0.tangent.z, s1.tangent.z, u),
    }, s0.tangent);
    const normal = normalizeTo(vec3(), {
      x: lerp(s0.normal.x, s1.normal.x, u),
      y: lerp(s0.normal.y, s1.normal.y, u),
      z: lerp(s0.normal.z, s1.normal.z, u),
    }, s0.normal);
    const binormal = normalizeTo(vec3(), {
      x: lerp(s0.binormal.x, s1.binormal.x, u),
      y: lerp(s0.binormal.y, s1.binormal.y, u),
      z: lerp(s0.binormal.z, s1.binormal.z, u),
    }, s0.binormal);
    const halfWidth = lerp(s0.halfWidth, s1.halfWidth, u);
    const width = lerp(s0.width, s1.width, u);
    const dx = pos.x - samplePos.x;
    const dy = pos.y - samplePos.y;
    const dz = pos.z - samplePos.z;
    const lateralOffset = dx * binormal.x + dy * binormal.y + dz * binormal.z;
    const verticalOffset = dx * normal.x + dy * normal.y + dz * normal.z;
    return {
      branchId: branch.id,
      sampleIndex: u < 0.5 ? chosen.i0 : chosen.i1,
      s: lerp(s0.s, s1.s, u),
      t: lerp(s0.t, s1.t, u),
      pos: samplePos,
      tangent,
      normal,
      binormal,
      width,
      halfWidth,
      surfaceId: u < 0.5 ? s0.surfaceId : s1.surfaceId,
      zone: 'branch',
      lateralOffset,
      verticalOffset,
      distanceToCenterline: Math.sqrt(chosen.distSq),
      isOnBranch: Math.abs(lateralOffset) <= halfWidth + 1.5 && Math.abs(verticalOffset) <= 6.0,
    };
  }

  /**
   * Project onto main spline or closer active shortcut/shelf branch.
   * @param {{x:number,y:number,z:number}} pos
   * @param {number} [hintIdx=-1]
   */
  projectWithBranches(pos, hintIdx = -1) {
    const mainProj = this.projectPoint(pos, hintIdx);
    let best = { source: 'main', ...mainProj };
    for (const branch of this.getAllBranches()) {
      const bProj = this.projectToBranch(branch.id, pos);
      if (bProj && bProj.isOnBranch && bProj.distanceToCenterline < best.distanceToCenterline) {
        best = { source: branch.id, ...bProj };
      }
    }
    return best;
  }

  /**
   * Create per-racer lap & checkpoint anti-cut tracking state.
   * @param {number} [direction=1] +1 for forward, -1 for reverse
   */
  createProgressState(direction = 1) {
    const dir = direction < 0 ? -1 : 1;
    return {
      direction: dir,
      initialized: false,
      hasCrossedStart: false,
      lap: 1,
      completedLaps: 0,
      lastS: 0,
      lastSampleIdx: -1,
      checkpointsHit: new Uint8Array(this.checkpointCount),
      checkpointCountHit: 0,
      requiredCheckpoints: Math.ceil(this.checkpointCount * 0.8),
      lapProgress: 0,
      totalProgress: 0,
      wrongWay: false,
      lastLapRejected: false,
      lastProjection: null,
    };
  }

  /**
   * Update lap progress, >= 80% checkpoint anti-cut validation, and wrong-way detection.
   * @param {ReturnType<TrackSpline['createProgressState']>} state
   * @param {{x:number,y:number,z:number}} pos
   * @param {{ forward?: {x:number,y:number,z:number} }} [options]
   */
  updateLapProgress(state, pos, options = {}) {
    const proj = this.projectPoint(pos, state.lastSampleIdx);
    state.lastProjection = proj;
    const currS = proj.s;
    const dir = state.direction;
    const N = this.checkpointCount;

    if (!state.initialized) {
      state.initialized = true;
      state.lastS = currS;
      state.lastSampleIdx = proj.sampleIndex;
      // Mark checkpoint 0 if spawning on/near start grid
      if (currS < 35 || currS > this.totalLength - 45) {
        state.checkpointsHit[0] = 1;
        state.checkpointCountHit = 1;
      }
      const rawProg = dir > 0 ? currS / this.totalLength : mod(this.totalLength - currS, this.totalLength) / this.totalLength;
      state.lapProgress = (rawProg > 0.85 && state.checkpointCountHit < 4) ? 0 : rawProg;
      state.totalProgress = state.completedLaps + (rawProg > 0.85 && state.checkpointCountHit < 4 ? rawProg - 1 : rawProg);
      return {
        lapCompleted: false,
        lapRejected: false,
        wrongWay: false,
        projection: proj,
      };
    }

    const prevS = state.lastS;
    const ds = wrapSigned(currS - prevS, this.totalLength);
    const forwardDs = ds * dir;
    let lapCompleted = false;
    let lapRejected = false;

    // Only credit checkpoints for continuous forward movement (blocks teleport/massive shortcuts)
    const maxStepAllowed = this.totalLength * 0.25;
    let onValidCorridor = proj.distanceToCenterline <= proj.halfWidth * 3.5;
    let activeBranch = null;
    if (!onValidCorridor) {
      for (const branch of this.getAllBranches()) {
        const bp = this.projectToBranch(branch.id, pos);
        if (bp && bp.isOnBranch) {
          onValidCorridor = true;
          activeBranch = { branch, bp };
          break;
        }
      }
    }
    if (forwardDs > 0 && forwardDs < maxStepAllowed && onValidCorridor) {
      if (activeBranch) {
        const { branch, bp } = activeBranch;
        const entryS = mod(branch.entryT, 1) * this.totalLength;
        const exitS = mod(branch.exitT, 1) * this.totalLength;
        const spanS = wrapSigned(exitS - entryS, this.totalLength);
        const branchS = mod(entryS + spanS * clamp(bp.t ?? 0.5, 0, 1), this.totalLength);
        for (let i = 0; i < N; i++) {
          if (state.checkpointsHit[i]) continue;
          if (isArcCrossed(this.checkpoints[i].s, prevS, branchS, dir, this.totalLength) ||
              Math.abs(wrapSigned(branchS - this.checkpoints[i].s, this.totalLength)) <= 36) {
            state.checkpointsHit[i] = 1;
          }
        }
      } else {
        for (let i = 0; i < N; i++) {
          if (state.checkpointsHit[i]) continue;
          if (isArcCrossed(this.checkpoints[i].s, prevS, currS, dir, this.totalLength)) {
            state.checkpointsHit[i] = 1;
          }
        }
        // Also credit nearest checkpoint if within proximity (handles branch shortcuts)
        for (let i = 0; i < N; i++) {
          if (state.checkpointsHit[i]) continue;
          if (Math.abs(wrapSigned(currS - this.checkpoints[i].s, this.totalLength)) <= 24) {
            state.checkpointsHit[i] = 1;
          }
        }
      }
    }

    let hitCount = 0;
    for (let i = 0; i < N; i++) {
      if (state.checkpointsHit[i]) hitCount++;
    }
    state.checkpointCountHit = hitCount;

    // Detect start/finish line crossing in active direction
    const crossedStartFinish =
      dir > 0
        ? prevS > this.totalLength * 0.72 && currS < this.totalLength * 0.28 && forwardDs > 0 && forwardDs < this.totalLength * 0.35
        : prevS < this.totalLength * 0.28 && currS > this.totalLength * 0.72 && forwardDs > 0 && forwardDs < this.totalLength * 0.35;

    if (crossedStartFinish) {
      if (!state.hasCrossedStart && hitCount < 4) {
        // Initial launch across the start line from the pre-start grid
        state.hasCrossedStart = true;
        state.checkpointsHit[0] = 1;
      } else if (hitCount / N >= 0.8) {
        state.completedLaps += 1;
        state.lap += 1;
        state.hasCrossedStart = true;
        state.lastLapRejected = false;
        lapCompleted = true;
        state.checkpointsHit.fill(0);
        state.checkpointsHit[0] = 1;
        state.checkpointCountHit = 1;
      } else {
        state.lastLapRejected = true;
        lapRejected = true;
      }
    } else if ((dir > 0 && currS > 20 && currS < this.totalLength * 0.5) || (dir < 0 && currS < this.totalLength - 20 && currS > this.totalLength * 0.5)) {
      state.hasCrossedStart = true;
    }

    // Wrong-way detection. A shortcut can head away from the nearby parent
    // tangent while the car is still driving the cut correctly.
    if (options.forward) {
      let heading = proj.tangent;
      const path = this.projectWithBranches(pos, state.lastSampleIdx);
      if (path && path.source !== 'main' && path.tangent) heading = path.tangent;
      const effTanX = heading.x * dir;
      const effTanY = heading.y * dir;
      const effTanZ = heading.z * dir;
      const align = options.forward.x * effTanX + options.forward.y * effTanY + options.forward.z * effTanZ;
      state.wrongWay = align < -0.35;
    } else if (Math.abs(ds) > 0.25) {
      state.wrongWay = forwardDs < -0.25;
    }

    const rawProg = dir > 0
      ? currS / this.totalLength
      : mod(this.totalLength - currS, this.totalLength) / this.totalLength;
    const preStartBehindLine = !state.hasCrossedStart && state.completedLaps === 0 && rawProg > 0.85 && state.checkpointCountHit < 4;

    state.lapProgress = preStartBehindLine ? 0 : rawProg;
    state.totalProgress = state.completedLaps + (preStartBehindLine ? rawProg - 1.0 : rawProg);
    state.lastS = currS;
    state.lastSampleIdx = proj.sampleIndex;

    return {
      lapCompleted,
      lapRejected,
      wrongWay: state.wrongWay,
      projection: proj,
    };
  }

  /**
   * Compute safe recovery transform on the road surface facing the active race direction.
   * @param {{x:number,y:number,z:number}|number} posOrS
   * @param {number} [direction=1]
   * @param {number} [liftMeters=0.85]
   */
  getRecoveryTransform(posOrS, direction = 1, liftMeters = 0.85) {
    const dir = direction < 0 ? -1 : 1;
    let proj = typeof posOrS === 'number' ? this.sampleAtS(posOrS) : this.projectPoint(posOrS);
    if (typeof posOrS !== 'number') {
      const path = this.projectWithBranches(posOrS);
      if (path && path.source !== 'main') proj = path;
    }
    const lateral = typeof posOrS === 'number'
      ? 0
      : clamp(proj.lateralOffset, -proj.halfWidth * 0.45, proj.halfWidth * 0.45);

    const pos = {
      x: proj.pos.x + proj.binormal.x * lateral + proj.normal.x * liftMeters,
      y: proj.pos.y + proj.binormal.y * lateral + proj.normal.y * liftMeters,
      z: proj.pos.z + proj.binormal.z * lateral + proj.normal.z * liftMeters,
    };
    const forward = {
      x: proj.tangent.x * dir,
      y: proj.tangent.y * dir,
      z: proj.tangent.z * dir,
    };
    const up = { ...proj.normal };
    const right = {
      x: proj.binormal.x * dir,
      y: proj.binormal.y * dir,
      z: proj.binormal.z * dir,
    };
    const yaw = Math.atan2(forward.x, forward.z);
    const pitch = Math.asin(clamp(-forward.y, -1, 1));
    const roll = Math.atan2(right.y, up.y);

    return {
      pos,
      forward,
      up,
      right,
      yaw,
      pitch,
      roll,
      s: proj.s,
      t: proj.t,
      sampleIndex: proj.sampleIndex,
      surfaceId: proj.surfaceId,
    };
  }

  /**
   * Compute world spawn position & orientation for a starting grid slot (0..7).
   * @param {number} slotIndex
   * @param {number} [direction=1]
   */
  getGridTransform(slotIndex, direction = 1) {
    const dir = direction < 0 ? -1 : 1;
    const slot = this.startGrid[slotIndex] || {
      sOffset: -10 - Math.floor(slotIndex / 2) * 7.5,
      lateralOffset: slotIndex % 2 === 0 ? -3.6 : 3.6,
    };
    const s = mod(slot.sOffset * dir, this.totalLength);
    const sample = this.sampleAtS(s);
    const forward = {
      x: sample.tangent.x * dir,
      y: sample.tangent.y * dir,
      z: sample.tangent.z * dir,
    };
    const right = {
      x: sample.binormal.x * dir,
      y: sample.binormal.y * dir,
      z: sample.binormal.z * dir,
    };
    const pos = {
      x: sample.pos.x + right.x * slot.lateralOffset + sample.normal.x * 0.75,
      y: sample.pos.y + right.y * slot.lateralOffset + sample.normal.y * 0.75,
      z: sample.pos.z + right.z * slot.lateralOffset + sample.normal.z * 0.75,
    };
    return {
      slot: slotIndex,
      pos,
      forward,
      up: { ...sample.normal },
      right,
      yaw: Math.atan2(forward.x, forward.z),
      s,
    };
  }
}
