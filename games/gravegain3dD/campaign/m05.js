// Mission 05 · Exodus Launchpad Heist — design pack (city-data.js m5).
export const MISSION_SCRIPT = {
  id: 'm5',
  sagaAct: 2,
  sagaBeat: 'orbital heist',
  title: '05 · Exodus Launchpad Heist',
  giver: 'Orbital Syndicate',
  voiceRole: 'syndicate',
  brief: 'Crack the cryo-fuel manifest at LuckyStarShip420 Pad.',
  briefLong:
    'Flight 420 left legend on 4/20/2420 with 4,200 colonists — tonight the pad still stores cryo-fuel signatures the syndicate ' +
    'can forge into false launch windows. Ram Pad 420 security in any ride, crack the manifest kiosk on foot, ' +
    'then outrun the orbital lockdown grid before turrets paint your chassis.',
  objectiveText: 'Hit the pad, crack the manifest, run the perimeter.',
  objectiveDetail: 'Drive assault on Pad 420 → manifest reach → lose wanted in the lockdown zone (narrative “perimeter”).',
  district: 'launchpad',
  steps: [
    {
      index: 0, type: 'drive', x: 632, z: -640, requireVehicle: 'any',
      prompt: 'Storm Pad 420 security',
      flavor: 'Exodus protesters in orange sleeves — distractions everywhere.',
      tips: 'Wanted +3; loud approach is mandatory.',
    },
    {
      index: 1, type: 'reach', x: 520, z: -560, requireVehicle: 'none',
      prompt: 'Crack the fuel manifest',
      flavor: 'Cryo lines vent nitro mist; manifest is a wrist pillar with syndicate hash.',
      tips: 'Mid cue: alarms — stay on the kiosk radius.',
    },
    {
      index: 2, type: 'lose_wanted', x: 320, z: -420, requireVehicle: 'none',
      prompt: 'Outrun the orbital lockdown',
      flavor: 'Perimeter drones collapse inward — stars must hit zero south of the pad.',
      tips: 'Narrative “perimeter” maps to this lose_wanted bubble.',
    },
  ],
  voice: { briefingCue: 0, midAfterStepIndex: 0, completeCue: 2 },
  failStates: ['killed', 'busted', 'timeout', 'abandoned'],
  hooks: { reward: 1600, wantedDelta: 40, unlocks: 'm6', lore: 'shard-02 exodus flight log', prereq: 'm4' },
  connections: { foreshadows: ['m6', 'm10'], paysOff: ['m2'], cast: ['Orbital Syndicate'] },
  codex: {
    headline: 'Manifest for the Stars',
    body: 'Whoever holds the manifest can fake Exodus launches — your copy will haunt m6 and the finale.',
  },
  audio: { radio: 'orbital', sting: 'lockdown-clock' },
  voiceCues: ['m5-briefing.wav', 'm5-mid.wav', 'm5-complete.wav'],
};