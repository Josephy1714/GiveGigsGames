// GraveGain 3dD — three deploy modes: Campaign, Open World, Battle Royale.
// Campaign sequences story missions (m1–m10) with optional open-world travel
// legs between them. Open World keeps free-roam + Fixer board. Battle Royale
// is a separate entry (?mode=battle-royale) that boots battle-royale.js.

import { CAMPAIGN } from './campaign/campaign.js';

export const GAME_MODES = {
  campaign: {
    id: 'campaign',
    label: 'Campaign',
    kicker: 'ORBITAL RECKONING SAGA',
    blurb:
      'Ten story missions across Neo-DC — from stolen diplomatic immunity to Pad 420. Optional open-world travel between chapters.',
  },
  openworld: {
    id: 'openworld',
    label: 'Open World',
    kicker: 'FREE ROAM · FIXER BOARD',
    blurb:
      'Cruise the full city. Hijack, run gigs, taxi fares, lore shards — your wanted level, your rules.',
  },
  battleroyale: {
    id: 'battleroyale',
    label: 'Battle Royale',
    kicker: 'STORM OVER NEO-DC',
    blurb:
      'Drop into the live city. Loot, outlast 15 rivals, survive the closing storm ring.',
    href: '?mode=battle-royale',
  },
};

export const STORY_IDS = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10'];

export function storyIndex(id) {
  return STORY_IDS.indexOf(id);
}

export function campaignRow(id) {
  return (CAMPAIGN.missions || []).find((m) => m.id === id) || null;
}

export function campaignActFor(id) {
  const acts = CAMPAIGN.acts || [];
  for (const a of acts) {
    if ((a.missions || []).includes(id)) return a;
  }
  return null;
}

/** Next unfinished story mission id after `completedIds`, or null if saga done. */
export function nextStoryMissionId(completedIds = []) {
  const done = new Set(completedIds || []);
  for (const id of STORY_IDS) {
    if (!done.has(id)) return id;
  }
  return null;
}

/** Travel destination = first step of the upcoming story mission. */
export function travelTargetFor(missionId, cityMissions) {
  const live = (cityMissions || []).find((m) => m.id === missionId);
  const row = campaignRow(missionId);
  const step = live?.steps?.[0] || row?.steps?.[0];
  if (!step) return null;
  const act = campaignActFor(missionId);
  return {
    missionId,
    x: step.x,
    z: step.z,
    radius: Math.max(18, step.radius || 22),
    title: live?.title || row?.title || missionId,
    brief: row?.briefLong || row?.brief || live?.brief || '',
    objective: row?.objectiveDetail || row?.objectiveText || live?.objectiveText || '',
    codex: row?.codex || null,
    actTitle: act?.title || 'Saga',
    act: act?.act || 1,
    giver: live?.giver || row?.giver || 'Fixer',
  };
}

export function epicTravelBanner(target) {
  if (!target) return 'SAGA COMPLETE — YOU ARE LEGEND';
  const act = campaignActFor(target.missionId);
  const beat = act?.interstitial ? ` — ${act.interstitial.slice(0, 72)}…` : '';
  return `ACT ${target.act} · ${target.actTitle.toUpperCase()} — TRAVEL TO ${target.title.replace(/^\d+\s*·\s*/, '').toUpperCase()}${beat}`;
}

export function epicBriefingLines(target) {
  if (!target) {
    return {
      headline: 'ORBITAL RECKONING COMPLETE',
      body: 'The Compact still writes laws. You write exits. Pad 420 remembers your name.',
    };
  }
  return {
    headline: target.title,
    body: target.brief || target.objective || 'The city is waiting.',
    giver: target.giver,
    codex: target.codex?.headline ? `${target.codex.headline} — ${target.codex.body || ''}` : null,
  };
}

export { CAMPAIGN };
