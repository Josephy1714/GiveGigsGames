#!/usr/bin/env node
// GraveGain 3dD — generate ~25,000 funny lines across talk/NPC/radio/taxi/food/wanted/vehicle/world/arrest.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const STAGING = path.join(ROOT, 'scripts', 'funny-lines-staging');
const OUT_DIR = path.join(ROOT, 'games', '_stream', 'gravegain3dD');
const META_DIR = path.join(ROOT, 'games', 'gravegain3dD');
const SEED = 0x284725;
const TARGET = 25000;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

const lex = JSON.parse(fs.readFileSync(path.join(STAGING, 'lexicon.json'), 'utf8'));
const personas = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'civ-talk-staging', 'a-personas.json'), 'utf8')).personas;
const topics = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'civ-talk-staging', 'b-topics.json'), 'utf8')).topics;

function fill(tpl, slots) {
  return tpl.replace(/\{([A-Za-z0-9_]+)\}/g, (_, k) => (slots[k] !== undefined ? slots[k] : `{${k}}`));
}

function baseSlots() {
  return {
    S: pick(lex.subjects),
    V: pick(lex.verbs),
    A: pick(lex.adjectives),
    P: pick(lex.punchlines),
    N: pick(lex.names),
    D: pick(lex.districts),
    ST: pick(lex.stations),
    F: pick(lex.foodBits),
    PERSONA: pick(personas).label,
    TOPIC: pick(topics).label,
    HOOK: pick(pick(topics).hooks || ['loophole']),
    NUM: String(1 + Math.floor(rand() * 97)),
    STAR: String(1 + Math.floor(rand() * 5)),
  };
}

/** Category specs: count + templates. Sum must equal TARGET. */
const SPECS = {
  talkOpeners: {
    count: 4000,
    templates: [
      '{PERSONA} energy only: {S} just {V} my {TOPIC} daydream and {P}.',
      'Quick take from {D}: {HOOK} is {A}, and {S} knows it. {P}.',
      'Between us and {N}: {TOPIC} got {V} by {S}. {P}.',
      'Street bulletin — {S} {V} {HOOK} twice before lunch. {A}. {P}.',
      'I swear on {F}: {TOPIC} in {D} is {A}. {P}.',
      '{PERSONA} here. {S} {V} my patience, then billed me. {P}.',
      'Unsolicited advice: never trust {S} after it {V} {HOOK}. {P}.',
      'Hot tip from {N} near {D}: {TOPIC} is {A} this cycle. {P}.',
      'If {S} {V} one more time, I am moving to orbit. {P}.',
      'Confession booth open: I liked {HOOK} until {S} {V} it. {P}.',
    ],
  },
  npcGreet: {
    count: 1200,
    templates: [
      'Hey envoy — {S} looks {A} tonight in {D}.',
      'Blessed cycle! {N} says {HOOK} is trending. {P}.',
      'You walk like {S} just {V} your boots. Respect.',
      'Beautiful chaos in {D}. {TOPIC} vibes only.',
      'Neon looks good on you. {S} agrees. Probably.',
      'Welcome to {D}, where {S} {V} freely.',
      'Got time for a noodle? {F} heals more than therapy.',
      'Psst — {N} left a tip about {HOOK}. {A}.',
      'Fine evening for crime-adjacent tourism.',
      'Stay dry. {S} already {V} the umbrellas.',
    ],
  },
  npcMad: {
    count: 1000,
    templates: [
      'Hey! {S} did not {V} me so you could! {P}!',
      'That was {A}! My {F} deserved better!',
      'I will report you to {S} AND {N}!',
      '{D} sidewalks have RULES! You broke {NUM}!',
      'My cousin at Metro-Sec saw that — {STAR} stars incoming!',
      'You scratched my chrome! {P}!',
      'Unbelievable! {TOPIC} tourists!',
      'Apology denied! {S} already {V} my mood!',
      'I know Krav Maga and {A} paperwork!',
      'Somebody hold my bag — {HOOK} just got personal!',
    ],
  },
  npcScared: {
    count: 800,
    templates: [
      'AHHH! {S} is {V} everything in {D}!',
      'PLEASE — I have plants AND {F} to feed!',
      'GUN? Or just {A} personality?! Either way RUN!',
      'Delete my search history! Especially {HOOK}!',
      'This was not in the {D} brochure!',
      'I am too {A} to die near {S}!',
      'Follow the pigeons! They {V} first!',
      'Somebody livestream this — no wait, do NOT!',
      'My legs {V} without permission!',
      'Wake me when {TOPIC} is quieter!',
    ],
  },
  npcFlee: {
    count: 700,
    templates: [
      'RUNNNN toward {D}! Not that alley!',
      'Cardio! I hate {S} for inventing legs!',
      'Drop the {F}! Dignity is lighter!',
      'Shortcut? I lied! Keep sprinting!',
      'Uber! Anyone! I will pay {NUM} creds!',
      'Do not look back — {S} {V} lookers!',
      'Shoes off! {A} barefoot protocol!',
      'Safe zone is a feeling, not a place!',
      'Split up! Meet at {HOOK}! Or never!',
      'My lungs filed a complaint with {S}!',
    ],
  },
  npcPhone: {
    count: 600,
    templates: [
      'Metro-Sec! {S} is {V} the Mall RIGHT NOW!',
      'Dispatch, witness {N} in {D} — armed and {A}!',
      'Do NOT transfer me to billing during a shootout!',
      'Form 12-B filed angrily! Send drones!',
      'Suspect heading toward {HOOK}! Heat rising!',
      'I am whispering because {S} has weird ears!',
      'Your hold music is a war crime! Hurry!',
      'Live-streaming to dispatch. You are welcome.',
      'Yes, diplomatic maybe — still rude! Still armed!',
      'Grid cam must have this. Use {TOPIC} footage!',
    ],
  },
  npcReported: {
    count: 500,
    templates: [
      'Call finished! {S} already hates you!',
      'Enjoy {STAR}-star fame, envoy!',
      'I snitched professionally. Mom is proud.',
      'Drones inbound — {P}.',
      'Witness tier unlocked near {D}!',
      'Your heat map is {A} now!',
      'Democracy called. It was me, {N}.',
      'Smile for traffic cam — {HOOK} forever!',
      'Metro-Sec loves a chase. {P}.',
      'Civic chore complete. You are cooked.',
      'Reported under {TOPIC}. Sleep tight.',
      '{N} got the tip credit. I got the trauma.',
      'Your plate is trending in {D}.',
      'Witness app says {A}. Judges agree.',
      'I filed Form {NUM}-C with style.',
      'The pigeons notarized my tip. {P}.',
      '{S} {V} your privacy. Permanently.',
      'Orange jumpsuit era loading near {HOOK}.',
      'Hero of the block signing off — {PERSONA} out.',
      'Grid upload complete. Game over, tourist.',
    ],
  },
  npcCop: {
    count: 700,
    templates: [
      'METRO-SEC! Freeze before {S} {V} you!',
      'Article {NUM} says hello, {A} suspect!',
      'Hands up! {TOPIC} violations pending!',
      'Dispatch, we got a live one near {D}!',
      'Envoy or not, cuffs still fit!',
      'Wanted climbing — {STAR} stars and climbing!',
      'Nobody outruns {S} on my shift!',
      'Weapons free — and keep it {A}!',
      'Your diplomacy will not save the paperwork!',
      'Book them under {HOOK}! Move!',
    ],
  },
  radioDj: {
    count: 3000,
    templates: [
      '[{ST}] You are locked to {A} frequencies — {S} just {V} the charts.',
      '[{ST}] Traffic on {D}: {NUM} drones late, {P}.',
      '[{ST}] Weather: neon rain, chance of {TOPIC}, {A} vibes.',
      '[{ST}] Dedicating this track to {N}, who {V} {HOOK}.',
      '[{ST}] Breaking: {S} declares {F} a food group. {P}.',
      '[{ST}] Caller from {D} says {TOPIC} cured their hangover. Skeptical.',
      '[{ST}] Pad 420 update: still not landing. Still {A}.',
      '[{ST}] Metro-Sec tip line jammed by pigeons again. Classic.',
      '[{ST}] Spinning something {A} while {S} {V} your commute.',
      '[{ST}] Stay tuned — next up is lore, lies, and {HOOK}.',
      '[{ST}] Senate circus commercial break canceled itself. {P}.',
      '[{ST}] Shoutout to cyber-cabs that tip in {F}.',
    ],
  },
  taxiPassenger: {
    count: 2000,
    templates: [
      'Take me to {D}, and avoid {S} if it {V} again.',
      'Tip depends on whether you dodge {HOOK}. I am watching.',
      'Do you accept {F} as partial fare? Asking for a friend.',
      'My last cabbie was a retired interrogation drone. Be cooler.',
      'Quick stop at {TOPIC} kiosk? No? Rude. Fine. Drive.',
      'If Metro-Sec waves, wave back {A}. It lowers tickets.',
      'I left my {HOOK} in the last ride. Destiny, I guess.',
      'Play {ST} quieter — I am vibing and also panicking.',
      '{N} told me you are the safe driver. Prove the rumor.',
      'Drop me where {S} cannot find my search history.',
      'Surge pricing? In THIS economy? {P}.',
      'I tip in cred-chips and mild applause. Budget.',
    ],
  },
  foodQuip: {
    count: 2000,
    templates: [
      'Hypercube beamed {F} into my eye. Tastes like {A} victory.',
      'Ate {F}. {S} {V} my blood sugar. Worth it.',
      'Snack protocol: {F} then crime. Or reverse. {P}.',
      '{F} buff active — jump height now emotionally unstable.',
      'Inventory note: {F} stacks with diplomatic immunity.',
      'Chewing {F} while {TOPIC} burns. Multitasking.',
      'The Hypercube prefers {F} alphabetized by trauma.',
      'Street drop tasted like {D} at midnight. {A}.',
      'Consumable lore: {F} once {V} a Senate hearing.',
      'Buff applied. Debuff: I want more {F}. Always.',
      '{N} said never mix {F} with heat stars. Too late.',
      'Eye-beam snack sync complete. {P}.',
    ],
  },
  wantedBanner: {
    count: 2000,
    templates: [
      'HEAT ★{STAR} — {S} just {V} your alibi.',
      'WANTED UPDATE: {A} behavior near {D}.',
      'Metro-Sec noticed. {P}.',
      'Pursuit vibe: {TOPIC} with sirens.',
      'Heat climbing — hide in {HOOK} or a Pay-n-Cloak.',
      'Witnesses gossiping about {F}. Unhelpful.',
      'Interceptors incoming. Wave like you meant it.',
      'Evading: {A}. Surviving: optional.',
      'Your plate number is now a meme on {ST}.',
      'Diplomatic immunity loading… still wanted though.',
      'Noise event: you. Location: {D}. Mood: {A}.',
      'Search net tightening around {HOOK}. Smile.',
    ],
  },
  vehicleBanter: {
    count: 2000,
    templates: [
      'Hotwire humming — {S} almost {V} the alarm.',
      'Hijack successful. Interior smells like {F}.',
      'Crash report: physics and ego both totaled.',
      'Boost engaged. {A} decisions incoming.',
      'This ride is {A}. The previous owner is furious.',
      'Door unlocked with charm and {HOOK}.',
      'Turbo says yes. Brakes say consult {N}.',
      'Vehicle HP vibing near {D} traffic cones.',
      'Drift scored. Style points {V} by judges.',
      'Flying car altitude: emotionally {A}.',
      'Garage says paint job cannot hide {TOPIC}.',
      'Seatbelt optional. Survival mandatory. {P}.',
      'Ignition coughed, then accepted {HOOK} as gospel.',
      'Stolen with love near {D}. Returned never.',
      'Wheel feel: {A}. Mirror check: wanted.',
      'Engine note matches {ST}. Accidental duet.',
      '{N} left snacks in the glovebox: {F}.',
      'Pit maneuver daydream canceled by physics.',
      'Hover mode on. Gravity filing a complaint.',
      'Chassis rattle Morse-codes {TOPIC}.',
      'Spare tire full of secrets and {F}.',
      'Radio preset stuck on guilt. Change it.',
      'Handbrake poetry in {D} traffic.',
      'This VIN has seen things. {P}.',
    ],
  },
  worldAmbient: {
    count: 2500,
    templates: [
      '[{D} PA] Reminder: {S} {V} litterers. Stay cute.',
      'Pigeon bulletin: {HOOK} crumbs confiscated. {P}.',
      'Drone overhead announces {A} citizenship scores.',
      'Night market special: {F} with a side of lore.',
      'Arcology whisper: {TOPIC} elevators are judging you.',
      'Canal notice: glow-eels unionized again.',
      'Tourist bot: smile for {NUM} cameras in {D}.',
      'Blossom alert: pollen {A}; allergies diplomatic.',
      'Street preacher: accept {S} into your cache.',
      'News ticker: {N} {V} {HOOK} — more at 11.',
      'Trampoline of democracy deployed near {D}. Joke.',
      'Ambient chaos level: {STAR}/5. {P}.',
    ],
  },
  arrestDeath: {
    count: 1000,
    templates: [
      'BUSTED — Metro-Sec confiscated nothing; Hypercube smirked.',
      'Released without charges. {S} {V} the paperwork anyway.',
      'FLATLINED — med-drone playlist: {ST}.',
      'Envoy health plan covers everything except dignity.',
      'Arrest selfie denied. {P}.',
      'Cuffs clicked; loophole clicked louder.',
      'Med-drone tips: bring {F} next time.',
      'Diplomatic immunity: the original cheat code.',
      'Respawn near {D}. Déjà vu tastes like ozone.',
      'You died as you lived: {A} and slightly late.',
      'Booking desk said {HOOK}. Loophole said no.',
      'Heat reset. Reputation retained. {P}.',
      '{N} bailed you out with exposure dollars.',
      'Med-drone billed {S}. {S} declined.',
      'Flatline cam got your good side. {A}.',
      'Arrested in {D}. Released in style.',
      'Paperwork loophole hugged you. Creepy. Effective.',
      'Death was a snack break. {F} pending.',
      'Metro-Sec salute: sarcastic. Yours: victorious.',
      'Another cycle. Same {TOPIC}. New bruises.',
    ],
  },
  playerBarkText: {
    count: 1000,
    templates: [
      'Reload with attitude — {S} can wait.',
      'Shot fired. Opinion fired harder.',
      'Ow. That was {A}. Still standing.',
      'Another one for the highlight reel near {D}.',
      'Combat tip: never trust {HOOK} mid-fight.',
      'Magazine empty. Sarcasm full.',
      'Takedown complete. {P}.',
      'Moving. Shooting. Judging architecture.',
      'Hurt but fashionable. {F} would help.',
      'Trigger discipline and snack discipline — related.',
      'Peek. Shoot. Ghost. Repeat near {D}.',
      'That recoil was {A}. Liked it anyway.',
      'Kill confirmed. {TOPIC} unimpressed.',
      'Reloading like {N} is watching. They are.',
      'Pain is temporary. Style is {A}.',
      'Cover to cover — {S} cannot tag this.',
      'One more mag for {HOOK}. For science.',
      'Hit marker symphony in {D}.',
      'I came, I saw, I {V} the problem.',
      'Barking textually because audio is jealous.',
    ],
  },
};

function assertCounts() {
  const sum = Object.values(SPECS).reduce((a, s) => a + s.count, 0);
  if (sum !== TARGET) throw new Error(`SPEC counts sum to ${sum}, expected ${TARGET}`);
}

assertCounts();

const globalSeen = new Set();
const banks = {};
const meta = { seed: SEED, target: TARGET, perBank: {} };

for (const [bank, spec] of Object.entries(SPECS)) {
  const lines = [];
  let guardFails = 0;
  for (let i = 0; i < spec.count; i += 1) {
    let text = null;
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const cand = fill(pick(spec.templates), baseSlots());
      if (!globalSeen.has(cand) && !/\{[A-Za-z]+\}/.test(cand)) {
        text = cand;
        break;
      }
    }
    if (!text) {
      guardFails += 1;
      text = `${bank}-${i}: ${pick(lex.subjects)} ${pick(lex.verbs)} uniquely #${i}-${Math.floor(rand() * 1e9)}`;
    }
    globalSeen.add(text);
    lines.push(text);
  }
  banks[bank] = lines;
  meta.perBank[bank] = { count: lines.length, guardFails };
  console.log(`${bank}: ${lines.length} (fallback inserts ${guardFails})`);
}

const total = Object.values(banks).reduce((a, b) => a + b.length, 0);
meta.total = total;
meta.unique = globalSeen.size;
if (total !== TARGET || globalSeen.size !== TARGET) {
  console.error(`FAIL total=${total} unique=${globalSeen.size}`);
  process.exit(1);
}

function writeBank(file, exportName, arr, headerExtra = '') {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const header = [
    `// GraveGain 3dD — generated funny lines (${arr.length}).`,
    `// Generated by scripts/gen-funny-lines-25k.mjs (seed 0x${SEED.toString(16)}) — do not hand-edit.`,
    headerExtra || null,
    '',
  ].filter((line) => line !== null && line !== undefined).join('\n') + '\n';
  const body = `export const ${exportName} = [\n${arr.map((t) => `  ${JSON.stringify(t)}`).join(',\n')}\n];\n`;
  fs.writeFileSync(path.join(OUT_DIR, file), header + body);
}

// Split outputs for lazy-loading + existing-system merges.
writeBank('funny-talk-openers-5k.js', 'FUNNY_TALK_OPENERS_5K', banks.talkOpeners, '// Extra civilian street-talk openers (merge into talk system).');

// NPC as categorized object (~5.5k across greet/mad/scared/flee/phone/reported/cop).
const npcObj = {
  greet: banks.npcGreet,
  mad: banks.npcMad,
  scared: banks.npcScared,
  flee: banks.npcFlee,
  phone: banks.npcPhone,
  reported: banks.npcReported,
  cop: banks.npcCop,
};
fs.writeFileSync(
  path.join(OUT_DIR, 'funny-npc-5k.js'),
  [
    '// GraveGain 3dD — generated funny NPC ambient expansion (~5.5k).',
    `// Generated by scripts/gen-funny-lines-25k.mjs (seed 0x${SEED.toString(16)}) — do not hand-edit.`,
    '',
    `export const FUNNY_NPC_LINES = ${JSON.stringify(npcObj)};\n`,
    `export const FUNNY_NPC_META = ${JSON.stringify(
      Object.fromEntries(Object.entries(npcObj).map(([k, v]) => [k, v.length])),
    )};\n`,
  ].join('\n'),
);

writeBank('funny-radio-3k.js', 'FUNNY_RADIO_DJ_3K', banks.radioDj, '// In-car radio DJ banter.');
writeBank('funny-taxi-2k.js', 'FUNNY_TAXI_2K', banks.taxiPassenger, '// Taxi passenger chatter.');
writeBank('funny-food-2k.js', 'FUNNY_FOOD_2K', banks.foodQuip, '// Hypercube / food consume quips.');
writeBank('funny-wanted-2k.js', 'FUNNY_WANTED_2K', banks.wantedBanner, '// Wanted / heat banner lines.');
writeBank('funny-vehicle-2k.js', 'FUNNY_VEHICLE_2K', banks.vehicleBanter, '// Hijack / hotwire / crash banter.');
writeBank('funny-world-3k.js', 'FUNNY_WORLD_3K', banks.worldAmbient, '// District PA / pigeon / drone ambient.');
writeBank('funny-arrest-1k.js', 'FUNNY_ARREST_1K', banks.arrestDeath, '// Arrest / flatline / release quips.');
writeBank('funny-player-bark-1k.js', 'FUNNY_PLAYER_BARK_TEXT', banks.playerBarkText, '// Text overlay player barks (non-audio).');

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(
  path.join(META_DIR, 'funny-lines-meta.js'),
  `// GraveGain 3dD — funny-lines 25k generation meta.\nexport const FUNNY_LINES_META = ${JSON.stringify(meta, null, 2)};\n`,
);

console.log(`OK wrote 25,000 unique funny lines across banks. unique=${meta.unique}`);
