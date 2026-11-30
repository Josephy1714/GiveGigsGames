// GraveGain3dD: cinematic vehicle enter / exit / hijack state machine.
// Pure timing + phase helpers; main.js owns rewards, audio, and control handoff.

export const CIN_PHASE = {
  DOOR_OPEN: 'door_open',
  YANK: 'yank',
  RAGDOLL: 'ragdoll',
  ENTER: 'enter',
  SIT: 'sit',
  EXIT_DOOR: 'exit_door',
  EXIT_STEP: 'exit_step',
  DONE: 'done',
};

/** Hijack (occupied) timings in seconds. */
export const HIJACK_TIMING = {
  door_open: 0.48,
  yank: 0.28,
  ragdoll: 0.62,
  enter: 0.58,
  sit: 0.42,
};

/** Empty / owned enter timings. */
export const ENTER_TIMING = {
  door_open: 0.36,
  enter: 0.48,
  sit: 0.34,
};

/** Exit timings (enclosed cars only). */
export const EXIT_TIMING = {
  exit_door: 0.32,
  exit_step: 0.48,
};

const clamp01 = (t) => Math.max(0, Math.min(1, t));
export function smooth01(t) {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

export function hijackPhaseOrder() {
  return [CIN_PHASE.DOOR_OPEN, CIN_PHASE.YANK, CIN_PHASE.RAGDOLL, CIN_PHASE.ENTER, CIN_PHASE.SIT];
}

export function enterPhaseOrder() {
  return [CIN_PHASE.DOOR_OPEN, CIN_PHASE.ENTER, CIN_PHASE.SIT];
}

export function exitPhaseOrder() {
  return [CIN_PHASE.EXIT_DOOR, CIN_PHASE.EXIT_STEP];
}

function timingFor(cin) {
  if (cin.mode === 'hijack') return HIJACK_TIMING;
  if (cin.mode === 'exit') return EXIT_TIMING;
  return ENTER_TIMING;
}

function phaseOrderFor(cin) {
  if (cin.mode === 'hijack') return hijackPhaseOrder();
  if (cin.mode === 'exit') return exitPhaseOrder();
  return enterPhaseOrder();
}

export function createHijackCinematic(v, opts = {}) {
  return {
    mode: 'hijack',
    phase: CIN_PHASE.DOOR_OPEN,
    t: 0,
    vid: v.id,
    wasPolice: !!opts.wasPolice,
    wasOccupied: true,
    ejected: null,
    doorSide: -1, // driver (left)
    rewardsApplied: false,
    yankDone: false,
    ragdollStarted: false,
  };
}

export function createEnterCinematic(v, opts = {}) {
  return {
    mode: 'enter',
    phase: CIN_PHASE.DOOR_OPEN,
    t: 0,
    vid: v.id,
    wasPolice: !!opts.wasPolice,
    wasOccupied: !!opts.wasOccupied,
    ejected: null,
    doorSide: -1,
    rewardsApplied: true, // no jack payout on empty enter
    yankDone: true,
    ragdollStarted: true,
  };
}

export function createExitCinematic(v, exitPos) {
  return {
    mode: 'exit',
    phase: CIN_PHASE.EXIT_DOOR,
    t: 0,
    vid: v.id,
    wasPolice: false,
    wasOccupied: false,
    ejected: null,
    doorSide: -1,
    rewardsApplied: true,
    yankDone: true,
    ragdollStarted: true,
    exitX: exitPos.x,
    exitY: exitPos.y,
    exitZ: exitPos.z,
    seatX: exitPos.seatX,
    seatY: exitPos.seatY,
    seatZ: exitPos.seatZ,
  };
}

/** Advance cinematic; returns { done, phaseChanged, phase, phaseT, phaseDur }. */
export function stepVehicleCinematic(cin, dt) {
  if (!cin || cin.phase === CIN_PHASE.DONE) {
    return { done: true, phaseChanged: false, phase: CIN_PHASE.DONE, phaseT: 1, phaseDur: 0 };
  }
  const timing = timingFor(cin);
  const order = phaseOrderFor(cin);
  const dur = timing[cin.phase] ?? 0.4;
  cin.t += dt;
  let phaseChanged = false;
  while (cin.t >= dur) {
    cin.t -= dur;
    const idx = order.indexOf(cin.phase);
    if (idx < 0 || idx >= order.length - 1) {
      cin.phase = CIN_PHASE.DONE;
      cin.t = 0;
      return { done: true, phaseChanged: true, phase: CIN_PHASE.DONE, phaseT: 1, phaseDur: dur };
    }
    cin.phase = order[idx + 1];
    phaseChanged = true;
    const nextDur = timing[cin.phase] ?? 0.4;
    if (cin.t < nextDur) {
      return {
        done: false,
        phaseChanged: true,
        phase: cin.phase,
        phaseT: smooth01(cin.t / nextDur),
        phaseDur: nextDur,
      };
    }
  }
  const curDur = timing[cin.phase] ?? 0.4;
  return {
    done: false,
    phaseChanged,
    phase: cin.phase,
    phaseT: smooth01(cin.t / curDur),
    phaseDur: curDur,
  };
}

/** 0..1 overall progress through the active mode (for HUD). */
export function cinematicProgress(cin) {
  if (!cin || cin.phase === CIN_PHASE.DONE) return 1;
  const timing = timingFor(cin);
  const order = phaseOrderFor(cin);
  let total = 0;
  let done = 0;
  for (const p of order) {
    const d = timing[p] || 0;
    total += d;
    const idx = order.indexOf(cin.phase);
    const pi = order.indexOf(p);
    if (pi < idx) done += d;
    else if (pi === idx) done += Math.min(d, cin.t);
  }
  return total > 0 ? clamp01(done / total) : 1;
}
