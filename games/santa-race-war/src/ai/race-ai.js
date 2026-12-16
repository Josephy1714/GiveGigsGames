import { ITEM_IDS, createVehicleInput } from '../contracts.js';
import { clamp, damp, dot3, lerp, normalizeTo } from '../core/math.js';
import { getVehState } from '../modes/race-mode.js';

export const RACE_AI_DIFFICULTIES = Object.freeze({
  rookie: Object.freeze({
    id: 'rookie',
    throttleCap: 0.84,
    lookaheadScale: 0.9,
    cornerGripAccel: 14.0,
    minCornerSpeed: 13.5,
    brakeSpeedRatio: 0.95,
    driftCurvature: 0.042,
    steerGain: 1.55,
    useNitro: false,
    useItems: true,
    rubberBand: Object.freeze({
      aheadThrottle: 0.74,
      behindThrottle: 0.90,
      aheadGap: 0.06,
      behindGap: 0.12,
      baseSpeedCap: 0.92,
      aheadSpeedCap: 0.85,
      behindSpeedCap: 0.99,
      aheadMeters: 75,
      behindMeters: 95,
      nitroSuppressMeters: 10,
      nitroThreshold: 0.35,
      draftBias: 0.0,
    }),
  }),
  pro: Object.freeze({
    id: 'pro',
    throttleCap: 0.95,
    lookaheadScale: 1.0,
    cornerGripAccel: 16.5,
    minCornerSpeed: 15.5,
    brakeSpeedRatio: 1.0,
    driftCurvature: 0.03,
    steerGain: 1.85,
    useNitro: true,
    useItems: true,
    rubberBand: Object.freeze({
      aheadThrottle: 0.86,
      behindThrottle: 0.99,
      aheadGap: 0.08,
      behindGap: 0.09,
      baseSpeedCap: 0.97,
      aheadSpeedCap: 0.89,
      behindSpeedCap: 1.04,
      aheadMeters: 75,
      behindMeters: 95,
      nitroSuppressMeters: 16,
      nitroThreshold: 0.22,
      draftBias: 0.35,
    }),
  }),
  ace: Object.freeze({
    id: 'ace',
    throttleCap: 1.0,
    lookaheadScale: 1.05,
    cornerGripAccel: 19.0,
    minCornerSpeed: 17.5,
    brakeSpeedRatio: 1.05,
    driftCurvature: 0.022,
    steerGain: 2.1,
    useNitro: true,
    useItems: true,
    rubberBand: Object.freeze({
      aheadThrottle: 0.93,
      behindThrottle: 1.0,
      aheadGap: 0.12,
      behindGap: 0.06,
      baseSpeedCap: 1.01,
      aheadSpeedCap: 0.93,
      behindSpeedCap: 1.07,
      aheadMeters: 85,
      behindMeters: 100,
      nitroSuppressMeters: 22,
      nitroThreshold: 0.14,
      draftBias: 0.85,
    }),
  }),
});

export const RACE_AI_LANES = Object.freeze([-0.68, -0.34, 0, 0.34, 0.68]);

const SELF_BUFF_ITEMS = new Set([
  ITEM_IDS.ORNAMENT_SHIELD,
  ITEM_IDS.SLEIGH_MAGNET,
  ITEM_IDS.NORTH_STAR_RUSH,
  ITEM_IDS.REINDEER_DASH,
]);

const AOE_ITEMS = new Set([
  ITEM_IDS.EMP_AURORA,
  ITEM_IDS.SNOWBALL_QUAKE,
  ITEM_IDS.BLIZZARD_TWISTER,
  ITEM_IDS.HYPER_SHUNT,
]);

function getEntityPos(obj) {
  if (!obj) return null;
  if (obj.position) return obj.position;
  if (obj.pos) return obj.pos;
  if (typeof obj.getState === 'function') return obj.getState()?.position || null;
  if (Number.isFinite(obj.x) && Number.isFinite(obj.z)) return obj;
  return null;
}

export class RaceAIController {
  constructor(options = {}) {
    this.difficulty = options.difficulty && RACE_AI_DIFFICULTIES[options.difficulty]
      ? options.difficulty
      : 'pro';
    this.profile = RACE_AI_DIFFICULTIES[this.difficulty];
    this._lastSampleIdx = -1;
    this._selectedLaneFrac = 0;
    this._stuckTimer = 0;
    this._recoverTimer = 0;
    this._recoverDir = options.laneBias ? Math.sign(options.laneBias) || 1 : 1;
    this._itemCooldown = 0;

    // Telemetry for inspection & tests
    this.lastLookaheadDist = 12;
    this.lastTargetPos = { x: 0, y: 0, z: 0 };
    this.lastBestLane = 0;
    this.lastLaneScores = [0, 0, 0, 0, 0];
    this.lastMaxCurvature = 0;
    this.lastSafeSpeed = 65;
    this.lastRubberBandThrottle = this.profile.throttleCap;
  }

  setDifficulty(difficulty) {
    if (RACE_AI_DIFFICULTIES[difficulty]) {
      this.difficulty = difficulty;
      this.profile = RACE_AI_DIFFICULTIES[difficulty];
    }
  }

  step(dt, vehicle, context = {}) {
    const out = createVehicleInput();
    const s = getVehState(vehicle);
    const track = context.track;
    if (!s || !track) {
      out.throttle = this.profile.throttleCap;
      return out;
    }

    const stepDt = Math.max(1 / 120, dt || 1 / 60);
    this._itemCooldown = Math.max(0, this._itemCooldown - stepDt);
    if (s.eliminated) return out;

    const pos = s.position || { x: 0, y: 0, z: 0 };
    const forward = normalizeTo({ x: 0, y: 0, z: 1 }, s.forward || { x: 0, y: 0, z: 1 });
    const right = normalizeTo({ x: 1, y: 0, z: 0 }, s.right || { x: forward.z, y: 0, z: -forward.x });
    const speedMps = s.speedMps ?? Math.hypot(s.velocity?.x || 0, s.velocity?.y || 0, s.velocity?.z || 0);
    const dir = context.reverse ? -1 : 1;

    // Stuck recovery
    if (this._recoverTimer > 0) {
      this._recoverTimer = Math.max(0, this._recoverTimer - stepDt);
      out.throttle = 0;
      out.brake = 0.9;
      out.steer = this._recoverDir;
      return out;
    }

    if (speedMps < 1.5 && (s.frozenTimer || 0) <= 0) {
      this._stuckTimer += stepDt;
      if (this._stuckTimer >= 1.2) {
        this._recoverTimer = 0.7;
        this._stuckTimer = 0;
        this._recoverDir = -this._recoverDir;
        out.brake = 0.9;
        out.steer = this._recoverDir;
        return out;
      }
    } else {
      this._stuckTimer = 0;
    }

    const rawLookahead = 12 + speedMps * 0.65;
    const lookaheadDist = clamp(rawLookahead * this.profile.lookaheadScale, 12, 38);
    this.lastLookaheadDist = lookaheadDist;

    // 1. Pure-pursuit lookahead (12-38 m scaled by speed). Shortcuts are part of the racing line.
    const path = this._resolveRacePath(track, pos, dir, lookaheadDist);
    const proj = path.proj;
    this._lastSampleIdx = proj.sampleIndex ?? this._lastSampleIdx;
    const targetSample = path.targetSample;
    const roadRight = {
      x: targetSample.binormal.x * dir,
      y: targetSample.binormal.y * dir,
      z: targetSample.binormal.z * dir,
    };

    // 2. Curvature lookahead braking (with minimum corner speed floor to prevent hairpin stalls)
    const probeOffsets = [
      lookaheadDist * 0.35,
      lookaheadDist * 0.7,
      lookaheadDist * 1.2,
      lookaheadDist * 1.75,
    ];
    let maxCurvature = Math.abs(targetSample.curvature || 0);
    let signedCurvature = (targetSample.curvature || 0) * dir;
    for (let i = 0; i < probeOffsets.length; i++) {
      const probe = path.sampleAhead(dir * probeOffsets[i]);
      const absC = Math.abs(probe.curvature || 0);
      if (absC > maxCurvature) {
        maxCurvature = absC;
        signedCurvature = (probe.curvature || 0) * dir;
      }
    }
    this.lastMaxCurvature = maxCurvature;

    const rawSafeSpeed = maxCurvature > 0.004
      ? Math.sqrt(this.profile.cornerGripAccel / maxCurvature)
      : 70;
    const minCornerSpeed = this.profile.minCornerSpeed ?? 15.0;
    const safeSpeed = Math.max(minCornerSpeed, rawSafeSpeed);
    this.lastSafeSpeed = safeSpeed;

    // 3. 5-lane obstacle / hazard / proactive item-box & boost-pad / slipstream scoring
    const obstacles = context.obstacles || [];
    const hazards = context.hazards || [];
    const allVehicles = context.vehicles || [];
    const otherVehicles = allVehicles.filter((v) => getVehState(v)?.id !== s.id);
    const itemBoxes = context.itemBoxes || [];
    const boostPads = context.boostPads || [];

    const totalLen = track.totalLength || 2400;
    const maxScanDist = lookaheadDist + 18;
    const rewardScanDist = Math.max(maxScanDist, 64);

    const projectAhead = (ent, defaultRadius = 3.2, scanLimit = maxScanDist) => {
      const ep = getEntityPos(ent);
      if (!ep) return null;
      const eProj = track.projectPoint(ep, this._lastSampleIdx);
      let ds = eProj.s - proj.s;
      if (ds > totalLen * 0.5) ds -= totalLen;
      if (ds < -totalLen * 0.5) ds += totalLen;
      const fwdArc = ds * dir;
      if (fwdArc < -1 || fwdArc > scanLimit) return null;
      return {
        fwdArc,
        lateral: eProj.lateralOffset * dir,
        radius: ent.radius ?? defaultRadius,
      };
    };

    const rb = this._computeRubberBand(s, allVehicles, totalLen);
    this.lastRubberBandThrottle = rb.throttleCap;
    out.speedCapMult = rb.speedCapMult;

    const penaltyItems = [];
    for (let k = 0; k < obstacles.length; k++) {
      const p = projectAhead(obstacles[k], 3.4);
      if (p) penaltyItems.push({ ...p, weight: 24 });
    }
    for (let k = 0; k < hazards.length; k++) {
      const p = projectAhead(hazards[k], 3.0);
      if (p) penaltyItems.push({ ...p, weight: 20 });
    }
    for (let k = 0; k < otherVehicles.length; k++) {
      const p = projectAhead(otherVehicles[k], 2.5);
      if (!p) continue;
      // Close rivals are obstacles to avoid bumping; mid-distance rivals on straights offer draft lanes
      if (p.fwdArc < 8 || maxCurvature > 0.018 || (this.profile.rubberBand?.draftBias ?? 0) <= 0.1) {
        penaltyItems.push({ ...p, weight: 10 });
      }
    }

    const rewardItems = [];
    const wantsItemBox = !s.heldItem && (s.rouletteTimer || 0) <= 0 && context.itemsEnabled !== false;
    if (wantsItemBox) {
      const boxBonus = this.difficulty === 'rookie' ? 6.0 : 9.2;
      for (let k = 0; k < itemBoxes.length; k++) {
        const box = itemBoxes[k];
        if (!box || box.active === false || (box.respawnTimer || 0) > 0) continue;
        const p = projectAhead(box, 2.2, rewardScanDist);
        if (p && p.fwdArc >= 1) rewardItems.push({ ...p, bonus: boxBonus });
      }
    }
    const nitroNeedBonus = (1 - clamp(s.nitro ?? 1, 0, 1)) * 4.5;
    for (let k = 0; k < boostPads.length; k++) {
      const pad = boostPads[k];
      if (!pad || pad.active === false) continue;
      const p = projectAhead(pad, 2.8, rewardScanDist);
      if (p && p.fwdArc >= 1) rewardItems.push({ ...p, bonus: 7.2 + nitroNeedBonus });
    }

    // Ace / Pro pack racing slipstream lane preference on straights
    const draftBias = this.profile.rubberBand?.draftBias ?? 0;
    if (draftBias > 0.1 && maxCurvature < 0.018) {
      for (let k = 0; k < otherVehicles.length; k++) {
        const p = projectAhead(otherVehicles[k], 2.2, 26);
        if (p && p.fwdArc >= 8 && p.fwdArc <= 26) {
          rewardItems.push({ ...p, bonus: 3.4 * draftBias });
        }
      }
    }

    const laneScores = new Array(RACE_AI_LANES.length);
    let bestLaneIdx = 2;
    let bestScore = -Infinity;

    for (let i = 0; i < RACE_AI_LANES.length; i++) {
      const laneFrac = RACE_AI_LANES[i];
      const lateralMeters = laneFrac * targetSample.halfWidth;

      // Slight center bias + inside-apex bonus on curves
      let score = -Math.abs(laneFrac) * 0.35;
      if (maxCurvature > 0.015 && Math.sign(signedCurvature) === Math.sign(laneFrac)) {
        score += 0.65;
      }

      for (let k = 0; k < penaltyItems.length; k++) {
        const p = penaltyItems[k];
        const latDiff = Math.abs(p.lateral - lateralMeters);
        if (latDiff < p.radius + 2.4) {
          const proximity = clamp(1 - p.fwdArc / (maxScanDist + 2), 0.15, 1);
          score -= p.weight * proximity;
        }
      }

      for (let k = 0; k < rewardItems.length; k++) {
        const r = rewardItems[k];
        const latDiff = Math.abs(r.lateral - lateralMeters);
        const alignWidth = r.radius + 2.8;
        if (latDiff < alignWidth) {
          const latAlign = clamp(1 - latDiff / alignWidth, 0.15, 1);
          const prox = clamp(1 - r.fwdArc / (rewardScanDist + 4), 0.28, 1);
          score += r.bonus * latAlign * prox;
        }
      }

      laneScores[i] = score;
      if (score > bestScore) {
        bestScore = score;
        bestLaneIdx = i;
      }
    }

    this.lastLaneScores = laneScores;
    this.lastBestLane = bestLaneIdx;
    const targetLaneFrac = RACE_AI_LANES[bestLaneIdx];
    this._selectedLaneFrac = damp(this._selectedLaneFrac, targetLaneFrac, 10, stepDt);

    const aimLateral = this._selectedLaneFrac * targetSample.halfWidth;
    const aimPos = {
      x: targetSample.pos.x + roadRight.x * aimLateral,
      y: targetSample.pos.y + roadRight.y * aimLateral,
      z: targetSample.pos.z + roadRight.z * aimLateral,
    };
    this.lastTargetPos = aimPos;

    // 4. Pure-pursuit steering toward aimPos
    const toX = aimPos.x - pos.x;
    const toY = aimPos.y - pos.y;
    const toZ = aimPos.z - pos.z;
    const localRight = toX * right.x + toY * right.y + toZ * right.z;
    const localForward = toX * forward.x + toY * forward.y + toZ * forward.z;
    const angleError = Math.atan2(localRight, localForward);

    if (localForward < -0.5) {
      out.steer = localRight >= 0 ? 1 : -1;
      out.throttle = Math.max(0.55, rb.throttleCap * 0.72);
      out.brake = 0;
      out.drift = speedMps > 12;
      return out;
    }

    out.steer = clamp(angleError * this.profile.steerGain, -1, 1);

    // 5. Throttle & Smarter Hairpin Lookahead Braking (never stalls to zero in tight hairpins)
    const brakeThreshold = safeSpeed * this.profile.brakeSpeedRatio;
    if (speedMps > brakeThreshold + 0.5 && speedMps > minCornerSpeed) {
      const overspeed = speedMps - brakeThreshold;
      out.brake = clamp(overspeed / 11.0, 0.12, 0.92);
      out.throttle = 0;
    } else {
      out.brake = 0;
      const cornerThrottleScale = lerp(1.0, 0.78, clamp(Math.abs(angleError) / 1.15, 0, 1));
      out.throttle = clamp(rb.throttleCap * cornerThrottleScale, 0, rb.throttleCap);
    }

    // 6. Drift entry on sharp corners
    const sharpTurn = Math.abs(angleError) > 0.34 || maxCurvature > this.profile.driftCurvature;
    if (sharpTurn && speedMps > 12 && Math.abs(out.steer) > 0.38) {
      out.drift = true;
    } else if (s.driftActive && (Math.abs(angleError) < 0.14 && maxCurvature < this.profile.driftCurvature * 0.65)) {
      out.drift = false; // release for mini-turbo
    } else {
      out.drift = Boolean(s.driftActive && Math.abs(angleError) >= 0.14);
    }

    // 7. Nitro usage on straightaways (tuned by difficulty rubber-band profile)
    const nitroMin = rb.behindPlayer && this.difficulty !== 'rookie'
      ? Math.max(0.10, (this.profile.rubberBand?.nitroThreshold ?? 0.22) * 0.7)
      : (this.profile.rubberBand?.nitroThreshold ?? 0.22);
    if (
      this.profile.useNitro &&
      !rb.suppressNitro &&
      (s.nitro ?? 0) > nitroMin &&
      out.brake === 0 &&
      maxCurvature < 0.022 &&
      Math.abs(angleError) < 0.24
    ) {
      out.nitro = true;
    }

    // 8. Item usage
    if (this.profile.useItems && s.heldItem && this._itemCooldown <= 0 && context.itemsEnabled !== false) {
      const shouldUse = this._shouldFireItem(s, pos, forward, otherVehicles, rb);
      if (shouldUse) {
        out.itemPress = true;
        this._itemCooldown = 0.6;
      }
    }

    return out;
  }

  _branchArc(fromT, toT, dir, length) {
    const fromS = (fromT || 0) * length;
    const toS = (toT || 0) * length;
    let span = (toS - fromS) * (dir < 0 ? -1 : 1);
    if (span < 0) span += length;
    return span;
  }

  _resolveRacePath(track, pos, dir, lookaheadDist) {
    const totalLen = track.totalLength || 2400;
    const mainProj = track.projectPoint(pos, this._lastSampleIdx);
    const branches = typeof track.getAllBranches === 'function' ? track.getAllBranches() : [];

    const followBranch = (branch, bp) => {
      const branchDir = dir < 0 ? -1 : 1;
      const sampleAhead = (delta) => {
        const nextS = bp.s + delta;
        if (branchDir > 0 && nextS > branch.totalLength) {
          const exitS = (branch.exitT || 0) * totalLen;
          return track.sampleAtS(exitS + (nextS - branch.totalLength));
        }
        if (branchDir < 0 && nextS < 0) {
          const entryS = (branch.entryT || 0) * totalLen;
          return track.sampleAtS(entryS + nextS);
        }
        const sample = track.sampleBranchAtS?.(branch.id, clamp(nextS, 0, branch.totalLength))
          || track.sampleBranchAt(branch.id, branch.totalLength > 0 ? clamp(nextS, 0, branch.totalLength) / branch.totalLength : 0);
        if (sample && sample.curvature == null) sample.curvature = 0;
        return sample;
      };
      return {
        proj: { ...bp, sampleIndex: bp.sampleIndex ?? mainProj.sampleIndex },
        targetSample: sampleAhead(branchDir * lookaheadDist),
        sampleAhead,
        onBranch: true,
      };
    };

    if (this._shortcutId) {
      const held = track.getBranch?.(this._shortcutId);
      const bp = held ? track.projectToBranch(held.id, pos) : null;
      const near = bp && Math.abs(bp.lateralOffset) <= (bp.halfWidth || 6) + 5.5
        && bp.s >= -1 && bp.s <= (held.totalLength || 0) + 1;
      if (near) return followBranch(held, bp);
      this._shortcutId = null;
    }

    const joined = typeof track.projectWithBranches === 'function' ? track.projectWithBranches(pos, this._lastSampleIdx) : null;
    if (joined && joined.source && joined.source !== 'main') {
      const branch = track.getBranch?.(joined.source);
      if (branch) {
        this._shortcutId = branch.id;
        return followBranch(branch, joined);
      }
    }

    for (let i = 0; i < branches.length; i++) {
      const branch = branches[i];
      const mouthT = dir < 0 ? branch.exitT : branch.entryT;
      const mouthS = (mouthT || 0) * totalLen;
      let ahead = (mouthS - mainProj.s) * (dir < 0 ? -1 : 1);
      if (ahead < -totalLen * 0.5) ahead += totalLen;
      if (ahead > totalLen * 0.5) ahead -= totalLen;
      if (ahead < -6 || ahead > 48) continue;
      const parentSpan = this._branchArc(branch.entryT, branch.exitT, dir, totalLen);
      if (parentSpan - (branch.totalLength || 0) < 16) continue;
      const mouth = track.sampleAtS(mouthS);
      const mouthDist = Math.hypot(pos.x - mouth.pos.x, pos.z - mouth.pos.z);
      if (mouthDist > 42) continue;
      this._shortcutId = branch.id;
      const bp = track.projectToBranch(branch.id, pos) || {
        s: dir < 0 ? branch.totalLength : 0,
        pos: mouth.pos,
        tangent: mouth.tangent,
        normal: mouth.normal,
        binormal: mouth.binormal,
        halfWidth: mouth.halfWidth,
        lateralOffset: 0,
        sampleIndex: mouth.sampleIndex,
      };
      return followBranch(branch, bp);
    }

    const sampleAhead = (delta) => track.sampleAtS(mainProj.s + delta);
    return {
      proj: mainProj,
      targetSample: sampleAhead(dir * lookaheadDist),
      sampleAhead,
      onBranch: false,
    };
  }

  update(dt, vehicle, context = {}) {
    return this.step(dt, vehicle, context);
  }

  _computeRubberBand(selfState, allVehicles = [], trackLength = 2400) {
    const baseCap = this.profile.throttleCap;
    const rb = this.profile.rubberBand;
    const baseSpeedCap = rb?.baseSpeedCap ?? 1.0;
    if (!rb || !Array.isArray(allVehicles) || allVehicles.length === 0 || selfState.isPlayer) {
      return {
        throttleCap: baseCap,
        speedCapMult: baseSpeedCap,
        gap: 0,
        gapMeters: 0,
        behindPlayer: false,
        suppressNitro: false,
      };
    }

    let bestPlayer = null;
    for (let i = 0; i < allVehicles.length; i++) {
      const vs = getVehState(allVehicles[i]);
      if (vs && vs.isPlayer && !vs.eliminated) {
        if (!bestPlayer || (vs.totalProgress || 0) > (bestPlayer.totalProgress || 0)) {
          bestPlayer = vs;
        }
      }
    }
    if (!bestPlayer || bestPlayer.id === selfState.id) {
      return {
        throttleCap: baseCap,
        speedCapMult: baseSpeedCap,
        gap: 0,
        gapMeters: 0,
        behindPlayer: false,
        suppressNitro: false,
      };
    }

    const gap = (selfState.totalProgress || 0) - (bestPlayer.totalProgress || 0);
    const gapMeters = gap * Math.max(400, trackLength || 2400);
    let throttleCap = baseCap;
    let speedCapMult = baseSpeedCap;
    if (gapMeters > 12) {
      const aheadT = clamp((gapMeters - 12) / Math.max(20, rb.aheadMeters ?? 75), 0, 1);
      throttleCap = lerp(baseCap, rb.aheadThrottle, aheadT);
      speedCapMult = lerp(baseSpeedCap, rb.aheadSpeedCap ?? baseSpeedCap, aheadT);
    } else if (gapMeters < -15) {
      const behindT = clamp((-gapMeters - 15) / Math.max(20, rb.behindMeters ?? 95), 0, 1);
      throttleCap = lerp(baseCap, rb.behindThrottle, behindT);
      speedCapMult = lerp(baseSpeedCap, rb.behindSpeedCap ?? baseSpeedCap, behindT);
    }

    return {
      throttleCap,
      speedCapMult,
      gap,
      gapMeters,
      behindPlayer: gapMeters < -15,
      suppressNitro: gapMeters > (rb.nitroSuppressMeters ?? 16),
    };
  }

  _shouldFireItem(selfState, pos, forward, otherVehicles, rb = null) {
    const item = selfState.heldItem;
    if (!item) return false;
    if (rb?.suppressNitro && (item === ITEM_IDS.ZIPPER_ROCKET || item === ITEM_IDS.NORTH_STAR_RUSH || item === ITEM_IDS.HYPER_SHUNT)) {
      return false;
    }
    if (SELF_BUFF_ITEMS.has(item)) return true;

    let rivalAhead = false;
    let rivalBehind = false;
    let rivalNearby = false;

    for (let i = 0; i < otherVehicles.length; i++) {
      const os = getVehState(otherVehicles[i]);
      if (!os || os.eliminated || !os.position) continue;
      const dx = os.position.x - pos.x;
      const dy = os.position.y - pos.y;
      const dz = os.position.z - pos.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 16) rivalNearby = true;
      const fwd = dot3({ x: dx, y: dy, z: dz }, forward);
      if (fwd > 4 && fwd < 55 && dist < 60) {
        const align = fwd / Math.max(1, dist);
        if (align > 0.72) rivalAhead = true;
      } else if (fwd < -3 && fwd > -20) {
        rivalBehind = true;
      }
    }

    if (item === ITEM_IDS.EGGNOG_SLICK) return rivalBehind;
    if (item === ITEM_IDS.FREEZE_RAY || item === ITEM_IDS.CANDY_CANE_MISSILE) {
      return rivalAhead;
    }
    if (AOE_ITEMS.has(item)) return rivalNearby;
    return rivalAhead || rivalNearby;
  }
}
