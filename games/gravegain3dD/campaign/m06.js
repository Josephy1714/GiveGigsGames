// Mission 06 · Neon Rain Requiem — design pack (city-data.js m6).
export const MISSION_SCRIPT = {
  id: 'm6',
  sagaAct: 2,
  sagaBeat: 'betrayal chase',
  title: '06 · Neon Rain Requiem',
  giver: 'Georgetown Fixer',
  voiceRole: 'fixer',
  brief: 'A K-Street snitch runs with your bounty. Chase him through the neon rain.',
  briefLong:
    'The manifest you stole at Pad 420 never reached the syndicate vault — a K-Street snitch skimmed the hash and listed you on the bounty wire. ' +
    'Georgetown Fixer wants him dead, not paid: run him down on K Street in any ride, cut him off at the metro totem on foot, ' +
    'then sink into the Holo-Canal quarter before bounty hunters sync your face.',
  objectiveText: 'Run down the snitch, then disappear.',
  objectiveDetail: 'Vehicle chase on K Street → totem intercept → canal quarter cool-down.',
  district: 'kstreet',
  steps: [
    {
      index: 0, type: 'drive', x: 144, z: 592, requireVehicle: 'any',
      prompt: 'Chase the snitch down K Street',
      flavor: 'Neon rain washes the arcology — his taillights flicker violet.',
      tips: 'Wanted +2; any ground vehicle.',
    },
    {
      index: 1, type: 'reach', x: -32, z: 512, requireVehicle: 'none',
      prompt: 'Cut him off at the metro totem',
      flavor: 'Totem holos scream news alerts about your Pad 420 job.',
      tips: 'Mid cue: backup incoming — close distance fast.',
    },
    {
      index: 2, type: 'lose_wanted', x: -200, z: 420, requireVehicle: 'none',
      prompt: 'Vanish into the canal quarter',
      flavor: 'Georgetown Holo-Canal mist fries plate readers.',
      tips: 'Clear all stars among the smuggler walkways.',
    },
  ],
  voice: { briefingCue: 0, midAfterStepIndex: 0, completeCue: 2 },
  failStates: ['killed', 'busted', 'timeout', 'abandoned'],
  hooks: { reward: 900, wantedDelta: 28, unlocks: 'm7', lore: 'shard-04 k-street memo', prereq: 'm5' },
  connections: { foreshadows: ['m10'], paysOff: ['m5'], cast: ['Georgetown Fixer'] },
  codex: {
    headline: 'Rain Washes Everything',
    body: 'The snitch sold your manifest slice — syndicate trust in you fractures until the finale reckoning.',
  },
  audio: { radio: 'synth', sting: 'rain-chase' },
  voiceCues: ['m6-briefing.wav', 'm6-mid.wav', 'm6-complete.wav'],
  alternatesNotShipped: [
    'Iron Harvest (Bio-Dome rig run)',
    'Glass House Double-Down (casino vault)',
    'Drone Siege (Capitol dome fight)',
    'Precinct Storm (shipped as m9)',
  ],
};