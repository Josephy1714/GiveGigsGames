// Mission 10 · Orbital Reckoning — design pack (city-data.js m10).
export const MISSION_SCRIPT = {
  id: 'm10',
  sagaAct: 3,
  sagaBeat: 'finale',
  title: '10 · Orbital Reckoning',
  giver: 'Orbital Syndicate',
  voiceRole: 'syndicate',
  brief: 'The traitor, the vault, the shuttle. End it at Pad 420 before liftoff.',
  briefLong:
    'The snitch was a mask — the real traitor is syndicate inner circle, fleeing with vault keys and your forged Exodus manifest. ' +
    'Return to Pad 420 loud, crack the orbital vault, stop them at the shuttle rail, then ghost into legend. Hard 360-second mission clock.',
  objectiveText: 'Finish the reckoning at Pad 420.',
  objectiveDetail: 'Pad assault → vault reach → shuttle intercept → legend vanish. Voice mentions “manifest” as lore callback; vault step stands in for launch manifest data.',
  district: 'launchpad',
  steps: [
    {
      index: 0, type: 'drive', x: 632, z: -640, requireVehicle: 'any',
      prompt: 'Return to Pad 420 — loud',
      flavor: 'Full-circle from m5 — protesters remember your face.',
      tips: 'Wanted +3; time limit 360s for whole mission starts here.',
    },
    {
      index: 1, type: 'reach', x: 420, z: -520, requireVehicle: 'none',
      prompt: 'Crack the orbital vault',
      flavor: 'Vault holds auction ledger tying orbitals to DC fixes — narrative “manifest” fusion.',
      tips: 'Mid cue before shuttle beat in voice script.',
    },
    {
      index: 2, type: 'clear', x: 240, z: -420, requireVehicle: 'none', killCount: 4,
      prompt: 'Stop the traitor — clear the shuttle pad (0/4)',
      flavor: 'Liftoff clamps release — clear the traitor\'s pad security before they escape.',
      tips: 'Need 4 kills in the shuttle radius; then lose the heat.',
    },
    {
      index: 3, type: 'lose_wanted', x: 0, z: -200, requireVehicle: 'none',
      prompt: 'Disappear — become legend',
      flavor: 'Eclipse pad beacon — zero stars unlocks NG+ offer in hooks.',
      tips: 'Complete voice is orbital role, not syndicate — deliberate cast shift.',
    },
  ],
  voice: { briefingCue: 0, midAfterStepIndex: 1, completeCue: 2, completeRole: 'orbital' },
  failStates: ['killed', 'busted', 'timeout', 'abandoned'],
  hooks: { reward: 2500, wantedDelta: 45, timeLimit: 360, unlocks: 'new-game-plus', lore: 'voss auction ledger', prereq: 'm9' },
  connections: { foreshadows: [], paysOff: ['m1', 'm5', 'm6', 'm8', 'm9'], cast: ['Orbital Syndicate', 'Orbital voice (epilogue)'] },
  codex: {
    headline: 'Gravelord of Neo-DC',
    body: 'The saga ends where Exodus began — Pad 420 — with you untraceable and orbitals owing a blood debt.',
  },
  audio: { radio: 'orbital', sting: 'auction-close' },
  voiceCues: ['m10-briefing.wav', 'm10-mid.wav', 'm10-complete.wav'],
  engineNotes: [
    'Finale combat uses type clear (killCount) on the shuttle pad.',
    'Separate manifest objective is folded into vault reach until engine supports fetch steps.',
  ],
};