(() => {
    'use strict';

    const SAVE_KEY = 'financial-freedom-neighborhood-v1';
    const GUEST_KEY = 'financial-freedom-neighborhood-guest-v1';
    const SAVE_VERSION = 4;
    const vehicleModel = window.FFVehicles;
    const MONTH_DAYS = 30;
    const START_MINUTES = 8 * 60;
    const CLOSE_MINUTES = 22 * 60;
    const LOAN_TERMS = [6, 12, 18];
    const EMERGENCY_TARGETS = [500, 1000, 1500, '1mo', '3mo'];
    const INVESTMENT_RETURNS = [0.012, -0.021, 0.008, 0.016, -0.009, 0.013];
    const accounts = ['checking', 'savings', 'cash', 'investment'];
    const accountNames = { checking: 'Checking', savings: 'Savings', cash: 'Cash wallet', investment: 'Investments' };

    const SAVINGS_TIERS = [
        { id: 'basic', name: 'Basic Savings', apy: 0.036, minBalance: 0, monthlyFee: 0, penaltyRate: 0, description: 'Flexible everyday savings with no minimum balance.' },
        { id: 'hysa', name: 'High-Yield Savings', apy: 0.048, minBalance: 500, monthlyFee: 5, penaltyRate: 0, description: 'Higher 4.8% APY; $5 monthly fee if balance drops below $500.' },
        { id: 'cd', name: '90-Day Time CD', apy: 0.054, minBalance: 250, monthlyFee: 0, penaltyRate: 0.015, description: '5.4% APY rate; 1.5% early-withdrawal fee on outflows.' }
    ];

    const HEALTH_PLANS = [
        { id: 'basic', name: 'Employer Base Coverage', price: 0, copay: 160, deductible: 900, description: 'Included baseline plan with higher clinic out-of-pocket costs.' },
        { id: 'silver', name: 'Silver Balanced Plan', price: 55, copay: 65, deductible: 350, description: 'Moderate monthly premium that cuts urgent clinic visits substantially.' },
        { id: 'gold', name: 'Gold Low-Copay Plan', price: 110, copay: 25, deductible: 100, description: 'Higher monthly premium for predictable low medical bills.' }
    ];

    const CHILDCARE_PLANS = [
        { id: 'none', name: 'No childcare needed', price: 0, shiftBonusMinutes: 0, energySaved: 0, description: 'No recurring care expense.' },
        { id: 'afterschool', name: 'After-school program', price: 160, shiftBonusMinutes: 25, energySaved: 4, description: 'Frees 25 minutes and 4 energy on busy workdays.' },
        { id: 'fulltime', name: 'Full-day care center', price: 320, shiftBonusMinutes: 50, energySaved: 8, description: 'Frees 50 minutes and 8 energy per shift for training or side gigs.' }
    ];

    const SUBSCRIPTIONS = [
        { id: 'streaming', name: 'Video Streaming', price: 16, energyBonus: 2, description: 'Evening movies (+2 energy on park/home rest when used).' },
        { id: 'music', name: 'Ad-Free Music', price: 11, energyBonus: 1, description: 'Focus audio on commutes (+1 energy recovery).' },
        { id: 'wellness', name: 'Fitness & Wellness App', price: 14, energyBonus: 2, description: 'Guided home workouts (+2 energy on rest).' }
    ];

    const FUNDS = [
        { id: 'bonds', name: 'Safe Bond Fund', fee: 0.0008, baseReturn: 0.0038, volatility: 0.006, description: 'Steady fixed-income fund with low volatility and 0.08% fee.' },
        { id: 'index', name: 'Broad Index Fund', fee: 0.0005, baseReturn: 0.0072, volatility: 0.022, description: 'Diversified low-cost 0.05% fee index tracking broad market returns.' },
        { id: 'growth', name: 'Active Growth Fund', fee: 0.0115, baseReturn: 0.0095, volatility: 0.044, description: 'Higher-upside growth equities with steeper swings and 1.15% fee.' }
    ];

    const PROFILES = [
        {
            id: 'starter', name: 'Starter Household', badge: 'Bank Demo Default',
            description: 'Balanced single adult starting with $1,200 checking, $400 savings, and clean credit.',
            checking: 1200, savings: 400, cash: 60, creditScore: 680, career: null,
            childcare: 'none', healthPlan: 'basic', loan: null
        },
        {
            id: 'graduate', name: 'Recent Graduate', badge: 'Student Loan Focus',
            description: 'Fresh career starter balancing $650 checking and a $3,200 education loan.',
            checking: 650, savings: 250, cash: 40, creditScore: 655, career: 'health',
            childcare: 'none', healthPlan: 'basic',
            loan: { balance: 3200, apr: 0.075, term: 18, payment: 188.45, purpose: 'education' }
        },
        {
            id: 'family', name: 'Growing Family', badge: 'Childcare & Budget',
            description: 'Busy parent balancing higher bills, childcare time trade-offs, and bigger savings goals.',
            checking: 1650, savings: 700, cash: 90, creditScore: 695, career: 'tech',
            childcare: 'afterschool', healthPlan: 'silver', loan: null
        },
        {
            id: 'freelancer', name: 'Independent Freelancer', badge: 'Variable Income & Business',
            description: 'Self-employed consultant with uneven gig payouts, tax reserves, and a business account.',
            checking: 2100, savings: 550, cash: 100, creditScore: 705, career: 'freelance',
            childcare: 'none', healthPlan: 'basic', loan: null, businessActive: true
        }
    ];

    const careers = [
        {
            id: 'health', name: 'Community Health', description: 'Support patients and grow into clinic leadership.',
            minutes: 480, energy: 37, taxRate: 0.14,
            task: { prompt: 'Triage morning clinic check-ins', optionA: 'Streamline intake forms (+5 XP)', optionB: 'Coach a patient on care plan (+$12 tip & +2 XP)' },
            ranks: [
                { title: 'Clinic Assistant', xp: 0, pay: 130 },
                { title: 'Care Coordinator', xp: 60, pay: 165 },
                { title: 'Clinic Supervisor', xp: 150, pay: 215 },
                { title: 'Director of Care', xp: 280, pay: 270 }
            ]
        },
        {
            id: 'tech', name: 'Technology Services', description: 'Solve support requests and build toward systems leadership.',
            minutes: 510, energy: 40, taxRate: 0.16,
            task: { prompt: 'Resolve a branch network ticket', optionA: 'Automate ticket script (+5 XP)', optionB: 'Walk staff through quick fix (+$15 bonus & +2 XP)' },
            ranks: [
                { title: 'Support Associate', xp: 0, pay: 145 },
                { title: 'Systems Specialist', xp: 75, pay: 185 },
                { title: 'Technology Lead', xp: 180, pay: 245 },
                { title: 'Principal Architect', xp: 320, pay: 305 }
            ]
        },
        {
            id: 'trades', name: 'Skilled Trades', description: 'Learn hands-on maintenance and lead a neighborhood crew.',
            minutes: 450, energy: 45, taxRate: 0.15,
            task: { prompt: 'Inspect Maple Street HVAC units', optionA: 'Document preventive checklist (+5 XP)', optionB: 'Finish bonus tune-up (+$16 bonus & +2 XP)' },
            ranks: [
                { title: 'Maintenance Apprentice', xp: 0, pay: 150 },
                { title: 'Service Technician', xp: 80, pay: 190 },
                { title: 'Crew Lead', xp: 170, pay: 240 },
                { title: 'Master Contractor', xp: 300, pay: 295 }
            ]
        },
        {
            id: 'retail', name: 'Retail Operations', description: 'Help local customers with a shorter shift and work toward managing a store.',
            minutes: 360, energy: 26, taxRate: 0.12,
            task: { prompt: 'Organize checkout & inventory display', optionA: 'Optimize restock flow (+5 XP)', optionB: 'Upsell seasonal bundles (+$10 bonus & +2 XP)' },
            ranks: [
                { title: 'Store Associate', xp: 0, pay: 110 },
                { title: 'Shift Supervisor', xp: 50, pay: 140 },
                { title: 'Store Manager', xp: 125, pay: 185 },
                { title: 'District Lead', xp: 240, pay: 235 }
            ]
        },
        {
            id: 'freelance', name: 'Independent Freelancer', description: 'Variable client projects with self-set schedules and quarterly tax discipline.',
            minutes: 420, energy: 35, taxRate: 0.22, variable: true,
            task: { prompt: 'Deliver a Maple Crossing client sprint', optionA: 'Write reusable case study (+5 XP)', optionB: 'Pitch rush add-on (+$22 gig bonus & +2 XP)' },
            ranks: [
                { title: 'Solo Contractor', xp: 0, pay: 135 },
                { title: 'Retainer Consultant', xp: 65, pay: 175 },
                { title: 'Boutique Studio', xp: 160, pay: 235 },
                { title: 'Advisory Partner', xp: 290, pay: 300 }
            ]
        }
    ];

    const bills = [
        { id: 'rent', name: 'Housing', options: [
            { id: 'standard', name: 'Studio apartment', price: 790, description: 'Base overnight energy recovery.' },
            { id: 'plus', name: 'Quiet apartment', price: 925, description: 'Rest restores 8 additional energy.' }
        ] },
        { id: 'utilities', name: 'Utilities', options: [
            { id: 'standard', name: 'Basic utilities', price: 65, description: 'Electricity and water service.' },
            { id: 'plus', name: 'Comfort package', price: 94, description: 'Rest restores 5 additional energy.' }
        ] },
        { id: 'groceries', name: 'Groceries', options: [
            { id: 'standard', name: 'Pantry staples', price: 190, description: 'Base meal and rest recovery.' },
            { id: 'plus', name: 'Meal prep bundle', price: 245, description: 'Rest restores 9 additional energy.' }
        ] },
        { id: 'internet', name: 'Home internet', options: [
            { id: 'standard', name: 'Standard broadband', price: 35, description: 'Training takes 90 minutes and 16 energy.' },
            { id: 'plus', name: 'Fiber service', price: 65, description: 'Training takes 25 fewer minutes and 4 less energy.' }
        ] },
        { id: 'transport', name: 'Transportation', options: [
            { id: 'standard', name: 'Local transit', price: 35, description: 'Base shift time and energy, including commute.' },
            { id: 'plus', name: 'Express transit pass', price: 79, description: 'Shifts use 30 fewer minutes and 6 less energy.' }
        ] },
        { id: 'phone', name: 'Mobile phone', options: [
            { id: 'standard', name: 'Basic mobile', price: 25, description: 'Standard phone time and energy costs.' },
            { id: 'plus', name: 'Priority data', price: 50, description: 'Phone tasks take 15 fewer minutes and 3 less energy.' }
        ] }
    ];

    const device = {
        name: 'New smartphone', price: 340,
        description: 'A one-time purchase. Phone tasks take 20 fewer minutes and 4 less energy.'
    };

    const ACHIEVEMENTS = [
        { id: 'first_shift', title: 'First Paycheck', icon: '💼', desc: 'Complete your first work shift.' },
        { id: 'first_save', title: 'Pay Yourself First', icon: '🏦', desc: 'Move money into savings.' },
        { id: 'atm_visit', title: 'Cash Ready', icon: '💵', desc: 'Withdraw cash at the neighborhood ATM.' },
        { id: 'rate_shopper', title: 'Rate Shopper', icon: '📊', desc: 'Compare 3 loan terms side by side.' },
        { id: 'cushion_500', title: 'Safety Net', icon: '🛡️', desc: 'Reach $500+ in savings.' },
        { id: 'cushion_goal', title: 'Goal Crusher', icon: '🎯', desc: 'Reach your active emergency savings target.' },
        { id: 'promoted', title: 'Climbing the Ladder', icon: '📈', desc: 'Earn a career promotion.' },
        { id: 'streak_5', title: 'Reliable Pro', icon: '🔥', desc: 'Reach a 5-day attendance or savings streak.' },
        { id: 'investor', title: 'Market Debut', icon: '🌱', desc: 'Invest at least $100 in a fund.' },
        { id: 'match_pro', title: 'Free Match', icon: '🤝', desc: 'Capture an employer retirement match.' },
        { id: 'credit_720', title: 'Prime Credit', icon: '⭐', desc: 'Raise your simulated credit score to 720+.' },
        { id: 'debt_free', title: 'Debt Free', icon: '🕊️', desc: 'Pay off an active personal or auto loan in full.' },
        { id: 'car_owner', title: 'Keys in Hand', icon: '🚗', desc: 'Acquire a vehicle at Maple Crossing Autos.' },
        { id: 'scam_shield', title: 'Scam Spotter', icon: '🔒', desc: 'Complete the phishing & fraud check.' },
        { id: 'dispute_pro', title: 'Statement Auditor', icon: '🧾', desc: 'Catch and dispute a duplicate statement charge.' },
        { id: 'month_master', title: 'Month Closed', icon: '📅', desc: 'Complete a 30-day cycle and review your budget.' }
    ];

    const money = amount => Math.round(amount * 100) / 100;
    const ok = (message, extra = {}) => ({ ok: true, message, ...extra });
    const fail = message => ({ ok: false, message });
    const copy = value => JSON.parse(JSON.stringify(value));
    const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
    const fmt = amount => currency.format(amount);

    function hashSeed(str) {
        let h = 2166136261 >>> 0;
        const s = String(str || 'maple-crossing');
        for (let i = 0; i < s.length; i += 1) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return h >>> 0;
    }

    function seededUnit(seed, day, salt = 0) {
        let x = (hashSeed(seed) ^ Math.imul(day + 1, 374761393) ^ Math.imul(salt + 1, 668265263)) >>> 0;
        x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0;
        return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
    }

    function newEmergencyGoal() {
        return { target: EMERGENCY_TARGETS[0], streak: 0, bestStreak: 0, todayNet: 0 };
    }

    function buildStarterLoan(spec, day) {
        if (!spec) return null;
        return {
            balance: spec.balance, apr: spec.apr, term: spec.term, payment: spec.payment,
            purpose: spec.purpose || 'personal', nextDue: day + MONTH_DAYS,
            interestPaid: 0, unpaidInterest: 0, pastDue: 0, missedPayments: 0, installments: 0
        };
    }

    function startingState(profileId = 'starter', seed = 'maple-crossing') {
        const profile = PROFILES.find(p => p.id === profileId) || PROFILES[0];
        const plans = Object.fromEntries(bills.map(bill => [bill.id, 'standard']));
        const dailyPlanPrices = Object.fromEntries(bills.map(bill => [bill.id, bill.options[0].price]));
        const openingTotal = money(profile.checking + profile.savings + profile.cash);
        const loan = buildStarterLoan(profile.loan, 1);
        const initialNetWorth = money(openingTotal - (loan?.balance ?? 0));
        return {
            day: 1, minutes: START_MINUTES, energy: 85,
            profileId: profile.id, seed: String(seed || 'maple-crossing'),
            checking: profile.checking, savings: profile.savings, cash: profile.cash,
            investment: 0, funds: { bonds: 0, index: 0, growth: 0 },
            retirement: 0, retirementRate: 0,
            savingsTier: 'basic', autoSaveAmount: 0,
            device: false, applianceUpgrade: false,
            plans, dailyPlanPrices, accruedPlanPrices: 0,
            healthPlan: profile.healthPlan || 'basic',
            childcare: profile.childcare || 'none',
            subscriptions: { streaming: false, music: false, wellness: false },
            subLastUsed: { streaming: 0, music: 0, wellness: 0 },
            milestones: { worked: false, saved: false, withdrew: false, compared: false },
            emergency: newEmergencyGoal(),
            career: profile.career || null,
            careers: Object.fromEntries(careers.map(career => [career.id, 0])),
            workedDay: 0, trainedDay: 0, phoneDay: 0, mealDay: 0, mealBonus: 0,
            attendanceStreak: 0, lastWorkedDay: 0, quickShiftUnlocked: false,
            loan, billsDue: 0, creditScore: profile.creditScore || 680,
            pendingTransactions: [],
            disputeResolved: false, scamPassed: false,
            neighborQuests: {},
            completedEvents: [], pendingEvent: null,
            business: { active: Boolean(profile.businessActive), cash: 0, revenue: 0, expenses: 0, taxReserve: 0 },
            achievements: [],
            checkpoints: [],
            sandboxGoals: { netWorth: 5000, savings: 1500, creditScore: 720, notes: '' },
            lastMonthReview: null,
            monthSpent: { bills: 0, food: 0, leisure: 0, vehicle: 0, loan: 0, discretionary: 0 },
            monthEarned: 0,
            netWorthHistory: [{ day: 1, netWorth: initialNetWorth, liquid: openingTotal }],
            ledger: [{ day: 1, label: 'Opening balances', amount: openingTotal, category: 'system', status: 'posted', balanceAfter: profile.checking }],
            ...vehicleModel.initial()
        };
    }

    function migrateSnapshot(snapshot) {
        if (!snapshot || typeof snapshot !== 'object' || !snapshot.state || typeof snapshot.state !== 'object') return null;
        const s = copy(snapshot.state);
        if (snapshot.version === 1) {
            s.emergency = s.emergency || newEmergencyGoal();
        }
        if ([1, 2].includes(snapshot.version)) {
            Object.assign(s, vehicleModel.initial());
        }
        if ([1, 2, 3].includes(snapshot.version)) {
            const hadFunds = Boolean(s.funds && typeof s.funds === 'object');
            const base = startingState('starter');
            for (const key of Object.keys(base)) {
                if (s[key] === undefined) s[key] = base[key];
            }
            s.careers = { ...base.careers, ...(s.careers || {}) };
            s.milestones = { ...base.milestones, ...(s.milestones || {}) };
            s.subscriptions = { ...base.subscriptions, ...(s.subscriptions || {}) };
            s.subLastUsed = { ...base.subLastUsed, ...(s.subLastUsed || {}) };
            s.business = { ...base.business, ...(s.business || {}) };
            s.sandboxGoals = { ...base.sandboxGoals, ...(s.sandboxGoals || {}) };
            s.monthSpent = { ...base.monthSpent, ...(s.monthSpent || {}) };
            if (!hadFunds) {
                s.funds = { bonds: 0, index: money(s.investment || 0), growth: 0 };
            }
            if (Array.isArray(s.ledger)) {
                s.ledger = s.ledger.map(entry => ({
                    day: entry.day || 1,
                    label: String(entry.label || 'Activity'),
                    amount: Number(entry.amount) || 0,
                    category: entry.category || 'general',
                    status: entry.status || 'posted',
                    balanceAfter: Number.isFinite(entry.balanceAfter) ? entry.balanceAfter : s.checking
                }));
            }
            if (!Array.isArray(s.netWorthHistory) || !s.netWorthHistory.length) {
                s.netWorthHistory = [{ day: s.day || 1, netWorth: money((s.checking || 0) + (s.savings || 0) + (s.cash || 0) + (s.investment || 0) - (s.billsDue || 0) - (s.loan?.balance || 0)), liquid: money((s.checking || 0) + (s.savings || 0) + (s.cash || 0)) }];
            }
            snapshot = { version: SAVE_VERSION, state: s };
        }
        return snapshot;
    }

    function validateSave(snapshot) {
        const state = snapshot?.state;
        const nonnegative = value => Number.isFinite(value) && value >= 0;
        const integer = value => Number.isInteger(value) && value >= 0;
        if (snapshot?.version !== SAVE_VERSION || !state) return false;
        const basicOk = integer(state.day) && state.day >= 1 &&
            integer(state.minutes) && state.minutes >= START_MINUTES && state.minutes <= CLOSE_MINUTES &&
            integer(state.energy) && state.energy <= 100 &&
            accounts.every(account => nonnegative(state[account])) &&
            nonnegative(state.retirement) && nonnegative(state.billsDue) &&
            typeof state.device === 'boolean' &&
            bills.every(bill => bill.options.some(option => option.id === state.plans?.[bill.id])) &&
            bills.every(bill => bill.options.some(option => option.price === state.dailyPlanPrices?.[bill.id])) &&
            integer(state.accruedPlanPrices) &&
            typeof state.milestones?.worked === 'boolean' && typeof state.milestones?.saved === 'boolean' &&
            EMERGENCY_TARGETS.includes(state.emergency?.target) &&
            integer(state.emergency.streak) && integer(state.emergency.bestStreak) &&
            state.emergency.bestStreak >= state.emergency.streak && Number.isFinite(state.emergency.todayNet) &&
            careers.every(career => integer(state.careers?.[career.id])) &&
            (state.career === null || careers.some(career => career.id === state.career)) &&
            [state.workedDay, state.trainedDay, state.phoneDay].every(day => integer(day) && day <= state.day) &&
            Number.isFinite(state.creditScore) && state.creditScore >= 500 && state.creditScore <= 850 &&
            (state.loan === null || (
                state.loan && ['balance', 'apr', 'payment', 'interestPaid', 'unpaidInterest', 'pastDue'].every(field => nonnegative(state.loan[field])) &&
                state.loan.balance > 0 && state.loan.pastDue <= state.loan.balance &&
                state.loan.unpaidInterest <= state.loan.balance && integer(state.loan.installments) &&
                state.loan.apr <= 1 && state.loan.payment > 0 && [3, 6, 12, 18, 24].includes(state.loan.term) &&
                integer(state.loan.nextDue) && state.loan.nextDue > state.day && integer(state.loan.missedPayments)
            )) &&
            vehicleModel.valid(state) && Array.isArray(state.ledger) && state.ledger.length <= 120 && state.ledger.every(entry =>
                entry && integer(entry.day) && entry.day <= state.day &&
                typeof entry.label === 'string' && Number.isFinite(entry.amount)
            );
        if (!basicOk) return false;
        const fundSum = money((state.funds?.bonds || 0) + (state.funds?.index || 0) + (state.funds?.growth || 0));
        return Math.abs(fundSum - money(state.investment)) <= 0.05;
    }

    function create(options = {}) {
        let guestMode = Boolean(options.guestMode);
        let state = startingState(options.profileId || 'starter', options.seed || 'maple-crossing');
        let persistenceAvailable = true;
        let saveRecovered = false;
        let busy = false;
        const sessionStartTs = Date.now();

        function storageTarget() {
            return guestMode ? window.sessionStorage : window.localStorage;
        }
        function storageKey() {
            return guestMode ? GUEST_KEY : SAVE_KEY;
        }

        if (!options.fresh) {
            try {
                const saved = window.localStorage.getItem(SAVE_KEY);
                if (saved) {
                    try {
                        const rawSnapshot = JSON.parse(saved);
                        const migrated = migrateSnapshot(rawSnapshot);
                        if (validateSave(migrated)) state = migrated.state;
                        else saveRecovered = true;
                    } catch {
                        saveRecovered = true;
                    }
                }
            } catch {
                persistenceAvailable = false;
            }
        }

        const transport = vehicleModel.create({
            getState: () => state,
            record: (label, amount) => record(label, amount, 'vehicle'),
            finish,
            maxMinutes: CLOSE_MINUTES,
            getBudget: () => {
                const career = activeCareer();
                return {
                    takeHome: career ? careerRank(career).pay * 20 : null,
                    householdBills: monthlyBills(),
                    personalPayment: state.loan?.payment ?? 0,
                    creditScore: state.creditScore
                };
            }
        });

        function save() {
            try {
                storageTarget().setItem(storageKey(), JSON.stringify({ version: SAVE_VERSION, state }));
                persistenceAvailable = true;
            } catch {
                persistenceAvailable = false;
            }
        }

        function record(label, amount = 0, category = 'general', status = 'posted') {
            state.ledger.unshift({
                day: state.day, label, amount: money(amount), category, status,
                balanceAfter: state.checking
            });
            if (state.ledger.length > 120) state.ledger.pop();
        }

        function checkAchievements() {
            const unlockedNow = [];
            const unlock = id => {
                if (!state.achievements.includes(id)) {
                    state.achievements.push(id);
                    const def = ACHIEVEMENTS.find(a => a.id === id);
                    if (def) unlockedNow.push(def);
                }
            };
            if (state.milestones.worked) unlock('first_shift');
            if (state.milestones.saved) unlock('first_save');
            if (state.milestones.withdrew) unlock('atm_visit');
            if (state.milestones.compared) unlock('rate_shopper');
            if (state.savings >= 500) unlock('cushion_500');
            if (emergencyProgress().reached) unlock('cushion_goal');
            if (Object.values(state.careers).some(xp => xp >= 50)) unlock('promoted');
            if (state.attendanceStreak >= 5 || state.emergency.bestStreak >= 5) unlock('streak_5');
            if (state.investment >= 100) unlock('investor');
            if (state.retirement > 0) unlock('match_pro');
            if (state.creditScore >= 720) unlock('credit_720');
            if (state.vehicle) unlock('car_owner');
            if (state.scamPassed) unlock('scam_shield');
            if (state.disputeResolved) unlock('dispute_pro');
            if (state.lastMonthReview) unlock('month_master');
            return unlockedNow;
        }

        function finish(message, extra = {}) {
            const newlyUnlocked = checkAchievements();
            save();
            return ok(message, { ...extra, newlyUnlocked });
        }

        function activeCareer() {
            return careers.find(career => career.id === state.career);
        }

        function careerRank(career) {
            return career.ranks.reduce((rank, candidate) => (
                state.careers[career.id] >= candidate.xp ? candidate : rank
            ));
        }

        function monthlyBills() {
            const basePlans = bills.reduce((total, bill) => {
                const option = bill.options.find(plan => plan.id === state.plans[bill.id]);
                const price = bill.id === 'utilities' && state.applianceUpgrade ? Math.max(0, option.price - 22) : option.price;
                return total + price;
            }, 0);
            const health = HEALTH_PLANS.find(h => h.id === state.healthPlan)?.price || 0;
            const childcare = CHILDCARE_PLANS.find(c => c.id === state.childcare)?.price || 0;
            const subs = SUBSCRIPTIONS.reduce((sum, sub) => sum + (state.subscriptions[sub.id] ? sub.price : 0), 0);
            return money(basePlans + health + childcare + subs);
        }

        function dailyPlanTotal() {
            const base = Object.entries(state.dailyPlanPrices).reduce((total, [id, price]) => {
                const adjusted = id === 'utilities' && state.applianceUpgrade ? Math.max(0, price - 22) : price;
                return total + adjusted;
            }, 0);
            const health = HEALTH_PLANS.find(h => h.id === state.healthPlan)?.price || 0;
            const childcare = CHILDCARE_PLANS.find(c => c.id === state.childcare)?.price || 0;
            const subs = SUBSCRIPTIONS.reduce((sum, sub) => sum + (state.subscriptions[sub.id] ? sub.price : 0), 0);
            return money(base + health + childcare + subs);
        }

        function shiftCosts(career) {
            const express = state.plans.transport === 'plus';
            const care = CHILDCARE_PLANS.find(c => c.id === state.childcare) || CHILDCARE_PLANS[0];
            return {
                minutes: Math.max(120, career.minutes - (express ? 30 : 0) - care.shiftBonusMinutes),
                energy: Math.max(10, career.energy - (express ? 6 : 0) - care.energySaved),
                pay: careerRank(career).pay
            };
        }

        function trainingCosts() {
            return state.plans.internet === 'plus' ? { minutes: 65, energy: 12 } : { minutes: 90, energy: 16 };
        }

        function phoneCosts() {
            const upgradedPlan = state.plans.phone === 'plus';
            return {
                minutes: 55 - (upgradedPlan ? 15 : 0) - (state.device ? 20 : 0),
                energy: 12 - (upgradedPlan ? 3 : 0) - (state.device ? 4 : 0)
            };
        }

        function resolvedEmergencyTarget() {
            const raw = state.emergency.target;
            if (raw === '1mo') return money(monthlyBills());
            if (raw === '3mo') return money(monthlyBills() * 3);
            return raw;
        }

        function emergencyProgress() {
            const { target: targetKey, todayNet, streak, bestStreak } = state.emergency;
            const target = resolvedEmergencyTarget();
            const currentStreak = streak + (todayNet > 0 ? 1 : 0);
            return {
                targetKey, target, saved: state.savings, remaining: money(Math.max(0, target - state.savings)),
                percent: Math.min(100, (state.savings / Math.max(1, target)) * 100),
                reached: state.savings >= target,
                streak: currentStreak, bestStreak: Math.max(bestStreak, currentStreak)
            };
        }

        function pendingTotal() {
            return money((state.pendingTransactions || []).reduce((sum, p) => sum + Math.max(0, -p.amount), 0));
        }

        function computeNetWorth(vehicleSummary) {
            const vehicle = vehicleSummary ?? transport.summary();
            const vehicleEquity = (vehicle?.value ?? 0) - (vehicle?.balance ?? 0) -
                (vehicle?.mode === 'lease' ? vehicle.pastDue : 0);
            return money(
                state.checking + state.savings + state.cash + state.investment + state.retirement +
                (state.business?.cash || 0) - state.billsDue - (state.loan?.balance ?? 0) -
                state.vehicleChargesDue + vehicleEquity
            );
        }

        function getCreditReport() {
            const totalDebt = money((state.loan?.balance || 0) + (state.vehicle?.mode === 'finance' ? state.vehicle.balance : 0));
            const missed = state.loan?.missedPayments || 0;
            const utilImpact = totalDebt === 0 ? '+25 Strong low-debt ratio' : totalDebt > 5000 ? '-20 Elevated debt balance' : '0 Moderate debt balance';
            const historyImpact = state.day >= 30 ? '+15 Established account age' : '+5 Building account age';
            const paymentImpact = missed > 0 ? `-${missed * 28} Missed payment(s)` : '+20 On-time payment record';
            return {
                score: Math.round(state.creditScore),
                tier: state.creditScore >= 740 ? 'Excellent' : state.creditScore >= 700 ? 'Good' : state.creditScore >= 660 ? 'Fair' : 'Building',
                factors: [paymentImpact, utilImpact, historyImpact]
            };
        }

        function adjustCredit(delta) {
            state.creditScore = Math.max(500, Math.min(850, Math.round(state.creditScore + delta)));
        }

        function getChapters() {
            const c1 = [
                { done: Boolean(state.career), label: 'Choose a job' },
                { done: state.milestones.worked, label: 'Earn your first paycheck' },
                { done: state.milestones.saved, label: 'Set aside some savings' },
                { done: state.milestones.withdrew, label: 'Withdraw cash' },
                { done: state.milestones.compared || Boolean(state.loan), label: 'Compare loan costs' }
            ];
            const c2 = [
                { done: state.savings >= 500, label: 'Build a $500+ savings cushion' },
                { done: Object.values(state.careers).some(xp => xp >= 50), label: 'Earn a career promotion' },
                { done: state.disputeResolved && state.scamPassed, label: 'Pass statement & scam checks' }
            ];
            const c3 = [
                { done: state.investment >= 100, label: 'Invest $100+ across funds' },
                { done: state.retirement > 0, label: 'Capture employer retirement match' },
                { done: Boolean(state.lastMonthReview), label: 'Close Day 30 budget review' }
            ];
            const nw = computeNetWorth();
            const c4 = [
                { done: nw >= (state.sandboxGoals?.netWorth || 5000), label: `Reach ${fmt(state.sandboxGoals?.netWorth || 5000)} net worth` },
                { done: state.creditScore >= 720, label: 'Achieve 720+ Prime Credit' },
                { done: Object.keys(state.neighborQuests || {}).length >= 3, label: 'Complete 3+ neighbor quests' }
            ];
            const chapters = [
                { id: 1, title: 'First payday', steps: c1 },
                { id: 2, title: 'Stability & credit', steps: c2 },
                { id: 3, title: 'Investing & month close', steps: c3 },
                { id: 4, title: 'Financial freedom', steps: c4 }
            ].map(ch => ({ ...ch, completed: ch.steps.every(s => s.done), doneCount: ch.steps.filter(s => s.done).length }));
            const active = chapters.find(c => !c.completed) || chapters[3];
            return { chapters, active };
        }

        function getState() {
            const career = activeCareer();
            const vehicle = transport.summary();
            const netWorth = computeNetWorth(vehicle);
            const nextBillDay = Math.ceil(state.day / MONTH_DAYS) * MONTH_DAYS + 1;
            const daysAfterToday = nextBillDay - state.day - 1;
            const upcomingBills = (state.accruedPlanPrices + dailyPlanTotal() + daysAfterToday * monthlyBills()) / MONTH_DAYS;
            const pendingOut = pendingTotal();
            return {
                ...copy(state),
                vehicle,
                netWorth,
                availableChecking: money(Math.max(0, state.checking - pendingOut)),
                pendingOut,
                monthlyBills: monthlyBills(),
                nextBillDay,
                daysUntilBill: nextBillDay - state.day,
                upcomingBills: money(upcomingBills),
                phoneCosts: phoneCosts(),
                trainingCosts: trainingCosts(),
                shift: career ? shiftCosts(career) : null,
                emergency: emergencyProgress(),
                creditReport: getCreditReport(),
                chapters: getChapters(),
                guestMode,
                persistenceAvailable,
                saveRecovered
            };
        }

        function reserveActivity(costs) {
            if (state.minutes + costs.minutes > CLOSE_MINUTES) return fail('There is not enough time left today. Rest to start a new day.');
            if (state.energy < costs.energy) return fail('You are low on energy. Rest to start a new day.');
            state.minutes += costs.minutes;
            state.energy -= costs.energy;
            return ok('');
        }

        function parseAmount(value) {
            if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+(?:\.\d{1,2})?$/.test(value.trim()))) return null;
            const amount = Number(value);
            return Number.isFinite(amount) && amount > 0 && amount <= 1e9 && money(amount) === amount ? amount : null;
        }

        function syncInvestmentSum() {
            state.investment = money((state.funds.bonds || 0) + (state.funds.index || 0) + (state.funds.growth || 0));
        }

        function transfer(from, to, value) {
            if (busy) return fail('Another transaction is in progress.');
            busy = true;
            try {
                if (!accounts.includes(from) || !accounts.includes(to) || from === to) return fail('Choose two different accounts.');
                if (from !== 'checking' && to !== 'checking') return fail('Move funds through checking first.');
                const amount = parseAmount(value);
                if (amount === null) return fail('Enter a positive amount with up to two decimal places.');
                if (state[from] < amount) return fail(`There are insufficient funds in ${accountNames[from].toLowerCase()}.`);

                let penalty = 0;
                if (from === 'savings' && state.savingsTier === 'cd') {
                    penalty = money(amount * 0.015);
                }

                state[from] = money(state[from] - amount);
                if (to === 'investment') {
                    state.funds.index = money((state.funds.index || 0) + amount);
                    syncInvestmentSum();
                } else if (from === 'investment') {
                    let remaining = amount;
                    for (const key of ['index', 'bonds', 'growth']) {
                        const take = Math.min(remaining, state.funds[key] || 0);
                        state.funds[key] = money((state.funds[key] || 0) - take);
                        remaining = money(remaining - take);
                    }
                    syncInvestmentSum();
                    state[to] = money(state[to] + amount);
                } else {
                    state[to] = money(state[to] + money(amount - penalty));
                }

                if (to === 'savings') {
                    state.milestones.saved = true;
                    state.emergency.todayNet = money(state.emergency.todayNet + amount);
                }
                if (from === 'savings') state.emergency.todayNet = money(state.emergency.todayNet - amount);
                if (to === 'cash') state.milestones.withdrew = true;

                record(`${accountNames[from]} → ${accountNames[to]}${penalty ? ` (${fmt(penalty)} CD fee)` : ''}`, amount, 'transfer');
                return finish(`${fmt(amount)} moved to ${accountNames[to].toLowerCase()}.${penalty ? ` Early CD penalty: ${fmt(penalty)}.` : ''}`);
            } finally {
                busy = false;
            }
        }

        function setSavingsTier(tierId) {
            const tier = SAVINGS_TIERS.find(t => t.id === tierId);
            if (!tier) return fail('Choose an available savings account tier.');
            if (state.savingsTier === tierId) return ok(`${tier.name} is already active.`);
            if (state.savings < tier.minBalance && tierId === 'cd') {
                return fail(`A 90-Day Time CD requires at least ${fmt(tier.minBalance)} in savings.`);
            }
            state.savingsTier = tierId;
            record(`Switched to ${tier.name}`, 0, 'banking');
            return finish(`${tier.name} (${(tier.apy * 100).toFixed(1)}% APY) is now active.`);
        }

        function setAutoSave(value) {
            const allowed = [0, 25, 50, 100];
            const amount = Number(value);
            if (!allowed.includes(amount)) return fail('Choose $0, $25, $50, or $100 auto-save per shift.');
            state.autoSaveAmount = amount;
            record(`Auto-save set to ${fmt(amount)}/shift`, 0, 'banking');
            return finish(amount ? `Automatic ${fmt(amount)} savings transfer enabled after each shift.` : 'Automatic savings transfer turned off.');
        }

        function setEmergencyTarget(value) {
            const target = EMERGENCY_TARGETS.includes(value) ? value : parseAmount(value);
            if (!EMERGENCY_TARGETS.includes(target)) return fail('Choose a savings goal of $500, $1,000, $1,500, 1 month, or 3 months of bills.');
            state.emergency.target = target;
            const resolved = resolvedEmergencyTarget();
            record(`Emergency savings goal set to ${fmt(resolved)}`, 0, 'banking');
            return finish(`Emergency savings goal set to ${fmt(resolved)}.`);
        }

        function applyCareer(id) {
            const career = careers.find(option => option.id === id);
            if (!career) return fail('Choose an available career.');
            if (state.career === id) return fail('You already work in this career.');
            const prev = state.career;
            state.career = id;
            record(`Joined ${career.name}`, 0, 'career');
            return finish(`You joined ${career.name} as ${careerRank(career).title}.${prev ? ' Transitioning roles resets your current shift streak.' : ''}`);
        }

        function previewCareerWeek(id) {
            const career = careers.find(c => c.id === id);
            if (!career) return null;
            const rank = careerRank(career);
            const express = state.plans.transport === 'plus';
            const shiftMins = career.minutes - (express ? 30 : 0);
            const shiftEnergy = career.energy - (express ? 6 : 0);
            const netWeek = money(rank.pay * 5);
            const grossWeek = money(netWeek / (1 - career.taxRate));
            const taxWeek = money(grossWeek - netWeek);
            const estMonthNet = money(rank.pay * 20);
            return {
                id: career.id, name: career.name, title: rank.title,
                shiftPay: rank.pay, shiftHours: money(shiftMins / 60), shiftEnergy,
                grossWeek, taxWeek, netWeek, monthlyBills: monthlyBills(),
                monthlySurplus: money(estMonthNet - monthlyBills())
            };
        }

        function gainExperience(career, amount) {
            const previousRank = careerRank(career);
            state.careers[career.id] += amount;
            const rank = careerRank(career);
            if (rank === previousRank) return '';
            adjustCredit(8);
            record(`Promoted to ${rank.title}`, 0, 'career');
            return ` Promoted to ${rank.title}. Your next shift pays ${fmt(rank.pay)}.`;
        }

        function setRetirementRate(rate) {
            const allowed = [0, 0.03, 0.06];
            const val = Number(rate);
            if (!allowed.includes(val)) return fail('Choose 0%, 3%, or 6% retirement contribution.');
            state.retirementRate = val;
            record(`Retirement contribution set to ${Math.round(val * 100)}%`, 0, 'investing');
            return finish(`Retirement contribution updated to ${Math.round(val * 100)}% per shift.`);
        }

        function work(opts = {}) {
            if (busy) return fail('Shift already processing.');
            busy = true;
            try {
                const career = activeCareer();
                if (!career) return fail('Choose a career before working a shift.');
                if (state.workedDay === state.day) return fail('You already worked a shift today.');
                const full = shiftCosts(career);
                const partTime = Boolean(opts.partTime);
                const costs = partTime
                    ? { minutes: Math.round(full.minutes * 0.5), energy: Math.round(full.energy * 0.5), pay: money(full.pay * 0.55) }
                    : full;
                const result = reserveActivity(costs);
                if (!result.ok) return result;

                state.workedDay = state.day;
                state.milestones.worked = true;
                state.quickShiftUnlocked = true;

                let baseNet = costs.pay;
                if (career.variable) {
                    const variance = 0.85 + seededUnit(state.seed, state.day, 17) * 0.35;
                    baseNet = money(baseNet * variance);
                }

                let taskBonusPay = 0;
                let taskBonusXp = 0;
                if (opts.taskChoice === 'xp') taskBonusXp = 5;
                else if (opts.taskChoice === 'pay') {
                    taskBonusXp = 2;
                    taskBonusPay = career.id === 'freelance' ? 22 : career.id === 'trades' ? 16 : career.id === 'tech' ? 15 : career.id === 'health' ? 12 : 10;
                }

                const streakBroken = state.lastWorkedDay > 0 && state.day - state.lastWorkedDay > 2;
                state.attendanceStreak = streakBroken ? 1 : state.attendanceStreak + 1;
                state.lastWorkedDay = state.day;
                let streakBonus = 0;
                if (state.attendanceStreak > 0 && state.attendanceStreak % 5 === 0) {
                    streakBonus = 35;
                    taskBonusXp += 3;
                }

                const gross = money((baseNet + taskBonusPay + streakBonus) / (1 - career.taxRate));
                const taxWithheld = money(gross - (baseNet + taskBonusPay + streakBonus));
                const retirementEmployee = state.retirementRate > 0 ? money(baseNet * state.retirementRate) : 0;
                const employerMatch = (state.retirementRate > 0 && career.id !== 'freelance')
                    ? money(baseNet * Math.min(0.04, state.retirementRate))
                    : 0;
                const netDeposit = money(baseNet + taskBonusPay + streakBonus - retirementEmployee);

                state.checking = money(state.checking + netDeposit);
                state.retirement = money(state.retirement + retirementEmployee + employerMatch);
                state.monthEarned = money((state.monthEarned || 0) + netDeposit);

                let autoSaved = 0;
                if (state.autoSaveAmount > 0 && state.checking >= state.autoSaveAmount) {
                    autoSaved = state.autoSaveAmount;
                    state.checking = money(state.checking - autoSaved);
                    state.savings = money(state.savings + autoSaved);
                    state.milestones.saved = true;
                    state.emergency.todayNet = money(state.emergency.todayNet + autoSaved);
                }

                const xpEarned = (partTime ? 12 : 20) + taskBonusXp;
                record(`${career.name}${partTime ? ' (half)' : ''} shift`, netDeposit, 'income');
                if (autoSaved) record('Auto-save transfer → Savings', autoSaved, 'transfer');
                const promotion = gainExperience(career, xpEarned);
                const stub = { gross, taxWithheld, retirementEmployee, employerMatch, netDeposit, autoSaved, streakBonus, streak: state.attendanceStreak, xpEarned };
                const bonusNote = streakBonus ? ` +${fmt(streakBonus)} 5-day attendance bonus!` : '';
                const autoNote = autoSaved ? ` ${fmt(autoSaved)} auto-saved.` : '';
                return finish(`Shift complete. ${fmt(netDeposit)} take-home pay deposited and ${xpEarned} career XP earned.${bonusNote}${autoNote}${promotion}`, { stub });
            } finally {
                busy = false;
            }
        }

        function train() {
            const career = activeCareer();
            if (!career) return fail('Choose a career before training.');
            if (state.trainedDay === state.day) return fail('You already trained today.');
            const result = reserveActivity(trainingCosts());
            if (!result.ok) return result;
            state.trainedDay = state.day;
            record(`${career.name} training`, 0, 'career');
            const promotion = gainExperience(career, 15);
            return finish(`Training complete. You earned 15 career XP.${promotion}`);
        }

        function setPlan(id, optionId) {
            const bill = bills.find(item => item.id === id);
            const option = bill?.options.find(item => item.id === optionId);
            if (!option) return fail('Choose an available bill option.');
            if (state.plans[id] === option.id) return fail('You already use this plan.');
            state.plans[id] = option.id;
            state.dailyPlanPrices[id] = Math.max(state.dailyPlanPrices[id], option.price);
            record(`Changed ${bill.name.toLowerCase()} to ${option.name}`, 0, 'bills');
            return finish(`${option.name} is active. Your next bill statement is estimated at ${fmt(getState().upcomingBills)}.`);
        }

        function setHealthPlan(planId) {
            const plan = HEALTH_PLANS.find(h => h.id === planId);
            if (!plan) return fail('Choose an available health plan.');
            if (state.healthPlan === planId) return ok(`${plan.name} is already active.`);
            state.healthPlan = planId;
            record(`Health plan changed to ${plan.name}`, 0, 'bills');
            return finish(`${plan.name} active (${fmt(plan.price)}/cycle). Clinic copay is now ${fmt(plan.copay)}.`);
        }

        function setChildcare(planId) {
            const plan = CHILDCARE_PLANS.find(c => c.id === planId);
            if (!plan) return fail('Choose an available childcare plan.');
            if (state.childcare === planId) return ok(`${plan.name} is already active.`);
            state.childcare = planId;
            record(`Childcare set to ${plan.name}`, 0, 'bills');
            return finish(`${plan.name} updated (${fmt(plan.price)}/cycle).`);
        }

        function toggleSubscription(subId) {
            const sub = SUBSCRIPTIONS.find(s => s.id === subId);
            if (!sub) return fail('Subscription not found.');
            state.subscriptions[subId] = !state.subscriptions[subId];
            if (state.subscriptions[subId]) state.subLastUsed[subId] = state.day;
            record(`${state.subscriptions[subId] ? 'Subscribed to' : 'Canceled'} ${sub.name}`, 0, 'bills');
            return finish(`${sub.name} is now ${state.subscriptions[subId] ? 'active' : 'canceled'}.`);
        }

        function buyApplianceUpgrade() {
            if (state.applianceUpgrade) return fail('Energy-efficient appliances are already installed.');
            const price = 260;
            if (state.checking < price) return fail('There are insufficient funds in checking.');
            state.checking = money(state.checking - price);
            state.applianceUpgrade = true;
            state.monthSpent.discretionary = money((state.monthSpent.discretionary || 0) + price);
            record('Energy-efficient appliance upgrade', -price, 'bills');
            return finish(`Upgraded appliances for ${fmt(price)}. Monthly utilities drop by $22 (12-month payback).`);
        }

        function cookMeal() {
            if (state.mealDay === state.day) return fail('Today’s meal plan is already set.');
            const res = reserveActivity({ minutes: 35, energy: 6 });
            if (!res.ok) return res;
            state.mealDay = state.day;
            state.mealBonus = 6;
            record('Cooked meal at home (+6 overnight energy)', 0, 'lifestyle');
            return finish('Home-cooked meal prepared! Saves ~$18 vs takeout and adds +6 overnight rest energy.');
        }

        function buyTakeout() {
            if (state.mealDay === state.day) return fail('Today’s meal plan is already set.');
            const price = 18;
            if (state.checking < price && state.cash < price) return fail('You need $18 in checking or wallet cash.');
            if (state.cash >= price) {
                state.cash = money(state.cash - price);
                record('Maple Market takeout meal (cash)', -price, 'food', 'posted');
            } else {
                state.checking = money(state.checking - price);
                state.pendingTransactions.push({ id: `tx-${state.day}-${Date.now()}`, day: state.day, label: 'Maple Market takeout (pending auth)', amount: -price, category: 'food' });
                record('Maple Market takeout (pending)', -price, 'food', 'pending');
            }
            state.mealDay = state.day;
            state.energy = Math.min(100, state.energy + 8);
            state.monthSpent.food = money((state.monthSpent.food || 0) + price);
            return finish('Takeout meal enjoyed (+8 energy immediately). Card charges clear tomorrow morning.');
        }

        function parkBreak() {
            const res = reserveActivity({ minutes: 30, energy: 0 });
            if (!res.ok) return res;
            state.energy = Math.min(100, state.energy + 12);
            for (const subId of Object.keys(state.subscriptions)) {
                if (state.subscriptions[subId]) state.subLastUsed[subId] = state.day;
            }
            record('Maple Square park break (+12 energy)', 0, 'lifestyle');
            return finish('Refreshed at Maple Square (+12 energy restored for 30 minutes).');
        }

        function buyDevice() {
            if (state.device) return fail('You already own this phone.');
            if (state.checking < device.price) return fail('There are insufficient funds in checking.');
            state.checking = money(state.checking - device.price);
            state.device = true;
            state.monthSpent.discretionary = money((state.monthSpent.discretionary || 0) + device.price);
            record(device.name, -device.price, 'lifestyle');
            return finish(`Phone upgraded for ${fmt(device.price)}. Future phone tasks take less time and energy.`);
        }

        function phoneTask() {
            if (state.phoneDay === state.day) return fail('Today’s phone check-in is complete.');
            const costs = phoneCosts();
            const result = reserveActivity(costs);
            if (!result.ok) return result;
            state.phoneDay = state.day;
            if (state.subscriptions.wellness) state.subLastUsed.wellness = state.day;
            record('Reviewed account activity and upcoming bills', 0, 'banking');
            const billsMessage = state.billsDue ? `You have ${fmt(state.billsDue)} in unpaid bills.` : `The next monthly statement is day ${getState().nextBillDay}.`;
            return finish(`Phone check-in took ${costs.minutes} minutes and ${costs.energy} energy. ${billsMessage}`);
        }

        function resolveDispute(selectedItem) {
            if (state.disputeResolved) return ok('You already resolved the duplicate statement charge ($24.50 provisional credit applied).');
            if (selectedItem !== 'dup-coffee') return fail('Look closer: find two identical $24.50 Maple Roasters charges on the same day.');
            state.disputeResolved = true;
            state.checking = money(state.checking + 24.5);
            record('Duplicate merchant charge refunded ($24.50)', 24.5, 'banking');
            return finish('Duplicate $24.50 charge spotted and disputed! Provisional credit deposited into checking.');
        }

        function completeScamCheck(redFlagsCount, actionChoice) {
            if (redFlagsCount < 2 || actionChoice !== 'official') {
                return fail('Spot at least 2 red flags (urgency + lookalike link) and verify through the bank’s official portal—never click unknown links.');
            }
            state.scamPassed = true;
            record('Completed bank phishing & fraud verification', 0, 'banking');
            return finish('Great catch! Verifying via official bank channels protected your accounts.');
        }

        function simulateShortfall(purchaseAmount) {
            const amount = parseAmount(purchaseAmount);
            if (amount === null) return fail('Enter a valid purchase amount.');
            const avail = money(Math.max(0, state.checking - pendingTotal()));
            const after = money(avail - amount);
            const billsSoon = getState().daysUntilBill <= 7 ? getState().upcomingBills : state.billsDue;
            const shortfall = money(Math.max(0, billsSoon - after));
            const career = activeCareer();
            const shiftPay = career ? careerRank(career).pay : 110;
            const shiftsNeeded = shortfall > 0 ? Math.ceil(shortfall / shiftPay) : 0;
            return ok(
                after < 0
                    ? `Declined / Overdraft Alert: ${fmt(amount)} exceeds available checking (${fmt(avail)}) by ${fmt(-after)}.`
                    : shortfall > 0
                        ? `Caution: Checking would drop to ${fmt(after)}, leaving ${fmt(shortfall)} short for upcoming bills.`
                        : `Covered safely: ${fmt(after)} remains in checking after ${fmt(amount)}.`,
                {
                    avail, after, shortfall,
                    options: [
                        `Move ${fmt(Math.max(0, amount - avail + billsSoon))} from savings (${fmt(state.savings)} available)`,
                        `Work ${Math.max(1, shiftsNeeded)} extra shift(s) (~${fmt(shiftPay)}/shift)`,
                        'Defer this purchase until after the next statement settles'
                    ]
                }
            );
        }

        function buildAmortization(principal, apr, term) {
            const rate = apr / 12;
            const payment = money(principal * rate / (1 - (1 + rate) ** -term));
            let balance = principal;
            let total = 0;
            const schedule = [];
            for (let month = 1; month <= term; month += 1) {
                const interest = money(balance * rate);
                balance = money(balance + interest);
                const installment = month === term ? balance : Math.min(payment, balance);
                const principalPaid = money(installment - interest);
                balance = money(balance - installment);
                total = money(total + installment);
                schedule.push({ month, payment: installment, principal: principalPaid, interest, endingBalance: balance });
            }
            return { payment, total, interest: money(total - principal), schedule };
        }

        function simulateExtraPayment(principal, apr, term, extraMonthly) {
            const extra = Math.max(0, Number(extraMonthly) || 0);
            const base = buildAmortization(principal, apr, term);
            const rate = apr / 12;
            let balance = principal;
            let months = 0;
            let totalInterest = 0;
            while (balance > 0.01 && months < 120) {
                months += 1;
                const interest = money(balance * rate);
                totalInterest = money(totalInterest + interest);
                balance = money(balance + interest);
                const pay = Math.min(balance, base.payment + extra);
                balance = money(balance - pay);
            }
            return {
                baseMonths: term, newMonths: months, monthsSaved: Math.max(0, term - months),
                baseInterest: base.interest, newInterest: totalInterest,
                interestSaved: money(Math.max(0, base.interest - totalInterest))
            };
        }

        function creditLoanAdj() {
            if (state.creditScore >= 740) return -0.015;
            if (state.creditScore >= 700) return -0.005;
            if (state.creditScore >= 660) return 0; // preserves exact 9/11/13% at default 680!
            if (state.creditScore >= 600) return 0.02;
            return 0.04;
        }

        function quoteLoan(value, termValue, purpose = 'personal') {
            const amount = parseAmount(value);
            const term = Number(termValue);
            const minAmt = purpose === 'bridge' ? 250 : 500;
            const maxAmt = purpose === 'bridge' ? 1500 : 10000;
            if (amount === null || amount < minAmt || amount > maxAmt) {
                return fail(`Enter a loan amount from ${fmt(minAmt)} to ${fmt(maxAmt)}.`);
            }
            const allowedTerms = purpose === 'bridge' ? [3, 6] : purpose === 'education' ? [6, 12, 18, 24] : LOAN_TERMS;
            if (!allowedTerms.includes(term)) return fail(`Choose an available term (${allowedTerms.join(', ')} months).`);

            const baseApr = { 3: 0.08, 6: 0.09, 12: 0.11, 18: 0.13, 24: 0.14 }[term];
            const purposeAdj = purpose === 'education' ? -0.015 : purpose === 'bridge' ? 0.01 : 0;
            const apr = money(Math.max(0.045, baseApr + purposeAdj + creditLoanAdj()));
            const amort = buildAmortization(amount, apr, term);
            const career = activeCareer();
            const estimatedTakeHome = career ? careerRank(career).pay * 20 : null;
            const billTotal = monthlyBills();
            const vehicleCommitments = transport.commitments();
            const afterBills = career ? money(estimatedTakeHome - billTotal - vehicleCommitments) : null;
            const paymentLimit = career ? money(Math.max(0, Math.min(estimatedTakeHome * 0.15, afterBills * 0.5))) : null;
            const terms = {
                amount, term, purpose, apr, payment: amort.payment, total: amort.total,
                interest: amort.interest, schedule: amort.schedule, installmentCount: term,
                reserve: state.savings, firstDueDay: state.day + MONTH_DAYS,
                estimatedTakeHome, monthlyBills: billTotal, vehicleCommitments, paymentLimit,
                remainingAfterPayment: career ? money(afterBills - amort.payment) : null
            };
            if (state.loan) return { ...terms, ...fail('Pay off your current loan before opening another.') };
            if (!career) return { ...terms, ...fail('Choose a career so the bank can estimate your take-home pay and assess the payment.') };
            if (state.billsDue > 0 || state.vehicleChargesDue > 0 || state.vehicle?.pastDue > 0) {
                return { ...terms, ...fail('Clear your overdue bills and vehicle payments before applying.') };
            }
            if (amort.payment > paymentLimit) {
                return { ...terms, ...fail(`Your budget supports up to ${fmt(paymentLimit)} per month based on 20 shifts and your current bills. Try a smaller amount or compare a longer term.`) };
            }
            return {
                ...terms,
                ...ok(`After your current bills and this payment, you would have ${fmt(terms.remainingAfterPayment)} left in a month with 20 shifts.`)
            };
        }

        function comparePurchaseOptions(amountValue) {
            const amount = parseAmount(amountValue);
            if (amount === null || amount < 500 || amount > 10000) return fail('Enter a goal amount from $500 to $10,000.');
            const loan12 = quoteLoan(amount, 12, 'personal');
            const career = activeCareer();
            const shiftPay = career ? careerRank(career).pay : 110;
            const shiftsNeeded = Math.ceil(Math.max(0, amount - state.savings) / Math.max(1, shiftPay * 0.5));
            return ok('Three funding paths compared.', {
                amount,
                fromSavings: { available: state.savings >= amount, reserveLeft: money(state.savings - amount), interestCost: 0 },
                fromLoan: { payment: loan12.payment, total: loan12.total, interestCost: loan12.interest, apr: loan12.apr },
                fromWaiting: { shiftsNeeded, totalCost: amount, note: `Save 50% of ${shiftsNeeded} shift(s) to pay cash with $0 interest.` }
            });
        }

        function recordLoanComparison() {
            if (state.milestones.compared) return;
            state.milestones.compared = true;
            save();
        }

        function takeLoan(amount, term, purpose = 'personal') {
            const quote = quoteLoan(amount, term, purpose);
            if (!quote.ok) return quote;
            const nextDue = quote.firstDueDay;
            state.loan = {
                balance: quote.amount, apr: quote.apr, term: quote.term, payment: quote.payment,
                purpose, nextDue, interestPaid: 0, unpaidInterest: 0, pastDue: 0, missedPayments: 0, installments: 0
            };
            state.checking = money(state.checking + quote.amount);
            record(`${purpose[0].toUpperCase() + purpose.slice(1)} loan deposited`, quote.amount, 'loan');
            return finish(`${fmt(quote.amount)} deposited to checking. Your first automatic payment is due on day ${nextDue}.`);
        }

        function applyPayment(amount, label) {
            const loan = state.loan;
            state.checking = money(state.checking - amount);
            loan.balance = money(loan.balance - amount);
            loan.pastDue = money(Math.max(0, loan.pastDue - amount));
            const interest = Math.min(amount, loan.unpaidInterest);
            loan.interestPaid = money(loan.interestPaid + interest);
            loan.unpaidInterest = money(loan.unpaidInterest - interest);
            state.monthSpent.loan = money((state.monthSpent.loan || 0) + amount);
            record(label, -amount, 'loan');
            if (loan.balance === 0) {
                state.loan = null;
                adjustCredit(14);
                if (!state.achievements.includes('debt_free')) state.achievements.push('debt_free');
                record('Personal loan paid in full', 0, 'loan');
            }
        }

        function repayLoan(value) {
            if (!state.loan) return fail('There is no active loan.');
            const amount = parseAmount(value);
            if (amount === null) return fail('Enter a positive payment amount with up to two decimal places.');
            if (amount > state.loan.balance) return fail('The payment exceeds the remaining loan balance.');
            if (amount > state.checking) return fail('There are insufficient funds in checking.');
            applyPayment(amount, 'Manual loan payment');
            return finish(state.loan ? `Payment received. Your remaining balance is ${fmt(state.loan.balance)}.` : 'Your loan is paid in full!');
        }

        function quoteHardship() {
            if (!state.loan) return fail('No active loan for hardship options.');
            const loan = state.loan;
            const remainingTerms = Math.max(2, loan.term - loan.installments);
            const extendedTerm = Math.min(24, remainingTerms + 6);
            const extended = buildAmortization(loan.balance, loan.apr, extendedTerm);
            return ok('Compare two fictional hardship options for your current balance.', {
                balance: loan.balance,
                extension: { newNextDue: loan.nextDue + MONTH_DAYS, payment: loan.payment, note: 'Pauses the next due date by 30 days; interest continues to accrue.' },
                restructure: { newTerm: extendedTerm, newPayment: extended.payment, totalInterest: extended.interest, note: `Spreads ${fmt(loan.balance)} over ${extendedTerm} installments to reduce monthly payment from ${fmt(loan.payment)} to ${fmt(extended.payment)}.` }
            });
        }

        function applyHardship(option) {
            if (!state.loan) return fail('No active loan.');
            if (option === 'extension') {
                state.loan.nextDue += MONTH_DAYS;
                state.loan.pastDue = 0;
                record('Loan hardship: 30-day payment extension', 0, 'loan');
                return finish(`Payment extended 30 days. Next due date is now day ${state.loan.nextDue}.`);
            }
            if (option === 'restructure') {
                const q = quoteHardship();
                state.loan.term = q.restructure.newTerm + state.loan.installments;
                state.loan.payment = q.restructure.newPayment;
                state.loan.pastDue = 0;
                record('Loan hardship: restructured payment schedule', 0, 'loan');
                return finish(`Loan schedule revised to ${fmt(state.loan.payment)}/month.`);
            }
            return fail('Choose extension or restructure.');
        }

        function buyFund(fundId, value) {
            const fund = FUNDS.find(f => f.id === fundId);
            if (!fund) return fail('Choose an available fund.');
            const amount = parseAmount(value);
            if (amount === null) return fail('Enter a valid amount.');
            if (state.checking < amount) return fail('Insufficient funds in checking.');
            state.checking = money(state.checking - amount);
            state.funds[fundId] = money((state.funds[fundId] || 0) + amount);
            syncInvestmentSum();
            record(`Bought ${fund.name}`, amount, 'investing');
            return finish(`Invested ${fmt(amount)} into ${fund.name}.`);
        }

        function sellFund(fundId, value) {
            const fund = FUNDS.find(f => f.id === fundId);
            if (!fund) return fail('Choose an available fund.');
            const amount = parseAmount(value);
            if (amount === null) return fail('Enter a valid amount.');
            if ((state.funds[fundId] || 0) < amount) return fail(`Insufficient balance in ${fund.name}.`);
            state.funds[fundId] = money(state.funds[fundId] - amount);
            syncInvestmentSum();
            state.checking = money(state.checking + amount);
            record(`Sold ${fund.name}`, amount, 'investing');
            return finish(`Sold ${fmt(amount)} from ${fund.name} to checking.`);
        }

        function rebalanceFunds(targets = { bonds: 0.3, index: 0.5, growth: 0.2 }) {
            syncInvestmentSum();
            if (state.investment <= 0) return fail('Invest at least $1 before rebalancing.');
            const b = money(state.investment * (targets.bonds ?? 0.3));
            const i = money(state.investment * (targets.index ?? 0.5));
            const g = money(state.investment - b - i);
            state.funds = { bonds: b, index: i, growth: g };
            syncInvestmentSum();
            record('Rebalanced portfolio (30/50/20)', 0, 'investing');
            return finish(`Portfolio rebalanced: ${fmt(b)} Bonds · ${fmt(i)} Index · ${fmt(g)} Growth.`);
        }

        function businessAction(action, amountValue, note = '') {
            if (action === 'open') {
                state.business.active = true;
                record('Opened separate business checking account', 0, 'business');
                return finish('Separate Business Account opened! Keep client income and household spending distinct.');
            }
            if (!state.business.active) return fail('Open your separate business account first.');
            const amount = parseAmount(amountValue);
            if (amount === null) return fail('Enter a valid positive amount.');
            if (action === 'invoice') {
                const tax = money(amount * 0.25);
                state.business.cash = money(state.business.cash + amount);
                state.business.revenue = money(state.business.revenue + amount);
                state.business.taxReserve = money(state.business.taxReserve + tax);
                record(`Business invoice paid (${note || 'Client'})`, amount, 'business');
                return finish(`Recorded ${fmt(amount)} client payment in Business Checking. Recommended 25% tax reserve: ${fmt(tax)}.`);
            }
            if (action === 'expense') {
                if (state.business.cash < amount) return fail('Insufficient business cash.');
                state.business.cash = money(state.business.cash - amount);
                state.business.expenses = money(state.business.expenses + amount);
                record(`Business expense (${note || 'Supplies'})`, -amount, 'business');
                return finish(`Logged ${fmt(amount)} deductible business expense.`);
            }
            if (action === 'draw') {
                if (state.business.cash < amount) return fail('Insufficient business cash.');
                state.business.cash = money(state.business.cash - amount);
                state.checking = money(state.checking + amount);
                record('Owner draw → Household checking', amount, 'business');
                return finish(`Transferred ${fmt(amount)} owner draw into household checking.`);
            }
            return fail('Choose a valid business action.');
        }

        function compareRentVsBuy(homePrice = 165000, downPct = 0.1) {
            const price = Math.max(80000, Math.min(500000, Number(homePrice) || 165000));
            const down = money(price * Math.max(0.03, Math.min(0.4, Number(downPct) || 0.1)));
            const closingCosts = money(price * 0.03);
            const cashNeeded = money(down + closingCosts);
            const principal = money(price - down);
            const mortgage = buildAmortization(principal, 0.064, 360);
            const taxHoaIns = money((price * 0.012) / 12 + 165);
            const monthlyOwn = money(mortgage.payment + taxHoaIns);
            const currentRent = bills[0].options.find(o => o.id === state.plans.rent)?.price || 790;
            const fiveYrEquity = money(down + mortgage.schedule.slice(0, 60).reduce((s, r) => s + r.principal, 0));
            return {
                price, down, closingCosts, cashNeeded,
                canAffordDown: money(state.checking + state.savings) >= cashNeeded,
                monthlyMortgagePI: mortgage.payment, taxHoaIns, monthlyOwn, currentRent,
                monthlyDiff: money(monthlyOwn - currentRent), fiveYrEquity
            };
        }

        function processLoanDue() {
            const loan = state.loan;
            const interest = money((loan.balance - loan.unpaidInterest) * loan.apr / 12);
            loan.unpaidInterest = money(loan.unpaidInterest + interest);
            loan.balance = money(loan.balance + interest);
            loan.installments += 1;
            loan.pastDue = loan.installments >= loan.term ? loan.balance : money(Math.min(loan.balance, loan.pastDue + loan.payment));
            loan.nextDue += MONTH_DAYS;
            record('Monthly loan interest posted', -interest, 'loan');

            const available = Math.min(state.checking, loan.pastDue);
            if (available > 0) applyPayment(available, 'Automatic loan payment');
            if (state.loan?.pastDue > 0) {
                loan.missedPayments += 1;
                adjustCredit(-22);
                record('Loan payment shortfall', -loan.pastDue, 'loan');
                return `${fmt(loan.pastDue)} is past due after the automatic loan payment. Make a payment at the bank.`;
            }
            if (state.loan) adjustCredit(4);
            return state.loan ? 'The automatic loan payment cleared.' : 'Your final loan payment cleared.';
        }

        function payBills() {
            if (!state.billsDue) return fail('There are no household bills due.');
            if (state.checking < state.billsDue) return fail('Checking cannot cover the full bill balance. Add funds or work a shift.');
            const amount = state.billsDue;
            state.checking = money(state.checking - amount);
            state.billsDue = 0;
            state.monthSpent.bills = money((state.monthSpent.bills || 0) + amount);
            adjustCredit(5);
            record('Household bills paid', -amount, 'bills');
            return finish(`You paid ${fmt(amount)} in household bills.`);
        }

        function closeMonth() {
            const total = money(state.accruedPlanPrices / MONTH_DAYS);
            state.accruedPlanPrices = 0;
            state.billsDue = money(state.billsDue + total);
            record('Monthly household bills posted', -total, 'bills');

            const tier = SAVINGS_TIERS.find(t => t.id === state.savingsTier) || SAVINGS_TIERS[0];
            const monthlyRate = tier.apy / 12;
            let interest = money(state.savings * monthlyRate);
            if (state.savingsTier === 'basic' && Math.abs(monthlyRate - 0.003) < 0.0001) {
                interest = money(state.savings * 0.003);
            }
            let fee = 0;
            if (tier.monthlyFee > 0 && state.savings < tier.minBalance) {
                fee = Math.min(state.savings, tier.monthlyFee);
            }
            state.savings = money(state.savings + interest - fee);
            if (interest) record(`Simulated savings interest (${tier.name})`, interest, 'banking');
            if (fee) record(`${tier.name} low-balance fee`, -fee, 'banking');

            const cycle = Math.max(1, Math.round((state.day - 1) / MONTH_DAYS));
            let totalInvestDelta = 0;
            for (const fund of FUNDS) {
                const bal = state.funds[fund.id] || 0;
                if (bal <= 0) continue;
                const cycRet = fund.id === 'index'
                    ? INVESTMENT_RETURNS[(cycle - 1) % INVESTMENT_RETURNS.length]
                    : (fund.baseReturn + (seededUnit(state.seed, state.day, fund.id.length) - 0.45) * fund.volatility);
                const netRet = cycRet - fund.fee / 12;
                const delta = money(bal * netRet);
                state.funds[fund.id] = money(Math.max(0, bal + delta));
                totalInvestDelta = money(totalInvestDelta + delta);
            }
            syncInvestmentSum();
            if (totalInvestDelta) record('Simulated investment return', totalInvestDelta, 'investing');

            if (state.retirement > 0) {
                const retGain = money(state.retirement * 0.006);
                state.retirement = money(state.retirement + retGain);
                if (retGain) record('Retirement portfolio growth', retGain, 'investing');
            }

            const prevHistory = state.netWorthHistory[Math.max(0, state.netWorthHistory.length - MONTH_DAYS)] || state.netWorthHistory[0];
            const nwNow = computeNetWorth();
            const earned = state.monthEarned || 0;
            const plannedBills = monthlyBills();
            const actualOut = money(total + (state.monthSpent.food || 0) + (state.monthSpent.loan || 0) + (state.monthSpent.discretionary || 0));
            state.lastMonthReview = {
                month: cycle,
                dayClosed: state.day,
                earned,
                plannedBills,
                actualBills: total,
                otherSpent: money(actualOut - total),
                savingsRate: earned > 0 ? Math.max(0, Math.round(((earned - actualOut) / earned) * 100)) : 0,
                netWorthDelta: money(nwNow - (prevHistory?.netWorth ?? nwNow))
            };
            state.monthSpent = { bills: 0, food: 0, leisure: 0, vehicle: 0, loan: 0, discretionary: 0 };
            state.monthEarned = 0;
            return `Household bills posted. Total due: ${fmt(state.billsDue)}.`;
        }

        function settlePendingTransactions() {
            if (!state.pendingTransactions?.length) return 0;
            const count = state.pendingTransactions.length;
            state.pendingTransactions = [];
            for (const entry of state.ledger) {
                if (entry.status === 'pending') entry.status = 'posted';
            }
            return count;
        }

        function rest() {
            if (busy) return fail('Already advancing day.');
            busy = true;
            try {
                const subBonus = SUBSCRIPTIONS.reduce((sum, s) => sum + (state.subscriptions[s.id] ? s.energyBonus : 0), 0);
                const recovery = 62 + (state.plans.rent === 'plus' ? 8 : 0) +
                    (state.plans.utilities === 'plus' ? 5 : 0) + (state.plans.groceries === 'plus' ? 9 : 0) +
                    (state.mealBonus || 0) + subBonus;
                state.mealBonus = 0;
                const emergency = state.emergency;
                emergency.streak = emergency.todayNet > 0 ? emergency.streak + 1 : 0;
                emergency.bestStreak = Math.max(emergency.bestStreak, emergency.streak);
                emergency.todayNet = 0;
                state.accruedPlanPrices += dailyPlanTotal();
                for (const bill of bills) {
                    state.dailyPlanPrices[bill.id] = bill.options.find(option => option.id === state.plans[bill.id]).price;
                }
                const settled = settlePendingTransactions();
                state.day += 1;
                state.minutes = START_MINUTES;
                state.energy = Math.min(100, state.energy + recovery);
                const messages = [`Day ${state.day} started with ${state.energy} energy.`];
                if (settled) messages.push(`${settled} pending card charge(s) settled.`);
                if ((state.day - 1) % MONTH_DAYS === 0) messages.push(closeMonth());
                if (state.loan && state.day >= state.loan.nextDue) messages.push(processLoanDue());
                messages.push(...transport.closeDay());

                const nw = computeNetWorth();
                state.netWorthHistory.push({ day: state.day, netWorth: nw, liquid: money(state.checking + state.savings + state.cash) });
                if (state.netWorthHistory.length > 90) state.netWorthHistory.shift();

                if (window.FFScenarios && !state.pendingEvent && state.day >= 3) {
                    const ev = window.FFScenarios.pickDailyEvent(state);
                    if (ev) state.pendingEvent = ev;
                }
                return finish(messages.join(' '));
            } finally {
                busy = false;
            }
        }

        function resolveLifeEvent(choiceIndex) {
            const ev = state.pendingEvent;
            if (!ev) return fail('No active life event.');
            const choice = ev.choices?.[choiceIndex];
            if (!choice) return fail('Choose a valid response.');
            if (choice.requireChecking && state.checking < choice.cost) {
                return fail(`Insufficient checking balance (${fmt(choice.cost)} needed).`);
            }
            if (choice.requireSavings && state.savings < choice.cost) {
                return fail(`Insufficient savings balance (${fmt(choice.cost)} needed).`);
            }
            let cost = choice.cost || 0;
            if (ev.id === 'clinic_visit' && choice.useInsurance) {
                const hp = HEALTH_PLANS.find(h => h.id === state.healthPlan) || HEALTH_PLANS[0];
                cost = hp.copay;
            }
            if (cost > 0) {
                if (choice.from === 'savings') {
                    if (state.savings < cost) return fail(`Need ${fmt(cost)} in savings.`);
                    state.savings = money(state.savings - cost);
                } else {
                    if (state.checking < cost) return fail(`Need ${fmt(cost)} in checking.`);
                    state.checking = money(state.checking - cost);
                }
                record(`${ev.title}: ${choice.label}`, -cost, 'event');
            } else if (choice.reward > 0) {
                state.checking = money(state.checking + choice.reward);
                record(`${ev.title}: ${choice.label}`, choice.reward, 'event');
            } else if (choice.addBills > 0) {
                state.billsDue = money(state.billsDue + choice.addBills);
                record(`${ev.title}: added to bills`, -choice.addBills, 'bills');
            } else {
                record(`${ev.title}: ${choice.label}`, 0, 'event');
            }
            if (choice.energyDelta) {
                state.energy = Math.max(0, Math.min(100, state.energy + choice.energyDelta));
            }
            if (choice.creditDelta) adjustCredit(choice.creditDelta);
            state.completedEvents.push(ev.id);
            state.pendingEvent = null;
            return finish(choice.outcome.replace('{COST}', fmt(cost)));
        }

        function completeNeighborQuest(questId, answerIndex) {
            if (!window.FFScenarios) return fail('Scenario module unavailable.');
            const quest = window.FFScenarios.NEIGHBOR_QUESTS.find(q => q.id === questId);
            if (!quest) return fail('Quest not found.');
            const correct = answerIndex === quest.correctIndex;
            state.neighborQuests[questId] = { done: true, correct };
            if (correct && !state.neighborQuests[questId + '_rewarded']) {
                state.neighborQuests[questId + '_rewarded'] = true;
                state.checking = money(state.checking + 15);
                record(`Neighbor quest: ${quest.neighbor}`, 15, 'community');
            }
            return finish(correct ? `${quest.successMsg} (+$15 community thank-you bonus!)` : quest.retryMsg, { correct });
        }

        function saveCheckpoint(name = '') {
            const label = (name || `Day ${state.day} Snapshot`).slice(0, 40);
            const snap = {
                id: `cp-${Date.now()}`,
                label,
                day: state.day,
                netWorth: computeNetWorth(),
                checking: state.checking,
                savings: state.savings,
                debt: money((state.loan?.balance || 0) + (state.vehicle?.mode === 'finance' ? state.vehicle.balance : 0)),
                state: copy({ ...state, checkpoints: [] })
            };
            state.checkpoints.unshift(snap);
            if (state.checkpoints.length > 3) state.checkpoints.pop();
            return finish(`Saved checkpoint "${label}" on Day ${state.day}.`);
        }

        function restoreCheckpoint(id) {
            const cp = state.checkpoints.find(c => c.id === id);
            if (!cp) return fail('Checkpoint not found.');
            const preservedCheckpoints = copy(state.checkpoints);
            state = copy(cp.state);
            state.checkpoints = preservedCheckpoints;
            return finish(`Rewound to checkpoint "${cp.label}" (Day ${state.day}).`);
        }

        function setSandboxGoals(goals) {
            state.sandboxGoals = {
                netWorth: Math.max(500, Number(goals.netWorth) || 5000),
                savings: Math.max(100, Number(goals.savings) || 1500),
                creditScore: Math.max(550, Math.min(850, Number(goals.creditScore) || 720)),
                notes: String(goals.notes || '').slice(0, 240)
            };
            return finish('Sandbox plan & milestones saved.');
        }

        function setGuestMode(enabled) {
            guestMode = Boolean(enabled);
            if (guestMode) {
                try { window.sessionStorage.setItem(GUEST_KEY, JSON.stringify({ version: SAVE_VERSION, state })); } catch {}
            } else {
                try { window.sessionStorage.removeItem(GUEST_KEY); } catch {}
                save();
            }
            return ok(guestMode ? 'Guest classroom session active (session-only, clears on close).' : 'Standard device save mode restored.');
        }

        function exportSave() {
            return JSON.stringify({ version: SAVE_VERSION, exportedAt: new Date().toISOString(), state }, null, 2);
        }

        function importSave(rawJson) {
            try {
                const parsed = JSON.parse(rawJson);
                const migrated = migrateSnapshot(parsed);
                if (!validateSave(migrated)) return fail('Invalid or incompatible Financial Freedom save format.');
                state = migrated.state;
                save();
                return finish(`Save restored (Day ${state.day}).`);
            } catch {
                return fail('Could not parse save JSON.');
            }
        }

        function eraseAllData() {
            try {
                window.localStorage.removeItem(SAVE_KEY);
                window.sessionStorage.removeItem(GUEST_KEY);
            } catch {}
            state = startingState('starter', state.seed);
            return ok('All local simulation data erased and reset to Day 1.');
        }

        function getAggregateTelemetry() {
            return {
                schema: 'ff-aggregate-telemetry-v1',
                profileId: state.profileId,
                dayReached: state.day,
                sessionDurationSec: Math.round((Date.now() - sessionStartTs) / 1000),
                milestones: copy(state.milestones),
                chaptersCompleted: getChapters().chapters.filter(c => c.completed).map(c => c.id),
                achievementCount: state.achievements.length,
                disputeCompleted: state.disputeResolved,
                scamCheckCompleted: state.scamPassed,
                hasVehicle: Boolean(state.vehicle),
                hasLoan: Boolean(state.loan)
            };
        }

        function verifyInvariants() {
            const issues = [];
            if (state.checking < 0 || state.savings < 0 || state.cash < 0 || state.investment < 0 || state.retirement < 0) {
                issues.push('Negative account balance detected');
            }
            const fundSum = money((state.funds.bonds || 0) + (state.funds.index || 0) + (state.funds.growth || 0));
            if (Math.abs(fundSum - state.investment) > 0.05) {
                issues.push(`Fund sum ${fundSum} != investment ${state.investment}`);
            }
            if (state.creditScore < 500 || state.creditScore > 850) {
                issues.push('Credit score out of [500, 850]');
            }
            if (state.loan && (state.loan.balance <= 0 || state.loan.pastDue > state.loan.balance + 0.01)) {
                issues.push('Invalid active loan state');
            }
            return { ok: issues.length === 0, issues };
        }

        function loadMidDemoPreset() {
            state = startingState('starter', state.seed);
            state.career = 'retail';
            state.careers.retail = 40;
            state.milestones = { worked: true, saved: true, withdrew: true, compared: false };
            state.checking = 1260;
            state.savings = 500;
            state.cash = 80;
            state.workedDay = 1;
            state.day = 2;
            state.energy = 95;
            state.ledger.unshift(
                { day: 1, label: 'Retail Operations shift', amount: 110, category: 'income', status: 'posted', balanceAfter: 1310 },
                { day: 1, label: 'Checking → Savings', amount: 100, category: 'transfer', status: 'posted', balanceAfter: 1210 },
                { day: 1, label: 'Checking → Cash wallet', amount: 20, category: 'transfer', status: 'posted', balanceAfter: 1190 }
            );
            save();
            return finish('Loaded Mid-Demo Recovery Point (Day 2 · Retail Associate · $500 savings).');
        }

        function restart(profileId = 'starter', seed = 'maple-crossing') {
            state = startingState(profileId, seed);
            saveRecovered = false;
            save();
            return ok(persistenceAvailable
                ? `Started ${PROFILES.find(p => p.id === state.profileId)?.name || 'new'} household on Day 1.`
                : 'A new neighborhood game has started for this session.');
        }

        return {
            getState, transfer, setSavingsTier, setAutoSave, setEmergencyTarget,
            applyCareer, previewCareerWeek, setRetirementRate, work, train, rest,
            setPlan, setHealthPlan, setChildcare, toggleSubscription, buyApplianceUpgrade,
            cookMeal, buyTakeout, parkBreak, buyDevice, phoneTask,
            resolveDispute, completeScamCheck, simulateShortfall,
            quoteLoan, buildAmortization, simulateExtraPayment, comparePurchaseOptions,
            recordLoanComparison, takeLoan, repayLoan, quoteHardship, applyHardship,
            buyFund, sellFund, rebalanceFunds, businessAction, compareRentVsBuy,
            resolveLifeEvent, completeNeighborQuest, saveCheckpoint, restoreCheckpoint,
            setSandboxGoals, setGuestMode, exportSave, importSave, eraseAllData,
            getAggregateTelemetry, verifyInvariants, loadMidDemoPreset, payBills, restart,
            quoteVehicle: transport.quoteVehicle, acquireVehicle: transport.acquireVehicle,
            quoteVehicleExit: transport.quoteVehicleExit, payVehicle: transport.payVehicle,
            sellVehicle: transport.sellVehicle, returnLease: transport.returnLease, buyOutLease: transport.buyOutLease,
            travel: transport.travel
        };
    }

    window.FFEconomy = {
        create,
        careers: copy(careers),
        bills: copy(bills),
        device: copy(device),
        profiles: copy(PROFILES),
        savingsTiers: copy(SAVINGS_TIERS),
        healthPlans: copy(HEALTH_PLANS),
        childcarePlans: copy(CHILDCARE_PLANS),
        subscriptions: copy(SUBSCRIPTIONS),
        funds: copy(FUNDS),
        achievements: copy(ACHIEVEMENTS),
        loanTerms: [...LOAN_TERMS],
        emergencyTargets: [...EMERGENCY_TARGETS],
        vehicles: copy(vehicleModel.offers),
        vehicleTerms: copy(vehicleModel.terms)
    };
})();
