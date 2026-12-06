// GraveGain3DC — Colony RTS campaign missions + bot difficulty profiles

export const RTS_DIFF_KEY = 'gg3dc_rts_diff_v1';
export const RTS_CAMPAIGN_DONE_KEY = 'gg3dc_rts_campaign_done_v1';
export const RTS_DIFF_MIN = 0;
export const RTS_DIFF_MAX = 9;
export const RTS_DIFF_DEFAULT = 2;

export const RTS_DIFF_LABELS = [
    'Recruit · nearly impossible to lose',
    'Cadet · soft opposition',
    'Private · default challenge',
    'Corporal · sharper waves',
    'Sergeant · denser raids',
    'Lieutenant · fortified bots',
    'Captain · aggressive tempo',
    'Major · heavy pressure',
    'Colonel · brutal economy race',
    'General · maximum hostility'
];

/** @param {number} raw */
export function clampRTSDifficulty(raw) {
    const n = Number(raw);
    if (!Number.isFinite(n)) return RTS_DIFF_DEFAULT;
    return Math.max(RTS_DIFF_MIN, Math.min(RTS_DIFF_MAX, Math.round(n)));
}

export function loadRTSDifficulty() {
    try {
        const raw = localStorage.getItem(RTS_DIFF_KEY);
        if (raw == null) return RTS_DIFF_DEFAULT;
        return clampRTSDifficulty(raw);
    } catch {
        return RTS_DIFF_DEFAULT;
    }
}

export function saveRTSDifficulty(level) {
    const d = clampRTSDifficulty(level);
    try { localStorage.setItem(RTS_DIFF_KEY, String(d)); } catch { /* ignore */ }
    return d;
}

export function loadRTSCampaignDone() {
    try {
        const raw = localStorage.getItem(RTS_CAMPAIGN_DONE_KEY);
        const arr = raw ? JSON.parse(raw) : [];
        return new Set(Array.isArray(arr) ? arr : []);
    } catch {
        return new Set();
    }
}

export function markRTSCampaignDone(id, doneSet) {
    try {
        doneSet.add(id);
        localStorage.setItem(RTS_CAMPAIGN_DONE_KEY, JSON.stringify(Array.from(doneSet)));
    } catch { /* ignore */ }
}

/**
 * Difficulty 0 ≈ free win; 2 ≈ current skirmish feel; 9 ≈ peak pressure.
 * @param {number} level
 */
export function rtsDifficultyProfile(level) {
    const d = clampRTSDifficulty(level);
    const t = d / RTS_DIFF_MAX;
    return {
        level: d,
        label: RTS_DIFF_LABELS[d],
        waveStartDelay: 58 - d * 4.2,
        waveIntervalBase: 46 - d * 3.2,
        waveIntervalMin: Math.max(8, 26 - d * 2),
        waveSizeMult: 0.1 + d * 0.125,
        maxWaveUnits: Math.round(4 + d * 2.2),
        enemyStartWorkers: d <= 1 ? 1 : 3,
        enemyStartMarines: Math.max(0, Math.round(d * 1.15)),
        enemyStartHeavies: d >= 7 ? d - 6 : 0,
        enemyTurrets: d <= 0 ? 0 : d <= 2 ? 1 : 2,
        enemyBarracks: d === 0 ? 0 : 1,
        enemyHpMult: 0.45 + d * 0.09,
        enemyDmgMult: 0.35 + d * 0.1,
        playerMinerals: 300 + Math.max(0, (2 - d) * 220) + (d === 0 ? 400 : 0),
        playerStartWorkers: d === 0 ? 5 : 3,
        playerStartMarines: d === 0 ? 10 : d === 1 ? 6 : 4,
        playerTickets: 160 + Math.max(0, (2 - d) * 50) + (d === 0 ? 120 : 0),
        enemyTickets: Math.max(40, 160 - Math.max(0, (2 - d) * 55) - (d === 0 ? 80 : 0)),
        enemyBuildSpeed: 0.55 + t * 0.9,
        // Soft bot: longer first delay & tiny waves; hard: faster & thicker.
        softBot: d <= 1,
        t
    };
}

/**
 * Colony RTS campaign — linear ops across arenas with escalating setups.
 * Mission fields override difficulty-scaled skirmish defaults where present.
 */
export const RTS_CAMPAIGN = [
    {
        id: 'rts_op_01',
        num: 1,
        title: '01 · FIRST OUTPOST',
        map: 'cyber_courtyard',
        briefing: 'LuckyStarShip420 colony sims: secure Neon Courtyard against a skeleton hostile outpost.',
        objective: 'Destroy the enemy Command Hub or drain their Control Score.',
        playerMineralsBonus: 100,
        playerMarinesBonus: 2,
        enemyMarines: 2,
        enemyWorkers: 2,
        enemyTurrets: 0,
        enemyBarracks: 1,
        waveSizeMult: 0.55,
        waveStartDelayBonus: 12,
        ticketsFriendly: 200,
        ticketsEnemy: 120
    },
    {
        id: 'rts_op_02',
        num: 2,
        title: '02 · RELAY CONTEST',
        map: 'cyber_courtyard',
        briefing: 'Both sides race the three Relays. Hold two or more to bleed enemy Control Score.',
        objective: 'Capture Relays or raze the enemy Hub.',
        enemyMarines: 4,
        enemyWorkers: 3,
        enemyTurrets: 2,
        enemyBarracks: 1,
        waveSizeMult: 0.85
    },
    {
        id: 'rts_op_03',
        num: 3,
        title: '03 · COURTYARD ESCALATION',
        map: 'cyber_courtyard',
        briefing: 'Second Courtyard certification. Expect denser forward guards and earlier raid waves.',
        objective: 'Break their Hub or win the Relay tug-of-war.',
        playerMineralsBonus: 50,
        enemyMarines: 5,
        enemyWorkers: 3,
        enemyTurrets: 2,
        enemyBarracks: 1,
        enemyHeavies: 1,
        waveSizeMult: 1.0,
        waveStartDelayBonus: -4
    },
    {
        id: 'rts_op_04',
        num: 4,
        title: '04 · FOUNDRY APPROACH',
        map: 'magma_foundry',
        briefing: 'Deploy into Magma Foundry. Lava trenches split the lanes — protect workers and push Relays.',
        objective: 'Hold territory and eliminate the enemy Command Hub.',
        enemyMarines: 6,
        enemyWorkers: 3,
        enemyTurrets: 2,
        enemyBarracks: 1,
        enemyHeavies: 2,
        waveSizeMult: 1.15,
        ticketsFriendly: 150,
        ticketsEnemy: 170
    },
    {
        id: 'rts_op_05',
        num: 5,
        title: '05 · FOUNDRY SIEGE',
        map: 'magma_foundry',
        briefing: 'Reinforced foundry hostiles. Expect denser waves and a tougher Control Score fight.',
        objective: 'Siege the enemy Hub while defending your mineral line.',
        playerMineralsBonus: -40,
        enemyMarines: 7,
        enemyWorkers: 4,
        enemyTurrets: 3,
        enemyBarracks: 1,
        enemyHeavies: 2,
        waveSizeMult: 1.3,
        waveStartDelayBonus: -8,
        ticketsEnemy: 190
    },
    {
        id: 'rts_op_06',
        num: 6,
        title: '06 · COLONY SHIELD FINAL',
        map: 'cyber_courtyard',
        briefing: 'Final certification: a fully armed opposing colony. Prove the LuckyStarShip420 can win open war.',
        objective: 'Total victory — Hub kill or Control Score wipe.',
        enemyMarines: 8,
        enemyWorkers: 4,
        enemyTurrets: 4,
        enemyBarracks: 1,
        enemyHeavies: 3,
        waveSizeMult: 1.45,
        waveStartDelayBonus: -10,
        playerMarinesBonus: -1,
        ticketsFriendly: 140,
        ticketsEnemy: 200
    }
];
