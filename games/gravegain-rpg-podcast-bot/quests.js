/**
 * Quest book for GraveGain Table Noise.
 * Main arc: shut down the Necromantic Relay and end the NecroGenesis event.
 * Side quests borrow structure from classic Pathfinder APs and Star Wars RPG beats,
 * rewritten into MoonRock / Compact / Array lore (no copyrighted proper-noun plots).
 */

export const QUEST_TONES = ['funny', 'serious', 'neutral'];

/** @typedef {'main'|'side'} QuestType */
/** @typedef {'combat'|'check'|'escort'|'retrieve'|'sabotage'|'boss'|'choice'} StepKind */

/**
 * @type {Record<string, object>}
 */
export const QUESTS = {
  // ——— MAIN QUEST ———
  necromantic_relay: {
    id: 'necromantic_relay',
    type: 'main',
    title: 'Kill the Necromantic Relay',
    subtitle: 'End the NecroGenesis event',
    inspiration: 'GraveGain core lore — Lucifer Hades, the Array, Relay Approach',
    blurb:
      'The Array’s necromantic relay still sings the dead awake. March the ley-line, breach the spire, and shut the relay down before MoonRock becomes a single open grave.',
    winText: 'Relay DEACTIVATED. NecroGenesis signal terminated. Helmets optional in the SafeSpaces tonight.',
    failText: 'The relay keeps singing. The risen keep answering.',
    sectors: ['crash_flats', 'whisper_groves', 'sparkite_cut', 'ash_gate', 'relay_approach'],
    steps: [
      {
        id: 'mr1', kind: 'check', label: 'Seal the crash site',
        place: 'Crash Flats', checkStat: 'def', tn: 5,
        briefing: 'Dropship wreckage bleeds risen. Seal the breach and recover the first Array fragment.',
        success: 'Crash seals hold. You pry an Array fragment from James Wright’s wake.',
        fail: 'Risen spill through — you still grab the fragment, bloodied.',
        item: 'Array fragment α',
      },
      {
        id: 'mr2', kind: 'combat', label: 'Free the Mother Tree anchors',
        place: 'Whisper Groves', foes: ['wraith', 'swarm'],
        briefing: 'Necro-anchors drink the Mother Tree. Cut them and silence Mirathiel’s echo.',
        boss: 'mirathiel',
      },
      {
        id: 'mr3', kind: 'retrieve', label: 'Steal sparkite from the Lower Forges',
        place: 'Sparkite Cut', checkStat: 'atk', tn: 5,
        briefing: 'The Vault Warden guards sparkite the relay eats. Take the fuel or starve the Array.',
        item: 'sparkite charge',
        foes: ['golem'],
        boss: 'warden',
      },
      {
        id: 'mr4', kind: 'combat', label: 'Break the Blood-Bound line',
        place: 'Ash Gate', foes: ['brute'],
        briefing: 'Risen orcs bar the approach. Groknak’s blood, wrong eyes — put them to rest.',
        boss: 'karguk',
      },
      {
        id: 'mr5', kind: 'sabotage', label: 'Shut the Necromantic Relay',
        place: 'Relay Approach', checkStat: 'atk', tn: 7,
        briefing: 'Carry the sparkite charge by hand into Hades’ spire. Overload the relay. End the song.',
        foes: ['necro'],
        boss: 'titan',
        finale: true,
      },
    ],
  },

  // ——— SIDE QUESTS (Pathfinder / Star Wars inspired structures) ———
  giant_bone_crown: {
    id: 'giant_bone_crown',
    type: 'side',
    title: 'Giant of the Bone Crown',
    subtitle: 'Slayer’s march',
    inspiration: 'Giant Slayer–style escalating giant hunt',
    blurb:
      'A risen hill-giant wearing a Bone Crown of Array glass stomps SafeSpace perimeter farms. Track it, bait it, and break the crown before it learns to kneel for Hades.',
    winText: 'The Bone Crown shatters. The giant finally stays buried.',
    sectors: ['crash_flats', 'ash_gate'],
    steps: [
      {
        id: 'gs1', kind: 'check', label: 'Read the giant’s trail',
        place: 'Crash Flats', checkStat: 'spd', tn: 5,
        briefing: 'Wagon-sized footprints and crushed helmets. Scout the trail before dusk.',
        item: 'giant spoor map',
      },
      {
        id: 'gs2', kind: 'combat', label: 'Cull the giant’s scavenger pack',
        place: 'Crash Flats', foes: ['goblin', 'brute', 'swarm'],
        briefing: 'Goblin scavengers and a brute honor-guard feed the giant’s march.',
      },
      {
        id: 'gs3', kind: 'boss', label: 'Break the Bone Crown',
        place: 'Ash Gate', foes: ['brute'],
        briefing: 'Face the crowned giant where the ash wind howls. Crit the crown, not just the flesh.',
        boss: 'karguk',
        special: 'giant_slayer',
      },
    ],
  },

  frozen_ley_flame: {
    id: 'frozen_ley_flame',
    type: 'side',
    title: 'Quest for the Frozen Ley-Flame',
    subtitle: 'Survive the cold song',
    inspiration: 'Quest for the Frozen Flame–style relic pilgrimage through harsh wilds',
    blurb:
      'Elven seers speak of a Frozen Ley-Flame trapped in Whisper Groves ice-glass — a cold fire that can ward a SafeSpace or, if stolen, feed the Array. Claim it for the Compact.',
    winText: 'The Frozen Ley-Flame rides in a sealed lantern toward the nearest SafeSpace.',
    sectors: ['whisper_groves', 'sparkite_cut'],
    steps: [
      {
        id: 'ff1', kind: 'check', label: 'Endure the cold grove',
        place: 'Whisper Groves', checkStat: 'def', tn: 7,
        briefing: 'Frost-bitten ley mist. Stay sealed. Stay warm. Stay marching.',
      },
      {
        id: 'ff2', kind: 'retrieve', label: 'Lift the frozen flame',
        place: 'Whisper Groves', checkStat: 'spd', tn: 5,
        briefing: 'The flame does not burn — it remembers. Lift it without cracking the ice-glass.',
        item: 'Frozen Ley-Flame',
        foes: ['wraith', 'wraith'],
      },
      {
        id: 'ff3', kind: 'escort', label: 'Carry the lantern through forge heat',
        place: 'Sparkite Cut', checkStat: 'def', tn: 5,
        briefing: 'Sparkite heat wants to thaw the ward. Escort the lantern past the Warden’s glare.',
        foes: ['golem', 'shambler'],
      },
    ],
  },

  rebel_cell_signal: {
    id: 'rebel_cell_signal',
    type: 'side',
    title: 'Rebel Cell on Valley Net',
    subtitle: 'Spark of hope protocol',
    inspiration: 'Star Wars RPG rebel / Alliance cell missions',
    blurb:
      'A blacked-out Valley Net cell needs a courier run: smuggle a hope-code past Metro-grade Array drones, light three beacon caches, and get the cell leader out alive.',
    winText: 'Beacons live. The cell is free. Hope-code is on the Net.',
    sectors: ['crash_flats', 'relay_approach'],
    steps: [
      {
        id: 'sw1', kind: 'retrieve', label: 'Smuggle the hope-code',
        place: 'Crash Flats', checkStat: 'spd', tn: 5,
        briefing: 'Hide the code-chip in a helm liner. Do not let the drones sniff encryption.',
        item: 'hope-code chip',
      },
      {
        id: 'sw2', kind: 'sabotage', label: 'Light three beacon caches',
        place: 'Crash Flats', checkStat: 'atk', tn: 5,
        briefing: 'Three caches, three sparks. Array hunters triangulate if you linger.',
        foes: ['swarm', 'necro'],
      },
      {
        id: 'sw3', kind: 'escort', label: 'Extract the cell leader',
        place: 'Relay Approach', checkStat: 'def', tn: 7,
        briefing: 'She will not leave without the last beacon confirmation. Walk her out under fire.',
        foes: ['necro', 'brute'],
      },
    ],
  },

  force_of_the_ley: {
    id: 'force_of_the_ley',
    type: 'side',
    title: 'Force of the Ley',
    subtitle: 'Mystic path',
    inspiration: 'Star Wars Force-user / mystic mentor beats',
    blurb:
      'An elderly Elf mystic says the ley-line can be felt like a living will. Train three disciplines — Sense, Push, Bind — then face a shade that wears your own doubt.',
    winText: 'You hear the ley without drowning in it. The shade dissolves into static.',
    sectors: ['whisper_groves', 'relay_approach'],
    steps: [
      {
        id: 'ly1', kind: 'check', label: 'Sense the current',
        place: 'Whisper Groves', checkStat: 'atk', tn: 5,
        briefing: 'Close your eyes. Do not look for light — listen for intent.',
      },
      {
        id: 'ly2', kind: 'check', label: 'Push against a necro-anchor',
        place: 'Whisper Groves', checkStat: 'atk', tn: 7,
        briefing: 'Will versus wire. Shove the anchor off the root without shattering the tree.',
        foes: ['necro'],
      },
      {
        id: 'ly3', kind: 'boss', label: 'Bind your echo-shade',
        place: 'Relay Approach', foes: ['wraith', 'necro'],
        briefing: 'A shade wearing your stance waits on the relay stairs. Bind it or become it.',
        special: 'mirror_shade',
      },
    ],
  },

  runes_of_the_first_grave: {
    id: 'runes_of_the_first_grave',
    type: 'side',
    title: 'Runes of the First Grave',
    subtitle: 'Ancient sin rising',
    inspiration: 'Rise of the Runelords–style ancient rune evil reawakening',
    blurb:
      'Seven Array runes were carved into James Wright’s first grave. Three have reignited. Trace, break, and bury the rune-song before it teaches every tomb to open on command.',
    winText: 'The rune-song goes quiet. The first grave sleeps again.',
    sectors: ['crash_flats', 'whisper_groves', 'ash_gate'],
    steps: [
      {
        id: 'rn1', kind: 'check', label: 'Translate the grave script',
        place: 'Crash Flats', checkStat: 'atk', tn: 5,
        briefing: 'Dwarven chalk, Elven grammar, human panic. Read carefully.',
        item: 'rune rubbing',
      },
      {
        id: 'rn2', kind: 'sabotage', label: 'Crack the second rune',
        place: 'Whisper Groves', checkStat: 'atk', tn: 7,
        briefing: 'Smash the glyph without completing its circuit.',
        foes: ['wraith', 'shambler'],
      },
      {
        id: 'rn3', kind: 'combat', label: 'Bury the third rune-bearer',
        place: 'Ash Gate', foes: ['necro', 'brute'],
        briefing: 'A necro wears the third rune like a brand. Put bearer and brand down together.',
      },
    ],
  },

  claim_the_safespace: {
    id: 'claim_the_safespace',
    type: 'side',
    title: 'Claim the Frontier SafeSpace',
    subtitle: 'Kingdom in a can',
    inspiration: 'Kingmaker–style claim/hold/stabilize loop',
    blurb:
      'Angel Good authorized a new SafeSpace hex on the map. Clear threats, raise a banner, and hold one night against a test wave so refugees can move in.',
    winText: 'Banner up. Wards humming. The hex is Compact ground.',
    sectors: ['sparkite_cut', 'ash_gate'],
    steps: [
      {
        id: 'km1', kind: 'combat', label: 'Clear the hex',
        place: 'Sparkite Cut', foes: ['goblin', 'shambler', 'golem'],
        briefing: 'No settlers until the rocks stop biting.',
      },
      {
        id: 'km2', kind: 'check', label: 'Raise the Compact banner',
        place: 'Sparkite Cut', checkStat: 'def', tn: 5,
        briefing: 'Plant the banner. Share water. Swear the hex open.',
        item: 'Compact banner',
      },
      {
        id: 'km3', kind: 'combat', label: 'Hold the night wave',
        place: 'Ash Gate', foes: ['swarm', 'swarm', 'brute', 'necro'],
        briefing: 'One night. One wave. No race abandons another.',
      },
    ],
  },

  crimson_council_mask: {
    id: 'crimson_council_mask',
    type: 'side',
    title: 'Mask of the Crimson Council',
    subtitle: 'Throne-room knives',
    inspiration: 'Curse of the Crimson Throne–style political intrigue',
    blurb:
      'Someone on the Colonial Council is feeding SafeSpace schedules to the Array. Unmask the traitor at a formal hearing without starting a civil war.',
    winText: 'The mask drops. The traitor is named. The Council still stands.',
    sectors: ['crash_flats', 'relay_approach'],
    steps: [
      {
        id: 'cc1', kind: 'check', label: 'Gather whispered proof',
        place: 'Crash Flats', checkStat: 'spd', tn: 5,
        briefing: 'Listen in mess lines. Bribe with glow-rations. Do not spook the guilty.',
        item: 'schedule leak slate',
      },
      {
        id: 'cc2', kind: 'choice', label: 'Confront or shadow',
        place: 'Crash Flats', checkStat: 'atk', tn: 7,
        briefing: 'Confront in public for honor, or shadow for certainty. Either path risks blood.',
      },
      {
        id: 'cc3', kind: 'combat', label: 'Survive the hearing ambush',
        place: 'Relay Approach', foes: ['necro', 'brute', 'swarm'],
        briefing: 'The traitor’s insurance policy arrives mid-sentence. Protect the President’s chair.',
      },
    ],
  },

  iron_ghost_in_the_net: {
    id: 'iron_ghost_in_the_net',
    type: 'side',
    title: 'Iron Ghost in the Net',
    subtitle: 'Machine god fragment',
    inspiration: 'Iron Gods–style tech/AI dungeon crawl',
    blurb:
      'A splinter of pre-voyage AI — not MERCENARY, not Hades — haunted Valley Net relays. Dive the machine tomb, bargain or battle, and decide whether to free it or cage it.',
    winText: 'The Iron Ghost is contained — or allied. The Net breathes cleaner.',
    sectors: ['sparkite_cut', 'relay_approach'],
    steps: [
      {
        id: 'ig1', kind: 'check', label: 'Jack the machine tomb',
        place: 'Sparkite Cut', checkStat: 'atk', tn: 7,
        briefing: 'Dwarven cables, human passwords, Elven caution. Jack in.',
        item: 'tomb access key',
      },
      {
        id: 'ig2', kind: 'combat', label: 'Fight the defense drones',
        place: 'Sparkite Cut', foes: ['golem', 'swarm', 'golem'],
        briefing: 'The ghost does not trust soft hands. Prove you are not Hades.',
      },
      {
        id: 'ig3', kind: 'choice', label: 'Free or cage the ghost',
        place: 'Relay Approach', checkStat: 'def', tn: 7,
        briefing: 'Freedom may help shut the necromantic relay. A cage may keep tomorrow safer.',
        foes: ['necro'],
      },
    ],
  },

  crusade_of_shared_blood: {
    id: 'crusade_of_shared_blood',
    type: 'side',
    title: 'Crusade of Shared Blood',
    subtitle: 'Righteous march',
    inspiration: 'Wrath of the Righteous–style holy war against planar/undead evil',
    blurb:
      'The Compact calls a short crusade: bless three waystones with mixed-race blood oaths, then charge a wound in the world where the Array bleeds risen endlessly.',
    winText: 'Waystones blaze. The wound scabs. The crusade holds — for now.',
    sectors: ['whisper_groves', 'ash_gate', 'relay_approach'],
    steps: [
      {
        id: 'cr1', kind: 'check', label: 'Bless the grove waystone',
        place: 'Whisper Groves', checkStat: 'def', tn: 5,
        briefing: 'Elf, human, dwarf, orc — one cut, one cup, one stone.',
      },
      {
        id: 'cr2', kind: 'combat', label: 'Bless the ash waystone under fire',
        place: 'Ash Gate', foes: ['brute', 'shambler', 'necro'],
        briefing: 'Same oath, worse weather. Hold the circle.',
      },
      {
        id: 'cr3', kind: 'boss', label: 'Charge the Array wound',
        place: 'Relay Approach', foes: ['swarm', 'necro', 'brute'],
        briefing: 'The wound vomits risen. Close it with sparkite, oath, and violence.',
        boss: 'titan',
      },
    ],
  },

  sky_raiders_of_giantess: {
    id: 'sky_raiders_of_giantess',
    type: 'side',
    title: 'Sky-Raiders under Giantess',
    subtitle: 'Shackles in orbit',
    inspiration: 'Skull & Shackles–style pirate crew / ship raids',
    blurb:
      'Raiders in jury-rigged drop-skiffs prey on Compact convoys beneath Giantess’s storms. Board their flag-skiff, free the captives, and decide the captain’s fate.',
    winText: 'Captives freed. Flag-skiff grounded. The sky-road is Compact again.',
    sectors: ['crash_flats', 'ash_gate'],
    steps: [
      {
        id: 'sk1', kind: 'check', label: 'Intercept a raider skiff',
        place: 'Crash Flats', checkStat: 'spd', tn: 7,
        briefing: 'Hook lines, bad gravity, worse manners.',
      },
      {
        id: 'sk2', kind: 'combat', label: 'Free the hold captives',
        place: 'Crash Flats', foes: ['goblin', 'brute', 'goblin'],
        briefing: 'Cut collars. Keep the skiff flying until the last civilian is off.',
      },
      {
        id: 'sk3', kind: 'choice', label: 'Judge the sky-captain',
        place: 'Ash Gate', checkStat: 'atk', tn: 5,
        briefing: 'Parley, prison, or the long fall. The Compact is watching.',
        foes: ['brute'],
      },
    ],
  },
};

export const MAIN_QUEST_ID = 'necromantic_relay';

export const SIDE_QUEST_IDS = Object.keys(QUESTS).filter((id) => QUESTS[id].type === 'side');

export function getQuest(id) {
  return QUESTS[id] || null;
}

export function listSideQuests() {
  return SIDE_QUEST_IDS.map((id) => QUESTS[id]);
}

/**
 * Pick the main quest plus `sideCount` random side quests (no duplicates).
 */
export function pickQuestBundle(rng = Math.random, sideCount = 3) {
  const main = QUESTS[MAIN_QUEST_ID];
  const pool = SIDE_QUEST_IDS.slice();
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const sides = pool.slice(0, Math.max(0, Math.min(sideCount, pool.length))).map((id) => QUESTS[id]);
  return { main, sides, all: [main, ...sides] };
}

/** Flatten steps with quest metadata for the engine. */
export function expandQuestSteps(bundle) {
  const out = [];
  for (const quest of bundle.all) {
    quest.steps.forEach((step, index) => {
      out.push({
        ...step,
        questId: quest.id,
        questTitle: quest.title,
        questType: quest.type,
        stepIndex: index,
        stepCount: quest.steps.length,
        isFinale: !!step.finale || (quest.type === 'main' && index === quest.steps.length - 1),
      });
    });
  }
  return out;
}
