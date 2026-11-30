// Freshness, events, upgrades, inflation, and smart-stock helpers.

const FRIDGE_COOLING = [
    { name: 'Stock Cooler', cost: 0, decay: 18, label: 'Basic' },
    { name: 'Fridge Upgrade', cost: 180, decay: 12, label: 'Cooler' },
    { name: 'Deep Freezer', cost: 420, decay: 6, label: 'Freezer' },
    { name: 'Industrial Cold Chain', cost: 900, decay: 2, label: 'Industrial' }
];

const DAILY_EVENTS = [
    {
        id: 'heatwave',
        name: '🌡️ Heatwave',
        weight: 3,
        apply() {
            activeModifiers.extraDecay = 10;
            return 'Heatwave! Food spoils 10% faster today.';
        }
    },
    {
        id: 'festival',
        name: '🎉 Food Festival',
        weight: 2,
        apply() {
            activeModifiers.prefBonus = 2;
            return 'Festival day! Favorite meals pay double bonus.';
        }
    },
    {
        id: 'embargo',
        name: '🚫 Supply Embargo',
        weight: 2,
        apply() {
            activeModifiers.priceMult.grocery = 1.45;
            return 'Embargo: Grocery prices jump 45% today.';
        }
    },
    {
        id: 'donation',
        name: '🎗️ Surprise Donation',
        weight: 3,
        apply() {
            const picks = Object.keys(FOOD_STATS).sort(() => 0.5 - Math.random()).slice(0, 4);
            picks.forEach(emoji => addInventoryLot(emoji, 95));
            return `Donation arrived: ${picks.join(' ')}`;
        }
    },
    {
        id: 'blackout',
        name: '⚡ Fridge Blackout',
        weight: 2,
        apply() {
            activeModifiers.coolingOffline = true;
            return 'Power blip! Cooling offline until tomorrow.';
        }
    },
    {
        id: 'bumper',
        name: '🌾 Bumper Crop',
        weight: 2,
        apply() {
            activeModifiers.priceMult.wholesale = 0.55;
            activeModifiers.priceMult.pantry = 0.35;
            return 'Bumper crop: Wholesale & Pantry deeply discounted.';
        }
    },
    {
        id: 'flu',
        name: '🤒 Kitchen Flu',
        weight: 2,
        apply() {
            let hit = 0;
            Object.values(countries).forEach(country => {
                country.family.forEach((member, i) => {
                    if (member !== '💀' && Math.random() < 0.22) {
                        country.sick[i] = true;
                        country.hunger[i] = Math.max(15, country.hunger[i] - 15);
                        hit++;
                    }
                });
            });
            return hit ? `Flu wave: ${hit} family members feel sick.` : 'Flu scare passed without infections.';
        }
    },
    {
        id: 'surplus',
        name: '📦 Charity Surplus',
        weight: 2,
        apply() {
            activeModifiers.extraCharity = 8;
            return 'Charity surplus: more free boxes on the shelf.';
        }
    },
    {
        id: 'inspection',
        name: '🧪 Health Inspection',
        weight: 2,
        apply() {
            activeModifiers.dumpsterBan = true;
            return 'Health inspection: Dumpster closed for the day.';
        }
    },
    {
        id: 'grant',
        name: '💵 Food Grant',
        weight: 2,
        apply() {
            const grant = 80 + Math.floor(Math.random() * 70);
            money += grant;
            return `Emergency food grant: +$${grant}`;
        }
    }
];

function resetDailyModifiers() {
    activeModifiers = {
        extraDecay: 0,
        prefBonus: 1,
        priceMult: {},
        coolingOffline: false,
        extraCharity: 0,
        dumpsterBan: false,
        inflation: getInflationMult()
    };
    activeEvent = null;
}

function getInflationMult() {
    if (day <= 30) return 1 + Math.max(0, day - 15) * 0.012;
    return 1.18 + (day - 30) * 0.035;
}

function shopPriceMultiplier(shopKey) {
    const shop = SHOPS[shopKey];
    const base = shop.multiplier ?? 0.5;
    const eventMult = activeModifiers.priceMult[shopKey] || 1;
    return base * eventMult * (activeModifiers.inflation || 1);
}

function normalizeFridgeItem(item) {
    if (!item) return null;
    if (typeof item === 'string') return { emoji: item, fresh: 100 };
    if (typeof item === 'object' && item.emoji) {
        return { emoji: item.emoji, fresh: Number.isFinite(item.fresh) ? Math.max(0, Math.min(100, item.fresh)) : 100 };
    }
    return null;
}

function fridgeEmoji(item) {
    const n = normalizeFridgeItem(item);
    return n ? n.emoji : null;
}

function fridgeFresh(item) {
    const n = normalizeFridgeItem(item);
    return n ? n.fresh : 0;
}

function makeFridgeItem(emoji, fresh = 100) {
    return { emoji, fresh: Math.max(0, Math.min(100, Math.round(fresh))) };
}

function ensureCountryExtras(country) {
    if (!Array.isArray(country.sick) || country.sick.length !== country.family.length) {
        country.sick = country.family.map(() => false);
    }
    const nextFridge = {};
    Object.entries(country.fridge || {}).forEach(([slot, item]) => {
        const n = normalizeFridgeItem(item);
        if (n) nextFridge[slot] = n;
    });
    country.fridge = nextFridge;
    return country;
}

function inventoryCount(emoji) {
    const lots = inventoryLots[emoji];
    if (Array.isArray(lots)) return lots.length;
    return inventory[emoji] || 0;
}

function totalInventoryCount() {
    return Object.keys(FOOD_STATS).reduce((sum, emoji) => sum + inventoryCount(emoji), 0);
}

function addInventoryLot(emoji, fresh = 100, qty = 1) {
    if (!inventoryLots[emoji]) inventoryLots[emoji] = [];
    for (let i = 0; i < qty; i++) inventoryLots[emoji].push(Math.max(0, Math.min(100, Math.round(fresh))));
    inventory[emoji] = inventoryLots[emoji].length;
}

function takeInventoryLot(emoji) {
    const lots = inventoryLots[emoji];
    if (!lots || !lots.length) {
        if ((inventory[emoji] || 0) > 0) {
            inventory[emoji]--;
            if (inventory[emoji] <= 0) delete inventory[emoji];
            return 100;
        }
        return null;
    }
    const fresh = lots.shift();
    if (!lots.length) {
        delete inventoryLots[emoji];
        delete inventory[emoji];
    } else {
        inventory[emoji] = lots.length;
    }
    return fresh;
}

function syncInventoryFromLots() {
    const next = {};
    Object.entries(inventoryLots).forEach(([emoji, lots]) => {
        if (lots && lots.length) next[emoji] = lots.length;
    });
    // Preserve legacy count-only inventory entries as 100% fresh lots.
    Object.entries(inventory).forEach(([emoji, count]) => {
        if (!FOOD_STATS[emoji] || !count) return;
        if (!inventoryLots[emoji] || inventoryLots[emoji].length === 0) {
            inventoryLots[emoji] = Array(count).fill(100);
            next[emoji] = count;
        }
    });
    inventory = next;
}

function averageNutrition(country) {
    const living = country.family
        .map((_, i) => i)
        .filter(i => country.family[i] !== '💀');
    if (!living.length) return [0, 0, 0];
    const sums = [0, 0, 0];
    living.forEach(i => {
        for (let n = 0; n < 3; n++) sums[n] += country.nutrition[i][n];
    });
    return sums.map(v => v / living.length);
}

function livingCount(country) {
    return country.family.filter(m => m !== '💀').length;
}

function fridgeFoodCount(country) {
    return Object.values(country.fridge || {}).filter(Boolean).length;
}

function countryNeedsFood(country) {
    return Math.max(0, livingCount(country) - fridgeFoodCount(country));
}

function scoreFoodForCountry(emoji, country, deficits) {
    const stats = FOOD_STATS[emoji] || { hunger: 20, nutrition: [0, 0, 0] };
    let score = stats.hunger * 0.35;
    score += (stats.nutrition[0] || 0) * deficits[0] * 0.045;
    score += (stats.nutrition[1] || 0) * deficits[1] * 0.045;
    score += (stats.nutrition[2] || 0) * deficits[2] * 0.045;
    if (country.preferences.includes(emoji)) score += 55;
    // Mild preference for fresher lots when available.
    const lots = inventoryLots[emoji];
    if (lots && lots.length) score += Math.max(...lots) * 0.08;
    return score;
}

function pickBestInventoryFood(country) {
    const avg = averageNutrition(country);
    const deficits = avg.map(v => Math.max(0, 70 - v));
    let best = null;
    let bestScore = -Infinity;
    Object.keys(inventoryLots).forEach(emoji => {
        if (!inventoryLots[emoji] || !inventoryLots[emoji].length) return;
        const score = scoreFoodForCountry(emoji, country, deficits);
        if (score > bestScore) {
            bestScore = score;
            best = emoji;
        }
    });
    // Legacy fallback
    if (!best) {
        Object.keys(inventory).forEach(emoji => {
            if (!(inventory[emoji] > 0)) return;
            const score = scoreFoodForCountry(emoji, country, deficits);
            if (score > bestScore) {
                bestScore = score;
                best = emoji;
            }
        });
    }
    return best;
}

function decayCountryFridge(country) {
    const cooling = activeModifiers.coolingOffline ? 0 : coolingLevel;
    const baseDecay = FRIDGE_COOLING[cooling]?.decay ?? 18;
    const decay = baseDecay + (activeModifiers.extraDecay || 0);
    Object.keys(country.fridge).forEach(slot => {
        const item = normalizeFridgeItem(country.fridge[slot]);
        if (!item) {
            delete country.fridge[slot];
            return;
        }
        item.fresh = Math.max(0, item.fresh - decay);
        if (item.fresh <= 0) {
            delete country.fridge[slot];
        } else {
            country.fridge[slot] = item;
        }
    });
}

function rollDailyEvent() {
    resetDailyModifiers();
    if (day < 2 || Math.random() > 0.55) {
        activeEvent = { id: 'calm', name: '🌤️ Quiet Markets', text: 'No major supply shocks today.' };
        return activeEvent;
    }
    const pool = [];
    DAILY_EVENTS.forEach(ev => {
        for (let i = 0; i < ev.weight; i++) pool.push(ev);
    });
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const text = picked.apply();
    activeEvent = { id: picked.id, name: picked.name, text };
    return activeEvent;
}

function nextCoolingUpgrade() {
    if (coolingLevel >= FRIDGE_COOLING.length - 1) return null;
    return FRIDGE_COOLING[coolingLevel + 1];
}

function buyCoolingUpgrade() {
    const next = nextCoolingUpgrade();
    if (!next) {
        showToast('❄️ Cold chain already maxed out.', '#06b6d4');
        return;
    }
    if (money < next.cost) {
        showToast(`❌ Need $${next.cost} for ${next.name}`, '#ef4444');
        return;
    }
    money -= next.cost;
    coolingLevel++;
    playSound('unlock');
    showToast(`❄️ Upgraded to ${next.label}! Spoil rate improved.`, '#39ff14');
    render();
    persistSave();
}

function stockOneIntoCountry(countryKey, emoji) {
    const country = countries[countryKey];
    if (!country) return false;
    ensureCountryExtras(country);
    let empty = -1;
    for (let i = 0; i < 12; i++) {
        if (!country.fridge[i]) { empty = i; break; }
    }
    if (empty < 0) return false;
    const fresh = takeInventoryLot(emoji);
    if (fresh == null) return false;
    country.fridge[empty] = makeFridgeItem(emoji, fresh);
    return true;
}

function smartAutoStock(limitPerCountry = 12) {
    if (!gameRunning || gamePaused) return 0;
    syncInventoryFromLots();
    if (totalInventoryCount() === 0) {
        showToast('🎒 Inventory empty! Buy food from shops first.', '#f59e0b');
        return 0;
    }
    let stocked = 0;
    // Priority: countries with the largest meal shortfall first.
    const order = Object.entries(countries)
        .map(([key, country]) => ({ key, country, need: countryNeedsFood(country) }))
        .sort((a, b) => b.need - a.need);

    order.forEach(({ key, country, need }) => {
        ensureCountryExtras(country);
        const target = Math.min(12, Math.max(need, 0) + (need > 0 ? 0 : 0));
        // Fill at least the shortfall; if none, lightly buffer empty slots.
        const emptySlots = [];
        for (let i = 0; i < 12; i++) if (!country.fridge[i]) emptySlots.push(i);
        const fillCount = need > 0
            ? Math.min(emptySlots.length, need, limitPerCountry)
            : Math.min(emptySlots.length, Math.ceil(emptySlots.length / 2), limitPerCountry);
        for (let n = 0; n < fillCount; n++) {
            const emoji = pickBestInventoryFood(country);
            if (!emoji) return;
            const slot = emptySlots[n];
            const fresh = takeInventoryLot(emoji);
            if (fresh == null) return;
            country.fridge[slot] = makeFridgeItem(emoji, fresh);
            stocked++;
        }
    });
    return stocked;
}

function feedPreferredStock() {
    if (!gameRunning || gamePaused) return 0;
    syncInventoryFromLots();
    let stocked = 0;
    Object.entries(countries).forEach(([key, country]) => {
        ensureCountryExtras(country);
        const need = countryNeedsFood(country);
        for (let n = 0; n < need; n++) {
            let chosen = country.preferences.find(f => inventoryCount(f) > 0);
            if (!chosen) chosen = pickBestInventoryFood(country);
            if (!chosen) return;
            if (stockOneIntoCountry(key, chosen)) stocked++;
        }
    });
    return stocked;
}

function buyAndStock(emoji) {
    const shop = SHOPS[currentShop];
    if (!shop) return;
    if (currentShop === 'dumpster' && activeModifiers.dumpsterBan) {
        showToast('🧪 Dumpster sealed for inspection today.', '#f59e0b');
        return;
    }
    const price = Math.ceil((FOOD_PRICES[emoji] || 2) * shopPriceMultiplier(currentShop));
    if (money < price) {
        playSound('death');
        showToast(`❌ Not enough funds for ${emoji} ($${price})!`, '#ef4444');
        return;
    }
    // Prefer stocking into the neediest country with an empty slot.
    const target = Object.entries(countries)
        .map(([key, country]) => ({ key, country, need: countryNeedsFood(country) }))
        .filter(row => {
            for (let i = 0; i < 12; i++) if (!row.country.fridge[i]) return true;
            return false;
        })
        .sort((a, b) => b.need - a.need)[0];

    money -= price;
    const fresh = currentShop === 'dumpster' ? 45 + Math.floor(Math.random() * 20)
        : currentShop === 'charity' ? 70 + Math.floor(Math.random() * 20)
        : currentShop === 'pantry' ? 80 + Math.floor(Math.random() * 15)
        : 100;

    if (shop.bulk && currentShop === 'wholesale') {
        // Bulk: pay once, receive 2 items.
        addInventoryLot(emoji, fresh, 2);
        playSound('buy');
        showToast(`📦 Bulk ${emoji} ×2 (-$${price})`, '#39ff14');
        if (target) {
            stockOneIntoCountry(target.key, emoji);
            showToast(`⚡ Auto-placed into ${target.country.name.split(' ')[0]}`, '#06b6d4');
        }
        render();
        persistSave();
        return;
    }

    if (target && quickStockMode) {
        ensureCountryExtras(target.country);
        let slot = -1;
        for (let i = 0; i < 12; i++) if (!target.country.fridge[i]) { slot = i; break; }
        if (slot >= 0) {
            target.country.fridge[slot] = makeFridgeItem(emoji, fresh);
            playSound('buy');
            playSound('stock');
            showToast(`🛒→🧊 ${emoji} into ${target.country.name.split(' ')[0]} (-$${price})`, '#39ff14');
            render();
            persistSave();
            return;
        }
    }

    addInventoryLot(emoji, fresh);
    selectedFood = emoji;
    selectedSlot = null;
    playSound('buy');
    const fStats = FOOD_STATS[emoji];
    showToast(`🛒 Bought ${emoji} ${fStats ? fStats.name : ''} (-$${price})`, '#39ff14');
    if (window.innerWidth <= 900 || document.body.classList.contains('bounded-fridge')) {
        setMobileView('fridges');
        showToast(`👆 Tap a (+) slot to stock ${emoji}`, '#06b6d4');
    }
    render();
    persistSave();
}
