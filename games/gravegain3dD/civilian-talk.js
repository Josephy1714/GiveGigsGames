// GraveGain 3dD — civilian-talk engine (talk flow for tryTalkPedestrian).
//
// Interface:
//   Entry: { id, persona, topic, gtype, hook, text }
//     - `persona` / `topic` are bank ids into PERSONAS / TOPICS.
//   pickOpener(seenIds, personaId, topicIdOrNull) -> Entry
//   createTalkSession(entryId) -> { entryId, depth, path }
//   replyTo(session, seenIds, agreed) -> { replyText, nextEntryId|null, done, session, emotion?, reason? }
//     Prefers the 10k yes/no emotion bank (CIVILIAN_TALK_YESNO_10K); falls back to
//     YES_FRAMES / NO_FRAMES templates when needed.
//
// Pure logic: DOM-free, no side effects on import.
import { PERSONAS, TOPICS, YES_FRAMES, NO_FRAMES } from './civilian-talk-bank.js';
import * as BANK from './civilian-talk-bank.js';
import { CIVILIAN_TALK_10K } from '../_stream/gravegain3dD/civilian-talk-10k.js';
import { CIVILIAN_TALK_YESNO_10K } from '../_stream/gravegain3dD/civilian-talk-yesno-10k.js';

const CONNECTORS = BANK.CONNECTORS || (BANK.LEXICON && BANK.LEXICON.connectors) || [];
const INTENSIFIERS = BANK.INTENSIFIERS || (BANK.LEXICON && BANK.LEXICON.intensifiers) || [];

const ENTRIES = CIVILIAN_TALK_10K;
const YESNO = CIVILIAN_TALK_YESNO_10K;

const YES_BY_PERSONA = new Map();
const NO_BY_PERSONA = new Map();
for (const row of YESNO) {
  const map = row.side === 'yes' ? YES_BY_PERSONA : NO_BY_PERSONA;
  if (!map.has(row.persona)) map.set(row.persona, []);
  map.get(row.persona).push(row);
}

function numId(entry) {
  const n = parseInt(String(entry && entry.id).replace(/[^0-9]/g, ''), 10);
  return Number.isFinite(n) ? n : 0;
}

function isSeen(seenIds, id) {
  if (!seenIds) return false;
  if (typeof seenIds.has === 'function') return seenIds.has(id);
  if (Array.isArray(seenIds)) return seenIds.includes(id);
  return false;
}

function personaIndex(personaId) {
  const i = PERSONAS.findIndex((p) => p.id === personaId);
  return i < 0 ? 0 : i;
}

function topicIndex(topicId) {
  const i = TOPICS.findIndex((t) => t.id === topicId);
  return i < 0 ? 0 : i;
}

function findPersona(id) {
  const p = PERSONAS.find((p) => p.id === id);
  return p || PERSONAS[0];
}

function findTopic(id) {
  const t = TOPICS.find((t) => t.id === id);
  return t || TOPICS[0];
}

function findEntry(id) {
  const e = ENTRIES.find((e) => e.id === id);
  return e || ENTRIES[0];
}

function fillFrame(frame, entry, persona, topic, agreed, connectors = CONNECTORS, intensifiers = INTENSIFIERS) {
  const beats = topic.beats && topic.beats.length ? topic.beats : [''];
  const asides = persona.asides && persona.asides.length ? persona.asides : [''];
  const closers = persona.closers && persona.closers.length ? persona.closers : [''];
  const openers = persona.openers && persona.openers.length ? persona.openers : [''];
  const id = numId(entry);
  const pick = (arr) => arr[id % arr.length];
  return frame
    .replaceAll('{LEAD}', agreed ? persona.yesLead : persona.noLead)
    .replaceAll('{H}', entry.hook)
    .replaceAll('{TOPIC}', topic.label)
    .replaceAll('{CN}', connectors.length ? connectors[id % connectors.length] : '')
    .replaceAll('{IN}', intensifiers.length ? intensifiers[id % intensifiers.length] : '')
    .replaceAll('{SL}', persona.slang || '')
    .replaceAll('{OP}', pick(openers))
    .replaceAll('{B1}', beats[id % beats.length])
    .replaceAll('{B2}', beats[(id + 1) % beats.length])
    .replaceAll('{AS}', pick(asides))
    .replaceAll('{CL}', pick(closers));
}

function pickYesNoRow(agreed, personaId, entry, seenIds) {
  const pool = (agreed ? YES_BY_PERSONA : NO_BY_PERSONA).get(personaId)
    || (agreed ? YES_BY_PERSONA : NO_BY_PERSONA).get(PERSONAS[0].id)
    || [];
  if (!pool.length) return null;
  const id = numId(entry);
  // Prefer same-topic rows, then any unseen, then deterministic wrap.
  const sameTopic = pool.filter((r) => r.topic === entry.topic && !isSeen(seenIds, r.id));
  if (sameTopic.length) return sameTopic[id % sameTopic.length];
  const fresh = pool.filter((r) => !isSeen(seenIds, r.id));
  if (fresh.length) return fresh[id % fresh.length];
  return pool[id % pool.length];
}

export function pickOpener(seenIds, personaId, topicIdOrNull) {
  const pool = ENTRIES.filter((e) => e.persona === personaId);
  if (topicIdOrNull) {
    const exact = pool.filter((e) => e.topic === topicIdOrNull && !isSeen(seenIds, e.id));
    if (exact.length) return exact[0];
  } else {
    const fresh = pool.filter((e) => !isSeen(seenIds, e.id));
    if (fresh.length) return fresh[0];
  }
  const relaxed = pool.filter((e) => !isSeen(seenIds, e.id));
  if (relaxed.length) return relaxed[0];
  return ENTRIES[personaIndex(personaId) % ENTRIES.length];
}

export function createTalkSession(entryId) {
  return { entryId, depth: 0, path: [entryId] };
}

export function replyTo(session, seenIds, agreed) {
  const entry = findEntry(session.entryId);
  const persona = findPersona(entry.persona);
  const topic = findTopic(entry.topic);

  const yn = pickYesNoRow(agreed, entry.persona, entry, seenIds);
  let replyText;
  let emotion = null;
  let reason = null;
  let replyId = null;
  if (yn) {
    // Stitch the live opener hook into the prebuilt spicy reply so the
    // conversation still references what the civilian just said.
    replyText = yn.text.includes(yn.hook)
      ? yn.text.split(yn.hook).join(entry.hook)
      : yn.text;
    emotion = yn.emotion;
    reason = yn.reason;
    replyId = yn.id;
  } else {
    const frames = agreed ? YES_FRAMES : NO_FRAMES;
    const frame = frames[numId(entry) % frames.length];
    replyText = fillFrame(frame, entry, persona, topic, agreed);
  }

  if (session.depth >= 2) {
    return { replyText, nextEntryId: null, done: true, session, emotion, reason, replyId };
  }

  let next = null;
  if (agreed) {
    next = ENTRIES.find(
      (e) =>
        e.persona === entry.persona &&
        e.topic === entry.topic &&
        !isSeen(seenIds, e.id) &&
        !session.path.includes(e.id)
    ) || null;
  } else {
    const contrast = TOPICS[(topicIndex(entry.topic) + 12) % TOPICS.length];
    next = ENTRIES.find(
      (e) =>
        e.persona === entry.persona &&
        e.topic === contrast.id &&
        !isSeen(seenIds, e.id) &&
        !session.path.includes(e.id)
    ) || null;
  }

  if (!next) {
    const advanced = { entryId: session.entryId, depth: session.depth + 1, path: session.path.slice() };
    return { replyText, nextEntryId: null, done: true, session: advanced, emotion, reason, replyId };
  }

  const advanced = {
    entryId: next.id,
    depth: session.depth + 1,
    path: session.path.concat([next.id]),
  };
  return { replyText, nextEntryId: next.id, done: false, session: advanced, emotion, reason, replyId };
}
