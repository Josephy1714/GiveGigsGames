// ---- state.js ----
// Fridge Simulator - Full Game Engine
// Manage fridges across countries, feed families, balance nutrition

// ===== STARFIELD BACKGROUND =====
(function initStarfield() {
    const canvas = document.getElementById('TEMPLATE-4weird-starfield');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let stars = [];
    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        stars = [];
        const count = Math.floor((canvas.width * canvas.height) / 4000);
        for (let i = 0; i < count; i++) {
            stars.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                size: Math.random() * 2 + 0.5,
                opacity: Math.random() * 0.8 + 0.2,
                twinkleSpeed: Math.random() * 0.02 + 0.01,
                twinklePhase: Math.random() * Math.PI * 2
            });
        }
    }
    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        stars.forEach(s => {
            s.twinklePhase += s.twinkleSpeed;
            const alpha = s.opacity * (Math.sin(s.twinklePhase) * 0.3 + 0.7);
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255,255,255,${alpha})`;
            ctx.fill();
        });
        const g = ctx.createRadialGradient(canvas.width*0.3, canvas.height*0.3, 0, canvas.width*0.3, canvas.height*0.3, canvas.width*0.6);
        g.addColorStop(0, 'rgba(139,92,246,0.08)');
        g.addColorStop(0.5, 'rgba(16,185,129,0.05)');
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        requestAnimationFrame(draw);
    }
    window.addEventListener('resize', resize, { passive: true });
    resize();
    draw();
})();

// Food categorizations are defined directly in FOOD_STATS

const HUMAN_EMOJIS = [
    '👶', '🧒', '👦', '👧', '🧑', '👨', '👩', '🧓', '👴', '👵',
    '👨‍🦰', '👩‍🦰', '👨‍🦱', '👩‍🦱', '👨‍🦲', '👩‍🦲', '👨‍🦳', '👩‍🦳',
    '👨🏻', '👩🏻', '👨🏼', '👩🏼', '👨🏽', '👩🏽', '👨🏾', '👩🏾', '👨🏿', '👩🏿',
    '👮', '👨‍🌾', '👩‍🍳', '👨‍⚕️', '👩‍⚕️', '🧑‍🏫', '👷', '👨‍💻', '👩‍💻', '🕵️',
    '🧕', '👳', '🧔', '👲', '🙍', '🙎', '🤰', '🤱', '🧑‍🤝‍🧑', '👨‍👩‍👧‍👦'
];

const COUNTRIES = {
    usa: {
        name: 'USA 🇺🇸',
        familySize: 4,
        budget: 300,
        preferences: ['🍔', '🍕', '🌭', '🍟', '🍩'],
        unlockDay: 1
    },
    japan: {
        name: 'Japan 🇯🇵',
        familySize: 3,
        budget: 250,
        preferences: ['🍣', '🍜', '🍚', '🍡', '🍱'],
        unlockDay: 3
    },
    india: {
        name: 'India 🇮🇳',
        familySize: 5,
        budget: 200,
        preferences: ['🍛', '🫓', '🥟', '🫘', '🍵'],
        unlockDay: 5
    },
    mexico: {
        name: 'Mexico 🇲🇽',
        familySize: 4,
        budget: 280,
        preferences: ['🌮', '🌯', '🫔', '🌶️', '🥑'],
        unlockDay: 7
    },
    italy: {
        name: 'Italy 🇮🇹',
        familySize: 3,
        budget: 320,
        preferences: ['🍝', '🍕', '🧀', '🍷', '🫒'],
        unlockDay: 9
    }
};

const SHOPS = {
    grocery: { name: '🏪 Grocery Store', multiplier: 1.0, stock: 'all', reliability: 1.0 },
    pantry: { name: '🥫 Food Pantry', multiplier: 0.5, stock: 'random', reliability: 0.7 },
    charity: { name: '🎗️ Charity', multiplier: 0.0, stock: 'random', reliability: 0.4 },
    dumpster: { name: '🗑️ Dumpster', multiplier: 0.0, stock: 'random', reliability: 0.3, spoilage: 0.5 },
    wholesale: { name: '📦 Wholesaler', multiplier: 0.7, stock: 'all', reliability: 0.8, bulk: true }
};

const FOOD_PRICES = {
    '🍗': 3, '🥩': 4, '🍖': 3.5, '🐟': 5, '🥚': 2, '🫘': 1.5, '🧀': 3, '🥜': 2,
    '🍞': 2, '🍚': 1.5, '🍝': 2, '🥔': 1, '🌽': 1.5, '🥖': 2.5, '🥯': 2,
    '🍎': 1, '🍌': 0.8, '🍇': 2, '🍓': 2.5, '🍊': 1.2, '🍉': 3, '🍑': 1.5,
    '🥦': 1.5, '🥕': 1, '🥬': 1.5, '🍅': 1.2, '🥒': 1, '🧅': 0.8, '🧄': 0.5,
    '🥛': 2, '🧈': 3, '🥥': 2, '🫒': 4, '🥑': 1.5,
    // DS-FRIDGE-01: full emoji pantry, appended inline (existing lines untouched).
    '🍈': 3, '🍋': 1, '🍍': 2.5, '🥭': 2, '🍏': 1, '🍐': 1.2,
    '🍒': 2.5, '🫐': 3, '🥝': 1.5, '🍄': 1.5, '🍆': 1.5, '🌶': 1,
    '🌶️': 1, '🫑': 1.2, '🌰': 2, '🫚': 1.5, '🫛': 1.2, '🫜': 1,
    '🥐': 2.5, '🫓': 2, '🥨': 2, '🥞': 3, '🧇': 3, '🥓': 3.5,
    '🍔': 5, '🍟': 2.5, '🍕': 4, '🌭': 3.5, '🥪': 3.5, '🌮': 3.5,
    '🌯': 4.5, '🫔': 3, '🥙': 4, '🧆': 3, '🍳': 2.5, '🥘': 6,
    '🍲': 5, '🫕': 5, '🥣': 3, '🥗': 3.5, '🍿': 2, '🧂': 0.5,
    '🥫': 2, '🍱': 6, '🍘': 1.5, '🍙': 2, '🍛': 4, '🍜': 4.5,
    '🍠': 2, '🍢': 3.5, '🍣': 5, '🍤': 4, '🍥': 3, '🥮': 3.5,
    '🍡': 2.5, '🥟': 3, '🥠': 1.5, '🥡': 4.5, '🦀': 6, '🦞': 8,
    '🦐': 5, '🦑': 5, '🦪': 4, '🍦': 2.5, '🍧': 2, '🍨': 3,
    '🍩': 2.5, '🍪': 2, '🎂': 8, '🍰': 4, '🧁': 3, '🥧': 3.5,
    '🍫': 2.5, '🍬': 1.5, '🍭': 1.5, '🍮': 3, '🍯': 3, '🍼': 2,
    '☕': 2, '🫖': 3, '🍵': 1.5, '🍶': 4, '🍾': 10, '🍷': 5,
    '🍸': 5, '🍹': 4.5, '🍺': 3.5, '🍻': 6, '🥂': 7, '🥃': 5,
    '🥤': 2, '🧋': 3.5, '🧃': 1.5, '🧉': 2.5,
    '🐙': 5, '🫙': 2.5, '🐡': 7, '🧊': 0.5
};

// ASCII-safe aliases: bare vs VS16 pepper and bare vs ZWJ mushroom are one food.
FOOD_PRICES['\u{1F336}'] = FOOD_PRICES['\u{1F336}\uFE0F'] || FOOD_PRICES['\u{1F336}'] || 1;

FOOD_PRICES['\u{1F336}\uFE0F'] = FOOD_PRICES['\u{1F336}'];

FOOD_PRICES['\u{1F344}\u200D'] = FOOD_PRICES['\u{1F344}'];

const CATEGORY_COLORS = ['#ef4444', '#f59e0b', '#10b981'];

const CATEGORY_LABELS = ['Pro', 'Carb', 'Vit'];

const FOOD_STATS = {
    // Proteins
    '🍗': { name: 'Chicken', hunger: 50, nutrition: [50, 0, 0] },
    '🥩': { name: 'Steak', hunger: 70, nutrition: [60, 0, 0] },
    '🍖': { name: 'Ribs', hunger: 60, nutrition: [50, 0, 0] },
    '🐟': { name: 'Fish', hunger: 45, nutrition: [50, 0, 0] },
    '🥚': { name: 'Egg', hunger: 30, nutrition: [30, 0, 0] },
    '🫘': { name: 'Beans', hunger: 40, nutrition: [30, 20, 0] },
    '🧀': { name: 'Cheese', hunger: 35, nutrition: [40, 0, 0] },
    '🥜': { name: 'Peanuts', hunger: 25, nutrition: [25, 10, 0] },

    // Carbs
    '🍞': { name: 'Bread', hunger: 40, nutrition: [10, 50, 0] },
    '🍚': { name: 'Rice', hunger: 35, nutrition: [0, 50, 0] },
    '🍝': { name: 'Pasta', hunger: 55, nutrition: [10, 60, 0] },
    '🥔': { name: 'Potato', hunger: 40, nutrition: [0, 30, 15] },
    '🌽': { name: 'Corn', hunger: 30, nutrition: [0, 30, 15] },
    '🥖': { name: 'Baguette', hunger: 45, nutrition: [10, 50, 0] },
    '🥯': { name: 'Bagel', hunger: 40, nutrition: [10, 50, 0] },

    // Fruits
    '🍎': { name: 'Apple', hunger: 20, nutrition: [0, 10, 40] },
    '🍌': { name: 'Banana', hunger: 30, nutrition: [0, 20, 40] },
    '🍇': { name: 'Grapes', hunger: 20, nutrition: [0, 10, 40] },
    '🍓': { name: 'Strawberry', hunger: 15, nutrition: [0, 5, 40] },
    '🍊': { name: 'Orange', hunger: 20, nutrition: [0, 5, 45] },
    '🍉': { name: 'Watermelon', hunger: 25, nutrition: [0, 5, 30] },
    '🍑': { name: 'Peach', hunger: 20, nutrition: [0, 10, 40] },

    // Vegetables
    '🥦': { name: 'Broccoli', hunger: 20, nutrition: [10, 0, 45] },
    '🥕': { name: 'Carrot', hunger: 15, nutrition: [0, 10, 40] },
    '🥬': { name: 'Lettuce', hunger: 10, nutrition: [0, 0, 30] },
    '🍅': { name: 'Tomato', hunger: 15, nutrition: [0, 5, 35] },
    '🥒': { name: 'Cucumber', hunger: 10, nutrition: [0, 0, 30] },
    '🧅': { name: 'Onion', hunger: 10, nutrition: [0, 5, 25] },
    '🧄': { name: 'Garlic', hunger: 5, nutrition: [0, 0, 20] },

    // Dairy / Fats
    '🥛': { name: 'Milk', hunger: 25, nutrition: [20, 0, 30] },
    '🧈': { name: 'Butter', hunger: 20, nutrition: [15, 0, 15] },
    '🥥': { name: 'Coconut', hunger: 30, nutrition: [10, 10, 30] },
    '🫒': { name: 'Olive', hunger: 15, nutrition: [0, 0, 30] },
    '🥑': { name: 'Avocado', hunger: 25, nutrition: [10, 0, 40] },

    // DS-FRIDGE-01: full emoji pantry, appended inline (existing lines untouched).
    // Fruits
    '🍈': { name: 'Melon', hunger: 30, nutrition: [0, 10, 40] },
    '🍋': { name: 'Lemon', hunger: 10, nutrition: [0, 0, 35] },
    '🍍': { name: 'Pineapple', hunger: 25, nutrition: [0, 10, 40] },
    '🥭': { name: 'Mango', hunger: 25, nutrition: [0, 10, 40] },
    '🍏': { name: 'Green Apple', hunger: 20, nutrition: [0, 10, 40] },
    '🍐': { name: 'Pear', hunger: 20, nutrition: [0, 10, 40] },
    '🍒': { name: 'Cherries', hunger: 15, nutrition: [0, 5, 40] },
    '🫐': { name: 'Blueberries', hunger: 15, nutrition: [0, 5, 45] },
    '🥝': { name: 'Kiwi', hunger: 15, nutrition: [0, 5, 40] },
    // Vegetables / fungi / legumes
    '🍄': { name: 'Mushroom', hunger: 15, nutrition: [5, 0, 30] },
    '🍆': { name: 'Eggplant', hunger: 15, nutrition: [0, 5, 30] },
    '🌶': { name: 'Hot Pepper', hunger: 10, nutrition: [0, 0, 35] },
    '🌶️': { name: 'Hot Pepper', hunger: 10, nutrition: [0, 0, 35] },
    '🫑': { name: 'Bell Pepper', hunger: 15, nutrition: [0, 5, 35] },
    '🌰': { name: 'Chestnut', hunger: 20, nutrition: [5, 20, 10] },
    '🫚': { name: 'Ginger', hunger: 5, nutrition: [0, 0, 25] },
    '🫛': { name: 'Pea Pod', hunger: 15, nutrition: [5, 10, 25] },
    '🫜': { name: 'Root Vegetable', hunger: 25, nutrition: [0, 20, 20] },
    // Bakery
    '🥐': { name: 'Croissant', hunger: 40, nutrition: [10, 45, 0] },
    '🫓': { name: 'Flatbread', hunger: 40, nutrition: [10, 50, 0] },
    '🥨': { name: 'Pretzel', hunger: 30, nutrition: [5, 40, 0] },
    '🥞': { name: 'Pancakes', hunger: 50, nutrition: [10, 55, 0] },
    '🧇': { name: 'Waffle', hunger: 50, nutrition: [10, 55, 0] },
    // Meats / fast food
    '🥓': { name: 'Bacon', hunger: 45, nutrition: [45, 0, 0] },
    '🍔': { name: 'Hamburger', hunger: 70, nutrition: [30, 40, 0] },
    '🍟': { name: 'Fries', hunger: 45, nutrition: [5, 50, 0] },
    '🍕': { name: 'Pizza', hunger: 65, nutrition: [20, 45, 0] },
    '🌭': { name: 'Hot Dog', hunger: 55, nutrition: [25, 40, 0] },
    '🥪': { name: 'Sandwich', hunger: 55, nutrition: [25, 40, 5] },
    '🌮': { name: 'Taco', hunger: 55, nutrition: [25, 35, 10] },
    '🌯': { name: 'Burrito', hunger: 65, nutrition: [25, 45, 5] },
    '🫔': { name: 'Tamale', hunger: 50, nutrition: [15, 45, 5] },
    '🥙': { name: 'Stuffed Flatbread', hunger: 55, nutrition: [20, 40, 10] },
    '🧆': { name: 'Falafel', hunger: 40, nutrition: [20, 30, 10] },
    // Cooked dishes / pantry
    '🍳': { name: 'Fried Egg', hunger: 35, nutrition: [30, 0, 5] },
    '🥘': { name: 'Paella', hunger: 70, nutrition: [30, 40, 10] },
    '🍲': { name: 'Stew Pot', hunger: 65, nutrition: [30, 30, 15] },
    '🫕': { name: 'Fondue', hunger: 50, nutrition: [35, 20, 5] },
    '🥣': { name: 'Soup Bowl', hunger: 40, nutrition: [15, 25, 15] },
    '🥗': { name: 'Green Salad', hunger: 25, nutrition: [5, 5, 50] },
    '🍿': { name: 'Popcorn', hunger: 25, nutrition: [5, 35, 0] },
    '🧂': { name: 'Salt', hunger: 5, nutrition: [0, 0, 5] },
    '🥫': { name: 'Canned Food', hunger: 40, nutrition: [20, 25, 10] },
    '🍱': { name: 'Bento Box', hunger: 70, nutrition: [30, 35, 20] },
    '🍘': { name: 'Rice Cracker', hunger: 20, nutrition: [0, 30, 5] },
    '🍙': { name: 'Rice Ball', hunger: 35, nutrition: [5, 45, 0] },
    '🍛': { name: 'Curry Rice', hunger: 60, nutrition: [15, 50, 10] },
    '🍜': { name: 'Ramen', hunger: 60, nutrition: [20, 45, 10] },
    '🍠': { name: 'Sweet Potato', hunger: 40, nutrition: [0, 30, 25] },
    '🍢': { name: 'Oden Skewers', hunger: 45, nutrition: [30, 15, 10] },
    '🍣': { name: 'Sushi', hunger: 50, nutrition: [35, 25, 10] },
    '🍤': { name: 'Fried Shrimp', hunger: 45, nutrition: [35, 20, 5] },
    '🍥': { name: 'Fish Cake', hunger: 35, nutrition: [30, 20, 5] },
    '🥮': { name: 'Moon Cake', hunger: 40, nutrition: [10, 45, 5] },
    '🍡': { name: 'Dango', hunger: 30, nutrition: [5, 40, 5] },
    '🥟': { name: 'Dumpling', hunger: 45, nutrition: [20, 35, 5] },
    '🥠': { name: 'Fortune Cookie', hunger: 20, nutrition: [5, 30, 0] },
    '🥡': { name: 'Takeout Box', hunger: 60, nutrition: [25, 40, 10] },
    // Seafood
    '🦀': { name: 'Crab', hunger: 55, nutrition: [50, 0, 10] },
    '🦞': { name: 'Lobster', hunger: 60, nutrition: [55, 0, 10] },
    '🦐': { name: 'Shrimp', hunger: 45, nutrition: [45, 5, 5] },
    '🦑': { name: 'Squid', hunger: 45, nutrition: [45, 5, 5] },
    '🦪': { name: 'Oyster', hunger: 30, nutrition: [35, 5, 15] },
    // Sweets
    '🍦': { name: 'Soft Ice Cream', hunger: 30, nutrition: [5, 35, 5] },
    '🍧': { name: 'Shaved Ice', hunger: 20, nutrition: [0, 25, 10] },
    '🍨': { name: 'Ice Cream', hunger: 35, nutrition: [5, 40, 5] },
    '🍩': { name: 'Doughnut', hunger: 40, nutrition: [5, 50, 0] },
    '🍪': { name: 'Cookie', hunger: 30, nutrition: [5, 40, 0] },
    '🎂': { name: 'Birthday Cake', hunger: 70, nutrition: [10, 60, 5] },
    '🍰': { name: 'Shortcake', hunger: 45, nutrition: [5, 50, 5] },
    '🧁': { name: 'Cupcake', hunger: 40, nutrition: [5, 50, 0] },
    '🥧': { name: 'Pie', hunger: 50, nutrition: [5, 50, 5] },
    '🍫': { name: 'Chocolate', hunger: 35, nutrition: [5, 40, 10] },
    '🍬': { name: 'Candy', hunger: 20, nutrition: [0, 35, 0] },
    '🍭': { name: 'Lollipop', hunger: 20, nutrition: [0, 35, 0] },
    '🍮': { name: 'Custard', hunger: 35, nutrition: [10, 35, 10] },
    '🍯': { name: 'Honey', hunger: 30, nutrition: [0, 40, 5] },
    // Drinks
    '🍼': { name: 'Baby Bottle', hunger: 25, nutrition: [15, 15, 15] },
    '☕': { name: 'Coffee', hunger: 10, nutrition: [0, 5, 5] },
    '🫖': { name: 'Teapot', hunger: 10, nutrition: [0, 0, 20] },
    '🍵': { name: 'Tea', hunger: 10, nutrition: [0, 0, 25] },
    '🍶': { name: 'Sake', hunger: 10, nutrition: [0, 10, 0] },
    '🍾': { name: 'Champagne', hunger: 10, nutrition: [0, 10, 5] },
    '🍷': { name: 'Wine', hunger: 10, nutrition: [0, 5, 10] },
    '🍸': { name: 'Cocktail', hunger: 15, nutrition: [0, 15, 5] },
    '🍹': { name: 'Tropical Drink', hunger: 20, nutrition: [0, 20, 15] },
    '🍺': { name: 'Beer', hunger: 15, nutrition: [0, 15, 0] },
    '🍻': { name: 'Beers', hunger: 25, nutrition: [0, 25, 0] },
    '🥂': { name: 'Champagne Toast', hunger: 15, nutrition: [0, 15, 5] },
    '🥃': { name: 'Whisky', hunger: 10, nutrition: [0, 5, 0] },
    '🥤': { name: 'Soda Cup', hunger: 15, nutrition: [0, 30, 0] },
    '🧋': { name: 'Bubble Tea', hunger: 25, nutrition: [5, 35, 5] },
    '🧃': { name: 'Juice Box', hunger: 15, nutrition: [0, 20, 20] },
    '🧉': { name: 'Mate', hunger: 10, nutrition: [0, 0, 20] },
    // DS-FRIDGE-01: verifier-catalog extras (verify-fridge.mjs inline list).
    '🐙': { name: 'Octopus', hunger: 50, nutrition: [50, 0, 10] },
    '🫙': { name: 'Preserves Jar', hunger: 30, nutrition: [5, 20, 20] },
    '🐡': { name: 'Blowfish', hunger: 55, nutrition: [50, 0, 15] },
    '🧊': { name: 'Ice', hunger: 5, nutrition: [0, 0, 5] }
};

// ASCII-safe aliases: bare vs VS16 pepper and bare vs ZWJ mushroom are one food.
FOOD_STATS['\u{1F336}'] = FOOD_STATS['\u{1F336}\uFE0F'] || FOOD_STATS['\u{1F336}'];

FOOD_STATS['\u{1F336}\uFE0F'] = FOOD_STATS['\u{1F336}'];

FOOD_STATS['\u{1F344}\u200D'] = FOOD_STATS['\u{1F344}'];

let gameRunning = false;

let gamePaused = false;

let day = 1;

let money = 1000;

let deaths = 0;

let maxCombo = 0;

let feedStreak = 0;

let lastTime = 0;

// DS-FRIDGE-01: localStorage autosave slot (server/cloud panel reads via FridgeCloudSave).
const FRIDGE_SAVE_KEY = 'fridge-sim-save';

let inventory = {};

let inventoryLots = {};

let countries = {};

let currentShop = 'grocery';

let selectedFood = null;

let selectedSlot = null;
 // { countryKey, slot } — picked-up fridge item for tap-to-move
let shopStocks = {};

let mobileView = 'fridges';

let shelfIndex = 0;

let coolingLevel = 0;

let endlessMode = false;

let campaignWon = false;

let quickStockMode = true;

let showMealReactions = true;

let shopNutrientFilter = 'all'; // all | pro | carb | vit | prefer

let activeEvent = null;

let activeModifiers = {
    extraDecay: 0,
    prefBonus: 1,
    priceMult: {},
    coolingOffline: false,
    extraCharity: 0,
    dumpsterBan: false,
    inflation: 1
};

// Cloud-save hooks for the v2 panel (DS-FRIDGE-02 mounts): serialize() hands the
// panel plain JSON, load(data) resumes it. No network calls from this bundle.
window.FridgeCloudSave = {
    serialize() { return collectSaveData(); },
    load(data) {
        const ok = restoreSaveData(data);
        if (!ok) return false;
        gameRunning = true;
        gamePaused = false;
        selectedFood = null;
        generateShopStocks();
        document.getElementById('startScreen').classList.add('hidden');
        document.getElementById('gameOverScreen').classList.add('hidden');
        document.getElementById('victoryScreen').classList.add('hidden');
        render();
        persistSave();
        return true;
    }
};

let audioCtx = null;

let soundMuted = false;

window.addEventListener('pointerdown', () => { if (!soundMuted) initAudio(); }, { once: true });

window.addEventListener('message', (e) => {
    if (e.data && e.data.type === 'SET_GAME_SPEED') {
        const spd = parseFloat(e.data.speed);
        if (!isNaN(spd) && spd > 0) window.gameSpeedMultiplier = spd;
    }
});

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('btnStart').addEventListener('click', startGame);
    document.getElementById('btnNextDay').addEventListener('click', nextDay);
    document.getElementById('btnRestart').addEventListener('click', startGame);
    document.getElementById('btnPlayAgain').addEventListener('click', startGame);

    const soundBtn = document.getElementById('btnSoundToggle');
    if (soundBtn) {
        soundBtn.addEventListener('click', toggleSound);
    }

    const quickStockBtn = document.getElementById('btnQuickStock');
    if (quickStockBtn) {
        quickStockBtn.addEventListener('click', autoStockFridges);
    }

    const pauseBtn = document.getElementById('btnPause');
    if (pauseBtn) {
        pauseBtn.addEventListener('click', togglePause);
    }

    const mealReactionsToggle = document.getElementById('showMealReactions');
    if (mealReactionsToggle) {
        mealReactionsToggle.checked = showMealReactions;
        mealReactionsToggle.addEventListener('change', () => {
            showMealReactions = mealReactionsToggle.checked;
            persistSave();
            render();
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.repeat || e.target.closest?.('button,input,select,textarea,[role="button"]')) return;
        if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
            if (gameRunning) togglePause();
        }
        if (e.key === 'm' || e.key === 'M') {
            toggleSound();
        }
        // Next Day keyboard shortcuts
        if ((e.key === ' ' || e.key === 'n' || e.key === 'N') && gameRunning && !gamePaused) {
            if (e.key === ' ') e.preventDefault();
            nextDay();
        }
        if (!gameRunning || gamePaused) return;
        if (e.key === 'q' || e.key === 'Q') {
            autoStockFridges();
        }
        if (e.key === 'e' || e.key === 'E') {
            runFeedPreferred();
        }
        if (e.key === 'u' || e.key === 'U') {
            buyCoolingUpgrade();
        }
        if (e.key === 'b' || e.key === 'B') {
            quickStockMode = !quickStockMode;
            showToast(quickStockMode ? '⚡ Quick-Stock ON — buys place into neediest fridge' : '🎒 Quick-Stock OFF — buys go to inventory', '#06b6d4');
            render();
        }
        if (/^[1-5]$/.test(e.key)) {
            const idx = Number(e.key) - 1;
            if (mobileView === 'shop' || mobileView === 'inventory') {
                const shopKeys = Object.keys(SHOPS);
                if (shopKeys[idx]) {
                    currentShop = shopKeys[idx];
                    document.querySelectorAll('.shop-tab').forEach(t => {
                        t.classList.toggle('active', t.dataset.source === currentShop);
                    });
                    setMobileView('shop');
                    render();
                }
            } else {
                const keys = Object.keys(countries);
                if (keys[idx]) {
                    shelfIndex = idx;
                    if (typeof fridgePages !== 'undefined' && fridgePages.get('countriesContainer')) {
                        fridgePages.get('countriesContainer').page = idx;
                    }
                    setMobileView('fridges');
                    render();
                }
            }
        }
    });

    const feedPrefBtn = document.getElementById('btnFeedPreferred');
    if (feedPrefBtn) feedPrefBtn.addEventListener('click', runFeedPreferred);

    const upgradeBtn = document.getElementById('btnCoolingUpgrade');
    if (upgradeBtn) upgradeBtn.addEventListener('click', buyCoolingUpgrade);

    const endlessBtn = document.getElementById('btnEndless');
    if (endlessBtn) endlessBtn.addEventListener('click', continueEndless);

    const quickToggle = document.getElementById('btnQuickMode');
    if (quickToggle) {
        quickToggle.addEventListener('click', () => {
            quickStockMode = !quickStockMode;
            showToast(quickStockMode ? '⚡ Quick-Stock ON' : '🎒 Quick-Stock OFF', '#06b6d4');
            render();
        });
    }

    document.querySelectorAll('.shop-tab').forEach(tab => {
        tab.addEventListener('click', (e) => {
            document.querySelectorAll('.shop-tab').forEach(t => t.classList.remove('active'));
            e.target.classList.add('active');
            currentShop = e.target.dataset.source;
            if (gameRunning) render();
        });
    });

    initMobileControls();

    // DS-FRIDGE-01: autoload — resume the autosave on start (fresh start screen if none).
    try {
        const raw = localStorage.getItem(FRIDGE_SAVE_KEY);
        if (raw && window.FridgeCloudSave.load(JSON.parse(raw))) {
            showToast('💾 Save resumed — welcome back, chef!', '#00f2fe');
        }
    } catch (e) { /* no usable save — stay on the start screen */ }
});

// ===== DEVELOPER DEBUGGING API =====
window.gameDebug = {
    name: "Fridge Simulator",
    getScore: () => money,
    setScore: (m) => { money = m; render(); },
    getHealth: () => deaths,
    setHealth: (d) => { deaths = d; render(); },
    win: () => {
        day = 30;
        Object.values(countries).forEach(c => {
            c.family = c.family.map(() => HUMAN_EMOJIS[0]);
            c.hunger = c.hunger.map(() => 100);
            c.nutrition = c.nutrition.map(() => [100, 100, 100]);
        });
        nextDay();
    },
    lose: () => {
        Object.values(countries).forEach(c => {
            c.family = c.family.map(() => '💀');
            c.hunger = c.hunger.map(() => 0);
        });
        nextDay();
    },
    godMode: false,
    toggleGodMode: function() {
        this.godMode = !this.godMode;
        return this.godMode;
    }
};

// ---- audio.js ----


function initAudio() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return null;
    try {
        if (!audioCtx) audioCtx = new Audio();
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    } catch {
        // Audio is optional for gameplay.
    }
    return audioCtx;
}

function toggleSound() {
    soundMuted = !soundMuted;
    const btn = document.getElementById('btnSoundToggle');
    if (btn) {
        btn.textContent = soundMuted ? '🔇 Sound: OFF' : '🔊 Sound: ON';
        btn.style.color = soundMuted ? '#ef4444' : '#10b981';
    }
}

function playSound(type) {
    if (soundMuted) return;
    try {
        const ctx = initAudio();
        if (!ctx) return;
        const now = ctx.currentTime;
        
        switch(type) {
            case 'buy': {
                const o1 = ctx.createOscillator();
                const g1 = ctx.createGain();
                o1.connect(g1); g1.connect(ctx.destination);
                o1.type = 'sine';
                o1.frequency.setValueAtTime(880, now);
                o1.frequency.setValueAtTime(1320, now + 0.08);
                g1.gain.setValueAtTime(0.18, now);
                g1.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
                o1.start(now); o1.stop(now + 0.25);
                break;
            }
            case 'stock': {
                const o = ctx.createOscillator();
                const g = ctx.createGain();
                o.connect(g); g.connect(ctx.destination);
                o.type = 'triangle';
                o.frequency.setValueAtTime(220, now);
                o.frequency.exponentialRampToValueAtTime(60, now + 0.12);
                g.gain.setValueAtTime(0.2, now);
                g.gain.exponentialRampToValueAtTime(0.01, now + 0.14);
                o.start(now); o.stop(now + 0.14);
                break;
            }
            case 'feed': {
                const o = ctx.createOscillator();
                const g = ctx.createGain();
                o.connect(g); g.connect(ctx.destination);
                o.type = 'triangle';
                o.frequency.setValueAtTime(300, now);
                o.frequency.linearRampToValueAtTime(450, now + 0.06);
                o.frequency.linearRampToValueAtTime(320, now + 0.12);
                g.gain.setValueAtTime(0.15, now);
                g.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
                o.start(now); o.stop(now + 0.15);
                break;
            }
            case 'autofeed': {
                [440, 554.37, 659.25, 880].forEach((freq, i) => {
                    const o = ctx.createOscillator();
                    const g = ctx.createGain();
                    o.connect(g); g.connect(ctx.destination);
                    o.type = 'sine';
                    o.frequency.setValueAtTime(freq, now + i * 0.05);
                    g.gain.setValueAtTime(0.12, now + i * 0.05);
                    g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.18);
                    o.start(now + i * 0.05); o.stop(now + i * 0.05 + 0.18);
                });
                break;
            }
            case 'nextday': {
                [261.63, 329.63, 392.00, 523.25].forEach((f, idx) => {
                    const o = ctx.createOscillator();
                    const g = ctx.createGain();
                    o.connect(g); g.connect(ctx.destination);
                    o.type = 'sine';
                    o.frequency.setValueAtTime(f, now + idx * 0.04);
                    g.gain.setValueAtTime(0.12, now + idx * 0.04);
                    g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.4);
                    o.start(now + idx * 0.04); o.stop(now + idx * 0.04 + 0.4);
                });
                break;
            }
            case 'unlock': {
                [523.25, 659.25, 783.99, 1046.50].forEach((f, idx) => {
                    const o = ctx.createOscillator();
                    const g = ctx.createGain();
                    o.connect(g); g.connect(ctx.destination);
                    o.type = 'triangle';
                    o.frequency.setValueAtTime(f, now + idx * 0.08);
                    g.gain.setValueAtTime(0.18, now + idx * 0.08);
                    g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.35);
                    o.start(now + idx * 0.08); o.stop(now + idx * 0.08 + 0.35);
                });
                break;
            }
            case 'death': {
                const o = ctx.createOscillator();
                const g = ctx.createGain();
                o.connect(g); g.connect(ctx.destination);
                o.type = 'sawtooth';
                o.frequency.setValueAtTime(160, now);
                o.frequency.exponentialRampToValueAtTime(45, now + 0.6);
                g.gain.setValueAtTime(0.25, now);
                g.gain.exponentialRampToValueAtTime(0.01, now + 0.7);
                o.start(now); o.stop(now + 0.7);
                break;
            }
            case 'victory': {
                [523.25, 659.25, 783.99, 1046.50, 1318.51].forEach((f, idx) => {
                    const o = ctx.createOscillator();
                    const g = ctx.createGain();
                    o.connect(g); g.connect(ctx.destination);
                    o.type = 'sine';
                    o.frequency.setValueAtTime(f, now + idx * 0.09);
                    g.gain.setValueAtTime(0.16, now + idx * 0.09);
                    g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.45);
                    o.start(now + idx * 0.09); o.stop(now + idx * 0.09 + 0.45);
                });
                break;
            }
        }
    } catch(e) {}
}

// ---- systems.js ----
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

// ---- meal-model.js ----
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

// ---- session.js ----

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

// ---- economy.js ----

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

// ---- persistence.js ----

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

// ---- controls.js ----


function showToast(message, color = '#00f2fe') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'game-toast';
    toast.style.borderColor = color;
    toast.style.boxShadow = `0 0 15px ${color}40`;
    // Text-only: toast strings are plain text + emoji; innerHTML here would
    // execute any markup a future caller interpolates.
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('fade-out');
        setTimeout(() => toast.remove(), 400);
    }, 2400);
}

// ===== Mobile playable: Tap-to-stock shelves + swipeable family ledger =====
function isMobileLayout() {
    return true;
}

function setMobileView(view) {
    mobileView = view;
    document.querySelectorAll('.game-content .panel').forEach(p => {
        p.classList.toggle('active-view', p.dataset.mobileView === view);
    });
    document.querySelectorAll('#mobileTabbar .mtab').forEach(b => {
        b.classList.toggle('active', b.dataset.view === view);
    });
    if (view === 'fridges') requestAnimationFrame(scrollToShelf);
}

function updateShelfChrome() {
    const keys = Object.keys(countries);
    const dots = document.getElementById('shelfDots');
    const counter = document.getElementById('shelfCounter');
    if (counter) counter.textContent = `${keys.length ? Math.min(shelfIndex + 1, keys.length) : 0} / ${keys.length}`;
    if (!dots) return;
    dots.innerHTML = '';
    keys.forEach((_, i) => {
        const d = document.createElement('span');
        d.className = 'dot' + (i === shelfIndex ? ' on' : '');
        d.addEventListener('click', () => { shelfIndex = i; scrollToShelf(); updateShelfChrome(); });
        dots.appendChild(d);
    });
}

function scrollToShelf() {
    if (document.body.classList.contains('bounded-fridge')) return;
    const wrap = document.getElementById('countriesContainer');
    if (!wrap || !isMobileLayout()) return;
    const card = wrap.querySelector('.country-fridge');
    if (!card) return;
    const w = card.offsetWidth + 12;
    wrap.scrollTo({ left: shelfIndex * w, behavior: 'smooth' });
}

function initMobileControls() {
    // Tab bar
    document.querySelectorAll('#mobileTabbar .mtab').forEach(btn => {
        btn.addEventListener('click', () => setMobileView(btn.dataset.view));
    });
    // Desktop: show all panels; mobile: show active view only
    const applyLayout = () => {
        if (isMobileLayout()) {
            setMobileView(mobileView);
        } else {
            document.querySelectorAll('.game-content .panel').forEach(p => p.classList.add('active-view'));
        }
    };
    window.addEventListener('resize', applyLayout, { passive: true });
    applyLayout();

    // Swipe between shelves: track horizontal swipe on the carousel
    const wrap = document.getElementById('countriesContainer');
    if (wrap) {
        let startX = 0, startL = 0, swiping = false;
        wrap.addEventListener('touchstart', e => {
            if (e.touches.length !== 1) return;
            startX = e.touches[0].clientX; startL = wrap.scrollLeft; swiping = true;
        }, { passive: true });
        wrap.addEventListener('touchend', () => {
            if (!swiping) return;
            swiping = false;
            const card = wrap.querySelector('.country-fridge');
            const w = card ? card.offsetWidth + 12 : wrap.clientWidth * 0.88;
            shelfIndex = Math.max(0, Math.min(Object.keys(countries).length - 1,
                Math.round(wrap.scrollLeft / w)));
            updateShelfChrome();
        }, { passive: true });
        wrap.addEventListener('scroll', () => {
            const card = wrap.querySelector('.country-fridge');
            if (!card) return;
            const w = card.offsetWidth + 12;
            const i = Math.round(wrap.scrollLeft / w);
            if (i !== shelfIndex && i >= 0 && i < Object.keys(countries).length) {
                shelfIndex = i;
                updateShelfChrome();
            }
        }, { passive: true });
    }

    // Bottom-sheet grabber: tap/drag collapses & expands the family ledger
    const grabber = document.getElementById('familyGrabber');
    const familyPanel = document.getElementById('panelFamily');
    if (grabber && familyPanel) {
        let y0 = 0, dragging = false;
        const toggle = () => familyPanel.classList.toggle('sheet-collapsed');
        grabber.addEventListener('click', toggle);
        grabber.addEventListener('touchstart', e => {
            dragging = true; y0 = e.touches[0].clientY;
        }, { passive: true });
        grabber.addEventListener('touchend', e => {
            if (!dragging) return;
            dragging = false;
            const dy = (e.changedTouches[0] || {}).clientY - y0;
            if (Math.abs(dy) < 8) return; // plain tap already toggled via click
            familyPanel.classList.toggle('sheet-collapsed', dy > 0);
        }, { passive: true });
    }

    // Keyboard focus activation for shelf slots (Enter/Space) — tap equivalent
    document.addEventListener('keydown', e => {
        if ((e.key === 'Enter' || e.key === ' ') && document.activeElement &&
            document.activeElement.classList && document.activeElement.classList.contains('fridge-slot')) {
            e.preventDefault();
            document.activeElement.click();
        }
    });
}

// ---- view.js ----

function freshClass(fresh) {
    if (fresh >= 70) return 'fresh-good';
    if (fresh >= 35) return 'fresh-ok';
    return 'fresh-bad';
}

function renderEventBanner() {
    let banner = document.getElementById('eventBanner');
    if (!banner) {
        banner = document.createElement('div');
        banner.id = 'eventBanner';
        banner.className = 'event-banner';
        const hud = document.querySelector('.hud');
        if (hud) hud.after(banner);
    }
    if (!gameRunning) {
        banner.hidden = true;
        return;
    }
    const cooling = FRIDGE_COOLING[coolingLevel] || FRIDGE_COOLING[0];
    const infl = Math.round((activeModifiers.inflation || 1) * 100);
    const eventText = activeEvent ? `${activeEvent.name}: ${activeEvent.text}` : '🌤️ Markets steady';
    banner.hidden = false;
    banner.innerHTML = `<span class="event-main">${eventText}</span><span class="event-meta">❄️ ${cooling.label} · 📈 ${infl}% prices${endlessMode ? ' · ♾️ Endless' : ''}${quickStockMode ? ' · ⚡ Quick-Stock' : ''}</span>`;
}

function renderShopFilters() {
    let bar = document.getElementById('shopFilterBar');
    if (!bar) {
        const tabs = document.getElementById('shopTabs');
        if (!tabs) return;
        bar = document.createElement('div');
        bar.id = 'shopFilterBar';
        bar.className = 'shop-filter-bar';
        bar.innerHTML = `
            <button type="button" data-filter="all" class="shop-filter active">All</button>
            <button type="button" data-filter="pro" class="shop-filter">Pro</button>
            <button type="button" data-filter="carb" class="shop-filter">Carb</button>
            <button type="button" data-filter="vit" class="shop-filter">Vit</button>
            <button type="button" data-filter="prefer" class="shop-filter">Favorites</button>
        `;
        tabs.after(bar);
        bar.addEventListener('click', (e) => {
            const btn = e.target.closest('.shop-filter');
            if (!btn) return;
            shopNutrientFilter = btn.dataset.filter;
            bar.querySelectorAll('.shop-filter').forEach(b => b.classList.toggle('active', b === btn));
            render();
        });
    }
    bar.querySelectorAll('.shop-filter').forEach(b => b.classList.toggle('active', b.dataset.filter === shopNutrientFilter));
}

function renderNeedStrip() {
    let strip = document.getElementById('needStrip');
    if (!strip) {
        strip = document.createElement('div');
        strip.id = 'needStrip';
        strip.className = 'need-strip';
        const content = document.getElementById('gameContent');
        if (content) content.before(strip);
    }
    if (!gameRunning) {
        strip.hidden = true;
        return;
    }
    strip.hidden = false;
    strip.innerHTML = '';
    Object.entries(countries).forEach(([key, country], idx) => {
        const need = countryNeedsFood(country);
        const alive = livingCount(country);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'need-chip' + (need > 0 ? ' needy' : ' ok');
        btn.textContent = `${country.name.split(' ')[0]} ${need > 0 ? `⚠️${need}` : `✅${alive}`}`;
        btn.title = need > 0 ? `${need} meals short tonight` : 'Meals covered';
        btn.addEventListener('click', () => {
            shelfIndex = idx;
            if (typeof fridgePages !== 'undefined' && fridgePages.get('countriesContainer')) {
                fridgePages.get('countriesContainer').page = idx;
            }
            setMobileView('fridges');
            render();
        });
        strip.appendChild(btn);
    });
}

function render() {
    // Update HUD
    document.getElementById('hudMoney').textContent = '$' + money;
    document.getElementById('hudDay').textContent = day + (endlessMode ? '∞' : '');
    const totalPop = Object.values(countries).reduce((sum, c) => sum + c.family.filter(member => member !== '💀').length, 0);
    document.getElementById('hudPopulation').textContent = totalPop;
    document.getElementById('hudDeaths').textContent = deaths;
    let scoreEl = document.getElementById('hudScore');
    if (!scoreEl) {
        const hud = document.querySelector('.hud');
        if (hud) {
            const stat = document.createElement('div');
            stat.className = 'hud-stat';
            stat.innerHTML = '<span class="hud-label">⭐ Score</span> <span class="hud-value" id="hudScore">0</span>';
            hud.appendChild(stat);
            scoreEl = stat.querySelector('#hudScore');
        }
    }
    if (scoreEl) scoreEl.textContent = getScore();

    const upgradeBtn = document.getElementById('btnCoolingUpgrade');
    if (upgradeBtn) {
        const next = nextCoolingUpgrade();
        upgradeBtn.textContent = next ? `❄️ ${next.label} $${next.cost}` : '❄️ Max Cooling';
        upgradeBtn.disabled = !next;
    }
    const quickBtn = document.getElementById('btnQuickMode');
    if (quickBtn) quickBtn.textContent = quickStockMode ? '⚡ Quick: ON' : '🎒 Quick: OFF';

    renderEventBanner();
    renderNeedStrip();
    renderShopFilters();
    
    // Render shop
    const shopItems = getShopItems();
    const shopItemsDiv = document.getElementById('shopItems');
    shopItemsDiv.innerHTML = '';
    Object.entries(shopItems).forEach(([emoji, price]) => {
        const fStats = FOOD_STATS[emoji] || { name: 'Food', hunger: 40, nutrition: [0, 0, 0] };
        
        let nutHtml = '';
        fStats.nutrition.forEach((val, idx) => {
            if (val > 0) {
                const label = CATEGORY_LABELS[idx];
                const color = CATEGORY_COLORS[idx];
                nutHtml += `<div style="font-size: 0.65rem; color: ${color}; font-weight: bold; margin-top: 1px;">${label} +${val}</div>`;
            }
        });
        const isPref = Object.values(countries).some(c => c.preferences.includes(emoji));
        const freeTag = price === 0 ? ' · FREE' : '';

        const div = document.createElement('div');
        div.className = 'shop-item' + (isPref ? ' is-favorite' : '');
        div.onclick = () => buyFood(emoji);
        div.innerHTML = `
            <span class="shop-item-emoji">${emoji}</span>
            <div class="shop-item-name" style="font-weight: 700; margin-top: 2px;">${fStats.name}${isPref ? ' ★' : ''}</div>
            <div class="shop-item-price" style="color: var(--neon-green); font-size: 0.75rem; font-weight: 600; margin-top: 2px;">$${price}${freeTag}</div>
            <div class="shop-item-hunger" style="color: #ff4a4a; font-size: 0.65rem; font-weight: bold; margin-top: 3px;">❤️ Hunger +${fStats.hunger}</div>
            <div class="shop-item-nutrition-list" style="margin-top: 2px;">
                ${nutHtml}
            </div>
        `;
        shopItemsDiv.appendChild(div);
    });
    if (!Object.keys(shopItems).length) {
        shopItemsDiv.innerHTML = `<div style="grid-column:1/-1;text-align:center;color:var(--text-muted);font-size:0.8rem;padding:12px;">No stock matches this filter${currentShop === 'dumpster' && activeModifiers.dumpsterBan ? ' (Dumpster closed today)' : ''}.</div>`;
    }
    
    // Render inventory
    const inventoryListDiv = document.getElementById('inventoryList');
    if (inventoryListDiv) {
        inventoryListDiv.innerHTML = '';
        syncInventoryFromLots();
        Object.entries(inventoryLots).forEach(([emoji, lots]) => {
            if (!lots || !lots.length) return;
            const count = lots.length;
            const avgFresh = Math.round(lots.reduce((a, b) => a + b, 0) / count);
            const fStats = FOOD_STATS[emoji] || { name: 'Food', hunger: 40, nutrition: [0, 0, 0] };
            
            let nutHtml = '';
            fStats.nutrition.forEach((val, idx) => {
                if (val > 0) {
                    const label = CATEGORY_LABELS[idx];
                    const color = CATEGORY_COLORS[idx];
                    nutHtml += `<div style="font-size: 0.6rem; color: ${color}; font-weight: bold; margin-top: 1px;">${label} +${val}</div>`;
                }
            });

            const itemDiv = document.createElement('div');
            itemDiv.className = 'inventory-item' + (selectedFood === emoji ? ' selected' : '');
            itemDiv.onclick = () => {
                selectedFood = selectedFood === emoji ? null : emoji;
                if (selectedFood) selectedSlot = null;
                render();
                if (selectedFood) {
                    showToast(`👆 ${emoji} selected — tap a (+) shelf slot`, '#06b6d4');
                    if (document.body.classList.contains('bounded-fridge')) setMobileView('fridges');
                }
            };
            itemDiv.title = `${fStats.name} ×${count} · ${avgFresh}% fresh`;
            itemDiv.innerHTML = `
                <span class="inventory-item-emoji">${emoji}</span>
                <span class="inventory-item-count">${count}</span>
                <div class="inventory-item-name" style="font-size: 0.65rem; font-weight: 700; margin-top: 2px; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">${fStats.name}</div>
                <div class="fresh-pip ${freshClass(avgFresh)}">${avgFresh}%</div>
                <div class="inventory-item-nutrition" style="margin-top: 1px;">
                    ${nutHtml}
                </div>
            `;
            inventoryListDiv.appendChild(itemDiv);
        });
        if (totalInventoryCount() === 0) {
            inventoryListDiv.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--text-muted); font-size: 0.75rem; padding: 10px;">Empty. Buy food from the shops!</div>`;
        }
    }
    
    // Render countries
    const countriesDiv = document.getElementById('countriesContainer');
    countriesDiv.innerHTML = '';
    Object.entries(countries).forEach(([key, country]) => {
        ensureCountryExtras(country);
        const div = document.createElement('div');
        div.className = 'country-fridge';
        const need = countryNeedsFood(country);
        const avg = averageNutrition(country);
        
        let gridHtml = '';
        for (let i = 0; i < 12; i++) {
            const food = country.fridge[i];
            const isPicked = selectedSlot && selectedSlot.countryKey === key && selectedSlot.slot === i;
            const dropHint = (selectedSlot || selectedFood) && !food ? ' drop-target' : '';
            if (food) {
                const emoji = fridgeEmoji(food);
                const fresh = fridgeFresh(food);
                gridHtml += `<div class="fridge-slot filled tappable ${freshClass(fresh)}${isPicked ? ' picked-up' : ''}" role="button" tabindex="0" aria-label="Shelf item ${emoji}, ${fresh}% fresh${isPicked ? ' picked up' : ''}" onclick="removeFromFridge('${key}', ${i})"><span>${emoji}</span><small class="fresh-label">${fresh}%</small></div>`;
            } else {
                gridHtml += `<div class="fridge-slot empty tappable${dropHint}" role="button" tabindex="0" aria-label="Empty shelf slot ${i + 1}. Tap to stock." onclick="addToFridge('${key}', ${i})">+</div>`;
            }
        }
        
        div.innerHTML = `
            <div class="country-header">
                <div>${country.name} · Tax $${country.budget}</div>
                <div class="country-need ${need > 0 ? 'warn' : 'ok'}">${need > 0 ? `Needs ${need} meal${need > 1 ? 's' : ''} tonight` : 'Meals covered'} · Pref ${country.preferences.join('')}</div>
                <div class="mini-nuts">${CATEGORY_LABELS.map((label, i) => `<span style="color:${CATEGORY_COLORS[i]}">${label} ${Math.round(avg[i])}%</span>`).join(' · ')}</div>
            </div>
            <div class="fridge-grid">
                ${gridHtml}
            </div>
        `;
        countriesDiv.appendChild(div);
    });
    
    // Render families
    const familiesDiv = document.getElementById('familiesList');
    familiesDiv.innerHTML = '';
    Object.entries(countries).forEach(([key, country]) => {
        ensureCountryExtras(country);
        const div = document.createElement('div');
        div.className = 'family-card';
        const avgHunger = country.hunger.reduce((a, b) => a + b, 0) / country.hunger.length;
        
        const avgNut = [0, 0, 0];
        country.nutrition.forEach(nut => {
            for (let idx = 0; idx < 3; idx++) {
                avgNut[idx] += nut[idx];
            }
        });
        const avgNutPct = avgNut.map(n => Math.round(n / country.nutrition.length));
        
        const memberHtml = country.family.map((member, i) => {
            const isDead = member === '💀';
            const h = country.hunger[i];
            const hColor = h > 70 ? '#10b981' : h > 40 ? '#f59e0b' : '#ef4444';
            const sick = country.sick[i] ? ' 🤒' : '';
            const reaction = showMealReactions ? country.mealReactions?.[i] : null;
            return `
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
                    <span>${member}${sick}${reaction ? ` <span class="meal-reaction" aria-label="${reaction.text}" title="${reaction.text}">${reaction.emoji} ${reaction.text}</span>` : ''}</span>
                    <span style="font-size: 0.7rem; color: ${isDead ? '#ef4444' : hColor}; font-weight: bold;">
                        ${isDead ? 'DEAD' : h + '%'}
                    </span>
                </div>
            `;
        }).join('');
        
        div.innerHTML = `
            <div style="font-weight: bold; margin-bottom: 8px; font-size: 0.85rem; color: var(--neon-cyan);">${country.name.split(' ')[0]} Family · need ${countryNeedsFood(country)}</div>
            <div class="family-members-details" style="margin-bottom: 8px;">
                ${memberHtml}
            </div>
            <div class="nutrition-bars">
                ${avgNutPct.map((val, idx) => {
                    const color = CATEGORY_COLORS[idx];
                    const label = CATEGORY_LABELS[idx];
                    return `
                        <div class="nutrition-bar" title="${label}: ${val}%">
                            <div class="nutrition-fill" style="width: ${val}%; background: ${color};"></div>
                        </div>
                    `;
                }).join('')}
            </div>
            <div style="font-size: 0.6rem; color: var(--text-muted); display: flex; justify-content: space-between; margin-top: 4px;">
                <span>Pro</span><span>Carb</span><span>Vit</span>
            </div>
        `;
        familiesDiv.appendChild(div);
    });
    if (typeof updateShelfChrome === 'function') updateShelfChrome();
    refreshFridgePages();
    refreshFridgePlanner();
}

// ---- screens.js ----
// One decision at a time: buy, choose stock, place it, then review families.
const fridgePages = new Map();

function fridgePageWindow(total, requested, size) {
    const pages = Math.max(1, Math.ceil(total / size));
    const page = Math.max(0, Math.min(pages - 1, requested));
    return { page, pages, start: page * size, end: Math.min(total, (page + 1) * size) };
}

function refreshFridgePages() {
    if (!document.body.classList.contains('bounded-fridge')) return;
    for (const [id, config] of fridgePages) {
        const list = document.getElementById(id);
        const cards = Array.from(list.children);
        const size = id === 'shopItems' || id === 'inventoryList' ? (window.innerWidth < 550 ? 4 : 8) : 1;
        const range = fridgePageWindow(cards.length, config.page, size);
        config.page = range.page;
        cards.forEach((card, i) => {
            card.hidden = i < range.start || i >= range.end;
            if (card.matches('.shop-item,.inventory-item')) {
                card.tabIndex = 0;
                card.setAttribute('role', 'button');
                card.setAttribute('aria-label', card.textContent.replace(/\s+/g, ' ').trim());
            }
        });
        config.label.textContent = `${config.name} ${range.page + 1} / ${range.pages}`;
        config.previous.disabled = range.page === 0;
        config.next.disabled = range.page === range.pages - 1;
    }
}

function addFridgePager(id, name) {
    const list = document.getElementById(id);
    const bar = document.createElement('nav');
    bar.className = 'fridge-page-controls';
    bar.setAttribute('aria-label', `${name} pages`);
    const previous = document.createElement('button');
    const next = document.createElement('button');
    const label = document.createElement('span');
    previous.textContent = '← Previous';
    next.textContent = 'Next →';
    previous.type = next.type = 'button';
    label.setAttribute('aria-live', 'polite');
    bar.append(previous, label, next);
    list.before(bar);
    const config = { page: 0, name, label, previous, next };
    fridgePages.set(id, config);
    previous.addEventListener('click', () => { config.page--; refreshFridgePages(); });
    next.addEventListener('click', () => { config.page++; refreshFridgePages(); });
}

function initFridgeScreens() {
    document.body.classList.add('bounded-fridge');
    const family = document.getElementById('panelFamily');
    const inventory = document.createElement('section');
    inventory.className = 'panel';
    inventory.id = 'panelInventory';
    inventory.dataset.mobileView = 'inventory';
    inventory.append(family.querySelector('h2'), document.getElementById('inventoryList'));
    document.getElementById('gameContent').append(inventory);
    const tab = document.createElement('button');
    tab.className = 'mtab';
    tab.dataset.view = 'inventory';
    tab.textContent = '🎒 Stock';
    tab.addEventListener('click', () => setMobileView('inventory'));
    document.getElementById('mobileTabbar').insertBefore(tab, document.querySelector('[data-view="fridges"]'));
    document.querySelectorAll('#mobileTabbar button').forEach(button => button.type = 'button');
    document.querySelectorAll('#panelShop h2')[1]?.remove();
    for (const [id, name] of [['shopItems', 'Food'], ['inventoryList', 'Stock'], ['countriesContainer', 'Country'], ['familiesList', 'Family']]) {
        addFridgePager(id, name);
    }
    const hint = document.createElement('p');
    hint.className = 'fridge-flow-hint';
    hint.textContent = '⚡ Quick-Stock buys into needy fridges · Q Auto-Stock · E Feed Favorites · 1–5 shops/countries · B toggle Quick';
    document.getElementById('mobileTabbar').after(hint);
    document.getElementById('shopTabs').addEventListener('click', () => {
        fridgePages.get('shopItems').page = 0;
        refreshFridgePages();
    });
    document.getElementById('inventoryList').addEventListener('click', event => {
        if (event.target.closest('.inventory-item') && selectedFood) setMobileView('fridges');
    });
    document.addEventListener('keydown', event => {
        if (event.repeat || !['Enter', ' '].includes(event.key)) return;
        const card = event.target.closest?.('.shop-item,.inventory-item');
        if (card) { event.preventDefault(); card.click(); }
    });
    window.addEventListener('resize', refreshFridgePages);
    setMobileView('shop');
    initFridgePlanner();
    refreshFridgePages();
}

document.addEventListener('DOMContentLoaded', initFridgeScreens);

// ---- planner.js ----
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

// ---- briefing.js ----
function initFridgeBriefing() {
    const overlay = document.getElementById('startScreen');
    const story = overlay.querySelector('.story');
    const controls = overlay.querySelector('.controls-hint');
    const slides = [...story.children, ...controls.children];
    const content = document.createElement('section');
    content.className = 'fridge-briefing-content';
    content.setAttribute('aria-label', 'Game briefing');
    content.append(...slides);
    story.replaceWith(content);
    controls.remove();
    const navigation = document.createElement('nav');
    navigation.className = 'fridge-page-controls';
    navigation.setAttribute('aria-label', 'Briefing pages');
    const previous = document.createElement('button');
    const next = document.createElement('button');
    const label = document.createElement('span');
    previous.type = next.type = 'button';
    previous.textContent = '← Previous';
    next.textContent = 'Next →';
    label.setAttribute('aria-live', 'polite');
    let page = 0;
    const show = () => {
        slides.forEach((slide, index) => { slide.hidden = index !== page; });
        previous.disabled = page === 0;
        next.disabled = page === slides.length - 1;
        label.textContent = `Briefing ${page + 1} / ${slides.length}`;
    };
    previous.addEventListener('click', () => { page--; show(); });
    next.addEventListener('click', () => { page++; show(); });
    navigation.append(previous, label, next);
    content.after(navigation);
    show();
}

document.addEventListener('DOMContentLoaded', initFridgeBriefing);

// ---- dialogs.js ----
// Keep keyboard interaction inside setup/results while a modal covers the game.
function initFridgeDialogs() {
    const main = document.getElementById('gameMain');
    const overlays = ['startScreen', 'gameOverScreen', 'victoryScreen'].map(id => document.getElementById(id));
    let current = null;
    overlays.forEach(overlay => {
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-label', overlay.querySelector('.logo-big').textContent.trim());
    });
    const synchronize = () => {
        const active = overlays.find(overlay => !overlay.classList.contains('hidden'));
        main.inert = !!active;
        if (active && current !== active) active.querySelector('button:not(:disabled)')?.focus();
        if (!active && current) document.getElementById('btnNextDay')?.focus();
        current = active;
    };
    const observer = new MutationObserver(synchronize);
    overlays.forEach(overlay => observer.observe(overlay, { attributes: true, attributeFilter: ['class'] }));
    synchronize();
}

document.addEventListener('DOMContentLoaded', initFridgeDialogs);
