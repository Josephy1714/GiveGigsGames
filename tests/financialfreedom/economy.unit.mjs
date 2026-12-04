import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(__dirname, '../../games/financialfreedom');

function makeStorage() {
    const store = new Map();
    return {
        getItem: k => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: k => store.delete(k),
        clear: () => store.clear()
    };
}

function createEnv(seedStorage = {}) {
    const localStorage = makeStorage();
    for (const [k, v] of Object.entries(seedStorage)) localStorage.setItem(k, v);
    const sessionStorage = makeStorage();
    const windowObj = {
        localStorage,
        sessionStorage,
        matchMedia: () => ({ matches: false })
    };
    windowObj.window = windowObj;
    const context = vm.createContext({
        window: windowObj,
        Intl,
        Math,
        Number,
        String,
        Object,
        Array,
        JSON,
        Date,
        Map,
        Set,
        Error,
        isFinite,
        isNaN
    });
    for (const file of ['neighborhood-vehicles.js', 'neighborhood-scenarios.js', 'neighborhood-economy.js']) {
        const code = fs.readFileSync(path.join(gameDir, file), 'utf8');
        vm.runInContext(code, context, { filename: file });
    }
    return { context, window: windowObj, localStorage, sessionStorage };
}

// 1. Bank demo exact math verification
{
    const { window } = createEnv();
    const eco = window.FFEconomy.create({ fresh: true });
    let s = eco.getState();
    assert.equal(s.checking, 1200);
    assert.equal(s.savings, 400);
    assert.equal(s.cash, 60);
    assert.equal(s.monthlyBills, 1140);
    assert.equal(s.netWorth, 1660);

    // Choose Retail Operations, work shift -> +$110 checking, +20 XP
    assert.equal(eco.applyCareer('retail').ok, true);
    const shiftRes = eco.work();
    assert.equal(shiftRes.ok, true);
    assert.equal(shiftRes.stub.netDeposit, 110);
    s = eco.getState();
    assert.equal(s.checking, 1310);

    // Transfer $50 checking -> savings, net worth unchanged
    assert.equal(eco.transfer('checking', 'savings', 50).ok, true);
    s = eco.getState();
    assert.equal(s.checking, 1260);
    assert.equal(s.savings, 450);
    assert.equal(s.netWorth, 1770);

    // Compare $500 loan 6m vs 12m exact guide.html numbers
    const q6 = eco.quoteLoan(500, 6);
    const q12 = eco.quoteLoan(500, 12);
    assert.equal(q6.ok, true);
    assert.equal(q6.payment, 85.53);
    assert.equal(q6.total, 513.22);
    assert.equal(q12.ok, true);
    assert.equal(q12.payment, 44.19);
    assert.equal(q12.total, 530.26);
    assert.equal(eco.verifyInvariants().ok, true);
}

// 2. All profiles, 5 careers, 401k match, auto-save, half-shift, pending auth settlement
{
    const { window } = createEnv();
    for (const p of window.FFEconomy.profiles) {
        const eco = window.FFEconomy.create({ fresh: true, profileId: p.id, seed: 'unit-seed' });
        assert.equal(eco.verifyInvariants().ok, true);
        if (!eco.getState().career) eco.applyCareer('freelance');
        assert.equal(eco.setRetirementRate(0.06).ok, true);
        assert.equal(eco.setAutoSave(25).ok, true);
        const w = eco.work({ partTime: true, taskChoice: 'xp' });
        assert.equal(w.ok, true);
        assert.ok(eco.getState().retirement > 0);
        assert.equal(eco.buyTakeout().ok, true);
        assert.ok(eco.getState().pendingOut === 18 || eco.getState().cash < 100);
        eco.rest();
        assert.equal(eco.getState().pendingOut, 0);
        assert.equal(eco.verifyInvariants().ok, true);
    }
}

// 3. Investing, 3 funds, rebalance, business account, month close, checkpoints
{
    const { window } = createEnv();
    const eco = window.FFEconomy.create({ fresh: true });
    eco.applyCareer('tech');
    eco.work();
    assert.equal(eco.buyFund('bonds', 100).ok, true);
    assert.equal(eco.buyFund('growth', 200).ok, true);
    assert.equal(eco.getState().investment, 300);
    assert.equal(eco.rebalanceFunds().ok, true);
    assert.equal(eco.getState().funds.bonds, 90);
    assert.equal(eco.getState().funds.index, 150);
    assert.equal(eco.getState().funds.growth, 60);

    // Business separate account
    assert.equal(eco.businessAction('open').ok, true);
    assert.equal(eco.businessAction('invoice', 400).ok, true);
    assert.equal(eco.businessAction('expense', 100).ok, true);
    assert.equal(eco.businessAction('draw', 150).ok, true);
    assert.equal(eco.getState().business.cash, 150);

    // Checkpoint bookmark & rewind
    const cpRes = eco.saveCheckpoint('Before Rest');
    assert.equal(cpRes.ok, true);
    const cpId = eco.getState().checkpoints[0].id;
    for (let i = 0; i < 30; i += 1) {
        if (eco.getState().pendingEvent) {
            eco.resolveLifeEvent(eco.getState().pendingEvent.choices.length - 1);
        }
        eco.rest();
    }
    assert.equal(eco.getState().day, 31);
    assert.ok(eco.getState().lastMonthReview);
    assert.equal(eco.verifyInvariants().ok, true);
    assert.equal(eco.restoreCheckpoint(cpId).ok, true);
    assert.equal(eco.getState().day, 1);
}

// 4. Vehicle TCO, financing, lease, dispute, scam check, neighbor quests, telemetry privacy
{
    const { window } = createEnv();
    const eco = window.FFEconomy.create({ fresh: true });
    eco.applyCareer('trades');
    eco.work();
    const q = eco.quoteVehicle('sedan', 'finance', { term: 48 });
    assert.equal(q.ok, true);
    assert.ok(q.tco && q.tco.total36Mo > 0);
    assert.equal(eco.acquireVehicle('sedan', 'finance', { term: 48 }).ok, true);
    assert.equal(eco.getState().vehicle.id, 'sedan');
    assert.equal(eco.resolveDispute('ok-grocer').ok, false);
    assert.equal(eco.resolveDispute('dup-coffee').ok, true);
    assert.equal(eco.completeScamCheck(3, 'official').ok, true);
    assert.equal(eco.completeNeighborQuest('apy_vs_apr', 0).ok, true);

    const tel = eco.getAggregateTelemetry();
    assert.equal(tel.schema, 'ff-aggregate-telemetry-v1');
    assert.equal('checking' in tel, false);
    assert.equal('notes' in tel, false);
    assert.equal(eco.verifyInvariants().ok, true);
}

// 5. Save migration (v3 -> v4) & corrupt save recovery
{
    const v3Snapshot = {
        version: 3,
        state: {
            day: 5, minutes: 540, energy: 75,
            checking: 1500, savings: 600, cash: 50, investment: 200,
            device: false,
            plans: { rent: 'standard', utilities: 'standard', groceries: 'standard', internet: 'standard', transport: 'standard', phone: 'standard' },
            dailyPlanPrices: { rent: 790, utilities: 65, groceries: 190, internet: 35, transport: 35, phone: 25 },
            accruedPlanPrices: 4560,
            milestones: { worked: true, saved: true, withdrew: false, compared: false },
            emergency: { target: 500, streak: 1, bestStreak: 1, todayNet: 0 },
            career: 'retail', careers: { health: 0, tech: 0, trades: 0, retail: 40 },
            workedDay: 5, trainedDay: 0, phoneDay: 0, loan: null, billsDue: 0,
            ledger: [{ day: 5, label: 'Retail shift', amount: 110 }],
            vehicle: null, vehicleChargesDue: 0, lastTravel: null
        }
    };
    const { window: w1 } = createEnv({ 'financial-freedom-neighborhood-v1': JSON.stringify(v3Snapshot) });
    const eco1 = w1.FFEconomy.create();
    const s1 = eco1.getState();
    assert.equal(s1.day, 5);
    assert.equal(s1.saveRecovered, false);
    assert.equal(s1.investment, 200);
    assert.equal(s1.funds.index, 200);
    assert.equal(eco1.verifyInvariants().ok, true);

    const { window: w2 } = createEnv({ 'financial-freedom-neighborhood-v1': '{corrupt-json' });
    const eco2 = w2.FFEconomy.create();
    assert.equal(eco2.getState().saveRecovered, true);
    assert.equal(eco2.getState().day, 1);
}

// 6. Scenario labs math sanity
{
    const { window } = createEnv();
    const S = window.FFScenarios;
    const comp = S.compoundingComparison(150);
    assert.ok(comp[0].balance > comp[1].balance && comp[1].balance > comp[2].balance);
    const fee = S.feeDragComparison(2000, 150, 25);
    assert.ok(fee.feeCost > 10000);
    const stress = S.reserveStressTest(900);
    assert.equal(stress[0].borrowed, 400);
    assert.equal(stress[1].borrowed, 0);
}

console.log('ALL FINANCIAL FREEDOM ECONOMY UNIT TESTS PASSED (6 suites)');
