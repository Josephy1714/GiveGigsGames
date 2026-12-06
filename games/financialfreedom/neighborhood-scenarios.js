(() => {
    'use strict';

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

    const LIFE_EVENTS = [
        {
            id: 'clinic_visit',
            minDay: 4,
            title: 'Urgent Clinic Checkup',
            category: 'Health Coverage Test',
            description: 'You woke up with a stubborn fever and visited Maple Clinic. Your out-of-pocket cost depends on your active health plan.',
            choices: [
                { label: 'Use active health plan (checking)', useInsurance: true, cost: 160, from: 'checking', requireChecking: false, creditDelta: 2, energyDelta: 6, outcome: 'Paid {COST} copay from checking using your health plan and recovered.' },
                { label: 'Rest at home instead ($0, -14 energy)', cost: 0, energyDelta: -14, outcome: 'Skipped the clinic visit; saved cash today but lost 14 energy.' }
            ]
        },
        {
            id: 'renter_repair',
            minDay: 6,
            title: 'Renter Emergency: Burst Sink Pipe',
            category: 'Branching Renter Scenario',
            description: 'A pipe under your kitchen sink sprung a leak ($240 emergency plumber quote). Choose how to respond:',
            choices: [
                { label: 'Pay from Emergency Savings ($240)', cost: 240, from: 'savings', requireSavings: true, creditDelta: 3, outcome: 'Covered the {COST} repair smoothly from your emergency reserve!' },
                { label: 'Pay from Checking ($240)', cost: 240, from: 'checking', requireChecking: true, outcome: 'Paid {COST} from checking. Double-check your upcoming bill coverage.' },
                { label: 'Request Landlord Maintenance & Split ($65)', cost: 65, from: 'checking', requireChecking: false, addBills: 0, outcome: 'Documented the issue in writing; landlord covered the plumbing and you paid {COST} for quick supplies.' }
            ]
        },
        {
            id: 'market_downturn',
            minDay: 10,
            title: 'Market Dip Headline (-12%)',
            category: 'Investing Behavior',
            description: 'A sharp 12% market dip hits the news. Long-term savers face a classic choice:',
            choices: [
                { label: 'Stay the course & invest $50 on sale', cost: 50, from: 'checking', requireChecking: true, creditDelta: 2, outcome: 'Kept calm during volatility and set aside {COST} while prices were lower.' },
                { label: 'Maintain current balances ($0)', cost: 0, outcome: 'Avoided panic-selling and kept your portfolio plan intact.' },
                { label: 'Pause & hold extra cash (+2 energy peace)', cost: 0, energyDelta: 2, outcome: 'Kept cash liquid in checking while watching the next cycle.' }
            ]
        },
        {
            id: 'utility_spike',
            minDay: 14,
            title: 'Seasonal Heatwave Utility Notice',
            category: 'Household Budget',
            description: 'A hot week pushed neighborhood electricity demand higher. Settle a $45 surcharge or cut AC usage:',
            choices: [
                { label: 'Pay $45 cooling surcharge now', cost: 45, from: 'checking', requireChecking: true, outcome: 'Paid {COST} now so your next monthly statement stays predictable.' },
                { label: 'Defer to next monthly bill (+$45 bills due)', cost: 0, addBills: 45, outcome: 'Added $45 to unpaid bills due; remember to clear it before borrowing.' },
                { label: 'Use fan & library AC ($0, -6 energy)', cost: 0, energyDelta: -6, outcome: 'Saved $45 by cutting evening cooling, costing 6 energy.' }
            ]
        },
        {
            id: 'friend_dinner',
            minDay: 8,
            title: 'Neighbor Birthday Dinner',
            category: 'Discretionary Trade-Off',
            description: 'Friends invited you to celebrate at Maple Bistro ($36) or host coffee at home ($8).',
            choices: [
                { label: 'Join at Maple Bistro ($36, +10 energy)', cost: 36, from: 'checking', requireChecking: true, energyDelta: 10, outcome: 'Enjoyed dinner out for {COST} and gained +10 morale energy.' },
                { label: 'Host coffee & dessert ($8, +6 energy)', cost: 8, from: 'checking', requireChecking: false, energyDelta: 6, outcome: 'Hosted warmly at home for {COST} and saved $28!' }
            ]
        },
        {
            id: 'community_rebate',
            minDay: 18,
            title: 'Community Energy & Transit Rebate',
            category: 'Positive Cashflow',
            description: 'Maple Crossing issued a local sustainability credit for eligible residents.',
            choices: [
                { label: 'Claim $55 direct deposit to checking', cost: 0, reward: 55, outcome: 'Deposited $55 rebate into checking!' },
                { label: 'Claim $55 & rest extra (+5 energy)', cost: 0, reward: 55, energyDelta: 5, outcome: 'Deposited $55 rebate and refreshed +5 energy.' }
            ]
        }
    ];

    function pickDailyEvent(state) {
        if (state.day < 4) return null;
        const roll = seededUnit(state.seed, state.day, 91);
        if (state.day % 4 !== 0 && roll > 0.32) return null;
        const candidates = LIFE_EVENTS.filter(ev => state.day >= ev.minDay && !state.completedEvents?.includes(ev.id));
        if (!candidates.length) return null;
        const idx = Math.floor(seededUnit(state.seed, state.day, 47) * candidates.length);
        return JSON.parse(JSON.stringify(candidates[idx]));
    }

    const NEIGHBOR_QUESTS = [
        {
            id: 'apy_vs_apr',
            neighbor: 'Elena · Bakery Owner',
            topic: 'APY vs APR',
            dilemma: '“My bank advertises 4.8% APY on savings, while a card charges 22% APR. Which one compounds for me vs against me?”',
            options: [
                'APY is what you earn on savings; APR is the yearly cost rate you pay when borrowing.',
                'APR is always money earned; APY only applies to auto leases.',
                'Both rates mean you get charged 4.8% when withdrawing from an ATM.'
            ],
            correctIndex: 0,
            successMsg: 'Spot on! APY measures interest earned with compounding, while APR measures borrowing cost.',
            retryMsg: 'Not quite — remember APY (Annual Percentage Yield) grows savings, whereas APR (Annual Percentage Rate) is what borrowers pay.'
        },
        {
            id: 'lease_vs_buy',
            neighbor: 'Marcus · Delivery Driver',
            topic: 'Lease vs Buy',
            dilemma: '“I drive 14,000 miles a year. Why might a cheap monthly lease end up costing me more than buying a used sedan?”',
            options: [
                'Leases build equity faster than cash purchases.',
                'Excess mileage fees ($0.25/mi), wear charges, and no ownership asset at lease end add up.',
                'Used cars never require insurance or maintenance.'
            ],
            correctIndex: 1,
            successMsg: 'Exactly! High-mileage drivers often face overage fees and walk away with zero vehicle equity after a lease.',
            retryMsg: 'Hint: Look at mileage caps, return fees, and whether you own an asset when the contract ends.'
        },
        {
            id: 'credit_util',
            neighbor: 'Priya · Nurse Apprentice',
            topic: 'Credit Utilization',
            dilemma: '“I have a $2,000 credit limit and carry a $1,600 balance even though I pay on time. Why did my credit score dip?”',
            options: [
                'Checking account transfers lower credit scores.',
                'Using 80% of available credit hurts utilization; keeping balances under 30% (and ideally <10%) helps.',
                'Only home mortgages count toward credit scores.'
            ],
            correctIndex: 1,
            successMsg: 'Right! Credit utilization (balance ÷ limit) is one of the biggest fast-moving factors in a credit score.',
            retryMsg: 'Try again — $1,600 out of $2,000 is 80% utilization, which signals tighter financial stretch.'
        },
        {
            id: 'emergency_vs_invest',
            neighbor: 'Devon · Freelance Designer',
            topic: 'Emergency Reserve First',
            dilemma: '“Should I put my very first $500 into a volatile growth stock fund before having any cash cushion?”',
            options: [
                'Build a liquid emergency savings cushion first so unexpected bills don’t force you to sell investments at a loss.',
                'Put 100% into volatile funds and pay rent with high-interest loans.',
                'Keep all retirement money inside a wallet.'
            ],
            correctIndex: 0,
            successMsg: 'Great principle! Liquid emergency savings protect your long-term investments from forced withdrawals during dips.',
            retryMsg: 'Hint: What happens if rent or a car repair hits during a -20% market dip?'
        }
    ];

    const SCAM_EXERCISE = {
        sender: 'maple-bank-alerts@secure-verify-login.example',
        subject: 'URGENT: Account Suspended — Verify PIN in 15 Minutes!',
        body: 'Dear Customer, Your Maple Community Bank checking account was locked. Click http://maple-verify-now.example/pin and reply with your SSN and card PIN to avoid a $250 fee.',
        redFlags: [
            { id: 'urgency', label: 'Artificial 15-minute panic deadline & $250 threat' },
            { id: 'domain', label: 'Lookalike external domain (not official bank portal)' },
            { id: 'secrets', label: 'Requests sensitive SSN / card PIN via message' }
        ],
        actions: [
            { id: 'click', label: 'Click the link and enter PIN immediately' },
            { id: 'official', label: 'Ignore link, open official Maple Bank tab/number independently' },
            { id: 'reply', label: 'Reply asking if they are really the bank' }
        ]
    };

    const FACILITATOR_PRESETS = [
        { id: 'branch', name: 'Bank Branch Workshop (5-Min Demo)', profileId: 'starter', seed: 'branch-demo', note: 'Starts at Day 1 with $1,200 checking, $400 savings, 680 credit score — matches the exact 3-minute script.' },
        { id: 'school', name: 'High School Personal Finance Class', profileId: 'graduate', seed: 'hs-finance-2026', note: 'Starts with student loan trade-offs and guides students through budgeting, credit, and compounding.' },
        { id: 'workforce', name: 'Workforce Readiness Program', profileId: 'family', seed: 'workforce-2026', note: 'Focuses on childcare schedules, paycheck withholding, health plans, and transport choices.' },
        { id: 'weekly', name: 'Weekly Seeded Community Challenge', profileId: 'starter', seed: weeklySeed(), note: 'Deterministic seed shared for the current week so players can compare strategies.' }
    ];

    function weeklySeed() {
        const now = new Date();
        const yearStart = new Date(now.getFullYear(), 0, 1);
        const week = Math.ceil((((now - yearStart) / 86400000) + yearStart.getDay() + 1) / 7);
        return `week-${now.getFullYear()}-w${String(week).padStart(2, '0')}`;
    }

    const QUIZ_QUESTIONS = [
        {
            id: 'q1',
            prompt: '1. Moving $100 from checking to savings changes your total net worth by how much?',
            options: ['$0 — it moves cash between accounts you already own.', '+$100 immediately.', '-$100 until payday.'],
            correct: 0
        },
        {
            id: 'q2',
            prompt: '2. Choosing a longer loan term (e.g., 18 months vs 6 months) at a higher APR usually:',
            options: ['Lowers monthly payment but increases total interest paid.', 'Raises monthly payment and cuts interest to $0.', 'Eliminates principal balance automatically.'],
            correct: 0
        },
        {
            id: 'q3',
            prompt: '3. Why keep an emergency savings cushion separate from checking or volatile stock funds?',
            options: ['So unexpected repairs or income dips don’t force debt or selling investments at a loss.', 'Because checking accounts cannot pay bills.', 'Because savings accounts forbid withdrawals forever.'],
            correct: 0
        }
    ];

    function compoundingComparison(monthly = 150, annualReturn = 0.07) {
        const ages = [22, 32, 42];
        const retireAge = 62;
        const r = annualReturn / 12;
        return ages.map(startAge => {
            const months = (retireAge - startAge) * 12;
            const balance = Math.round(monthly * ((Math.pow(1 + r, months) - 1) / r));
            const contributed = monthly * months;
            return { startAge, retireAge, contributed, balance, growth: balance - contributed };
        });
    }

    function feeDragComparison(initial = 2000, monthly = 150, years = 25) {
        const run = fee => {
            let bal = initial;
            const monthlyNet = (0.07 - fee) / 12;
            for (let m = 0; m < years * 12; m += 1) {
                bal = (bal + monthly) * (1 + monthlyNet);
            }
            return Math.round(bal);
        };
        const lowFee = run(0.0005);
        const highFee = run(0.0125);
        return { years, lowFee, highFee, feeCost: lowFee - highFee };
    }

    function inflationComparison(goalToday = 2000, monthlySave = 100, years = 8, inflation = 0.03, apy = 0.04) {
        const futurePrice = Math.round(goalToday * Math.pow(1 + inflation, years));
        let savings = 0;
        for (let m = 0; m < years * 12; m += 1) {
            savings = (savings + monthlySave) * (1 + apy / 12);
        }
        savings = Math.round(savings);
        return { years, goalToday, futurePrice, savings, gap: savings - futurePrice };
    }

    function reserveStressTest(surprise = 900) {
        return [500, 1500].map(reserve => {
            const cashUsed = Math.min(reserve, surprise);
            const borrowed = Math.max(0, surprise - reserve);
            const sixMoInterest = borrowed > 0 ? Math.round(borrowed * 0.045) : 0;
            return {
                reserve,
                reserveRemaining: reserve - cashUsed,
                borrowed,
                interestPenalty: sixMoInterest,
                totalCost: surprise + sixMoInterest
            };
        });
    }

    function employerMatchProjection(shiftPay = 130, shiftsPerMonth = 20, employeeRate = 0.04) {
        const monthlyPay = shiftPay * shiftsPerMonth;
        const emp = Math.round(monthlyPay * employeeRate);
        const match = Math.round(monthlyPay * Math.min(0.04, employeeRate));
        const totalMonthly = emp + match;
        const r = 0.07 / 12;
        const tenYr = Math.round(totalMonthly * ((Math.pow(1 + r, 120) - 1) / r));
        const freeMatchOnlyTenYr = Math.round(match * ((Math.pow(1 + r, 120) - 1) / r));
        return { emp, match, totalMonthly, oneYearMatch: match * 12, tenYr, freeMatchOnlyTenYr };
    }

    const DICT = {
        en: {
            title: 'Financial Freedom',
            subtitle: 'A personal finance simulator',
            neighborhood: 'Neighborhood',
            overviewEyebrow: 'Household overview',
            overviewTitle: 'Money at a glance',
            netWorth: 'Net worth',
            checking: 'Checking',
            savings: 'Savings',
            cash: 'Wallet cash',
            investment: 'Investments',
            energy: 'Energy',
            goalEyebrow: 'Savings goal',
            goalTitle: 'Emergency cushion',
            setTarget: 'Set savings target',
            guide: 'Guide',
            classic: 'Classic',
            restart: 'Restart',
            home: 'Home',
            homeSub: 'Computer & bills',
            bank: 'Bank',
            bankSub: 'Accounts & loans',
            atm: 'ATM',
            atmSub: 'Cash services',
            work: 'Work',
            workSub: 'Careers & shifts',
            dealer: 'Autos',
            dealerSub: 'Buy, finance & lease',
            market: 'Market',
            marketSub: 'Meals & neighbors',
            restQuick: 'Rest',
            minimap: 'Map',
            calendar: 'Calendar',
            settings: 'Settings',
            pilot: 'Pilot',
            walk: 'Walk',
            drive: 'Drive'
        },
        es: {
            title: 'Libertad Financiera',
            subtitle: 'Simulador de finanzas personales',
            neighborhood: 'Vecindario',
            overviewEyebrow: 'Resumen del hogar',
            overviewTitle: 'Tu dinero de un vistazo',
            netWorth: 'Patrimonio neto',
            checking: 'Cuenta corriente',
            savings: 'Ahorros',
            cash: 'Efectivo',
            investment: 'Inversiones',
            energy: 'Energía',
            goalEyebrow: 'Meta de ahorro',
            goalTitle: 'Fondo de emergencia',
            setTarget: 'Definir meta',
            guide: 'Guía',
            classic: 'Clásico',
            restart: 'Reiniciar',
            home: 'Casa',
            homeSub: 'PC y facturas',
            bank: 'Banco',
            bankSub: 'Cuentas y préstamos',
            atm: 'Cajero',
            atmSub: 'Efectivo',
            work: 'Trabajo',
            workSub: 'Carreras y turnos',
            dealer: 'Autos',
            dealerSub: 'Comprar o rentar',
            market: 'Mercado',
            marketSub: 'Comida y vecinos',
            restQuick: 'Descansar',
            minimap: 'Mapa',
            calendar: 'Calendario',
            settings: 'Ajustes',
            pilot: 'Piloto',
            walk: 'Caminar',
            drive: 'Conducir'
        }
    };

    function t(key, lang = 'en') {
        return DICT[lang]?.[key] ?? DICT.en[key] ?? key;
    }

    window.FFScenarios = {
        LIFE_EVENTS,
        NEIGHBOR_QUESTS,
        SCAM_EXERCISE,
        FACILITATOR_PRESETS,
        QUIZ_QUESTIONS,
        pickDailyEvent,
        weeklySeed,
        compoundingComparison,
        feeDragComparison,
        inflationComparison,
        reserveStressTest,
        employerMatchProjection,
        t
    };
})();
