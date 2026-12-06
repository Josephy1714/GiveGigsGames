// Mission 08 · Undercity Uprising — design pack (city-data.js m8).
export const MISSION_SCRIPT = {
  id: 'm8',
  sagaAct: 3,
  sagaBeat: 'canal uprising',
  title: '08 · Undercity Uprising',
  giver: 'Bio-Dome Curator',
  voiceRole: 'curator',
  brief: 'Three barricades, three warlords. Break the Undercity siege.',
  briefLong:
    'Smugglers mutinied after the Genome heist — three EMP barricades under Georgetown, each with a canal warlord. ' +
    'The Curator arms you to break barricades at depth, warrens, and the executive underpass, then scatter before Metro-Sec floods the tunnels.',
  objectiveText: 'Break all three barricades.',
  objectiveDetail: 'Barricade 1 Georgetown depth → barricade 2 canal warrens → barricade 3 executive underpass → crackdown evasion.',
  district: 'georgetown',
  steps: [
    {
      index: 0, type: 'clear', x: -552, z: 296, requireVehicle: 'none', killCount: 3,
      prompt: 'Break barricade 1 · Georgetown depth (0/3)',
      flavor: 'Warlord “Depth” Voss rigs holo-canal jacks.',
      tips: 'Wanted +2 on first breach.',
    },
    {
      index: 1, type: 'clear', x: -664, z: 512, requireVehicle: 'none', killCount: 3,
      prompt: 'Break barricade 2 · canal warrens (0/3)',
      flavor: 'Warlord “Silt” Park runs drone ferry guns along the warrens.',
      tips: 'Mid cue after first barricade — tunnels rumble.',
    },
    {
      index: 2, type: 'clear', x: -408, z: 192, requireVehicle: 'none', killCount: 3,
      prompt: 'Break barricade 3 · executive underpass (0/3)',
      flavor: 'Warlord “Ledger” Kim holds the Canal Ledger shard hostage.',
      tips: 'Ties to LORE shard-06 smuggler routes.',
    },
    {
      index: 3, type: 'lose_wanted', x: -200, z: 120, requireVehicle: 'none',
      prompt: 'Scatter before the crackdown',
      flavor: 'Grate lifts to surface alleys — clear stars before drones seal lids.',
      tips: 'Finale beat of act 3 infiltration fantasy.',
    },
  ],
  voice: { briefingCue: 0, midAfterStepIndex: 0, completeCue: 2 },
  failStates: ['killed', 'busted', 'timeout', 'abandoned'],
  hooks: { reward: 1400, wantedDelta: 32, unlocks: 'm9', lore: 'shard-06 canal ledger', prereq: 'm7' },
  connections: { foreshadows: ['m10'], paysOff: ['m3'], cast: ['Bio-Dome Curator', 'Warlords Voss / Park / Kim'] },
  codex: {
    headline: 'You Lit the Fuse',
    body: 'Freeing the Undercity buys canal allies — and puts the executive underpass on every bounty board.',
  },
  audio: { radio: 'lofi', sting: 'grate-descent' },
  voiceCues: ['m8-briefing.wav', 'm8-mid.wav', 'm8-complete.wav'],
};