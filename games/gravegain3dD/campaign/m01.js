// Mission 01 · Diplomatic Immunity — design pack (playable steps live in city-data.js m1).
export const MISSION_SCRIPT = {
  id: 'm1',
  sagaAct: 1,
  sagaBeat: 'inciting theft',
  title: '01 · Diplomatic Immunity',
  giver: 'Chief of Staff',
  voiceRole: 'fixer',
  brief: 'Steal a Cyber-Cruiser from K Street, ghost the heat, deliver to the White House Citadel.',
  briefLong:
    'Article 847 lets envoys requisition any craft in Neo-DC — so your fixer wants you to requisition first. ' +
    'Jack a diplomatic Cyber-Cruiser off K Street, shake Metro-Sec, and park it at the White House Citadel before the real envoy\'s motorcade arrives.',
  objectiveText: 'Hijack a vehicle and reach the White House Citadel.',
  objectiveDetail:
    'Three beats: wheels on K Street, heat at zero in the blackout alleys west of the Mall, delivery to the Citadel cordon.',
  district: 'kstreet',
  steps: [
    {
      index: 0, type: 'drive', x: 184, z: 472, requireVehicle: 'any',
      prompt: 'Jack a Cyber-Cruiser on K Street',
      flavor: 'Neon arcology valet lanes — diplomats leave keys in hover sedans.',
      tips: 'Any ground vehicle works; cruisers spawn near the lobby spires.',
    },
    {
      index: 1, type: 'lose_wanted', x: -40, z: 152, requireVehicle: 'none',
      prompt: 'Ghost the Metro-Sec heat',
      flavor: 'Service tunnels under the Independence corridor — cameras blink every 4.2 seconds.',
      tips: 'Lose all wanted stars; on-foot is fine in the alley mesh.',
    },
    {
      index: 2, type: 'drive', x: -40, z: 312, requireVehicle: 'any',
      prompt: 'Deliver to the White House Citadel',
      flavor: 'South Gate scanners expect a diplomatic transponder — yours is stolen.',
      tips: 'Finishing on wheels keeps momentum; wanted may tick +1 on delivery.',
    },
  ],
  voice: { briefingCue: 0, midAfterStepIndex: 0, completeCue: 2 },
  failStates: ['killed', 'busted', 'timeout', 'abandoned'],
  hooks: { reward: 350, wantedDelta: 15, unlocks: 'm2', lore: 'shard-01 envoy charter', prereq: null },
  connections: { foreshadows: ['m2', 'm10'], paysOff: [], cast: ['Chief of Staff', 'Georgetown Fixer (voice)'] },
  codex: {
    headline: 'The Citadel Pays Cash',
    body: 'Your first job proves Neo-DC runs on stolen immunity: envoys write the laws, fixers write the routes.',
  },
  audio: { radio: 'synth', sting: 'blackout-resume' },
  voiceCues: ['m1-briefing.wav', 'm1-mid.wav', 'm1-complete.wav'],
};