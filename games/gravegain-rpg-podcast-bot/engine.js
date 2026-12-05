/**
 * Auto-play Compact d6 adventure → podcast event stream, driven by quests.
 * Main quest: shut down the Necromantic Relay / end NecroGenesis.
 * Side quests interleave by sector.
 */
import {
  CHARACTER_NAMES, CLASSES, RACES, SECTORS, LORE_ASIDES, ENEMIES,
} from './data.js';
import {
  mulberry32, buildHero, buildFoe, rollInitiative, sortInitiative,
  resolveAttack, resolveAbility, canUseAbility, tickCooldowns,
  resolveStaticCheck, compactRest, grantXp, TN, RULES_VERSION,
} from './rules.js';
import { pickQuestBundle, expandQuestSteps } from './quests.js';

function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pick(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}

export function createCast(voices, rng = Math.random) {
  const pool = voices.slice();
  const take = () => {
    if (!pool.length) return voices[Math.floor(rng() * voices.length)] || 'af_heart';
    const i = Math.floor(rng() * pool.length);
    return pool.splice(i, 1)[0];
  };
  const dmVoice = take();
  const raceIds = Object.keys(RACES);
  const classIds = Object.keys(CLASSES);
  const names = shuffle(CHARACTER_NAMES, rng);
  const party = [0, 1, 2].map((i) => buildHero({
    id: `pc${i}`,
    name: names[i],
    raceId: pick(raceIds, rng),
    classId: pick(classIds, rng),
    voice: take(),
  }));
  return {
    dm: { id: 'dm', name: 'Dungeon Master', voice: dmVoice, role: 'dm' },
    party,
  };
}

function push(events, partial) {
  events.push({ id: `e${events.length + 1}`, t: events.length, ...partial });
}

function livingParty(party) {
  return party.filter((p) => p.alive);
}

function livingFoes(foes) {
  return foes.filter((f) => f.alive);
}

function announceQuest(events, cast, tone, quest, place) {
  push(events, {
    kind: 'aside', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
    tone, place, name: cast.dm.name,
    questId: quest.id, questTitle: quest.title, questType: quest.type,
    item: quest.type === 'main' ? `MAIN QUEST: ${quest.title}` : `SIDE QUEST: ${quest.title}`,
    enemy: quest.subtitle,
  });
  push(events, {
    kind: 'banter', role: 'player', speakerId: cast.party[0].id, voice: cast.party[0].voice,
    tone, place, name: cast.party[0].name,
    className: cast.party[0].className, raceName: cast.party[0].raceName,
    questId: quest.id, questTitle: quest.title,
    item: quest.blurb,
  });
}

function runCombat(events, cast, tone, place, foes, questMeta, rng) {
  let round = 0;
  while (livingParty(cast.party).length && livingFoes(foes).length && round < 36) {
    round += 1;
    tickCooldowns([...cast.party, ...foes]);
    const actors = [...livingParty(cast.party), ...livingFoes(foes)];
    const order = sortInitiative(actors.map((a) => rollInitiative(a, rng)));

    const top = order[0];
    const topActor = actors.find((a) => a.id === top.actorId);
    push(events, {
      kind: 'initiative', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
      tone, place, name: topActor?.name || 'someone', roll: top.die, atkDie: top.die,
      enemy: livingFoes(foes)[0]?.name, hp: topActor?.hp, ...questMeta,
    });

    for (const slot of order) {
      const actor = actors.find((a) => a.id === slot.actorId);
      if (!actor?.alive) continue;

      if (actor.side === 'pc') {
        const foesAlive = livingFoes(foes);
        if (!foesAlive.length) break;

        if (canUseAbility(actor) && rng() < 0.32) {
          const abilityEvents = resolveAbility(actor, cast.party, foes, rng);
          for (const ae of abilityEvents) {
            const kind = ae.type === 'ability_attack'
              ? (ae.killed ? 'kill' : ae.hit ? 'hit' : 'miss')
              : (ae.kind === 'heal' ? 'heal' : 'ability');
            push(events, {
              kind, role: 'player', speakerId: actor.id, voice: actor.voice,
              tone, place, name: actor.name,
              enemy: ae.defenderName || ae.targetName || foesAlive[0].name,
              damage: ae.damage || ae.healed || 0,
              roll: ae.atkDie || null, atkDie: ae.atkDie, defDie: ae.defDie,
              hp: actor.hp, className: actor.className, raceName: actor.raceName,
              abilityName: ae.abilityName, hit: ae.hit, crit: ae.crit, fumble: ae.fumble,
              killed: ae.killed, ...questMeta,
            });
            if (ae.killed || ae.crit) {
              push(events, {
                kind: ae.killed ? 'kill' : 'hit', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
                tone, place, name: actor.name, enemy: ae.defenderName,
                damage: ae.damage, roll: ae.atkDie, atkDie: ae.atkDie, defDie: ae.defDie,
                abilityName: ae.abilityName, crit: ae.crit, killed: ae.killed, ...questMeta,
              });
            }
          }
          continue;
        }

        const target = foesAlive.sort((a, b) => a.hp - b.hp)[0];
        const result = resolveAttack(actor, target, rng);
        const kind = result.killed ? 'kill' : result.hit ? 'hit' : 'miss';
        push(events, {
          kind, role: 'player', speakerId: actor.id, voice: actor.voice,
          tone, place, name: actor.name, enemy: target.name,
          damage: result.damage, roll: result.atkDie, atkDie: result.atkDie, defDie: result.defDie,
          hp: actor.hp, className: actor.className, raceName: actor.raceName,
          hit: result.hit, crit: result.crit, fumble: result.fumble, killed: result.killed, ...questMeta,
        });
        push(events, {
          kind, role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
          tone, place, name: actor.name, enemy: target.name,
          damage: result.damage, roll: result.atkDie, atkDie: result.atkDie, defDie: result.defDie,
          hit: result.hit, crit: result.crit, fumble: result.fumble, killed: result.killed, ...questMeta,
        });
        if (result.killed) {
          const xp = grantXp(actor, target.xp || 3);
          if (xp.leveled) {
            push(events, {
              kind: 'level', role: 'player', speakerId: actor.id, voice: actor.voice,
              tone, place, name: actor.name, hp: actor.hp,
              className: actor.className, raceName: actor.raceName, enemy: target.name, ...questMeta,
            });
          }
        }
        if (rng() < 0.16) {
          const buddy = pick(livingParty(cast.party).filter((p) => p.id !== actor.id), rng);
          if (buddy) {
            push(events, {
              kind: 'banter', role: 'player', speakerId: buddy.id, voice: buddy.voice,
              tone, place, name: buddy.name, enemy: target.name, hp: buddy.hp,
              className: buddy.className, raceName: buddy.raceName,
              damage: result.damage, roll: result.atkDie, ...questMeta,
            });
          }
        }
      } else {
        const pcs = livingParty(cast.party);
        if (!pcs.length) break;
        const target = pick(pcs, rng);
        const result = resolveAttack(actor, target, rng);
        push(events, {
          kind: result.hit ? 'damage' : 'miss', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
          tone, place, name: target.name, enemy: actor.name,
          damage: result.damage, roll: result.atkDie, atkDie: result.atkDie, defDie: result.defDie,
          hp: target.hp, hit: result.hit, crit: result.crit, fumble: result.fumble, ...questMeta,
        });
        if (result.hit) {
          push(events, {
            kind: target.alive ? 'hurt' : 'defeat',
            role: 'player', speakerId: target.id, voice: target.voice,
            tone, place, name: target.name, enemy: actor.name,
            damage: result.damage, roll: result.atkDie, hp: target.hp,
            className: target.className, raceName: target.raceName, ...questMeta,
          });
        }
      }
    }
  }
}

function spawnFoesForStep(step, scale, rng) {
  const foes = [];
  const list = step.foes || [];
  list.forEach((kind, idx) => {
    foes.push(buildFoe(kind, { scale, id: `${step.id}-f${idx}-${Math.floor(rng() * 999)}` }));
  });
  if (step.boss) {
    foes.push(buildFoe(step.boss, { scale: scale + 1, id: `${step.id}-boss` }));
  }
  if (!foes.length && (step.kind === 'combat' || step.kind === 'boss')) {
    foes.push(buildFoe('shambler', { scale, id: `${step.id}-fallback` }));
  }
  return foes;
}

function runQuestStep(events, cast, tone, step, sectorIndex, rng, questState) {
  const place = step.place || SECTORS[Math.min(sectorIndex, SECTORS.length - 1)].name;
  const questMeta = {
    questId: step.questId,
    questTitle: step.questTitle,
    questType: step.questType,
    questStep: `${step.stepIndex + 1}/${step.stepCount}`,
  };
  const scale = sectorIndex;

  push(events, {
    kind: step.isFinale ? 'boss' : 'scene',
    role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
    tone, place, name: cast.dm.name,
    enemy: step.boss ? ENEMIES[step.boss]?.name : (step.label || step.questTitle),
    item: step.briefing, ...questMeta,
  });

  const actor = pick(livingParty(cast.party), rng) || cast.party[0];

  if (step.kind === 'check' || step.kind === 'retrieve' || step.kind === 'sabotage' || step.kind === 'escort' || step.kind === 'choice') {
    const stat = step.checkStat || 'atk';
    const tn = step.tn || TN.standard;
    const check = resolveStaticCheck(actor, rng, { stat, tn, label: step.label });
    push(events, {
      kind: 'check', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
      tone, place, name: actor.name, roll: check.die, atkDie: check.die,
      className: actor.className, raceName: actor.raceName,
      enemy: step.label, success: check.success, crit: check.crit, fumble: check.fumble, ...questMeta,
    });
    push(events, {
      kind: check.success ? 'explore' : 'banter',
      role: 'player', speakerId: actor.id, voice: actor.voice,
      tone, place, name: actor.name, roll: check.die, hp: actor.hp,
      className: actor.className, raceName: actor.raceName,
      item: check.success ? (step.success || step.item || step.label) : (step.fail || 'setback'),
      ...questMeta,
    });
    if (step.item && check.success) {
      questState.items.push(step.item);
      push(events, {
        kind: 'loot', role: 'player', speakerId: actor.id, voice: actor.voice,
        tone, place, name: actor.name, item: step.item,
        className: actor.className, raceName: actor.raceName, ...questMeta,
      });
    }
  }

  if (step.kind === 'combat' || step.kind === 'boss' || step.foes?.length || step.boss) {
    const foes = spawnFoesForStep(step, scale, rng);
    if (foes.length) {
      push(events, {
        kind: step.kind === 'boss' || step.isFinale ? 'boss' : 'encounter',
        role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
        tone, place, name: cast.dm.name,
        enemy: foes[foes.length - 1].name, ...questMeta,
      });
      runCombat(events, cast, tone, place, foes, questMeta, rng);
    }
  }

  if (step.kind === 'retrieve' && step.foes?.length && !step.boss) {
    // already handled if foes present; ensure item on survival
    if (step.item && livingParty(cast.party).length) {
      questState.items.push(step.item);
    }
  }

  // Step completion bark
  if (livingParty(cast.party).length) {
    questState.completedSteps.push(step.id);
    push(events, {
      kind: 'aside', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
      tone, place, name: cast.dm.name,
      item: `Quest update — ${step.questTitle}: ${step.label} complete.`,
      ...questMeta,
    });
  }

  return livingParty(cast.party).length > 0;
}

/**
 * Simulate a full campaign podcast script.
 */
export function simulateAdventure({
  seed = Date.now(),
  tone = 'funny',
  voices = [],
  sideQuestCount = 3,
} = {}) {
  const rng = mulberry32(seed | 0);
  const cast = createCast(voices.length ? voices : [
    'af_heart', 'am_michael', 'af_bella', 'bm_george', 'am_fenrir', 'af_nova',
  ], rng);
  const bundle = pickQuestBundle(rng, sideQuestCount);
  const events = [];
  const questState = {
    mainId: bundle.main.id,
    sideIds: bundle.sides.map((q) => q.id),
    completedSteps: [],
    items: [],
    mainComplete: false,
    sidesComplete: [],
  };

  push(events, {
    kind: 'intro', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
    tone, place: 'MoonRock', name: cast.dm.name,
    questId: bundle.main.id, questTitle: bundle.main.title, questType: 'main',
    item: bundle.main.blurb,
  });

  for (const pc of cast.party) {
    push(events, {
      kind: 'intro', role: 'player', speakerId: pc.id, voice: pc.voice,
      tone, name: pc.name, className: pc.className, raceName: pc.raceName,
      hp: pc.hp, place: 'Crash Flats',
      questTitle: bundle.main.title,
    });
  }

  announceQuest(events, cast, tone, bundle.main, 'MoonRock');
  for (const side of bundle.sides) {
    announceQuest(events, cast, tone, side, side.steps[0]?.place || 'MoonRock');
  }

  push(events, {
    kind: 'aside', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
    tone, place: 'MoonRock', name: cast.dm.name, item: pick(LORE_ASIDES, rng),
  });

  // Group steps by sector/place order along the ley-line march
  const sectorOrder = SECTORS.map((s) => s.name);
  const steps = expandQuestSteps(bundle);
  const stepsByPlace = new Map();
  for (const step of steps) {
    const place = step.place || 'Crash Flats';
    if (!stepsByPlace.has(place)) stepsByPlace.set(place, []);
    stepsByPlace.get(place).push(step);
  }

  // Prefer main-quest order: walk sectors, run any quest steps that belong there
  // (main steps first, then sides).
  let wiped = false;
  for (let si = 0; si < SECTORS.length; si += 1) {
    const sector = SECTORS[si];
    const place = sector.name;
    const here = (stepsByPlace.get(place) || []).slice().sort((a, b) => {
      if (a.questType !== b.questType) return a.questType === 'main' ? -1 : 1;
      return a.stepIndex - b.stepIndex;
    });

    push(events, {
      kind: 'scene', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
      tone, place, name: cast.dm.name, enemy: ENEMIES[sector.boss]?.name,
      item: sector.brief,
      questId: bundle.main.id, questTitle: bundle.main.title, questType: 'main',
    });

    for (const step of here) {
      const ok = runQuestStep(events, cast, tone, step, si, rng, questState);
      if (!ok) {
        wiped = true;
        break;
      }
    }
    if (wiped) break;

    // Between-sector rest if party still alive and not last sector
    if (si < SECTORS.length - 1 && livingParty(cast.party).length) {
      compactRest(cast.party);
      push(events, {
        kind: 'heal', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
        tone, place, name: cast.dm.name, damage: 4, hp: cast.party[0].hp,
        questTitle: 'Compact Rest',
      });
    }
  }

  // Mark quest completion
  const mainSteps = bundle.main.steps.map((s) => s.id);
  questState.mainComplete = mainSteps.every((id) => questState.completedSteps.includes(id));
  for (const side of bundle.sides) {
    const ids = side.steps.map((s) => s.id);
    if (ids.every((id) => questState.completedSteps.includes(id))) {
      questState.sidesComplete.push(side.id);
      push(events, {
        kind: 'victory', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
        tone, place: side.steps[side.steps.length - 1]?.place || 'MoonRock',
        name: cast.dm.name, item: side.winText,
        questId: side.id, questTitle: side.title, questType: 'side',
      });
    }
  }

  if (wiped) {
    push(events, {
      kind: 'defeat', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
      tone, place: 'MoonRock', name: cast.dm.name,
      enemy: 'the Array', item: bundle.main.failText,
      questId: bundle.main.id, questTitle: bundle.main.title, questType: 'main',
    });
  } else if (questState.mainComplete) {
    push(events, {
      kind: 'victory', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
      tone, place: 'Relay Approach', name: cast.dm.name,
      enemy: 'Necromantic Relay', item: bundle.main.winText,
      questId: bundle.main.id, questTitle: bundle.main.title, questType: 'main',
    });
    push(events, {
      kind: 'cliff', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
      tone, place: 'Relay Approach', name: cast.dm.name,
      enemy: 'Lucifer Hades', item: 'The relay is dead. Hades is not. Next season…',
      questId: bundle.main.id, questTitle: bundle.main.title, questType: 'main',
    });
    const hero = livingParty(cast.party)[0] || cast.party[0];
    push(events, {
      kind: 'victory', role: 'player', speakerId: hero.id, voice: hero.voice,
      tone, place: 'Relay Approach', name: hero.name,
      className: hero.className, raceName: hero.raceName, hp: hero.hp,
      questTitle: bundle.main.title,
    });
  } else {
    push(events, {
      kind: 'cliff', role: 'dm', speakerId: 'dm', voice: cast.dm.voice,
      tone, place: 'MoonRock', name: cast.dm.name,
      item: 'The relay still hums. The Compact will return.',
      questId: bundle.main.id, questTitle: bundle.main.title, questType: 'main',
    });
  }

  return {
    seed,
    tone,
    rulesVersion: RULES_VERSION,
    cast,
    quests: {
      main: { id: bundle.main.id, title: bundle.main.title, blurb: bundle.main.blurb },
      sides: bundle.sides.map((q) => ({ id: q.id, title: q.title, blurb: q.blurb, inspiration: q.inspiration })),
      state: questState,
    },
    events,
    wiped,
    sectorOrder,
  };
}

export { RULES_VERSION, pickQuestBundle };
