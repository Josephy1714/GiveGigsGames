import { GHOSTS_KEY, MODE_IDS, createModeContext } from '../contracts.js';
import { EVENT_TYPES } from '../core/events.js';
import { clamp, lerp, wrapAngle } from '../core/math.js';
import { getVehState } from './race-mode.js';

export const TIME_TRIAL_TOTAL_LAPS = 3;
export const TIME_TRIAL_STARTER_NITROS = 3;
export const GHOST_SAMPLE_HZ = 10;
export const GHOST_SAMPLE_INTERVAL = 1 / GHOST_SAMPLE_HZ;

export const MEDAL_THRESHOLDS_MS = Object.freeze({
  platinum: 165000,
  gold: 185000,
  silver: 210000,
  bronze: 245000,
});

export function computeTimeTrialMedal(timeMs, thresholds = MEDAL_THRESHOLDS_MS) {
  if (!Number.isFinite(timeMs) || timeMs <= 0) return null;
  if (timeMs <= thresholds.platinum) return 'platinum';
  if (timeMs <= thresholds.gold) return 'gold';
  if (timeMs <= thresholds.silver) return 'silver';
  if (timeMs <= thresholds.bronze) return 'bronze';
  return null;
}

function round2(v) {
  return Math.round((Number(v) || 0) * 100) / 100;
}

function round4(v) {
  return Math.round((Number(v) || 0) * 10000) / 10000;
}

/**
 * Quantize a 3D ghost frame for compact 10 Hz storage compatible with SaveManager (`santa-race-war:ghosts:v1`).
 * Output tuple: [t, x, y, z, yaw] (or [t, x, y, z, yaw, progress] when progress is finite).
 */
export function quantizeGhostFrame(frame) {
  if (Array.isArray(frame)) {
    const out = [
      round2(frame[0]),
      round2(frame[1]),
      round2(frame[2]),
      round2(frame[3]),
      round2(wrapAngle(Number(frame[4]) || 0)),
    ];
    if (Number.isFinite(frame[5])) {
      out.push(round4(frame[5]));
    }
    return out;
  }

  const pos = frame?.position || frame?.pos || frame || {};
  const yaw = Number.isFinite(frame?.yaw)
    ? frame.yaw
    : frame?.forward
      ? Math.atan2(frame.forward.x || 0, frame.forward.z ?? 1)
      : 0;

  const out = [
    round2(frame?.t ?? frame?.time ?? 0),
    round2(pos.x ?? 0),
    round2(pos.y ?? 0),
    round2(pos.z ?? 0),
    round2(wrapAngle(yaw)),
  ];
  if (Number.isFinite(frame?.progress)) {
    out.push(round4(frame.progress));
  }
  return out;
}

/**
 * Dequantize a quantized ghost frame back into { t, x, y, z, yaw, progress }.
 */
export function dequantizeGhostFrame(qFrame) {
  if (!qFrame) {
    return { t: 0, x: 0, y: 0, z: 0, yaw: 0, progress: null };
  }
  if (Array.isArray(qFrame)) {
    return {
      t: Number(qFrame[0]) || 0,
      x: Number(qFrame[1]) || 0,
      y: Number(qFrame[2]) || 0,
      z: Number(qFrame[3]) || 0,
      yaw: Number(qFrame[4]) || 0,
      progress: Number.isFinite(qFrame[5]) ? Number(qFrame[5]) : null,
    };
  }
  return {
    t: Number(qFrame.t ?? 0),
    x: Number(qFrame.x ?? 0),
    y: Number(qFrame.y ?? 0),
    z: Number(qFrame.z ?? 0),
    yaw: Number(qFrame.yaw ?? 0),
    progress: Number.isFinite(qFrame.progress) ? Number(qFrame.progress) : null,
  };
}

/**
 * 10 Hz Ghost playback & progress-split interpolator.
 */
export class GhostPlayer {
  constructor(frames = []) {
    this.frames = [];
    this.setFrames(frames);
  }

  setFrames(frames = []) {
    if (!Array.isArray(frames) || frames.length === 0) {
      this.frames = [];
      return this;
    }
    this.frames = frames.map(dequantizeGhostFrame).sort((a, b) => a.t - b.t);
    return this;
  }

  loadFromStorage(saveManager, modeId = MODE_IDS.TIME_TRIAL, reverse = false, trackId = null) {
    const ghosts = saveManager?.loadGhosts ? saveManager.loadGhosts() : null;
    if (!ghosts) return false;
    const dir = reverse ? -1 : 1;
    const key = trackId ? `${modeId}:${trackId}:${dir}` : `${modeId}:${dir}`;
    const entry = ghosts[key] || (trackId ? ghosts[`${modeId}:${dir}`] : null);
    if (!entry || !Array.isArray(entry.frames)) return false;
    this.setFrames(entry.frames);
    return this.frames.length > 0;
  }

  hasFrames() {
    return this.frames.length > 0;
  }

  getDuration() {
    return this.frames.length > 0 ? this.frames[this.frames.length - 1].t : 0;
  }

  sample(timeSec) {
    const n = this.frames.length;
    if (n === 0) return null;
    if (n === 1 || timeSec <= this.frames[0].t) return { ...this.frames[0] };
    if (timeSec >= this.frames[n - 1].t) return { ...this.frames[n - 1] };

    let lo = 0;
    let hi = n - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (this.frames[mid].t <= timeSec) lo = mid;
      else hi = mid;
    }

    const a = this.frames[lo];
    const b = this.frames[hi];
    const span = Math.max(1e-6, b.t - a.t);
    const u = clamp((timeSec - a.t) / span, 0, 1);

    const dyaw = wrapAngle(b.yaw - a.yaw);
    const progress =
      a.progress !== null && b.progress !== null ? lerp(a.progress, b.progress, u) : null;

    return {
      t: lerp(a.t, b.t, u),
      x: lerp(a.x, b.x, u),
      y: lerp(a.y, b.y, u),
      z: lerp(a.z, b.z, u),
      yaw: wrapAngle(a.yaw + dyaw * u),
      progress,
    };
  }

  getTimeAtProgress(progress) {
    const n = this.frames.length;
    if (n === 0 || !Number.isFinite(progress)) return null;
    for (let i = 1; i < n; i++) {
      const a = this.frames[i - 1];
      const b = this.frames[i];
      if (a.progress === null || b.progress === null) continue;
      if (b.progress >= progress) {
        const span = Math.max(1e-6, b.progress - a.progress);
        const u = clamp((progress - a.progress) / span, 0, 1);
        return lerp(a.t, b.t, u);
      }
    }
    return null;
  }
}

export function createTimeTrialMode() {
  return {
    id: MODE_IDS.TIME_TRIAL,
    name: 'Time Trial + Ghost',
    category: 'timetrial',
    worldType: 'track',
    ghostStorageKey: GHOSTS_KEY,
    ctx: null,
    elapsed: 0,
    finished: false,
    totalLaps: TIME_TRIAL_TOTAL_LAPS,
    lapStartElapsed: 0,
    lapTimesMs: [],
    bestLapMs: null,
    medal: null,
    splitDeltaSec: null,
    starterNitros: TIME_TRIAL_STARTER_NITROS,
    recordedFrames: [],
    _sampleAccum: 0,
    ghostPlayer: new GhostPlayer(),
    ghostSample: null,
    progressState: null,

    init(ctx = {}) {
      this.ctx = createModeContext({
        modeId: this.id,
        totalLaps: TIME_TRIAL_TOTAL_LAPS,
        ...ctx,
      });
      this.elapsed = 0;
      this.finished = false;
      this.totalLaps = Math.max(1, this.ctx.totalLaps || TIME_TRIAL_TOTAL_LAPS);
      this.lapStartElapsed = 0;
      this.lapTimesMs = [];
      this.bestLapMs = ctx.bestLapMs ?? null;
      this.medal = null;
      this.splitDeltaSec = null;
      this.starterNitros = TIME_TRIAL_STARTER_NITROS;
      this.recordedFrames = [];
      this._sampleAccum = 0;
      this.ghostSample = null;
      this.progressState = null;

      const fallbackFrames = ctx.ghostFrames || ctx.savedGhost?.frames || [];
      this.ghostPlayer = new GhostPlayer(fallbackFrames);
      if (!this.ghostPlayer.hasFrames() && ctx.saveManager) {
        this.ghostPlayer.loadFromStorage(
          ctx.saveManager,
          this.id,
          Boolean(this.ctx.reverse),
          this.ctx.trackId || null
        );
      }

      const player = this._getPlayerState();
      if (player) {
        player.lap = 1;
        player.finished = false;
        player.finishTime = 0;
        player.eliminated = false;
        player.rank = 1;
        player.nitro = 1.0;
        player.starterNitros = TIME_TRIAL_STARTER_NITROS;
        player.splitDeltaSec = null;
        player.totalProgress = clamp(player.splineS || 0, 0, 1);
        this._recordGhostFrame(player, 0);
      }

      return this;
    },

    _getPlayerState() {
      const vehicles = this.ctx?.vehicles || [];
      const playerCar = vehicles.find((c) => getVehState(c)?.isPlayer) || vehicles[0];
      return getVehState(playerCar);
    },

    _recordGhostFrame(player, timeSec) {
      if (!player) return;
      const yaw = player.forward
        ? Math.atan2(player.forward.x || 0, player.forward.z ?? 1)
        : 0;
      const q = quantizeGhostFrame({
        t: timeSec,
        position: player.position || { x: 0, y: 0, z: 0 },
        yaw,
        progress: player.totalProgress ?? 0,
      });
      const last = this.recordedFrames[this.recordedFrames.length - 1];
      if (last && Math.abs(last[0] - q[0]) < 1e-4) {
        this.recordedFrames[this.recordedFrames.length - 1] = q;
      } else {
        this.recordedFrames.push(q);
      }
    },

    consumeStarterNitro(car = null) {
      const s = car ? getVehState(car) : this._getPlayerState();
      if (!s || this.starterNitros <= 0) return false;
      this.starterNitros -= 1;
      s.starterNitros = this.starterNitros;
      s.nitro = 1.0;
      if (typeof car?.applyBoost === 'function') {
        car.applyBoost(1.15, 1.28);
      }
      return true;
    },

    onFixedStep(dt) {
      if (this.finished || !this.ctx) return;
      const stepDt = Math.max(0, dt || 0);
      this.elapsed += stepDt;
      this.ctx.elapsed = this.elapsed;

      const player = this._getPlayerState();
      if (!player) return;

      const track = this.ctx.track;
      if (track && typeof track.updateLapProgress === 'function') {
        if (!this.progressState) {
          this.progressState = track.createProgressState(this.ctx.reverse ? -1 : 1);
        }
        const res = track.updateLapProgress(this.progressState, player.position, {
          forward: player.forward,
        });
        player.lap = this.progressState.lap;
        player.splineS = this.progressState.lapProgress;
        player.totalProgress = this.progressState.totalProgress;
        player.wrongWay = Boolean(this.progressState.wrongWay);
        if (res.lapCompleted) {
          this._handleLapDone(player, true);
        }
      } else {
        player.totalProgress = (Math.max(1, player.lap || 1) - 1) + clamp(player.splineS || 0, 0, 1);
      }

      // 10 Hz quantized ghost capture
      this._sampleAccum += stepDt;
      while (this._sampleAccum >= GHOST_SAMPLE_INTERVAL) {
        this._sampleAccum -= GHOST_SAMPLE_INTERVAL;
        this._recordGhostFrame(player, this.elapsed);
      }

      // Playback ghost & compute live split delta
      if (this.ghostPlayer.hasFrames()) {
        this.ghostSample = this.ghostPlayer.sample(this.elapsed);
        const ghostT = this.ghostPlayer.getTimeAtProgress(player.totalProgress);
        if (ghostT !== null) {
          this.splitDeltaSec = this.elapsed - ghostT;
          player.splitDeltaSec = this.splitDeltaSec;
        }
      } else if (this.bestLapMs && player.splineS > 0.05) {
        const currentLapSec = this.elapsed - this.lapStartElapsed;
        const expectedSec = (this.bestLapMs / 1000) * clamp(player.splineS, 0, 1);
        this.splitDeltaSec = currentLapSec - expectedSec;
        player.splitDeltaSec = this.splitDeltaSec;
      }
    },

    _handleLapDone(player, alreadyIncremented = false) {
      if (!player || this.finished) return;
      if (!alreadyIncremented) {
        player.lap = (player.lap || 1) + 1;
        player.splineS = 0;
        player.totalProgress = player.lap - 1;
      }

      const lapMs = Math.round((this.elapsed - this.lapStartElapsed) * 1000);
      this.lapStartElapsed = this.elapsed;
      this.lapTimesMs.push(lapMs);
      if (this.bestLapMs === null || lapMs < this.bestLapMs) {
        this.bestLapMs = lapMs;
      }

      this.ctx.events?.emit?.(EVENT_TYPES.LAP_COMPLETE, {
        vehicleId: player.id,
        isPlayer: true,
        lap: this.lapTimesMs.length,
        lapMs,
        bestLapMs: this.bestLapMs,
        totalLaps: this.totalLaps,
        finalLap: player.lap === this.totalLaps,
      });
      if (player.splitDeltaSec != null) {
        const ahead = player.splitDeltaSec <= 0;
        const sign = ahead ? '-' : '+';
        this.ctx.events?.emit?.(EVENT_TYPES.TOAST, {
          text: `${ahead ? '⚡' : '⏱'} ${sign}${Math.abs(player.splitDeltaSec).toFixed(2)}s vs Ghost`,
          tone: ahead ? 'gold' : 'info',
          duration: 1.8,
        });
      }

      if (player.lap > this.totalLaps) {
        this._recordGhostFrame(player, this.elapsed);
        player.finished = true;
        player.finishTime = this.elapsed;
        player.totalProgress = this.totalLaps;
        this.finished = true;
        this.ctx.finished = true;
        const totalMs = Math.round(this.elapsed * 1000);
        this.medal = computeTimeTrialMedal(totalMs, this.ctx.medalThresholds || MEDAL_THRESHOLDS_MS);

        if (this.ctx.saveManager?.saveGhost) {
          this.ctx.saveManager.saveGhost(this.buildGhostPayload(player));
        }

        this.ctx.events?.emit?.(EVENT_TYPES.RACE_FINISH, {
          modeId: this.id,
          vehicleId: player.id,
          isPlayer: true,
          rank: 1,
          finishTime: this.elapsed,
          timeMs: totalMs,
          medal: this.medal,
        });
      } else {
        // Refill 3 starter Nitros each new lap
        this.starterNitros = TIME_TRIAL_STARTER_NITROS;
        player.starterNitros = TIME_TRIAL_STARTER_NITROS;
        player.nitro = 1.0;
      }
    },

    onLapComplete(car) {
      const player = car ? getVehState(car) : this._getPlayerState();
      if (!player || this.finished) return;
      this._handleLapDone(player, false);
    },

    onVehicleHit() {
      return { hit: false };
    },

    onPickup(car, item) {
      const s = getVehState(car);
      if (!s) return;
      const type = typeof item === 'string' ? item : item?.type;
      if (type === 'coin') {
        const add = Math.max(0, Number(item?.value ?? 1) || 0);
        s.coinsCollected = (s.coinsCollected || 0) + add;
        s.coins = clamp((s.coins || 0) + add, 0, 10);
      }
    },

    buildGhostPayload(player = null) {
      const p = player || this._getPlayerState() || {};
      return {
        modeId: this.id,
        trackId: this.ctx?.trackId || null,
        direction: this.ctx?.reverse ? -1 : 1,
        reverse: Boolean(this.ctx?.reverse),
        timeMs: Math.round(this.elapsed * 1000),
        carId: p.carId || 'sleigh-runner-90',
        driverId: p.driverId || 'nick-prime',
        frames: this.recordedFrames.slice(),
      };
    },

    getScoreboard() {
      const p = this._getPlayerState();
      if (!p) return [];
      return [
        {
          id: p.id,
          rank: 1,
          name: p.driverName || p.name || p.id,
          driverName: p.driverName || p.name || p.id,
          carName: p.carName || p.carId || 'Sleigh',
          isPlayer: true,
          lap: Math.min(this.totalLaps, p.lap || 1),
          totalLaps: this.totalLaps,
          starterNitros: this.starterNitros,
          splitDeltaSec: this.splitDeltaSec,
          bestLapMs: this.bestLapMs,
          medal: this.medal,
          score: `${(this.elapsed || 0).toFixed(2)}s`,
          finishTime: p.finishTime || 0,
        },
      ];
    },

    getEndResult() {
      const totalMs = Math.round(this.elapsed * 1000);
      const medal = this.finished
        ? (this.medal ?? computeTimeTrialMedal(totalMs, this.ctx?.medalThresholds || MEDAL_THRESHOLDS_MS))
        : null;
      const standings = this.getScoreboard();
      const player = this._getPlayerState();
      return {
        modeId: this.id,
        modeLabel: this.name,
        isBattle: false,
        finished: this.finished,
        elapsed: this.elapsed,
        timeMs: totalMs,
        lapTimesMs: this.lapTimesMs.slice(),
        bestLapMs: this.bestLapMs,
        medal,
        rank: 1,
        ghost: this.buildGhostPayload(player),
        standings,
      };
    },
  };
}
