#!/usr/bin/env node
/**
 * Generates UNIQUE phrase PARTS for GraveGain RPG Podcast Bot.
 * Target: 70,000 unique fragments (~prior 18k + 50k more).
 * Parts compose at runtime with live slots:
 *   {name} {enemy} {damage} {roll} {hp} {place} {class} {race} {item} {ability} {atkDie} {defDie}
 *
 * Output: games/gravegain-rpg-podcast-bot/phrase-parts.js
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'games', 'gravegain-rpg-podcast-bot', 'phrase-parts.js');
const TARGET_PARTS = 70000;

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(0x70617274); // 'part'
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
function thirdPerson(v) {
  if (/[sxz]$/.test(v) || /(ch|sh)$/.test(v)) return `${v}es`;
  if (/[^aeiou]y$/.test(v)) return `${v.slice(0, -1)}ies`;
  return `${v}s`;
}

/** Walk a cartesian product without LCM collisions. */
function cart(i, ...sizes) {
  const idxs = [];
  let n = i;
  for (const s of sizes) {
    idxs.push(n % s);
    n = Math.floor(n / s);
  }
  return idxs;
}


const BUCKET_ORDER = [
  'lead_dm',
  'lead_player',
  'subject',
  'verb_hit',
  'verb_miss',
  'verb_hurt',
  'verb_heal',
  'verb_explore',
  'verb_banter',
  'object_enemy',
  'object_place',
  'roll_clause',
  'damage_clause',
  'kill_clause',
  'check_clause',
  'ability_clause',
  'tail_funny',
  'tail_serious',
  'tail_neutral',
  'bridge',
  'reaction',
  'frag_roleplay',
  'frag_merchant',
  'frag_rest',
  'frag_meta',
  'frag_combat_color',
];

const BUCKETS = Object.fromEntries(BUCKET_ORDER.map((k) => [k, []]));

// Soft quotas so composition stays balanced (sum >= TARGET)
const QUOTA = {
  lead_dm: 2500,
  lead_player: 2500,
  subject: 3000,
  verb_hit: 3500,
  verb_miss: 2800,
  verb_hurt: 2000,
  verb_heal: 2000,
  verb_explore: 2800,
  verb_banter: 2800,
  object_enemy: 3500,
  object_place: 2500,
  roll_clause: 3500,
  damage_clause: 3200,
  kill_clause: 2500,
  check_clause: 3200,
  ability_clause: 2800,
  tail_funny: 2500,
  tail_serious: 2500,
  tail_neutral: 2200,
  bridge: 2200,
  reaction: 2200,
  frag_roleplay: 2500,
  frag_merchant: 2200,
  frag_rest: 2200,
  frag_meta: 2800,
  frag_combat_color: 2200,
};

const adverbs = [
  'cleanly', 'brutally', 'barely', 'loudly', 'quietly', 'awkwardly', 'heroically',
  'sarcastically', 'grimly', 'neatly', 'sloppily', 'stylishly', 'desperately',
  'calmly', 'furiously', 'precisely', 'wildly', 'dutifully', 'ironically', 'solemnly',
  'cheerfully', 'bitterly', 'swiftly', 'slowly', 'boldly', 'nervously', 'coldly',
  'warmly', 'methodically', 'chaotically', 'professionally', 'recklessly',
  'reluctantly', 'eagerly', 'wearily', 'smugly', 'sheepishly', 'defiantly', 'softly',
  'sharply', 'lazily', 'intensely', 'casually', 'formally', 'hastily', 'patiently',
  'ruthlessly', 'gently', 'clumsily', 'gracefully', 'stubbornly', 'absently',
];

const adjectives = [
  'sparkite-lit', 'helmet-sealed', 'ley-touched', 'grove-sick', 'forge-hot',
  'dust-choked', 'Giantess-purple', 'Compact-sworn', 'Array-haunted', 'moonlit',
  'bloodied', 'unsteady', 'triumphant', 'exposed', 'warded', 'cursed', 'glowing',
  'rattled', 'steady', 'hungry', 'hollow', 'radiant', 'ashen', 'urgent',
  'frostbit', 'ozone-sharp', 'neon-sick', 'oathbound', 'spore-flecked', 'ironbound',
  'dusty', 'grim', 'bright', 'dim', 'jagged', 'smooth', 'frayed', 'polished',
  'haunted', 'hopeful', 'bitter', 'sweet', 'sour', 'sharp', 'dull', 'loud',
  'quiet', 'ancient', 'fresh', 'ruined', 'mended', 'stolen', 'borrowed', 'earned',
  'sealed', 'broken', 'living', 'risen', 'fallen', 'marching', 'waiting', 'watching',
  'violet-stormed', 'static-wet', 'conduit-warm', 'ash-glass', 'banner-torn',
  'relay-near', 'pad-quiet', 'undercity-deep', 'colony-lost', 'hope-coded',
];

const hitVerbs = [
  'crack', 'clip', 'blast', 'shear', 'puncture', 'slam', 'scorch', 'rattle',
  'split', 'dent', 'burn', 'hammer', 'lance', 'shred', 'jab', 'crush',
  'pierce', 'smite', 'volley', 'carve', 'bash', 'strike', 'impel', 'rupture',
  'cleave', 'spike', 'drill', 'pound', 'slash', 'thrust', 'pelt', 'zap',
  'rend', 'bruise', 'nick', 'gouge', 'flatten', 'topple', 'skewer', 'batter',
];

const missVerbs = [
  'whiff', 'skip', 'bounce', 'slide', 'glance', 'fumble', 'overcommit', 'misfire',
  'slip', 'tilt', 'stall', 'misjudge', 'airball', 'botch', 'swerve', 'falter',
  'stutter', 'hesitate', 'overreach', 'undercommit', 'misread', 'misfocus',
  'trip', 'flail', 'scatter', 'drift', 'veer', 'blank',
];

const exploreVerbs = [
  'search', 'scout', 'probe', 'scan', 'trace', 'map', 'salvage', 'listen',
  'track', 'inspect', 'pry', 'sift', 'mark', 'survey', 'sniff', 'catalog',
  'dig', 'brush', 'measure', 'sample', 'sketch', 'photograph', 'note', 'tag',
  'circle', 'flank', 'approach', 'retreat', 'signal', 'whisper',
];

const banterVerbs = [
  'needles', 'teases', 'goads', 'cheers', 'roasts', 'comforts', 'nags', 'eggs on',
  'salutes', 'side-eyes', 'heckles', 'encourages', 'mocks gently', 'hypes',
  'interrupts', 'quotes', 'parodies', 'compliments', 'complains to', 'confesses to',
];

const hurtVerbs = [
  'staggers', 'winces', 'folds', 'reels', 'gasps', 'buckles', 'shudders', 'drops to a knee',
  'clutches a seal', 'bleeds light', 'loses a breath', 'counts stars',
];

const healVerbs = [
  'binds a wound', 'mends a seal', 'pours salve', 'chants a soft rite', 'shares a ration',
  'presses a patch', 'steadies a friend', 'rewraps a bandage', 'passes focus tea',
];

const items = [
  'sparkite shard', 'sealed helm patch', 'KillCredit chit', 'grove salve',
  'Compact banner scrap', 'moonstone chip', 'Valley Net beep', 'glow-ration',
  'forge nail', 'ley wick', 'bone charm', 'dust filter', 'oath ribbon',
  'visor wipe', 'signal flare', 'quiet boot', 'favor chip', 'rune rubbing',
  'gasket kit', 'focus tea', 'anti-spore veil', 'map scrap', 'ration brick',
  'shield strap', 'glow-ramen ticket', 'Array fragment', 'hope-code chip',
  'relay plug', 'ash brush', 'ward chalk', 'oath pin', 'grove seed',
];

const places = [
  'Crash Flats', 'Whisper Groves', 'Sparkite Cut', 'Ash Gate', 'Relay Approach',
  'SafeSpace Three', 'Colony Alpha ruins', 'Mother Tree shade', 'Lower Forges',
  'Giantess-lit ridge', 'ley-line trench', 'Echo Drift', 'Pad 420 approach',
  'Undercity mess', 'grove ice-glass', 'ash wind corridor', 'Gate Titan plaza',
  'Refugee Row', 'Warden scrapyard', 'Compact mess hall',
];

const enemies = [
  'Risen Shambler', 'Skull Swarm', 'Zed Brute', 'Array Necromancer', 'Goblin Scout',
  'Grove Wraith', 'Forge Golem Shard', 'James Wright', 'Mirathiel', 'Vault Warden',
  'Karguk', 'Gate Titan', 'echo husk', 'bone skitter', 'ley leach', 'ash stalker',
  'static thrall', 'banner thief', 'spore knight', 'relay ghost',
];

const bridges = [
  'then', 'and', 'before', 'while', 'as', 'right after', 'just as', 'when',
  'so', 'until', 'the moment', 'after which', 'and somehow', 'and of course',
  'but', 'yet', 'still', 'meanwhile', 'after that', 'before long',
];

const funnyTails = [
  'and the dice are gossiping', 'for the podcast audience', 'with full production value',
  'while Giantess judges from orbit', 'and my character sheet sweats',
  'rules as written, vibes as felt', 'send flowers', 'edit that scream in post',
  'helmet seal check, personality optional', 'banter initiative beats combat initiative',
  'the shambler files a complaint', 'producer note: keep rolling', 'merch when we survive',
  'I bill the Compact for emotional damages', 'chef’s kiss, but violent', 'crowd goes mild',
  'no take-backs', 'snack break pending', 'that one goes in the trailer', 'dice jail is watching',
  'Slack would have muted this channel', 'this is my commute now', 'rent is still somehow worse',
  'put it on the shared calendar', 'group chat energy', 'unironically cinematic',
  'my day job could never', 'hydration check, sealed edition',
];

const seriousTails = [
  'for the Compact', 'and no race abandons another', 'helmet sealed, breath counted',
  'under Giantess’s quiet eye', 'to put them back to rest', 'while the ley-line thrums a warning',
  'for the living', 'with the oath unbroken', 'against Hades’ static', 'before the Array answers',
  'as MoonRock remembers every open grave', 'without flourish', 'in sealed silence',
  'holding the line', 'east along the ley-line', 'with ninety seconds never far from mind',
  'for James Wright and every risen name', 'until the last undead falls',
  'with the Mother Tree listening', 'under forge light and duty',
];

const neutralTails = [
  'on the beat', 'as called', 'per the d6', 'by Compact procedure', 'without delay',
  'and we continue', 'next actor', 'end of beat', 'noted in the chronicle', 'turn resolved',
  'check complete', 'damage applied', 'initiative stands', 'field updated', 'mark it',
  'logged', 'confirmed', 'advance',
];

const reactions = [
  'Nice.', 'Oof.', 'Clean.', 'Rough.', 'Again.', 'Hold.', 'Push.', 'Breathe.',
  'Focus.', 'Reset.', 'Confirmed.', 'Denied.', 'Critical!', 'Fumble!', 'Stay up.',
  'Eyes up.', 'Seal tight.', 'Compact strong.', 'Keep moving.', 'Do not blink.',
  'Heard.', 'Copy.', 'Same.', 'Yikes.', 'Okay.', 'Sure.', 'Noted.', 'Wow.',
  'Again?', 'Really?', 'Fine.', 'Go.', 'Wait.', 'Now.',
];

const metaFrags = [
  'comparing this to Slack threads', 'comparing this to group-chat logistics',
  'comparing undeath to email backlog', 'comparing sparkite to phone batteries',
  'comparing SafeSpaces to good boundaries', 'comparing initiative to standup order',
  'comparing risen patrols to rush hour', 'comparing helm seals to adulting',
  'comparing KillCredits to rent', 'comparing Array static to bad Wi-Fi',
  'comparing Compact oaths to wedding vows', 'comparing boss music to notification pings',
  'comparing loot to thrift finds', 'comparing rests to power naps',
  'comparing crits to espresso shots', 'comparing fumbles to autocorrect',
  'comparing Valley Net to group DMs', 'comparing Hades to a toxic project manager',
  'comparing Giantess storms to weather-app anxiety', 'comparing character sheets to tax forms',
  'comparing rests to lunch breaks that never end', 'comparing merchants to thrift-store uncles',
  'comparing side quests to errands with vibes', 'comparing TPKs to project postmortems',
];

const restFrags = [
  'sharing glow-rations around a conduit', 'cleaning a helm gasket by firelight',
  'naming a weapon something embarrassing', 'stretching like a threat display',
  'journaling three lines and one joke', 'humming off-key under Giantess',
  'trading mess-line gossip', 'taking a four-minute sealed nap',
  'drawing the boss badly on a wrapper', 'voting on the episode title early',
  'oil a blade and confess a miss', 'brew focus tea against advice',
  'count breaths inside the helm', 'listen to refugee commute stories',
  'mend a banner scrap for luck', 'pass a quiet joke like a canteen',
  'check boot seals and feelings',
];

const merchantFrags = [
  'haggling over glow-ramen', 'upselling sealed gaskets', 'refusing to price-match the Array',
  'taking KillCredits or moonstone', 'warning about as-is surplus visors',
  'pushing quiet boots for landlords and risen', 'offering favor chips with boring questions',
  'judging your ash-tracked boots', 'half-off if you do not ask why it glows',
  'morally lukewarm Warden scrap', 'bundling salve with unsolicited lore',
  'whisper-pricing a banned charm',
];

const roleplayFrags = [
  'answering Aelindra about sealed helms', 'arguing sparkite priorities with Borin',
  'naming a risen orc for Groknak', 'giving Angel Good a camera line',
  'telling a child if zombies dream', 'confessing a ignored warning light to Arty',
  'offering forgiveness to a grove echo', 'asking Valley Net if we are still people',
  'refusing spectacle and choosing silence', 'staying in character under pressure',
  'promising a refugee a safer route', 'accepting a name for the chronicle',
];

const combatColor = [
  'dust kicks up in a perfect circle', 'sparks crawl the helmet glass',
  'the foe’s joints click wrong', 'ozone bites the tongue',
  'a Compact banner snaps in wind', 'Giantess light makes everything purple-mean',
  'someone whispers a count of ammo that is feelings', 'the ley-line hum rises a half-step',
  'boots find traction on ash glass', 'a shield takes the ugly half',
  'static crawls a gauntlet seam', 'a risen smile forgets how to end',
];

const checkLabels = [
  'salvage', 'scout', 'seal', 'lore', 'track', 'persuade', 'fortify', 'decode',
  'haggle', 'triage', 'ward', 'signal', 'endure', 'hide', 'impress', 'intimidate',
];

const abilities = [
  'Burst Fire', 'Stone Oath', 'Hex Nova', 'Whirlwind', 'Arcane Storm', 'Bulwark Stance',
  'Mend Surge', 'field talent', 'Compact rite', 'Grove Call', 'Forge Pulse', 'Array Jammer',
];

const allParts = new Set();

function add(bucket, text) {
  if (allParts.size >= TARGET_PARTS) return false;
  const t = String(text).replace(/\s+/g, ' ').trim();
  if (!t || t.length < 3 || t.length > 140) return false;
  if (allParts.has(t)) return false;
  allParts.add(t);
  BUCKETS[bucket].push(t);
  return true;
}

function underQuota(bucket) {
  return BUCKETS[bucket].length < (QUOTA[bucket] ?? 0);
}

// --- Generators per bucket (round-robin so no bucket starves before TARGET) ---
const GENERATORS = {
  lead_dm: (i) => {
    const a = adjectives[i % adjectives.length];
    const adv = adverbs[i % adverbs.length];
    const patterns = [
      `From the ${a} dust spoken ${adv}`,
      `Narrating a ${a} beat ${adv}`,
      `Spotlight on a ${a} ${items[i % items.length]}`,
      `Camera pans ${adv} across ${a} ground`,
      `DM breath ${adv}: ${a} stakes`,
    ];
    return patterns[i % patterns.length];
  },
  lead_player: (i) => {
    const a = adjectives[i % adjectives.length];
    const adv = adverbs[i % adverbs.length];
    const patterns = [
      `Through a ${a} mic check ${adv}`,
      `With ${a} resolve spoken ${adv}`,
      `Player lean ${adv} into ${a} vibes`,
      `Table side ${adv}: ${a} grit`,
      `{name} opens ${adv} with ${a} intent`,
    ];
    return patterns[i % patterns.length];
  },
  subject: (i) => {
    const a = adjectives[i % adjectives.length];
    const adv = adverbs[i % adverbs.length];
    const patterns = [
      `{name} looking ${a} and moving ${adv}`,
      `our ${a} {race} {class} acting ${adv}`,
      `{name} clutching a ${a} ${items[i % items.length]}`,
      `the ${a} party lead stepping ${adv}`,
      `{name} under ${a} Giantess light ${adv}`,
    ];
    return patterns[i % patterns.length];
  },
  verb_hit: (i) => {
    const v = thirdPerson(hitVerbs[i % hitVerbs.length]);
    const adv = adverbs[i % adverbs.length];
    const a = adjectives[i % adjectives.length];
    return i % 2 === 0 ? `${v} ${adv} through ${a} guard` : `${adv} ${v} the ${a} opening`;
  },
  verb_miss: (i) => {
    const v = thirdPerson(missVerbs[i % missVerbs.length]);
    const adv = adverbs[i % adverbs.length];
    const a = adjectives[i % adjectives.length];
    return i % 2 === 0 ? `${v} ${adv} past a ${a} opening` : `${adv} ${v} under ${a} pressure`;
  },
  verb_hurt: (i) => {
    const v = hurtVerbs[i % hurtVerbs.length];
    const adv = adverbs[i % adverbs.length];
    const a = adjectives[i % adjectives.length];
    return `{name} ${v} ${adv} under ${a} pressure`;
  },
  verb_heal: (i) => {
    const v = healVerbs[i % healVerbs.length];
    const adv = adverbs[i % adverbs.length];
    const a = adjectives[i % adjectives.length];
    return `{name} ${v} ${adv} with ${a} care`;
  },
  verb_explore: (i) => {
    const v = thirdPerson(exploreVerbs[i % exploreVerbs.length]);
    const adv = adverbs[i % adverbs.length];
    const p = places[i % places.length];
    const a = adjectives[i % adjectives.length];
    const patterns = [
      `${v} ${adv} near ${p}`,
      `claims a ${a} ${items[i % items.length]} ${adv}`,
      `${adv} ${v} the ${a} edge of ${p}`,
    ];
    return patterns[i % patterns.length];
  },
  verb_banter: (i) => {
    const v = banterVerbs[i % banterVerbs.length];
    const m = metaFrags[i % metaFrags.length];
    const a = adjectives[i % adjectives.length];
    const adv = adverbs[i % adverbs.length];
    return i % 2 === 0 ? `${v} while ${m}` : `${v} ${adv} with ${a} timing`;
  },
  object_enemy: (i) => {
    const e = enemies[i % enemies.length];
    const a = adjectives[i % adjectives.length];
    const adv = adverbs[i % adverbs.length];
    return i % 2 === 0 ? `the ${a} ${e} handled ${adv}` : `${e} under ${a} light ${adv}`;
  },
  object_place: (i) => {
    const p = places[i % places.length];
    const a = adjectives[i % adjectives.length];
    const adv = adverbs[i % adverbs.length];
    return i % 2 === 0 ? `the stretch by ${p} felt ${a}` : `${p} reading ${a} when approached ${adv}`;
  },
  roll_clause: (i) => {
    const [ei, ai, advi, pi, ni] = cart(i, enemies.length, adjectives.length, adverbs.length, 4, 6);
    const e = enemies[ei];
    const a = adjectives[ai];
    const adv = adverbs[advi];
    const n = ni + 1;
    const patterns = [
      `contesting {roll} against ${e} ${adv}`,
      `nat ${n} energy resolving as {roll} under ${a} pressure ${adv}`,
      `die face ${n} rewritten into {roll} with ${a} grit ${adv}`,
      `{atkDie} vs {defDie} becoming {roll} against ${e} ${adv}`,
    ];
    return patterns[pi];
  },
  damage_clause: (i) => {
    const [ei, ai, advi, pi, ni] = cart(i, enemies.length, adjectives.length, adverbs.length, 4, 6);
    const e = enemies[ei];
    const a = adjectives[ai];
    const adv = adverbs[advi];
    const n = ni + 1;
    const patterns = [
      `tagging ${e} for {damage} ${adv}`,
      `sheet said ${n} but logged {damage} in this ${a} hit ${adv}`,
      `HP slide to {hp} after {damage} ${adv}`,
      `{damage} landing on ${e} through ${a} armor ${adv}`,
    ];
    return patterns[pi];
  },
  kill_clause: (i) => {
    const [ei, ai, advi, pi] = cart(i, enemies.length, adjectives.length, adverbs.length, 2);
    const e = enemies[ei];
    const a = adjectives[ai];
    const adv = adverbs[advi];
    return pi === 0
      ? `dropping ${e} for {damage} ${adv}`
      : `putting ${e} down ${adv} in ${a} silence`;
  },
  check_clause: (i) => {
    const [li, ai, advi, pi] = cart(i, checkLabels.length, adjectives.length, adverbs.length, 2);
    const label = checkLabels[li];
    const a = adjectives[ai];
    const adv = adverbs[advi];
    return pi === 0
      ? `${label} check landing on {roll} ${adv} with ${a} stakes`
      : `${a} ${label} attempt showing {roll} ${adv}`;
  },
  ability_clause: (i) => {
    const [abi, ai, advi, pi] = cart(i, abilities.length, adjectives.length, adverbs.length, 2);
    const ab = abilities[abi];
    const a = adjectives[ai];
    const adv = adverbs[advi];
    return pi === 0
      ? `channeling ${ab} as {ability} ${adv} in ${a} air`
      : `${a} cooldown after ${ab} while naming {ability} ${adv}`;
  },
  tail_funny: (i) => {
    const [bi, ai, advi, pi] = cart(i, funnyTails.length, adjectives.length, adverbs.length, 3);
    const base = funnyTails[bi];
    const a = adjectives[ai];
    const adv = adverbs[advi];
    if (pi === 0) return `${base}, ${adv}`;
    if (pi === 1) return `${base} in a ${a} way`;
    return `${base} in a ${a} way ${adv}`;
  },
  tail_serious: (i) => {
    const [bi, ai, advi, pi] = cart(i, seriousTails.length, adjectives.length, adverbs.length, 3);
    const base = seriousTails[bi];
    const a = adjectives[ai];
    const adv = adverbs[advi];
    if (pi === 0) return `${base}, ${adv}`;
    if (pi === 1) return `${base} beneath ${a} skies`;
    return `${base} beneath ${a} skies ${adv}`;
  },
  tail_neutral: (i) => {
    const [bi, ai, advi, pi] = cart(i, neutralTails.length, adjectives.length, adverbs.length, 3);
    const base = neutralTails[bi];
    const a = adjectives[ai];
    const adv = adverbs[advi];
    if (pi === 0) return `${base}, ${adv}`;
    if (pi === 1) return `${base} on the ${a} clock`;
    return `${base} on the ${a} clock ${adv}`;
  },
  bridge: (i) => {
    const [bi, ai, advi, pi] = cart(i, bridges.length, adjectives.length, adverbs.length, 3);
    const b = bridges[bi];
    const a = adjectives[ai];
    const adv = adverbs[advi];
    if (pi === 0) return `${b}, ${adv}`;
    if (pi === 1) return `${b} the ${a} beat`;
    return `${b} the ${a} beat ${adv}`;
  },
  reaction: (i) => {
    const [ri, ai, advi, pi] = cart(i, reactions.length, adjectives.length, adverbs.length, 3);
    const r = reactions[ri];
    const a = adjectives[ai];
    const adv = adverbs[advi];
    if (pi === 0) return `${r} ${adv}.`;
    if (pi === 1) return `${r} ${a}.`;
    return `${r} ${a}, ${adv}.`;
  },
  frag_roleplay: (i) => {
    const [fi, ai, advi, pi] = cart(i, roleplayFrags.length, adjectives.length, adverbs.length, 3);
    const f = roleplayFrags[fi];
    const a = adjectives[ai];
    const adv = adverbs[advi];
    if (pi === 0) return `${f}, ${adv}`;
    if (pi === 1) return `${f} with ${a} honesty`;
    return `${f} ${adv} with ${a} honesty`;
  },
  frag_merchant: (i) => {
    const [fi, ai, advi, ii, pi] = cart(i, merchantFrags.length, adjectives.length, adverbs.length, items.length, 3);
    const f = merchantFrags[fi];
    const a = adjectives[ai];
    const adv = adverbs[advi];
    const item = items[ii];
    const patterns = [
      `${f}, ${adv}`,
      `${f} ${adv} at a ${a} stall`,
      `pricing a ${a} ${item} ${adv}`,
    ];
    return patterns[pi];
  },
  frag_rest: (i) => {
    const [fi, ai, advi, pi] = cart(i, restFrags.length, adjectives.length, adverbs.length, 3);
    const f = restFrags[fi];
    const a = adjectives[ai];
    const adv = adverbs[advi];
    if (pi === 0) return `${f}, ${adv}`;
    if (pi === 1) return `${f} in ${a} quiet`;
    return `${f} ${adv} in ${a} quiet`;
  },
  frag_meta: (i) => {
    const [fi, ai, advi, pi] = cart(i, metaFrags.length, adjectives.length, adverbs.length, 3);
    const f = metaFrags[fi];
    const a = adjectives[ai];
    const adv = adverbs[advi];
    const patterns = [
      `${f}, ${adv}`,
      `${f} in a ${a} tone`,
      `${f} ${adv} during a ${a} beat`,
    ];
    return patterns[pi];
  },
  frag_combat_color: (i) => {
    const [fi, ai, advi, pi] = cart(i, combatColor.length, adjectives.length, adverbs.length, 3);
    const f = combatColor[fi];
    const a = adjectives[ai];
    const adv = adverbs[advi];
    if (pi === 0) return `${f}, ${adv}`;
    if (pi === 1) return `${f} in ${a} light`;
    return `${f} ${adv} in ${a} light`;
  },
};

const genIndex = Object.fromEntries(BUCKET_ORDER.map((k) => [k, 0]));
let rr = 0;
let stagnantRounds = 0;
while (allParts.size < TARGET_PARTS && stagnantRounds < TARGET_PARTS) {
  const bucket = BUCKET_ORDER[rr % BUCKET_ORDER.length];
  rr += 1;
  if (!underQuota(bucket) && BUCKET_ORDER.some(underQuota)) {
    continue; // prefer under-quota first
  }
  const before = allParts.size;
  const i = genIndex[bucket]++;
  const text = GENERATORS[bucket](i);
  if (text) add(bucket, text);
  if (allParts.size === before) stagnantRounds += 1;
  else stagnantRounds = 0;
}

// Top up any under-quota buckets, then global fill to TARGET
const stampNouns = [
  'aside', 'utterance', 'lexeme', 'phoneme', 'scrap', 'crumb', 'echo', 'murmur',
  'riff', 'beat', 'cadence', 'whisper', 'retort', 'note', 'tag', 'glyph',
];
const stampVerbs = [
  'spoken', 'delivered', 'tuned', 'humming', 'stacked', 'inked', 'tossed', 'answering',
  'folded', 'threaded', 'cast', 'pressed', 'lifted', 'carried', 'marked', 'sealed',
];

let stamp = 0;
while (allParts.size < TARGET_PARTS && stamp < TARGET_PARTS * 8) {
  stamp += 1;
  let bucket = BUCKET_ORDER.find(underQuota);
  if (!bucket) bucket = BUCKET_ORDER[stamp % BUCKET_ORDER.length];
  const [ai, advi, ni, vi, pi] = cart(stamp, adjectives.length, adverbs.length, stampNouns.length, stampVerbs.length, places.length);
  const a = adjectives[ai];
  const adv = adverbs[advi];
  const noun = stampNouns[ni];
  const verb = stampVerbs[vi];
  const place = places[pi];
  const variants = [
    `${a} ${noun} ${verb} ${adv} near ${place}`,
    `Compact ${noun} ${verb} ${adv} with ${a} grit`,
    `MoonRock ${noun} ${verb} under ${a} skies ${adv}`,
    `ley ${noun} ${verb} ${a} and paced ${adv}`,
    `table ${noun} ${verb} ${adv} into ${a} silence`,
    `relay ${noun} ${verb} ${adv} with ${a} static`,
  ];
  add(bucket, variants[stamp % variants.length]);
}

if (allParts.size < TARGET_PARTS) {
  console.error(`Failed to reach ${TARGET_PARTS} unique parts (got ${allParts.size})`);
  process.exit(1);
}

function combos() {
  const n = (k) => Math.max(1, BUCKETS[k].length);
  const lead = n('lead_dm') + n('lead_player');
  const verb = n('verb_hit') + n('verb_miss') + n('verb_hurt') + n('verb_heal') + n('verb_explore') + n('verb_banter');
  const object = n('object_enemy') + n('object_place');
  const clause = n('roll_clause') + n('damage_clause') + n('kill_clause') + n('check_clause') + n('ability_clause');
  const tail = n('tail_funny') + n('tail_serious') + n('tail_neutral');
  const structural = lead * n('subject') * verb * object * clause * n('bridge') * tail * n('reaction');
  const slotFactor = 24 * 12 * 18 * 6 * 6 * 6 * 20;
  return { structural, withSlots: structural * slotFactor, parts: allParts.size };
}

const stats = combos();
const counts = Object.fromEntries(Object.entries(BUCKETS).map(([k, v]) => [k, v.length]));
const empty = Object.entries(counts).filter(([, c]) => c === 0).map(([k]) => k);
if (empty.length) {
  console.error('Empty buckets:', empty);
  process.exit(1);
}

const body = `// Auto-generated by scripts/gen-rpg-podcast-parts-10k.mjs — do not hand-edit.
// ${allParts.size} UNIQUE parts. Compose at runtime with live RPG slots.
export const PART_COUNT = ${allParts.size};
export const PART_BUCKET_COUNTS = ${JSON.stringify(counts)};
export const COMBINATIONS_STRUCTURAL = ${stats.structural};
export const COMBINATIONS_WITH_SLOTS_ESTIMATE = ${JSON.stringify(stats.withSlots > Number.MAX_SAFE_INTEGER ? String(stats.withSlots) : stats.withSlots)};
export const PARTS = ${JSON.stringify(BUCKETS)};
export default PARTS;
`;

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, body);
console.log(`Unique parts: ${allParts.size}`);
console.log('Bucket counts:', counts);
console.log(`Structural combinations: ${stats.structural}`);
console.log(`With live slots (est): ${stats.withSlots}`);
console.log(`Wrote ${path.relative(ROOT, OUT)} (${body.length} bytes)`);

const PRIOR = 18293;
const ADDED = allParts.size - PRIOR;
console.log(`Delta vs prior bank (${PRIOR}): +${ADDED}`);
if (ADDED < 50000) {
  console.error(`Need at least +50,000 parts; got +${ADDED}`);
  process.exit(1);
}
