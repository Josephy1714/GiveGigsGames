// Mission 02 · Senate Subpoena — design pack (city-data.js m2).
export const MISSION_SCRIPT = {
  id: 'm2',
  sagaAct: 1,
  sagaBeat: 'political violence',
  title: '02 · Senate Subpoena',
  giver: 'Senator Vance',
  voiceRole: 'vance',
  brief: 'Bury the lobbyist convoy at Dupont Circle before it reaches Union Station.',
  briefLong:
    'Senator Vance cannot vote against the orbital cartel in public — so she subpoenas them in blood. ' +
    'Two convoy legs: smash the Dupont war-room motorcade, intercept the runner sprinting for Union Station mag-rail, ' +
    'then cool down before Capitol Dome news drones tag your plate.',
  objectiveText: 'Hit both convoy stops, then vanish.',
  objectiveDetail: 'Dupont ambush (on foot) → Union approach intercept → lose Senate heat downtown.',
  district: 'dupont',
  steps: [
    {
      index: 0, type: 'reach', x: -224, z: 704, requireVehicle: 'none',
      prompt: 'Ambush the convoy at Dupont Circle',
      flavor: 'Dupont rotunda — lobbyists trade districts like NFT deeds.',
      tips: 'Reach trigger adds +2 wanted; bring iron.',
    },
    {
      index: 1, type: 'reach', x: 320, z: 560, requireVehicle: 'none',
      prompt: 'Intercept the runner near Union approach',
      flavor: 'Mag-rail spires gleam; the runner carries a quantum ledger wristcase.',
      tips: 'Mid voice fires after Dupont — chase leg is time-sensitive.',
    },
    {
      index: 2, type: 'lose_wanted', x: 96, z: 420, requireVehicle: 'none',
      prompt: 'Lose the Senate heat',
      flavor: 'Federal triangle parking decks swallow stars if you stay off main arteries.',
      tips: 'All wanted must clear before the zone validates.',
    },
  ],
  voice: { briefingCue: 0, midAfterStepIndex: 0, completeCue: 2 },
  failStates: ['killed', 'busted', 'timeout', 'abandoned'],
  hooks: { reward: 500, wantedDelta: 22, unlocks: 'm3', lore: 'shard-04 k-street memo', prereq: 'm1' },
  connections: { foreshadows: ['m5', 'm10'], paysOff: ['m1'], cast: ['Senator Vance'] },
  codex: {
    headline: 'Subpoena by Muzzle Flash',
    body: 'The Senate cannot regulate orbitals — but it can hire you to erase their lobbyists on camera delay.',
  },
  audio: { radio: 'kstreet', sting: 'blockade-alarm' },
  voiceCues: ['m2-briefing.wav', 'm2-mid.wav', 'm2-complete.wav'],
};