// GraveGain3dD: Dynamic Side-Quest Givers + Procedural Quest Generator.
// Framework-free (no Babylon/DOM imports) so browser code and Node unit tests
// share it. Quest givers are holo-job posts tied to the standing gig families;
// each hands out an endless cycle of delivery / race / assassination quests.
// Generated quests are plain mission objects that plug straight into the
// main.js step engine (reach / drive / checkpoint / race_start / lose_wanted /
// clear + per-step and per-mission time limits), so beacons, the Fixer board,
// cooldowns and payouts all work with zero engine changes.
//
// Determinism: generateQuest(giverId, cycle) is a pure function of its inputs
// (mulberry32 stream), so saves only persist per-giver cycle counters and the
// boot sequence rebuilds the identical mission list every load.
export const QUEST_KINDS = {
  delivery: { label: 'DELIVERY', blurb: 'Hot bags, hotter timer.' },
  race: { label: 'STREET RACE', blurb: 'Gates, glory, no brakes.' },
  assassination: { label: 'WETWORK', blurb: 'One mark. No witnesses, no problems.' },
};

// Giver home posts. Coordinates reuse mission-verified open ground so the
// posts never land inside geometry.
export const QUEST_GIVERS = [
  {
    id: 'sizzle',
    name: 'SIZZLE',
    title: 'Neon Eats Dispatch',
    color: '#fb923c',
    gigTie: 'g6',
    gigName: 'DELIVERY RIDER',
    kinds: ['delivery'],
    post: { x: 22, z: 118, place: 'K-Street ghost kitchen' },
    pitch: 'Hungry city, cold noodles. You carry, I pay — fast.',
  },
  {
    id: 'velocity',
    name: 'VELOCITY VEX',
    title: 'ZoomPool Race Org',
    color: '#22d3ee',
    gigTie: 'g5',
    gigName: 'STREET CIRCUIT',
    kinds: ['race'],
    post: { x: 96, z: 42, place: 'Union Tech Market' },
    pitch: 'Gates are live and the purse is fat. Drive like rent is due.',
  },
  {
    id: 'pale',
    name: 'MR. PALE',
    title: 'K-Street Fixer',
    color: '#f87171',
    gigTie: 'm2',
    gigName: 'WETWORK',
    kinds: ['assassination'],
    post: { x: 320, z: 560, place: 'Union approach service duct' },
    pitch: 'Someone needs to stop existing. Quietly. You never met me.',
  },
  {
    id: 'warden',
    name: 'WARDEN OKONKWO',
    title: 'Civic Action Desk',
    color: '#4ade80',
    gigTie: 'g9',
    gigName: 'CIVIC DUTY',
    kinds: ['delivery', 'assassination'],
    post: { x: 124, z: 16, place: 'Neo-Capitol Plaza' },
    pitch: 'The District provides. Run my errands — the clean kind and the other kind.',
  },
];

export const GIVER_BY_ID = Object.fromEntries(QUEST_GIVERS.map((g) => [g.id, g]));

// Verified-city spot pools (all coordinates appear in shipped missions).
export const QUEST_SPOTS = {
  delivery: [
    { x: -17, z: 42, name: 'White House South Gate' },
    { x: 124, z: 16, name: 'Neo-Capitol Plaza' },
    { x: 96, z: 42, name: 'Union Tech Market' },
    { x: -146, z: 78, name: 'Georgetown Canal Pier' },
    { x: 632, z: -668, name: 'LuckyStarShip420 Pad' },
    { x: -224, z: 704, name: 'Dupont Circle' },
    { x: 336, z: 272, name: 'Precinct 9 lockup' },
    { x: -46, z: -42, name: 'Tidal Basin clinic' },
    { x: -124, z: 14, name: 'Lincoln Cyber-Memorial' },
    { x: 22, z: 118, name: 'K-Street ghost kitchen' },
    { x: 392, z: 312, name: 'Union Tech Respray' },
    { x: -272, z: 152, name: 'Constitution Cloak Bay' },
  ],
  race: [
    {
      name: 'Potomac Street Circuit',
      gates: [
        { x: 240, z: -420, name: 'Arcology canyon gate' },
        { x: 496, z: -776, name: 'Bridge runner gate' },
        { x: -472, z: -776, name: 'South bank gate' },
        { x: -220, z: -560, name: 'Courtyard gate' },
      ],
    },
    {
      name: 'Mall Monument Loop',
      gates: [
        { x: -124, z: 14, name: 'Memorial gate' },
        { x: -40, z: 152, name: 'Citadel gate' },
        { x: 124, z: 16, name: 'Plaza gate' },
        { x: -40, z: 312, name: 'White House gate' },
      ],
    },
    {
      name: 'K-Street Neon Sprint',
      gates: [
        { x: -224, z: 664, name: 'Dupont gate' },
        { x: 22, z: 118, name: 'Ghost kitchen gate' },
        { x: 144, z: 512, name: 'Neon Bay gate' },
        { x: 392, z: 312, name: 'Respray gate' },
        { x: 96, z: 42, name: 'Market gate' },
      ],
    },
  ],
  hit: [
    { x: -220, z: -560, name: 'Pentagon courtyard' },
    { x: -224, z: 704, name: 'Dupont Circle crowd' },
    { x: 320, z: 560, name: 'Union approach' },
    { x: -488, z: -660, name: 'South Bank gate' },
    { x: 544, z: 72, name: 'Capitol service yard' },
    { x: -664, z: 512, name: 'Canal warrens' },
  ],
};

export const TARGET_ALIASES = [
  'DREK-7', 'HALF-PINT', 'SERAPH', 'COBALT JIM', 'MAMA GRIT', 'NULLPOINTER',
  'VELVET', 'BRASS TAX', 'ECHO ECHO', 'LORD FOG', 'PIXEL PETE', 'SABLE-2',
];

export const PACKAGE_NAMES = [
  'triple ghost-pepper ramen', 'a suspiciously heavy burrito', 'cryo-sushi (still screaming)',
  'midnight dumplings', 'a cake shaped like the Capitol', 'noodle bricks, extra chopsticks',
  'a taco the size of a tire', 'pho with contraband basil', 'a pizza that ticks faintly',
];

export const RACE_TITLES = [
  'Midnight Grand Prix', 'Surge Cup Qualifier', 'Gridlock Invitational',
  'Neon Mile Dash', 'Arcology After-Hours GP',
];

export const DELIVERY_TITLES = [
  'Steam Run', 'Cold Timer Special', 'Ghost Kitchen Blitz',
  'Midnight Munchies Express', 'Five-Star or Else',
];

export const HIT_TITLES = [
  'Red Ledger Entry', 'Quiet Cancellation', 'Severance Package',
  'Early Checkout', 'Permanent Vacation',
];

export const OFFER_LINES = {
  sizzle: [
    'Order up! {food} needs legs — yours. {drops} drops, one dying timer.',
    'Kitchen is slammed and the bags are getting cold. {drops} stops, no excuses.',
    'Got {food} with your name on the bag. {drops} mouths to feed across the District.',
  ],
  velocity: [
    '{race} is green-lit: {gates} gates, one purse. Try not to kiss the barriers.',
    'Fresh circuit just got painted: {race}, {gates} gates. Grid needs a villain.',
    'Word is you can drive. Prove it at the {race} — {gates} gates, clock running.',
  ],
  pale: [
    '{mark} has overstayed their existence at {place}. End them. Then vanish.',
    'A name on my list, a place on yours: {mark}, {place}. Make it look like nothing.',
    '{mark} talks too much near {place}. Silence is worth {pay} to me.',
  ],
  warden: [
    'Civic duty calls. {detail} The District remembers its friends.',
    'Paperwork says I need a {kind} handled at {place}. You in?',
    'Two kinds of errands, both urgent: {detail} Pick your virtue.',
  ],
};

export const ACCEPT_LINES = [
  'Pleasure doing business. Clock is already running.',
  'Good. Move like the rent is due — because it is.',
  'Copy that. The board is watching, so make it pretty.',
  'Locked in. Try to come back with the same number of limbs.',
];

export const DECLINE_LINES = [
  'Your loss. The credits spend the same for the next driver.',
  'Fine. The offer rots on the board for someone hungrier.',
  'No shame in it. Come back when the wallet feels light.',
];

// Small deterministic PRNG so quest generation is a pure function of (giver, cycle).
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function questSeed(giverId, cycle) {
  let h = 2166136261;
  const s = `${giverId}:${cycle}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const dist2d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function pickSpreadSpots(rand, pool, count, minDist, start) {
  const picked = [];
  const bag = [...pool];
  let guard = 60;
  while (picked.length < count && bag.length && guard-- > 0) {
    const i = Math.floor(rand() * bag.length);
    const spot = bag.splice(i, 1)[0];
    if (start && dist2d(spot, start) < minDist) continue;
    if (picked.some((p) => dist2d(p, spot) < minDist)) continue;
    picked.push(spot);
  }
  while (picked.length < count && pool.length) picked.push(pool[Math.floor(rand() * pool.length)]);
  return picked;
}

function fill(text, vars) {
  let out = text;
  for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
  return out;
}

export function questId(giverId, cycle) {
  return `q-${giverId}-${cycle}`;
}

function baseReward(kind, legs, totalDist) {
  const perLeg = kind === 'delivery' ? 230 : kind === 'race' ? 260 : 420;
  const perMeter = kind === 'race' ? 0.28 : 0.22;
  return Math.round((legs * perLeg + totalDist * perMeter) / 10) * 10;
}

function buildDelivery(rand, giver, home) {
  const dropCount = 2 + Math.floor(rand() * 2); // 2-3 drops
  const drops = pickSpreadSpots(rand, QUEST_SPOTS.delivery, dropCount, 120, home);
  const food = PACKAGE_NAMES[Math.floor(rand() * PACKAGE_NAMES.length)];
  const steps = [
    {
      type: 'reach', x: home.x, z: home.z, radius: 18,
      prompt: `Grab ${food} at ${home.name}`, requireVehicle: 'none', timeLimit: 100,
    },
  ];
  let totalDist = 0;
  let prev = home;
  drops.forEach((d, i) => {
    totalDist += dist2d(prev, d);
    prev = d;
    steps.push({
      type: 'drive', x: d.x, z: d.z, radius: 20,
      prompt: `Drop ${i + 1}: ${d.name} — still steaming`, requireVehicle: 'any', timeLimit: 150,
    });
  });
  const title = `${DELIVERY_TITLES[Math.floor(rand() * DELIVERY_TITLES.length)]} · ${drops[0].name}`;
  return {
    kind: 'delivery',
    title,
    brief: `${drops.length} piping-hot drops, one dying timer. Grab ${food} at ${home.name}, then thread ${drops.map((d) => d.name).join(', ')}.`,
    objectiveText: 'Grab the bags, nail every drop before the food dies.',
    reward: baseReward('delivery', drops.length, totalDist),
    wantedDelta: 6,
    timeLimit: 100 + drops.length * 150,
    steps,
    offerVars: { food, drops: drops.length },
  };
}

function buildRace(rand, giver) {
  const circuit = QUEST_SPOTS.race[Math.floor(rand() * QUEST_SPOTS.race.length)];
  const gates = circuit.gates;
  const title = `${RACE_TITLES[Math.floor(rand() * RACE_TITLES.length)]} · ${circuit.name}`;
  const steps = gates.map((g, i) => ({
    type: 'checkpoint', x: g.x, z: g.z, radius: 13,
    prompt: i === 0 ? `Green light — thread ${g.name}` : `Gate ${i + 1}: ${g.name}`,
    requireVehicle: 'ground',
  }));
  let totalDist = 0;
  for (let i = 1; i < gates.length; i++) totalDist += dist2d(gates[i - 1], gates[i]);
  totalDist += dist2d(gates[gates.length - 1], gates[0]);
  return {
    kind: 'race',
    title,
    brief: `${circuit.name}, ${gates.length} gates, one purse. ${RACE_TITLES[Math.floor(rand() * RACE_TITLES.length)]} rules: ground cars only, timer starts at the gate.`,
    objectiveText: `Thread every gate of the ${circuit.name}.`,
    reward: baseReward('race', gates.length, totalDist),
    wantedDelta: 10,
    timeLimit: 90 + gates.length * 75,
    startX: gates[0].x,
    startZ: gates[0].z,
    steps,
    offerVars: { race: circuit.name, gates: gates.length },
  };
}

function buildHit(rand, giver) {
  const zone = QUEST_SPOTS.hit[Math.floor(rand() * QUEST_SPOTS.hit.length)];
  const mark = TARGET_ALIASES[Math.floor(rand() * TARGET_ALIASES.length)];
  const title = `${HIT_TITLES[Math.floor(rand() * HIT_TITLES.length)]} · ${mark}`;
  const escape = QUEST_SPOTS.delivery[Math.floor(rand() * QUEST_SPOTS.delivery.length)];
  const steps = [
    {
      type: 'clear', x: zone.x, z: zone.z, radius: 14, killCount: 1,
      prompt: `Flatline ${mark} at ${zone.name} (0/1)`, requireVehicle: 'none', wantedOnComplete: 2,
    },
    {
      type: 'lose_wanted', x: escape.x, z: escape.z, radius: 24,
      prompt: `Ghost the heat at ${escape.name}`, requireVehicle: 'none',
    },
  ];
  const reward = baseReward('assassination', 2, dist2d(zone, escape));
  return {
    kind: 'assassination',
    title,
    brief: `${mark} needs to stop existing at ${zone.name}. One body, then ghost the Metro-Sec heat at ${escape.name}. You never met ${giver.name}.`,
    objectiveText: `Flatline ${mark}, then vanish.`,
    reward,
    wantedDelta: 22,
    timeLimit: 420,
    steps,
    offerVars: { mark, place: zone.name, pay: `₡${reward}` },
  };
}

// Civic desk alternates delivery and wetwork by cycle parity.
function pickKind(giver, cycle) {
  if (giver.kinds.length === 1) return giver.kinds[0];
  return giver.kinds[cycle % giver.kinds.length];
}

export function generateQuest(giverId, cycle) {
  const giver = GIVER_BY_ID[giverId];
  if (!giver) return null;
  const rand = mulberry32(questSeed(giverId, Math.max(0, cycle | 0)));
  const kind = pickKind(giver, cycle);
  const home = giver.post;
  const built = kind === 'delivery'
    ? buildDelivery(rand, giver, home)
    : kind === 'race'
      ? buildRace(rand, giver)
      : buildHit(rand, giver);
  const offerPool = OFFER_LINES[giver.id] || OFFER_LINES.sizzle;
  const offer = fill(offerPool[Math.floor(rand() * offerPool.length)], {
    ...built.offerVars,
    kind: QUEST_KINDS[kind].label.toLowerCase(),
    detail: built.brief,
    place: home.name,
  });
  const mission = {
    id: questId(giverId, cycle),
    questGiver: giverId,
    questKind: kind,
    questCycle: cycle,
    title: built.title,
    type: 'gig',
    giver: `${giver.name} · ${giver.title}`,
    brief: `${giver.pitch} ${built.brief}`,
    objectiveText: built.objectiveText,
    reward: built.reward,
    wantedDelta: built.wantedDelta,
    timeLimit: built.timeLimit,
    steps: built.steps,
    offer,
  };
  if (built.startX !== undefined) {
    mission.startX = built.startX;
    mission.startZ = built.startZ;
  }
  return mission;
}

const QUEST_STEP_TYPES = new Set(['reach', 'drive', 'checkpoint', 'race_start', 'lose_wanted', 'clear']);
const QUEST_REQUIRE = new Set(['any', 'none', 'ground']);

// Runtime + test guard: generated quests must satisfy the step-engine contract.
// Returns an array of error strings (empty = valid).
export function validateQuest(q) {
  const errs = [];
  if (!q || typeof q !== 'object') return ['not an object'];
  if (typeof q.id !== 'string' || !/^q-[a-z]+-\d+$/.test(q.id)) errs.push(`bad id ${q.id}`);
  if (q.type !== 'gig') errs.push('type must be gig');
  if (!QUEST_KINDS[q.questKind]) errs.push(`bad questKind ${q.questKind}`);
  if (typeof q.title !== 'string' || !q.title.length) errs.push('title');
  if (typeof q.offer !== 'string' || !q.offer.length) errs.push('offer');
  if (!(Number.isFinite(q.reward) && q.reward >= 200)) errs.push('reward');
  if (!(Number.isFinite(q.timeLimit) && q.timeLimit > 0)) errs.push('timeLimit');
  if (!Array.isArray(q.steps) || !q.steps.length) errs.push('steps');
  for (let i = 0; i < (q.steps || []).length; i++) {
    const s = q.steps[i];
    if (!QUEST_STEP_TYPES.has(s.type)) errs.push(`step ${i} type ${s.type}`);
    if (!(Number.isFinite(s.x) && Number.isFinite(s.z))) errs.push(`step ${i} coords`);
    if (!(Number.isFinite(s.radius) && s.radius > 0)) errs.push(`step ${i} radius`);
    if (!QUEST_REQUIRE.has(s.requireVehicle)) errs.push(`step ${i} requireVehicle`);
    if (typeof s.prompt !== 'string' || !s.prompt.length) errs.push(`step ${i} prompt`);
  }
  if (q.steps?.some((s) => s.type === 'checkpoint') && !(Number.isFinite(q.startX) && Number.isFinite(q.startZ))) {
    errs.push('race needs startX/startZ');
  }
  return errs;
}
