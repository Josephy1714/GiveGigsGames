import { MODE_IDS } from '../contracts.js';
import { CARS, UPGRADE_PART_IDS, MAX_UPGRADE_LEVEL } from './cars.js';

function isCompetitiveMode(m) {
  if (!m) return false;
  if (m.modeId === MODE_IDS.FREE_ROAM) return false;
  if (m.modeId === MODE_IDS.TIME_TRIAL && m.totalRacers != null && Number(m.totalRacers) < 2) return false;
  return true;
}

/**
 * 18 Achievements across Racing, Battle, Stunt, and Holiday categories.
 */
export const ACHIEVEMENTS = Object.freeze([
  // Racing (5)
  {
    id: 'first-checkered-flag',
    category: 'racing',
    name: 'North Pole Rookie',
    description: 'Finish your first race or time trial.',
    rewardCoins: 150,
    check: (save, m) => (save?.career?.racesPlayed || 0) >= 1 || (m && !m.isBattle && m.modeId !== MODE_IDS.FREE_ROAM && m.rank >= 1),
  },
  {
    id: 'gp-champion',
    category: 'racing',
    name: 'Sleigh GP Champion',
    description: 'Win a Grand Prix or Knockout race in 1st place.',
    rewardCoins: 300,
    check: (save, m) =>
      (save?.career?.wins || 0) >= 1 ||
      (m?.rank === 1 &&
        !m?.isBattle &&
        isCompetitiveMode(m) &&
        (!m?.modeId || m.modeId === MODE_IDS.GRAND_PRIX || m.modeId === MODE_IDS.KNOCKOUT || m.modeId === MODE_IDS.TIME_TRIAL)),
  },
  {
    id: 'ace-podium',
    category: 'racing',
    name: 'Ace of the Arctic',
    description: 'Finish on the podium (Top 3) in Ace difficulty.',
    rewardCoins: 450,
    check: (_save, m) => isCompetitiveMode(m) && m?.difficulty === 'ace' && m?.rank > 0 && m?.rank <= 3,
  },
  {
    id: 'reverse-master',
    category: 'racing',
    name: 'Mirror Track Legend',
    description: 'Win any race running in Reverse direction.',
    rewardCoins: 350,
    check: (_save, m) => m?.modeId !== MODE_IDS.FREE_ROAM && !m?.isBattle && !!m?.reverse && m?.rank === 1,
  },
  {
    id: 'marathon-sleigh',
    category: 'racing',
    name: 'Arctic Marathoner',
    description: 'Drive a career total of 50 km across all modes.',
    rewardCoins: 400,
    check: (save) => (save?.career?.totalDistanceKm || 0) >= 50,
  },

  // Battle (5)
  {
    id: 'first-ko',
    category: 'battle',
    name: 'Snowglobe Brawler',
    description: 'Score your first rival KO in combat.',
    rewardCoins: 180,
    check: (save, m) => (save?.career?.kos || 0) >= 1 || (m?.kos || 0) >= 1,
  },
  {
    id: 'colosseum-king',
    category: 'battle',
    name: 'Colosseum Sovereign',
    description: 'Win a Snowglobe Colosseum battle mode.',
    rewardCoins: 350,
    check: (save, m) => (save?.career?.battleWins || 0) >= 1 || (!!m?.isBattle && m?.rank === 1),
  },
  {
    id: 'hat-trick-kos',
    category: 'battle',
    name: 'Holiday Hat-Trick',
    description: 'Score 3 or more KOs in a single match.',
    rewardCoins: 320,
    check: (_save, m) => (m?.kos || 0) >= 3,
  },
  {
    id: 'sleigh-enforcer',
    category: 'battle',
    name: 'Heavy Ram Enforcer',
    description: 'Accumulate 25 career item or ram hits.',
    rewardCoins: 380,
    check: (save) => (save?.career?.hitsLanded || 0) >= 25,
  },
  {
    id: 'crown-defender',
    category: 'battle',
    name: 'Star Crown Keeper',
    description: 'Win a Star Crown or Present Rush arena match.',
    rewardCoins: 400,
    check: (_save, m) =>
      (m?.modeId === MODE_IDS.STAR_CROWN || m?.modeId === MODE_IDS.PRESENT_RUSH) && m?.rank === 1,
  },

  // Stunt (4)
  {
    id: 'air-acrobat',
    category: 'stunt',
    name: 'Reindeer Flight',
    description: 'Land a mid-air stunt spin off a jump ramp.',
    rewardCoins: 160,
    check: (save, m) => (save?.career?.stunts || 0) >= 1 || (m?.stunts || 0) >= 1,
  },
  {
    id: 'magenta-drift',
    category: 'stunt',
    name: 'Magenta Drift Master',
    description: 'Unleash 5 Tier-3 Magenta Mini-Turbos in your career.',
    rewardCoins: 300,
    check: (save) => (save?.career?.driftsMagenta || 0) >= 5,
  },
  {
    id: 'slipstream-hunter',
    category: 'stunt',
    name: 'Draft Assassin',
    description: 'Pull off 20 career overtakes.',
    rewardCoins: 280,
    check: (save) => (save?.career?.overtakes || 0) >= 20,
  },
  {
    id: 'stunt-showman',
    category: 'stunt',
    name: 'Aurora Acrobat',
    description: 'Land 4 or more mid-air stunts in one match.',
    rewardCoins: 340,
    check: (_save, m) => (m?.stunts || 0) >= 4,
  },

  // Holiday (4)
  {
    id: 'santa-arsenal',
    category: 'holiday',
    name: 'Holiday Arsenal',
    description: 'Deploy 15 Holiday Warfare items.',
    rewardCoins: 240,
    check: (save) => (save?.career?.itemsUsed || 0) >= 15,
  },
  {
    id: 'workshop-tuner',
    category: 'holiday',
    name: 'Elves Workshop Tuner',
    description: 'Max out any single upgrade track to Level 5.',
    rewardCoins: 500,
    check: (save) => {
      const customs = save?.carCustomizations || {};
      return Object.values(customs).some((c) =>
        UPGRADE_PART_IDS.some((p) => (c?.upgrades?.[p] || 1) >= MAX_UPGRADE_LEVEL),
      );
    },
  },
  {
    id: 'sleigh-collector',
    category: 'holiday',
    name: 'Fleet Commander',
    description: 'Unlock 3 or more vehicles in your North Pole garage.',
    rewardCoins: 550,
    check: (save) => (save?.unlockedCars?.length || 0) >= 3,
  },
  {
    id: 'north-pole-legend',
    category: 'holiday',
    name: 'North Pole Legend',
    description: 'Own all 6 vehicles and win at least 5 career races.',
    rewardCoins: 1000,
    check: (save) =>
      (save?.unlockedCars?.length || 0) >= CARS.length && (save?.career?.wins || 0) >= 5,
  },
]);

export const CHALLENGE_POOL = [
  [
    { id: 'ch-podium', title: 'Podium Finish', description: 'Finish Top 3 in any event.', metric: 'podiums', target: 1, rewardCoins: 220 },
    { id: 'ch-win', title: 'Golden Wreath', description: 'Take 1st Place in any race or battle.', metric: 'wins', target: 1, rewardCoins: 340 },
    { id: 'ch-overtake', title: 'Slipstream Surge', description: 'Complete 4 overtakes.', metric: 'overtakes', target: 4, rewardCoins: 240 },
  ],
  [
    { id: 'ch-kos', title: 'Colosseum Knockouts', description: 'Score 2 KOs against rivals.', metric: 'kos', target: 2, rewardCoins: 280 },
    { id: 'ch-hits', title: 'Candy Barrage', description: 'Land 5 item or ram hits.', metric: 'hitsLanded', target: 5, rewardCoins: 250 },
    { id: 'ch-items', title: 'Gift Dispenser', description: 'Use 6 Holiday Warfare items.', metric: 'itemsUsed', target: 6, rewardCoins: 210 },
  ],
  [
    { id: 'ch-stunts', title: 'Sky Spinners', description: 'Land 3 mid-air stunt spins.', metric: 'stunts', target: 3, rewardCoins: 230 },
    { id: 'ch-magenta', title: 'Magenta Sparks', description: 'Release 2 Tier-3 Magenta drifts.', metric: 'driftsMagenta', target: 2, rewardCoins: 270 },
    { id: 'ch-coins', title: 'Coin Sweeper', description: 'Collect 12 North Pole coins on track.', metric: 'coinsCollected', target: 12, rewardCoins: 200 },
  ],
];

function createPrng(seed) {
  let s = (Number(seed) || 1) >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generate 3 rotating deterministic session challenges for a seed.
 * @param {number} [seed=1]
 */
export function generateSessionChallenges(seed = 1) {
  const rand = createPrng(seed);
  return CHALLENGE_POOL.map((bucket) => {
    const idx = Math.floor(rand() * bucket.length);
    return { ...bucket[idx], seed };
  });
}

const DIFFICULTY_MULT = Object.freeze({
  rookie: 1.0,
  pro: 1.2,
  ace: 1.45,
});

/**
 * Compute North Pole Coin match rewards from post-match summary.
 * @param {object} matchSummary
 */
export function computeMatchRewards(matchSummary = {}) {
  const rank = Number(matchSummary.rank) || 0;
  const isBattle = !!matchSummary.isBattle;
  const isFreeRoam = matchSummary.modeId === MODE_IDS.FREE_ROAM;
  const isSoloTimeTrial = matchSummary.modeId === MODE_IDS.TIME_TRIAL && matchSummary.totalRacers != null && Number(matchSummary.totalRacers) < 2;
  const diffMult = (isFreeRoam || isSoloTimeTrial) ? 1.0 : (DIFFICULTY_MULT[matchSummary.difficulty] || 1.0);
  const reverseBonusMult = (!isFreeRoam && !isBattle && matchSummary.reverse) ? 1.15 : 1.0;

  let placementCoins = 0;
  if (!isFreeRoam) {
    placementCoins = 60;
    if (isSoloTimeTrial) placementCoins = 120;
    else if (rank === 1) placementCoins = isBattle ? 260 : 280;
    else if (rank === 2) placementCoins = 190;
    else if (rank === 3) placementCoins = 140;
    else if (rank > 3) placementCoins = Math.max(60, 120 - (rank - 3) * 15);
  }

  const koCoins = Math.max(0, Number(matchSummary.kos) || 0) * 35;
  const hitCoins = Math.max(0, Number(matchSummary.hitsLanded ?? matchSummary.hits) || 0) * 10;
  const stuntCoins = Math.max(0, Number(matchSummary.stunts) || 0) * 20;
  const driftCoins = Math.max(0, Number(matchSummary.driftsMagenta) || 0) * 25;
  const overtakeCoins = Math.max(0, Number(matchSummary.overtakes) || 0) * 8;
  const pickupCoins = Math.max(0, Number(matchSummary.coinsCollected) || 0) * 5;
  const rocketCoins = matchSummary.rocketStart ? 30 : 0;
  const duelCoins = matchSummary.splitScreen ? 40 : 0;

  const subtotal =
    placementCoins + koCoins + hitCoins + stuntCoins + driftCoins + overtakeCoins + pickupCoins + rocketCoins + duelCoins;
  const total = Math.round(subtotal * diffMult * reverseBonusMult);

  return {
    total,
    breakdown: {
      placementCoins,
      koCoins,
      hitCoins,
      stuntCoins,
      driftCoins,
      overtakeCoins,
      pickupCoins,
      rocketCoins,
      duelCoins,
      diffMult,
      reverseBonusMult,
    },
  };
}

/**
 * Evaluate all 18 achievements against save data + match summary.
 * Unlocks newly satisfied achievements on `save.achievements` and awards their coin bonuses.
 * @param {object} save
 * @param {object} [matchSummary={}]
 */
export function evaluateAchievements(save, matchSummary = {}) {
  if (!save) return { unlocked: [], rewardCoins: 0 };
  if (!save.achievements || typeof save.achievements !== 'object') {
    save.achievements = {};
  }

  const unlocked = [];
  let rewardCoins = 0;

  for (const ach of ACHIEVEMENTS) {
    if (save.achievements[ach.id]) continue;
    let passed = false;
    try {
      passed = !!ach.check(save, matchSummary);
    } catch {
      passed = false;
    }
    if (passed) {
      save.achievements[ach.id] = Date.now();
      rewardCoins += ach.rewardCoins;
      unlocked.push(ach);
    }
  }

  if (rewardCoins > 0) {
    save.coins = Math.max(0, Math.round((save.coins || 0) + rewardCoins));
  }

  return { unlocked, rewardCoins };
}

/**
 * Commit end-of-match rewards, career statistics, best lap / Time Trial records,
 * achievements, and all 9 session challenge metrics in one idempotent step.
 *
 * @param {object} save
 * @param {object} matchSummary
 */
export function applyMatchProgression(save, matchSummary = {}) {
  if (!save) return { rewards: computeMatchRewards(matchSummary), achievements: { unlocked: [], rewardCoins: 0 }, completedChallenges: [] };
  if (!save.career || typeof save.career !== 'object') save.career = {};
  if (!save.challenges || typeof save.challenges !== 'object') {
    save.challenges = { seed: 1, progress: {}, completed: {} };
  }
  if (!save.challenges.progress) save.challenges.progress = {};
  if (!save.challenges.completed) save.challenges.completed = {};

  const rank = Number(matchSummary.rank) || 0;
  const isBattle = Boolean(matchSummary.isBattle);
  const competitive = isCompetitiveMode(matchSummary);
  const rewards = computeMatchRewards(matchSummary);
  save.coins = Math.max(0, Math.round((save.coins || 0) + (rewards.total || 0)));

  if (isBattle) {
    save.career.battlesPlayed = (save.career.battlesPlayed || 0) + 1;
    if (rank === 1) save.career.battleWins = (save.career.battleWins || 0) + 1;
  } else if (competitive) {
    save.career.racesPlayed = (save.career.racesPlayed || 0) + 1;
    if (rank === 1) save.career.wins = (save.career.wins || 0) + 1;
    if (rank > 0 && rank <= 3) save.career.podiums = (save.career.podiums || 0) + 1;
  }

  const kos = Math.max(0, Number(matchSummary.kos) || 0);
  const hitsLanded = Math.max(0, Number(matchSummary.hitsLanded ?? matchSummary.hits) || 0);
  const stunts = Math.max(0, Number(matchSummary.stunts) || 0);
  const overtakes = Math.max(0, Number(matchSummary.overtakes) || 0);
  const driftsMagenta = Math.max(0, Number(matchSummary.driftsMagenta) || 0);
  const itemsUsed = Math.max(0, Number(matchSummary.itemsUsed) || 0);
  const coinsCollected = Math.max(0, Number(matchSummary.coinsCollected) || 0);
  const distanceKm = Math.max(0, Number(matchSummary.distanceKm) || 0);

  save.career.kos = (save.career.kos || 0) + kos;
  save.career.hitsLanded = (save.career.hitsLanded || 0) + hitsLanded;
  save.career.stunts = (save.career.stunts || 0) + stunts;
  save.career.overtakes = (save.career.overtakes || 0) + overtakes;
  save.career.driftsMagenta = (save.career.driftsMagenta || 0) + driftsMagenta;
  save.career.itemsUsed = (save.career.itemsUsed || 0) + itemsUsed;
  save.career.totalDistanceKm = Number(((save.career.totalDistanceKm || 0) + distanceKm).toFixed(3));

  const bestLapMs = Number(matchSummary.bestLapMs);
  if (Number.isFinite(bestLapMs) && bestLapMs > 0 && (!save.career.bestLapMs || bestLapMs < save.career.bestLapMs)) {
    save.career.bestLapMs = Math.round(bestLapMs);
  }

  if (matchSummary.modeId === MODE_IDS.TIME_TRIAL) {
    const ttMs = Math.round(Number(matchSummary.timeMs || ((matchSummary.elapsedSec || 0) * 1000)) || 0);
    if (ttMs > 0 && (!save.career.bestTimeTrialMs || ttMs < save.career.bestTimeTrialMs)) {
      save.career.bestTimeTrialMs = ttMs;
    }
  }

  const achResult = evaluateAchievements(save, {
    ...matchSummary,
    hitsLanded,
    stunts,
    overtakes,
    driftsMagenta,
    itemsUsed,
    coinsCollected,
  });

  const metricDeltas = {
    podiums: (competitive || isBattle) && rank > 0 && rank <= 3 ? 1 : 0,
    wins: (competitive || isBattle) && rank === 1 ? 1 : 0,
    overtakes,
    kos,
    hitsLanded,
    itemsUsed,
    stunts,
    driftsMagenta,
    coinsCollected,
  };

  let challenges = generateSessionChallenges(save.challenges.seed || 1);
  if (challenges.every((ch) => Boolean(save.challenges.completed[ch.id]))) {
    save.challenges.seed = (Number(save.challenges.seed) || 1) + 1;
    save.challenges.progress = {};
    save.challenges.completed = {};
    challenges = generateSessionChallenges(save.challenges.seed);
  }
  const completedChallenges = [];
  for (const ch of challenges) {
    if (save.challenges.completed[ch.id]) continue;
    const delta = metricDeltas[ch.metric] || 0;
    if (delta <= 0) continue;
    save.challenges.progress[ch.id] = (save.challenges.progress[ch.id] || 0) + delta;
    if (save.challenges.progress[ch.id] >= ch.target) {
      save.challenges.completed[ch.id] = Date.now();
      const chReward = ch.rewardCoins || 100;
      save.coins = Math.max(0, Math.round((save.coins || 0) + chReward));
      completedChallenges.push(ch);
    }
  }

  return { rewards, achievements: achResult, completedChallenges };
}
