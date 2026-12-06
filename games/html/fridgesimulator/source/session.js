
function startGame() {
    const summaryEl = document.getElementById('day-summary');
    if (summaryEl) summaryEl.textContent = '';
    gameRunning = true;
    gamePaused = false;
    day = 1;
    money = 1000;
    deaths = 0;
    feedStreak = 0;
    maxCombo = 0;
    coolingLevel = 0;
    endlessMode = false;
    campaignWon = false;
    inventory = {};
    inventoryLots = {};
    selectedFood = null;
    selectedSlot = null;
    shopNutrientFilter = 'all';
    resetDailyModifiers();
    generateShopStocks();
    
    // Initialize countries
    countries = {};
    Object.entries(COUNTRIES).forEach(([key, data]) => {
        if (data.unlockDay <= 1) {
            countries[key] = {
                name: data.name,
                familySize: data.familySize,
                budget: data.budget,
                preferences: data.preferences,
                fridge: {},
                family: generateFamily(data.familySize),
                hunger: Array(data.familySize).fill(100),
                sick: Array(data.familySize).fill(false),
                nutrition: Array(data.familySize).fill(null).map(() => [20, 20, 20])
            };
        }
    });
    
    document.getElementById('startScreen').classList.add('hidden');
    document.getElementById('gameOverScreen').classList.add('hidden');
    document.getElementById('victoryScreen').classList.add('hidden');

    showToast('🛒 Tip: Quick-Stock is ON — buys go straight into needy fridges (press B to toggle)', '#06b6d4');
    render();
    persistSave();
}

function generateFamily(size) {
    const family = [];
    for (let i = 0; i < size; i++) {
        family.push(HUMAN_EMOJIS[Math.floor(Math.random() * HUMAN_EMOJIS.length)]);
    }
    return family;
}

function continueEndless() {
    endlessMode = true;
    campaignWon = true;
    gameRunning = true;
    gamePaused = false;
    document.getElementById('victoryScreen').classList.add('hidden');
    showToast('♾️ Endless Survival — inflation rises, keep everyone fed!', '#f59e0b');
    playSound('unlock');
    persistSave();
    render();
}

function nextDay() {
    if (!gameRunning || gamePaused) return;
    
    playSound('nextday');
    
    // Visual feedback - button animation
    const nextDayBtn = document.getElementById('btnNextDay');
    if (nextDayBtn) {
        nextDayBtn.classList.add('animating');
        nextDayBtn.textContent = '🌅 Advancing...';
        setTimeout(() => {
            nextDayBtn.classList.remove('animating');
            nextDayBtn.textContent = '➡️ Next Day';
        }, 600);
    }
    
    // Create flash effect
    const flash = document.createElement('div');
    flash.className = 'day-flash';
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 800);

    // Spoil / cool overnight before meals.
    Object.values(countries).forEach(country => {
        ensureCountryExtras(country);
        decayCountryFridge(country);
    });
    
    // Process hunger and nutrition
    let totalDeaths = 0;
    let preferredFeeds = 0;
    let income = 0;
    let spoiledMeals = 0;
    let fedTotal = 0;
    let unfedTotal = 0;
    Object.entries(countries).forEach(([key, country]) => {
        const outcome = simulateFridgeDay(country, FOOD_STATS, !!window.gameDebug?.godMode, {
            prefBonus: activeModifiers.prefBonus || 1
        });
        countries[key] = outcome.country;
        totalDeaths += outcome.deaths;
        preferredFeeds += outcome.preferredFeeds;
        income += outcome.income;
        spoiledMeals += outcome.spoiledMeals || 0;
        fedTotal += outcome.fed;
        unfedTotal += outcome.unfed;
    });
    deaths += totalDeaths;
    if (totalDeaths > 0) {
        playSound('death');
    }
    day++;
    
    // Animate day counter
    const dayCounter = document.getElementById('hudDay');
    if (dayCounter) {
        dayCounter.classList.add('day-updated');
        setTimeout(() => dayCounter.classList.remove('day-updated'), 500);
    }

    // Unlock new countries
    Object.entries(COUNTRIES).forEach(([key, data]) => {
        if (data.unlockDay <= day && !countries[key]) {
            countries[key] = {
                name: data.name,
                familySize: data.familySize,
                budget: data.budget,
                preferences: data.preferences,
                fridge: {},
                family: generateFamily(data.familySize),
                hunger: Array(data.familySize).fill(100),
                sick: Array(data.familySize).fill(false),
                nutrition: Array(data.familySize).fill(null).map(() => [20, 20, 20])
            };
            playSound('unlock');
            showToast(`🌍 ${data.name} unlocked! Budget +$${data.budget}`, '#f59e0b');
        }
    });
    
    // Combo / streak bonuses (festival can double).
    const prefMult = activeModifiers.prefBonus || 1;
    if (preferredFeeds >= 2) {
        feedStreak++;
        maxCombo = Math.max(maxCombo, preferredFeeds);
        const bonus = preferredFeeds * 2 * prefMult;
        income += bonus;
        playSound('autofeed');
        showToast(`🔥 Tasty combo x${preferredFeeds}! Day streak ${feedStreak} (+$${bonus})`, '#f59e0b');
    } else if (preferredFeeds > 0) {
        feedStreak++;
        maxCombo = Math.max(maxCombo, preferredFeeds);
    } else {
        feedStreak = 0;
    }

    money += income;

    // Roll tomorrow's market event + restock shops under new modifiers.
    const event = rollDailyEvent();
    generateShopStocks();

    const summary = `Day ${day - 1} · +$${income} · Fed ${fedTotal} · Unfed ${unfedTotal} · Favorites ${preferredFeeds} · Spoil-sick ${spoiledMeals} · Deaths ${totalDeaths}`;
    const summaryEl = document.getElementById('day-summary');
    if (summaryEl) summaryEl.textContent = summary;
    if (event && event.text) {
        showToast(`${event.name}: ${event.text}`, '#a78bfa');
    }

    // Check game over / victory
    const aliveCount = Object.values(countries).reduce((sum, c) => sum + c.family.filter(m => m !== '💀').length, 0);
    
    if (aliveCount === 0) {
        gameRunning = false;
        playSound('death');
        showToast('💀 All families have perished!', '#ef4444');
        document.getElementById('finalDays').textContent = day;
        document.getElementById('finalDeaths').textContent = deaths;
        document.getElementById('finalMoney').textContent = '$' + money;
        const lossSummary = document.getElementById('loss-day-summary');
        if (lossSummary) lossSummary.textContent = summary;
        document.getElementById('gameOverScreen').classList.remove('hidden');
    } else if (day >= 30 && !endlessMode && !campaignWon) {
        gameRunning = false;
        campaignWon = true;
        playSound('victory');
        showToast('🏆 Campaign clear! Continue into Endless or restart.', '#39ff14');
        document.getElementById('victoryDays').textContent = day;
        document.getElementById('victoryPopulation').textContent = aliveCount;
        document.getElementById('victoryMoney').textContent = '$' + money;
        const winSummary = document.getElementById('victory-day-summary');
        if (winSummary) winSummary.textContent = summary;
        document.getElementById('victoryScreen').classList.remove('hidden');
    }

    if (aliveCount === 0) clearSave();
    else persistSave(); // keep run (including victory) so Endless can resume

    render();
}

function togglePause() {
    if (!gameRunning) return;
    gamePaused = !gamePaused;
    const pauseBtn = document.getElementById('btnPause');
    if (pauseBtn) {
        pauseBtn.textContent = gamePaused ? '▶️ Resume' : '⏸️ Pause';
    }
}

function resumeGame() {
    gamePaused = false;
    const pauseBtn = document.getElementById('btnPause');
    if (pauseBtn) {
        pauseBtn.textContent = '⏸️ Pause';
    }
}
