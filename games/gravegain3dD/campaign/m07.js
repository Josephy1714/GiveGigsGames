// Mission 07 · Ghost Convoy GP — design pack (city-data.js m7).
export const MISSION_SCRIPT = {
  id: 'm7',
  sagaAct: 3,
  sagaBeat: 'street race',
  title: '07 · Ghost Convoy GP',
  giver: 'Orbital Syndicate',
  voiceRole: 'orbital',
  brief: 'Potomac street circuit. Beat the drone pacers gate by gate.',
  briefLong:
    'To buy back syndicate favor after the bounty mess, you enter the Ghost Convoy — illegal drone-pacer laps along the Potomac ' +
    'with a hard 240-second clock. Line up on the grid, hit riverside sweeper, nail blossom straight, and beat the orbital bookies.',
  objectiveText: 'Win the Ghost Convoy Grand Prix.',
  objectiveDetail: 'race_start grid → checkpoint Gate 2 → checkpoint final straight. Mission timer: 240s total.',
  district: 'mall',
  steps: [
    {
      index: 0, type: 'race_start', x: 60, z: -40, requireVehicle: 'ground',
      prompt: 'Line up on the Potomac grid',
      flavor: '3-2-1 countdown — false start resets you to the gate.',
      tips: 'Ground cars only; taxi fare must be canceled first unless this is the active gig.',
    },
    {
      index: 1, type: 'checkpoint', x: 220, z: -120, requireVehicle: 'ground',
      prompt: 'Gate 2 · riverside sweeper',
      flavor: 'Drone pacers shear your mirror if you brake too long.',
      tips: 'Engine plays mid voice after grid clearance — line text says “final lap” early (known mismatch).',
    },
    {
      index: 2, type: 'checkpoint', x: -140, z: -180, requireVehicle: 'ground',
      prompt: 'Final gate · blossom straight',
      flavor: 'Cherry wind from the Mall canopy — finish emissive gate glows green.',
      tips: 'Completing this step triggers complete voice + race time banner.',
    },
  ],
  voice: { briefingCue: 0, midAfterStepIndex: 0, completeCue: 2, midNarrativeStep: 1, engineMidFiresAfterStep: 0 },
  failStates: ['killed', 'timeout', 'abandoned'],
  hooks: { reward: 1200, wantedDelta: 20, timeLimit: 240, unlocks: 'm8', lore: null, prereq: 'm6' },
  connections: { foreshadows: [], paysOff: ['m6'], cast: ['Orbital Syndicate (bookie)'] },
  codex: {
    headline: 'Beat the Pacers',
    body: 'Street cred isn’t legal tender — but orbitals cash out winners before the lockdown returns.',
  },
  audio: { radio: 'gogo', sting: 'gate-chime' },
  voiceCues: ['m7-briefing.wav', 'm7-mid.wav', 'm7-complete.wav'],
  engineNotes: [
    'No busted fail — wanted rarely applies during closed-circuit race.',
    'Mid cue text assumes longer race; holistically acceptable but narratively early.',
  ],
};