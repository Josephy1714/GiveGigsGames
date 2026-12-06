/**
 * Infinite Creation — freeform material combining + recipe learning.
 *
 * Players dump found parts onto a craft surface. The engine scores tag/trait
 * reactions (not a closed recipe list). Successful experiments unlock a
 * remembered recipe the survivor can repeat faster next time.
 */

import { ITEM_DEFS, defOf } from './materials.js';

/** Soft knowledge the player has discovered (persisted). */
export function createCreationMemory() {
  return {
    /** recipeId → { timesCrafted, firstDay, notes } */
    learned: {},
    /** Failed combo signatures → attempt count (hints after repeats) */
    failedAttempts: {},
    experiments: 0,
    discoveries: 0,
  };
}

function tagsOf(defId) {
  return new Set(defOf(defId)?.tags || []);
}

function traitsOf(defId) {
  return defOf(defId)?.traits || {};
}

function has(set, ...ids) {
  return ids.some((id) => set.has(id));
}

function findPart(parts, pred) {
  return parts.find((p) => pred(tagsOf(p.defId), traitsOf(p.defId), p));
}

function consumeSignature(parts) {
  return parts
    .map((p) => p.defId)
    .sort()
    .join('+');
}

/**
 * Reaction catalog: each rule is a pattern matcher returning a candidate
 * product. Multiple rules may match; highest score wins. This is intentionally
 * open — new materials automatically participate via tags.
 */
const REACTIONS = [
  {
    id: 'nailed_plank',
    label: 'Nailed Plank',
    product: 'nailed_plank',
    skill: 'carpentry',
    noiseDb: 42,
    timeSec: 8,
    match(parts, tools) {
      const wood = findPart(parts, (t) => t.has('plankish') || (t.has('wood') && t.has('structural')));
      const nails = findPart(parts, (t) => t.has('fastener'));
      if (!wood || !nails || parts.length > 3) return null;
      const hammerBonus = tools.some((t) => tagsOf(t).has('fastener_tool')) ? 25 : 0;
      return {
        score: 60 + hammerBonus,
        consume: [wood.instanceId, nails.instanceId],
        hint: hammerBonus ? 'Hammer seats the nails cleanly.' : 'You can drive nails by hand — slower, noisier.',
        qualityMod: hammerBonus ? 1.1 : 0.85,
      };
    },
  },
  {
    id: 'boarded_window',
    label: 'Window Board Kit',
    product: 'boarded_window_kit',
    skill: 'carpentry',
    noiseDb: 48,
    timeSec: 14,
    match(parts, tools) {
      const woods = parts.filter((p) => tagsOf(p.defId).has('plankish') || tagsOf(p.defId).has('structural'));
      const fasteners = parts.filter((p) => tagsOf(p.defId).has('fastener'));
      if (woods.length < 1 || fasteners.length < 1) return null;
      if (woods.length + fasteners.length < 2) return null;
      const hammerBonus = tools.some((t) => tagsOf(t).has('fastener_tool')) ? 20 : 0;
      return {
        score: 55 + woods.length * 8 + hammerBonus,
        consume: [...woods, ...fasteners].slice(0, 4).map((p) => p.instanceId),
        hint: 'Board a window or reinforce a doorframe.',
        qualityMod: 1,
      };
    },
  },
  {
    id: 'scrap_barricade',
    label: 'Scrap Barricade Panel',
    product: 'scrap_barricade',
    skill: 'carpentry',
    noiseDb: 55,
    timeSec: 22,
    match(parts, tools) {
      const structural = parts.filter((p) => tagsOf(p.defId).has('structural'));
      const fasteners = parts.filter((p) => tagsOf(p.defId).has('fastener') || tagsOf(p.defId).has('binding'));
      if (structural.length < 2 || fasteners.length < 1) return null;
      const toolBonus = tools.some((t) => has(tagsOf(t), 'fastener_tool', 'pry')) ? 15 : 0;
      return {
        score: 50 + structural.length * 10 + toolBonus,
        consume: [...structural.slice(0, 3), ...fasteners.slice(0, 2)].map((p) => p.instanceId),
        hint: 'Heavy panel — place as Tier-1 fortification.',
        qualityMod: 1,
      };
    },
  },
  {
    id: 'spiked_club',
    label: 'Spiked Club',
    product: 'club_spiked',
    skill: 'carpentry',
    noiseDb: 40,
    timeSec: 12,
    match(parts) {
      const wood = findPart(parts, (t) => t.has('wood') && (t.has('structural') || t.has('shaft')));
      const nails = findPart(parts, (t) => t.has('fastener'));
      if (!wood || !nails) return null;
      // Prefer when only 2 parts (vs nailed plank which also matches)
      return {
        score: parts.length === 2 && tagsOf(wood.defId).has('shaft') ? 70 : 45,
        consume: [wood.instanceId, nails.instanceId],
        hint: 'A brutal close-range stick with teeth.',
        qualityMod: 1,
      };
    },
  },
  {
    id: 'improv_spear',
    label: 'Improvised Spear',
    product: 'spear_improv',
    skill: 'tailoring',
    noiseDb: 22,
    timeSec: 16,
    match(parts) {
      const tip = findPart(parts, (t) => t.has('blade_blank') || t.has('sharp') || t.has('blade'));
      const bind = findPart(parts, (t) => t.has('binding') || t.has('adhesive') || t.has('fiber'));
      const shaftPart = findPart(parts, (t) => t.has('shaft') || (t.has('wood') && !t.has('plankish')));
      if (!shaftPart || !tip) return null;
      if (shaftPart.instanceId === tip.instanceId) return null;
      const bindBonus = bind ? 20 : 0;
      return {
        score: 58 + bindBonus,
        consume: [shaftPart.instanceId, tip.instanceId, ...(bind ? [bind.instanceId] : [])],
        hint: bind ? 'Bound tip holds under stress.' : 'Wedged tip — may loosen in combat.',
        qualityMod: bind ? 1.15 : 0.75,
      };
    },
  },
  {
    id: 'sharpened_stick',
    label: 'Sharpened Stick',
    product: 'sharpened_stick',
    skill: 'foraging',
    noiseDb: 18,
    timeSec: 10,
    match(parts, tools) {
      const stick = findPart(parts, (t, tr, p) => p.defId === 'stick' || (t.has('shaft') && t.has('wood')));
      const cutter = findPart(parts, (t) => t.has('blade') || t.has('sharp') || t.has('cut'))
        || (tools.some((t) => has(tagsOf(t), 'blade', 'cut')) ? { instanceId: '__tool__' } : null);
      if (!stick || !cutter) return null;
      const consume = cutter.instanceId === '__tool__' ? [stick.instanceId] : [stick.instanceId];
      // Don't consume the knife if it's a held tool; glass shard gets consumed as abrasive
      if (cutter.instanceId !== '__tool__' && tagsOf(cutter.defId).has('blade_blank')) {
        consume.push(cutter.instanceId);
      }
      return {
        score: 52,
        consume,
        hint: 'Carved point — better than bare hands.',
        qualityMod: 1,
      };
    },
  },
  {
    id: 'molotov',
    label: 'Molotov Cocktail',
    product: 'molotov',
    skill: 'chemistry',
    noiseDb: 15,
    timeSec: 12,
    match(parts) {
      const vessel = findPart(parts, (t) => t.has('vessel') || t.has('fuel_container') || t.has('glass'));
      const fuel = findPart(parts, (t) => t.has('fuel') || t.has('volatile') || t.has('solvent'));
      const wick = findPart(parts, (t) => t.has('cloth') || t.has('absorbent'));
      if (!vessel || !fuel || !wick) return null;
      if (vessel.instanceId === fuel.instanceId) return null;
      // bottle + gasoline/alcohol + rag
      const okVessel = tagsOf(vessel.defId).has('vessel') || vessel.defId === 'bottle';
      if (!okVessel) return null;
      return {
        score: 75,
        consume: [vessel.instanceId, fuel.instanceId, wick.instanceId],
        hint: 'Quiet to assemble. Loud — and bright — when thrown.',
        qualityMod: 1,
      };
    },
  },
  {
    id: 'rag_bandage',
    label: 'Improvised Bandage',
    product: 'rag_bandage',
    skill: 'firstAid',
    noiseDb: 5,
    timeSec: 6,
    match(parts) {
      const cloth = findPart(parts, (t) => t.has('cloth') || t.has('bandage') || t.has('absorbent'));
      if (!cloth) return null;
      const antiseptic = findPart(parts, (t) => t.has('antiseptic') || t.has('alcohol'));
      if (parts.length > 2) return null;
      return {
        score: antiseptic ? 72 : (tagsOf(cloth.defId).has('bandage') ? 40 : 50),
        consume: antiseptic
          ? [cloth.instanceId] // alcohol partially used — simplified: keep bottle, sterilize cloth
          : [cloth.instanceId],
        hint: antiseptic ? 'Sterilized with alcohol.' : 'Dirty cloth risks infection — better than nothing.',
        qualityMod: antiseptic ? 1.2 : 0.7,
        sterile: Boolean(antiseptic) || traitsOf(cloth.defId).sterile,
      };
    },
  },
  {
    id: 'torch',
    label: 'Torch',
    product: 'torch_improv',
    skill: 'foraging',
    noiseDb: 10,
    timeSec: 9,
    match(parts) {
      const shaft = findPart(parts, (t) => t.has('shaft') || t.has('wood'));
      const cloth = findPart(parts, (t) => t.has('cloth') || t.has('absorbent'));
      const fuel = findPart(parts, (t) => t.has('fuel') || t.has('solvent') || t.has('volatile'));
      if (!shaft || !cloth) return null;
      if (shaft.instanceId === cloth.instanceId) return null;
      const fuelBonus = fuel ? 20 : 0;
      return {
        score: 48 + fuelBonus,
        consume: [shaft.instanceId, cloth.instanceId, ...(fuel ? [fuel.instanceId] : [])],
        hint: fuel ? 'Soaked wick — lights readily.' : 'Dry wrap — needs ignition nearby.',
        qualityMod: fuel ? 1.1 : 0.8,
      };
    },
  },
  {
    id: 'wire_snare',
    label: 'Wire Snare',
    product: 'snare_wire',
    skill: 'trapping',
    noiseDb: 8,
    timeSec: 11,
    match(parts) {
      const wirePart = findPart(parts, (t, _tr, p) => p.defId === 'wire' || t.has('conductor'));
      const bind = findPart(parts, (t) => t.has('binding') || t.has('fiber') || t.has('adhesive'));
      if (!wirePart) return null;
      return {
        score: bind ? 65 : 40,
        consume: bind ? [wirePart.instanceId, bind.instanceId] : [wirePart.instanceId],
        hint: 'Set along game trails or choke points.',
        qualityMod: bind ? 1.1 : 0.9,
      };
    },
  },
  {
    id: 'wood_bundle',
    label: 'Bound Wood Bundle',
    product: 'bundle_wood',
    skill: 'carpentry',
    noiseDb: 12,
    timeSec: 7,
    match(parts) {
      const woods = parts.filter((p) => tagsOf(p.defId).has('wood') || tagsOf(p.defId).has('fuel'));
      const bind = findPart(parts, (t) => t.has('binding') || t.has('fiber') || t.has('adhesive'));
      if (woods.length < 2 || !bind) return null;
      return {
        score: 44 + woods.length * 5,
        consume: [...woods.slice(0, 3).map((p) => p.instanceId), bind.instanceId],
        hint: 'Easier to carry. Still burns.',
        qualityMod: 1,
      };
    },
  },
];

/**
 * Evaluate a set of bench items (+ optional nearby tools) into the best reaction.
 */
export function evaluateCreation(benchItems, { nearbyTools = [], memory = null } = {}) {
  const toolIds = nearbyTools.map((t) => (typeof t === 'string' ? t : t.defId));
  let best = null;

  for (const reaction of REACTIONS) {
    const result = reaction.match(benchItems, toolIds);
    if (!result) continue;
    let score = result.score;
    const learned = memory?.learned?.[reaction.id];
    if (learned) score += 15 + Math.min(20, learned.timesCrafted * 2);
    if (!best || score > best.score) {
      best = {
        recipeId: reaction.id,
        label: reaction.label,
        product: reaction.product,
        skill: reaction.skill,
        noiseDb: reaction.noiseDb,
        timeSec: learned ? Math.max(3, reaction.timeSec * 0.65) : reaction.timeSec,
        known: Boolean(learned),
        ...result,
      };
    }
  }

  return best;
}

/**
 * Attempt to craft. Mutates memory on success/failure.
 * Returns { ok, product?, message, noiseDb, xpSkill, xpAmount, newlyLearned }
 */
export function attemptCreation(benchItems, memory, opts = {}) {
  memory.experiments += 1;
  const evaluation = evaluateCreation(benchItems, { ...opts, memory });
  const sig = consumeSignature(benchItems);

  if (!evaluation) {
    memory.failedAttempts[sig] = (memory.failedAttempts[sig] || 0) + 1;
    const tries = memory.failedAttempts[sig];
    let message = 'Nothing useful comes of this pile.';
    if (tries >= 2) message = 'Still nothing — try pairing fasteners with wood, or a shaft with something sharp.';
    if (tries >= 4) message = 'Hint: wood + nails (+ hammer) → nailed plank. Stick + glass + tape → spear.';
    return { ok: false, message, noiseDb: 8, xpSkill: null, xpAmount: 0, newlyLearned: false };
  }

  const newlyLearned = !memory.learned[evaluation.recipeId];
  if (newlyLearned) {
    memory.learned[evaluation.recipeId] = {
      timesCrafted: 0,
      firstDay: opts.day ?? 1,
      product: evaluation.product,
      label: evaluation.label,
    };
    memory.discoveries += 1;
  }
  memory.learned[evaluation.recipeId].timesCrafted += 1;

  const productDef = ITEM_DEFS[evaluation.product];
  return {
    ok: true,
    recipeId: evaluation.recipeId,
    product: evaluation.product,
    productName: productDef?.name || evaluation.label,
    consumeIds: evaluation.consume,
    qualityMod: evaluation.qualityMod ?? 1,
    message: newlyLearned
      ? `Discovery! You figured out how to make ${productDef?.name || evaluation.label}.`
      : `You assemble ${productDef?.name || evaluation.label}.`,
    hint: evaluation.hint,
    noiseDb: evaluation.noiseDb,
    timeSec: evaluation.timeSec,
    xpSkill: evaluation.skill,
    xpAmount: newlyLearned ? 35 : 12,
    newlyLearned,
    known: evaluation.known,
  };
}

/** List remembered recipes for the journal / UI. */
export function listLearnedRecipes(memory) {
  return Object.entries(memory.learned).map(([id, meta]) => ({
    recipeId: id,
    ...meta,
    def: ITEM_DEFS[meta.product],
  }));
}

/** Suggest vague sparks based on tags currently on the bench (never spoils full recipes if unknown). */
export function creationSparks(benchItems, memory) {
  if (!benchItems.length) return ['Drop scrap on the bench. Combine. Learn.'];
  const tagCounts = {};
  for (const item of benchItems) {
    for (const tag of tagsOf(item.defId)) {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    }
  }
  const sparks = [];
  if (tagCounts.wood && tagCounts.fastener) sparks.push('Wood and fasteners want to become structure…');
  if (tagCounts.shaft && (tagCounts.sharp || tagCounts.blade_blank || tagCounts.blade)) {
    sparks.push('A shaft with a point could reach farther than a fist.');
  }
  if (tagCounts.vessel && tagCounts.fuel && tagCounts.cloth) sparks.push('A bottle, fuel, and wick — reckless, effective.');
  if (tagCounts.cloth) sparks.push('Cloth can bind wounds if you clean it first.');
  if (!sparks.length) sparks.push('Keep experimenting. Failures teach as much as success.');

  const evalBest = evaluateCreation(benchItems, { memory });
  if (evalBest?.known) sparks.unshift(`Known: ${evalBest.label} (ready).`);
  return sparks;
}

export { REACTIONS };
