/**
 * Compose podcast sentences from 70k+ unique parts + live RPG slots.
 * Slots: {name} {enemy} {damage} {roll} {hp} {place} {class} {race} {item} {ability} {atkDie} {defDie}
 */
import {
  PARTS,
  PART_COUNT,
  COMBINATIONS_STRUCTURAL,
  COMBINATIONS_WITH_SLOTS_ESTIMATE,
} from './phrase-parts.js';

const SLOT_RE = /\{(name|enemy|damage|roll|hp|place|class|race|item|ability|atkDie|defDie)\}/g;

function pick(arr, rng) {
  if (!arr?.length) return '';
  return arr[Math.floor(rng() * arr.length)];
}

function fill(template, ctx) {
  return String(template).replace(SLOT_RE, (_, key) => {
    const v = ctx[key];
    return v === undefined || v === null ? '' : String(v);
  }).replace(/\s+/g, ' ').trim();
}

function toneTail(tone) {
  if (tone === 'funny') return 'tail_funny';
  if (tone === 'serious') return 'tail_serious';
  return 'tail_neutral';
}

function verbBucket(kind) {
  switch (kind) {
    case 'hit':
    case 'kill':
    case 'ability_attack':
      return 'verb_hit';
    case 'miss':
      return 'verb_miss';
    case 'damage':
    case 'hurt':
      return 'verb_hurt';
    case 'heal':
    case 'rest':
      return 'verb_heal';
    case 'banter':
    case 'aside':
    case 'intro':
    case 'roleplay':
    case 'merchant':
      return 'verb_banter';
    case 'explore':
    case 'scene':
    case 'loot':
    case 'check':
      return 'verb_explore';
    default:
      return 'verb_hit';
  }
}

function clauseBucket(kind) {
  switch (kind) {
    case 'roll':
    case 'initiative':
      return 'roll_clause';
    case 'hit':
    case 'damage':
    case 'hurt':
      return 'damage_clause';
    case 'kill':
      return 'kill_clause';
    case 'check':
      return 'check_clause';
    case 'ability':
    case 'ability_attack':
    case 'heal':
    case 'guard':
      return 'ability_clause';
    default:
      return 'roll_clause';
  }
}

function objectBucket(kind) {
  if (kind === 'explore' || kind === 'scene' || kind === 'loot' || kind === 'cliff') return 'object_place';
  return 'object_enemy';
}

function activityFragBucket(kind) {
  switch (kind) {
    case 'roleplay':
      return 'frag_roleplay';
    case 'merchant':
      return 'frag_merchant';
    case 'rest':
      return 'frag_rest';
    case 'banter':
    case 'aside':
    case 'intro':
      return 'frag_meta';
    default:
      return 'frag_combat_color';
  }
}

/**
 * Build one unique-feeling sentence for a dialogue event.
 * @param {object} opts
 * @param {'dm'|'player'} opts.role
 * @param {'funny'|'serious'|'neutral'} opts.tone
 * @param {string} opts.kind
 * @param {object} opts.ctx slot values from the live rules engine
 * @param {function} opts.rng
 */
export function composeSentence({ role = 'dm', tone = 'neutral', kind = 'hit', ctx = {}, rng = Math.random }) {
  const norm = normalizeCtx(ctx);
  // Scripted podcast beats: speak the authored hook/prompt, with a light part garnish.
  const scripted = ['roleplay', 'banter', 'merchant', 'rest', 'aside', 'intro', 'scene', 'cliff', 'victory', 'defeat'];
  if (scripted.includes(kind) && ctx.item && String(ctx.item).trim().length > 12) {
    const activityFrag = pick(PARTS[activityFragBucket(kind)], rng);
    const garnish = [
      activityFrag,
      pick(PARTS[toneTail(tone)], rng),
      pick(PARTS.reaction, rng),
    ].filter(Boolean).join(' ');
    let text = String(ctx.item).trim();
    if (norm.name && !text.includes(norm.name) && (kind === 'roleplay' || kind === 'banter' || kind === 'rest')) {
      text = `${norm.name}: ${text}`;
    }
    if (kind === 'merchant' && norm.enemy && !text.includes(norm.enemy)) {
      text = `${norm.enemy} — ${text}`;
    }
    if (garnish && rng() < 0.55) text = `${text} ${fill(garnish, norm)}`;
    text = text.replace(/\s+/g, ' ').trim();
    if (!/[.!?]$/.test(text)) text += '.';
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  const leadBucket = role === 'player' ? 'lead_player' : 'lead_dm';
  const parts = [
    pick(PARTS[leadBucket], rng),
    pick(PARTS.subject, rng),
    pick(PARTS[verbBucket(kind)], rng),
    pick(PARTS[objectBucket(kind)], rng),
    pick(PARTS[clauseBucket(kind)], rng),
    pick(PARTS.bridge, rng),
    pick(PARTS[toneTail(tone)], rng),
    pick(PARTS.reaction, rng),
  ].filter(Boolean);
  // Occasional combat color from the expanded fragment bank
  if ((kind === 'hit' || kind === 'kill' || kind === 'miss' || kind === 'hurt') && rng() < 0.35) {
    parts.splice(3, 0, pick(PARTS.frag_combat_color, rng));
  }

  const raw = parts.join(' ');
  let text = fill(raw, norm);
  // Ensure critical live facts appear even if random parts omitted them.
  text = ensureFacts(text, kind, norm, tone);
  // Normalize punctuation / casing lightly
  text = text.replace(/\s+([,.!])/g, '$1').replace(/\s+/g, ' ').trim();
  if (!/[.!?]$/.test(text)) text += '.';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function normalizeCtx(ctx) {
  return {
    name: ctx.name || ctx.attackerName || ctx.actorName || 'Adventurer',
    enemy: ctx.enemy || ctx.defenderName || ctx.targetName || 'foe',
    damage: ctx.damage ?? ctx.hpLost ?? ctx.healed ?? 0,
    roll: ctx.roll ?? ctx.atkDie ?? ctx.die ?? ctx.total ?? 0,
    hp: ctx.hp ?? ctx.defenderHp ?? 0,
    place: ctx.place || 'the ley-line',
    class: ctx.className || ctx.class || 'Compact Warrior',
    race: ctx.raceName || ctx.race || 'Human',
    item: ctx.item || 'sparkite shard',
    ability: ctx.abilityName || ctx.ability || 'field talent',
    atkDie: ctx.atkDie ?? ctx.die ?? ctx.roll ?? 0,
    defDie: ctx.defDie ?? 0,
  };
}

function ensureFacts(text, kind, ctx, tone) {
  const bits = [];
  const has = (s) => text.includes(String(s));
  if (ctx.name && !has(ctx.name)) bits.push(ctx.name);
  if ((kind === 'hit' || kind === 'kill' || kind === 'damage' || kind === 'ability_attack') && ctx.enemy && !has(ctx.enemy)) {
    bits.push(ctx.enemy);
  }
  if ((kind === 'hit' || kind === 'kill' || kind === 'damage' || kind === 'hurt' || kind === 'ability_attack') && Number(ctx.damage) > 0 && !has(String(ctx.damage))) {
    bits.push(`${ctx.damage} damage`);
  }
  if ((kind === 'roll' || kind === 'miss' || kind === 'hit' || kind === 'check' || kind === 'initiative') && Number(ctx.roll) > 0 && !has(String(ctx.roll))) {
    bits.push(`rolled ${ctx.roll}`);
  }
  // Activity beats: keep the authored hook/prompt audible even if parts wander.
  if ((kind === 'roleplay' || kind === 'banter' || kind === 'merchant' || kind === 'rest') && ctx.item) {
    const snippet = String(ctx.item);
    if (snippet && !text.includes(snippet.slice(0, Math.min(24, snippet.length)))) {
      bits.push(snippet);
    }
  }
  if (kind === 'merchant' && ctx.enemy && !has(ctx.enemy)) bits.push(ctx.enemy);
  if (kind === 'roleplay' && ctx.enemy && !has(ctx.enemy)) bits.push(ctx.enemy);
  if (!bits.length) return text;
  const joiner = tone === 'funny' ? ' — yeah, ' : tone === 'serious' ? ' — ' : ': ';
  return `${text}${joiner}${bits.join(', ')}`;
}

/** Prefetch helper: compose N candidate lines for a kind without repeating exact strings. */
export function composeBatch(count, opts) {
  const seen = new Set();
  const out = [];
  let guard = 0;
  while (out.length < count && guard < count * 30) {
    guard += 1;
    const line = composeSentence(opts);
    if (seen.has(line)) continue;
    seen.add(line);
    out.push(line);
  }
  return out;
}

export function phraseStats() {
  return {
    partCount: PART_COUNT,
    structuralCombinations: COMBINATIONS_STRUCTURAL,
    withSlotsEstimate: COMBINATIONS_WITH_SLOTS_ESTIMATE,
    buckets: Object.fromEntries(Object.entries(PARTS).map(([k, v]) => [k, v.length])),
  };
}

export { PART_COUNT, COMBINATIONS_STRUCTURAL, COMBINATIONS_WITH_SLOTS_ESTIMATE };
