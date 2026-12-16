import { MODE_IDS, createModeContext } from '../contracts.js';
import { EVENT_TYPES } from '../core/events.js';
import { clamp } from '../core/math.js';

export const GP_POINTS_TABLE = Object.freeze([15, 12, 10, 8, 6, 5, 4, 3, 2, 1, 0, 0]);
export const KNOCKOUT_GATE_INTERVAL_SEC = 35;
export const ENDLESS_INITIAL_CLOCK_SEC = 60;
export const ENDLESS_OVERTAKE_BONUS_SEC = 4;
export const ENDLESS_LAP_BONUS_SEC = 12;

export function getVehState(car) {
  if (!car) return null;
  if (typeof car.getState === 'function') return car.getState();
  return car.state ?? car;
}

function getDisplayName(state) {
  return state?.driverName || state?.name || state?.id || 'Racer';
}

function updateVehicleTrackProgress(car, state, modeState) {
  const track = modeState.ctx?.track;
  if (!track || typeof track.updateLapProgress !== 'function') {
    const lap = Math.max(1, state.lap || 1);
    const splineS = clamp(state.splineS || 0, 0, 1);
    state.lap = lap;
    state.splineS = splineS;
    state.totalProgress = (lap - 1) + splineS;
    return { lapCompleted: false, lapRejected: false, wrongWay: false };
  }

  let pState = modeState.progressStates.get(state.id);
  if (!pState) {
    pState = track.createProgressState(modeState.ctx.reverse ? -1 : 1);
    modeState.progressStates.set(state.id, pState);
  }

  const res = track.updateLapProgress(pState, state.position, { forward: state.forward });
  state.lap = pState.lap;
  state.splineS = pState.lapProgress;
  state.totalProgress = pState.totalProgress;
  state.wrongWay = Boolean(pState.wrongWay);
  return res;
}

function sortRaceStandings(vehicles, finishOrder, eliminationOrder = []) {
  const finishIndex = new Map();
  finishOrder.forEach((id, idx) => finishIndex.set(id, idx));

  const elimIndex = new Map();
  eliminationOrder.forEach((id, idx) => elimIndex.set(id, idx));

  const entries = vehicles.map((car) => ({
    car,
    state: getVehState(car),
  }));

  entries.sort((a, b) => {
    const sa = a.state;
    const sb = b.state;

    const aElim = Boolean(sa.eliminated);
    const bElim = Boolean(sb.eliminated);
    if (aElim !== bElim) return aElim ? 1 : -1;
    if (aElim && bElim) {
      // Last eliminated ranks higher than earlier eliminated
      return (elimIndex.get(sb.id) ?? -1) - (elimIndex.get(sa.id) ?? -1);
    }

    const aFin = Boolean(sa.finished);
    const bFin = Boolean(sb.finished);
    if (aFin !== bFin) return aFin ? -1 : 1;
    if (aFin && bFin) {
      const fa = finishIndex.get(sa.id);
      const fb = finishIndex.get(sb.id);
      if (fa !== undefined && fb !== undefined && fa !== fb) return fa - fb;
      return (sa.finishTime || 0) - (sb.finishTime || 0);
    }

    const progDiff = (sb.totalProgress || 0) - (sa.totalProgress || 0);
    if (Math.abs(progDiff) > 1e-6) return progDiff;
    return String(sa.id).localeCompare(String(sb.id));
  });

  return entries;
}

function buildTrafficFleet(track, count = 8, reverse = false) {
  const dir = reverse ? -1 : 1;
  const totalLength = track?.totalLength || 2400;
  const lanes = [-5.2, 0, 5.2];
  const fleet = [];
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const s = t * totalLength;
    const laneOffset = lanes[i % lanes.length];
    const sample = track?.sampleAtS ? track.sampleAtS(s) : null;
    const pos = sample
      ? {
          x: sample.pos.x + sample.binormal.x * laneOffset,
          y: sample.pos.y + sample.normal.y * 0.75,
          z: sample.pos.z + sample.binormal.z * laneOffset,
        }
      : { x: laneOffset, y: 0.75, z: s };
    fleet.push({
      id: `traffic-truck-${i}`,
      type: 'delivery-truck',
      s,
      t,
      lateralOffset: laneOffset,
      speedMps: 15 + (i % 3) * 3.5,
      direction: dir,
      pos,
      tangent: sample?.tangent || { x: 0, y: 0, z: dir },
      overtakenByPlayer: false,
      lastPlayerDeltaS: null,
    });
  }
  return fleet;
}

function wrappedDeltaS(fromS, toS, totalLength) {
  let d = toS - fromS;
  while (d > totalLength * 0.5) d -= totalLength;
  while (d < -totalLength * 0.5) d += totalLength;
  return d;
}

/**
 * Grand Prix (8-12 racers, 3 laps, Forward/Reverse, Rookie/Pro/Ace, Pure or Warfare).
 */
export function createGrandPrixMode() {
  return {
    id: MODE_IDS.GRAND_PRIX,
    name: 'North Pole Grand Prix',
    category: 'race',
    worldType: 'track',
    ctx: null,
    elapsed: 0,
    finished: false,
    totalLaps: 3,
    racerCount: 8,
    finishOrder: [],
    progressStates: new Map(),
    prevRanks: new Map(),

    init(ctx = {}) {
      this.ctx = createModeContext({ modeId: this.id, ...ctx });
      this.elapsed = 0;
      this.finished = false;
      this.totalLaps = Math.max(1, this.ctx.totalLaps || 3);
      this.racerCount = clamp(this.ctx.racerCount || this.ctx.vehicles.length || 8, 1, 12);
      this.finishOrder = [];
      this.progressStates = new Map();
      this.prevRanks = new Map();
      this._lapStartMap = new Map();
      this.bestLapMs = null;

      const vehicles = this.ctx.vehicles || [];
      vehicles.forEach((car, idx) => {
        const s = getVehState(car);
        if (!s) return;
        s.lap = Math.max(1, s.lap || 1);
        s.finished = false;
        s.finishTime = 0;
        s.eliminated = false;
        s.rank = idx + 1;
        s.score = 0;
        s.hits = 0;
        s.kos = 0;
        s.coinsCollected = 0;
        s.stuntCount = 0;
        s.totalProgress = (s.lap - 1) + clamp(s.splineS || 0, 0, 1);
        this.prevRanks.set(s.id, s.rank);
      });
      return this;
    },

    onFixedStep(dt) {
      if (this.finished || !this.ctx) return;
      const stepDt = Math.max(0, dt || 0);
      this.elapsed += stepDt;
      this.ctx.elapsed = this.elapsed;

      const vehicles = this.ctx.vehicles || [];
      for (const car of vehicles) {
        const s = getVehState(car);
        if (!s || s.finished || s.eliminated) continue;
        const progRes = updateVehicleTrackProgress(car, s, this);
        if (progRes.lapCompleted) {
          this._processLapCompletion(car, s, true);
        }
      }

      this._updateRankings();
      this._checkCompletion();
    },

    _processLapCompletion(car, s, alreadyIncrementedBySpline = false) {
      if (!s || s.finished || s.eliminated) return;
      if (!alreadyIncrementedBySpline) {
        s.lap = (s.lap || 1) + 1;
        s.splineS = 0;
        s.totalProgress = s.lap - 1;
      }

      const completedLap = Math.min(this.totalLaps, s.lap - 1);
      if (!this._lapStartMap) this._lapStartMap = new Map();
      const prevLapStart = this._lapStartMap.get(s.id) ?? 0;
      const lapMs = Math.max(1, Math.round((this.elapsed - prevLapStart) * 1000));
      this._lapStartMap.set(s.id, this.elapsed);
      if (s.isPlayer && (this.bestLapMs == null || lapMs < this.bestLapMs)) {
        this.bestLapMs = lapMs;
      }
      this.ctx.events?.emit?.(EVENT_TYPES.LAP_COMPLETE, {
        vehicleId: s.id,
        isPlayer: Boolean(s.isPlayer),
        lap: completedLap,
        nextLap: Math.min(this.totalLaps, s.lap),
        totalLaps: this.totalLaps,
        finalLap: s.lap === this.totalLaps,
        lapMs,
        elapsed: this.elapsed,
      });

      if (s.lap > this.totalLaps) {
        s.finished = true;
        s.finishTime = this.elapsed;
        s.totalProgress = this.totalLaps;
        if (!this.finishOrder.includes(s.id)) {
          this.finishOrder.push(s.id);
        }
        this._updateRankings();
        this.ctx.events?.emit?.(EVENT_TYPES.RACE_FINISH, {
          modeId: this.id,
          vehicleId: s.id,
          isPlayer: Boolean(s.isPlayer),
          rank: s.rank,
          finishTime: s.finishTime,
        });
      }
    },

    onLapComplete(car) {
      const s = getVehState(car);
      if (!s || !this.ctx) return;
      this._processLapCompletion(car, s, false);
      this._updateRankings();
      this._checkCompletion();
    },

    onVehicleHit(attacker, victim, source) {
      const a = getVehState(attacker);
      const v = getVehState(victim);
      if (!v || v.eliminated) return { hit: false };
      if (v.shieldTimer > 0) {
        v.shieldTimer = 0;
        return { hit: false, absorbed: true };
      }
      if (a && a.id !== v.id) {
        a.hits = (a.hits || 0) + 1;
      }
      if (!source?.fromEvent) {
        this.ctx?.events?.emit?.(EVENT_TYPES.VEHICLE_HIT, {
          attackerId: a?.id || null,
          victimId: v.id,
          source,
          fromMode: true,
        });
      }
      return { hit: true };
    },

    onPickup(car, item) {
      const s = getVehState(car);
      if (!s) return;
      const type = typeof item === 'string' ? item : item?.type;
      if (type === 'coin') {
        const add = Math.max(0, Number(item?.value ?? 1) || 0);
        s.coinsCollected = (s.coinsCollected || 0) + add;
        s.coins = clamp((s.coins || 0) + add, 0, 10);
      } else if (type === 'item' && item?.itemId) {
        s.heldItem = item.itemId;
      }
    },

    _updateRankings() {
      const sorted = sortRaceStandings(this.ctx.vehicles || [], this.finishOrder);
      sorted.forEach((entry, idx) => {
        const s = entry.state;
        const newRank = idx + 1;
        const prevRank = this.prevRanks.get(s.id) ?? newRank;
        s.rank = newRank;
        s.score = GP_POINTS_TABLE[idx] ?? 0;
        if (this.elapsed > 1.5 && newRank < prevRank && !s.finished) {
          this.ctx.events?.emit?.(EVENT_TYPES.OVERTAKE, {
            vehicleId: s.id,
            isPlayer: Boolean(s.isPlayer),
            oldRank: prevRank,
            newRank,
          });
        }
        this.prevRanks.set(s.id, newRank);
      });
    },

    _checkCompletion() {
      const vehicles = (this.ctx.vehicles || []).map(getVehState).filter(Boolean);
      if (vehicles.length === 0) return;
      const players = vehicles.filter((v) => v.isPlayer);
      const allDone = vehicles.every((v) => v.finished || v.eliminated);
      const allPlayersDone = players.length > 0 && players.every((v) => v.finished || v.eliminated);
      if (allDone || allPlayersDone) {
        this.finished = true;
        this.ctx.finished = true;
      }
    },

    getScoreboard() {
      const sorted = sortRaceStandings(this.ctx?.vehicles || [], this.finishOrder);
      return sorted.map(({ state: s }, idx) => ({
        id: s.id,
        rank: s.rank || idx + 1,
        name: getDisplayName(s),
        driverName: getDisplayName(s),
        carName: s.carName || s.carId || 'Sleigh',
        isPlayer: Boolean(s.isPlayer),
        lap: Math.min(this.totalLaps, s.lap || 1),
        totalLaps: this.totalLaps,
        totalProgress: s.totalProgress || 0,
        points: GP_POINTS_TABLE[idx] ?? 0,
        score: s.finished ? (GP_POINTS_TABLE[idx] ?? 0) : `${Math.round((s.totalProgress || 0) * 100)}%`,
        finished: Boolean(s.finished),
        finishTime: s.finishTime || 0,
        kos: s.kos || 0,
      }));
    },

    getEndResult() {
      const standings = this.getScoreboard();
      const player = standings.find((r) => r.id === 'player') || standings.find((r) => r.isPlayer) || standings[0] || null;
      return {
        modeId: this.id,
        modeLabel: this.name,
        isBattle: false,
        finished: this.finished,
        elapsed: this.elapsed,
        elapsedSec: this.elapsed,
        bestLapMs: this.bestLapMs || null,
        difficulty: this.ctx?.difficulty || 'pro',
        reverse: Boolean(this.ctx?.reverse),
        rank: player?.rank || 1,
        points: player?.points || 0,
        kos: player?.kos || 0,
        standings,
      };
    },
  };
}

/**
 * Knockout Elimination:
 * Lowest-ranked active racer eliminated at each 35s gate after Lap 1 completes,
 * until 1 winner remains or player is eliminated.
 */
export function createKnockoutMode() {
  return {
    id: MODE_IDS.KNOCKOUT,
    name: 'Knockout Elimination',
    category: 'race',
    worldType: 'track',
    ctx: null,
    elapsed: 0,
    finished: false,
    lap1Completed: false,
    lap1CompletedAt: null,
    gateTimer: 0,
    gateCount: 0,
    eliminationOrder: [],
    finishOrder: [],
    progressStates: new Map(),

    init(ctx = {}) {
      this.ctx = createModeContext({ modeId: this.id, ...ctx });
      this.elapsed = 0;
      this.finished = false;
      this.lap1Completed = false;
      this.lap1CompletedAt = null;
      this.gateTimer = 0;
      this.gateCount = 0;
      this._lastGateWarn = 0;
      this.bestLapMs = null;
      this._lapStartMap = new Map();
      this.eliminationOrder = [];
      this.finishOrder = [];
      this.progressStates = new Map();

      for (const car of this.ctx.vehicles || []) {
        const s = getVehState(car);
        if (!s) continue;
        s.lap = 1;
        s.eliminated = false;
        s.finished = false;
        s.finishTime = 0;
        s.score = 0;
        s.hits = 0;
        s.kos = 0;
        s.coinsCollected = 0;
        s.stuntCount = 0;
        s.totalProgress = clamp(s.splineS || 0, 0, 1);
      }
      this._updateRankings();
      return this;
    },

    onFixedStep(dt) {
      if (this.finished || !this.ctx) return;
      const stepDt = Math.max(0, dt || 0);
      this.elapsed += stepDt;
      this.ctx.elapsed = this.elapsed;

      for (const car of this.ctx.vehicles || []) {
        const s = getVehState(car);
        if (!s || s.eliminated || s.finished) continue;
        const progRes = updateVehicleTrackProgress(car, s, this);
        if (progRes.lapCompleted || s.lap >= 2 || s.totalProgress >= 1.0) {
          this._markLap1Cleared();
        }
        if (progRes.lapCompleted) {
          this.ctx.events?.emit?.(EVENT_TYPES.LAP_COMPLETE, {
            vehicleId: s.id,
            isPlayer: Boolean(s.isPlayer),
            lap: Math.max(1, s.lap - 1),
            elapsed: this.elapsed,
          });
        }
      }

      this._updateRankings();

      if (this.lap1Completed) {
        this.gateTimer += stepDt;
        const rem = KNOCKOUT_GATE_INTERVAL_SEC - this.gateTimer;
        if (rem <= 10.0 && rem > 5.0 && this._lastGateWarn !== 10) {
          this._lastGateWarn = 10;
          this.ctx.events?.emit?.(EVENT_TYPES.TOAST, { text: '💣 KNOCKOUT GATE IN 10s!', tone: 'gold', duration: 1.8 });
        } else if (rem <= 5.0 && rem > 0 && this._lastGateWarn !== 5) {
          this._lastGateWarn = 5;
          this.ctx.events?.emit?.(EVENT_TYPES.TOAST, { text: '⚠ ELIMINATION IN 5s!', tone: 'gold', duration: 1.6 });
        }
        while (this.gateTimer >= KNOCKOUT_GATE_INTERVAL_SEC && !this.finished) {
          this.gateTimer -= KNOCKOUT_GATE_INTERVAL_SEC;
          this._lastGateWarn = 0;
          this._eliminateLowest();
        }
      }
    },

    _markLap1Cleared() {
      if (!this.lap1Completed) {
        this.lap1Completed = true;
        this.lap1CompletedAt = this.elapsed;
        this.gateTimer = 0;
      }
    },

    _eliminateLowest() {
      const sorted = sortRaceStandings(this.ctx.vehicles || [], this.finishOrder, this.eliminationOrder);
      const active = sorted.filter((e) => !e.state.eliminated);
      if (active.length <= 1) {
        if (active.length === 1) {
          active[0].state.finished = true;
          active[0].state.finishTime = this.elapsed;
          this.finishOrder.push(active[0].state.id);
        }
        this.finished = true;
        this.ctx.finished = true;
        return;
      }

      const victimEntry = active[active.length - 1];
      const victim = victimEntry.state;
      victim.eliminated = true;
      victim.finishTime = this.elapsed;
      this.gateCount += 1;
      this.eliminationOrder.push(victim.id);

      this.ctx.events?.emit?.(EVENT_TYPES.KO, {
        modeId: this.id,
        victimId: victim.id,
        victimName: getDisplayName(victim),
        gateNumber: this.gateCount,
        remaining: active.length - 1,
        reason: 'knockout-gate',
      });

      this._updateRankings();

      const remaining = active.length - 1;
      const activePlayers = (this.ctx.vehicles || []).map(getVehState).filter((v) => v && v.isPlayer && !v.eliminated);
      if ((victim.isPlayer && activePlayers.length === 0) || remaining <= 1) {
        if (remaining === 1) {
          const winner = active[0].state;
          winner.finished = true;
          winner.finishTime = this.elapsed;
          if (!this.finishOrder.includes(winner.id)) this.finishOrder.push(winner.id);
        }
        this.finished = true;
        this.ctx.finished = true;
      }
    },

    onLapComplete(car) {
      const s = getVehState(car);
      if (!s || s.eliminated || !this.ctx) return;
      s.lap = (s.lap || 1) + 1;
      s.splineS = 0;
      s.totalProgress = s.lap - 1;
      this._markLap1Cleared();
      this.ctx.events?.emit?.(EVENT_TYPES.LAP_COMPLETE, {
        vehicleId: s.id,
        isPlayer: Boolean(s.isPlayer),
        lap: s.lap - 1,
        elapsed: this.elapsed,
      });
      this._updateRankings();
    },

    onVehicleHit(attacker, victim, source) {
      const a = getVehState(attacker);
      const v = getVehState(victim);
      if (!v || v.eliminated) return { hit: false };
      if (v.shieldTimer > 0) {
        v.shieldTimer = 0;
        return { hit: false, absorbed: true };
      }
      if (a && a.id !== v.id) a.hits = (a.hits || 0) + 1;
      if (!source?.fromEvent) {
        this.ctx?.events?.emit?.(EVENT_TYPES.VEHICLE_HIT, {
          attackerId: a?.id || null,
          victimId: v.id,
          source,
          fromMode: true,
        });
      }
      return { hit: true };
    },

    onPickup(car, item) {
      const s = getVehState(car);
      if (!s || s.eliminated) return;
      const type = typeof item === 'string' ? item : item?.type;
      if (type === 'coin') {
        const add = Math.max(0, Number(item?.value ?? 1) || 0);
        s.coinsCollected = (s.coinsCollected || 0) + add;
        s.coins = clamp((s.coins || 0) + add, 0, 10);
      }
      else if (type === 'item' && item?.itemId) s.heldItem = item.itemId;
    },

    _updateRankings() {
      const sorted = sortRaceStandings(this.ctx?.vehicles || [], this.finishOrder, this.eliminationOrder);
      sorted.forEach((entry, idx) => {
        entry.state.rank = idx + 1;
      });
    },

    getScoreboard() {
      const sorted = sortRaceStandings(this.ctx?.vehicles || [], this.finishOrder, this.eliminationOrder);
      const nextGateIn = this.lap1Completed
        ? Math.max(0, KNOCKOUT_GATE_INTERVAL_SEC - this.gateTimer)
        : null;
      return sorted.map(({ state: s }, idx) => ({
        id: s.id,
        rank: s.rank || idx + 1,
        name: getDisplayName(s),
        driverName: getDisplayName(s),
        carName: s.carName || s.carId || 'Sleigh',
        isPlayer: Boolean(s.isPlayer),
        lap: s.lap || 1,
        eliminated: Boolean(s.eliminated),
        nextGateIn,
        score: s.eliminated ? 'OUT' : `L${s.lap || 1}`,
        finishTime: s.finishTime || 0,
        kos: s.kos || 0,
      }));
    },

    getEndResult() {
      const standings = this.getScoreboard();
      const player = standings.find((r) => r.id === 'player') || standings.find((r) => r.isPlayer) || standings[0] || null;
      return {
        modeId: this.id,
        modeLabel: this.name,
        isBattle: false,
        finished: this.finished,
        elapsed: this.elapsed,
        elapsedSec: this.elapsed,
        bestLapMs: this.bestLapMs || null,
        difficulty: this.ctx?.difficulty || 'pro',
        reverse: Boolean(this.ctx?.reverse),
        rank: player?.rank || 1,
        gateCount: this.gateCount,
        eliminated: Boolean(player?.eliminated),
        standings,
      };
    },
  };
}

/**
 * Endless Sleigh-Run:
 * Looping circuit with holiday delivery truck traffic & overtake combo timer refills
 * (starts at 60s clock, +4s per overtake, +12s per lap).
 */
export function createEndlessMode() {
  return {
    id: MODE_IDS.ENDLESS,
    name: 'Endless Sleigh-Run',
    category: 'race',
    worldType: 'track',
    ctx: null,
    elapsed: 0,
    timeRemaining: ENDLESS_INITIAL_CLOCK_SEC,
    finished: false,
    overtakes: 0,
    overtakeCombo: 0,
    comboTimer: 0,
    traffic: [],
    progressStates: new Map(),

    init(ctx = {}) {
      this.ctx = createModeContext({ modeId: this.id, ...ctx });
      this.elapsed = 0;
      this.timeRemaining = ctx.initialClockSec ?? ENDLESS_INITIAL_CLOCK_SEC;
      this.ctx.timeRemaining = this.timeRemaining;
      this.finished = false;
      this.overtakes = 0;
      this.overtakeCombo = 0;
      this.comboTimer = 0;
      this.progressStates = new Map();
      this.traffic = buildTrafficFleet(this.ctx.track, ctx.trafficCount ?? 8, this.ctx.reverse);

      for (const car of this.ctx.vehicles || []) {
        const s = getVehState(car);
        if (!s) continue;
        s.lap = 1;
        s.score = 0;
        s.hits = 0;
        s.kos = 0;
        s.coins = 0;
        s.coinsCollected = 0;
        s.stuntCount = 0;
        s.finishTime = 0;
        s.finished = false;
        s.eliminated = false;
      }
      return this;
    },

    getTrafficObstacles() {
      return this.traffic;
    },

    registerOvertake(car) {
      const s = getVehState(car);
      if (!s || this.finished) return;
      this.overtakes += 1;
      this.overtakeCombo += 1;
      this.comboTimer = 6.0;
      this.timeRemaining += ENDLESS_OVERTAKE_BONUS_SEC;
      if (this.ctx) this.ctx.timeRemaining = this.timeRemaining;
      s.score = (s.score || 0) + 100 * this.overtakeCombo;
      this.ctx?.events?.emit?.(EVENT_TYPES.OVERTAKE, {
        vehicleId: s.id,
        isPlayer: Boolean(s.isPlayer),
        combo: this.overtakeCombo,
        bonusSec: ENDLESS_OVERTAKE_BONUS_SEC,
        newRank: 1,
      });
      if (s.isPlayer && this.overtakeCombo >= 2) {
        this.ctx?.events?.emit?.(EVENT_TYPES.TOAST, {
          text: `⚡ OVERTAKE x${this.overtakeCombo}! +${ENDLESS_OVERTAKE_BONUS_SEC}s`,
          tone: 'gold',
          duration: 1.5,
        });
      }
    },

    onFixedStep(dt) {
      if (this.finished || !this.ctx) return;
      const stepDt = Math.max(0, dt || 0);
      this.elapsed += stepDt;
      this.ctx.elapsed = this.elapsed;

      this.timeRemaining = Math.max(0, this.timeRemaining - stepDt);
      this.ctx.timeRemaining = this.timeRemaining;
      if (this.comboTimer > 0) {
        this.comboTimer = Math.max(0, this.comboTimer - stepDt);
        if (this.comboTimer === 0) this.overtakeCombo = 0;
      }

      const track = this.ctx.track;
      const totalLen = track?.totalLength || 2400;
      const dir = this.ctx.reverse ? -1 : 1;

      for (const truck of this.traffic) {
        truck.s = (((truck.s + truck.speedMps * truck.direction * stepDt) % totalLen) + totalLen) % totalLen;
        truck.t = truck.s / totalLen;
        if (track?.sampleAtS) {
          const sample = track.sampleAtS(truck.s);
          truck.pos = {
            x: sample.pos.x + sample.binormal.x * truck.lateralOffset,
            y: sample.pos.y + sample.normal.y * 0.75,
            z: sample.pos.z + sample.binormal.z * truck.lateralOffset,
          };
          truck.tangent = sample.tangent;
        }
      }

      const vehicles = this.ctx.vehicles || [];
      const playerCars = vehicles.filter((c) => getVehState(c)?.isPlayer);
      const players = playerCars.length > 0 ? playerCars.map(getVehState).filter(Boolean) : [getVehState(vehicles[0])].filter(Boolean);
      const playerState = players[0] || null;

      for (const car of vehicles) {
        const s = getVehState(car);
        if (!s) continue;
        const progRes = updateVehicleTrackProgress(car, s, this);
        if (progRes.lapCompleted && (s.isPlayer || players.length === 0)) {
          this._awardLap(s, true);
        }
      }

      if (players.length > 0 && track) {
        for (const ps of players) {
          const pState = this.progressStates.get(ps.id);
          const playerS = pState?.lastS ?? (ps.splineS || 0) * totalLen;
          for (const truck of this.traffic) {
            if (!truck._playerDeltaMap) truck._playerDeltaMap = new Map();
            const relS = wrappedDeltaS(truck.s, playerS, totalLen) * dir;
            const prevRelS = truck._playerDeltaMap.get(ps.id);
            if (prevRelS !== undefined && prevRelS < 0 && relS >= 0 && relS < 35) {
              this.registerOvertake(ps);
            }
            truck._playerDeltaMap.set(ps.id, relS);
          }
        }
      }

      if (this.timeRemaining <= 0) {
        this.finished = true;
        this.ctx.finished = true;
        for (const ps of players) {
          ps.finished = true;
          ps.finishTime = this.elapsed;
        }
      }
    },

    _awardLap(s, alreadyIncremented = false) {
      if (!alreadyIncremented) {
        s.lap = (s.lap || 1) + 1;
        s.splineS = 0;
        s.totalProgress = s.lap - 1;
      }
      this.timeRemaining += ENDLESS_LAP_BONUS_SEC;
      if (this.ctx) this.ctx.timeRemaining = this.timeRemaining;
      s.score = (s.score || 0) + 500;
      this.ctx?.events?.emit?.(EVENT_TYPES.LAP_COMPLETE, {
        vehicleId: s.id,
        isPlayer: Boolean(s.isPlayer),
        lap: Math.max(1, s.lap - 1),
        bonusSec: ENDLESS_LAP_BONUS_SEC,
        timeRemaining: this.timeRemaining,
      });
    },

    onLapComplete(car) {
      const s = getVehState(car);
      if (!s || this.finished) return;
      this._awardLap(s, false);
    },

    onVehicleHit(_attacker, victim) {
      const v = getVehState(victim);
      if (!v) return { hit: false };
      if (v.isPlayer) {
        this.overtakeCombo = 0;
        this.comboTimer = 0;
      }
      return { hit: true };
    },

    onPickup(car, item) {
      const s = getVehState(car);
      if (!s) return;
      const type = typeof item === 'string' ? item : item?.type;
      if (type === 'coin') {
        const add = Math.max(0, Number(item?.value ?? 1) || 0);
        s.coinsCollected = (s.coinsCollected || 0) + add;
        s.coins = clamp((s.coins || 0) + add, 0, 10);
        s.score = (s.score || 0) + 25;
      }
    },

    getScoreboard() {
      const vehicles = (this.ctx?.vehicles || []).map(getVehState).filter(Boolean);
      const players = vehicles.filter((v) => v.isPlayer);
      const list = (players.length > 0 ? players : vehicles.slice(0, 1))
        .slice()
        .sort((a, b) => (b.score || 0) - (a.score || 0));
      return list.map((p, idx) => ({
        id: p.id,
        rank: idx + 1,
        name: getDisplayName(p),
        driverName: getDisplayName(p),
        carName: p.carName || p.carId || 'Sleigh',
        isPlayer: Boolean(p.isPlayer),
        lap: p.lap || 1,
        overtakes: this.overtakes,
        combo: this.overtakeCombo,
        timeRemaining: this.timeRemaining,
        score: p.score || 0,
        scoreText: `${p.score || 0} pts (${this.overtakes} OT)`,
      }));
    },

    getEndResult() {
      const standings = this.getScoreboard();
      const player = standings.find((r) => r.id === 'player') || standings[0] || null;
      return {
        modeId: this.id,
        modeLabel: this.name,
        isBattle: false,
        finished: this.finished,
        elapsed: this.elapsed,
        elapsedSec: this.elapsed,
        timeRemaining: this.timeRemaining,
        overtakes: this.overtakes,
        rank: 1,
        score: player?.score || 0,
        standings,
      };
    },
  };
}

/**
 * Pure OBB collision check & impulse resolver for Endless Sleigh-Run traffic trucks.
 * @param {Array<any>} vehicles
 * @param {Array<object>} traffic
 * @param {Map<string, number>} cooldowns
 * @param {number} dt
 * @param {object} [callbacks]
 */
export function resolveEndlessTrafficCollisions(vehicles = [], traffic = [], cooldowns = new Map(), dt = 1 / 60, callbacks = {}) {
  const stepDt = Math.max(0, dt || 0);
  for (const [k, cd] of cooldowns.entries()) {
    if (cd - stepDt <= 0) cooldowns.delete(k);
    else cooldowns.set(k, cd - stepDt);
  }

  const hits = [];
  if (!Array.isArray(vehicles) || !Array.isArray(traffic) || traffic.length === 0) return hits;

  const halfLen = 3.5;
  const halfWidth = 2.1;

  for (let i = 0; i < vehicles.length; i++) {
    const veh = vehicles[i];
    const vs = getVehState(veh);
    if (!vs || vs.eliminated || !vs.position) continue;
    const vid = vs.id ?? veh.id;

    for (let j = 0; j < traffic.length; j++) {
      const truck = traffic[j];
      if (!truck?.pos) continue;
      const dx = vs.position.x - truck.pos.x;
      const dy = vs.position.y - truck.pos.y;
      const dz = vs.position.z - truck.pos.z;
      if (Math.abs(dy) > 2.4 || dx * dx + dz * dz > 22) continue;

      const tDir = truck.direction || 1;
      const tx = (truck.tangent?.x || 0) * tDir;
      const tz = (truck.tangent?.z ?? 1) * tDir;
      const len = Math.hypot(tx, tz) || 1;
      const fx = tx / len;
      const fz = tz / len;
      const rx = fz;
      const rz = -fx;

      const along = dx * fx + dz * fz;
      const lateral = dx * rx + dz * rz;
      if (Math.abs(along) <= halfLen && Math.abs(lateral) <= halfWidth) {
        const key = `${vid}|${truck.id}`;
        if (cooldowns.has(key)) continue;
        cooldowns.set(key, 0.9);

        const latSign = lateral >= 0 ? 1 : -1;
        const longSign = along >= 0 ? 0.45 : -0.85;
        const pushLen = Math.hypot(rx * latSign + fx * longSign, rz * latSign + fz * longSign) || 1;
        const nx = (rx * latSign + fx * longSign) / pushLen;
        const nz = (rz * latSign + fz * longSign) / pushLen;

        const mass = vs.mass || 1100;
        const impulse = {
          x: nx * mass * 9.0,
          y: mass * 2.6,
          z: nz * mass * 9.0,
        };
        if (typeof veh.applyImpulse === 'function') {
          veh.applyImpulse(impulse);
        } else if (typeof veh.aggregate?.body?.applyImpulse === 'function') {
          veh.aggregate.body.applyImpulse(impulse, vs.position);
        } else if (typeof veh.body?.applyImpulse === 'function') {
          veh.body.applyImpulse(impulse, vs.position);
        } else if (vs.velocity) {
          vs.velocity.x = (vs.velocity.x || 0) * 0.55 + nx * 9.0;
          vs.velocity.y = (vs.velocity.y || 0) + 2.6;
          vs.velocity.z = (vs.velocity.z || 0) * 0.55 + nz * 9.0;
        }

        const contact = {
          x: truck.pos.x + dx * 0.5,
          y: truck.pos.y + 0.8,
          z: truck.pos.z + dz * 0.5,
        };
        const hitInfo = { vehicle: veh, state: vs, truck, point: contact, normal: { x: nx, y: 0, z: nz }, impulse };
        hits.push(hitInfo);
        callbacks.onCollision?.(veh, truck, hitInfo);
      }
    }
  }
  return hits;
}

/**
 * Free Roam:
 * Open North Pole exploration & stunt playground with no elimination/finish timer.
 */
export function createFreeRoamMode() {
  return {
    id: MODE_IDS.FREE_ROAM,
    name: 'Free Roam',
    category: 'roam',
    worldType: 'track',
    ctx: null,
    elapsed: 0,
    finished: false,
    stuntsLanded: 0,
    distanceMeters: 0,
    progressStates: new Map(),

    init(ctx = {}) {
      this.ctx = createModeContext({ modeId: this.id, ...ctx });
      this.elapsed = 0;
      this.finished = false;
      this.stuntsLanded = 0;
      this.distanceMeters = 0;
      this.progressStates = new Map();
      this._prevStuntCounts = new Map();
      this._prevStuntHigh = new Map();
      for (const car of this.ctx.vehicles || []) {
        const s = getVehState(car);
        if (s) {
          s.lap = 1;
          s.score = 0;
          s.stuntCount = 0;
          s.coinsCollected = 0;
          s.hits = 0;
          s.kos = 0;
          s.eliminated = false;
          s.finished = false;
        }
      }
      return this;
    },

    onFixedStep(dt) {
      if (!this.ctx) return;
      const stepDt = Math.max(0, dt || 0);
      this.elapsed += stepDt;
      this.ctx.elapsed = this.elapsed;

      for (const car of this.ctx.vehicles || []) {
        const s = getVehState(car);
        if (!s) continue;
        this.distanceMeters += (s.speedMps || 0) * stepDt;
        updateVehicleTrackProgress(car, s, this);
        const curStuntCount = s.stuntCount || 0;
        const prevStuntCount = this._prevStuntCounts?.get(s.id) || 0;
        if (curStuntCount > prevStuntCount) {
          const delta = curStuntCount - prevStuntCount;
          this._prevStuntCounts.set(s.id, curStuntCount);
          this.stuntsLanded += delta;
          s.score = (s.score || 0) + 150 * delta;
        } else {
          const isHigh = (s.stuntBoostTimer || 0) > 0.88;
          const wasHigh = Boolean(this._prevStuntHigh?.get(s.id));
          this._prevStuntHigh?.set(s.id, isHigh);
          if (isHigh && !wasHigh && curStuntCount === 0) {
            this.stuntsLanded += 1;
            s.score = (s.score || 0) + 150;
          }
        }
      }
    },

    onLapComplete(car) {
      const s = getVehState(car);
      if (!s) return;
      s.lap = (s.lap || 1) + 1;
      s.score = (s.score || 0) + 100;
    },

    completeExploration() {
      this.finished = true;
      if (this.ctx) this.ctx.finished = true;
    },

    onVehicleHit() {
      return { hit: true };
    },

    onPickup(car, item) {
      const s = getVehState(car);
      if (!s) return;
      const type = typeof item === 'string' ? item : item?.type;
      if (type === 'coin' || type === 'present') {
        const add = Math.max(0, Number(item?.value ?? 1) || 0);
        s.coinsCollected = (s.coinsCollected || 0) + add;
        s.coins = clamp((s.coins || 0) + add, 0, 10);
        s.score = (s.score || 0) + 25;
      }
    },

    getScoreboard() {
      const vehicles = (this.ctx?.vehicles || []).map(getVehState).filter(Boolean);
      return vehicles.map((s, idx) => ({
        id: s.id,
        rank: idx + 1,
        name: getDisplayName(s),
        driverName: getDisplayName(s),
        carName: s.carName || s.carId || 'Sleigh',
        isPlayer: Boolean(s.isPlayer),
        coins: s.coins || 0,
        stunts: s.stuntCount || this.stuntsLanded,
        score: s.score || 0,
        scoreText: `${Math.round(this.elapsed || 0)}s · ${s.score || 0} pts`,
      }));
    },

    getEndResult() {
      const standings = this.getScoreboard();
      return {
        modeId: this.id,
        modeLabel: this.name,
        isBattle: false,
        finished: this.finished,
        elapsed: this.elapsed,
        distanceMeters: this.distanceMeters,
        stunts: this.stuntsLanded,
        rank: 1,
        standings,
      };
    },
  };
}
