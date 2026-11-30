let fridgePlanCountry = 0;

function refreshFridgePlanner() {
    const target = document.getElementById('fridgePlanDetails');
    if (!target) return;
    const entries = Object.entries(countries);
    fridgePlanCountry = Math.max(0, Math.min(entries.length - 1, fridgePlanCountry));
    target.replaceChildren();
    if (!entries.length) { target.textContent = 'Start a game to plan your first day.'; return; }
    const outcomes = entries.map(([, country]) => simulateFridgeDay(country, FOOD_STATS, !!window.gameDebug?.godMode, {
        prefBonus: activeModifiers.prefBonus || 1
    }));
    const total = outcomes.reduce((sum, result) => ({
        fed: sum.fed + result.fed, unfed: sum.unfed + result.unfed,
        deaths: sum.deaths + result.deaths, income: sum.income + result.income,
        spoiled: sum.spoiled + (result.spoiledMeals || 0)
    }), { fed: 0, unfed: 0, deaths: 0, income: 0, spoiled: 0 });
    const summary = document.createElement('p');
    summary.className = 'fridge-plan-summary';
    summary.textContent = `Day ${day + 1} forecast: ${total.fed} meals · ${total.unfed} unfed · ${total.spoiled} spoil-risk · ${total.deaths} deaths · $${total.income} income`;
    summary.dataset.risk = total.deaths ? 'danger' : total.unfed || total.spoiled ? 'warning' : 'ready';
    const country = entries[fridgePlanCountry][1];
    const outcome = outcomes[fridgePlanCountry];
    const title = document.createElement('h3');
    title.textContent = `${country.name} · ${fridgePlanCountry + 1} / ${entries.length}`;
    const details = document.createElement('p');
    details.textContent = `${outcome.fed} fed, ${outcome.unfed} unfed, ${outcome.spoiledMeals || 0} spoiled. ${outcome.critical} survivors ≤40% hunger. Favorites: ${country.preferences.join(' ')}`;
    const advice = document.createElement('p');
    advice.textContent = outcome.deaths ? 'Urgent: add food before advancing.' : outcome.unfed ? 'Stock one item per living member — tap Feed Favorites or Auto-Stock.' : outcome.spoiledMeals ? 'Replace low-freshness Dumpster food or upgrade cooling.' : 'Meals covered. Balance Pro/Carb/Vit and keep favorites flowing for streak cash.';
    const nutrition = document.createElement('p');
    const remaining = outcome.country.nutrition.filter((_, i) => outcome.country.family[i] !== '💀');
    if (!remaining.length) advice.textContent = 'This family has no projected survivors. Review other countries before advancing.';
    nutrition.textContent = remaining.length ? 'Projected nutrition: ' + CATEGORY_LABELS.map((label, i) => `${label} ${Math.round(remaining.reduce((sum, row) => sum + row[i], 0) / remaining.length)}%`).join(' · ') : 'No surviving family members in this forecast.';
    const tips = document.createElement('p');
    tips.textContent = `Cooling: ${FRIDGE_COOLING[coolingLevel]?.label || 'Basic'} · Inflation ${Math.round((activeModifiers.inflation || 1) * 100)}% · ${activeEvent ? activeEvent.name : 'No event'}`;
    target.append(summary, title, details, nutrition, advice, tips);
    document.getElementById('fridgePlanPrevious').disabled = fridgePlanCountry === 0;
    document.getElementById('fridgePlanNext').disabled = fridgePlanCountry >= entries.length - 1;
}

function initFridgePlanner() {
    const panel = document.createElement('section');
    panel.className = 'panel';
    panel.dataset.mobileView = 'plan';
    panel.innerHTML = '<h2 class="panel-title">Tomorrow’s plan</h2><nav class="fridge-page-controls" aria-label="Country forecasts"><button type="button" id="fridgePlanPrevious">← Previous</button><span>Country forecast</span><button type="button" id="fridgePlanNext">Next →</button></nav><div id="fridgePlanDetails" class="fridge-plan-details" aria-live="polite"></div>';
    document.getElementById('gameContent').append(panel);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mtab';
    button.dataset.view = 'plan';
    button.textContent = '📋 Plan';
    button.addEventListener('click', () => { refreshFridgePlanner(); setMobileView('plan'); });
    document.getElementById('mobileTabbar').append(button);
    document.getElementById('fridgePlanPrevious').addEventListener('click', () => { fridgePlanCountry--; refreshFridgePlanner(); });
    document.getElementById('fridgePlanNext').addEventListener('click', () => { fridgePlanCountry++; refreshFridgePlanner(); });
    refreshFridgePlanner();
}
