import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ledger = JSON.parse(readFileSync(path.join(root, 'games/gravegain2dC/IMPROVEMENTS.json'), 'utf8'));
const DATA = require('../../games/gravegain2dC/src/data.js');
const EngineMod = require('../../games/gravegain2dC/src/engine.js');

assert.equal(ledger.count, 1000, 'Ledger count field must be 1000');
assert.equal(ledger.items.length, 1000, 'Ledger must contain exactly 1000 items');

const keys = new Set();
let missing = [];
for (const item of ledger.items) {
    assert.ok(item.n >= 1 && item.n <= 1000, 'Ledger item number in range');
    assert.ok(item.category && item.key && item.title && item.evidence, 'Ledger item fields present');
    const uniq = item.category + ':' + item.key;
    assert.equal(keys.has(uniq), false, 'Duplicate ledger key ' + uniq);
    keys.add(uniq);
    if (!DATA.resolveEvidence(item.evidence)) missing.push(item.evidence);
}

assert.equal(missing.length, 0, 'Unresolved evidence keys: ' + missing.slice(0, 12).join(', '));

// Runtime smoke: expansion heroes/weapons/challenges/hazards work in engine
{
    const storage = {
        map: Object.create(null),
        getItem(k) { return Object.prototype.hasOwnProperty.call(this.map, k) ? this.map[k] : null; },
        setItem(k, v) { this.map[k] = String(v); }
    };
    const engine = EngineMod.create({ data: DATA, storage });
    assert.equal(engine.getImprovementCount(), 1000);

    const expandedHero = DATA.HEROES.find((h) => h.id === 'hero_01');
    assert.ok(expandedHero, 'Expanded hero present');
    // Unlock first expansion tier by clearing crater
    storage.setItem('gravegain2dC_survivors_v1', JSON.stringify({
        gold: 0,
        unlockedStages: ['crater_alpha', 'ley_caverns'],
        clearedStages: ['crater_alpha']
    }));
    const engine2 = EngineMod.create({ data: DATA, storage });
    assert.equal(engine2.isHeroUnlocked(expandedHero), true);

    engine2.setChallenge('chal_swarm');
    const state = engine2.startRun({
        heroId: 'lisa',
        stageId: 'crater_alpha',
        challengeId: 'chal_swarm',
        stageDuration: 8,
        ignoreUnlocks: true
    });
    assert.equal(state.challengeTag, 'swarm');
    assert.ok(state.spawnCap >= 300);

    const frostStage = DATA.getStage('stage_x01');
    assert.ok(frostStage, 'Expansion stage present');
    const frostRun = engine2.startRun({
        heroId: 'lisa',
        stageId: frostStage.id,
        ignoreUnlocks: true,
        stageDuration: 5
    });
    assert.ok(frostRun.hazards.length >= 6);
    assert.ok(DATA.getWeapon('wpn_x01'), 'Expansion weapon present');
    assert.ok(DATA.getEvolution('evo_x01'), 'Expansion evolution present');
    assert.ok(DATA.getPassive('passive_x01'), 'Expansion passive present');

    // Generic ultimate kinds fire without throwing
    frostRun.squad[0].ultimateKind = 'meteor';
    frostRun.ultCooldown = 0;
    assert.equal(engine2.triggerUltimate(), true);

    console.log('[PASS] 1000 improvements ledger resolves against live catalogs + runtime smoke');
}

console.log('All GraveGain2DC improvement audits passed!');
