import { MODE_IDS, createModeContext } from '../contracts.js';
import { EVENT_TYPES } from '../core/events.js';
import { clamp } from '../core/math.js';
import { ARENA_DEFS } from '../data/tracks.js';
import { clampPointToArena, querySurfaceHeight } from '../combat/hazards.js';
import { getVehState } from './race-mode.js';

export const BATTLE_DURATION_SEC = 120;
export const ORNAMENT_WAR_STARTING_ORNAMENTS = 3;
export const ORNAMENT_WAR_HEAVY_RAM_MPS = 22;
export const COLLISION_HEAVY_RAM_MPS = 18;
export const PRESENT_RUSH_DROP_RATIO = 0.4;
export const STAR_CROWN_TARGET_POINTS = 45;
export const STAR_CROWN_SPEED_MULT = 0.94; // -6% top speed
export const BLIZZARD_INITIAL_RADIUS = 78;
export const BLIZZARD_MIN_RADIUS = 18;
export const BLIZZARD_SHRINK_INTERVAL_SEC = 20;
export const BLIZZARD_SHRINK_STEP_M = 15;

function getDisplayName(s) {
  return s?.driverName || s?.name || s?.id || 'Brawler';
}

function isGentleBumpHit(source) {
  return source === 'bump' || source?.type === 'bump';
}

function isHeavyRamHit(source, speedThreshold = ORNAMENT_WAR_HEAVY_RAM_MPS) {
  if (!source || isGentleBumpHit(source)) return false;
  if (source === 'ram' || source?.type === 'ram') {
    const hasSpeed = source?.relSpeed !== undefined || source?.closingSpeed !== undefined || source?.speed !== undefined;
    if (hasSpeed) {
      const speed = source?.relSpeed ?? source?.closingSpeed ?? source?.speed ?? 0;
      if (speed > speedThreshold) return true;
      return speedThreshold <= COLLISION_HEAVY_RAM_MPS && source?.isHeavyRam === true && speed === 0;
    }
    return true;
  }
  return Boolean(source?.isHeavyRam === true && !source?.weapon);
}

function isWeaponHit(source) {
  if (!source) return true;
  if (isGentleBumpHit(source) || source === 'ram' || source?.type === 'ram') return false;
  return true;
}

function sortBattleStandings(vehicles, scoreFn, eliminationOrder = []) {
  const elimIndex = new Map();
  eliminationOrder.forEach((id, idx) => elimIndex.set(id, idx));

  const entries = (vehicles || []).map((car) => ({ car, state: getVehState(car) })).filter((e) => e.state);
  entries.sort((a, b) => {
    const sa = a.state;
    const sb = b.state;
    const aElim = Boolean(sa.eliminated);
    const bElim = Boolean(sb.eliminated);
    if (aElim !== bElim) return aElim ? 1 : -1;
    if (aElim && bElim) {
      return (elimIndex.get(sb.id) ?? -1) - (elimIndex.get(sa.id) ?? -1);
    }
    const diff = scoreFn(sb) - scoreFn(sa);
    if (Math.abs(diff) > 1e-6) return diff;
    const koDiff = (sb.kos || 0) - (sa.kos || 0);
    if (koDiff !== 0) return koDiff;
    return String(sa.id).localeCompare(String(sb.id));
  });
  return entries;
}

function updateRanks(entries, scoreFn) {
  entries.forEach((entry, idx) => {
    entry.state.rank = idx + 1;
    entry.state.score = Math.round(scoreFn(entry.state));
  });
}

function stepBouncingPickups(pickups, dt, vehicles, onCollect, arenaOrRadius = 74) {
  const arena = typeof arenaOrRadius === 'object' && arenaOrRadius !== null ? arenaOrRadius : null;
  const fallbackRadius = typeof arenaOrRadius === 'number' ? arenaOrRadius : (arena?.radius ?? 74);

  for (let i = pickups.length - 1; i >= 0; i--) {
    const p = pickups[i];
    p.pickupCooldown = Math.max(0, (p.pickupCooldown || 0) - dt);
    p.age = (p.age || 0) + dt;
    if (p.age > 24) {
      pickups.splice(i, 1);
      continue;
    }

    if (p.magnetOwnerId && p.pickupCooldown <= 0) {
      // Preserve Sleigh Magnet pull position when actively tethered
      p.velocity.x = 0;
      p.velocity.y = 0;
      p.velocity.z = 0;
    } else {
      p.velocity.y -= 18 * dt;
      p.position.x += p.velocity.x * dt;
      p.position.y += p.velocity.y * dt;
      p.position.z += p.velocity.z * dt;
    }

    const floorY = querySurfaceHeight(p.position, null, arena) + 0.7;
    if (p.position.y < floorY) {
      p.position.y = floorY;
      p.velocity.y = Math.abs(p.velocity.y) * 0.52;
      p.velocity.x *= 0.84;
      p.velocity.z *= 0.84;
    }

    clampPointToArena(p.position, p.velocity, arena, fallbackRadius, 0.7, 0.5);

    if (p.pickupCooldown <= 0) {
      for (const car of vehicles) {
        const s = getVehState(car);
        if (!s || s.eliminated || !s.position) continue;
        const dx = s.position.x - p.position.x;
        const dy = s.position.y - p.position.y;
        const dz = s.position.z - p.position.z;
        if (dx * dx + dy * dy + dz * dz <= 9.0) {
          onCollect(car, p);
          pickups.splice(i, 1);
          break;
        }
      }
    }
  }
}

/**
 * 1. Ornament War:
 * 3 floating ornaments per car; weapon hits or Heavy Rams (> 22 m/s) pop/steal ornaments;
 * last standing or highest score at 120s wins.
 */
export function createOrnamentWarMode() {
  return {
    id: MODE_IDS.ORNAMENT_WAR,
    name: 'Ornament War',
    category: 'battle',
    worldType: 'arena',
    ctx: null,
    elapsed: 0,
    timeRemaining: BATTLE_DURATION_SEC,
    finished: false,
    droppedOrnaments: [],
    eliminationOrder: [],

    init(ctx = {}) {
      this.ctx = createModeContext({ modeId: this.id, ...ctx });
      this.elapsed = 0;
      this.timeRemaining = ctx.duration ?? BATTLE_DURATION_SEC;
      this.ctx.timeRemaining = this.timeRemaining;
      this.finished = false;
      this.droppedOrnaments = [];
      this.eliminationOrder = [];

      for (const car of this.ctx.vehicles || []) {
        const s = getVehState(car);
        if (!s) continue;
        s.ornaments = ORNAMENT_WAR_STARTING_ORNAMENTS;
        s.score = ORNAMENT_WAR_STARTING_ORNAMENTS;
        s.eliminated = false;
        s.finished = false;
        s.invulnTimer = 0;
        s.frozenTimer = 0;
        s.empTimer = 0;
        s.spinOutTimer = 0;
        s.shieldTimer = 0;
        s.kos = 0;
        s.hits = 0;
      }
      this._updateRankings();
      return this;
    },

    onFixedStep(dt) {
      if (this.finished || !this.ctx) return;
      const stepDt = Math.max(0, dt || 0);
      this.elapsed += stepDt;
      this.ctx.elapsed = this.elapsed;
      this.timeRemaining = Math.max(0, this.timeRemaining - stepDt);
      this.ctx.timeRemaining = this.timeRemaining;

      for (const car of this.ctx.vehicles || []) {
        const s = getVehState(car);
        if (s && typeof car?.step !== 'function') {
          s.invulnTimer = Math.max(0, (s.invulnTimer || 0) - stepDt);
        }
      }

      stepBouncingPickups(
        this.droppedOrnaments,
        stepDt,
        this.ctx.vehicles || [],
        (car, pickup) => this.onPickup(car, pickup),
        this.ctx.arena || 74
      );

      this._updateRankings();
      this._checkWinCondition();
    },

    onVehicleHit(attacker, victim, source) {
      const a = getVehState(attacker);
      const v = getVehState(victim);
      if (!v || v.eliminated || this.finished) return { hit: false };

      if (!source?.bypassShield && v.shieldTimer > 0) {
        v.shieldTimer = 0;
        return { hit: false, absorbed: true };
      }
      if (!source?.instantKO && !source?.bypassShield && v.invulnTimer > 0) {
        return { hit: false, invulnerable: true };
      }

      const ramHit = isHeavyRamHit(source, ORNAMENT_WAR_HEAVY_RAM_MPS);
      const weaponHit = isWeaponHit(source);
      if (!ramHit && !weaponHit) {
        return { hit: false, reason: 'below-heavy-ram-threshold' };
      }

      if (source?.instantKO) {
        v.ornaments = 0;
        v.score = 0;
        if (a && a.id !== v.id) {
          a.hits = (a.hits || 0) + 1;
          a.kos = (a.kos || 0) + 1;
        }
        v.eliminated = true;
        this.eliminationOrder.push(v.id);
        this.ctx?.events?.emit?.(EVENT_TYPES.KO, {
          modeId: this.id,
          attackerId: a?.id || null,
          attackerIsPlayer: Boolean(a?.isPlayer),
          victimId: v.id,
          victimName: getDisplayName(v),
        });
      } else if (v.ornaments > 0) {
        v.ornaments -= 1;
        v.score = v.ornaments;
        v.invulnTimer = 1.0;

        if (a && a.id !== v.id) {
          a.hits = (a.hits || 0) + 1;
          if (ramHit && !a.eliminated) {
            // Heavy Ram steals ornament directly onto attacker
            a.ornaments = Math.min(6, (a.ornaments || 0) + 1);
            a.score = a.ornaments;
          } else {
            // Weapon hit pops a bouncing ornament into the arena
            const pos = v.position || { x: 0, y: 1, z: 0 };
            const angle = (this.droppedOrnaments.length * 1.9) + 0.5;
            this.droppedOrnaments.push({
              type: 'ornament',
              value: 1,
              position: { x: pos.x, y: (pos.y || 1) + 1.0, z: pos.z },
              velocity: { x: Math.cos(angle) * 9, y: 7, z: Math.sin(angle) * 9 },
              pickupCooldown: 0.45,
              age: 0,
            });
          }
        }

        if (v.ornaments <= 0) {
          v.eliminated = true;
          this.eliminationOrder.push(v.id);
          if (a && a.id !== v.id) {
            a.kos = (a.kos || 0) + 1;
          }
          this.ctx?.events?.emit?.(EVENT_TYPES.KO, {
            modeId: this.id,
            attackerId: a?.id || null,
            attackerIsPlayer: Boolean(a?.isPlayer),
            victimId: v.id,
            victimName: getDisplayName(v),
          });
        }
      }

      if (!source?.fromEvent) {
        this.ctx?.events?.emit?.(EVENT_TYPES.VEHICLE_HIT, {
          attackerId: a?.id || null,
          victimId: v.id,
          source,
          fromMode: true,
          stolen: ramHit,
          victimOrnaments: v.ornaments,
        });
      }

      this._updateRankings();
      this._checkWinCondition();
      return { hit: true, stolen: ramHit, victimOrnaments: v.ornaments };
    },

    onPickup(car, item) {
      const s = getVehState(car);
      if (!s || s.eliminated) return;
      const type = typeof item === 'string' ? item : item?.type;
      if (type === 'ornament' || type === 'ornament-pickup') {
        s.ornaments = Math.min(6, (s.ornaments || 0) + (item?.value ?? 1));
        s.score = s.ornaments;
      } else if (type === 'item' && item?.itemId) {
        s.heldItem = item.itemId;
      }
      this._updateRankings();
    },

    onLapComplete() {},

    _updateRankings() {
      const sorted = sortBattleStandings(
        this.ctx?.vehicles || [],
        (s) => s.ornaments || 0,
        this.eliminationOrder
      );
      updateRanks(sorted, (s) => s.ornaments || 0);
      return sorted;
    },

    _checkWinCondition() {
      const vehicles = (this.ctx?.vehicles || []).map(getVehState).filter(Boolean);
      const active = vehicles.filter((v) => !v.eliminated);
      const players = vehicles.filter((v) => v.isPlayer);
      const allPlayersOut = players.length > 0 && players.every((v) => v.eliminated);
      if ((vehicles.length >= 2 && active.length <= 1) || allPlayersOut || this.timeRemaining <= 0) {
        this.finished = true;
        this.ctx.finished = true;
        if (active.length === 1) {
          active[0].finished = true;
          active[0].finishTime = this.elapsed;
        }
      }
    },

    getArenaState() {
      return {
        timeRemaining: this.timeRemaining,
        droppedOrnaments: this.droppedOrnaments,
      };
    },

    getScoreboard() {
      const sorted = this._updateRankings();
      return sorted.map(({ state: s }, idx) => ({
        id: s.id,
        rank: s.rank || idx + 1,
        name: getDisplayName(s),
        driverName: getDisplayName(s),
        carName: s.carName || s.carId || 'Sleigh',
        isPlayer: Boolean(s.isPlayer),
        ornaments: s.ornaments || 0,
        eliminated: Boolean(s.eliminated),
        kos: s.kos || 0,
        score: s.ornaments || 0,
        scoreText: s.eliminated ? 'OUT' : `${s.ornaments || 0} Ornaments`,
      }));
    },

    getEndResult() {
      const standings = this.getScoreboard();
      const player = standings.find((r) => r.id === 'player') || standings.find((r) => r.isPlayer) || standings[0] || null;
      return {
        modeId: this.id,
        modeLabel: this.name,
        isBattle: true,
        finished: this.finished,
        elapsed: this.elapsed,
        timeRemaining: this.timeRemaining,
        rank: player?.rank || 1,
        kos: player?.kos || 0,
        standings,
      };
    },
  };
}

/**
 * 2. Present Rush:
 * Collect regular (1 pt) and Golden (5 pts) presents;
 * hits blast 40% of carried presents outward as bouncing pickups; highest at 120s wins.
 */
export function createPresentRushMode() {
  return {
    id: MODE_IDS.PRESENT_RUSH,
    name: 'Present Rush',
    category: 'battle',
    worldType: 'arena',
    ctx: null,
    elapsed: 0,
    timeRemaining: BATTLE_DURATION_SEC,
    finished: false,
    arenaPresents: [],
    droppedPresents: [],

    init(ctx = {}) {
      this.ctx = createModeContext({ modeId: this.id, ...ctx });
      this.elapsed = 0;
      this.timeRemaining = ctx.duration ?? BATTLE_DURATION_SEC;
      this.ctx.timeRemaining = this.timeRemaining;
      this.finished = false;
      this.droppedPresents = [];
      this.externalArenaPresents = Boolean(ctx.externalArenaPresents);

      const arenaDef = ctx.arena || ARENA_DEFS['snowglobe-colosseum'];
      this.arenaPresents = (arenaDef?.giftNodes || []).map((node, idx) => ({
        id: node.id,
        type: idx % 6 === 0 ? 'golden-present' : 'present',
        value: idx % 6 === 0 ? 5 : 1,
        position: { x: node.x, y: node.y, z: node.z },
        active: true,
        respawnTimer: 0,
      }));

      for (const car of this.ctx.vehicles || []) {
        const s = getVehState(car);
        if (!s) continue;
        s.presents = 0;
        s.score = 0;
        s.eliminated = false;
        s.finished = false;
        s.invulnTimer = 0;
        s.frozenTimer = 0;
        s.empTimer = 0;
        s.spinOutTimer = 0;
        s.shieldTimer = 0;
        s.hits = 0;
        s.kos = 0;
      }
      this._updateRankings();
      return this;
    },

    onFixedStep(dt) {
      if (this.finished || !this.ctx) return;
      const stepDt = Math.max(0, dt || 0);
      this.elapsed += stepDt;
      this.ctx.elapsed = this.elapsed;
      this.timeRemaining = Math.max(0, this.timeRemaining - stepDt);
      this.ctx.timeRemaining = this.timeRemaining;

      for (const car of this.ctx.vehicles || []) {
        const s = getVehState(car);
        if (s && typeof car?.step !== 'function') {
          s.invulnTimer = Math.max(0, (s.invulnTimer || 0) - stepDt);
        }
      }

      if (!this.externalArenaPresents) {
        for (const node of this.arenaPresents) {
          if (!node.active) {
            node.respawnTimer = Math.max(0, node.respawnTimer - stepDt);
            if (node.respawnTimer <= 0) node.active = true;
            continue;
          }
          for (const car of this.ctx.vehicles || []) {
            const s = getVehState(car);
            if (!s || s.eliminated || !s.position) continue;
            const dx = s.position.x - node.position.x;
            const dy = s.position.y - node.position.y;
            const dz = s.position.z - node.position.z;
            if (dx * dx + dy * dy + dz * dz <= 7.5) {
              this.onPickup(car, node);
              node.active = false;
              node.respawnTimer = node.value >= 5 ? 14 : 7;
              break;
            }
          }
        }
      }

      stepBouncingPickups(
        this.droppedPresents,
        stepDt,
        this.ctx.vehicles || [],
        (car, pickup) => this.onPickup(car, pickup),
        this.ctx.arena || 74
      );

      this._updateRankings();
      if (this.timeRemaining <= 0) {
        this.finished = true;
        this.ctx.finished = true;
      }
    },

    onPickup(car, item) {
      const s = getVehState(car);
      if (!s || s.eliminated) return;
      const type = typeof item === 'string' ? item : item?.type;
      let pts = 0;
      if (type === 'golden-present' || type === 'golden_present' || item?.golden) {
        pts = item?.value ?? 5;
      } else if (type === 'present' || type === 'regular-present') {
        pts = item?.value ?? 1;
      } else if (type === 'item' && item?.itemId) {
        s.heldItem = item.itemId;
      }
      if (pts > 0) {
        s.presents = (s.presents || 0) + pts;
        s.score = s.presents;
      }
      this._updateRankings();
    },

    onVehicleHit(attacker, victim, source) {
      const a = getVehState(attacker);
      const v = getVehState(victim);
      if (!v || v.eliminated || this.finished) return { hit: false };
      if (!source?.bypassShield && v.shieldTimer > 0) {
        v.shieldTimer = 0;
        return { hit: false, absorbed: true };
      }
      if (!source?.instantKO && !source?.bypassShield && v.invulnTimer > 0) {
        return { hit: false, invulnerable: true };
      }
      const ramHit = isHeavyRamHit(source, COLLISION_HEAVY_RAM_MPS);
      const weaponHit = isWeaponHit(source);
      if (!ramHit && !weaponHit) {
        return { hit: false, reason: 'gentle-bump' };
      }

      v.invulnTimer = 0.9;
      if (a && a.id !== v.id) {
        a.hits = (a.hits || 0) + 1;
      }

      const carried = Math.max(0, v.presents || 0);
      const dropTotal = carried > 1 ? Math.round(carried * PRESENT_RUSH_DROP_RATIO) : 0;
      v.presents = Math.max(0, carried - dropTotal);
      v.score = v.presents;

      const pos = v.position || { x: 0, y: 1, z: 0 };
      let remaining = dropTotal;
      let idx = 0;
      while (remaining > 0) {
        const val = remaining >= 5 ? 5 : 1;
        remaining -= val;
        const angle = (idx * 2.39996) + this.elapsed;
        idx++;
        this.droppedPresents.push({
          type: val >= 5 ? 'golden-present' : 'present',
          value: val,
          position: { x: pos.x, y: (pos.y || 1) + 1.0, z: pos.z },
          velocity: {
            x: Math.cos(angle) * (8 + (idx % 3) * 2.5),
            y: 7.5 + (idx % 2) * 2,
            z: Math.sin(angle) * (8 + (idx % 3) * 2.5),
          },
          pickupCooldown: 0.45,
          age: 0,
        });
      }

      if (!source?.fromEvent) {
        this.ctx?.events?.emit?.(EVENT_TYPES.VEHICLE_HIT, {
          attackerId: a?.id || null,
          victimId: v.id,
          source,
          fromMode: true,
          droppedPresents: dropTotal,
        });
      }

      this._updateRankings();
      return { hit: true, droppedCount: dropTotal, victimPresents: v.presents };
    },

    onLapComplete() {},

    _updateRankings() {
      const sorted = sortBattleStandings(this.ctx?.vehicles || [], (s) => s.presents || 0);
      updateRanks(sorted, (s) => s.presents || 0);
      return sorted;
    },

    getArenaState() {
      return {
        timeRemaining: this.timeRemaining,
        arenaPresents: this.arenaPresents,
        droppedPresents: this.droppedPresents,
      };
    },

    getScoreboard() {
      const sorted = this._updateRankings();
      return sorted.map(({ state: s }, idx) => ({
        id: s.id,
        rank: s.rank || idx + 1,
        name: getDisplayName(s),
        driverName: getDisplayName(s),
        carName: s.carName || s.carId || 'Sleigh',
        isPlayer: Boolean(s.isPlayer),
        presents: s.presents || 0,
        score: s.presents || 0,
        scoreText: `${s.presents || 0} Presents`,
      }));
    },

    getEndResult() {
      const standings = this.getScoreboard();
      const player = standings.find((r) => r.id === 'player') || standings.find((r) => r.isPlayer) || standings[0] || null;
      return {
        modeId: this.id,
        modeLabel: this.name,
        isBattle: true,
        finished: this.finished,
        elapsed: this.elapsed,
        timeRemaining: this.timeRemaining,
        rank: player?.rank || 1,
        presents: player?.presents || 0,
        standings,
      };
    },
  };
}

/**
 * 3. Star Crown:
 * Hold the roof-mounted Star Crown (+1 pt/s, -6% top speed) to 45 pts;
 * hits knock it loose into the arena.
 */
export function createStarCrownMode() {
  return {
    id: MODE_IDS.STAR_CROWN,
    name: 'Star Crown',
    category: 'battle',
    worldType: 'arena',
    ctx: null,
    elapsed: 0,
    finished: false,
    targetPoints: STAR_CROWN_TARGET_POINTS,
    crown: {
      holderId: null,
      position: { x: 0, y: 1.4, z: 24 },
      velocity: { x: 0, y: 0, z: 0 },
      pickupCooldown: 0,
    },

    init(ctx = {}) {
      this.ctx = createModeContext({ modeId: this.id, ...ctx });
      this.elapsed = 0;
      this.finished = false;
      this.targetPoints = ctx.targetPoints ?? STAR_CROWN_TARGET_POINTS;
      // Spawn on open Lower Black-Ice Rink outside the 4.2m Giant Christmas Tree trunk collider
      const initialCrownPos = ctx.arena?.crownSpawn
        ? { ...ctx.arena.crownSpawn }
        : { x: 0, y: 1.4, z: 24 };
      this.crown = {
        holderId: null,
        position: initialCrownPos,
        velocity: { x: 0, y: 0, z: 0 },
        pickupCooldown: 0,
      };
      this.ctx.crownPos = this.crown.position;

      for (const car of this.ctx.vehicles || []) {
        const s = getVehState(car);
        if (!s) continue;
        s.hasCrown = false;
        s.crownScore = 0;
        s.score = 0;
        s.topSpeedMult = 1.0;
        s.eliminated = false;
        s.finished = false;
        s.invulnTimer = 0;
        s.frozenTimer = 0;
        s.empTimer = 0;
        s.spinOutTimer = 0;
        s.shieldTimer = 0;
        s.hits = 0;
        s.kos = 0;
        if (typeof car._preCrownBaseTopSpeed === 'number') {
          car.baseTopSpeed = car._preCrownBaseTopSpeed;
        }
      }
      this._updateRankings();
      return this;
    },

    _assignCrown(car) {
      const s = getVehState(car);
      if (!s) return;
      for (const other of this.ctx?.vehicles || []) {
        const os = getVehState(other);
        if (os && os.hasCrown) {
          os.hasCrown = false;
          os.topSpeedMult = 1.0;
          if (typeof other._preCrownBaseTopSpeed === 'number') {
            other.baseTopSpeed = other._preCrownBaseTopSpeed;
          }
        }
      }
      this.crown.holderId = s.id;
      s.hasCrown = true;
      s.topSpeedMult = STAR_CROWN_SPEED_MULT;
      if (typeof car.baseTopSpeed === 'number') {
        if (typeof car._preCrownBaseTopSpeed !== 'number') {
          car._preCrownBaseTopSpeed = car.baseTopSpeed;
        }
        car.baseTopSpeed = car._preCrownBaseTopSpeed * STAR_CROWN_SPEED_MULT;
      }
      this.ctx?.events?.emit?.(EVENT_TYPES.CROWN_CHANGE, {
        holderId: s.id,
        holderName: getDisplayName(s),
        isPlayer: Boolean(s.isPlayer),
      });
    },

    _knockCrownLoose(victimCar, victimState, attackerState) {
      victimState.hasCrown = false;
      victimState.topSpeedMult = 1.0;
      if (victimCar && typeof victimCar._preCrownBaseTopSpeed === 'number') {
        victimCar.baseTopSpeed = victimCar._preCrownBaseTopSpeed;
      }
      this.crown.holderId = null;
      this.crown.pickupCooldown = 1.2;

      const pos = victimState.position || { x: 0, y: 1.5, z: 0 };
      const angle = attackerState?.position
        ? Math.atan2(pos.z - attackerState.position.z, pos.x - attackerState.position.x)
        : this.elapsed;
      this.crown.position = { x: pos.x, y: (pos.y || 1.5) + 2.0, z: pos.z };
      this.crown.velocity = {
        x: Math.cos(angle) * 11,
        y: 8.5,
        z: Math.sin(angle) * 11,
      };

      this.ctx?.events?.emit?.(EVENT_TYPES.CROWN_CHANGE, {
        holderId: null,
        previousHolderId: victimState.id,
        knockedBy: attackerState?.id || null,
      });
    },

    onFixedStep(dt) {
      if (this.finished || !this.ctx) return;
      const stepDt = Math.max(0, dt || 0);
      this.elapsed += stepDt;
      this.ctx.elapsed = this.elapsed;

      this.crown.pickupCooldown = Math.max(0, this.crown.pickupCooldown - stepDt);
      for (const car of this.ctx.vehicles || []) {
        const s = getVehState(car);
        if (s && typeof car?.step !== 'function') {
          s.invulnTimer = Math.max(0, (s.invulnTimer || 0) - stepDt);
        }
      }

      if (this.crown.holderId) {
        const holderCar = (this.ctx.vehicles || []).find((c) => getVehState(c)?.id === this.crown.holderId);
        const holder = getVehState(holderCar);
        if (holder && !holder.eliminated) {
          if (holder.position) {
            this.crown.position.x = holder.position.x;
            this.crown.position.y = holder.position.y + 2.0;
            this.crown.position.z = holder.position.z;
          }
          holder.crownScore = (holder.crownScore || 0) + stepDt;
          holder.score = Math.min(this.targetPoints, Math.floor(holder.crownScore));
          if (holder.crownScore >= this.targetPoints) {
            holder.crownScore = this.targetPoints;
            holder.score = this.targetPoints;
            holder.finished = true;
            holder.finishTime = this.elapsed;
            this.finished = true;
            this.ctx.finished = true;
          }
        } else {
          this.crown.holderId = null;
        }
      } else {
        // Loose crown physics in arena (yield vertical gravity while Sleigh Magnet tethers it)
        if (!this.crown.magnetOwnerId) {
          this.crown.velocity.y -= 18 * stepDt;
          this.crown.position.x += this.crown.velocity.x * stepDt;
          this.crown.position.y += this.crown.velocity.y * stepDt;
          this.crown.position.z += this.crown.velocity.z * stepDt;
        } else {
          this.crown.velocity.x = 0;
          this.crown.velocity.y = 0;
          this.crown.velocity.z = 0;
        }
        const crownFloorY = querySurfaceHeight(this.crown.position, null, this.ctx?.arena) + 1.2;
        if (this.crown.position.y < crownFloorY) {
          this.crown.position.y = crownFloorY;
          this.crown.velocity.y = Math.abs(this.crown.velocity.y) * 0.45;
          this.crown.velocity.x *= 0.85;
          this.crown.velocity.z *= 0.85;
        }
        // Push loose crown outside the central Giant Christmas Tree trunk (r < 4.6m) when not magnet-pulled
        const cr = Math.hypot(this.crown.position.x, this.crown.position.z);
        if (this.ctx?.arena && !this.crown.magnetOwnerId && cr < 4.6) {
          const ang = cr > 1e-3 ? Math.atan2(this.crown.position.z, this.crown.position.x) : 0;
          this.crown.position.x = Math.cos(ang) * 4.8;
          this.crown.position.z = Math.sin(ang) * 4.8;
        }
        clampPointToArena(this.crown.position, this.crown.velocity, this.ctx?.arena, 74, 0.7, 0.5);

        if (this.crown.pickupCooldown <= 0) {
          for (const car of this.ctx.vehicles || []) {
            const s = getVehState(car);
            if (!s || s.eliminated || !s.position) continue;
            const dx = s.position.x - this.crown.position.x;
            const dy = s.position.y - this.crown.position.y;
            const dz = s.position.z - this.crown.position.z;
            if (dx * dx + dy * dy + dz * dz <= 10.24) {
              this._assignCrown(car);
              break;
            }
          }
        }
      }

      this.ctx.crownPos = this.crown.position;
      this._updateRankings();
    },

    onPickup(car, item) {
      const s = getVehState(car);
      if (!s || s.eliminated || this.finished) return;
      const type = typeof item === 'string' ? item : item?.type;
      if (type === 'star-crown' || type === 'crown') {
        if (!this.crown.holderId && this.crown.pickupCooldown <= 0) {
          this._assignCrown(car);
        }
      } else if (type === 'item' && item?.itemId) {
        s.heldItem = item.itemId;
      }
      this.ctx.crownPos = this.crown.position;
      this._updateRankings();
    },

    onVehicleHit(attacker, victim, source) {
      const a = getVehState(attacker);
      const v = getVehState(victim);
      if (!v || v.eliminated || this.finished) return { hit: false };
      if (!source?.bypassShield && v.shieldTimer > 0) {
        v.shieldTimer = 0;
        return { hit: false, absorbed: true };
      }
      if (!source?.instantKO && !source?.bypassShield && v.invulnTimer > 0) {
        return { hit: false, invulnerable: true };
      }
      const ramHit = isHeavyRamHit(source, COLLISION_HEAVY_RAM_MPS);
      const weaponHit = isWeaponHit(source);
      if (!ramHit && !weaponHit) {
        return { hit: false, reason: 'gentle-bump' };
      }

      v.invulnTimer = 0.8;
      if (a && a.id !== v.id) {
        a.hits = (a.hits || 0) + 1;
      }

      let knockedCrown = false;
      if (v.hasCrown || this.crown.holderId === v.id) {
        this._knockCrownLoose(victim, v, a);
        knockedCrown = true;
      }

      if (!source?.fromEvent) {
        this.ctx?.events?.emit?.(EVENT_TYPES.VEHICLE_HIT, {
          attackerId: a?.id || null,
          victimId: v.id,
          source,
          fromMode: true,
          knockedCrown,
        });
      }

      this._updateRankings();
      return { hit: true, knockedCrown };
    },

    onLapComplete() {},

    _updateRankings() {
      const sorted = sortBattleStandings(this.ctx?.vehicles || [], (s) => s.crownScore || 0);
      updateRanks(sorted, (s) => s.crownScore || 0);
      return sorted;
    },

    getArenaState() {
      return {
        crown: this.crown,
        targetPoints: this.targetPoints,
      };
    },

    getScoreboard() {
      const sorted = this._updateRankings();
      return sorted.map(({ state: s }, idx) => ({
        id: s.id,
        rank: s.rank || idx + 1,
        name: getDisplayName(s),
        driverName: getDisplayName(s),
        carName: s.carName || s.carId || 'Sleigh',
        isPlayer: Boolean(s.isPlayer),
        hasCrown: Boolean(s.hasCrown),
        crownScore: s.crownScore || 0,
        score: Math.floor(s.crownScore || 0),
        scoreText: `${Math.floor(s.crownScore || 0)} / ${this.targetPoints}`,
      }));
    },

    getEndResult() {
      const standings = this.getScoreboard();
      const player = standings.find((r) => r.id === 'player') || standings.find((r) => r.isPlayer) || standings[0] || null;
      return {
        modeId: this.id,
        modeLabel: this.name,
        isBattle: true,
        finished: this.finished,
        elapsed: this.elapsed,
        rank: player?.rank || 1,
        crownScore: player?.crownScore || 0,
        standings,
      };
    },
  };
}

/**
 * 4. Blizzard Derby:
 * Shrinking cyan Blizzard Dome every 20s (radius shrinks from 78m down to 18m);
 * cars outside storm take damage/freeze and get eliminated; last car standing wins.
 */
export function createBlizzardDerbyMode() {
  return {
    id: MODE_IDS.BLIZZARD_DERBY,
    name: 'Blizzard Derby',
    category: 'battle',
    worldType: 'arena',
    ctx: null,
    elapsed: 0,
    finished: false,
    stormCenter: { x: 0, y: 0, z: 0 },
    stormRadius: BLIZZARD_INITIAL_RADIUS,
    stormPhase: 0,
    stormShrinkTimer: 0,
    stormDps: 25,
    eliminationOrder: [],

    init(ctx = {}) {
      this.ctx = createModeContext({ modeId: this.id, ...ctx });
      this.elapsed = 0;
      this.finished = false;
      this.stormCenter = { x: 0, y: 0, z: 0, ...(ctx.stormCenter || {}) };
      this.stormRadius = BLIZZARD_INITIAL_RADIUS;
      this.stormPhase = 0;
      this.stormShrinkTimer = 0;
      this._lastShrinkWarnPhase = -1;
      this.stormDps = ctx.stormDps ?? 25;
      this.eliminationOrder = [];

      for (const car of this.ctx.vehicles || []) {
        const s = getVehState(car);
        if (!s) continue;
        s.health = 100;
        s.maxHealth = 100;
        s.score = 100;
        s.outsideStorm = false;
        s.eliminated = false;
        s.finished = false;
        s.invulnTimer = 0;
        s.frozenTimer = 0;
        s.empTimer = 0;
        s.spinOutTimer = 0;
        s.shieldTimer = 0;
        s.kos = 0;
        s.hits = 0;
      }
      this._updateRankings();
      return this;
    },

    onFixedStep(dt) {
      if (this.finished || !this.ctx) return;
      const stepDt = Math.max(0, dt || 0);
      this.elapsed += stepDt;
      this.ctx.elapsed = this.elapsed;
      this.ctx.stormRadius = this.stormRadius;

      for (const car of this.ctx.vehicles || []) {
        const s = getVehState(car);
        if (s && typeof car?.step !== 'function') {
          s.invulnTimer = Math.max(0, (s.invulnTimer || 0) - stepDt);
        }
      }

      this.stormShrinkTimer += stepDt;
      if (BLIZZARD_SHRINK_INTERVAL_SEC - this.stormShrinkTimer <= 4.0 && this._lastShrinkWarnPhase !== this.stormPhase && this.stormRadius > BLIZZARD_MIN_RADIUS) {
        this._lastShrinkWarnPhase = this.stormPhase;
        this.ctx.events?.emit?.(EVENT_TYPES.TOAST, { text: '🌪️ BLIZZARD RING SHRINKING!', tone: 'gold', duration: 2.0 });
      }
      while (this.stormShrinkTimer >= BLIZZARD_SHRINK_INTERVAL_SEC) {
        this.stormShrinkTimer -= BLIZZARD_SHRINK_INTERVAL_SEC;
        this.stormPhase += 1;
        this.stormRadius = clamp(
          BLIZZARD_INITIAL_RADIUS - this.stormPhase * BLIZZARD_SHRINK_STEP_M,
          BLIZZARD_MIN_RADIUS,
          BLIZZARD_INITIAL_RADIUS
        );
      }

      for (const car of this.ctx.vehicles || []) {
        const s = getVehState(car);
        if (!s || s.eliminated) continue;
        const pos = s.position || { x: 0, y: 0, z: 0 };
        const dist = Math.hypot(pos.x - this.stormCenter.x, pos.z - this.stormCenter.z);
        if (dist > this.stormRadius) {
          s.outsideStorm = true;
          s.frozenTimer = Math.max(s.frozenTimer || 0, 0.35);
          s.health = Math.max(0, (s.health ?? 100) - this.stormDps * stepDt);
          s.score = Math.ceil(s.health);
          if (s.health <= 0) {
            this._eliminateCar(s, null, 'blizzard-storm');
          }
        } else {
          s.outsideStorm = false;
        }
      }

      this._updateRankings();
      this._checkWinCondition();
    },

    _eliminateCar(victimState, attackerState, reason) {
      if (victimState.eliminated) return;
      victimState.eliminated = true;
      victimState.health = 0;
      victimState.score = 0;
      victimState.finishTime = this.elapsed;
      this.eliminationOrder.push(victimState.id);
      if (attackerState && attackerState.id !== victimState.id) {
        attackerState.kos = (attackerState.kos || 0) + 1;
      }
      this.ctx?.events?.emit?.(EVENT_TYPES.KO, {
        modeId: this.id,
        attackerId: attackerState?.id || null,
        attackerIsPlayer: Boolean(attackerState?.isPlayer),
        victimId: victimState.id,
        victimName: getDisplayName(victimState),
        reason,
      });
    },

    onVehicleHit(attacker, victim, source) {
      const a = getVehState(attacker);
      const v = getVehState(victim);
      if (!v || v.eliminated || this.finished) return { hit: false };
      if (!source?.bypassShield && v.shieldTimer > 0) {
        v.shieldTimer = 0;
        return { hit: false, absorbed: true };
      }
      if (!source?.instantKO && !source?.bypassShield && v.invulnTimer > 0) {
        return { hit: false, invulnerable: true };
      }
      const ramHit = isHeavyRamHit(source, COLLISION_HEAVY_RAM_MPS);
      const weaponHit = isWeaponHit(source);
      if (!ramHit && !weaponHit) {
        return { hit: false, reason: 'gentle-bump' };
      }
      if (a && a.id !== v.id) {
        a.hits = (a.hits || 0) + 1;
      }
      const rawDmg = source?.instantKO ? (v.health ?? 100) : (ramHit ? 24 : 16);
      const armorMitigation = source?.instantKO ? 1 : Math.sqrt(clamp(v.armorRating || 1.0, 0.75, 2.2));
      const dmg = source?.instantKO ? rawDmg : Math.max(8, Math.round(rawDmg / armorMitigation));
      v.health = Math.max(0, (v.health ?? 100) - dmg);
      v.score = Math.ceil(v.health);
      v.invulnTimer = Math.max(v.invulnTimer || 0, 0.35);
      if (v.health <= 0) {
        this._eliminateCar(v, a, source?.type || 'combat');
      }
      if (!source?.fromEvent) {
        this.ctx?.events?.emit?.(EVENT_TYPES.VEHICLE_HIT, {
          attackerId: a?.id || null,
          victimId: v.id,
          source,
          fromMode: true,
          damage: dmg,
          victimHealth: v.health,
        });
      }
      this._updateRankings();
      this._checkWinCondition();
      return { hit: true, damage: dmg, victimHealth: v.health };
    },

    onPickup(car, item) {
      const s = getVehState(car);
      if (!s || s.eliminated) return;
      const type = typeof item === 'string' ? item : item?.type;
      if (type === 'item' && item?.itemId) s.heldItem = item.itemId;
      else if (type === 'repair' || type === 'medkit') {
        s.health = Math.min(100, (s.health ?? 100) + (item?.value ?? 20));
        s.score = Math.ceil(s.health);
      }
    },

    onLapComplete() {},

    _updateRankings() {
      const sorted = sortBattleStandings(
        this.ctx?.vehicles || [],
        (s) => s.health ?? 0,
        this.eliminationOrder
      );
      updateRanks(sorted, (s) => s.health ?? 0);
      return sorted;
    },

    _checkWinCondition() {
      const vehicles = (this.ctx?.vehicles || []).map(getVehState).filter(Boolean);
      const active = vehicles.filter((v) => !v.eliminated);
      const players = vehicles.filter((v) => v.isPlayer);
      const allPlayersOut = players.length > 0 && players.every((v) => v.eliminated);
      if ((vehicles.length >= 2 && active.length <= 1) || (vehicles.length === 1 && active.length === 0) || allPlayersOut) {
        this.finished = true;
        this.ctx.finished = true;
        if (active.length === 1) {
          active[0].finished = true;
          active[0].finishTime = this.elapsed;
        }
      }
    },

    getArenaState() {
      return {
        stormCenter: this.stormCenter,
        stormRadius: this.stormRadius,
        stormMinRadius: BLIZZARD_MIN_RADIUS,
        stormMaxRadius: BLIZZARD_INITIAL_RADIUS,
        nextShrinkIn: Math.max(0, BLIZZARD_SHRINK_INTERVAL_SEC - this.stormShrinkTimer),
      };
    },

    getScoreboard() {
      const sorted = this._updateRankings();
      return sorted.map(({ state: s }, idx) => ({
        id: s.id,
        rank: s.rank || idx + 1,
        name: getDisplayName(s),
        driverName: getDisplayName(s),
        carName: s.carName || s.carId || 'Sleigh',
        isPlayer: Boolean(s.isPlayer),
        health: Math.ceil(s.health ?? 0),
        outsideStorm: Boolean(s.outsideStorm),
        eliminated: Boolean(s.eliminated),
        kos: s.kos || 0,
        score: Math.ceil(s.health ?? 0),
        scoreText: s.eliminated ? 'FROZEN OUT' : `${Math.ceil(s.health ?? 0)} HP`,
      }));
    },

    getEndResult() {
      const standings = this.getScoreboard();
      const player = standings.find((r) => r.id === 'player') || standings.find((r) => r.isPlayer) || standings[0] || null;
      return {
        modeId: this.id,
        modeLabel: this.name,
        isBattle: true,
        finished: this.finished,
        elapsed: this.elapsed,
        stormRadius: this.stormRadius,
        rank: player?.rank || 1,
        kos: player?.kos || 0,
        standings,
      };
    },
  };
}
