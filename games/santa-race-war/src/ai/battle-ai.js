import { ITEM_IDS, MODE_IDS, createVehicleInput } from '../contracts.js';
import { DEG2RAD, clamp, dot3, normalizeTo } from '../core/math.js';
import { ARENA_DEFS } from '../data/tracks.js';
import { getVehState } from '../modes/race-mode.js';

export const BATTLE_AI_STATES = Object.freeze({
  SEEK_ITEM: 'SEEK_ITEM',
  CHASE_OBJECTIVE: 'CHASE_OBJECTIVE',
  HUNT_RIVAL: 'HUNT_RIVAL',
  EVADE: 'EVADE',
  RETREAT_TO_SAFE_ZONE: 'RETREAT_TO_SAFE_ZONE',
});

export const WHISKER_ANGLES_DEG = Object.freeze([-35, 0, 35]);

const OFFENSIVE_ITEMS = new Set([
  ITEM_IDS.ZIPPER_ROCKET,
  ITEM_IDS.CANDY_CANE_MISSILE,
  ITEM_IDS.FREEZE_RAY,
  ITEM_IDS.BLIZZARD_TWISTER,
  ITEM_IDS.SNOWBALL_QUAKE,
  ITEM_IDS.EMP_AURORA,
  ITEM_IDS.HYPER_SHUNT,
]);

const DEFENSIVE_ITEMS = new Set([
  ITEM_IDS.ORNAMENT_SHIELD,
  ITEM_IDS.SLEIGH_MAGNET,
  ITEM_IDS.NORTH_STAR_RUSH,
  ITEM_IDS.REINDEER_DASH,
  ITEM_IDS.EGGNOG_SLICK,
]);

function getObjPos(obj) {
  if (!obj) return null;
  if (obj.position) return obj.position;
  if (obj.pos) return obj.pos;
  if (typeof obj.getState === 'function') return obj.getState()?.position || null;
  if (Number.isFinite(obj.x) && Number.isFinite(obj.z)) return obj;
  return null;
}

function distXZ(a, b) {
  return Math.hypot((a?.x || 0) - (b?.x || 0), (a?.z || 0) - (b?.z || 0));
}

function rayCircleHitDistance(ox, oz, dx, dz, cx, cz, radius, maxLen) {
  const fx = ox - cx;
  const fz = oz - cz;
  const b = 2 * (fx * dx + fz * dz);
  const c = fx * fx + fz * fz - radius * radius;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;
  const sqrtD = Math.sqrt(disc);
  const t1 = (-b - sqrtD) * 0.5;
  const t2 = (-b + sqrtD) * 0.5;
  if (t1 >= 0 && t1 <= maxLen) return t1;
  if (t2 >= 0 && t2 <= maxLen) return t2;
  return null;
}

function rayInsideArenaWallDistance(ox, oz, dx, dz, arenaRadius, maxLen) {
  const r2 = ox * ox + oz * oz;
  if (r2 >= arenaRadius * arenaRadius) {
    // Already outside/at wall: check if pointing outward
    return ox * dx + oz * dz > 0 ? 0.1 : maxLen;
  }
  const b = 2 * (ox * dx + oz * dz);
  const c = r2 - arenaRadius * arenaRadius;
  const disc = b * b - 4 * c;
  if (disc < 0) return maxLen;
  const t = (-b + Math.sqrt(disc)) * 0.5;
  return t >= 0 && t <= maxLen ? t : maxLen;
}

export class BattleAIController {
  constructor(options = {}) {
    this.difficulty = options.difficulty || 'pro';
    this.state = BATTLE_AI_STATES.SEEK_ITEM;
    this.stuckTimer = 0;
    this.recoverTimer = 0;
    this.recoverSteerDir = options.recoverSteerDir || 1;
    this.stuckThresholdSec = options.stuckThresholdSec ?? 0.85;
    this._itemCooldown = 0;
    this._committedRampId = null;

    // Telemetry for tests/debugging
    this.lastState = this.state;
    this.lastTarget = { x: 0, y: 1.2, z: 0 };
    this.lastRampUsed = null;
    this.lastWhiskers = { left: 1, center: 1, right: 1 };
    this.lastUtilities = {};
  }

  setDifficulty(difficulty) {
    if (difficulty === 'rookie' || difficulty === 'pro' || difficulty === 'ace') {
      this.difficulty = difficulty;
    }
  }

  /**
   * Cast 3-ray whiskers (-35 deg, 0 deg, +35 deg) against arena walls & pillars.
   */
  castWhiskers(pos, forward, speedMps = 0, context = {}) {
    const arenaDef = context.arena || ARENA_DEFS['snowglobe-colosseum'];
    const arenaRadius = context.arenaRadius ?? Math.max(20, (arenaDef?.apothem ?? 80) - 2.5);
    const maxLen = clamp(14 + speedMps * 0.35, 14, 24);
    const pillars = context.pillars || context.obstacles || [
      { x: 0, z: 0, radius: 5.0 },
    ];

    const fLen = Math.hypot(forward.x || 0, forward.z || 0) || 1;
    const fx = (forward.x || 0) / fLen;
    const fz = (forward.z || 1) / fLen;

    const norms = WHISKER_ANGLES_DEG.map((deg) => {
      const rad = deg * DEG2RAD;
      const cosA = Math.cos(rad);
      const sinA = Math.sin(rad);
      // Positive angle rotates forward (+Z) toward right (+X)
      const dx = fx * cosA + fz * sinA;
      const dz = -fx * sinA + fz * cosA;

      let bestDist = rayInsideArenaWallDistance(pos.x, pos.z, dx, dz, arenaRadius, maxLen);

      for (let i = 0; i < pillars.length; i++) {
        const p = pillars[i];
        const pp = getObjPos(p);
        if (!pp) continue;
        const hit = rayCircleHitDistance(
          pos.x,
          pos.z,
          dx,
          dz,
          pp.x,
          pp.z,
          (p.radius ?? 3.5) + 1.2,
          maxLen
        );
        if (hit !== null && hit < bestDist) {
          bestDist = hit;
        }
      }

      return clamp(bestDist / maxLen, 0, 1);
    });

    const result = { left: norms[0], center: norms[1], right: norms[2] };
    this.lastWhiskers = result;
    return result;
  }

  /**
   * Evaluate 5-state utility scores and select target position.
   */
  evaluateUtility(selfState, context = {}) {
    const pos = selfState.position || { x: 0, y: 1.2, z: 0 };
    const modeId = context.modeId || MODE_IDS.ORNAMENT_WAR;
    const arenaState = context.arenaState || {};
    const rivals = (context.vehicles || [])
      .map(getVehState)
      .filter((v) => v && v.id !== selfState.id && !v.eliminated);

    let nearestRival = null;
    let nearestRivalDist = Infinity;
    for (const r of rivals) {
      const d = distXZ(pos, r.position);
      if (d < nearestRivalDist) {
        nearestRivalDist = d;
        nearestRival = r;
      }
    }

    const utilities = {
      [BATTLE_AI_STATES.RETREAT_TO_SAFE_ZONE]: 0,
      [BATTLE_AI_STATES.EVADE]: 0,
      [BATTLE_AI_STATES.CHASE_OBJECTIVE]: 0,
      [BATTLE_AI_STATES.SEEK_ITEM]: 0,
      [BATTLE_AI_STATES.HUNT_RIVAL]: 0,
    };

    const targets = {};

    // 1. RETREAT_TO_SAFE_ZONE (Blizzard Derby storm check)
    const stormRadius = arenaState.stormRadius ?? context.stormRadius;
    if (modeId === MODE_IDS.BLIZZARD_DERBY || Number.isFinite(stormRadius)) {
      const center = arenaState.stormCenter || { x: 0, y: 1.2, z: 0 };
      const radius = stormRadius ?? 78;
      const distFromCenter = distXZ(pos, center);
      if (distFromCenter > radius * 0.85 || selfState.outsideStorm) {
        utilities[BATTLE_AI_STATES.RETREAT_TO_SAFE_ZONE] =
          distFromCenter > radius ? 120 : 95;
        targets[BATTLE_AI_STATES.RETREAT_TO_SAFE_ZONE] = {
          x: center.x,
          y: 1.2,
          z: center.z,
        };
      }
    }

    // 2. EVADE (holding crown, low ornaments, or incoming threat)
    const holdingCrown = Boolean(selfState.hasCrown || arenaState.crown?.holderId === selfState.id);
    const lowOrnaments = modeId === MODE_IDS.ORNAMENT_WAR && (selfState.ornaments ?? 3) <= 1;
    if ((holdingCrown && nearestRivalDist < 26) || (lowOrnaments && nearestRivalDist < 18) || context.incomingThreat) {
      utilities[BATTLE_AI_STATES.EVADE] = holdingCrown ? 92 : 82;
      if (nearestRival?.position) {
        const ax = pos.x - nearestRival.position.x;
        const az = pos.z - nearestRival.position.z;
        const len = Math.hypot(ax, az) || 1;
        targets[BATTLE_AI_STATES.EVADE] = {
          x: clamp(pos.x + (ax / len) * 28, -58, 58),
          y: pos.y ?? 1.2,
          z: clamp(pos.z + (az / len) * 28, -58, 58),
        };
      } else {
        targets[BATTLE_AI_STATES.EVADE] = { x: 0, y: 1.2, z: 45 };
      }
    }

    // 3. CHASE_OBJECTIVE (loose Star Crown, Crown Holder, Golden/Regular Presents, Dropped Ornaments)
    let objTarget = null;
    let objUtility = 0;

    if (modeId === MODE_IDS.STAR_CROWN && !holdingCrown) {
      const crown = arenaState.crown || (
        context.crownPos || context.crownHolderId
          ? { position: context.crownPos, holderId: context.crownHolderId }
          : null
      );
      if (crown?.holderId) {
        const holder = rivals.find((r) => r.id === crown.holderId);
        if (holder?.position) {
          objTarget = holder.position;
          objUtility = 88;
        }
      } else if (crown?.position) {
        objTarget = crown.position;
        objUtility = 96;
      }
    } else {
      const candidates = [
        ...(context.objectives || []),
        ...(context.presents || []).filter((p) => p.active !== false),
        ...(arenaState.droppedPresents || []),
        ...(arenaState.droppedOrnaments || []),
        ...(arenaState.arenaPresents || []).filter((p) => p.active !== false),
      ];
      let bestScore = -Infinity;
      for (const c of candidates) {
        const cp = getObjPos(c);
        if (!cp) continue;
        const d = distXZ(pos, cp);
        const val = c.value ?? (c.type === 'golden-present' ? 5 : 1);
        const sc = val * 18 - d * 0.45;
        if (sc > bestScore) {
          bestScore = sc;
          objTarget = cp;
        }
      }
      if (objTarget) {
        objUtility = 80;
      }
    }

    if (objTarget) {
      utilities[BATTLE_AI_STATES.CHASE_OBJECTIVE] = objUtility;
      targets[BATTLE_AI_STATES.CHASE_OBJECTIVE] = objTarget;
    }

    // 4. SEEK_ITEM
    const itemBoxes = (context.itemBoxes || arenaState.itemBoxes || ARENA_DEFS['snowglobe-colosseum'].itemBoxes || [])
      .filter((b) => b.active !== false);
    if (!selfState.heldItem && itemBoxes.length > 0) {
      let bestBox = null;
      let bestDist = Infinity;
      for (const box of itemBoxes) {
        const bp = getObjPos(box);
        if (!bp) continue;
        const d = distXZ(pos, bp);
        if (d < bestDist) {
          bestDist = d;
          bestBox = bp;
        }
      }
      if (bestBox) {
        utilities[BATTLE_AI_STATES.SEEK_ITEM] = clamp(74 - bestDist * 0.25, 40, 74);
        targets[BATTLE_AI_STATES.SEEK_ITEM] = bestBox;
      }
    }

    // 5. HUNT_RIVAL
    if (nearestRival?.position) {
      const hasWeapon = Boolean(selfState.heldItem && OFFENSIVE_ITEMS.has(selfState.heldItem));
      utilities[BATTLE_AI_STATES.HUNT_RIVAL] = hasWeapon ? 84 : 62;
      targets[BATTLE_AI_STATES.HUNT_RIVAL] = nearestRival.position;
    }

    // Pick highest utility state
    let chosenState = BATTLE_AI_STATES.SEEK_ITEM;
    let bestUtil = -1;
    for (const [st, u] of Object.entries(utilities)) {
      if (u > bestUtil) {
        bestUtil = u;
        chosenState = st;
      }
    }

    this.state = chosenState;
    this.lastState = chosenState;
    this.lastUtilities = utilities;
    const rawTarget = targets[chosenState] || { x: 0, y: 1.2, z: 0 };

    return {
      state: chosenState,
      target: rawTarget,
      nearestRival,
      nearestRivalDist,
    };
  }

  /**
   * If target sits on an elevated Corner Gift Deck (y >= 4.0) while vehicle is below,
   * select the optimal launch ramp with hysteresis and straight-on entry alignment.
   */
  resolveRampTarget(pos, target, context = {}) {
    const arenaDef = context.arena || ARENA_DEFS['snowglobe-colosseum'];
    const ramps = context.ramps || arenaDef?.ramps || [];
    if (!target || (target.y ?? 0) < 4.0 || (pos.y ?? 0) >= 4.5 || ramps.length === 0) {
      this.lastRampUsed = null;
      this._committedRampId = null;
      return target;
    }

    let bestRamp = null;
    let bestCost = Infinity;
    let bestProj = null;

    for (const ramp of ramps) {
      if (!ramp.start || !ramp.end) continue;
      const rdx = ramp.end.x - ramp.start.x;
      const rdz = ramp.end.z - ramp.start.z;
      const rLen = Math.hypot(rdx, rdz) || 1;
      const rx = rdx / rLen;
      const rz = rdz / rLen;

      const relX = pos.x - ramp.start.x;
      const relZ = pos.z - ramp.start.z;
      const projT = (relX * rx + relZ * rz) / rLen;
      const latDist = Math.abs(relX * (-rz) + relZ * rx);
      const halfWidth = (ramp.width ?? 7.2) * 0.72;
      const onRamp = projT >= -0.08 && projT <= 1.02 && latDist <= halfWidth;

      const dToStart = distXZ(pos, ramp.start);
      const dEndToTarget = distXZ(ramp.end, target);
      const entryAlign = dToStart > 1e-3
        ? ((ramp.start.x - pos.x) * rx + (ramp.start.z - pos.z) * rz) / dToStart
        : 1;

      let cost = dToStart + dEndToTarget * 1.55 + (1 - entryAlign) * 6.0;
      if (onRamp) cost -= 18;
      if (this._committedRampId && ramp.id === this._committedRampId) cost -= 6;

      if (cost < bestCost) {
        bestCost = cost;
        bestRamp = ramp;
        bestProj = { rx, rz, projT, latDist, halfWidth, onRamp, dToStart, entryAlign };
      }
    }

    if (!bestRamp || !bestProj) {
      this.lastRampUsed = null;
      this._committedRampId = null;
      return target;
    }

    this.lastRampUsed = bestRamp.id || 'ramp';
    this._committedRampId = this.lastRampUsed;

    if (bestProj.onRamp) {
      return bestRamp.end;
    }
    if (bestProj.dToStart <= 6.5 && bestProj.entryAlign > 0.55) {
      return bestRamp.end;
    }
    if (bestProj.dToStart > 6.5 && bestProj.entryAlign < 0.6) {
      // Approach from an aligned lead-in point in front of the ramp mouth
      return {
        x: bestRamp.start.x - bestProj.rx * 4.5,
        y: bestRamp.start.y,
        z: bestRamp.start.z - bestProj.rz * 4.5,
      };
    }
    return bestRamp.start;
  }

  step(dt, vehicle, context = {}) {
    const out = createVehicleInput();
    const s = getVehState(vehicle);
    if (!s) {
      out.throttle = 0.85;
      return out;
    }

    const stepDt = Math.max(1 / 120, dt || 1 / 60);
    this._itemCooldown = Math.max(0, this._itemCooldown - stepDt);
    if (s.eliminated) return out;

    const throttleScale = this.difficulty === 'rookie' ? 0.86 : this.difficulty === 'ace' ? 1.0 : 0.94;
    const itemCooldownBase = this.difficulty === 'rookie' ? 1.35 : this.difficulty === 'ace' ? 0.55 : 0.75;

    const pos = s.position || { x: 0, y: 1.2, z: 0 };
    const forward = normalizeTo({ x: 0, y: 0, z: 1 }, s.forward || { x: 0, y: 0, z: 1 });
    const right = normalizeTo({ x: 1, y: 0, z: 0 }, s.right || { x: forward.z, y: 0, z: -forward.x });
    const speedMps = s.speedMps ?? Math.hypot(s.velocity?.x || 0, s.velocity?.y || 0, s.velocity?.z || 0);

    // 1. Stuck recovery (0.85s default stuck -> reverse and turn)
    if (this.recoverTimer > 0) {
      this.recoverTimer = Math.max(0, this.recoverTimer - stepDt);
      out.throttle = 0;
      out.brake = 1.0;
      out.steer = this.recoverSteerDir;
      return out;
    }

    if (speedMps < 1.8 && (s.frozenTimer || 0) <= 0) {
      this.stuckTimer += stepDt;
      if (this.stuckTimer >= this.stuckThresholdSec) {
        this.recoverTimer = 0.85;
        this.stuckTimer = 0;
        const whiskersPre = this.castWhiskers(pos, forward, speedMps, context);
        this.recoverSteerDir = whiskersPre.right >= whiskersPre.left ? -1 : 1;
        out.throttle = 0;
        out.brake = 1.0;
        out.steer = this.recoverSteerDir;
        return out;
      }
    } else {
      this.stuckTimer = 0;
    }

    // 2. Utility state & target selection
    const evalRes = this.evaluateUtility(s, context);
    const navTarget = this.resolveRampTarget(pos, evalRes.target, context);
    this.lastTarget = navTarget;

    // 3. Steering toward target
    const dx = navTarget.x - pos.x;
    const dy = (navTarget.y ?? pos.y) - pos.y;
    const dz = navTarget.z - pos.z;
    const localRight = dx * right.x + dy * right.y + dz * right.z;
    const localForward = dx * forward.x + dy * forward.y + dz * forward.z;
    const angleError = Math.atan2(localRight, localForward);

    let steer = clamp(angleError * 1.85, -1, 1);
    let throttle = localForward < -0.5 ? throttleScale * 0.72 : throttleScale;
    let brake = 0;

    // 4. 3-ray whiskers (-35, 0, +35) obstacle/wall avoidance
    const whiskers = this.castWhiskers(pos, forward, speedMps, context);
    if (whiskers.center < 0.35 && whiskers.left < 0.45 && whiskers.right < 0.45) {
      // Blocked straight ahead: brake/reverse and turn toward clearer side
      throttle = 0;
      brake = 0.85;
      steer = whiskers.right >= whiskers.left ? 1 : -1;
    } else if (whiskers.center < 0.72 || whiskers.left < 0.55 || whiskers.right < 0.55) {
      const avoidDir = clamp((whiskers.right - whiskers.left) * 2.2, -1, 1);
      const urgency = clamp(1 - Math.min(whiskers.center, whiskers.left, whiskers.right), 0, 1);
      const steerFallback = Math.abs(avoidDir) > 0.08 ? avoidDir : 0.85;
      steer = clamp(steer * (1 - urgency * 0.75) + steerFallback * urgency * 0.95, -1, 1);
    }

    if (Math.abs(angleError) > 1.35 && speedMps > 12) {
      out.drift = true;
    }

    // 5. Nitro & Item usage
    if (
      (s.nitro ?? 0) > 0.2 &&
      brake === 0 &&
      whiskers.center > 0.7 &&
      (this.lastRampUsed || this.state === BATTLE_AI_STATES.RETREAT_TO_SAFE_ZONE || this.state === BATTLE_AI_STATES.HUNT_RIVAL)
    ) {
      out.nitro = true;
    }

    if (s.heldItem && this._itemCooldown <= 0 && context.itemsEnabled !== false) {
      const item = s.heldItem;
      if (DEFENSIVE_ITEMS.has(item)) {
        out.itemPress = true;
        this._itemCooldown = itemCooldownBase;
      } else if (OFFENSIVE_ITEMS.has(item) && evalRes.nearestRival) {
        const rp = evalRes.nearestRival.position;
        if (rp) {
          const rdx = rp.x - pos.x;
          const rdy = rp.y - pos.y;
          const rdz = rp.z - pos.z;
          const rDist = Math.hypot(rdx, rdy, rdz);
          const fwdDot = dot3({ x: rdx, y: rdy, z: rdz }, forward) / Math.max(1, rDist);
          const isAoe =
            item === ITEM_IDS.EMP_AURORA ||
            item === ITEM_IDS.SNOWBALL_QUAKE ||
            item === ITEM_IDS.BLIZZARD_TWISTER;
          if ((isAoe && rDist < 16) || (!isAoe && rDist < 42 && fwdDot > 0.65)) {
            out.itemPress = true;
            this._itemCooldown = itemCooldownBase;
          }
        }
      }
    }

    out.throttle = throttle;
    out.brake = brake;
    out.steer = steer;
    return out;
  }

  update(dt, vehicle, context = {}) {
    return this.step(dt, vehicle, context);
  }
}
