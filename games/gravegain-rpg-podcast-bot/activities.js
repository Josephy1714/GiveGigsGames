/**
 * Non-combat podcast activities mixed into every episode:
 * roleplay, meta-banter (modern life vs MoonRock), merchant talk, resting.
 * Combat stays in the quest/session combat loop.
 */

export const ACTIVITY_KINDS = ['roleplay', 'banter', 'merchant', 'rest', 'combat'];

/** In-world NPC roleplay prompts (IC). */
export const ROLEPLAY_BEATS = [
  {
    npc: 'Queen Aelindra',
    hook: 'The Elf queen asks why you still wear a sealed helm in her grove.',
    prompts: [
      'Explain the ninety-second rule without panicking the court.',
      'Ask what the Mother Tree dreams about when Giantess storms.',
      'Offer a Compact oath cup and wait for her answer.',
    ],
  },
  {
    npc: 'Forgemaster Borin',
    hook: 'Borin wants to know if sparkite should arm the living or starve the Array.',
    prompts: [
      'Argue for arming SafeSpaces first.',
      'Argue for starving the relay tonight.',
      'Admit you do not know and ask for dwarven counsel.',
    ],
  },
  {
    npc: 'Warchief Groknak',
    hook: 'Groknak demands you name one risen orc you put down — and how you felt.',
    prompts: [
      'Tell the truth and keep your voice steady.',
      'Refuse the spectacle and offer silence as respect.',
      'Ask Groknak to speak a name first.',
    ],
  },
  {
    npc: 'President Angel Good',
    hook: 'Angel Good needs a public line for the Council cameras.',
    prompts: [
      'Give a hopeful soundbite about the Compact.',
      'Give a hard soundbite about Hades.',
      'Refuse cameras and ask for a private briefing.',
    ],
  },
  {
    npc: 'Valley Net Dispatcher',
    hook: 'A calm voice on the Net asks if you are still “people” after so many kills.',
    prompts: [
      'Say yes — the living stand together.',
      'Say you are tired and still marching.',
      'Ask the dispatcher the same question back.',
    ],
  },
  {
    npc: 'Refugee child at SafeSpace Three',
    hook: 'A kid asks if zombies can dream of Earth.',
    prompts: [
      'Tell a gentle lie.',
      'Tell a careful truth.',
      'Change the subject to glow-rations and games.',
    ],
  },
  {
    npc: 'Mirathiel’s echo (memory, not enemy)',
    hook: 'A soft grove-voice asks forgiveness for what the Array made of her.',
    prompts: [
      'Offer forgiveness in the Compact’s name.',
      'Say forgiveness is not yours to give.',
      'Ask what she needs put to rest.',
    ],
  },
  {
    npc: 'Arty Fisher',
    hook: 'Arty wants a confession: did you ignore a warning light to move faster?',
    prompts: [
      'Confess and take the blame.',
      'Defend the call under fire.',
      'Ask what warning he ignored on the voyage.',
    ],
  },
];

/** Out-of-character / table banter — modern life vs the game, classic RPG podcast energy. */
export const META_BANTER = [
  'If MoonRock had group chats, this party would be on mute for lore dumping.',
  'This sealed-helm rule is just adulting, but with more zombies.',
  'My day job Slack is less organized than this initiative order.',
  'Comparing rent prices to KillCredits — KillCredits win, somehow.',
  'Giantess in the sky is giving me “weather app anxiety” vibes.',
  'I keep wanting to put this combat on a shared Google Sheet.',
  'Modern life tip: hydrate. MoonRock tip: hydrate inside the helmet.',
  'This feels like a road trip podcast, except the car is undead.',
  'If Hades had LinkedIn, his headline would be “Death? Solved.”',
  'I’m side-eyeing my grocery list the same way I side-eye this goblin.',
  'Can we talk about how “Compact Rest” is just a power nap with branding?',
  'This banter break is sponsored by emotional damage and d6s.',
  'In real life I miss texts. Here I miss attacks of opportunity we do not have.',
  'The Array is basically malware with a choir.',
  'SafeSpace sounds like a marketing term and also the only good idea on this moon.',
  'I would absolutely rate this forge on a review app and then get chased.',
  'Modern commute vs ley-line march: at least the risen do not merge without signaling… much.',
  'If this were a Zoom call, Mirathiel would be the one who never turns the camera on.',
  'Shout-out to everyone eating snacks while we narrate trauma.',
  'Rules lawyer moment: feelings are not a dump stat, but I dumped them anyway.',
  'This is the part of the episode where someone compares undeath to email backlog.',
  'I keep calling sparkite “batteries” and Borin keeps correcting me in my soul.',
  'Table talk: would you rather fight one Gate Titan or answer group-chat logistics forever?',
  'My character is braver than me at dentist appointments.',
  'We are speedrunning found family like it is a seasonal anime.',
];

export const MERCHANTS = [
  {
    name: 'Noodle Vendor Kesh',
    stock: ['glow-ramen', 'helm wipes', 'questionable skewers'],
    lines: [
      'Glow-ramen is half off if you do not ask why it glows.',
      'I take KillCredits, moonstone chips, or a good story.',
      'That brute grease on your boots will cost you an upsell.',
    ],
  },
  {
    name: 'Forge-Counter Silda',
    stock: ['sparkite nail', 'shield strap', 'sealed gasket'],
    lines: [
      'Gaskets save lungs. Lungs save Compact oaths. Buy two.',
      'If it is dwarven-made, it outlives your excuses.',
      'Warden scrap sells hot. Morally lukewarm.',
    ],
  },
  {
    name: 'Grove Apothecary Lirien',
    stock: ['grove salve', 'focus tea', 'anti-spore veil'],
    lines: [
      'Salve first, sarcasm second.',
      'This tea makes the ley quieter. Or louder. Consent matters.',
      'I do not haggle with people who tracked ash into my moss.',
    ],
  },
  {
    name: 'Undercity Fixer Marlow',
    stock: ['map scrap', 'quiet boots', 'favor chip'],
    lines: [
      'Quiet boots: for sneaking past risen and landlords.',
      'A favor chip buys one question. Choose boringly.',
      'I knew Hades was trouble when he tipped in theories.',
    ],
  },
  {
    name: 'Orbital Surplus Cart',
    stock: ['spare visor', 'ration brick', 'signal flare'],
    lines: [
      'Everything fell off a dropship. Everything is “as-is.”',
      'Flares attract help or swarms. Entertainment either way.',
      'Visors are scratched. So is destiny.',
    ],
  },
];

export const REST_ACTIVITIES = [
  {
    label: 'Campfire under Giantess',
    beats: [
      'Share a story from Earth that might be a lie.',
      'Clean a helm seal while someone hums badly.',
      'Argue whether stars look friendlier than Giantess.',
    ],
  },
  {
    label: 'SafeSpace mess line',
    beats: [
      'Trade glow-rations like baseball cards.',
      'Listen to a refugee’s commute story that involves drones.',
      'Take a four-minute nap against a warm conduit.',
    ],
  },
  {
    label: 'Weapon maintenance circle',
    beats: [
      'Name your weapon something embarrassing.',
      'Oil a blade and confess a miss from last fight.',
      'Let the sapper “improve” something against advice.',
    ],
  },
  {
    label: 'Compact stretch and breath',
    beats: [
      'Count breaths inside the helm — slow, sealed, alive.',
      'Do the dwarf stretch that looks like a threat display.',
      'The elf leads a stillness drill; the orc pretends not to like it.',
    ],
  },
  {
    label: 'Journal and jokes',
    beats: [
      'Write three lines in a chronicle. Scribble a fourth joke.',
      'Draw the boss badly on a ration wrapper.',
      'Vote on the episode title before the episode ends.',
    ],
  },
];

function pick(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}

/**
 * Build a short multi-line activity scene as event partials (no ids yet).
 */
export function buildActivityScene(kind, cast, tone, place, rng, questMeta = {}) {
  const events = [];
  const pcs = cast.party.filter((p) => p.alive);
  if (!pcs.length) return events;
  const a = pick(pcs, rng);
  const b = pcs.length > 1 ? pick(pcs.filter((p) => p.id !== a.id), rng) : null;
  const base = { tone, place, ...questMeta };

  if (kind === 'roleplay') {
    const beat = pick(ROLEPLAY_BEATS, rng);
    const prompt = pick(beat.prompts, rng);
    events.push({
      kind: 'roleplay', role: 'dm', speakerId: 'dm', voice: cast.dm.voice, ...base,
      name: cast.dm.name, enemy: beat.npc, item: beat.hook,
    });
    events.push({
      kind: 'roleplay', role: 'player', speakerId: a.id, voice: a.voice, ...base,
      name: a.name, className: a.className, raceName: a.raceName, hp: a.hp,
      enemy: beat.npc, item: prompt,
    });
    if (b) {
      events.push({
        kind: 'roleplay', role: 'player', speakerId: b.id, voice: b.voice, ...base,
        name: b.name, className: b.className, raceName: b.raceName, hp: b.hp,
        enemy: beat.npc, item: `Reacting to ${a.name} — stay in character.`,
      });
    }
    return events;
  }

  if (kind === 'banter') {
    const line = pick(META_BANTER, rng);
    events.push({
      kind: 'banter', role: 'player', speakerId: a.id, voice: a.voice, ...base,
      name: a.name, className: a.className, raceName: a.raceName, hp: a.hp,
      item: line, enemy: 'table talk',
    });
    if (b) {
      events.push({
        kind: 'banter', role: 'player', speakerId: b.id, voice: b.voice, ...base,
        name: b.name, className: b.className, raceName: b.raceName, hp: b.hp,
        item: pick(META_BANTER, rng), enemy: 'modern life',
      });
    }
    events.push({
      kind: 'banter', role: 'dm', speakerId: 'dm', voice: cast.dm.voice, ...base,
      name: cast.dm.name, item: 'Okay — back to MoonRock before the risen file a union grievance.',
    });
    return events;
  }

  if (kind === 'merchant') {
    const shop = pick(MERCHANTS, rng);
    const goods = pick(shop.stock, rng);
    events.push({
      kind: 'merchant', role: 'dm', speakerId: 'dm', voice: cast.dm.voice, ...base,
      name: cast.dm.name, enemy: shop.name, item: `${shop.name} waves you over near ${place}.`,
    });
    events.push({
      kind: 'merchant', role: 'dm', speakerId: 'dm', voice: cast.dm.voice, ...base,
      name: shop.name, enemy: shop.name, item: pick(shop.lines, rng),
    });
    events.push({
      kind: 'merchant', role: 'player', speakerId: a.id, voice: a.voice, ...base,
      name: a.name, className: a.className, raceName: a.raceName, hp: a.hp,
      enemy: shop.name, item: goods,
    });
    if (b) {
      events.push({
        kind: 'banter', role: 'player', speakerId: b.id, voice: b.voice, ...base,
        name: b.name, className: b.className, raceName: b.raceName,
        item: `Haggle assist — do we really need ${goods}?`,
        enemy: shop.name,
      });
    }
    return events;
  }

  if (kind === 'rest') {
    const rest = pick(REST_ACTIVITIES, rng);
    events.push({
      kind: 'rest', role: 'dm', speakerId: 'dm', voice: cast.dm.voice, ...base,
      name: cast.dm.name, item: `Downtime: ${rest.label} at ${place}.`,
    });
    for (const beat of rest.beats) {
      const who = pick(pcs, rng);
      events.push({
        kind: 'rest', role: 'player', speakerId: who.id, voice: who.voice, ...base,
        name: who.name, className: who.className, raceName: who.raceName, hp: who.hp,
        item: beat,
      });
    }
    events.push({
      kind: 'heal', role: 'dm', speakerId: 'dm', voice: cast.dm.voice, ...base,
      name: cast.dm.name, damage: 2, hp: a.hp,
      item: 'Rest restores a little grit and a lot of banter.',
    });
    return events;
  }

  // combat is handled by the main loop; stub narration only
  events.push({
    kind: 'encounter', role: 'dm', speakerId: 'dm', voice: cast.dm.voice, ...base,
    name: cast.dm.name, item: 'Steel time — dice out.',
  });
  return events;
}

/** Weighted pick for between-quest color. */
export function pickActivityKind(rng, { favorRest = false } = {}) {
  const bag = favorRest
    ? ['rest', 'rest', 'banter', 'roleplay', 'merchant', 'banter']
    : ['banter', 'banter', 'roleplay', 'merchant', 'rest', 'roleplay', 'banter'];
  return pick(bag, rng);
}
