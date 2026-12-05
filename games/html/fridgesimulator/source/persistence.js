
// ===== DS-FRIDGE-01: SAVE SYSTEM (local autosave + v2 panel hooks, zero network) =====
function collectSaveData() {
    return {
        day,
        money,
        deaths,
        feedStreak,
        maxCombo,
        coolingLevel,
        endlessMode,
        campaignWon,
        quickStockMode,
        showMealReactions,
        inventory: Object.assign({}, inventory),
        inventoryLots: JSON.parse(JSON.stringify(inventoryLots)),
        countries: JSON.parse(JSON.stringify(countries)),
        activeEvent,
        activeModifiers
    };
}

function persistSave() {
    try {
        localStorage.setItem(FRIDGE_SAVE_KEY, JSON.stringify(collectSaveData()));
    } catch (e) { /* storage unavailable (private mode/sandbox) — session continues */ }
}

function clearSave() {
    try {
        localStorage.removeItem(FRIDGE_SAVE_KEY);
    } catch (e) { /* ignore */ }
}

function restoreSaveData(data) {
    if (!data || typeof data !== 'object') return false;
    if (!Number.isFinite(data.day) || !Number.isFinite(data.money) || !Number.isFinite(data.deaths)) return false;
    if (!data.inventory || typeof data.inventory !== 'object') return false;
    if (!data.countries || typeof data.countries !== 'object') return false;
    inventoryLots = {};
    if (data.inventoryLots && typeof data.inventoryLots === 'object') {
        Object.entries(data.inventoryLots).forEach(([emoji, lots]) => {
            if (!FOOD_STATS[emoji] || !Array.isArray(lots)) return;
            inventoryLots[emoji] = lots.filter(f => Number.isFinite(f)).map(f => Math.max(0, Math.min(100, f)));
        });
    }
    const nextInventory = {};
    Object.entries(data.inventory).forEach(([emoji, count]) => {
        if (FOOD_STATS[emoji] && Number.isFinite(count) && count > 0) {
            if (!inventoryLots[emoji] || inventoryLots[emoji].length === 0) {
                inventoryLots[emoji] = Array(Math.floor(count)).fill(100);
            }
            nextInventory[emoji] = inventoryLots[emoji].length;
        }
    });
    const nextCountries = {};
    Object.entries(data.countries).forEach(([key, c]) => {
        if (!c || typeof c !== 'object' || !Array.isArray(c.family) || c.family.length === 0) return;
        const fridge = {};
        if (c.fridge && typeof c.fridge === 'object') {
            Object.entries(c.fridge).forEach(([slot, item]) => {
                const n = normalizeFridgeItem(item);
                if (n) fridge[slot] = n;
            });
        }
        nextCountries[key] = {
            name: typeof c.name === 'string' ? c.name : key,
            familySize: c.family.length,
            budget: Number.isFinite(c.budget) ? c.budget : 0,
            preferences: Array.isArray(c.preferences) ? c.preferences.filter(f => FOOD_STATS[f]) : [],
            fridge,
            family: c.family,
            hunger: Array.isArray(c.hunger) ? c.hunger : c.family.map(() => 100),
            sick: Array.isArray(c.sick) ? c.sick : c.family.map(() => false),
            mealReactions: Array.isArray(c.mealReactions) ? c.mealReactions : c.family.map(() => null),
            nutrition: Array.isArray(c.nutrition) ? c.nutrition : c.family.map(() => [20, 20, 20])
        };
    });
    if (Object.keys(nextCountries).length === 0) return false;
    day = Math.max(1, Math.floor(data.day));
    money = data.money;
    deaths = Math.max(0, Math.floor(data.deaths));
    feedStreak = Number.isFinite(data.feedStreak) ? Math.max(0, Math.floor(data.feedStreak)) : 0;
    maxCombo = Number.isFinite(data.maxCombo) ? Math.max(0, Math.floor(data.maxCombo)) : 0;
    coolingLevel = Number.isFinite(data.coolingLevel) ? Math.max(0, Math.min(FRIDGE_COOLING.length - 1, Math.floor(data.coolingLevel))) : 0;
    endlessMode = !!data.endlessMode;
    campaignWon = !!data.campaignWon;
    quickStockMode = data.quickStockMode !== false;
    showMealReactions = data.showMealReactions !== false;
    const mealReactionsToggle = document.getElementById('showMealReactions');
    if (mealReactionsToggle) mealReactionsToggle.checked = showMealReactions;
    inventory = nextInventory;
    countries = nextCountries;
    resetDailyModifiers();
    if (data.activeModifiers && typeof data.activeModifiers === 'object') {
        activeModifiers = Object.assign({}, activeModifiers, data.activeModifiers);
    }
    activeEvent = data.activeEvent && typeof data.activeEvent === 'object' ? data.activeEvent : null;
    return true;
}
