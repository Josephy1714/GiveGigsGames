// Mission 09 · Precinct Storm — design pack (city-data.js m9).
export const MISSION_SCRIPT = {
  id: 'm9',
  sagaAct: 3,
  sagaBeat: 'prison break',
  title: '09 · Precinct Storm',
  giver: 'Director Kael',
  voiceRole: 'kael',
  brief: 'Precinct 9 holds our people. Storm the lockup, then ghost.',
  briefLong:
    'Kael played both sides — now Precinct 9 lockup houses syndicate runners busted during the Undercity riots. ' +
    'Breach the sally port, drive the freed crew out in any wheels, then survive a deliberate 4-star manhunt long enough to hit zero downtown.',
  objectiveText: 'Storm Precinct 9 and lose the heat.',
  objectiveDetail: 'Lockup breach (+4 wanted) → crew exfil by vehicle → 4-star ghost.',
  district: 'metro',
  steps: [
    {
      index: 0, type: 'clear', x: 336, z: 272, requireVehicle: 'none', killCount: 5,
      prompt: 'Storm Precinct 9 lockup (0/5)',
      flavor: 'Sally-port RAM — cameras love your face here.',
      tips: 'Wanted +4 — highest spike before finale.',
    },
    {
      index: 1, type: 'drive', x: 544, z: 376, requireVehicle: 'any',
      prompt: 'Exfiltrate the freed crew',
      flavor: 'Union-adjacent ramps — keep the van rolling.',
      tips: 'Mid cue when cells open narrative-wise; engine fires after lockup step.',
    },
    {
      index: 2, type: 'lose_wanted', x: 240, z: 120, requireVehicle: 'none',
      prompt: 'Ghost a 4-star manhunt',
      flavor: 'Treaty Amendment blind spots near Capitol relay — lose every star.',
      tips: 'shard-07 Capitol Treaty lore ties to diplomatic immunity echo from m1.',
    },
  ],
  voice: { briefingCue: 0, midAfterStepIndex: 0, completeCue: 2 },
  failStates: ['killed', 'busted', 'timeout', 'abandoned'],
  hooks: { reward: 1700, wantedDelta: 38, unlocks: 'm10', lore: 'shard-07 treaty cache', prereq: 'm8' },
  connections: { foreshadows: ['m10'], paysOff: ['m4', 'm8'], cast: ['Director Kael', 'Metro-Sec'] },
  codex: {
    headline: 'Cameras Blinked',
    body: 'Storming Precinct 9 closes Kael\'s arc — he needed you dirty enough for the orbital finale.',
  },
  audio: { radio: 'news', sting: 'sally-port-ram' },
  voiceCues: ['m9-briefing.wav', 'm9-mid.wav', 'm9-complete.wav'],
};