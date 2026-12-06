// Mission 03 · Tidal Extraction — design pack (city-data.js m3).
export const MISSION_SCRIPT = {
  id: 'm3',
  sagaAct: 1,
  sagaBeat: 'bio-heist',
  title: '03 · Tidal Extraction',
  giver: 'Bio-Dome Curator',
  voiceRole: 'curator',
  brief: 'Take back the Cherry-Blossom Genome core from the Jefferson Bio-Rotunda.',
  briefLong:
    'The syndicate spliced stolen sakura DNA into orbital pharma stocks. The Curator needs the Genome core — ' +
    'a fusion-warmed blossom heart — back inside the Jefferson Bio-Rotunda before spore bloom makes the Mall uninhabitable. ' +
    'Breach, carry through the Tidal Basin seawall, then vanish under the eco-canopy.',
  objectiveText: 'Breach the Bio-Rotunda and exfiltrate with the core.',
  objectiveDetail: 'Rotunda breach → Tidal Basin exfil → Mall canopy ghost.',
  district: 'tidal',
  steps: [
    {
      index: 0, type: 'reach', x: -184, z: -388, requireVehicle: 'none',
      prompt: 'Breach the Jefferson Bio-Rotunda',
      flavor: 'Mist curtains hide syndicate harvester drones.',
      tips: 'Wanted +2 on breach; spores are cosmetic — keep moving.',
    },
    {
      index: 1, type: 'reach', x: -46, z: -168, requireVehicle: 'none',
      prompt: 'Exfiltrate through the Tidal Basin',
      flavor: 'Cherry alleys and lantern docks mask heat signatures.',
      tips: 'Mid cue: Curator warns about airborne spores — hold the line.',
    },
    {
      index: 2, type: 'lose_wanted', x: -120, z: 40, requireVehicle: 'none',
      prompt: 'Go dark in the Mall canopy',
      flavor: 'Reflecting Pool thermals scramble pursuit lidar.',
      tips: 'Lose wanted under the Mall trees before uplink.',
    },
  ],
  voice: { briefingCue: 0, midAfterStepIndex: 0, completeCue: 2 },
  failStates: ['killed', 'busted', 'timeout', 'abandoned'],
  hooks: { reward: 700, wantedDelta: 25, unlocks: 'm4', lore: 'shard-03 tidal blueprint', prereq: 'm2' },
  connections: { foreshadows: ['m8'], paysOff: ['m2'], cast: ['Bio-Dome Curator'] },
  codex: {
    headline: 'Earth Remembers',
    body: 'The Genome core is the last non-synthetic blossom on Earth — orbitals price it per petal.',
  },
  audio: { radio: 'neojazz', sting: 'spore-hold' },
  voiceCues: ['m3-briefing.wav', 'm3-mid.wav', 'm3-complete.wav'],
};