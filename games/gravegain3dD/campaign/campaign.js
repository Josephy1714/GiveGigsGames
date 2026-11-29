// GraveGain 3dD — campaign pack: 10-mission future-crime saga.
// Companion to city-data.js MISSIONS (m1-m10) and voices.js VOICE_LINES.
// Engine contract: step types reach/drive/checkpoint/race_start/lose_wanted only;
// mission state activeMissionIdx/missionStep/completedMissions/missionWanted (main.js).
// Prior design proposals that collided on one id (Iron Harvest / Glass House /
// Drone Siege / Precinct Storm on m6; Vault Dive on m8) are recorded as alternates
// in docs below — shipped ids below match city-data.js exactly.
export const CAMPAIGN = {
  version: '0.14.0',
  saga: 'future crime',
  missions: [
    {
      id: 'm1', title: '01 · Diplomatic Immunity', giver: 'Chief of Staff',
      brief: 'Steal a Cyber-Cruiser from K Street, ghost the heat, deliver to the White House Citadel.',
      objectiveText: 'Hijack a vehicle and reach the White House Citadel.',
      beats: [
        'Jack a Cyber-Cruiser on K Street (184,472, drive/any).',
        'Ghost the Metro-Sec heat (-40,152, lose_wanted).',
        'Deliver to the White House Citadel approach (-40,312, drive/any).',
      ],
      failStates: ['killed', 'busted', 'timeout', 'abandoned'],
      hooks: { reward: 350, wantedDelta: 15, unlocks: 'm2', lore: null },
      audio: { radio: 'synth', sting: 'blackout-resume' },
      voiceCues: ['m1-briefing.wav', 'm1-mid.wav', 'm1-complete.wav'],
    },
    {
      id: 'm2', title: '02 · Senate Subpoena', giver: 'Senator Vance',
      brief: 'Bury the lobbyist convoy at Dupont Circle before it reaches Union Station.',
      objectiveText: 'Hit both convoy stops, then vanish.',
      beats: [
        'Ambush the convoy at Dupont Circle (-224,704, reach).',
        'Intercept the runner near Union approach (320,560, reach).',
        'Lose the Senate heat (96,420, lose_wanted).',
      ],
      failStates: ['killed', 'busted', 'timeout', 'abandoned'],
      hooks: { reward: 500, wantedDelta: 22, unlocks: 'm3', lore: null },
      audio: { radio: 'kstreet', sting: 'blockade-alarm' },
      voiceCues: ['m2-briefing.wav', 'm2-mid.wav', 'm2-complete.wav'],
    },
    {
      id: 'm3', title: '03 · Tidal Extraction', giver: 'Bio-Dome Curator',
      brief: 'Take back the Cherry-Blossom Genome core from the Jefferson Bio-Rotunda.',
      objectiveText: 'Breach the Bio-Rotunda and exfiltrate with the core.',
      beats: [
        'Breach the Jefferson Bio-Rotunda (-184,-388, reach).',
        'Exfiltrate through the Tidal Basin (-46,-168, reach).',
        'Go dark in the Mall canopy (-120,40, lose_wanted).',
      ],
      failStates: ['killed', 'busted', 'timeout', 'abandoned'],
      hooks: { reward: 700, wantedDelta: 25, unlocks: 'm4', lore: 'shard-03 tidal blueprint' },
      audio: { radio: 'neojazz', sting: 'spore-hold' },
      voiceCues: ['m3-briefing.wav', 'm3-mid.wav', 'm3-complete.wav'],
    },
    {
      id: 'm4', title: '04 · Pentagon Blackout', giver: 'Director Kael',
      brief: 'South Bank Neo-Pentagon went dark. Four rogue guns. Lights out.',
      objectiveText: 'Storm the Pentagon courtyard and escape.',
      beats: [
        'Breach the Neo-Pentagon gate (-304,-640, reach).',
        'Clear the courtyard squad (-220,-560, reach).',
        'Escape in any vehicle (-80,-420, drive/any).',
        'Drop the military heat (40,-240, lose_wanted).',
      ],
      failStates: ['killed', 'busted', 'timeout', 'abandoned'],
      hooks: { reward: 1100, wantedDelta: 35, unlocks: 'm5', lore: 'shard-05 ping grid' },
      audio: { radio: 'news', sting: 'blackout-surge' },
      voiceCues: ['m4-briefing.wav', 'm4-mid.wav', 'm4-complete.wav'],
    },
    {
      id: 'm5', title: '05 · Exodus Launchpad Heist', giver: 'Orbital Syndicate',
      brief: 'Crack the cryo-fuel manifest at LuckyStarShip420 Pad.',
      objectiveText: 'Hit the pad, crack the manifest, run the perimeter.',
      beats: [
        'Storm Pad 420 security (632,-640, drive/any).',
        'Crack the fuel manifest (520,-560, reach).',
        'Outrun the orbital lockdown (320,-420, lose_wanted).',
      ],
      failStates: ['killed', 'busted', 'timeout', 'abandoned'],
      hooks: { reward: 1600, wantedDelta: 40, unlocks: 'm6', lore: 'exodus manifest' },
      audio: { radio: 'orbital', sting: 'lockdown-clock' },
      voiceCues: ['m5-briefing.wav', 'm5-mid.wav', 'm5-complete.wav'],
    },
    {
      id: 'm6', title: '06 · Neon Rain Requiem', giver: 'Georgetown Fixer',
      brief: 'A K-Street snitch runs with your bounty. Chase him through the neon rain.',
      objectiveText: 'Run down the snitch, then disappear.',
      beats: [
        'Chase the snitch down K Street (144,592, drive/any).',
        'Cut him off at the metro totem (-32,512, reach).',
        'Vanish into the canal quarter (-200,420, lose_wanted).',
      ],
      failStates: ['killed', 'busted', 'timeout', 'abandoned'],
      hooks: { reward: 900, wantedDelta: 28, unlocks: 'm7', lore: null },
      // Alternates proposed for this slot but NOT shipped (id collision):
      // Iron Harvest (Bio-Dome rig run), Glass House Double-Down (casino vault),
      // Drone Siege (Capitol dome fight), Precinct Storm (see m9).
      audio: { radio: 'synth', sting: 'rain-chase' },
      voiceCues: ['m6-briefing.wav', 'm6-mid.wav', 'm6-complete.wav'],
    },
    {
      id: 'm7', title: '07 · Ghost Convoy GP', giver: 'Orbital Syndicate',
      brief: 'Potomac street circuit. Beat the drone pacers gate by gate.',
      objectiveText: 'Win the Ghost Convoy Grand Prix.',
      beats: [
        'Line up on the Potomac grid (60,-40, race_start/ground).',
        'Gate 2 · riverside sweeper (220,-120, checkpoint/ground).',
        'Final gate · blossom straight (-140,-180, checkpoint/ground).',
      ],
      failStates: ['killed', 'timeout', 'abandoned'],
      hooks: { reward: 1200, wantedDelta: 20, timeLimit: 240, unlocks: 'm8', lore: null },
      audio: { radio: 'gogo', sting: 'gate-chime' },
      voiceCues: ['m7-briefing.wav', 'm7-mid.wav', 'm7-complete.wav'],
    },
    {
      id: 'm8', title: '08 · Undercity Uprising', giver: 'Bio-Dome Curator',
      brief: 'Three barricades, three warlords. Break the Undercity siege.',
      objectiveText: 'Break all three barricades.',
      beats: [
        'Break barricade 1 · Georgetown depth (-552,296, reach).',
        'Break barricade 2 · canal warrens (-664,512, reach).',
        'Break barricade 3 · executive underpass (-408,192, reach).',
        'Scatter before the crackdown (-200,120, lose_wanted).',
      ],
      failStates: ['killed', 'busted', 'timeout', 'abandoned'],
      hooks: { reward: 1400, wantedDelta: 32, unlocks: 'm9', lore: 'shard-06 canal ledger' },
      audio: { radio: 'lofi', sting: 'grate-descent' },
      voiceCues: ['m8-briefing.wav', 'm8-mid.wav', 'm8-complete.wav'],
    },
    {
      id: 'm9', title: '09 · Precinct Storm', giver: 'Director Kael',
      brief: 'Precinct 9 holds our people. Storm the lockup, then ghost.',
      objectiveText: 'Storm Precinct 9 and lose the heat.',
      beats: [
        'Breach Precinct 9 lockup (336,272, reach).',
        'Exfiltrate the freed crew (544,376, drive/any).',
        'Ghost a 4-star manhunt (240,120, lose_wanted).',
      ],
      failStates: ['killed', 'busted', 'timeout', 'abandoned'],
      hooks: { reward: 1700, wantedDelta: 38, unlocks: 'm10', lore: 'shard-07 treaty cache' },
      audio: { radio: 'news', sting: 'sally-port-ram' },
      voiceCues: ['m9-briefing.wav', 'm9-mid.wav', 'm9-complete.wav'],
    },
    {
      id: 'm10', title: '10 · Orbital Reckoning', giver: 'Orbital Syndicate',
      brief: 'The traitor, the vault, the shuttle. End it at Pad 420 before liftoff.',
      objectiveText: 'Finish the reckoning at Pad 420.',
      beats: [
        'Return to Pad 420 — loud (632,-640, drive/any).',
        'Crack the orbital vault (420,-520, reach).',
        'Stop the traitor at the shuttle (240,-420, reach).',
        'Disappear — become legend (0,-200, lose_wanted).',
      ],
      failStates: ['killed', 'busted', 'timeout', 'abandoned'],
      hooks: { reward: 2500, wantedDelta: 45, timeLimit: 360, unlocks: 'new-game-plus', lore: 'voss auction ledger' },
      // Engine note: finale combat beats use type reach + enemies, never
      // type eliminate (no dispatcher support in main.js).
      audio: { radio: 'orbital', sting: 'auction-close' },
      voiceCues: ['m10-briefing.wav', 'm10-mid.wav', 'm10-complete.wav'],
    },
  ],
};
