// Mission 04 · Pentagon Blackout — design pack (city-data.js m4).
export const MISSION_SCRIPT = {
  id: 'm4',
  sagaAct: 2,
  sagaBeat: 'military breach',
  title: '04 · Pentagon Blackout',
  giver: 'Director Kael',
  voiceRole: 'kael',
  brief: 'South Bank Neo-Pentagon went dark. Four rogue guns. Lights out.',
  briefLong:
    'Earth-Fleet relays still ping every 4.2 seconds from the Neo-Pentagon blackbox — but tonight four rogue smartguns ' +
    'are offline and murdering South Bank patrols. Director Kael wants the courtyard cleared, a hot exit in any wheels, ' +
    'then a clean wanted slate before orbital drones classify it terrorism.',
  objectiveText: 'Storm the Pentagon courtyard and escape.',
  objectiveDetail: 'Gate breach → courtyard clear → motorpool escape → military heat drop.',
  district: 'southbank',
  steps: [
    {
      index: 0, type: 'reach', x: -304, z: -640, requireVehicle: 'none',
      prompt: 'Breach the Neo-Pentagon gate',
      flavor: 'Razor wire and mag-turrets; blackout conceals sniper lasers.',
      tips: 'Wanted +3 — heaviest opener so far.',
    },
    {
      index: 1, type: 'clear', x: -220, z: -560, requireVehicle: 'none', killCount: 4,
      prompt: 'Clear the courtyard squad (0/4)',
      flavor: 'Rogue guns trace red X marks on concrete — mid voice: push, no mercy.',
      tips: 'Need 4 kills in the courtyard radius before the beacon clears.',
    },
    {
      index: 2, type: 'drive', x: -80, z: -420, requireVehicle: 'any',
      prompt: 'Escape in any vehicle',
      flavor: 'Motor pool APCs and staff sedans — grab anything with armor.',
      tips: 'Must be in a vehicle; flying craft allowed if you brought one.',
    },
    {
      index: 3, type: 'lose_wanted', x: 40, z: -240, requireVehicle: 'none',
      prompt: 'Drop the military heat',
      flavor: 'Anacostia freight tunnels — no drone flyover.',
      tips: 'On-foot cool-down after ditching ride optional but zone is on foot.',
    },
  ],
  voice: { briefingCue: 0, midAfterStepIndex: 1, completeCue: 2 },
  failStates: ['killed', 'busted', 'timeout', 'abandoned'],
  hooks: { reward: 1100, wantedDelta: 35, unlocks: 'm5', lore: 'shard-05 ping grid', prereq: 'm3' },
  connections: { foreshadows: ['m9'], paysOff: ['m1'], cast: ['Director Kael'] },
  codex: {
    headline: 'Favorite War Crime',
    body: 'Kael runs Metro-Sec and South Bank grid — when he praises you, the cameras are already edited.',
  },
  audio: { radio: 'news', sting: 'blackout-surge' },
  voiceCues: ['m4-briefing.wav', 'm4-mid.wav', 'm4-complete.wav'],
};