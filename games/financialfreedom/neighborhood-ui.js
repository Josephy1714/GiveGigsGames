(() => {
    'use strict';

    const $ = id => document.getElementById(id);
    const economy = FFEconomy.create();
    const S = window.FFScenarios;
    const A = window.FFAudio;

    const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);

    const UI_PREFS_KEY = 'financialfreedom:ui-prefs';
    const QUIZ_KEY = 'financialfreedom:quiz';

    function loadUiPrefs() {
        try {
            const raw = window.localStorage.getItem(UI_PREFS_KEY);
            const base = {
                lang: 'en', textSize: 'md', contrast: 'normal',
                reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
                lowDetail: false, projectionMode: false, minimap: true,
                brandName: '', brandAccent: '#126657'
            };
            return raw ? { ...base, ...JSON.parse(raw) } : base;
        } catch {
            return { lang: 'en', textSize: 'md', contrast: 'normal', reducedMotion: false, lowDetail: false, projectionMode: false, minimap: true, brandName: '', brandAccent: '#126657' };
        }
    }
    let uiPrefs = loadUiPrefs();

    function saveUiPrefs() {
        try { window.localStorage.setItem(UI_PREFS_KEY, JSON.stringify(uiPrefs)); } catch {}
    }

    function localeCode() { return uiPrefs.lang === 'es' ? 'es-US' : 'en-US'; }
    const money = value => new Intl.NumberFormat(localeCode(), { style: 'currency', currency: 'USD' }).format(value);
    const percent = value => (value * 100).toLocaleString(localeCode(), { maximumFractionDigits: 2 }) + '%';

    const places = {
        home: { name: 'Home', title: 'Home computer', tabs: ['Budget', 'Investments & Labs', 'Phone & Security', 'Garage', 'Activity & Sheet'] },
        bank: { name: 'Bank', title: 'Maple Community Bank', tabs: ['Accounts', 'Savings goal', 'Loans & Credit'] },
        atm: { name: 'ATM', title: 'Neighborhood ATM', tabs: [] },
        work: { name: 'Work', title: 'Career center', tabs: ['My career', 'Explore careers'] },
        dealer: { name: 'Autos', title: 'Maple Crossing Autos', tabs: ['Shop', 'My vehicle'] },
        market: { name: 'Market', title: 'Maple Market & Square', tabs: ['Daily Life', 'Neighbors', 'Sandbox Plan'] }
    };
    const accountNames = { checking: 'Checking', savings: 'Savings', cash: 'Wallet cash', investment: 'Investment fund' };
    const vehicleModes = { cash: 'Cash purchase', finance: 'Auto loan', lease: 'Lease' };

    const dialog = $('services');
    const content = $('service-content');
    const tabs = $('service-tabs');
    const feedback = $('service-feedback');
    const restartDialog = $('restart-dialog');
    const calendarDialog = $('calendar-dialog');
    const settingsDialog = $('settings-dialog');
    const pilotDialog = $('pilot-dialog');
    const eventDialog = $('event-dialog');
    const shortcutsDialog = $('shortcuts-dialog');
    const touchInput = window.matchMedia('(pointer: coarse)');

    let activePlace;
    let activeTab;
    let nearby;
    let world;
    let returnFocus;
    let selectedQuotes = [];
    let selectedLoanPurpose = 'personal';
    let showAmortization = false;
    let extraPaySim = 50;
    let selectedVehicle = FFEconomy.vehicles[0].id;
    let vehicleOffers = [];
    let travelPreference = 'walk';
    let fallbackOrigin;
    let guidedVisit;
    let guidedDialog = false;
    let lastLesson = 'Start with a shift, then move money into savings for a future bill.';
    let ledgerFilter = 'all';
    let ledgerSearch = '';
    let selectedFund = 'index';
    let workPartTime = false;
    let selectedProfileId = 'starter';
    let prevSnapshot = null;
    const formDrafts = new Map();

    function applyUiPrefs() {
        const root = document.documentElement;
        root.dataset.textSize = uiPrefs.textSize || 'md';
        root.dataset.contrast = uiPrefs.contrast || 'normal';
        root.dataset.reducedMotion = String(Boolean(uiPrefs.reducedMotion));
        root.dataset.projection = String(Boolean(uiPrefs.projectionMode));
        if (uiPrefs.brandAccent) {
            root.style.setProperty('--teal', uiPrefs.brandAccent);
        }
        $('brand-title').textContent = uiPrefs.brandName ? `${uiPrefs.brandName} · ${S.t('title', uiPrefs.lang)}` : S.t('title', uiPrefs.lang);
        $('brand-subtitle').textContent = S.t('subtitle', uiPrefs.lang);
        $('world-eyebrow').textContent = S.t('neighborhood', uiPrefs.lang);
        $('nav-guide').textContent = S.t('guide', uiPrefs.lang);
        $('nav-classic').textContent = S.t('classic', uiPrefs.lang);
        $('restart').textContent = S.t('restart', uiPrefs.lang);
        $('quick-rest').textContent = `🌙 ${S.t('restQuick', uiPrefs.lang)}`;
        $('toggle-minimap').textContent = S.t('minimap', uiPrefs.lang);
        $('open-calendar').textContent = `📅 ${S.t('calendar', uiPrefs.lang)}`;
        $('open-settings').textContent = `⚙ ${S.t('settings', uiPrefs.lang)}`;
        $('open-pilot').textContent = `🎓 ${S.t('pilot', uiPrefs.lang)}`;
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const k = el.dataset.i18n;
            if (k) el.textContent = S.t(k, uiPrefs.lang);
        });
        $('minimap-wrap').hidden = !uiPrefs.minimap;
        $('toggle-minimap').setAttribute('aria-pressed', String(uiPrefs.minimap));
        const audioPrefs = A?.getPrefs?.() || { muted: false };
        $('toggle-audio').textContent = audioPrefs.muted ? '🔇 Muted' : '🔊 Sound';
        $('toggle-audio').setAttribute('aria-pressed', String(!audioPrefs.muted));
    }

    function announce(msg) {
        const sr = $('sr-announcer');
        if (!sr || !msg) return;
        sr.textContent = '';
        window.setTimeout(() => { sr.textContent = msg; }, 20);
    }

    function showToast(title, body = '') {
        const stack = $('toast-stack');
        if (!stack) return;
        const el = document.createElement('div');
        el.className = 'toast';
        el.innerHTML = `<strong>${safe(title)}</strong>${body ? `<div>${safe(body)}</div>` : ''}`;
        stack.appendChild(el);
        window.setTimeout(() => el.remove(), 4200);
    }

    function spawnWorldPopup(text, positive = true, venueId = null) {
        const layer = $('world-popups');
        if (!layer || !world?.projectVenue || uiPrefs.reducedMotion) return;
        const pt = world.projectVenue(venueId);
        const pop = document.createElement('div');
        pop.className = `world-popup ${positive ? 'pos' : 'neg'}`;
        pop.style.left = `${Math.max(48, Math.min(layer.clientWidth - 48, pt.x))}px`;
        pop.style.top = `${Math.max(24, Math.min(layer.clientHeight - 24, pt.y))}px`;
        pop.textContent = text;
        layer.appendChild(pop);
        window.setTimeout(() => pop.remove(), 1550);
    }

    function flashDelta(id, diff) {
        const el = $(id);
        if (!el || Math.abs(diff) < 0.01) return;
        el.hidden = false;
        el.className = `delta-pill ${diff < 0 ? 'neg' : ''}`;
        el.textContent = (diff > 0 ? '+' : '') + money(diff);
        window.setTimeout(() => { el.hidden = true; }, 3500);
    }

    function paydaySteps(state) {
        return [
            { done: Boolean(state.career), label: 'Choose a job', place: 'work', tab: 'Explore careers', action: 'Explore careers',
                tip: 'Compare starting pay before you choose a career.' },
            { done: state.milestones.worked, label: 'Earn your first paycheck', place: 'work', tab: 'My career', action: 'Work a shift',
                tip: 'Check how much the shift pays and what it costs in time and energy.' },
            { done: state.milestones.saved, label: 'Set aside some savings', place: 'bank', tab: 'Accounts', action: 'Visit the bank',
                tip: 'Choose an amount to move from checking into savings. Keep enough in checking for bills.' },
            { done: state.milestones.withdrew, label: 'Withdraw cash', place: 'atm', action: 'Visit the ATM',
                tip: 'Withdraw a small amount and see how your checking and wallet balances change.' },
            { done: state.milestones.compared || Boolean(state.loan), label: 'Compare loan costs', place: 'bank', tab: 'Loans & Credit', action: 'Compare loan terms',
                tip: state.loan ? 'After paying off your active loan, compare a new quote.'
                    : 'Preview a $500 loan. Compare the monthly payment and total interest without accepting an offer.' }
        ];
    }

    function clockTime(minutes) {
        const hour = Math.floor(minutes / 60);
        return (hour % 12 || 12) + ':' + String(minutes % 60).padStart(2, '0') + (hour < 12 ? ' AM' : ' PM');
    }

    function renderSparkline(history) {
        const box = $('networth-sparkline');
        if (!box) return;
        if (!history || history.length < 2) {
            box.innerHTML = `<div class="sparkline-caption"><span>Net worth history</span><span>Day 1 baseline</span></div>`;
            return;
        }
        const vals = history.map(h => h.netWorth);
        const min = Math.min(...vals);
        const max = Math.max(...vals);
        const span = Math.max(10, max - min);
        const w = 240;
        const h = 40;
        const pts = vals.map((v, i) => {
            const x = (i / (vals.length - 1)) * w;
            const y = h - 4 - ((v - min) / span) * (h - 8);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
        }).join(' ');
        box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Net worth trend over ${vals.length} days">` +
            `<polyline fill="none" stroke="var(--teal)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${pts}" /></svg>` +
            `<div class="sparkline-caption"><span>${vals.length}-day trend</span><span>${money(min)} → ${money(vals[vals.length - 1])}</span></div>`;
    }

    function renderOverview() {
        const state = economy.getState();
        if (prevSnapshot) {
            flashDelta('delta-net-worth', state.netWorth - prevSnapshot.netWorth);
            flashDelta('delta-checking', state.checking - prevSnapshot.checking);
            flashDelta('delta-savings', state.savings - prevSnapshot.savings);
            flashDelta('delta-cash', state.cash - prevSnapshot.cash);
            flashDelta('delta-investment', state.investment - prevSnapshot.investment);
        }
        prevSnapshot = {
            netWorth: state.netWorth, checking: state.checking,
            savings: state.savings, cash: state.cash, investment: state.investment
        };

        $('clock').textContent = `Day ${state.day} · ${clockTime(state.minutes)}`;
        $('mobile-balance').textContent = `${money(state.checking)} checking · ${state.energy}% energy`;
        $('net-worth').textContent = money(state.netWorth);
        for (const id of Object.keys(accountNames)) $(id).textContent = money(state[id]);

        $('pending-row').hidden = !(state.pendingOut > 0);
        $('pending-out').textContent = money(state.pendingOut);
        $('retirement-row').hidden = !(state.retirement > 0);
        $('retirement-val').textContent = money(state.retirement);
        $('vehicle-value-row').hidden = !(state.vehicle?.value > 0) || state.vehicle.mode === 'lease';
        $('vehicle-value').textContent = money(state.vehicle?.value ?? 0);
        $('auto-debt-row').hidden = !(state.vehicle?.balance > 0) || state.vehicle.mode === 'lease';
        $('auto-debt').textContent = money(state.vehicle?.balance ?? 0);

        $('energy').value = state.energy;
        $('energy-label').textContent = `${state.energy}%`;
        $('save-status').textContent = state.guestMode
            ? 'Guest classroom mode (clears when closed)'
            : state.persistenceAvailable ? 'Progress saves locally on this device' : 'Session-only storage';

        const prof = FFEconomy.profiles.find(p => p.id === state.profileId);
        $('profile-badge').textContent = prof?.name || 'Starter Household';
        $('credit-pill').textContent = `Credit: ${state.creditReport.score} (${state.creditReport.tier})`;
        $('bills-pill').textContent = state.billsDue > 0
            ? `Unpaid bills: ${money(state.billsDue)}`
            : `Bills in ${state.daysUntilBill}d: ${money(state.upcomingBills)}`;
        $('bills-pill').classList.toggle('warn', state.billsDue > 0 || state.checking < state.upcomingBills);

        const carAlert = state.vehicle && (state.vehicle.serviceAlert || state.vehicle.mileageAlert || state.vehicleChargesDue > 0);
        $('vehicle-alert-pill').hidden = !carAlert;
        if (carAlert) {
            $('vehicle-alert-pill').className = 'hud-chip warn';
            $('vehicle-alert-pill').textContent = state.vehicle.mileageAlert ? 'Lease mileage alert' : 'Car service/bill due';
        }

        $('achievements-count').textContent = `${state.achievements.length}/${FFEconomy.achievements.length}`;

        const steps = paydaySteps(state);
        const next = steps.find(step => !step.done);
        const ch = state.chapters;
        $('chapter-title').textContent = next ? 'First payday' : ch.active.title;
        $('chapter-pill').textContent = `Ch ${ch.active.id}/4`;
        const activeSteps = next ? steps : ch.active.steps;
        $('payday-progress').max = activeSteps.length;
        $('payday-progress').value = activeSteps.filter(s => s.done).length;
        const firstIncomplete = activeSteps.find(s => !s.done);
        $('milestones').innerHTML = activeSteps.map(step =>
            `<li class="${step.done ? 'done' : ''}"${step === firstIncomplete ? ' aria-current="step"' : ''}>` +
            `${safe(step.label)}${step.done ? ' · Done' : ''}</li>`
        ).join('');

        const nextStep = $('next-step');
        nextStep.hidden = !next;
        nextStep.textContent = next?.action ?? '';
        $('payday-tip').textContent = next?.tip ?? (ch.active.completed ? 'All 4 chapters completed! Keep exploring sandbox goals.' : `Chapter ${ch.active.id}: ${ch.active.title} (${ch.active.doneCount}/${ch.active.steps.length}).`);
        $('lesson').textContent = lastLesson;

        const billAmount = state.upcomingBills ?? state.monthlyBills;
        const billsToCover = billAmount + state.billsDue;
        const gap = state.checking - billsToCover;
        $('payday-recap').hidden = Boolean(next);
        $('payday-recap').textContent = `${money(state.checking)} in checking against ${money(billsToCover)} in unpaid and upcoming household bills. ` +
            (gap >= 0 ? `${money(gap)} left after those bills.` : `${money(-gap)} still needed to cover those bills.`) +
            ' Cash and savings are separate from checking.';

        $('goal-balance').textContent = `${money(state.emergency.saved)} of ${money(state.emergency.target)}`;
        $('goal-progress').value = Math.min(100, state.emergency.percent);
        $('goal-next').textContent = state.emergency.reached
            ? 'Target reached. Keep this balance available for surprises.'
            : `${money(state.emergency.remaining)} to reach your target.`;

        renderSparkline(state.netWorthHistory);
        renderTravel(state);
        if (dialog.open) renderModalLiveStrip(state);
        world?.setWorldState?.({
            minutes: state.minutes,
            vehicleId: state.vehicle?.id || null,
            objective: next?.place || (state.billsDue > 0 ? 'home' : null),
            lowDetail: uiPrefs.lowDetail,
            reducedMotion: uiPrefs.reducedMotion,
            projectionMode: uiPrefs.projectionMode,
            lang: uiPrefs.lang
        });
    }

    function renderModalLiveStrip(state) {
        const strip = $('modal-live-strip');
        if (!strip) return;
        strip.innerHTML = `<span>Day ${state.day} · ${clockTime(state.minutes)}</span>` +
            `<span>Checking: <strong>${money(state.checking)}</strong>${state.pendingOut ? ` (${money(state.availableChecking)} avail)` : ''}</span>` +
            `<span>Savings: <strong>${money(state.savings)}</strong></span>` +
            `<span>Cash: <strong>${money(state.cash)}</strong></span>` +
            `<span>Energy: <strong>${state.energy}%</strong></span>`;
    }

    function arrive(id) {
        const step = guidedVisit?.id === id ? guidedVisit : undefined;
        guidedVisit = undefined;
        openPlace(id, step?.tab);
        guidedDialog = Boolean(step);
    }

    function visit(id, tab, guided = false) {
        A?.unlock?.();
        guidedVisit = guided ? { id, tab } : undefined;
        const state = economy.getState();
        const drive = travelPreference === 'drive' && state.vehicle?.canDrive;
        const mode = drive ? 'drive' : 'walk';
        if (world) {
            world.goTo(id, { mode, vehicleId: state.vehicle?.id });
        } else {
            if (fallbackOrigin !== id) chargeTravel({ distance: 0.6, mode });
            fallbackOrigin = id;
            arrive(id);
        }
    }

    function renderTravel(state) {
        const trip = state.lastTravel;
        $('travel-bar').hidden = !state.vehicle && !trip;
        $('travel-options').hidden = !state.vehicle;
        if (!state.vehicle?.canDrive) travelPreference = 'walk';
        for (const control of $('travel-options').querySelectorAll('[data-travel]')) {
            control.setAttribute('aria-pressed', String(travelPreference === control.dataset.travel));
            control.disabled = control.dataset.travel === 'drive' && !state.vehicle?.canDrive;
        }
        const mileage = trip?.distance;
        const drove = trip?.mode === 'car';
        const lastTrip = trip && mileage > 0
            ? `${drove ? 'Drove' : 'Walked'} ${mileage.toLocaleString(localeCode(), { maximumFractionDigits: 2 })} mi · ${trip.minutes} min · ${trip.energy} energy${drove ? ` · ${money(trip.cost)} fuel` : ''}`
            : '';
        $('travel-receipt').textContent = state.vehicle && !state.vehicle.canDrive
            ? 'Driving unavailable. Check My vehicle for charges or repairs.'
            : lastTrip || (state.vehicle ? 'Choose how to travel using the location buttons.' : '');
    }

    function chargeTravel({ distance, mode }) {
        if (!(distance > 0)) return;
        economy.travel(distance, mode === 'drive' ? 'car' : 'walk');
        renderOverview();
    }

    function status(message = '', error = false) {
        feedback.classList.toggle('error', error);
        feedback.textContent = message;
        if (message) announce(message);
    }

    function button(label, action, value = '', disabled = false, cls = 'primary') {
        return `<button class="${cls}" type="button" data-action="${safe(action)}" data-value="${safe(value)}"${disabled ? ' disabled' : ''}>${safe(label)}</button>`;
    }

    function panel(title, body) {
        return `<section><h3>${safe(title)}</h3>${body}</section>`;
    }

    function statusBadge(kind, text) {
        const icons = { paid: '✓', pending: '◷', due: '!', overdue: '✕' };
        return `<span class="status-badge status-${kind}">${icons[kind] || ''} ${safe(text)}</span>`;
    }

    function options(items, selected) {
        return items.map(([id, label]) => `<option value="${safe(id)}"${id === selected ? ' selected' : ''}>${safe(label)}</option>`).join('');
    }

    function quickChipsHtml(maxVal = 500) {
        return `<div class="quick-chips" role="group" aria-label="Quick amount presets">` +
            `<button type="button" class="chip-btn" data-chip="25">$25</button>` +
            `<button type="button" class="chip-btn" data-chip="50">$50</button>` +
            `<button type="button" class="chip-btn" data-chip="100">$100</button>` +
            `<button type="button" class="chip-btn" data-chip="pct:0.25">25%</button>` +
            `<button type="button" class="chip-btn" data-chip="pct:0.5">50%</button>` +
            `<button type="button" class="chip-btn" data-chip="max:${maxVal}">Max</button></div>`;
    }

    function amountField(max = '', key = 'amount') {
        const draft = formDrafts.get(key) ?? '';
        return `<label>Amount ($)<input name="amount" type="number" inputmode="decimal" min="0.01" step="0.01"${max ? ` max="${safe(max)}"` : ''} value="${safe(draft)}" data-draft="${safe(key)}" required></label>`;
    }

    function transferForm(pairs, state) {
        const directions = pairs.map(([from, to, name]) => [from + ':' + to, name || `${accountNames[from]} → ${accountNames[to]}`]);
        return `<form class="action-form" data-form="transfer"><div class="fields"><label>Direction<select name="direction">` +
            options(directions) + `</select></label>` + amountField('', 'transfer-amt') +
            `</div>${quickChipsHtml(state?.checking || 500)}<div class="preview-strip" data-transfer-preview></div>` +
            `<button class="primary">Confirm transfer</button></form>`;
    }

    function updateTransferPreview(form) {
        const box = form?.querySelector('[data-transfer-preview]');
        if (!box) return;
        const state = economy.getState();
        const dir = form.querySelector('[name="direction"]')?.value || '';
        const [from, to] = dir.split(':');
        if (!from || !to) return;
        const val = Number(form.querySelector('[name="amount"]')?.value) || 0;
        const afterFrom = state[from] - val;
        const afterTo = state[to] + val;
        const warn = from === 'checking' && val > 0 && afterFrom < state.upcomingBills && state.daysUntilBill <= 10
            ? ` · ⚠ Checking drops below upcoming bills (${money(state.upcomingBills)})`
            : '';
        box.innerHTML = `<span>${accountNames[from]}: <strong>${money(state[from])}</strong> → <strong>${money(Math.max(0, afterFrom))}</strong></span>` +
            `<span>${accountNames[to]}: <strong>${money(state[to])}</strong> → <strong>${money(afterTo)}</strong>${safe(warn)}</span>`;
    }

    function budget(state) {
        const overdue = state.billsDue > 0
            ? `<p>${statusBadge('overdue', 'Unpaid bills: ' + money(state.billsDue))}</p>` + button('Pay bills from checking', 'payBills')
            : `<p>${statusBadge('paid', 'Your billed balance is paid')}</p>`;
        const reviewCard = state.lastMonthReview
            ? panel(`Month ${state.lastMonthReview.month} Budget Review`,
                `<dl class="quote-breakdown">` +
                `<div><dt>Earned income</dt><dd>${money(state.lastMonthReview.earned)}</dd></div>` +
                `<div><dt>Planned vs Actual bills</dt><dd>${money(state.lastMonthReview.plannedBills)} vs ${money(state.lastMonthReview.actualBills)}</dd></div>` +
                `<div><dt>Savings rate</dt><dd>${state.lastMonthReview.savingsRate}%</dd></div>` +
                `<div><dt>Net worth change</dt><dd>${money(state.lastMonthReview.netWorthDelta)}</dd></div>` +
                `</dl>`)
            : '';
        return reviewCard + panel('Household bills & utilities',
            `<p>Current plans cost ${money(state.monthlyBills)} per 30-day cycle. Estimated next statement: ${money(state.upcomingBills ?? state.monthlyBills)} on day ${state.nextBillDay}.</p>` +
            overdue +
            `<p>Utility breakdown: ~45% Heating/Cooling · ~25% Water · ~30% Appliances.</p>` +
            (state.applianceUpgrade ? `<p>${statusBadge('paid', 'Energy-efficient appliances active (-$22/mo utilities)')}</p>` : button('Buy efficient appliances ($260 · saves $22/mo)', 'buyAppliance', '', state.checking < 260, 'secondary')) +
            (state.vehicle || state.vehicleChargesDue ? '<p>Vehicle payments and running charges are tracked in Garage.</p>' : '')
        ) + FFEconomy.bills.map(bill => {
            const selected = bill.options.find(option => option.id === state.plans[bill.id]);
            const roiNote = bill.id === 'internet' ? ' Fiber saves 25 min/training (~8 trainings/mo to break even on time).'
                : bill.id === 'transport' ? ' Express saves 10 hours & 120 energy across 20 shifts/month.'
                : bill.id === 'phone' ? ' Priority data saves 15 min/task (~6 tasks/mo ROI).' : '';
            return panel(bill.name,
                `<p>Current plan: <strong>${safe(selected?.name)}</strong>.${safe(roiNote)}</p><ul>` +
                bill.options.map(option => `<li>${safe(option.name)} · ${money(option.price)} per cycle. ${safe(option.description)}</li>`).join('') +
                `</ul><form class="action-form" data-form="plan" data-bill="${safe(bill.id)}"><label>Choose a plan<select name="option">` +
                options(bill.options.map(option => [option.id, option.name]), selected?.id) +
                `</select></label><button class="primary">Apply plan</button></form>`
            );
        }).join('') + panel('Health coverage & Childcare',
            `<p>Health coverage changes your out-of-pocket copay during clinic life events.</p>` +
            `<form class="action-form" data-form="healthPlan"><label>Health plan<select name="healthPlan">` +
            options(FFEconomy.healthPlans.map(h => [h.id, `${h.name} (${money(h.price)}/mo · ${money(h.copay)} copay)`]), state.healthPlan) +
            `</select></label><button class="primary">Save health plan</button></form>` +
            `<form class="action-form" data-form="childcare"><label>Childcare support<select name="childcare">` +
            options(FFEconomy.childcarePlans.map(c => [c.id, `${c.name} (${money(c.price)}/mo · +${c.shiftBonusMinutes}m freed)`]), state.childcare) +
            `</select></label><button class="secondary">Save childcare</button></form>`
        ) + panel('Recurring subscriptions',
            `<p>Unused subscriptions quietly add up over a year. Cancel anytime before renewal (day ${state.nextBillDay}).</p>` +
            FFEconomy.subscriptions.map(sub => {
                const active = Boolean(state.subscriptions[sub.id]);
                const unusedDays = state.day - (state.subLastUsed?.[sub.id] || state.day);
                return `<div class="preview-strip"><span><strong>${safe(sub.name)}</strong> (${money(sub.price)}/mo · ${money(sub.price * 12)}/yr) ${active ? statusBadge('due', unusedDays >= 5 ? 'Unused ' + unusedDays + 'd' : 'Active') : statusBadge('paid', 'Canceled')}</span>` +
                    button(active ? 'Cancel' : 'Subscribe', 'toggleSub', sub.id, false, active ? 'danger' : 'secondary') + `</div>`;
            }).join('')
        );
    }

    function investmentsAndLabs(state) {
        const totalInv = Math.max(0.01, state.investment);
        const pctB = Math.round((state.funds.bonds / totalInv) * 100);
        const pctI = Math.round((state.funds.index / totalInv) * 100);
        const pctG = Math.max(0, 100 - pctB - pctI);

        const compRows = S.compoundingComparison(150).map(r => `<div><dt>Start age ${r.startAge} → 62 ($150/mo)</dt><dd>${money(r.balance)} (${money(r.contributed)} put in)</dd></div>`).join('');
        const feeData = S.feeDragComparison(2000, 150, 25);
        const infData = S.inflationComparison(2000, 100, 8);
        const stressData = S.reserveStressTest(900);
        const matchData = S.employerMatchProjection(state.shift?.pay || 130);

        return panel('3-Fund Investment Portfolio',
            `<p>Total invested: <strong>${money(state.investment)}</strong> · Retirement (401k): <strong>${money(state.retirement)}</strong></p>` +
            (state.investment > 0
                ? `<div class="stacked-bar" aria-label="Portfolio allocation"><div style="width:${pctB}%;background:#3b82f6"></div><div style="width:${pctI}%;background:#10b981"></div><div style="width:${pctG}%;background:#f59e0b"></div></div>` +
                  `<div class="stacked-legend"><span><span class="legend-dot" style="background:#3b82f6"></span>Bonds ${pctB}% (${money(state.funds.bonds)})</span>` +
                  `<span><span class="legend-dot" style="background:#10b981"></span>Index ${pctI}% (${money(state.funds.index)})</span>` +
                  `<span><span class="legend-dot" style="background:#f59e0b"></span>Growth ${pctG}% (${money(state.funds.growth)})</span></div>`
                : '') +
            `<div class="quote-options">` + FFEconomy.funds.map(f =>
                `<button type="button" class="quote-choice" data-action="selectFund" data-value="${f.id}" aria-pressed="${selectedFund === f.id}"><strong>${safe(f.name)}</strong><span>Fee ${(f.fee * 100).toFixed(2)}%</span><span>Bal: ${money(state.funds[f.id] || 0)}</span></button>`
            ).join('') + `</div>` +
            `<form class="action-form" data-form="fundTrade"><div class="fields"><label>Action<select name="op"><option value="buy">Buy ${safe(FFEconomy.funds.find(f => f.id === selectedFund)?.name)}</option><option value="sell">Sell to checking</option></select></label>${amountField('', 'fund-amt')}</div>` +
            `${quickChipsHtml(state.checking)}<div class="actions"><button class="primary">Execute trade</button>${button('Rebalance 30/50/20', 'rebalance', '', state.investment <= 0, 'secondary')}</div></form>`
        ) + panel('Interactive Financial Labs',
            `<details class="card"><summary>📈 Compounding by Starting Age</summary><dl class="quote-breakdown">${compRows}</dl></details>` +
            `<details class="card"><summary>💸 Expense Ratio Fee Drag (0.05% vs 1.25% over 25 yrs)</summary><p>Low-fee Index: <strong>${money(feeData.lowFee)}</strong> vs High-fee Active: <strong>${money(feeData.highFee)}</strong>. Fee drag costs <strong>${money(feeData.feeCost)}</strong>.</p></details>` +
            `<details class="card"><summary>🛒 Inflation vs Savings Goal (8 yrs)</summary><p>Today’s $2,000 goal grows to <strong>${money(infData.futurePrice)}</strong> at 3% inflation; $100/mo at 4% APY reaches <strong>${money(infData.savings)}</strong>.</p></details>` +
            `<details class="card"><summary>🛡️ Emergency Reserve Replay ($900 surprise)</summary><dl class="quote-breakdown">${stressData.map(s => `<div><dt>With ${money(s.reserve)} reserve</dt><dd>Borrowed ${money(s.borrowed)} · Penalty ${money(s.interestPenalty)}</dd></div>`).join('')}</dl></details>` +
            `<details class="card"><summary>🤝 Employer 4% Retirement Match Impact</summary><p>At your wage, a 4% contribution captures <strong>${money(matchData.oneYearMatch)}/yr</strong> free match → <strong>${money(matchData.freeMatchOnlyTenYr)}</strong> in 10 yrs (match alone).</p></details>`
        ) + panel('Small-Business / Side-Hustle Account',
            state.business.active
                ? `<p>Business Checking: <strong>${money(state.business.cash)}</strong> · Revenue: ${money(state.business.revenue)} · Deductible Expenses: ${money(state.business.expenses)} · 25% Tax Reserve Note: ${money(state.business.taxReserve)}</p>` +
                  `<form class="action-form" data-form="business"><div class="fields"><label>Entry<select name="op"><option value="invoice">Record client invoice (+Business)</option><option value="expense">Log deductible expense (-Business)</option><option value="draw">Owner draw → Household Checking</option></select></label>${amountField('', 'biz-amt')}</div><button class="primary">Post business entry</button></form>`
                : `<p>Keep side-hustle invoices and deductible expenses separate from personal checking.</p>` + button('Open business account', 'openBusiness')
        );
    }

    function phoneAndSecurity(state) {
        const scam = S.SCAM_EXERCISE;
        return panel('Mobile tasks & Device',
            `<p>Each task uses ${state.phoneCosts.minutes} minutes and ${state.phoneCosts.energy} energy. ${state.device ? statusBadge('paid', 'Upgraded smartphone owned') : ''}</p>` +
            `<div class="actions">${button('Complete a phone task', 'phoneTask')}${button(state.device ? 'Device upgraded' : `Buy smartphone (${money(FFEconomy.device.price)})`, 'buyDevice', '', state.device, 'secondary')}</div>`
        ) + panel('Statement Reconciliation & Duplicate Dispute',
            state.disputeResolved
                ? `<p>${statusBadge('paid', 'Dispute resolved: $24.50 refunded to checking')}</p>`
                : `<p>Compare your mock bank statement below and click the duplicate merchant charge to dispute it:</p>` +
                  `<div class="actions">${button('Maple Grocer · $42.10 (Day 1)', 'dispute', 'ok-grocer', false, 'secondary')}` +
                  `${button('Maple Roasters · $24.50 (Day 2 · Auth 1)', 'dispute', 'ok-coffee', false, 'secondary')}` +
                  `${button('Maple Roasters · $24.50 (Day 2 · Duplicate!)', 'dispute', 'dup-coffee', false, 'primary')}</div>`
        ) + panel('Scam & Phishing Recognition Check',
            state.scamPassed
                ? `<p>${statusBadge('paid', 'Scam Spotter verified!')}</p>`
                : `<div class="warn-banner"><strong>From:</strong> ${safe(scam.sender)}<br><strong>Subject:</strong> ${safe(scam.subject)}<br>${safe(scam.body)}</div>` +
                  `<form class="action-form" data-form="scam">` +
                  scam.redFlags.map(f => `<label><input type="checkbox" name="flag" value="${f.id}"> ${safe(f.label)}</label>`).join('') +
                  `<label>Best response<select name="action">${options(scam.actions.map(a => [a.id, a.label]))}</select></label>` +
                  `<button class="primary">Submit verification</button></form>`
        );
    }

    function activityAndSheet(state) {
        const vehicleEquity = (state.vehicle?.value ?? 0) - (state.vehicle?.balance ?? 0);
        const assets = state.checking + state.savings + state.cash + state.investment + state.retirement + (state.business?.cash || 0) + (state.vehicle?.mode !== 'lease' ? (state.vehicle?.value || 0) : 0);
        const liabilities = state.billsDue + (state.loan?.balance || 0) + state.vehicleChargesDue + (state.vehicle?.mode === 'finance' ? state.vehicle.balance : 0);
        const filtered = state.ledger.filter(e =>
            (ledgerFilter === 'all' || e.category === ledgerFilter) &&
            (!ledgerSearch || e.label.toLowerCase().includes(ledgerSearch.toLowerCase()))
        );
        return panel('Unified Balance Sheet',
            `<dl class="quote-breakdown">` +
            `<div><dt>Total Assets (Cash, Savings, Funds, 401k, Car)</dt><dd>${money(assets)}</dd></div>` +
            `<div><dt>Total Liabilities (Bills, Personal &amp; Auto Loans)</dt><dd>${money(liabilities)}</dd></div>` +
            `<div><dt>Net Worth (Assets − Liabilities)</dt><dd>${money(state.netWorth)}</dd></div>` +
            `<div><dt>Vehicle Equity</dt><dd>${money(vehicleEquity)}</dd></div>` +
            `</dl>`
        ) + panel('What-If Decision Checkpoints & Replay',
            `<p>Bookmark a decision point (e.g. before a loan or car) to compare outcomes or rewind.</p>` +
            `<form class="action-form" data-form="checkpoint"><div class="fields"><label>Checkpoint label<input name="label" type="text" maxlength="36" placeholder="Before car decision"></label></div><button class="secondary">Save checkpoint</button></form>` +
            (state.checkpoints?.length ? `<dl class="ledger">` + state.checkpoints.map(cp =>
                `<div><dt><strong>${safe(cp.label)}</strong> · Day ${cp.day} · NW ${money(cp.netWorth)} (now ${money(state.netWorth)})</dt><dd>${button('Rewind', 'restoreCp', cp.id, false, 'secondary')}</dd></div>`
            ).join('') + `</dl>` : '')
        ) + panel('Filterable Transaction History',
            `<div class="fields"><label>Category<select id="ledger-cat">` +
            options([['all', 'All categories'], ['income', 'Income'], ['transfer', 'Transfers'], ['bills', 'Bills'], ['loan', 'Loans'], ['vehicle', 'Vehicles'], ['investing', 'Investing'], ['food', 'Food'], ['event', 'Events']], ledgerFilter) +
            `</select></label><label>Search<input id="ledger-q" type="search" value="${safe(ledgerSearch)}" placeholder="Filter description"></label></div>` +
            (filtered.length ? `<dl class="ledger">` + filtered.slice(0, 30).map(entry =>
                `<div><dt>Day ${entry.day} · ${safe(entry.label)} ${entry.status === 'pending' ? statusBadge('pending', 'Pending') : ''}</dt>` +
                `<dd>${entry.amount ? money(entry.amount) : '—'}${Number.isFinite(entry.balanceAfter) ? ` · <small>${money(entry.balanceAfter)}</small>` : ''}</dd></div>`
            ).join('') + `</dl>` : '<p>No matching transactions yet.</p>')
        );
    }

    function loansAndCredit(state) {
        const cr = state.creditReport;
        const creditCard = panel(`Simulated Credit Score: ${cr.score} (${cr.tier})`,
            `<ul>${cr.factors.map(f => `<li>${safe(f)}</li>`).join('')}</ul>`);
        const rentBuy = economy.compareRentVsBuy();
        const homeLab = panel('Rent vs Buy Homebuying Readiness',
            `<dl class="quote-breakdown">` +
            `<div><dt>Starter Condo Price</dt><dd>${money(rentBuy.price)}</dd></div>` +
            `<div><dt>10% Down + 3% Closing Needed</dt><dd>${money(rentBuy.cashNeeded)} (${rentBuy.canAffordDown ? 'Ready' : 'Keep saving'})</dd></div>` +
            `<div><dt>Est. Monthly Mortgage + Tax/HOA</dt><dd>${money(rentBuy.monthlyOwn)} vs ${money(rentBuy.currentRent)} rent</dd></div>` +
            `<div><dt>Est. 5-Year Principal Equity</dt><dd>${money(rentBuy.fiveYrEquity)}</dd></div>` +
            `</dl>`);

        if (state.loan) {
            const loan = state.loan;
            const sim = economy.simulateExtraPayment(loan.balance, loan.apr, Math.max(1, loan.term - loan.installments), extraPaySim);
            const hardship = economy.quoteHardship();
            return creditCard + panel('Your active loan',
                `<p><strong>${money(loan.balance)} remaining</strong> · ${percent(loan.apr)} APR · ${safe(loan.purpose || 'personal')}</p>` +
                `<p>Scheduled payment: ${money(loan.payment)} on day ${loan.nextDue}. Interest charged: ${money(loan.interestPaid + loan.unpaidInterest)}.</p>` +
                (loan.pastDue > 0 ? `<p>${statusBadge('overdue', 'Past due: ' + money(loan.pastDue))}</p>` : '') +
                `<form class="action-form" data-form="repay">${amountField(loan.balance, 'repay-amt')}<button class="primary">Pay from checking</button></form>` +
                `<div class="preview-strip">Extra $${extraPaySim}/mo payoff simulator: saves <strong>${money(sim.interestSaved)}</strong> interest &amp; <strong>${sim.monthsSaved}</strong> month(s).` +
                ` <input type="range" min="10" max="200" step="10" value="${extraPaySim}" data-extra-sim aria-label="Extra monthly principal"></div>`
            ) + (hardship.ok ? panel('Loan Hardship & Modification Desk',
                `<p>${safe(hardship.message)}</p><div class="actions">` +
                button('30-Day Extension', 'hardship', 'extension', false, 'secondary') +
                button(`Revise Schedule (${money(hardship.restructure.newPayment)}/mo)`, 'hardship', 'restructure', false, 'secondary') +
                `</div>`) : '') + homeLab;
        }
        return creditCard + panel('Compare & Apply for a Loan',
            '<p>A longer term lowers the monthly payment and increases total interest. Choose a purpose and compare all terms.</p>' +
            `<form class="action-form" data-form="quote"><div class="fields">` +
            `<label>Purpose<select name="purpose">${options([['personal', 'Personal loan'], ['education', 'Education loan (-1.5% APR)'], ['bridge', 'Emergency bridge ($250–$1.5k)']], selectedLoanPurpose)}</select></label>` +
            amountField('', 'loan-amt') +
            `</div>${quickChipsHtml(2500)}<div class="actions"><button class="primary">Compare loan terms</button>${button('Save vs Borrow vs Wait', 'compareThree', '', false, 'secondary')}</div></form><div id="offer"></div><div id="three-way"></div>`
        ) + homeLab;
    }

    function renderQuotes(term, focusChoice = false) {
        const quote = selectedQuotes.find(item => item.term === term);
        const offer = $('offer');
        if (!quote || !offer) return;
        const rows = [
            ['Simulated APR', percent(quote.apr)],
            ['Total repayment', money(quote.total)],
            ['Total interest', money(quote.interest)],
            ['First scheduled payment', 'Day ' + quote.firstDueDay],
            ['Current savings reserve', money(quote.reserve)]
        ];
        if (quote.estimatedTakeHome !== null) {
            rows.push(['Estimated pay · 20 shifts', money(quote.estimatedTakeHome)],
                ['Household bills at current prices', money(quote.monthlyBills)]);
            if (quote.vehicleCommitments > 0) rows.push(['Estimated vehicle payments and costs', money(quote.vehicleCommitments)]);
            rows.push(['Remaining after costs and loan payment', money(quote.remainingAfterPayment)]);
        }
        const amortHtml = showAmortization && quote.schedule?.length
            ? `<div class="table-scroll"><table class="amort-table"><thead><tr><th>Mo</th><th>Payment</th><th>Principal</th><th>Interest</th><th>Balance</th></tr></thead><tbody>` +
              quote.schedule.map(r => `<tr><td>${r.month}</td><td>${money(r.payment)}</td><td>${money(r.principal)}</td><td>${money(r.interest)}</td><td>${money(r.endingBalance)}</td></tr>`).join('') +
              `</tbody></table></div>`
            : '';
        offer.innerHTML = panel(`Compare ${money(quote.amount)} across terms`,
            `<div class="quote-options" aria-label="Loan terms">` + selectedQuotes.map(item =>
                `<button type="button" class="quote-choice" data-action="selectQuote" data-value="${item.term}" aria-pressed="${item === quote}"><strong>${item.term} months</strong><span>${money(item.payment)} / month</span><span>${money(item.interest)} interest</span></button>`
            ).join('') + `</div><dl class="quote-breakdown">` + rows.map(([label, value]) =>
                `<div><dt>${safe(label)}</dt><dd>${safe(value)}</dd></div>`
            ).join('') + `</dl><p>${safe(quote.message)}</p>` +
            `<div class="actions">${quote.ok ? button(`Accept ${quote.term}-month loan`, 'takeLoan', `${quote.amount}:${quote.term}:${quote.purpose || 'personal'}`) : button('Go to Work to qualify', 'goWork', '', false, 'secondary')}` +
            button(showAmortization ? 'Hide amortization' : 'Show amortization schedule', 'toggleAmort', String(quote.term), false, 'secondary') + `</div>` + amortHtml
        );
        if (focusChoice) offer.querySelector('[aria-pressed="true"]')?.focus();
    }

    function savingsGoal(state) {
        const goal = state.emergency;
        const activeTier = FFEconomy.savingsTiers.find(t => t.id === state.savingsTier);
        return panel('Emergency cushion',
            `<p>You have <strong>${money(goal.saved)}</strong> in savings toward your ${money(goal.target)} target. ${goal.reached ? 'You reached your goal.' : `${money(goal.remaining)} to go.`}</p>` +
            `<p>Daily savings streak: ${goal.streak} day(s) (Best: ${goal.bestStreak}).</p>` +
            `<form class="action-form" data-form="goal"><label>Savings target<select name="goal">` +
            options([
                [500, '$500 starter cushion'],
                [1000, '$1,000 cushion'],
                [1500, '$1,500 cushion'],
                ['1mo', `1 month essential bills (${money(state.monthlyBills)})`],
                ['3mo', `3 months essential bills (${money(state.monthlyBills * 3)})`]
            ], goal.targetKey) +
            `</select></label><button class="primary">Save target</button></form>`
        ) + panel('Savings Account Tier & Auto-Save',
            `<p>Current tier: <strong>${safe(activeTier?.name)}</strong> (${(activeTier.apy * 100).toFixed(1)}% APY).</p>` +
            `<div class="quote-options">${FFEconomy.savingsTiers.map(t =>
                `<button type="button" class="quote-choice" data-action="setSavingsTier" data-value="${t.id}" aria-pressed="${state.savingsTier === t.id}"><strong>${safe(t.name)}</strong><span>${(t.apy * 100).toFixed(1)}% APY</span><span>${safe(t.description)}</span></button>`
            ).join('')}</div>` +
            `<form class="action-form" data-form="autoSave"><label>Auto-save after every shift<select name="autoSave">` +
            options([[0, 'Off ($0/shift)'], [25, '$25 per shift'], [50, '$50 per shift'], [100, '$100 per shift']], state.autoSaveAmount) +
            `</select></label><button class="secondary">Update auto-save</button></form>`
        ) + panel('Add to savings', transferForm([['checking', 'savings']], state));
    }

    function autoShop() {
        const model = FFEconomy.vehicles.find(item => item.id === selectedVehicle);
        return `<p>Compare how much you pay today, what you owe later, and 36-month Total Cost of Ownership.</p>` +
            `<div class="vehicle-lot" aria-label="Available vehicles">` + FFEconomy.vehicles.map(item =>
                `<button type="button" class="quote-choice" data-action="selectVehicle" data-value="${safe(item.id)}" aria-pressed="${item === model}"><strong>${safe(item.name)}</strong><span>${money(item.price)} sticker price</span><span>${item.mpg} mpg</span></button>`
            ).join('') + `</div>` +
            panel(model.name, `<p>${safe(model.description)}</p><form class="action-form" data-form="vehicleQuote">` +
                `<label>Auto loan down payment ($, optional)<input name="downPayment" type="number" inputmode="decimal" min="0" step="0.01" placeholder="Use the offer minimum"></label>` +
                `<button class="primary">Compare payment options</button></form><div id="vehicle-offer"></div>`);
    }

    function renderVehicleOffers(index, focusChoice = false) {
        const quote = vehicleOffers[index]?.quote;
        const offer = $('vehicle-offer');
        if (!quote || !offer) return;
        const mode = vehicleOffers[index].mode;
        const rows = [['Due today', quote.dueAtSigning], ['Payment per 30 days', quote.payment],
            ['Estimated running costs per month', quote.monthlyRunning], ['Available savings reserve', quote.reserve]]
            .filter(([, value]) => Number.isFinite(value)).map(([label, value]) => [label, money(value)]);
        if (mode === 'finance' && Number.isFinite(quote.apr)) {
            rows.push(['Down payment included today', money(quote.downPayment)], ['Auto loan APR', percent(quote.apr)],
                ['Amount financed', money(quote.amountFinanced)], ['Total interest', money(quote.interest)],
                ['Total purchase cost', money(quote.totalPurchaseCost ?? quote.total)]);
        }
        if (mode === 'lease' && Number.isFinite(quote.residual)) {
            rows.push(['Total lease payments & fees', money(quote.total)], ['End-of-term buyout', money(quote.residual)],
                ['Included mileage', quote.mileageAllowance.toLocaleString(localeCode()) + ' mi'],
                ['Extra mileage', money(quote.overageRate) + ' per mile']);
        }
        if (Number.isFinite(quote.salesTax) && quote.salesTax > 0) rows.push(['Sales tax included', money(quote.salesTax)]);
        if (Number.isFinite(quote.titleFee) && quote.titleFee > 0) rows.push(['Title fee included', money(quote.titleFee)]);
        if (Number.isFinite(quote.firstDueDay) && quote.payment > 0) rows.push(['Next payment', 'Day ' + quote.firstDueDay]);
        if (Number.isFinite(quote.projectedTotalCost)) rows.push([`Projected ${quote.projectionMonths}-month outlay`, money(quote.projectedTotalCost)]);
        if (Number.isFinite(quote.remainingAfterPayment)) rows.push(['Estimated monthly budget left', money(quote.remainingAfterPayment)]);

        const tco = quote.tco;
        const tcoHtml = tco && tco.total36Mo > 0
            ? `<p><strong>36-Month Total Cost of Ownership: ${money(tco.total36Mo)}</strong></p>` +
              `<div class="stacked-bar">` +
              `<div style="width:${(tco.depreciation / tco.total36Mo) * 100}%;background:#e07a5f"></div>` +
              `<div style="width:${(tco.financing / tco.total36Mo) * 100}%;background:#f59e0b"></div>` +
              `<div style="width:${(tco.insurance / tco.total36Mo) * 100}%;background:#3b82f6"></div>` +
              `<div style="width:${(tco.fuel / tco.total36Mo) * 100}%;background:#10b981"></div>` +
              `<div style="width:${(tco.maintenance / tco.total36Mo) * 100}%;background:#6366f1"></div></div>` +
              `<div class="stacked-legend">` +
              `<span><span class="legend-dot" style="background:#e07a5f"></span>Deprec/Lease ${money(tco.depreciation)}</span>` +
              `<span><span class="legend-dot" style="background:#f59e0b"></span>Interest/Fees ${money(tco.financing)}</span>` +
              `<span><span class="legend-dot" style="background:#3b82f6"></span>Ins ${money(tco.insurance)}</span>` +
              `<span><span class="legend-dot" style="background:#10b981"></span>Fuel ${money(tco.fuel)}</span>` +
              `<span><span class="legend-dot" style="background:#6366f1"></span>Maint ${money(tco.maintenance)}</span></div>`
            : '';

        offer.innerHTML = panel('Compare ways to pay', `<div class="quote-options" aria-label="Payment options">` +
            vehicleOffers.map(({ mode: kind, quote: item }, position) =>
                `<button type="button" class="quote-choice" data-action="vehicleOffer" data-value="${position}" aria-pressed="${position === index}"><strong>${safe(vehicleModes[kind])}${kind !== 'cash' ? ' · ' + item.term + ' mo' : ''}</strong>` +
                (Number.isFinite(item.dueAtSigning) ? `<span>${money(item.dueAtSigning)} today</span>` : '') +
                (item.payment > 0 ? `<span>${money(item.payment)} / month</span>` : '') + `</button>`
            ).join('') + `</div><dl class="quote-breakdown">` +
            rows.map(([l, v]) => `<div><dt>${safe(l)}</dt><dd>${safe(v)}</dd></div>`).join('') + `</dl>` +
            tcoHtml + `<p>${safe(quote.message)}</p>` +
            (quote.ok ? button(mode === 'cash' ? 'Buy with cash' : mode === 'finance' ? 'Sign auto loan' : 'Sign this lease', 'acquireVehicle', index) : ''));
        if (focusChoice) offer.querySelector('[aria-pressed="true"]')?.focus();
    }

    function garage(state) {
        const car = state.vehicle;
        const arrears = state.vehicleChargesDue || 0;
        const paymentForm = `<form class="action-form" data-form="vehiclePayment">${amountField('', 'veh-pay')}<button class="primary">Pay from checking</button></form>`;
        if (!car) {
            return panel('Your garage', `<p>You don’t have a car. Visit Autos to compare cash prices, auto loans and leases.</p>` +
                (arrears ? `<p>Unpaid vehicle charges: <strong>${money(arrears)}</strong>.</p>` + paymentForm : ''));
        }
        const model = FFEconomy.vehicles.find(item => item.id === car.id);
        const rows = [['Agreement', vehicleModes[car.mode]], ['Miles driven', car.mileage.toLocaleString(localeCode(), { maximumFractionDigits: 1 }) + ' mi'], ['Fuel economy', model.mpg + ' mpg']];
        if (car.mode !== 'lease') rows.push(['Estimated resale value', money(car.value)]);
        if (car.balance > 0 && car.mode !== 'lease') rows.push(['Auto loan balance', money(car.balance)]);
        if (car.nextDue && car.payment > 0) rows.push(['Scheduled payment', `${money(car.payment)} · day ${car.nextDue}`]);
        if (car.mode === 'lease') rows.push(['Lease miles remaining', car.leaseMilesRemaining.toLocaleString(localeCode(), { maximumFractionDigits: 1 }) + ' mi'], ['Lease ends', 'Day ' + car.leaseEndDay]);
        if (Number.isFinite(car.monthlyRunning)) rows.push(['Base running costs/mo', money(car.monthlyRunning)]);
        if (Number.isFinite(car.fuelSpent)) rows.push(['Fuel spent so far', money(car.fuelSpent)]);
        if (arrears > 0) rows.push(['Running charges due', money(arrears)]);
        if (car.pastDue > 0) rows.push(['Missed contract payments due', money(car.pastDue)]);
        const alerts = (car.serviceAlert ? `<p class="warn-banner">🔧 Upcoming or overdue vehicle service/costs. Keep checking funded.</p>` : '') +
            (car.mileageAlert ? `<p class="warn-banner">🛣️ Approaching prorated lease mileage allowance ($0.25/mi overage).</p>` : '');
        return panel(model.name, alerts + `<dl class="quote-breakdown">` + rows.map(([l, v]) => `<div><dt>${safe(l)}</dt><dd>${safe(v)}</dd></div>`).join('') + `</dl>` +
            (arrears || car.pastDue || (car.mode !== 'lease' && car.balance > 0) ? paymentForm : '')
        ) + panel('Vehicle options', '<div class="actions">' +
            (car.mode === 'lease' ? button('Preview lease return', 'vehicleExit', 'return') + button('Preview lease buyout', 'vehicleExit', 'buyout') : button('Preview sale', 'vehicleExit', 'sell')) +
            '</div><div id="vehicle-exit"></div>');
    }

    function career(state) {
        const selected = FFEconomy.careers.find(item => item.id === state.career);
        if (!selected) {
            return panel('Your first job', '<p>Explore career options to compare pay and choose a job before taking a shift.</p>' + button('Explore careers', 'careers'));
        }
        const xp = state.careers[selected.id] || 0;
        const nextRank = selected.ranks.find(rank => rank.xp > xp);
        const curRank = [...selected.ranks].reverse().find(r => xp >= r.xp);
        const pct = nextRank ? Math.min(100, ((xp - curRank.xp) / (nextRank.xp - curRank.xp)) * 100) : 100;
        const shiftMins = workPartTime ? Math.round(state.shift.minutes * 0.5) : state.shift.minutes;
        const shiftEnergy = workPartTime ? Math.round(state.shift.energy * 0.5) : state.shift.energy;
        const shiftPay = workPartTime ? Math.round(state.shift.pay * 0.55) : state.shift.pay;

        return panel(`${selected.name} · ${curRank.title}`,
            `<p><strong>${xp} XP</strong> · Attendance streak: <strong>${state.attendanceStreak} day(s)</strong> (bonus every 5 days).</p>` +
            `<progress max="100" value="${pct}"></progress>` +
            `<p>${nextRank ? `${nextRank.xp - xp} XP to ${safe(nextRank.title)} (${money(nextRank.pay)}/shift).` : 'Top rank achieved!'}</p>` +
            `<div class="quote-options"><button type="button" class="quote-choice" data-action="shiftLen" data-value="full" aria-pressed="${!workPartTime}"><strong>Full Shift</strong><span>${money(state.shift.pay)} · ${state.shift.minutes}m · ${state.shift.energy}E</span></button>` +
            `<button type="button" class="quote-choice" data-action="shiftLen" data-value="part" aria-pressed="${workPartTime}"><strong>Half Shift (Part-time)</strong><span>~${money(state.shift.pay * 0.55)} · ${Math.round(state.shift.minutes * 0.5)}m · ${Math.round(state.shift.energy * 0.5)}E</span></button></div>` +
            (state.workedDay === state.day
                ? button('Shift completed today', 'work', '', true)
                : `<p><strong>Workplace task:</strong> ${safe(selected.task.prompt)}</p><div class="actions">` +
                  button(`Work (${money(shiftPay)}) + ${selected.task.optionA}`, 'workTask', 'xp') +
                  button(`Work + ${selected.task.optionB}`, 'workTask', 'pay', false, 'secondary') +
                  (state.quickShiftUnlocked ? button('Quick Shift', 'work', '', false, 'secondary') : '') +
                  `</div>`) +
            `<div class="actions" style="margin-top:6px">${button(`Train (${state.trainingCosts.minutes}m · ${state.trainingCosts.energy}E · +15 XP)`, 'train', '', state.trainedDay === state.day, 'secondary')}</div>`
        ) + panel('401(k) Retirement Match & Paycheck',
            `<p>Employer matches 100% up to 4% (excluding Freelance). Current rate: <strong>${Math.round(state.retirementRate * 100)}%</strong>.</p>` +
            `<div class="actions">${[0, 0.03, 0.06].map(r => button(`${Math.round(r * 100)}% contribution`, 'setRetRate', String(r), false, state.retirementRate === r ? 'primary' : 'secondary')).join('')}</div>`
        ) + panel('Career ladder', `<ul>${selected.ranks.map(rank =>
            `<li>${safe(rank.title)} · ${rank.xp} XP · ${money(rank.pay)} per shift${rank.xp === curRank.xp ? ' · <strong>Current rank</strong>' : ''}</li>`
        ).join('')}</ul>`);
    }

    function marketView(state) {
        switch (activeTab) {
            case 'Neighbors':
                return S.NEIGHBOR_QUESTS.map(q => {
                    const done = state.neighborQuests?.[q.id];
                    return panel(`${q.neighbor} · ${q.topic}`,
                        `<p>${safe(q.dilemma)}</p>` +
                        (done?.correct
                            ? `<p>${statusBadge('paid', 'Completed (+$15 earned)')}</p>`
                            : q.options.map((opt, idx) => button(opt, 'answerQuest', `${q.id}:${idx}`, false, 'secondary')).join(''))
                    );
                }).join('');
            case 'Sandbox Plan':
                return panel('Custom Financial Freedom Plan',
                    `<p>Set your personal milestones and record the trade-offs behind your household plan.</p>` +
                    `<form class="action-form" data-form="sandbox"><div class="fields">` +
                    `<label>Target Net Worth ($)<input name="netWorth" type="number" min="500" value="${state.sandboxGoals.netWorth}"></label>` +
                    `<label>Target Savings ($)<input name="savings" type="number" min="100" value="${state.sandboxGoals.savings}"></label>` +
                    `<label>Target Credit Score<input name="creditScore" type="number" min="550" max="850" value="${state.sandboxGoals.creditScore}"></label>` +
                    `</div><label>Trade-off explanation<textarea name="notes" rows="3" placeholder="Explain how your household balances saving, career training, and bills...">${safe(state.sandboxGoals.notes)}</textarea></label>` +
                    `<button class="primary">Save sandbox plan</button></form>`);
            default:
                return panel('Daily Meal Planning',
                    `<p>${state.mealDay === state.day ? statusBadge('paid', 'Today’s meal planned') : 'Choose between saving cash with time or paying for quick convenience.'}</p>` +
                    `<div class="actions">${button('Cook at home (35m · 6E · +6 overnight rest)', 'cookMeal', '', state.mealDay === state.day)}${button('Buy Maple Market takeout ($18 · +8 energy)', 'buyTakeout', '', state.mealDay === state.day, 'secondary')}</div>`
                ) + panel('Maple Square Recreation Break',
                    `<p>Take a 30-minute walk around the fountain square to restore +12 energy and stay refreshed.</p>` +
                    button('Take park break (30m · +12 energy)', 'parkBreak', '', false, 'secondary')
                );
        }
    }

    function renderService() {
        const state = economy.getState();
        const place = places[activePlace];
        $('service-location').textContent = place.name;
        $('service-title').textContent = place.title;
        renderModalLiveStrip(state);
        tabs.innerHTML = place.tabs.map(tab => `<button type="button" data-tab="${safe(tab)}" aria-pressed="${activeTab === tab}">${safe(tab)}</button>`).join('');

        switch (activeTab || activePlace) {
            case 'Budget':
                content.innerHTML = panel('End the day', `<p>Rest to recover energy and advance to tomorrow. Pending card charges settle and bills accrue.</p>${button('Rest until tomorrow', 'rest')}`) + budget(state);
                break;
            case 'Investments & Labs':
                content.innerHTML = investmentsAndLabs(state);
                break;
            case 'Phone & Security':
                content.innerHTML = phoneAndSecurity(state);
                break;
            case 'Activity & Sheet':
                content.innerHTML = activityAndSheet(state);
                break;
            case 'Shop':
                content.innerHTML = autoShop();
                break;
            case 'Garage':
            case 'My vehicle':
                content.innerHTML = garage(state);
                break;
            case 'Accounts':
                content.innerHTML = panel('Move money between accounts',
                    `<p>Checking: <strong>${money(state.checking)}</strong> · Savings: <strong>${money(state.savings)}</strong></p>` +
                    `<p>Set aside an amount you can leave untouched while covering bills from checking.</p>` +
                    transferForm([['checking', 'savings'], ['savings', 'checking']], state)
                ) + panel('Declined Purchase & Overdraft Recovery Simulator',
                    `<p>Test whether checking can safely absorb an unexpected purchase before upcoming bills hit.</p>` +
                    `<form class="action-form" data-form="shortfall">${amountField('', 'shortfall-amt')}<button class="secondary">Simulate expense</button></form><div id="shortfall-result"></div>`);
                break;
            case 'Loans & Credit':
                content.innerHTML = loansAndCredit(state);
                break;
            case 'Savings goal':
                content.innerHTML = savingsGoal(state);
                break;
            case 'atm':
                content.innerHTML = panel('Deposit or withdraw cash',
                    `<p>Checking: <strong>${money(state.checking)}</strong> · Wallet: <strong>${money(state.cash)}</strong></p>` +
                    `<p>Withdrawals decrease checking and increase wallet cash dollar-for-dollar. Using your in-network ATM saves ~$3.50/withdrawal ($180+/yr).</p>` +
                    transferForm([['checking', 'cash', 'Withdraw into wallet'], ['cash', 'checking', 'Deposit into checking']], state));
                break;
            case 'My career':
                content.innerHTML = career(state);
                break;
            case 'Explore careers':
                content.innerHTML = FFEconomy.careers.map(item => {
                    const prev = economy.previewCareerWeek(item.id);
                    return panel(item.name,
                        `<p>${safe(item.description)}</p>` +
                        `<p>Starts as <strong>${safe(item.ranks[0].title)}</strong> at ${money(item.ranks[0].pay)}/shift · 1-Week Est: ${money(prev.netWeek)} take-home (${money(prev.taxWeek)} simulated tax) · Monthly surplus after bills: ${money(prev.monthlySurplus)}.</p>` +
                        (state.career && state.career !== item.id ? `<p><small>Switching employers may interrupt your current attendance streak.</small></p>` : '') +
                        button(state.career === item.id ? 'Current career' : `Choose ${item.name}`, 'applyCareer', item.id, state.career === item.id));
                }).join('');
                break;
            case 'Daily Life':
            case 'Neighbors':
            case 'Sandbox Plan':
                content.innerHTML = marketView(state);
                break;
        }
        content.querySelectorAll('[data-form="transfer"]').forEach(updateTransferPreview);
    }

    function openPlace(id, tab = places[id]?.tabs[0]) {
        if (!places[id] || dialog.open || restartDialog.open) return;
        returnFocus = document.activeElement;
        activePlace = id;
        activeTab = tab;
        status();
        renderService();
        dialog.showModal();
    }

    function setNearby(id) {
        nearby = id;
        $('interact').hidden = !id;
        $('interact').textContent = id ? 'Open ' + places[id].name + (touchInput.matches ? '' : ' · E') : '';
        document.querySelectorAll('[data-place]').forEach(control => {
            if (control.dataset.place === id) control.setAttribute('aria-current', 'location');
            else control.removeAttribute('aria-current');
        });
    }

    function refreshControlHints() {
        if (!world) return;
        $('controls').textContent = touchInput.matches
            ? 'Tap the ground to walk. Tap a venue or the Open button to use its services.'
            : 'Click ground or use WASD/Arrows to walk, 1–6 for venues, R to rest, and E to open.';
        setNearby(nearby);
    }

    function showReceipt(before, after, stub = null) {
        if (!before) return;
        const fields = [
            ['checking', 'Checking', money],
            ['savings', 'Savings', money],
            ['cash', 'Wallet cash', money],
            ['netWorth', 'Net worth', money],
            ['energy', 'Energy', value => value + '%']
        ];
        const changed = fields.filter(([key]) => before[key] !== after[key]);
        if (!changed.length && !stub) return;
        let stubHtml = '';
        if (stub) {
            stubHtml = `<div class="preview-strip"><span>Paystub: Gross ${money(stub.gross)}</span><span>Tax ${money(stub.taxWithheld)}</span>` +
                (stub.retirementEmployee ? `<span>401k ${money(stub.retirementEmployee)} (+${money(stub.employerMatch)} match)</span>` : '') +
                `<span><strong>Net ${money(stub.netDeposit)}</strong></span></div>`;
        }
        content.insertAdjacentHTML('afterbegin', `<section class="payday-receipt"><h3>What changed</h3>${stubHtml}<dl class="quote-breakdown">` +
            changed.map(([key, label, format]) => `<div><dt>${label}</dt><dd>${format(before[key])} → ${format(after[key])}</dd></div>`).join('') +
            `</dl></section>`);
    }

    function complete(result, lesson, before) {
        if (!result) return;
        A?.play?.(result.ok ? (result.stub ? 'cash' : 'transfer') : 'error');
        status(result.message, !result.ok);
        if (!result.ok) return;
        if (result.newlyUnlocked?.length) {
            A?.play?.('fanfare');
            world?.celebrate?.(activePlace);
            for (const ach of result.newlyUnlocked) {
                if (!dialog.open) showToast(`${ach.icon} Achievement: ${ach.title}`, ach.desc);
                else status(`${result.message} · 🏆 Unlocked: ${ach.title}!`);
            }
        }
        if (lesson) lastLesson = lesson;
        if (before) {
            const after = economy.getState();
            const diff = after.checking - before.checking;
            if (Math.abs(diff) >= 1) {
                spawnWorldPopup((diff > 0 ? '+' : '') + money(diff), diff > 0, activePlace);
            }
        }
        renderOverview();
        if (dialog.open) {
            renderService();
            showReceipt(before, economy.getState(), result.stub);
            feedback.tabIndex = -1;
            feedback.focus({ preventScroll: true });
        }
        const pendingEv = economy.getState().pendingEvent;
        if (pendingEv && !eventDialog.open) {
            openEventDialog(pendingEv);
        }
    }

    function openEventDialog(ev) {
        if (!ev || eventDialog.open) return;
        A?.play?.('event');
        $('event-category').textContent = ev.category || 'Maple Crossing Event';
        $('event-title').textContent = ev.title;
        $('event-content').innerHTML = `<section><p>${safe(ev.description)}</p><div class="actions">` +
            ev.choices.map((c, idx) => button(c.label, 'eventChoice', String(idx), false, idx === 0 ? 'primary' : 'secondary')).join('') +
            `</div><div id="event-err" class="warn-banner" hidden></div></section>`;
        eventDialog.showModal();
    }

    $('event-content').addEventListener('click', event => {
        const btn = event.target.closest('[data-action="eventChoice"]');
        if (!btn) return;
        const res = economy.resolveLifeEvent(Number(btn.dataset.value));
        if (!res.ok) {
            A?.play?.('error');
            const err = $('event-err');
            err.hidden = false;
            err.textContent = res.message;
            return;
        }
        A?.play?.('cash');
        eventDialog.close();
        renderOverview();
        showToast('Event Resolved', res.message);
        announce(res.message);
    });

    function openCalendar() {
        const state = economy.getState();
        const cycleStart = Math.floor((state.day - 1) / 30) * 30 + 1;
        const days = Array.from({ length: 30 }, (_, i) => {
            const d = cycleStart + i;
            const tags = [];
            if (d === state.day) tags.push('<span class="cal-tag">Today</span>');
            if (d === state.nextBillDay - 1) tags.push('<span class="cal-tag bill">Month Close</span>');
            if (state.loan && d === state.loan.nextDue) tags.push('<span class="cal-tag bill">Loan Due</span>');
            if (state.vehicle?.nextDue && d === state.vehicle.nextDue) tags.push('<span class="cal-tag bill">Auto Due</span>');
            return `<div class="cal-day${d === state.day ? ' today' : ''}"><strong>Day ${d}</strong>${tags.join('')}</div>`;
        }).join('');
        $('calendar-content').innerHTML = panel(`30-Day Household Calendar (Cycle Days ${cycleStart}–${cycleStart + 29})`,
            `<div class="calendar-grid">${days}</div>`
        ) + panel('Achievements & Printable Worksheet',
            `<div class="achievements-grid">${FFEconomy.achievements.map(a =>
                `<div class="ach-card${state.achievements.includes(a.id) ? ' unlocked' : ''}"><strong>${a.icon} ${safe(a.title)}</strong><div>${safe(a.desc)}</div></div>`
            ).join('')}</div><div class="actions">${button('Print Activity Sheet', 'printSheet', '', false, 'secondary')}</div>`);
        calendarDialog.showModal();
    }

    function openSettings() {
        const audio = A?.getPrefs?.() || { muted: false, music: false };
        $('settings-content').innerHTML = `<section><h3>Display, Language &amp; Audio</h3>` +
            `<form class="action-form" data-form="settings">` +
            `<div class="fields">` +
            `<label>Language / Idioma<select name="lang">${options([['en', 'English (US)'], ['es', 'Español (ES)']], uiPrefs.lang)}</select></label>` +
            `<label>Text size<select name="textSize">${options([['md', 'Standard (100%)'], ['lg', 'Large (115%)'], ['xl', 'Extra Large (130%)']], uiPrefs.textSize)}</select></label>` +
            `<label>Contrast<select name="contrast">${options([['normal', 'Standard'], ['high', 'High contrast']], uiPrefs.contrast)}</select></label>` +
            `</div>` +
            `<label><input type="checkbox" name="reducedMotion"${uiPrefs.reducedMotion ? ' checked' : ''}> Reduced motion (disables camera easing &amp; animations)</label>` +
            `<label><input type="checkbox" name="lowDetail"${uiPrefs.lowDetail ? ' checked' : ''}> Low-detail 3D graphics (hides ambient traffic &amp; NPCs)</label>` +
            `<label><input type="checkbox" name="projectionMode"${uiPrefs.projectionMode ? ' checked' : ''}> Demo-room projection mode (larger 3D signs &amp; totals)</label>` +
            `<label><input type="checkbox" name="music"${audio.music ? ' checked' : ''}> Gentle background marimba music</label>` +
            `<button class="primary">Apply preferences</button></form></section>`;
        settingsDialog.showModal();
    }

    function loadQuizState() {
        try { return JSON.parse(window.localStorage.getItem(QUIZ_KEY) || '{}'); } catch { return {}; }
    }

    function openPilot() {
        const state = economy.getState();
        const quiz = loadQuizState();
        $('pilot-content').innerHTML = panel('Presenter & Classroom Controls',
            `<div class="actions">` +
            button('Presenter Reset (Day 1 Demo)', 'presenterReset') +
            button('Mid-Demo Recovery (Day 2)', 'midDemo', '', false, 'secondary') +
            button(state.guestMode ? 'Disable Guest Mode' : 'Enable Guest Session (Session-only)', 'toggleGuest', '', false, 'secondary') +
            button('Print Facilitator Worksheet', 'printSheet', '', false, 'secondary') +
            `</div>`
        ) + panel('Facilitator Scenario Picker',
            `<div class="profile-picker">${S.FACILITATOR_PRESETS.map(p =>
                `<button type="button" class="profile-card" data-action="applyPreset" data-value="${p.id}"><strong>${safe(p.name)}</strong><span>${safe(p.note)}</span></button>`
            ).join('')}</div>`
        ) + panel('Pre / Post Knowledge Check (3 Questions)',
            `<p>Pre-score: <strong>${quiz.pre ?? '—'}/3</strong> · Post-score: <strong>${quiz.post ?? '—'}/3</strong></p>` +
            `<form class="action-form" data-form="quiz">` +
            S.QUIZ_QUESTIONS.map(q => `<label>${safe(q.prompt)}<select name="${q.id}">${options(q.options.map((o, i) => [String(i), o]))}</select></label>`).join('') +
            `<div class="actions"><button class="primary" name="stage" value="pre">Save Pre-Check</button><button class="secondary" name="stage" value="post">Save Post-Check</button></div></form>`
        ) + panel('Partner Co-Branding Theme (Math Unchanged)',
            `<form class="action-form" data-form="cobrand"><div class="fields">` +
            `<label>Institution name<input name="brandName" type="text" maxlength="28" value="${safe(uiPrefs.brandName)}" placeholder="Maple Community Bank"></label>` +
            `<label>Accent hex<input name="brandAccent" type="color" value="${safe(uiPrefs.brandAccent || '#126657')}"></label>` +
            `</div><button class="secondary">Apply co-branding</button></form>`
        ) + panel('Privacy, Save Backup & Aggregate Telemetry',
            `<p>All personas, balances, and rates are 100% fictional. Zero personal identifiers are collected.</p>` +
            `<div class="actions">` +
            button('Download Save JSON', 'exportSave', '', false, 'secondary') +
            button('Copy Aggregate Telemetry JSON', 'exportTelemetry', '', false, 'secondary') +
            button('Erase All Local Data', 'eraseAll', '', false, 'danger') +
            `</div>` +
            `<form class="action-form" data-form="importSave"><label>Restore Save JSON<textarea name="raw" rows="2" placeholder="Paste exported save JSON..."></textarea></label><button class="secondary">Import Save</button></form>` +
            `<pre id="pilot-output" style="font-size:.75rem;overflow:auto;max-height:120px"></pre>`);
        pilotDialog.showModal();
    }

    function printWorksheet() {
        const state = economy.getState();
        const ws = $('print-worksheet');
        ws.innerHTML = `<h1>Financial Freedom — Maple Crossing Activity Sheet</h1>` +
            `<p>Educational Simulation · Day ${state.day} · Net Worth: ${money(state.netWorth)} · Checking: ${money(state.checking)} · Savings: ${money(state.savings)}</p>` +
            `<h2>Recent Transactions</h2><ul>` +
            state.ledger.slice(0, 8).map(e => `<li>Day ${e.day}: ${safe(e.label)} (${e.amount ? money(e.amount) : '—'})</li>`).join('') +
            `</ul><h2>Loan Comparison Reflection</h2><p>Compare a $500 loan at 6 months ($85.53/mo, $513.22 total) vs 12 months ($44.19/mo, $530.26 total). Which fits your monthly cashflow and why?</p>` +
            `<hr><p>Notes: ______________________________________________________________</p>`;
        window.print?.();
    }

    tabs.addEventListener('click', event => {
        const tab = event.target.closest('[data-tab]')?.dataset.tab;
        if (!tab) return;
        A?.play?.('click');
        activeTab = tab;
        status();
        renderService();
        [...tabs.children].find(control => control.dataset.tab === tab)?.focus();
    });

    content.addEventListener('submit', event => {
        const form = event.target;
        if (!form.dataset.form) return;
        event.preventDefault();
        const fields = new FormData(form);
        const amount = Number(fields.get('amount'));
        switch (form.dataset.form) {
            case 'transfer': {
                const [from, to] = fields.get('direction').split(':');
                const before = economy.getState();
                formDrafts.delete('transfer-amt');
                complete(economy.transfer(from, to, amount), 'Moving money between your accounts changes where it sits. It leaves your net worth the same.', before);
                break;
            }
            case 'plan':
                complete(economy.setPlan(form.dataset.bill, fields.get('option')), 'A recurring upgrade trades a higher bill for an ongoing benefit.');
                break;
            case 'healthPlan':
                complete(economy.setHealthPlan(fields.get('healthPlan')), 'Health plan premiums trade predictable monthly cost for lower clinic out-of-pocket surprises.');
                break;
            case 'childcare':
                complete(economy.setChildcare(fields.get('childcare')), 'Childcare frees daily hours and energy for longer shifts or career training.');
                break;
            case 'goal':
                complete(economy.setEmergencyTarget(fields.get('goal')), 'An emergency cushion keeps money available when income or bills change.');
                break;
            case 'autoSave':
                complete(economy.setAutoSave(Number(fields.get('autoSave'))), 'Automating savings after each payday builds reserves consistently.');
                break;
            case 'quote': {
                selectedLoanPurpose = fields.get('purpose') || 'personal';
                const terms = selectedLoanPurpose === 'bridge' ? [3, 6] : selectedLoanPurpose === 'education' ? [6, 12, 18, 24] : FFEconomy.loanTerms;
                selectedQuotes = terms.map(term => economy.quoteLoan(amount, term, selectedLoanPurpose));
                if (!Number.isFinite(selectedQuotes[0].payment)) {
                    $('offer').replaceChildren();
                    A?.play?.('error');
                    status(selectedQuotes[0].message, true);
                    break;
                }
                economy.recordLoanComparison();
                renderOverview();
                A?.play?.('stamp');
                status('Loan terms are ready to compare.');
                renderQuotes(selectedQuotes.find(item => item.ok)?.term ?? selectedQuotes[0].term, true);
                break;
            }
            case 'repay':
                formDrafts.delete('repay-amt');
                complete(economy.repayLoan(amount), 'Paying down principal reduces the balance on which future interest is calculated.');
                break;
            case 'vehicleQuote': {
                const model = FFEconomy.vehicles.find(item => item.id === selectedVehicle);
                const rawDownPayment = fields.get('downPayment');
                const downPayment = rawDownPayment === '' ? undefined : Number(rawDownPayment);
                const configurations = [['cash'], ...FFEconomy.vehicleTerms.finance.map(term => ['finance', term])];
                if (model.leaseAvailable) configurations.push(...FFEconomy.vehicleTerms.lease.map(term => ['lease', term]));
                vehicleOffers = configurations.map(([mode, term]) => {
                    const settings = { term, downPayment: mode === 'finance' ? downPayment : undefined };
                    return { mode, settings, quote: { term, ...economy.quoteVehicle(model.id, mode, settings) } };
                });
                A?.play?.('stamp');
                status('Compare the amounts due today and 36-month TCO.');
                renderVehicleOffers(0, true);
                break;
            }
            case 'vehiclePayment':
                formDrafts.delete('veh-pay');
                complete(economy.payVehicle(amount), 'Fuel is only one part of the budget. Leave room for service, repairs, and scheduled payments.');
                break;
            case 'fundTrade': {
                const op = fields.get('op');
                const before = economy.getState();
                formDrafts.delete('fund-amt');
                const res = op === 'buy' ? economy.buyFund(selectedFund, amount) : economy.sellFund(selectedFund, amount);
                complete(res, 'Diversifying across bonds and index funds balances risk and fees.', before);
                break;
            }
            case 'business': {
                formDrafts.delete('biz-amt');
                complete(economy.businessAction(fields.get('op'), amount), 'Separating business cashflow makes taxes and profit clear.');
                break;
            }
            case 'scam': {
                const flags = fields.getAll('flag').length;
                complete(economy.completeScamCheck(flags, fields.get('action')), 'Always verify urgent bank alerts through official channels.');
                break;
            }
            case 'shortfall': {
                const res = economy.simulateShortfall(amount);
                const box = $('shortfall-result');
                if (box) {
                    box.innerHTML = res.ok
                        ? panel('Recovery Options', `<p>${safe(res.message)}</p><ul>${res.options.map(o => `<li>${safe(o)}</li>`).join('')}</ul>`)
                        : `<p class="warn-banner">${safe(res.message)}</p>`;
                }
                break;
            }
            case 'checkpoint':
                complete(economy.saveCheckpoint(fields.get('label')), 'Checkpoints let you test major money decisions and compare outcomes.');
                break;
            case 'sandbox':
                complete(economy.setSandboxGoals({
                    netWorth: fields.get('netWorth'), savings: fields.get('savings'),
                    creditScore: fields.get('creditScore'), notes: fields.get('notes')
                }), 'Clear target milestones help turn daily trade-offs into a concrete plan.');
                break;
        }
    });

    content.addEventListener('input', event => {
        const target = event.target;
        if (target.dataset?.draft) {
            formDrafts.set(target.dataset.draft, target.value);
        }
        const tForm = target.closest('[data-form="transfer"]');
        if (tForm) updateTransferPreview(tForm);
        if (target.matches('[data-extra-sim]')) {
            extraPaySim = Number(target.value);
            renderService();
        }
        if (target.id === 'ledger-cat') { ledgerFilter = target.value; renderService(); }
        if (target.id === 'ledger-q') { ledgerSearch = target.value; renderService(); }
        if (target.closest('[data-form="quote"]')) {
            selectedQuotes = [];
            $('offer')?.replaceChildren();
            status();
        } else if (target.closest('[data-form="vehicleQuote"]')) {
            vehicleOffers = [];
            $('vehicle-offer')?.replaceChildren();
            status();
        }
    });

    const commands = {
        work: 'Each shift earns checking income and career experience.',
        train: 'Career training uses time and energy today and unlocks promotions.',
        rest: '',
        payBills: 'Pay bills from checking and budget for the next statement.',
        phoneTask: 'Compare phone task time/energy savings with your plan price.',
        buyDevice: 'A phone purchase lowers task costs over repeated use.',
        cookMeal: 'Cooking saves cash and boosts overnight energy recovery.',
        buyTakeout: 'Convenience meals cost more cash and post as pending card charges.',
        parkBreak: 'A short recreation break restores energy at zero cash cost.',
        buyAppliance: 'Efficient appliances trade upfront cash for lower ongoing monthly utility bills.'
    };

    content.addEventListener('click', event => {
        const chip = event.target.closest('[data-chip]');
        if (chip) {
            const form = chip.closest('form');
            const input = form?.querySelector('[name="amount"]');
            if (input) {
                const raw = chip.dataset.chip;
                const state = economy.getState();
                let val = 25;
                if (raw.startsWith('pct:')) val = Math.max(1, Math.floor(state.checking * Number(raw.slice(4))));
                else if (raw.startsWith('max:')) {
                    const dir = form.querySelector('[name="direction"]')?.value;
                    const src = dir ? dir.split(':')[0] : 'checking';
                    val = Math.max(1, Math.floor(state[src] || state.checking));
                } else val = Number(raw);
                input.value = String(val);
                if (input.dataset?.draft) formDrafts.set(input.dataset.draft, input.value);
                updateTransferPreview(form);
            }
            return;
        }

        const control = event.target.closest('[data-action]');
        if (!control) return;
        const { action, value } = control.dataset;
        if (Object.hasOwn(commands, action)) {
            const before = economy.getState();
            const mapFn = { buyAppliance: 'buyApplianceUpgrade' }[action] || action;
            complete(economy[mapFn](), commands[action], before);
        } else if (action === 'workTask') {
            const before = economy.getState();
            complete(economy.work({ partTime: workPartTime, taskChoice: value }), 'Workplace decisions trade immediate bonus cash against faster career XP.', before);
        } else if (action === 'shiftLen') {
            workPartTime = value === 'part';
            renderService();
        } else if (action === 'setRetRate') {
            complete(economy.setRetirementRate(Number(value)), 'Employer matching is an immediate 100% return on matched retirement contributions.');
        } else if (action === 'applyCareer') {
            const result = economy.applyCareer(value);
            if (result.ok) activeTab = 'My career';
            complete(result, 'Your pay grows as you gain experience and reach new career ranks.');
        } else if (action === 'setSavingsTier') {
            complete(economy.setSavingsTier(value), 'Higher-yield accounts earn more interest, sometimes with balance rules.');
        } else if (action === 'selectFund') {
            selectedFund = value;
            renderService();
        } else if (action === 'rebalance') {
            complete(economy.rebalanceFunds(), 'Rebalancing restores your target asset mix after market moves.');
        } else if (action === 'openBusiness') {
            complete(economy.businessAction('open'), 'Separate business accounts clarify profit and tax obligations.');
        } else if (action === 'toggleSub') {
            complete(economy.toggleSubscription(value), 'Canceling unused subscriptions frees recurring monthly cashflow.');
        } else if (action === 'dispute') {
            const before = economy.getState();
            complete(economy.resolveDispute(value), 'Reviewing statements catches duplicate charges early.', before);
        } else if (action === 'takeLoan') {
            const [amount, term, purpose] = value.split(':');
            const before = economy.getState();
            complete(economy.takeLoan(Number(amount), Number(term), purpose || 'personal'), 'Loan proceeds increase checking and add matching debt.', before);
        } else if (action === 'selectQuote') {
            renderQuotes(Number(value), true);
        } else if (action === 'toggleAmort') {
            showAmortization = !showAmortization;
            renderQuotes(Number(value), false);
        } else if (action === 'compareThree') {
            const amt = Number(content.querySelector('[data-form="quote"] [name="amount"]')?.value) || 500;
            const res = economy.comparePurchaseOptions(amt);
            const box = $('three-way');
            if (box && res.ok) {
                box.innerHTML = panel(`Save vs Borrow vs Wait for ${money(res.amount)}`,
                    `<dl class="quote-breakdown">` +
                    `<div><dt>Pay from Savings today</dt><dd>${res.fromSavings.available ? `Ready (${money(res.fromSavings.reserveLeft)} left) · $0 interest` : 'Not enough saved yet'}</dd></div>` +
                    `<div><dt>12-Month Loan</dt><dd>${money(res.fromLoan.payment)}/mo · ${money(res.fromLoan.interestCost)} interest</dd></div>` +
                    `<div><dt>Wait &amp; Save from Shifts</dt><dd>${res.fromWaiting.note}</dd></div>` +
                    `</dl>`);
            }
        } else if (action === 'hardship') {
            complete(economy.applyHardship(value), 'Proactive lender communication protects payment history.');
        } else if (action === 'goWork') {
            dialog.close();
            visit('work', 'Explore careers');
        } else if (action === 'selectVehicle') {
            selectedVehicle = value;
            vehicleOffers = [];
            status();
            renderService();
        } else if (action === 'vehicleOffer') {
            renderVehicleOffers(Number(value), true);
        } else if (action === 'acquireVehicle') {
            const offer = vehicleOffers[Number(value)];
            if (!offer?.quote.ok) return;
            const before = economy.getState();
            const result = economy.acquireVehicle(selectedVehicle, offer.mode, offer.settings);
            if (result.ok) {
                activeTab = 'My vehicle';
                travelPreference = 'drive';
                vehicleOffers = [];
            }
            complete(result, 'Compare time and energy saved against the cash cost of driving and keeping a car.', before);
        } else if (action === 'vehicleExit') {
            const offer = economy.quoteVehicleExit(value);
            const heading = { sell: 'Sell the car', return: 'Return the leased car', buyout: 'Buy out the lease' }[value];
            const rows = value === 'sell'
                ? [['Sale value', offer.saleValue], ['Loan payoff', offer.balance], ['Net sale proceeds', offer.equity]]
                : [['Early termination', offer.earlyTermination], ['Excess mileage', offer.excessMileage], ['Return fee', offer.disposition], ['Unpaid installments', offer.pastDue], ['Wear charges', offer.wearCharges], ['Total to settle', offer.cost]];
            $('vehicle-exit').innerHTML = panel(heading, `<dl class="quote-breakdown">` +
                rows.filter(([, amount]) => Number.isFinite(amount)).map(([l, a]) => `<div><dt>${safe(l)}</dt><dd>${money(a)}</dd></div>`).join('') +
                `</dl><p>${safe(offer.message)}</p>${offer.ok ? button(heading, 'confirmVehicleExit', value) : ''}`);
        } else if (action === 'confirmVehicleExit') {
            const command = { sell: 'sellVehicle', return: 'returnLease', buyout: 'buyOutLease' }[value];
            const before = economy.getState();
            if (command) complete(economy[command](), 'Selling or returning a car changes your travel choices and cash.', before);
        } else if (action === 'answerQuest') {
            const [qId, idx] = value.split(':');
            const before = economy.getState();
            complete(economy.completeNeighborQuest(qId, Number(idx)), 'Community conversations reinforce smart everyday money habits.', before);
        } else if (action === 'restoreCp') {
            complete(economy.restoreCheckpoint(value), 'Rewound to saved checkpoint to compare an alternate choice.');
        } else if (action === 'careers') {
            tabs.querySelector('[data-tab="Explore careers"]')?.click();
        }
    });

    $('settings-content').addEventListener('submit', event => {
        event.preventDefault();
        const f = new FormData(event.target);
        uiPrefs.lang = f.get('lang') || 'en';
        uiPrefs.textSize = f.get('textSize') || 'md';
        uiPrefs.contrast = f.get('contrast') || 'normal';
        uiPrefs.reducedMotion = Boolean(f.get('reducedMotion'));
        uiPrefs.lowDetail = Boolean(f.get('lowDetail'));
        uiPrefs.projectionMode = Boolean(f.get('projectionMode'));
        A?.setMusic?.(Boolean(f.get('music')));
        saveUiPrefs();
        applyUiPrefs();
        renderOverview();
        settingsDialog.close();
    });

    $('pilot-content').addEventListener('submit', event => {
        event.preventDefault();
        const f = new FormData(event.target);
        if (event.target.dataset.form === 'quiz') {
            const stage = event.submitter?.value || 'pre';
            const score = S.QUIZ_QUESTIONS.reduce((s, q) => s + (Number(f.get(q.id)) === q.correct ? 1 : 0), 0);
            const qState = loadQuizState();
            qState[stage] = score;
            try { window.localStorage.setItem(QUIZ_KEY, JSON.stringify(qState)); } catch {}
            openPilot();
            showToast('Knowledge Check Saved', `${stage.toUpperCase()} score: ${score}/3`);
        } else if (event.target.dataset.form === 'cobrand') {
            uiPrefs.brandName = String(f.get('brandName') || '').trim();
            uiPrefs.brandAccent = String(f.get('brandAccent') || '#126657');
            saveUiPrefs();
            applyUiPrefs();
            showToast('Co-branding applied');
        } else if (event.target.dataset.form === 'importSave') {
            const res = economy.importSave(String(f.get('raw') || ''));
            if (res.ok) { renderOverview(); pilotDialog.close(); }
            showToast(res.ok ? 'Save Imported' : 'Import Failed', res.message);
        }
    });

    $('pilot-content').addEventListener('click', event => {
        const btn = event.target.closest('[data-action]');
        if (!btn) return;
        const { action, value } = btn.dataset;
        if (action === 'presenterReset') {
            economy.restart('starter', 'branch-demo');
            world?.resetPosition?.();
            renderOverview();
            pilotDialog.close();
            showToast('Presenter Reset', 'Restored exact Day 1 Bank Demo state.');
        } else if (action === 'midDemo') {
            economy.loadMidDemoPreset();
            renderOverview();
            pilotDialog.close();
            showToast('Mid-Demo Loaded', 'Day 2 · Retail Associate · $500 savings.');
        } else if (action === 'toggleGuest') {
            const res = economy.setGuestMode(!economy.getState().guestMode);
            renderOverview();
            openPilot();
            showToast('Session Mode', res.message);
        } else if (action === 'applyPreset') {
            const p = S.FACILITATOR_PRESETS.find(item => item.id === value);
            if (p) {
                economy.restart(p.profileId, p.seed);
                world?.resetPosition?.();
                renderOverview();
                pilotDialog.close();
                showToast('Scenario Loaded', p.name);
            }
        } else if (action === 'exportSave') {
            $('pilot-output').textContent = economy.exportSave();
        } else if (action === 'exportTelemetry') {
            $('pilot-output').textContent = JSON.stringify(economy.getAggregateTelemetry(), null, 2);
        } else if (action === 'eraseAll') {
            const res = economy.eraseAllData();
            world?.resetPosition?.();
            renderOverview();
            pilotDialog.close();
            showToast('Local Data Erased', res.message);
        } else if (action === 'printSheet') {
            printWorksheet();
        }
    });

    $('calendar-content').addEventListener('click', event => {
        if (event.target.closest('[data-action="printSheet"]')) printWorksheet();
    });

    dialog.addEventListener('close', () => {
        if (guidedDialog) {
            guidedDialog = false;
            const next = $('next-step');
            (next.hidden ? $('payday-recap') : next).focus();
            return;
        }
        if (returnFocus instanceof HTMLElement && returnFocus !== document.body && !returnFocus.hidden) {
            returnFocus.focus({ preventScroll: true });
        } else {
            document.querySelector(`[data-place="${activePlace}"]`)?.focus({ preventScroll: true });
        }
    });

    $('interact').addEventListener('click', () => openPlace(nearby));
    $('travel-options').addEventListener('click', event => {
        const mode = event.target.closest('[data-travel]')?.dataset.travel;
        if (!mode) return;
        travelPreference = mode;
        renderTravel(economy.getState());
    });
    $('next-step').addEventListener('click', () => {
        const next = paydaySteps(economy.getState()).find(step => !step.done);
        if (!next) return;
        $('neighborhood').scrollIntoView({ block: 'nearest', behavior: 'instant' });
        visit(next.place, next.tab, true);
    });
    $('goal-settings').addEventListener('click', () => openPlace('bank', 'Savings goal'));
    $('quick-rest').addEventListener('click', () => {
        A?.play?.('rest');
        const before = economy.getState();
        const res = economy.rest();
        complete(res, '', before);
        showToast(`Day ${economy.getState().day} Morning`, res.message);
    });
    $('toggle-audio').addEventListener('click', () => {
        A?.unlock?.();
        const cur = A?.getPrefs?.() || { muted: false };
        A?.setMuted?.(!cur.muted);
        applyUiPrefs();
    });
    $('toggle-minimap').addEventListener('click', () => {
        uiPrefs.minimap = !uiPrefs.minimap;
        saveUiPrefs();
        applyUiPrefs();
    });
    $('open-calendar').addEventListener('click', openCalendar);
    $('open-achievements').addEventListener('click', openCalendar);
    $('open-settings').addEventListener('click', openSettings);
    $('open-pilot').addEventListener('click', openPilot);
    $('open-shortcuts').addEventListener('click', () => shortcutsDialog.showModal());
    $('zoom-in').addEventListener('click', () => world?.zoomBy?.(0.14));
    $('zoom-out').addEventListener('click', () => world?.zoomBy?.(-0.14));
    $('recenter-cam').addEventListener('click', () => world?.recenterCamera?.());
    $('accept-low-detail').addEventListener('click', () => {
        uiPrefs.lowDetail = true;
        saveUiPrefs();
        $('low-fps-banner').hidden = true;
        renderOverview();
    });
    $('dismiss-low-detail').addEventListener('click', () => { $('low-fps-banner').hidden = true; });

    function renderProfilePicker() {
        $('profile-picker').innerHTML = FFEconomy.profiles.map(p =>
            `<button type="button" class="profile-card" data-pick-profile="${p.id}" aria-pressed="${selectedProfileId === p.id}">` +
            `<strong>${safe(p.name)}</strong><small>${safe(p.badge)}</small><span>${safe(p.description)}</span></button>`
        ).join('');
    }
    $('profile-picker').addEventListener('click', event => {
        const btn = event.target.closest('[data-pick-profile]');
        if (!btn) return;
        selectedProfileId = btn.dataset.pickProfile;
        renderProfilePicker();
    });

    $('restart').addEventListener('click', () => {
        selectedProfileId = economy.getState().profileId || 'starter';
        renderProfilePicker();
        restartDialog.returnValue = 'cancel';
        restartDialog.showModal();
    });
    restartDialog.addEventListener('close', () => {
        if (restartDialog.returnValue !== 'restart') return;
        const seed = $('restart-seed')?.value?.trim() || 'maple-crossing';
        const result = economy.restart(selectedProfileId, seed);
        guidedVisit = undefined;
        lastLesson = 'Start with a shift, then move money into savings for a future bill.';
        selectedQuotes = [];
        vehicleOffers = [];
        travelPreference = 'walk';
        fallbackOrigin = undefined;
        selectedVehicle = FFEconomy.vehicles[0].id;
        prevSnapshot = null;
        renderOverview();
        world?.resetPosition?.();
        $('save-status').textContent = result.message;
    });

    document.querySelectorAll('[data-place]').forEach(control => control.addEventListener('click', () => visit(control.dataset.place)));

    window.addEventListener('keydown', event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest?.('input, textarea, select, [contenteditable]')) return;
        if (dialog.open || restartDialog.open || settingsDialog.open || pilotDialog.open || calendarDialog.open || eventDialog.open || shortcutsDialog.open) return;
        const placeOrder = ['home', 'bank', 'atm', 'work', 'dealer', 'market'];
        const idx = Number(event.key) - 1;
        if (idx >= 0 && idx < placeOrder.length) {
            event.preventDefault();
            visit(placeOrder[idx]);
        } else if (event.key.toLowerCase() === 'r') {
            event.preventDefault();
            $('quick-rest').click();
        } else if (event.key.toLowerCase() === 'm') {
            event.preventDefault();
            $('toggle-minimap').click();
        } else if (event.key.toLowerCase() === 'c') {
            event.preventDefault();
            openCalendar();
        } else if (event.key === '?') {
            event.preventDefault();
            shortcutsDialog.showModal();
        }
    });

    function drawMinimap() {
        if (!world || !uiPrefs.minimap) return;
        const canvas = $('minimap');
        const ctx = canvas?.getContext('2d');
        const mm = world.getMinimapState?.();
        if (!ctx || !mm) return;
        const w = canvas.width;
        const h = canvas.height;
        const { minX, maxX, minZ, maxZ } = mm.bounds;
        const mapX = x => ((x - minX) / (maxX - minX)) * (w - 16) + 8;
        const mapY = z => h - (((z - minZ) / (maxZ - minZ)) * (h - 16) + 8);
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#18363e';
        ctx.fillRect(0, 0, w, h);
        // Street
        ctx.fillStyle = '#48626b';
        ctx.fillRect(4, mapY(1.8), w - 8, mapY(-1.8) - mapY(1.8));
        // Venues
        const nextObj = paydaySteps(economy.getState()).find(s => !s.done)?.place;
        for (const v of mm.venues) {
            const vx = mapX(v.x);
            const vy = mapY(v.z);
            ctx.fillStyle = v.accent;
            ctx.beginPath();
            ctx.arc(vx, vy, v.id === nextObj ? 5.5 : 4, 0, Math.PI * 2);
            ctx.fill();
            if (v.id === nextObj) {
                ctx.strokeStyle = '#fbbf24';
                ctx.lineWidth = 1.6;
                ctx.stroke();
            }
        }
        // Player dot
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(mapX(mm.player.x), mapY(mm.player.z), 4, 0, Math.PI * 2);
        ctx.fill();
    }

    $('minimap')?.addEventListener('click', event => {
        if (!world) return;
        const rect = event.target.getBoundingClientRect();
        const cx = event.clientX - rect.left;
        const cy = event.clientY - rect.top;
        const mm = world.getMinimapState();
        const { minX, maxX, minZ, maxZ } = mm.bounds;
        let closest = null;
        let best = Infinity;
        for (const v of mm.venues) {
            const vx = ((v.x - minX) / (maxX - minX)) * (rect.width - 16) + 8;
            const vy = rect.height - (((v.z - minZ) / (maxZ - minZ)) * (rect.height - 16) + 8);
            const d = Math.hypot(cx - vx, cy - vy);
            if (d < best) { best = d; closest = v.id; }
        }
        if (closest && best < 22) visit(closest);
    });

    applyUiPrefs();
    renderOverview();
    if (economy.getState().saveRecovered) {
        showToast('Save Recovered', 'Corrupted or older save data was safely reset to keep your session playable.');
    }

    async function startWorld() {
        try {
            world = await window.FFWorld.mount({
                canvas: $('neighborhood'),
                onNearby: setNearby,
                onInteract: arrive,
                onTravel: chargeTravel,
                onLowFps: () => { if (!uiPrefs.lowDetail) $('low-fps-banner').hidden = false; },
                isPaused: () => dialog.open || restartDialog.open || settingsDialog.open || pilotDialog.open || calendarDialog.open || eventDialog.open || shortcutsDialog.open
            });
            $('scene-message').hidden = true;
            refreshControlHints();
            touchInput.addEventListener('change', refreshControlHints);
            renderOverview();
            window.setInterval(drawMinimap, 140);
        } catch (error) {
            console.warn('Financial Freedom neighborhood view unavailable', error);
            $('scene-message').textContent = '3D view unavailable. Use the location buttons below to continue playing.';
            $('controls').textContent = 'Choose Home, Bank, ATM, Work, Autos or Market to open its services.';
        }
    }
    startWorld();
})();
