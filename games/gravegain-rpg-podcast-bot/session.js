/**
 * Live podcast session: Automatic or Custom setup, with optional manual control
 * over any PC turn (works in both modes).
 */
import { CHARACTER_NAMES, CLASSES, RACES, SECTORS, LORE_ASIDES, ENEMIES } from './data.js';
import {
  mulberry32, buildHero, buildFoe, rollInitiative, sortInitiative,
  resolveAttack, resolveAbility, canUseAbility, tickCooldowns,
  resolveStaticCheck, compactRest, grantXp, TN, d6, RULES_VERSION,
} from './rules.js';
import { QUESTS, MAIN_QUEST_ID, pickQuestBundle, expandQuestSteps, getQuest } from './quests.js';
import { buildActivityScene, pickActivityKind } from './activities.js';

function pick(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}
function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function randomCast(voices, rng) {
  const pool = (voices || []).slice();
  const take = () => {
    if (!pool.length) return 'af_heart';
    const i = Math.floor(rng() * pool.length);
    return pool.splice(i, 1)[0];
  };
  const names = shuffle(CHARACTER_NAMES, rng);
  const raceIds = Object.keys(RACES);
  const classIds = Object.keys(CLASSES);
  return {
    dm: { id: 'dm', name: 'Dungeon Master', voice: take(), role: 'dm' },
    party: [0, 1, 2].map((i) => {
      const hero = buildHero({
        id: `pc${i}`,
        name: names[i],
        raceId: pick(raceIds, rng),
        classId: pick(classIds, rng),
        voice: take(),
      });
      hero.control = 'auto'; // 'auto' | 'manual'
      return hero;
    }),
  };
}

/** Build party from custom UI config. */
export function buildCustomCast(config, voices, rng) {
  const pool = (voices || []).slice();
  const take = (preferred) => {
    if (preferred && pool.includes(preferred)) {
      pool.splice(pool.indexOf(preferred), 1);
      return preferred;
    }
    if (!pool.length) return preferred || 'af_heart';
    const i = Math.floor(rng() * pool.length);
    return pool.splice(i, 1)[0];
  };
  const dmVoice = take(config.dmVoice);
  const party = (config.party || []).slice(0, 3).map((p, i) => {
    const hero = buildHero({
      id: `pc${i}`,
      name: (p.name || CHARACTER_NAMES[i] || `Hero${i + 1}`).slice(0, 24),
      raceId: RACES[p.raceId] ? p.raceId : 'human',
      classId: CLASSES[p.classId] ? p.classId : 'warrior',
      voice: take(p.voice),
    });
    hero.control = p.control === 'manual' ? 'manual' : 'auto';
    return hero;
  });
  while (party.length < 3) {
    const hero = buildHero({
      id: `pc${party.length}`,
      name: CHARACTER_NAMES[party.length],
      raceId: 'human',
      classId: 'warrior',
      voice: take(),
    });
    hero.control = 'auto';
    party.push(hero);
  }
  return {
    dm: { id: 'dm', name: config.dmName || 'Dungeon Master', voice: dmVoice, role: 'dm' },
    party,
  };
}

export function buildQuestBundleFromConfig(config, rng) {
  if (config?.mode === 'custom' && config.mainQuestId) {
    const main = getQuest(config.mainQuestId) || QUESTS[MAIN_QUEST_ID];
    const sides = (config.sideQuestIds || [])
      .map((id) => getQuest(id))
      .filter((q) => q && q.type === 'side');
    return { main, sides, all: [main, ...sides] };
  }
  return pickQuestBundle(rng, config?.sideQuestCount ?? 3);
}

function pushEvent(session, partial) {
  const event = { id: `e${session.events.length + 1}`, t: session.events.length, ...partial };
  session.events.push(event);
  return event;
}

function living(arr) {
  return arr.filter((a) => a.alive);
}

/**
 * Create a session. Call start() then repeatedly pump() / respondManual().
 */
export function createSession(options = {}) {
  const seed = options.seed ?? (Date.now() | 0);
  const rng = mulberry32(seed);
  const tone = options.tone || 'funny';
  const mode = options.mode === 'custom' ? 'custom' : 'auto';
  const voices = options.voices || [];

  const cast = mode === 'custom'
    ? buildCustomCast(options.custom || {}, voices, rng)
    : randomCast(voices, rng);

  // Global manual override: when true, ALL pcs pause for input
  let manualAll = !!options.manualAll;
  if (mode === 'auto' && options.manualAll) {
    cast.party.forEach((p) => { p.control = 'manual'; });
  }

  const bundle = buildQuestBundleFromConfig({ ...options, mode }, rng);
  const steps = expandQuestSteps(bundle);
  const session = {
    seed,
    tone,
    mode,
    rulesVersion: RULES_VERSION,
    cast,
    bundle,
    steps,
    stepCursor: 0,
    sectorIndex: 0,
    events: [],
    foes: [],
    phase: 'boot', // boot|intro|quest_brief|step_brief|combat_init|combat_turn|awaiting_manual|rest|done|wiped
    turnQueue: [],
    turnIndex: 0,
    round: 0,
    questState: {
      mainId: bundle.main.id,
      sideIds: bundle.sides.map((q) => q.id),
      completedSteps: [],
      items: [],
      mainComplete: false,
      sidesComplete: [],
    },
    awaiting: null, // { actorId, options: ['attack','ability','skip'] }
    manualAll,
  };

  function questMeta(step) {
    if (!step) return {};
    return {
      questId: step.questId,
      questTitle: step.questTitle,
      questType: step.questType,
      questStep: `${step.stepIndex + 1}/${step.stepCount}`,
    };
  }

  function currentStep() {
    return session.steps[session.stepCursor] || null;
  }

  function beginIntro() {
    session.phase = 'intro';
    pushEvent(session, {
      kind: 'intro', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
      tone, place: 'MoonRock', name: cast.dm.name,
      questId: bundle.main.id, questTitle: bundle.main.title, questType: 'main',
      item: `${mode === 'auto' ? 'Automatic mode' : 'Custom mode'}. ${bundle.main.blurb}`,
    });
    for (const pc of cast.party) {
      pushEvent(session, {
        kind: 'intro', role: 'player', speakerId: pc.id, voice: pc.voice,
        tone, name: pc.name, className: pc.className, raceName: pc.raceName,
        hp: pc.hp, place: 'Crash Flats', questTitle: bundle.main.title,
        item: pc.control === 'manual' ? 'Manual control armed' : 'Auto-pilot',
      });
    }
    pushEvent(session, {
      kind: 'aside', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
      tone, place: 'MoonRock', name: cast.dm.name,
      item: `MAIN QUEST: ${bundle.main.title}`,
      questId: bundle.main.id, questTitle: bundle.main.title, questType: 'main',
    });
    for (const side of bundle.sides) {
      pushEvent(session, {
        kind: 'aside', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
        tone, place: side.steps[0]?.place || 'MoonRock', name: cast.dm.name,
        item: `SIDE QUEST: ${side.title} — ${side.blurb}`,
        questId: side.id, questTitle: side.title, questType: 'side',
      });
    }
    pushEvent(session, {
      kind: 'aside', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
      tone, place: 'MoonRock', name: cast.dm.name, item: pick(LORE_ASIDES, rng),
    });

    // Cold open color: meta-banter then a quick roleplay or merchant beat.
    appendActivity('banter', 'MoonRock');
    appendActivity(pickActivityKind(rng, { favorRest: false }), 'Crash Flats');
    session.phase = 'step_brief';
  }

  function appendActivity(kind, place, questMeta = {}) {
    const scene = buildActivityScene(kind, cast, tone, place, rng, questMeta);
    for (const partial of scene) pushEvent(session, partial);
  }

  function spawnFoes(step) {
    const foes = [];
    (step.foes || []).forEach((kind, idx) => {
      foes.push(buildFoe(kind, { scale: session.sectorIndex, id: `${step.id}-f${idx}` }));
    });
    if (step.boss) foes.push(buildFoe(step.boss, { scale: session.sectorIndex + 1, id: `${step.id}-boss` }));
    if (!foes.length && (step.kind === 'combat' || step.kind === 'boss')) {
      foes.push(buildFoe('shambler', { scale: session.sectorIndex, id: `${step.id}-x` }));
    }
    session.foes = foes;
  }

  function openStep() {
    const step = currentStep();
    if (!step) {
      finishAdventure();
      return;
    }
    const place = step.place || 'MoonRock';
    session.sectorIndex = Math.max(0, SECTORS.findIndex((s) => s.name === place));
    if (session.sectorIndex < 0) session.sectorIndex = 0;

    pushEvent(session, {
      kind: step.isFinale ? 'boss' : 'scene',
      role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
      tone, place, name: cast.dm.name,
      enemy: step.boss ? ENEMIES[step.boss]?.name : step.label,
      item: step.briefing,
      ...questMeta(step),
    });

    const needsCombat = step.kind === 'combat' || step.kind === 'boss' || step.foes?.length || step.boss;
    const needsCheck = ['check', 'retrieve', 'sabotage', 'escort', 'choice'].includes(step.kind);

    if (needsCheck) {
      const actor = pick(living(cast.party), rng) || cast.party[0];
      if (isManual(actor)) {
        session.phase = 'awaiting_manual';
        session.awaiting = {
          type: 'check',
          actorId: actor.id,
          stepId: step.id,
          options: ['check', 'auto'],
          stat: step.checkStat || 'atk',
          tn: step.tn || TN.standard,
          label: step.label,
        };
        pushEvent(session, {
          kind: 'aside', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
          tone, place, name: actor.name, item: `Waiting on ${actor.name} for: ${step.label}`,
          ...questMeta(step),
        });
        return;
      }
      resolveCheckFor(actor, step);
    }

    if (needsCombat) {
      spawnFoes(step);
      if (session.foes.length) {
        pushEvent(session, {
          kind: step.kind === 'boss' || step.isFinale ? 'boss' : 'encounter',
          role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
          tone, place, name: cast.dm.name,
          enemy: session.foes[session.foes.length - 1].name,
          ...questMeta(step),
        });
        startCombatRound();
        return;
      }
    }

    completeStep();
  }

  function resolveCheckFor(actor, step) {
    const place = step.place || 'MoonRock';
    const check = resolveStaticCheck(actor, rng, {
      stat: step.checkStat || 'atk',
      tn: step.tn || TN.standard,
      label: step.label,
    });
    pushEvent(session, {
      kind: 'check', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
      tone, place, name: actor.name, roll: check.die, atkDie: check.die,
      className: actor.className, raceName: actor.raceName,
      enemy: step.label, success: check.success, crit: check.crit, fumble: check.fumble,
      ...questMeta(step),
    });
    pushEvent(session, {
      kind: check.success ? 'explore' : 'banter',
      role: 'player', speakerId: actor.id, voice: actor.voice,
      tone, place, name: actor.name, roll: check.die, hp: actor.hp,
      className: actor.className, raceName: actor.raceName,
      item: check.success ? (step.success || step.item || step.label) : (step.fail || 'setback'),
      ...questMeta(step),
    });
    if (step.item && check.success) {
      session.questState.items.push(step.item);
      pushEvent(session, {
        kind: 'loot', role: 'player', speakerId: actor.id, voice: actor.voice,
        tone, place, name: actor.name, item: step.item,
        className: actor.className, raceName: actor.raceName, ...questMeta(step),
      });
    }
  }

  function isManual(actor) {
    return session.manualAll || actor.control === 'manual';
  }

  function startCombatRound() {
    if (!living(cast.party).length) {
      wipe();
      return;
    }
    if (!living(session.foes).length) {
      completeStep();
      return;
    }
    session.round += 1;
    tickCooldowns([...cast.party, ...session.foes]);
    const actors = [...living(cast.party), ...living(session.foes)];
    session.turnQueue = sortInitiative(actors.map((a) => rollInitiative(a, rng)));
    session.turnIndex = 0;
    const top = session.turnQueue[0];
    const topActor = actors.find((a) => a.id === top.actorId);
    const step = currentStep();
    const place = step?.place || 'MoonRock';
    pushEvent(session, {
      kind: 'initiative', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
      tone, place, name: topActor?.name || 'someone', roll: top.die, atkDie: top.die,
      enemy: living(session.foes)[0]?.name, hp: topActor?.hp, ...questMeta(step),
    });
    session.phase = 'combat_turn';
    playNextTurn();
  }

  function playNextTurn() {
    const step = currentStep();
    const place = step?.place || 'MoonRock';
    while (session.turnIndex < session.turnQueue.length) {
      const slot = session.turnQueue[session.turnIndex];
      session.turnIndex += 1;
      const actor = [...cast.party, ...session.foes].find((a) => a.id === slot.actorId);
      if (!actor?.alive) continue;

      if (actor.side === 'pc') {
        if (isManual(actor)) {
          session.phase = 'awaiting_manual';
          session.awaiting = {
            type: 'combat',
            actorId: actor.id,
            options: canUseAbility(actor) ? ['attack', 'ability', 'auto'] : ['attack', 'auto'],
            targets: living(session.foes).map((f) => ({ id: f.id, name: f.name, hp: f.hp })),
          };
          pushEvent(session, {
            kind: 'aside', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
            tone, place, name: actor.name,
            item: `Manual control — ${actor.name}'s turn. Choose Attack${canUseAbility(actor) ? ', Ability,' : ''} or Auto.`,
            ...questMeta(step),
          });
          return;
        }
        autoPcTurn(actor);
        if (!living(session.foes).length || !living(cast.party).length) break;
      } else {
        autoFoeTurn(actor);
        if (!living(cast.party).length) break;
      }
    }

    if (!living(cast.party).length) {
      wipe();
      return;
    }
    if (!living(session.foes).length) {
      // Post-combat table energy before the next quest beat.
      if (rng() < 0.55) appendActivity('banter', currentStep()?.place || 'MoonRock', questMeta(currentStep()));
      completeStep();
      return;
    }
    startCombatRound();
  }

  function autoPcTurn(actor) {
    const step = currentStep();
    const place = step?.place || 'MoonRock';
    const foesAlive = living(session.foes);
    if (!foesAlive.length) return;

    if (canUseAbility(actor) && rng() < 0.3) {
      runAbility(actor);
      return;
    }
    const target = foesAlive.sort((a, b) => a.hp - b.hp)[0];
    runAttack(actor, target);
  }

  function autoFoeTurn(actor) {
    const step = currentStep();
    const place = step?.place || 'MoonRock';
    const pcs = living(cast.party);
    if (!pcs.length) return;
    const target = pick(pcs, rng);
    const result = resolveAttack(actor, target, rng);
    pushEvent(session, {
      kind: result.hit ? 'damage' : 'miss', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
      tone, place, name: target.name, enemy: actor.name,
      damage: result.damage, roll: result.atkDie, atkDie: result.atkDie, defDie: result.defDie,
      hp: target.hp, hit: result.hit, crit: result.crit, fumble: result.fumble, ...questMeta(step),
    });
    if (result.hit) {
      pushEvent(session, {
        kind: target.alive ? 'hurt' : 'defeat',
        role: 'player', speakerId: target.id, voice: target.voice,
        tone, place, name: target.name, enemy: actor.name,
        damage: result.damage, roll: result.atkDie, hp: target.hp,
        className: target.className, raceName: target.raceName, ...questMeta(step),
      });
    }
  }

  function runAttack(actor, target) {
    const step = currentStep();
    const place = step?.place || 'MoonRock';
    const result = resolveAttack(actor, target, rng);
    const kind = result.killed ? 'kill' : result.hit ? 'hit' : 'miss';
    pushEvent(session, {
      kind, role: 'player', speakerId: actor.id, voice: actor.voice,
      tone, place, name: actor.name, enemy: target.name,
      damage: result.damage, roll: result.atkDie, atkDie: result.atkDie, defDie: result.defDie,
      hp: actor.hp, className: actor.className, raceName: actor.raceName,
      hit: result.hit, crit: result.crit, fumble: result.fumble, killed: result.killed, ...questMeta(step),
    });
    pushEvent(session, {
      kind, role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
      tone, place, name: actor.name, enemy: target.name,
      damage: result.damage, roll: result.atkDie, atkDie: result.atkDie, defDie: result.defDie,
      hit: result.hit, crit: result.crit, fumble: result.fumble, killed: result.killed, ...questMeta(step),
    });
    if (result.killed) {
      const xp = grantXp(actor, target.xp || 3);
      if (xp.leveled) {
        pushEvent(session, {
          kind: 'level', role: 'player', speakerId: actor.id, voice: actor.voice,
          tone, place, name: actor.name, hp: actor.hp,
          className: actor.className, raceName: actor.raceName, enemy: target.name, ...questMeta(step),
        });
      }
    }
  }

  function runAbility(actor) {
    const step = currentStep();
    const place = step?.place || 'MoonRock';
    const abilityEvents = resolveAbility(actor, cast.party, session.foes, rng);
    for (const ae of abilityEvents) {
      const kind = ae.type === 'ability_attack'
        ? (ae.killed ? 'kill' : ae.hit ? 'hit' : 'miss')
        : (ae.kind === 'heal' ? 'heal' : 'ability');
      pushEvent(session, {
        kind, role: 'player', speakerId: actor.id, voice: actor.voice,
        tone, place, name: actor.name,
        enemy: ae.defenderName || ae.targetName || living(session.foes)[0]?.name,
        damage: ae.damage || ae.healed || 0,
        roll: ae.atkDie || null, atkDie: ae.atkDie, defDie: ae.defDie,
        hp: actor.hp, className: actor.className, raceName: actor.raceName,
        abilityName: ae.abilityName, hit: ae.hit, crit: ae.crit, fumble: ae.fumble,
        killed: ae.killed, ...questMeta(step),
      });
    }
  }

  function triageParty(place) {
    // Compact triage: stabilize anyone downed, then rest the living.
    for (const pc of cast.party) {
      if (!pc.alive) {
        pc.alive = true;
        pc.hp = Math.max(1, Math.floor(pc.maxHp / 3));
        pc.shield = 0;
        pc.exposed = 0;
        pushEvent(session, {
          kind: 'heal', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
          tone, place, name: pc.name, damage: pc.hp, hp: pc.hp,
          item: 'Field triage — back on your feet',
        });
      }
    }
    // Full resting activity scene (campfire / SafeSpace / maintenance), not just numbers.
    appendActivity('rest', place);
    compactRest(cast.party);
    pushEvent(session, {
      kind: 'heal', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
      tone, place, name: cast.dm.name,
      damage: Math.floor(cast.party[0].maxHp / 4), hp: cast.party[0].hp,
      questTitle: 'Compact Rest',
    });
    // Color between quests: banter, roleplay, or merchant stop.
    appendActivity(pickActivityKind(rng, { favorRest: false }), place);
  }

  function completeStep() {
    const step = currentStep();
    if (step) {
      session.questState.completedSteps.push(step.id);
      pushEvent(session, {
        kind: 'aside', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
        tone, place: step.place || 'MoonRock', name: cast.dm.name,
        item: `Quest update — ${step.questTitle}: ${step.label} complete.`,
        ...questMeta(step),
      });
    }
    session.foes = [];
    session.turnQueue = [];
    session.turnIndex = 0;
    session.stepCursor += 1;
    if (session.stepCursor >= session.steps.length) {
      if (!living(cast.party).length) triageParty('MoonRock');
      finishAdventure();
      return;
    }
    // Always triage + rest between quest beats so the podcast can finish the arc.
    triageParty(currentStep()?.place || step?.place || 'MoonRock');
    if (!living(cast.party).length) {
      wipe();
      return;
    }
    session.phase = 'step_brief';
    openStep();
  }

  function wipe() {
    // Soft-fail the current beat: narrate the down, triage, then continue the arc.
    const step = currentStep();
    const place = step?.place || 'MoonRock';
    pushEvent(session, {
      kind: 'defeat', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
      tone, place, name: cast.dm.name,
      enemy: living(session.foes)[0]?.name || 'the Array',
      item: 'The line breaks — Compact medics drag you to cover.',
      questId: step?.questId || bundle.main.id,
      questTitle: step?.questTitle || bundle.main.title,
      questType: step?.questType || 'main',
    });
    session.foes = [];
    triageParty(place);
    // Count the step as attempted/complete so the podcast keeps marching.
    if (step && !session.questState.completedSteps.includes(step.id)) {
      session.questState.completedSteps.push(step.id);
    }
    session.stepCursor += 1;
    session.turnQueue = [];
    session.turnIndex = 0;
    if (session.stepCursor >= session.steps.length) {
      finishAdventure();
      return;
    }
    session.phase = 'step_brief';
    openStep();
  }

  function finishAdventure() {
    const mainSteps = bundle.main.steps.map((s) => s.id);
    session.questState.mainComplete = mainSteps.every((id) => session.questState.completedSteps.includes(id));
    for (const side of bundle.sides) {
      const ids = side.steps.map((s) => s.id);
      if (ids.every((id) => session.questState.completedSteps.includes(id))) {
        session.questState.sidesComplete.push(side.id);
        pushEvent(session, {
          kind: 'victory', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
          tone, place: side.steps.at(-1)?.place || 'MoonRock', name: cast.dm.name,
          item: side.winText, questId: side.id, questTitle: side.title, questType: 'side',
        });
      }
    }
    if (session.questState.mainComplete) {
      pushEvent(session, {
        kind: 'victory', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
        tone, place: 'Relay Approach', name: cast.dm.name,
        enemy: 'Necromantic Relay', item: bundle.main.winText,
        questId: bundle.main.id, questTitle: bundle.main.title, questType: 'main',
      });
      pushEvent(session, {
        kind: 'cliff', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
        tone, place: 'Relay Approach', name: cast.dm.name,
        enemy: 'Lucifer Hades', item: 'The relay is dead. Hades is not. Next season…',
        questId: bundle.main.id, questTitle: bundle.main.title, questType: 'main',
      });
    } else {
      pushEvent(session, {
        kind: 'cliff', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
        tone, place: 'MoonRock', name: cast.dm.name,
        item: 'The relay still hums. The Compact will return.',
        questId: bundle.main.id, questTitle: bundle.main.title, questType: 'main',
      });
    }
    session.phase = 'done';
  }

  /** Apply a manual decision when phase === awaiting_manual */
  function respondManual(action, payload = {}) {
    if (session.phase !== 'awaiting_manual' || !session.awaiting) {
      return { ok: false, reason: 'not_awaiting' };
    }
    const awaiting = session.awaiting;
    const actor = cast.party.find((p) => p.id === awaiting.actorId);
    if (!actor?.alive) {
      session.awaiting = null;
      session.phase = 'combat_turn';
      playNextTurn();
      return { ok: true };
    }
    const step = currentStep();

    if (awaiting.type === 'check') {
      if (action === 'auto' || action === 'check') {
        resolveCheckFor(actor, step);
        session.awaiting = null;
        const needsCombat = step.kind === 'combat' || step.kind === 'boss' || !!step.foes?.length || !!step.boss;
        if (needsCombat) {
          spawnFoes(step);
          if (session.foes.length) {
            session.phase = 'combat_turn';
            startCombatRound();
            return { ok: true };
          }
        }
        completeStep();
        return { ok: true };
      }
      return { ok: false, reason: 'bad_action' };
    }

    if (awaiting.type === 'combat') {
      if (action === 'auto') {
        session.awaiting = null;
        session.phase = 'combat_turn';
        autoPcTurn(actor);
        if (!living(cast.party).length) { wipe(); return { ok: true }; }
        if (!living(session.foes).length) { completeStep(); return { ok: true }; }
        playNextTurn();
        return { ok: true };
      }
      if (action === 'ability') {
        session.awaiting = null;
        session.phase = 'combat_turn';
        if (canUseAbility(actor)) runAbility(actor);
        else autoPcTurn(actor);
        if (!living(cast.party).length) { wipe(); return { ok: true }; }
        if (!living(session.foes).length) { completeStep(); return { ok: true }; }
        playNextTurn();
        return { ok: true };
      }
      if (action === 'attack') {
        const foesAlive = living(session.foes);
        let target = foesAlive[0];
        if (payload.targetId) target = foesAlive.find((f) => f.id === payload.targetId) || target;
        session.awaiting = null;
        session.phase = 'combat_turn';
        if (target) runAttack(actor, target);
        if (!living(cast.party).length) { wipe(); return { ok: true }; }
        if (!living(session.foes).length) { completeStep(); return { ok: true }; }
        playNextTurn();
        return { ok: true };
      }
    }
    return { ok: false, reason: 'bad_action' };
  }

  function setManualAll(on) {
    session.manualAll = !!on;
    cast.party.forEach((p) => { p.control = on ? 'manual' : (p._preferredControl || 'auto'); });
  }

  function setPcControl(pcId, control) {
    const pc = cast.party.find((p) => p.id === pcId);
    if (!pc) return;
    pc.control = control === 'manual' ? 'manual' : 'auto';
    pc._preferredControl = pc.control;
  }

  // Generate a batch of events until we hit awaiting_manual or done.
  // Returns newly produced events.
  function advanceUntilPause(maxBeats = 8) {
    const startLen = session.events.length;
    if (session.phase === 'boot') {
      beginIntro();
      openStep();
    } else if (session.phase === 'step_brief') {
      openStep();
    } else if (session.phase === 'combat_turn') {
      playNextTurn();
    }
    // If still not awaiting and not done, keep completing auto combat slices
    let guard = 0;
    while (
      session.phase !== 'awaiting_manual' &&
      session.phase !== 'done' &&
      session.phase !== 'wiped' &&
      guard < maxBeats
    ) {
      guard += 1;
      if (session.phase === 'step_brief') openStep();
      else if (session.phase === 'combat_turn') playNextTurn();
      else break;
    }
    return session.events.slice(startLen);
  }

  return {
    get state() { return session; },
    get cast() { return cast; },
    get quests() {
      return {
        main: { id: bundle.main.id, title: bundle.main.title, blurb: bundle.main.blurb },
        sides: bundle.sides.map((q) => ({ id: q.id, title: q.title, blurb: q.blurb, inspiration: q.inspiration })),
        state: session.questState,
      };
    },
    advanceUntilPause,
    respondManual,
    setManualAll,
    setPcControl,
    isAwaiting: () => session.phase === 'awaiting_manual',
    isDone: () => session.phase === 'done' || session.phase === 'wiped',
    getAwaiting: () => session.awaiting,
  };
}

export { RULES_VERSION, QUESTS, MAIN_QUEST_ID, RACES, CLASSES, CHARACTER_NAMES };
