/**
 * Wired electrical + plumbed water micro-grids — GDD §6.3
 */

export function createUtilityState() {
  return {
    municipalPower: true,
    municipalWater: true,
    powerFailDay: 14 + Math.floor(Math.random() * 32), // Day 14–45
    waterFailDay: 14 + Math.floor(Math.random() * 32),
    nodes: [],
    edges: [], // { from, to, kind: 'wire'|'pipe' }
    batteryWh: 0,
    batteryCapWh: 0,
    cisternMl: 0,
    cisternCapMl: 0,
    lastLog: '',
  };
}

export function createNode(partial) {
  return {
    id: partial.id || crypto.randomUUID(),
    kind: partial.kind, // generator | solar | wind | battery | load | rainBarrel | filter | cistern | sink | pump
    x: partial.x || 0,
    z: partial.z || 0,
    on: partial.on ?? true,
    watts: partial.watts || 0, // positive = produce, negative = consume
    fuelL: partial.fuelL || 0,
    fuelBurnLph: partial.fuelBurnLph || 0,
    noiseDb: partial.noiseDb || 0,
    baffled: partial.baffled || false,
    wh: partial.wh || 0,
    whCap: partial.whCap || 0,
    ml: partial.ml || 0,
    mlCap: partial.mlCap || 0,
    filtered: partial.filtered || false,
    label: partial.label || partial.kind,
  };
}

export const PRESET_NODES = {
  generator: { kind: 'generator', watts: 3500, fuelBurnLph: 1.2, noiseDb: 95, label: 'Gas Generator' },
  solar: { kind: 'solar', watts: 400, noiseDb: 0, label: 'Solar Panel' },
  battery: { kind: 'battery', watts: 0, whCap: 2400, wh: 1200, label: 'Battery Bank' },
  freezer: { kind: 'load', watts: -200, label: 'Freezer' },
  growLight: { kind: 'load', watts: -120, label: 'Grow Light' },
  floodlight: { kind: 'load', watts: -80, noiseDb: 0, label: 'Security Light' },
  rainBarrel: { kind: 'rainBarrel', mlCap: 200000, ml: 80000, label: 'Rain Barrel' },
  filter: { kind: 'filter', label: 'Sand/Charcoal Filter', filtered: true },
  cistern: { kind: 'cistern', mlCap: 500000, ml: 0, label: 'Cistern' },
  sink: { kind: 'sink', label: 'Indoor Sink' },
};

/** Solve electrical graph for one in-game hour. */
export function tickElectrical(util, { daylight = true, minutes = 60 } = {}) {
  if (util.municipalPower) {
    util.lastLog = 'Municipal grid online.';
    return { wattsAvailable: Infinity, brownout: false };
  }

  const hourFrac = minutes / 60;
  let produce = 0;
  let consume = 0;
  let noise = 0;

  for (const n of util.nodes) {
    if (!n.on) continue;
    if (n.kind === 'generator') {
      const burn = n.fuelBurnLph * hourFrac;
      if (n.fuelL >= burn) {
        n.fuelL -= burn;
        produce += n.watts;
        noise = Math.max(noise, n.baffled ? n.noiseDb - 25 : n.noiseDb);
      } else {
        n.on = false;
      }
    } else if (n.kind === 'solar') {
      produce += daylight ? n.watts : 0;
    } else if (n.kind === 'wind') {
      produce += n.watts * 0.7;
    } else if (n.kind === 'load') {
      consume += Math.abs(n.watts);
    }
  }

  // Battery charge / discharge
  const batteries = util.nodes.filter((n) => n.kind === 'battery');
  let net = produce - consume;
  const whDelta = net * hourFrac; // W * h
  let remaining = whDelta;
  for (const b of batteries) {
    if (remaining > 0) {
      const room = b.whCap - b.wh;
      const add = Math.min(room, remaining);
      b.wh += add;
      remaining -= add;
    } else if (remaining < 0) {
      const take = Math.min(b.wh, -remaining);
      b.wh -= take;
      remaining += take;
    }
  }

  const brownout = remaining < -1;
  util.batteryWh = batteries.reduce((s, b) => s + b.wh, 0);
  util.batteryCapWh = batteries.reduce((s, b) => s + b.whCap, 0);
  util.lastLog = brownout
    ? 'Brownout — loads exceed generation + battery.'
    : `Micro-grid OK · gen ${produce.toFixed(0)}W / load ${consume.toFixed(0)}W · bat ${util.batteryWh.toFixed(0)}Wh`;

  return { wattsAvailable: produce, brownout, noiseDb: noise };
}

/** Plumbing: rain → filter → cistern → sinks (one hour). */
export function tickPlumbing(util, { raining = false, minutes = 60 } = {}) {
  if (util.municipalWater) {
    util.lastLog = (util.lastLog || '') + ' Municipal water pressurized.';
    return { deliveredMl: Infinity };
  }

  const hourFrac = minutes / 60;
  if (raining) {
    for (const n of util.nodes.filter((x) => x.kind === 'rainBarrel')) {
      n.ml = Math.min(n.mlCap, n.ml + 25000 * hourFrac); // ~25L/hr catch
    }
  }

  // Gravity transfer barrel → filter → cistern
  const barrels = util.nodes.filter((n) => n.kind === 'rainBarrel');
  const filters = util.nodes.filter((n) => n.kind === 'filter');
  const cisterns = util.nodes.filter((n) => n.kind === 'cistern');
  let transferred = 0;
  for (const b of barrels) {
    for (const c of cisterns) {
      const room = c.mlCap - c.ml;
      const move = Math.min(b.ml, room, 40000 * hourFrac);
      if (move <= 0) continue;
      b.ml -= move;
      // Unfiltered unless a filter node exists
      c.ml += move;
      c.filtered = filters.length > 0;
      transferred += move;
    }
  }

  util.cisternMl = cisterns.reduce((s, c) => s + c.ml, 0);
  util.cisternCapMl = cisterns.reduce((s, c) => s + c.mlCap, 0);
  return { deliveredMl: transferred };
}

export function advanceInfrastructure(util, day) {
  if (util.municipalPower && day >= util.powerFailDay) {
    util.municipalPower = false;
    return 'Municipal electricity failed. You need generators or solar.';
  }
  if (util.municipalWater && day >= util.waterFailDay) {
    util.municipalWater = false;
    return 'Municipal water pressure dropped to zero.';
  }
  return null;
}

export function drawFromCistern(util, ml, { requireFiltered = true } = {}) {
  if (util.municipalWater) return { ok: true, clean: true, ml };
  const cisterns = util.nodes.filter((n) => n.kind === 'cistern' && n.ml > 0);
  let need = ml;
  let clean = true;
  for (const c of cisterns) {
    if (need <= 0) break;
    if (requireFiltered && !c.filtered) clean = false;
    const take = Math.min(c.ml, need);
    c.ml -= take;
    need -= take;
  }
  if (need > 0) return { ok: false, clean: false, ml: ml - need };
  return { ok: true, clean, ml };
}
