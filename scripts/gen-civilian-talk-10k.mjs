#!/usr/bin/env node
// GraveGain 3dD — civilian talk generator (staging: scripts/civ-talk-staging/).
// Reads a-personas.json, b-topics.json, c-openers.json, d-replies.json and emits
// EXACTLY 10000 unique civilian talk lines to games/_stream/gravegain3dD/civilian-talk-10k.js.
// Voice: short punchy Neo-DC street slang matching games/gravegain3dD/npc-lines.js;
// single-banner lines consumed by the talk flow in main.js (tryTalkPedestrian).
// Balance: persona cycles of 12 shuffled per block, topic = (i*7+floor(i/36))%24,
// gtype cycles of 6 shuffled per block, frame random within gtype, slots B1 != B2.
// Deterministic: mulberry32 seeded 0x2847. process.exit(1) unless all gates pass.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const STAGING = path.join(ROOT, 'scripts', 'civ-talk-staging');
const OUT = path.join(ROOT, 'games', 'gravegain3dD', 'civilian-talk-10k.js');

const SEED = 0x2847;
const COUNT = 10000;
const RESAMPLES = 60;

// --- Deterministic PRNG (mulberry32). All shuffles and picks flow through this.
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
function shuffledCycle(n) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// --- Load the four banks.
const personas = JSON.parse(fs.readFileSync(path.join(STAGING, 'a-personas.json'), 'utf8')).personas;
const topics = JSON.parse(fs.readFileSync(path.join(STAGING, 'b-topics.json'), 'utf8')).topics;
const frames = JSON.parse(fs.readFileSync(path.join(STAGING, 'c-openers.json'), 'utf8')).frames;
const replies = JSON.parse(fs.readFileSync(path.join(STAGING, 'd-replies.json'), 'utf8'));
const lexicon = replies.lexicon;

if (personas.length !== 12) throw new Error(`expected 12 personas, got ${personas.length}`);
if (topics.length !== 24) throw new Error(`expected 24 topics, got ${topics.length}`);

const gtypes = [...new Set(frames.map((f) => f.gtype))];
if (gtypes.length !== 6) throw new Error(`expected 6 gtypes, got ${gtypes.length}`);
const framesByGtype = new Map(gtypes.map((g) => [g, frames.filter((f) => f.gtype === g)]));

// --- Slot + token fill. Every {TOKEN} in any bank template is covered, so no
// --- token survives in emitted text (verified for all entries before writing).
function drawSlots(persona, topic) {
  const b1 = pick(topic.beats);
  let b2 = pick(topic.beats);
  let guard = 0;
  while (b2 === b1 && guard++ < 10) b2 = pick(topic.beats);
  if (b2 === b1) b2 = topic.beats[(topic.beats.indexOf(b1) + 1) % topic.beats.length];
  return {
    OP: pick(persona.openers),
    AS: pick(persona.asides),
    CL: pick(persona.closers),
    SL: persona.slang,
    LEAD: rand() < 0.5 ? persona.yesLead : persona.noLead,
    B1: b1,
    B2: b2,
    H: pick(topic.hooks),
    TOPIC: topic.label,
    IN: pick(lexicon.intensifiers),
    CN: pick(lexicon.connectors),
  };
}

function fillTemplate(template, slots) {
  return template.replace(/\{([A-Za-z0-9_]+)\}/g, (m, key) => (slots[key] !== undefined ? slots[key] : m));
}

function makeCandidate(persona, topic, gtype) {
  const frame = pick(framesByGtype.get(gtype));
  const slots = drawSlots(persona, topic);
  return { text: fillTemplate(frame.template, slots), hook: slots.H };
}

// --- Emit EXACTLY COUNT entries. Persona/topic/gtype stay fixed per i (balance);
// --- collisions resample only frame + slots, up to RESAMPLES tries.
const seen = new Set();
const entries = [];
const perPersona = Object.fromEntries(personas.map((p) => [p.id, 0]));
const perTopic = Object.fromEntries(topics.map((t) => [t.id, 0]));
const perGtype = Object.fromEntries(gtypes.map((g) => [g, 0]));

let personaCycle = [];
let gtypeCycle = [];
for (let i = 0; i < COUNT; i += 1) {
  if (personaCycle.length === 0) personaCycle = shuffledCycle(personas.length);
  if (gtypeCycle.length === 0) gtypeCycle = shuffledCycle(gtypes.length);
  const persona = personas[personaCycle.pop()];
  const topic = topics[(i * 7 + Math.floor(i / 36)) % topics.length];
  const gtype = gtypes[gtypeCycle.pop()];

  let text = null;
  let hook = null;
  for (let attempt = 0; attempt < RESAMPLES; attempt += 1) {
    const cand = makeCandidate(persona, topic, gtype);
    if (!seen.has(cand.text)) {
      text = cand.text;
      hook = cand.hook;
      break;
    }
  }
  if (text === null) {
    console.error(`FAIL: no unique text after ${RESAMPLES} resamples at i=${i}`);
    process.exit(1);
  }
  seen.add(text);
  entries.push({
    id: `ct-${String(i + 1).padStart(5, '0')}`,
    persona: persona.id,
    topic: topic.id,
    gtype,
    hook,
    text,
  });
  perPersona[persona.id] += 1;
  perTopic[topic.id] += 1;
  perGtype[gtype] += 1;
}

// --- Gates.
const leftoverTokens = entries.filter((e) => /\{[A-Za-z0-9_]+\}/.test(e.text));
const gates = {
  countIs10000: entries.length === 10000,
  allTextsUnique: seen.size === COUNT,
  noTokensLeft: leftoverTokens.length === 0,
  everyPersonaGte700: Object.values(perPersona).every((c) => c >= 700),
  everyTopicGte350: Object.values(perTopic).every((c) => c >= 350),
  everyGtypeGte1500: Object.values(perGtype).every((c) => c >= 1500),
};

console.log(`count=${entries.length} unique=${seen.size}`);
console.log(`perPersona: ${Object.entries(perPersona).map(([k, v]) => `${k}=${v}`).join(' ')}`);
console.log(`perTopic: ${Object.entries(perTopic).map(([k, v]) => `${k}=${v}`).join(' ')}`);
console.log(`perGtype: ${Object.entries(perGtype).map(([k, v]) => `${k}=${v}`).join(' ')}`);
console.log(`gates: ${JSON.stringify(gates)}`);
if (leftoverTokens.length > 0) {
  console.error(`FAIL: ${leftoverTokens.length} entries keep unfilled tokens, e.g. ${leftoverTokens[0].id}`);
}

if (!Object.values(gates).every(Boolean)) {
  console.error('FAIL: civilian-talk gates did not pass.');
  process.exit(1);
}

// --- Write the game data module (one entry per line to keep the diff sane).
const header = [
  '// GraveGain 3dD — generated civilian talk bank: 10000 unique balanced lines.',
  '// Generated by scripts/gen-civilian-talk-10k.mjs (mulberry32 seed 0x2847) — do not hand-edit.',
  '// Balance: 12 personas shuffled per block (~833 each), 24 topics via (i*7+floor(i/36))%24,',
  '// 6 grammar types shuffled per block (~1666 each). Entry: {id,persona,topic,gtype,hook,text}.',
  '',
].join('\n');
const body = `export const CIVILIAN_TALK_10K = [\n${entries.map((e) => `  ${JSON.stringify(e)}`).join(',\n')}\n];\n`;
const meta = `export const CIVILIAN_TALK_META = ${JSON.stringify(
  { count: entries.length, seed: SEED, perPersona, perTopic, perGtype },
  null,
  2,
)};\n`;
fs.writeFileSync(OUT, header + body + meta);
console.log(`wrote ${OUT} (${entries.length} entries)`);
