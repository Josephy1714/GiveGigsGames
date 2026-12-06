/** Missions, contractors, weapons, zombies, and the upgrade deck. */

export const SAVE_KEY = "zcc-save-v1";

export const MISSIONS = [
  {
    id: "platform",
    name: "Lexington Platform",
    biome: "subway",
    time: 150,
    reward: 16,
    index: 0,
    blurb: "Survive 2:30 on the tiled platform while the dead climb off the tracks.",
    fog: [0.05, 0.055, 0.06],
    density: 0.014,
  },
  {
    id: "drain",
    name: "Drain 14",
    biome: "sewer",
    time: 210,
    reward: 20,
    index: 1,
    need: "platform",
    blurb: "Survive 3:30 in the brick drains. Sludge slows you. It does not slow them.",
    fog: [0.04, 0.06, 0.04],
    density: 0.02,
  },
  {
    id: "shelter",
    name: "Civic Shelter B",
    biome: "shelter",
    time: 270,
    reward: 24,
    index: 2,
    need: "drain",
    blurb: "Survive 4:30 in the wood-paneled fallout shelter under the civic center.",
    fog: [0.07, 0.05, 0.04],
    density: 0.015,
  },
  {
    id: "warren",
    name: "The Warren",
    biome: "cave",
    time: 0,
    boss: true,
    bossDef: "warden",
    bossName: "Brood Warden",
    bossAt: 50,
    bossToast: "The Brood Warden climbs out of the rock.",
    winText: "Cavern clear. The platform holds — tonight.",
    bossWinToast: "The Warden is down. The cavern goes quiet.",
    reward: 34,
    index: 3,
    need: "shelter",
    blurb: "Hold the cavern. At 50 seconds the Brood Warden tears itself out of the rock.",
    fog: [0.04, 0.038, 0.036],
    density: 0.016,
  },
  {
    id: "morgue",
    name: "St. Vermilion Morgue",
    biome: "morgue",
    time: 360,
    reward: 30,
    index: 4,
    need: "warren",
    spawn: 1.2,
    blurb: "Six cold minutes in the tile morgue. The drawers do not stay shut.",
    fog: [0.05, 0.09, 0.1],
    density: 0.019,
  },
  {
    id: "foundry",
    name: "Ashfall Foundry",
    biome: "foundry",
    time: 420,
    reward: 36,
    index: 5,
    need: "morgue",
    spawn: 1.3,
    blurb: "Seven minutes on the foundry floor. Mind the uranium veins. Mine them anyway.",
    fog: [0.09, 0.05, 0.03],
    density: 0.017,
  },
  {
    id: "nest",
    name: "The Second Womb",
    biome: "cave",
    time: 0,
    boss: true,
    bossDef: "mother",
    bossName: "Morgue Mother",
    bossAt: 45,
    bossToast: "The Morgue Mother unfolds from the dark.",
    winText: "The Mother is mulch. Burn the nest. Go home a legend.",
    bossWinToast: "The Mother is down. Burn the nest. Go home.",
    reward: 60,
    index: 6,
    need: "foundry",
    blurb: "Back in the deep rock, where it all started. She has been waiting.",
    fog: [0.03, 0.02, 0.04],
    density: 0.03,
  },
  {
    id: "double",
    name: "Double Shift",
    biome: "subway",
    time: 480,
    reward: 40,
    index: 7,
    need: "nest",
    spawn: 1.38,
    blurb: "Eight minutes back on Lexington. Same station. Worse night.",
    fog: [0.045, 0.04, 0.05],
    density: 0.016,
  },
  {
    id: "descent",
    name: "Endless Descent",
    biome: "cave",
    time: 3600,
    reward: 100,
    index: 8,
    need: "double",
    spawn: 1.6,
    blurb: "One hour. No boss. No mercy. Just you, the dark, and everything in it.",
    fog: [0.02, 0.02, 0.05],
    density: 0.032,
  },
];

export const CHARACTERS = [
  {
    id: "ruiz",
    name: "Officer Ruiz",
    weapon: "pistol",
    hp: 100,
    speed: 6.35,
    mine: 1,
    blast: 1,
    lifesteal: 0,
    text: "Transit police. A steady service pistol and enough nerve for a short shift.",
  },
  {
    id: "jack",
    name: "Sewer Jack",
    weapon: "shotgun",
    hp: 130,
    speed: 5.45,
    mine: 1,
    blast: 1.3,
    lifesteal: 0,
    need: "platform",
    text: "Sawed-off, slow boots, and blasts that chew a wider hole in the wall.",
  },
  {
    id: "pell",
    name: "Nurse Pell",
    weapon: "smg",
    hp: 88,
    speed: 6.75,
    mine: 1,
    blast: 1,
    lifesteal: 0.045,
    need: "drain",
    text: "Night-shift medic. The Uzi never rests, and kills put a little blood back.",
  },
  {
    id: "mac",
    name: "Miner Mac",
    weapon: "revolver",
    hp: 112,
    speed: 5.9,
    mine: 1.8,
    blast: 1,
    lifesteal: 0,
    need: "tokens",
    text: "The shovel is the contract. The revolver is for whatever the shovel wakes.",
  },
  {
    id: "vera",
    name: "Vera Volt",
    weapon: "tesla",
    hp: 95,
    speed: 6.1,
    mine: 0.9,
    blast: 1,
    lifesteal: 0,
    need: "drain",
    text: "Substation tech. Carries the storm in a lunchbox and bills it to the city.",
  },
  {
    id: "gideon",
    name: "Grave Gideon",
    weapon: "blunderbuss",
    hp: 140,
    speed: 5.2,
    mine: 1.2,
    blast: 1.4,
    lifesteal: 0,
    need: "warren",
    text: "Cemetery keeper. Wide loads, heavy boots, and no fear of the dark.",
  },
];

export const WEAPONS = {
  pistol: { id: "pistol", name: "Service Pistol", text: "Reliable taps. Chips concrete if you mean it.", dmg: 16, rate: 0.2, pellets: 1, spread: 0.012, range: 46, block: 0.7, pierce: 0, auto: false },
  revolver: { id: "revolver", name: ".357 Revolver", text: "Slow, heavy, and rude to brick.", dmg: 34, rate: 0.46, pellets: 1, spread: 0.008, range: 52, block: 1.5, pierce: 1, auto: false },
  shotgun: { id: "shotgun", name: "Sawed-Off", text: "Seven pellets. Ugly past a doorway, perfect inside one.", dmg: 8, rate: 0.72, pellets: 7, spread: 0.11, range: 16, block: 0.55, pierce: 0, auto: false },
  smg: { id: "smg", name: "Night Uzi", text: "A hose of small holes. Soft walls don't last.", dmg: 7, rate: 0.07, pellets: 1, spread: 0.045, range: 30, block: 0.38, pierce: 0, auto: true },
  rifle: { id: "rifle", name: "Hunting Rifle", text: "Punches through a line of bodies and the drywall behind them.", dmg: 40, rate: 0.58, pellets: 1, spread: 0.004, range: 64, block: 2.1, pierce: 2, auto: false },
  nailgun: { id: "nailgun", name: "Framing Nailer", text: "Fast nails. They mine almost as well as they kill.", dmg: 9, rate: 0.09, pellets: 1, spread: 0.02, range: 24, block: 2.3, pierce: 0, auto: true },
  flamer: { id: "flamer", name: "Shop Torch", text: "A short cone of fire. They keep burning after you look away.", dmg: 5, rate: 0.06, pellets: 1, spread: 0.07, range: 8.5, block: 0.25, pierce: 0, auto: true, burn: true },
  launcher: { id: "launcher", name: "Pipe Launcher", text: "Lobs a pipe bomb where you look. Opens rooms. Opens you, if you stand in it.", dmg: 48, rate: 0.85, pellets: 1, spread: 0.02, range: 32, block: 0, pierce: 0, auto: false, launcher: true },
  crossbow: { id: "crossbow", name: "Sport Crossbow", text: "Slow bolts that punch through a whole parade of the dead.", dmg: 55, rate: 0.9, pellets: 1, spread: 0.002, range: 60, block: 1.2, pierce: 4, auto: false },
  tesla: { id: "tesla", name: "Tesla Coil", text: "Hurls a chained arc. The rail jumps to three extra bodies.", dmg: 16, rate: 0.5, pellets: 1, spread: 0.01, range: 26, block: 0.4, pierce: 0, auto: false, chain: 3 },
  frostbite: { id: "frostbite", name: "Frostbite Hose", text: "A cone of cold that slows whatever it touches to a crawl.", dmg: 6, rate: 0.08, pellets: 1, spread: 0.14, range: 9, block: 0.2, pierce: 0, auto: true, chill: true },
  blunderbuss: { id: "blunderbuss", name: "Blunderbuss", text: "A hallway-clearing thunderclap. Twelve balls, zero subtlety.", dmg: 6, rate: 1.1, pellets: 12, spread: 0.16, range: 12, block: 0.4, pierce: 0, auto: false },
};

export const ZOMBIES = {
  shambler: { id: "shambler", name: "Shambler", hp: 32, speed: 2.15, dmg: 9, radius: 0.34, height: 1.65, mass: 55, xp: 3, color: "#7d8a62", intro: 0 },
  jogger: { id: "jogger", name: "Walkman Jogger", hp: 16, speed: 4.5, dmg: 7, radius: 0.3, height: 1.6, mass: 40, xp: 4, color: "#e07a3d", intro: 0 },
  crawler: { id: "crawler", name: "Crawler", hp: 24, speed: 3.35, dmg: 11, radius: 0.32, height: 0.78, mass: 36, xp: 4, color: "#6a4a32", intro: 22 },
  swarm: { id: "swarm", name: "Swarmling", hp: 9, speed: 3.9, dmg: 5, radius: 0.22, height: 0.85, mass: 18, xp: 1, color: "#c2a15a", intro: 22, pack: 3 },
  cop: { id: "cop", name: "Vest Cop", hp: 78, speed: 2.25, dmg: 13, radius: 0.36, height: 1.7, mass: 80, xp: 6, color: "#3d5f8a", intro: 40 },
  spitter: { id: "spitter", name: "Spitter", hp: 28, speed: 2.05, dmg: 8, radius: 0.32, height: 1.6, mass: 48, xp: 5, color: "#d6c15a", intro: 40, spit: true },
  bloater: { id: "bloater", name: "Bloater", hp: 96, speed: 1.45, dmg: 16, radius: 0.5, height: 1.85, mass: 120, xp: 8, color: "#7a4c86", intro: 70, explode: true },
  screamer: { id: "screamer", name: "Screamer", hp: 34, speed: 2.7, dmg: 6, radius: 0.3, height: 1.7, mass: 42, xp: 7, color: "#d8d2c4", intro: 70, scream: true },
  brute: { id: "brute", name: "Brute", hp: 170, speed: 2.15, dmg: 20, radius: 0.52, height: 2.05, mass: 150, xp: 12, color: "#8a3030", intro: 100, charge: true, flank: true },
  rad: { id: "rad", name: "Glower", hp: 46, speed: 2.35, dmg: 7, radius: 0.34, height: 1.65, mass: 50, xp: 7, color: "#b6f25a", intro: 100, aura: true, flank: true },
  stalker: { id: "stalker", name: "Stalker", hp: 22, speed: 5.1, dmg: 9, radius: 0.3, height: 1.7, mass: 44, xp: 6, color: "#3d6b8a", intro: 120, zig: true },
  riot: { id: "riot", name: "Riot Guard", hp: 230, speed: 1.6, dmg: 26, radius: 0.55, height: 2.0, mass: 230, xp: 14, color: "#2c3440", intro: 150, flank: true },
  dasher: { id: "dasher", name: "Dasher", hp: 60, speed: 4.4, dmg: 14, radius: 0.32, height: 1.7, mass: 52, xp: 9, color: "#c46a2d", intro: 170, charge: true },
  smeary: { id: "smeary", name: "Hazmat Smeary", hp: 70, speed: 2.5, dmg: 10, radius: 0.36, height: 1.7, mass: 64, xp: 9, color: "#7ac74f", intro: 190, sludge: true },
  warden: { id: "warden", name: "Brood Warden", hp: 980, speed: 1.75, dmg: 24, radius: 0.82, height: 2.7, mass: 280, xp: 50, color: "#1c3a28", intro: 999, boss: true, charge: true },
  mother: { id: "mother", name: "Morgue Mother", hp: 1450, speed: 1.5, dmg: 30, radius: 0.9, height: 2.8, mass: 340, xp: 80, color: "#5a2d52", intro: 999, boss: true, charge: true, spit: true, scream: true },
};

export const SHOP = [
  { id: "hp", name: "Trauma kit", max: 5, costs: [12, 18, 28, 40, 55], text: "+12 max health on every shift" },
  { id: "speed", name: "Contractor boots", max: 3, costs: [14, 24, 36], text: "+6% move speed" },
  { id: "magnet", name: "Magnet palms", max: 3, costs: [10, 18, 28], text: "+0.8 XP pickup radius" },
  { id: "greed", name: "Union cut", max: 3, costs: [16, 28, 42], text: "+12% token payout" },
  { id: "scrap", name: "Lunchbox scrap", max: 2, costs: [8, 16], text: "Start each shift with +6 scrap" },
  { id: "vest", name: "Riot vest", max: 3, costs: [18, 30, 45], text: "-4% damage taken, always on" },
  { id: "pockets", name: "Deep pockets", max: 2, costs: [14, 26], text: "Carry +10 scrap per rank" },
  { id: "stims", name: "Stim stash", max: 2, costs: [10, 22], text: "+25 stamina and faster sprint recovery" },
];

export const RADIO = [
  "WKTU, 1984. Stay in your homes. The platforms are not a shortcut.",
  "Transit authority: Lexington is closed for an infestation drill. This is not a drill.",
  "If you are hearing this under the street, you are already on the clock.",
  "Do not shelter in the brick drains. Something in the sludge is walking.",
  "Civil defense says the shelter pantries are for the living. Check twice.",
  "Miners report the deep rock is warm. Miners are not reporting anymore.",
  "Bring a shovel. The gun is for what the shovel uncovers.",
  "Tokens still spend. The city has not updated the machines.",
  "St. Vermilion morgue reminds visitors: the drawers are for the dead. Knock first.",
  "Ashfall Foundry runs hot tonight. The uranium veins glow so you don't have to.",
  "If you hear singing under the second ward, do not answer it. That is the Mother.",
  "Grave Gideon says the blunderbuss is just a loud argument. He is winning it.",
];

export const PASSIVES = [
  { id: "damage", max: 5, title: "Hollow Points", text: "+16% weapon damage.", w: 3.4 },
  { id: "firerate", max: 4, title: "Hair Trigger", text: "+12% fire rate.", w: 3 },
  { id: "pierce", max: 3, title: "Overpenetration", text: "Shots pass through one more body.", w: 2.4 },
  { id: "magnet", max: 5, title: "Coin Magnet", text: "+0.55m XP pickup reach.", w: 2.6 },
  { id: "hp", max: 4, title: "Kevlar Liner", text: "+18 max health and heal 18.", w: 3.2 },
  { id: "speed", max: 4, title: "Platform Sprints", text: "+8% move speed.", w: 2.5 },
  { id: "mining", max: 4, title: "Quarry Rounds", text: "+45% dig damage for guns and the shovel.", w: 2.6 },
  { id: "lifesteal", max: 3, title: "Field Dressing", text: "Hits heal 3% of the damage they deal.", w: 2.2 },
  { id: "secondwind", max: 2, title: "Second Wind", text: "Cheat death once per shift: revive at half health, or three-quarters at rank 2.", w: 1.6 },
  { id: "adrenaline", max: 3, title: "Adrenaline", text: "+8% move speed while hurt (below 40% health).", w: 2.3 },
  { id: "scavenger", max: 3, title: "Scavenger", text: "+9% chance a kill drops 1 scrap.", w: 2.4 },
  { id: "helmet", max: 3, title: "Riot Helmet", text: "Take 6% less damage from everything.", w: 2.5 },
  { id: "xp", max: 3, title: "Hazard Pay", text: "+18% experience from kills.", w: 2 },
];

export const SPELLS = [
  { id: "orbit", max: 5, title: "Orbiting Wrenches", text: "Scrap circles you and chews anything it touches.", w: 3.3 },
  { id: "lightning", max: 4, title: "Third Rail", text: "The live rail jumps to the nearest dead.", w: 3.1 },
  { id: "satchel", max: 3, title: "Satchel Rhythm", text: "A pipe bomb finds the nearest crowd on a timer.", w: 2.5 },
  { id: "frost", max: 3, title: "Cold Draft", text: "Nearby dead lose their hurry.", w: 2.4 },
  { id: "firewall", max: 4, title: "Firewall Ring", text: "A ring of burning solvent circles you and cooks what it touches.", w: 2.9 },
  { id: "smite", max: 3, title: "Smite the Biggest", text: "Lightning finds the toughest dead thing near you, on a timer.", w: 2.7 },
  { id: "frenzy", max: 3, title: "Frenzy Rounds", text: "Kills make your trigger finger faster for a few seconds.", w: 2.4 },
];

export const SYNERGIES = [
  {
    id: "voltage",
    name: "High Voltage",
    text: "Tesla arcs jump +2 more times and chill targets.",
    check: (r) => !!(r.equipped?.has("tesla") && (r.spells?.lightning || 0) >= 1),
  },
  {
    id: "pyro",
    name: "Pyromaniac",
    text: "Burn deals 2× damage and burning dead pop in a fire burst.",
    check: (r) => !!(r.equipped?.has("flamer") && (r.spells?.firewall || 0) >= 1),
  },
  {
    id: "demo",
    name: "Demolition Crew",
    text: "+25% blast radius and 50% less self-blast damage.",
    check: (r) => !!(r.equipped?.has("launcher") && (r.spells?.satchel || 0) >= 1),
  },
  {
    id: "shatter",
    name: "Cryo Shatter",
    text: "Chilled zombies take +35% damage from every hit.",
    check: (r) => !!(r.equipped?.has("frostbite") && (r.spells?.frost || 0) >= 1),
  },
  {
    id: "tunnelrat",
    name: "Tunnel Rat",
    text: "Orbiting wrenches chip soft walls and grant +1 scrap on kill.",
    check: (r) => !!((r.spells?.orbit || 0) >= 1 && (r.passives?.mining || 0) >= 2),
  },
];

export function activeSynergies(run) {
  if (!run) return [];
  return SYNERGIES.filter((s) => s.check(run));
}

export function offerSynergy(run, offer) {
  if (!run || !offer) return null;
  const sim = {
    equipped: new Set(run.equipped || []),
    spells: { ...(run.spells || {}) },
    passives: { ...(run.passives || {}) },
  };
  if (offer.kind === "weapon") sim.equipped.add(offer.id);
  else if (offer.kind === "spell") sim.spells[offer.id] = (sim.spells[offer.id] || 0) + 1;
  else if (offer.kind === "passive") sim.passives[offer.id] = (sim.passives[offer.id] || 0) + 1;
  else return null;
  for (const syn of SYNERGIES) {
    if (!syn.check(run) && syn.check(sim)) return syn;
  }
  return null;
}

export const DAILY_BIOMES = ["subway", "sewer", "shelter", "cave", "morgue", "foundry"];

export function dailyMission(dateKey) {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) hash = (Math.imul(hash, 31) + dateKey.charCodeAt(i)) | 0;
  const biome = DAILY_BIOMES[(hash >>> 0) % DAILY_BIOMES.length];
  return {
    id: "daily",
    dateKey,
    name: "Daily Descent",
    biome,
    time: 300,
    reward: 25,
    index: 4,
    blurb: `One shift. Today's ${biome}. Same hole for everyone (${dateKey}).`,
    fog: [0.05, 0.05, 0.06],
    density: 0.02,
  };
}

export function todayKey(d = new Date()) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

function validDateKey(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && todayKey(date) === value;
}

export function defaultSave() {
  return {
    tokens: 0,
    lifetime: 0,
    kills: 0,
    cleared: [],
    chars: ["ruiz"],
    best: {},
    daily: null,
    shop: Object.fromEntries(SHOP.map((item) => [item.id, 0])),
    settings: { sens: 0.0022, mute: false, haptics: true, auto: null, difficulty: "regular" },
    seenHelp: false,
  };
}

export const DIFFICULTY = {
  recruit: { name: "Recruit", spawn: 0.7, hp: 0.8, dmg: 0.75, reward: 0.75, desc: "A lighter horde and a smaller purse." },
  regular: { name: "Regular", spawn: 1, hp: 1, dmg: 1, reward: 1, desc: "The intended drill." },
  nightmare: { name: "Nightmare", spawn: 1.45, hp: 1.55, dmg: 1.35, reward: 1.85, desc: "Thicker dead, harder hits, a fatter purse." },
};

export function loadSave() {
  const save = defaultSave();
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    if (!raw || typeof raw !== "object") return save;
    const whole = (value, fallback = 0) => Number.isSafeInteger(value) && value >= 0 ? value : fallback;
    save.tokens = whole(raw.tokens);
    save.lifetime = whole(raw.lifetime);
    save.kills = whole(raw.kills);
    save.cleared = Array.isArray(raw.cleared) ? [...new Set(raw.cleared.filter((id) => MISSIONS.some((m) => m.id === id)))].sort((a, b) => MISSIONS.findIndex((m) => m.id === a) - MISSIONS.findIndex((m) => m.id === b)) : [];
    save.chars = Array.isArray(raw.chars) ? [...new Set(raw.chars.filter((id) => CHARACTERS.some((c) => c.id === id))) ] : [];
    if (!save.chars.includes("ruiz")) save.chars.unshift("ruiz");
    if (raw.best && typeof raw.best === "object" && !Array.isArray(raw.best)) {
      for (const mission of MISSIONS) {
        const best = raw.best[mission.id];
        if (!best || typeof best !== "object") continue;
        const kills = whole(best.kills, -1);
        const level = whole(best.level, -1);
        if (kills >= 0 && level >= 0) save.best[mission.id] = { kills, level };
      }
    }
    for (const item of SHOP) {
      const rank = raw.shop?.[item.id];
      save.shop[item.id] = Number.isSafeInteger(rank) && rank >= 0 ? Math.min(item.max, rank) : 0;
    }
    if (raw.settings && typeof raw.settings === "object" && !Array.isArray(raw.settings)) {
      if (typeof raw.settings.sens === "number") save.settings.sens = raw.settings.sens;
      if (typeof raw.settings.difficulty === "string") save.settings.difficulty = raw.settings.difficulty;
      if (typeof raw.settings.mute === "boolean") save.settings.mute = raw.settings.mute;
      if (typeof raw.settings.haptics === "boolean") save.settings.haptics = raw.settings.haptics;
      if (typeof raw.settings.auto === "boolean") save.settings.auto = raw.settings.auto;
    }
    if (typeof save.settings.sens !== "number" || !Number.isFinite(save.settings.sens)) save.settings.sens = 0.0022;
    save.settings.sens = Math.min(0.006, Math.max(0.0008, save.settings.sens));
    if (!["recruit", "regular", "nightmare"].includes(save.settings.difficulty)) save.settings.difficulty = "regular";
    save.settings.mute = save.settings.mute === true;
    save.settings.haptics = save.settings.haptics !== false;
    save.seenHelp = raw.seenHelp === true;
    if (raw.daily && typeof raw.daily === "object" && validDateKey(raw.daily.date)) {
      const kills = whole(raw.daily.kills, -1);
      const level = whole(raw.daily.level, -1);
      if (kills >= 0 && level >= 0) save.daily = { date: raw.daily.date, kills, level };
    }
  } catch {
    /* keep defaults */
  }
  refreshUnlocks(save);
  return save;
}

export function writeSave(save) {
  refreshUnlocks(save);
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    /* storage blocked or full: the run continues in memory */
  }
}

export function refreshUnlocks(save) {
  for (const c of CHARACTERS) {
    if (!c.need) continue;
    const open = c.need === "tokens" ? save.lifetime >= 60 : save.cleared.includes(c.need);
    if (open && !save.chars.includes(c.id)) save.chars.push(c.id);
  }
}

export function missionOpen(save, mission) {
  return !mission.need || save.cleared.includes(mission.need);
}

export function characterOpen(save, character) {
  return save.chars.includes(character.id);
}

function pickWeighted(rng, pool) {
  let sum = 0;
  for (const item of pool) sum += item.w;
  let r = rng() * sum;
  for (const item of pool) {
    r -= item.w;
    if (r <= 0) return item;
  }
  return pool[pool.length - 1];
}

function tenth(n) {
  return (Math.round((n + 1e-9) * 10) / 10).toFixed(1);
}

function spellStat(spell, rank) {
  if (spell.id === "orbit") return `${rank} spinning, ${7 + rank * 2} a touch.`;
  if (spell.id === "lightning") return `${18 + rank * 8} damage, ${Math.min(1 + rank, 4)} targets, every ${tenth(1.28 / (1 + rank * 0.18))}s.`;
  if (spell.id === "satchel") return `${24 + rank * 8} blast every ${tenth(Math.max(2.5, 6.3 - rank))}s.`;
  if (spell.id === "frost") return `Slows anything within ${tenth(4.1 + rank * 0.55)}m.`;
  if (spell.id === "firewall") return `${9 + rank * 4} every ${tenth(Math.max(0.5, 1.5 - rank * 0.16))}s, out to ${tenth(2.6 + rank * 0.5)}m.`;
  if (spell.id === "smite") return `${60 + rank * 45} to the strongest, every ${tenth(Math.max(2.2, 6.4 - rank * 0.9))}s.`;
  if (spell.id === "frenzy") return `+${Math.round(rank * 12)}% fire rate for 2.5s after a kill.`;
  return "";
}

function weaponStat(weapon) {
  const pace = weapon.rate <= 0.1 ? "very fast" : weapon.rate >= 0.55 ? "slow" : "steady";
  const hit = weapon.pellets > 1 ? `${weapon.pellets}×${weapon.dmg}` : `${weapon.dmg}`;
  return `${hit} a shot, ${pace}.`;
}

export function rollOffers(run, rng) {
  const pool = [];
  for (const weapon of Object.values(WEAPONS)) {
    if (weapon.id === run.weaponId || run.equipped?.has(weapon.id)) continue;
    pool.push({ kind: "weapon", id: weapon.id, w: 2.1, title: weapon.name, text: `${weapon.text} ${weaponStat(weapon)}`, key: `w-${weapon.id}` });
  }
  for (const spell of SPELLS) {
    const rank = run.spells[spell.id] || 0;
    if (rank >= spell.max) continue;
    pool.push({
      kind: "spell",
      id: spell.id,
      w: spell.w,
      title: `${spell.title} ${rank + 1}`,
      text: `${spell.text} ${spellStat(spell, rank + 1)}`,
      key: `s-${spell.id}-${rank}`,
    });
  }
  for (const passive of PASSIVES) {
    const rank = run.passives[passive.id] || 0;
    if (rank >= passive.max) continue;
    pool.push({
      kind: "passive",
      id: passive.id,
      w: passive.w,
      title: rank ? `${passive.title} ${rank + 1}` : passive.title,
      text: passive.text,
      key: `p-${passive.id}-${rank}`,
    });
  }
  const offers = [];
  const bag = pool.slice();
  while (offers.length < 3 && bag.length) {
    const pick = pickWeighted(rng, bag);
    bag.splice(bag.indexOf(pick), 1);
    offers.push(pick);
  }
  const fallbacks = [
    { kind: "heal", id: "heal", title: "Platform Medkit", text: "Restore 40 health.", key: "heal" },
    { kind: "scrap", id: "scrap", title: "Scrap Pile", text: "Pocket 8 scrap for barricades.", key: "scrap" },
    { kind: "cash", id: "cash", title: "Token Roll", text: "6 tokens, paid even if the shift fails.", key: "cash" },
  ];
  for (const extra of fallbacks) {
    if (offers.length >= 3) break;
    offers.push(extra);
  }
  for (const offer of offers) {
    const syn = offerSynergy(run, offer);
    if (syn) offer.synergy = syn;
  }
  return offers;
}

export function xpToNext(level) {
  return Math.round(6 + level * 4 + level * level * 0.12);
}
