
// Day-survived score: days bank 100/day, mouths fed bank 10 each,
// deaths cost 25 each, streaks/combos add flavor points. Endless days keep scoring.
function getScore() {
    const alive = Object.values(countries).reduce((sum, c) => sum + c.family.filter(m => m !== '💀').length, 0);
    const endlessBonus = endlessMode ? Math.max(0, day - 30) * 25 : 0;
    return Math.max(0, (day - 1) * 100 + alive * 10 - deaths * 25 + feedStreak * 15 + maxCombo * 10 + coolingLevel * 40 + endlessBonus);
}

function generateShopStocks() {
    shopStocks = {};
    Object.entries(SHOPS).forEach(([key, shop]) => {
        const items = {};
        const mult = shopPriceMultiplier(key);
        if (key === 'dumpster' && activeModifiers.dumpsterBan) {
            shopStocks[key] = items;
            return;
        }
        if (shop.stock === 'all') {
            Object.entries(FOOD_PRICES).forEach(([emoji, price]) => {
                // Reliability: low-reliability shops may omit items.
                if (shop.reliability < 1 && Math.random() > shop.reliability) return;
                items[emoji] = Math.max(0, Math.ceil(price * mult));
            });
        } else {
            const allFoods = Object.keys(FOOD_STATS);
            const count = 12 + (key === 'charity' ? (activeModifiers.extraCharity || 0) : 0);
            const shuffled = [...allFoods].sort(() => 0.5 - Math.random());
            const selected = shuffled.slice(0, count);
            selected.forEach(emoji => {
                if (shop.reliability < 1 && Math.random() > Math.max(0.35, shop.reliability + 0.2)) return;
                const basePrice = FOOD_PRICES[emoji] || 2;
                items[emoji] = Math.max(0, Math.ceil(basePrice * mult));
            });
        }
        shopStocks[key] = items;
    });
}

function getShopItems() {
    const items = shopStocks[currentShop] || {};
    if (shopNutrientFilter === 'all') return items;
    const filtered = {};
    Object.entries(items).forEach(([emoji, price]) => {
        const stats = FOOD_STATS[emoji];
        if (!stats) return;
        if (shopNutrientFilter === 'pro' && (stats.nutrition[0] || 0) >= 20) filtered[emoji] = price;
        else if (shopNutrientFilter === 'carb' && (stats.nutrition[1] || 0) >= 20) filtered[emoji] = price;
        else if (shopNutrientFilter === 'vit' && (stats.nutrition[2] || 0) >= 20) filtered[emoji] = price;
        else if (shopNutrientFilter === 'prefer') {
            const wanted = new Set();
            Object.values(countries).forEach(c => c.preferences.forEach(p => wanted.add(p)));
            if (wanted.has(emoji)) filtered[emoji] = price;
        }
    });
    return filtered;
}

function buyFood(emoji) {
    buyAndStock(emoji);
}

function addToFridge(countryKey, slot) {
    const country = countries[countryKey];
    if (!country || country.fridge[slot]) return;
    ensureCountryExtras(country);
    // Tap-to-move: a picked-up fridge item takes priority over inventory selection
    if (selectedSlot) {
        const from = countries[selectedSlot.countryKey];
        const moving = from ? from.fridge[selectedSlot.slot] : null;
        if (moving) {
            delete from.fridge[selectedSlot.slot];
            country.fridge[slot] = normalizeFridgeItem(moving);
            playSound('stock');
            showToast(`📦 Moved ${fridgeEmoji(moving)} to ${country.name.split(' ')[0]} shelf`, '#06b6d4');
        }
        selectedSlot = null;
        render();
        persistSave();
        return;
    }
    if (!selectedFood) {
        showToast('👆 Pick food from 🎒 Inventory first, then tap an empty (+) slot', '#06b6d4');
        setMobileView('inventory');
        return;
    }
    const fresh = takeInventoryLot(selectedFood);
    if (fresh == null) {
        selectedFood = null;
        showToast('That food is gone from inventory.', '#f59e0b');
        render();
        return;
    }
    country.fridge[slot] = makeFridgeItem(selectedFood, fresh);
    if (inventoryCount(selectedFood) <= 0) selectedFood = null;
    playSound('stock');
    render();
    persistSave();
}

function removeFromFridge(countryKey, slot) {
    const country = countries[countryKey];
    if (!country) return;
    ensureCountryExtras(country);
    const food = country.fridge[slot];
    if (!food) return;
    const emoji = fridgeEmoji(food);
    const fresh = fridgeFresh(food);
    // Tap a filled slot with no inventory selection = pick up for tap-to-move.
    // Tap it again = put back to inventory. Tap another empty slot = move there.
    if (!selectedFood && (!selectedSlot || selectedSlot.countryKey !== countryKey || selectedSlot.slot !== slot)) {
        selectedSlot = { countryKey, slot };
        playSound('feed');
        showToast(`✋ Picked up ${emoji} (${fresh}% fresh) — tap empty slot to move, or tap again to unpack`, '#06b6d4');
        render();
        return;
    }
    if (selectedSlot && selectedSlot.countryKey === countryKey && selectedSlot.slot === slot && !selectedFood) {
        selectedSlot = null;
    } else {
        selectedSlot = null;
    }
    delete country.fridge[slot];
    addInventoryLot(emoji, fresh);
    playSound('stock');
    render();
    persistSave();
}

function autoStockFridges() {
    if (!gameRunning || gamePaused) return;
    const stockedCount = smartAutoStock();
    if (stockedCount > 0) {
        playSound('autofeed');
        showToast(`⚡ Smart-stocked ${stockedCount} meals (favorites + nutrient gaps)!`, '#10b981');
        render();
        persistSave();
    } else if (totalInventoryCount() > 0) {
        showToast('Fridges already cover tonight\'s meals.', '#f59e0b');
    }
}

function runFeedPreferred() {
    if (!gameRunning || gamePaused) return;
    const stocked = feedPreferredStock();
    if (stocked > 0) {
        playSound('autofeed');
        showToast(`🍽️ Fed favorites into ${stocked} empty meal slots!`, '#f59e0b');
        render();
        persistSave();
    } else {
        showToast('No preferred foods available — buy favorites or use Auto-Stock.', '#f59e0b');
    }
}
