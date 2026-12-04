// The same deterministic meal simulation powers daily processing and the planner.
// It returns new data so previews never consume food or mutate a save.
function simulateFridgeDay(country, foodStats, invincible = false, options = {}) {
    const prefBonus = options.prefBonus || 1;
    const next = {
        ...country,
        fridge: { ...country.fridge },
        family: [...country.family],
        hunger: [...country.hunger],
        sick: Array.isArray(country.sick) ? [...country.sick] : country.family.map(() => false),
        mealReactions: country.family.map(() => null),
        nutrition: country.nutrition.map(row => row.map(n => Math.max(0, n - 15)))
    };
    // Normalize fridge entries to {emoji, fresh}
    Object.keys(next.fridge).forEach(slot => {
        const item = next.fridge[slot];
        if (!item) return;
        if (typeof item === 'string') next.fridge[slot] = { emoji: item, fresh: 100 };
    });
    const foods = Object.entries(next.fridge)
        .filter(([, food]) => food)
        .map(([slot, food]) => ({
            slot,
            emoji: typeof food === 'string' ? food : food.emoji,
            fresh: typeof food === 'string' ? 100 : (Number.isFinite(food.fresh) ? food.fresh : 100)
        }));
    let deaths = 0, preferredFeeds = 0, fed = 0, unfed = 0, spoiledMeals = 0, cured = 0;
    next.family.forEach((member, index) => {
        if (member === '💀') return;
        if (invincible) {
            next.hunger[index] = 100;
            next.nutrition[index] = [100, 100, 100];
            next.sick[index] = false;
            next.mealReactions[index] = null;
            return;
        }
        // Sick members lose extra hunger before eating.
        if (next.sick[index]) {
            next.hunger[index] = Math.max(0, next.hunger[index] - 8);
        }
        if (foods.length) {
            let selected = foods.findIndex(item => country.preferences.includes(item.emoji));
            if (selected >= 0) preferredFeeds++;
            else selected = 0;
            const meal = foods.splice(selected, 1)[0];
            delete next.fridge[meal.slot];
            const stats = foodStats[meal.emoji] || { hunger: 40, nutrition: [10, 10, 10] };
            const freshFactor = Math.max(0.25, meal.fresh / 100);
            const hungerGain = Math.round(stats.hunger * freshFactor);
            next.hunger[index] = Math.min(100, next.hunger[index] + hungerGain);
            next.nutrition[index] = next.nutrition[index].map((n, i) =>
                Math.min(100, n + Math.max(0, Math.round((stats.nutrition[i] || 0) * freshFactor)))
            );
            if (meal.fresh < 30) {
                spoiledMeals++;
                next.sick[index] = true;
                next.hunger[index] = Math.max(5, next.hunger[index] - 12);
            } else if (meal.fresh >= 70 && next.sick[index] && country.preferences.includes(meal.emoji)) {
                next.sick[index] = false;
                cured++;
            } else if (meal.fresh >= 85) {
                next.sick[index] = false;
            }
            fed++;
            next.mealReactions[index] = meal.fresh < 30
                ? { emoji: '🤢', text: 'That meal was spoiled' }
                : (country.preferences.includes(meal.emoji)
                    ? { emoji: '😋', text: 'Loved a favorite meal' }
                    : (meal.fresh >= 70
                        ? { emoji: '😊', text: 'Enjoyed the meal' }
                        : { emoji: '😐', text: 'Ate an older meal' }));
        } else {
            const depleted = next.nutrition[index].filter(n => n <= 0).length;
            const sickExtra = next.sick[index] ? 8 : 0;
            next.hunger[index] = Math.max(0, next.hunger[index] - 20 - depleted * 5 - sickExtra);
            unfed++;
            next.mealReactions[index] = { emoji: '😟', text: 'No meal tonight' };
        }
        if (next.hunger[index] <= 0) {
            next.family[index] = '💀';
            next.sick[index] = false;
            deaths++;
        }
    });
    const alive = next.family.filter(member => member !== '💀').length;
    return {
        country: next,
        deaths,
        preferredFeeds,
        preferredBonusMult: prefBonus,
        fed,
        unfed,
        spoiledMeals,
        cured,
        income: alive ? Math.round(country.budget * (alive / country.familySize) * 0.4) : 0,
        critical: next.family.filter((member, i) => member !== '💀' && next.hunger[i] <= 40).length
    };
}
