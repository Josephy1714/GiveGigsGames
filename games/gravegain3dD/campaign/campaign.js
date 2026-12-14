// GraveGain 3dD — campaign pack: 10-mission future-crime saga.
// Companion to city-data.js MISSIONS (m1-m10) and voices.js VOICE_LINES.
// Engine contract: step types reach/drive/checkpoint/race_start/lose_wanted/clear/photo/channel;
// mission state activeMissionIdx/missionStep/completedMissions/missionWanted (main.js).
// Per-mission narrative depth lives in m01.js … m10.js; this module aggregates them.
import { MISSION_SCRIPT as M01 } from './m01.js';
import { MISSION_SCRIPT as M02 } from './m02.js';
import { MISSION_SCRIPT as M03 } from './m03.js';
import { MISSION_SCRIPT as M04 } from './m04.js';
import { MISSION_SCRIPT as M05 } from './m05.js';
import { MISSION_SCRIPT as M06 } from './m06.js';
import { MISSION_SCRIPT as M07 } from './m07.js';
import { MISSION_SCRIPT as M08 } from './m08.js';
import { MISSION_SCRIPT as M09 } from './m09.js';
import { MISSION_SCRIPT as M10 } from './m10.js';

const SCRIPTS = [M01, M02, M03, M04, M05, M06, M07, M08, M09, M10];

/** Flatten structured steps into legacy `beats` strings for dashboards and diff tools. */
function beatsFromSteps(script) {
  return (script.steps || []).map((s) => {
    const veh = s.requireVehicle === 'none' ? 'reach' : s.requireVehicle === 'ground' ? s.type + '/ground' : s.type + '/any';
    const kind = s.type === 'lose_wanted' ? 'lose_wanted' : s.type === 'checkpoint' ? 'checkpoint/ground' : s.type === 'race_start' ? 'race_start/ground' : veh;
    return `${s.prompt || s.flavor} (${s.x},${s.z}, ${kind}).`;
  });
}

/** Public mission rows: scripts + derived beats + stable id/title/hooks. */
function buildMissionRows(scripts) {
  return scripts.map((s) => ({
    id: s.id,
    title: s.title,
    giver: s.giver,
    brief: s.brief,
    briefLong: s.briefLong,
    objectiveText: s.objectiveText,
    objectiveDetail: s.objectiveDetail,
    sagaAct: s.sagaAct,
    sagaBeat: s.sagaBeat,
    beats: beatsFromSteps(s),
    steps: s.steps,
    voice: s.voice,
    failStates: s.failStates,
    hooks: s.hooks,
    connections: s.connections,
    codex: s.codex,
    audio: s.audio,
    voiceCues: s.voiceCues,
    district: s.district,
    voiceRole: s.voiceRole,
    engineNotes: s.engineNotes,
    alternatesNotShipped: s.alternatesNotShipped,
  }));
}

export const CAMPAIGN = {
  version: '0.16.0',
  saga: 'Orbital Reckoning',
  logline:
    'Eight centuries after LuckyStarShip420, you weaponize a 2026 paperwork loophole into diplomatic immunity — then burn a path from K Street to Pad 420 while orbitals, senators, and Metro-Sec rent your wanted level.',
  acts: [
    {
      act: 1, title: 'District Contracts', missions: ['m1', 'm2', 'm3'],
      interstitial: 'The Citadel pays cash. The Mall still pretends it is a park. Your first three contracts teach Neo-DC that Article 847 has teeth.',
    },
    {
      act: 2, title: 'Heat & Orbit', missions: ['m4', 'm5', 'm6', 'm7'],
      interstitial: 'South Bank goes dark. Cryo-fuel manifests walk. Neon rain covers a snitch run and a Ghost Convoy that was never legal.',
    },
    {
      act: 3, title: 'Undercity & Reckoning', missions: ['m8', 'm9', 'm10'],
      interstitial: 'Warlords, Precinct 9, and a traitor on the shuttle pad. Finish it before the Compact writes you out of history.',
    },
  ],
  missions: buildMissionRows(SCRIPTS),
};

/** @param {typeof import('../city-data.js').MISSIONS} cityMissions */
export function auditAgainstCityData(cityMissions) {
  const issues = [];
  const story = (cityMissions || []).filter((m) => /^m\d+$/.test(m.id));
  for (const row of CAMPAIGN.missions) {
    const live = story.find((m) => m.id === row.id);
    if (!live) {
      issues.push({ id: row.id, level: 'error', msg: 'missing from city-data MISSIONS' });
      continue;
    }
    if (live.title !== row.title) issues.push({ id: row.id, level: 'warn', msg: 'title drift vs city-data' });
    if (live.brief !== row.brief) issues.push({ id: row.id, level: 'info', msg: 'brief differs (campaign brief is canonical short copy)' });
    if (live.objectiveText !== row.objectiveText && row.id !== 'm5') {
      issues.push({ id: row.id, level: 'warn', msg: 'objectiveText drift vs city-data' });
    }
    if (live.steps.length !== row.steps.length) {
      issues.push({ id: row.id, level: 'error', msg: `step count ${row.steps.length} vs engine ${live.steps.length}` });
    }
    for (let i = 0; i < Math.min(live.steps.length, row.steps.length); i++) {
      const a = live.steps[i];
      const b = row.steps[i];
      if (a.type !== b.type || a.x !== b.x || a.z !== b.z) {
        issues.push({ id: row.id, level: 'error', msg: `step ${i} coords/type mismatch vs engine` });
      }
      if (a.prompt !== b.prompt) issues.push({ id: row.id, level: 'info', msg: `step ${i} prompt label drift` });
    }
    if (live.reward !== row.hooks.reward || live.wantedDelta !== row.hooks.wantedDelta) {
      issues.push({ id: row.id, level: 'warn', msg: 'reward/wantedDelta drift vs city-data' });
    }
  }
  return issues;
}

export { SCRIPTS as CAMPAIGN_MISSION_SCRIPTS };