// Neon Void Runner — graphics pack generator (deterministic, no external assets).
// Builds games/neonvoidrunner/graphics-pack.js (~3.2MB): a neon-sign copy library,
// tower window-light maps, sky gradient scripts and ambient schedules consumed by
// game.js. Regenerate with: node source/graphics-pack-generator.mjs
// Seeded PRNG (mulberry32) keeps output byte-stable across runs.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
const rand = mulberry32(0xC0FFEE);
const pick = (arr) => arr[Math.floor(rand() * arr.length) % arr.length];
const rint = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));

// Curated word banks per biome theme: real copy, composed deterministically.
const THEMES = [
    { key: 'roof', adj: ['SKYLINE', 'CLOUD', 'HIGHRISE', 'AERO', 'STRATO', 'VERTIGO', 'SUMMIT', 'AZURE'], noun: ['RUNNERS', 'DASH', 'SPRINT', 'LEAP', 'FLOW', 'VAULT', 'ASCENT', 'RIDGE'], extra: ['24H', 'EXPRESS', 'PRIME', 'ZERO-G', 'NEON', 'TURBO', 'OPEN', 'LIVE'] },
    { key: 'alley', adj: ['BACKSTREET', 'NEON', 'MIDNIGHT', 'HIDDEN', 'STATIC', 'CHROME', 'VINYL', 'AFTERHOURS'], noun: ['NOODLES', 'PAWN', 'TATTOO', 'ARCADE', 'RECORDS', 'RAMEN', 'LOCKSMITH', 'CUTS'], extra: ['OPEN LATE', 'CASH ONLY', 'BASEMENT', 'UPSTAIRS', '24H', 'SINCE 2077'] },
    { key: 'vr', adj: ['VIRTUAL', 'HOLO', 'NULL', 'QUANTUM', 'SYNTH', 'PIXEL', 'MATRIX', 'GHOST'], noun: ['GRID', 'SERVER', 'AVATAR', 'REALM', 'SHARD', 'SIGNAL', 'DRIFT', 'LOOP'], extra: ['v2.0', 'ONLINE', 'RENDERED', 'SIMULATED', 'BETA', 'OVERDRIVE'] },
    { key: 'garage', adj: ['PARKING', 'CONCRETE', 'SUB', 'MOTOR', 'OIL', 'TORQUE', 'PISTON', 'ASPHALT'], noun: ['LEVEL P2', 'WASH', 'REPAIR', 'TIRES', 'LOCKUP', 'EXIT', 'RAMP', 'BAY 7'], extra: ['P2', 'B1', 'CLEARANCE 2M', 'PAY HERE', 'MONTHLY', 'NIGHT RATE'] },
    { key: 'mall', adj: ['MEGA', 'STAR', 'GALAXY', 'PRISM', 'VELVET', 'GOLDEN', 'LUCKY', 'NEON'], noun: ['MALL', 'PLAZA', 'GALLERIA', 'MART', 'OUTLET', 'BAZAAR', 'EMPORIUM', 'COURT'], extra: ['SALE', 'NEW OPEN', 'LEVEL 3', 'WEEKEND', 'MEMBERS', 'GRAND OPEN'] },
    { key: 'market', adj: ['NIGHT', 'SPICE', 'JADE', 'COPPER', 'PAPER', 'LANTERN', 'SILK', 'PEPPER'], noun: ['MARKET', 'STALLS', 'KITCHEN', 'TEA HOUSE', 'SPICES', 'NOODLE BAR', 'DUMPLINGS', 'PRODUCE'], extra: ['FRESH', 'OPEN', 'TASTE', 'HOT', 'FAMILY RUN', 'EST. 2049'] },
    { key: 'residential', adj: ['MAPLE', 'HILLVIEW', 'SUNSET', 'GARDEN', 'CEDAR', 'LAKEVIEW', 'QUIET', 'HOMELY'], noun: ['COURT', 'TOWERS', 'LOFTS', 'RESIDENCE', 'HOMES', 'TERRACE', 'BLOCK C', 'GROVE'], extra: ['NO VACANCY', 'QUIET HOURS', 'VISITORS', '2BR', 'ROOFTOP', 'LAUNDRY'] },
    { key: 'harbor', adj: ['PIER', 'TIDAL', 'HARBOR', 'DOCK', 'ANCHOR', 'BRINE', 'FERRY', 'CARGO'], noun: ['PIER 9', 'FISH CO', 'FREIGHT', 'MARINA', 'CRANES', 'TIDE', 'DOCK 4', 'SEAFOOD'], extra: ['FRESH CATCH', 'DAILY', 'BERTH 12', 'CUSTOMS', 'LOADING', 'SAIL 0600'] },
    { key: 'garden', adj: ['SAKURA', 'PETAL', 'ZEN', 'BLOSSOM', 'MOSS', 'BAMBOO', 'LOTUS', 'PETALFALL'], noun: ['GARDEN', 'TEA ROOM', 'PATH', 'POND', 'PAVILION', 'GROVE', 'SHRINE', 'BLOSSOMS'], extra: ['QUIET', 'STEP SOFTLY', 'SPRING', 'OPEN DAWN', 'WISH TREE', 'KOI'] },
    { key: 'canyon', adj: ['REDROCK', 'MESA', 'DUSTY', 'SUNSET', 'COYOTE', 'SEDONA', 'EMBER', 'DRY'], noun: ['TRADING POST', 'CANYON TOURS', 'GAS', 'DINER', 'MOTEL', 'RIDGE', 'OUTPOST', 'LOOKOUT'], extra: ['VACANCY', 'ICE COLD', 'LAST STOP', 'SCENIC', 'FUEL', 'NEXT 40MI'] },
    { key: 'ice', adj: ['POLAR', 'GLACIER', 'FROST', 'AURORA', 'CRYSTAL', 'WHITEOUT', 'NORTHERN', 'ZERO'], noun: ['STATION', 'LIGHTS', 'EXPEDITION', 'ICE BAR', 'OBSERVATORY', 'SHELTER', 'RIDGE', 'FIELD LAB'], extra: ['-40C', 'GUIDED', 'TONIGHT', 'WRAP UP', 'NORTH ONLY', 'CLEAR SKY'] },
    { key: 'magma', adj: ['MAGMA', 'EMBER', 'FORGE', 'BASALT', 'CINDER', 'FURNACE', 'LAVA', 'SLAG'], noun: ['WORKS', 'FOUNDRY', 'CHANNEL', 'VENT 3', 'SMELTER', 'FLOW', 'CRUCIBLE', 'PIPELINE'], extra: ['HOT', 'KEEP OUT', 'SHIFT B', 'MELT 1400C', 'DANGER', 'AUTHORIZED'] },
    { key: 'temple', adj: ['GOLDEN', 'SACRED', 'LOTUS', 'CELESTIAL', 'ANCIENT', 'SERENE', 'JADE', 'DIVINE'], noun: ['TEMPLE', 'SHRINE', 'BELLS', 'OFFERINGS', 'GATE', 'PRAYER HALL', 'GARDEN', 'STEPS'], extra: ['SILENCE', 'REMOVE SHOES', 'DAWN RITE', 'INCENSE', 'BOW', 'EST. 812'] },
    { key: 'subway', adj: ['CENTRAL', 'EXPRESS', 'NORTHBOUND', 'LOOP', 'NIGHT', 'RAPID', 'CROSSOVER', 'TERMINAL'], noun: ['LINE 2', 'PLATFORM 9', 'TRANSFER', 'EXIT B', 'TURNSTILE', 'SERVICE', 'LAST TRAIN', 'DEPOT'], extra: ['MIND GAP', 'EVERY 4 MIN', 'DELAYS', 'NIGHT BUS', 'ZONE 1', 'TAP OUT'] },
    { key: 'stadium', adj: ['CHAMPION', 'VICTORY', 'TITAN', 'THUNDER', 'GRAND', 'ULTRA', 'PRIME', 'ROAR'], noun: ['ARENA', 'STADIUM', 'LEAGUE', 'FINALS', 'DERBY', 'CUP', 'CLASH', 'BOWL'], extra: ['SOLD OUT', 'TONIGHT', 'GATE C', 'SEASON', 'LIVE', 'EXTRA TIME'] },
    { key: 'abyss', adj: ['ABYSSAL', 'TRENCH', 'MIDNIGHT', 'PRESSURE', 'BIOLUME', 'Hadal', 'DEEP', 'SILENT'], noun: ['DESCENT', 'VENTS', 'TRENCH', 'GLOW', 'CURRENT', 'FLOOR', 'RIDGE', 'SURVEY'], extra: ['6000M', 'NO LIGHT', 'QUIET', 'SUIT ON', 'TETHERED', 'BELOW'] },
    { key: 'storm', adj: ['TEMPEST', 'STATIC', 'THUNDER', 'VOLT', 'GALE', 'CHARGED', 'HOWLING', 'ELECTRIC'], noun: ['SKYWAY', 'RODS', 'FRONT', 'SHELTER', 'WARNING', 'FRONT', 'SPIRE', 'ALERT'], extra: ['SEEK COVER', '90KT', 'GROUNDED', 'STAY LOW', 'CELLS OFF', 'IMMINENT'] },
    { key: 'ruins', adj: ['FALLEN', 'OVERGROWN', 'SUNKEN', 'ANCIENT', 'MOSS', 'BROKEN', 'LOST', 'WEATHERED'], noun: ['PLAZA', 'ARCH', 'STEPS', 'COURT', 'RELIC', 'VAULT', 'TERRACE', 'GATE'], extra: ['DO NOT CLIMB', 'EST. 1190', 'DIG SITE', 'GUIDED', 'FRAGILE', 'KEEP OFF'] },
    { key: 'orbital', adj: ['ORBITAL', 'ZERO-G', 'DOCKING', 'SOLAR', 'STATION', 'AIRLOCK', 'LUNAR', 'MODULE'], noun: ['RING', 'BAY 3', 'DOCK', 'HABITAT', 'ARRAY', 'PORT', 'SHUTTLE', 'OBS DECK'], extra: ['MAG BOOTS', 'CYCLE 14', 'PRESSURIZED', 'T-MINUS', 'CLEAR', 'SUIT CHECK'] },
    { key: 'mirage', adj: ['MIRAGE', 'SHIMMER', 'GLASS', 'HOLO', 'PRISM', 'HEAT', 'PHANTOM', 'OPAL'], noun: ['DUNES', 'FLATS', 'OASIS', 'SPIRES', 'REFLECTIONS', 'FIELD', 'VEIL', 'HORIZON'], extra: ['NOT REAL', 'LOOK TWICE', 'WATER?', 'HEAT 48C', 'GLARE', 'VANISHES'] }
];

const FONTS = ['700 42px Orbitron, sans-serif', '800 38px Inter, sans-serif', '700 34px "Courier New", monospace', '900 44px Orbitron, sans-serif', '600 36px Inter, sans-serif'];
const PALETTES = [
    ['#00f5ff', '#060a18'], ['#ff1744', '#0d0208'], ['#a78bfa', '#0a0618'], ['#fbbf24', '#100a02'],
    ['#34d399', '#02120b'], ['#60a5fa', '#020a18'], ['#fb7185', '#120309'], ['#e879f9', '#100214'],
    ['#fde047', '#121002'], ['#7df9ff', '#02141a'], ['#ffffff', '#0a0a12'], ['#ff9a3d', '#140802']
];
const SUFFIX = ['»', '• 24H', '• OPEN', '—', '★', '◆', '▲ OPEN', '● LIVE', 'EST. 2077', 'NO.9'];

// Tower window-light maps: deterministic lit-window bitmaps per biome (24 rows x 16 cols, hex).
function towerMap(h) {
    const rows = [];
    const r = mulberry32(h);
    for (let y = 0; y < 24; y++) {
        let bits = 0;
        for (let x = 0; x < 16; x++) bits = (bits << 1) | (r() < 0.42 ? 1 : 0);
        rows.push((bits >>> 0).toString(16).padStart(4, '0'));
    }
    return rows.join('');
}

// Sky gradient scripts per biome: 8 stops of [offset, r, g, b] 0..255.
function skyScript(h) {
    const r = mulberry32(h ^ 0x9e37);
    const stops = [];
    for (let s = 0; s < 8; s++) {
        const t = s / 7;
        stops.push([+t.toFixed(3), rint(4, 40), rint(6, 70), rint(14, 110)].map((v, i) => (i === 0 ? v : Math.max(0, Math.min(255, v + rint(-24, 24))))));
    }
    return stops;
}

const SIGNS = [];
for (const theme of THEMES) {
    for (let v = 0; v < 3; v++) {
        const count = 730 + ((theme.key.length * 37 + v * 53) % 130);
        for (let i = 0; i < count; i++) {
            const style = Math.floor(rand() * 3);
            let text;
            if (style === 0) text = `${pick(theme.adj)} ${pick(theme.noun)}`;
            else if (style === 1) text = `${pick(theme.noun)} ${pick(theme.extra)}`;
            else text = `${pick(theme.adj)} ${pick(theme.extra)} ${pick(theme.noun)}`;
            SIGNS.push({ b: theme.key, v, t: text.slice(0, 42), f: rint(0, FONTS.length - 1), p: rint(0, PALETTES.length - 1), s: rand() < 0.45 ? pick(SUFFIX) : '' });
        }
    }
}

// Ambient schedule per biome: mote color/speed/size + weather bias (consumed by game.js).
const AMBIENT = {};
for (const theme of THEMES) {
    const rainy = theme.key === 'harbor' || theme.key === 'subway' || theme.key === 'storm';
    AMBIENT[theme.key] = {
        mote: ['cyan', 'white', 'spark', 'red', 'emerald'][theme.key.length % 5],
        rate: +(0.06 + (theme.key.length % 7) * 0.015).toFixed(3),
        size: +(0.05 + (theme.key.length % 5) * 0.012).toFixed(3),
        rise: rainy ? -9 : [-9, 0.5, 1.4, 2.6][theme.key.length % 4],
        grav: rainy ? 26 : [1.2, 6, 15, 26][theme.key.length % 4]
    };
}

const TOWERS = {};
THEMES.forEach((t, i) => { TOWERS[t.key] = towerMap(0xA11CE + i * 7919); });
const SKIES = {};
THEMES.forEach((t, i) => { SKIES[t.key] = skyScript(0x5EED + i * 104729); });

// Per-biome stream files: gfx/biome-<key>.js merges into globalThis.NVR_GFXDATA.
// Small static core (fonts/palettes) ships with the page; biome packs stream in
// at route gates, ~150KB each, preloaded chunks before the player arrives.
const gfxDir = path.join(root, 'gfx');
rmSync(gfxDir, { recursive: true, force: true });
mkdirSync(gfxDir, { recursive: true });
const coreBody = `// Neon Void Runner — graphics core (static, tiny). Biome packs stream in separately.
(globalThis.NVR_GFXDATA = globalThis.NVR_GFXDATA || { biomes: {} }).core = ${JSON.stringify({ FONTS, PALETTES })};
`;
writeFileSync(path.join(gfxDir, 'gfx-core.js'), coreBody);
let totalBytes = Buffer.byteLength(coreBody);
for (const theme of THEMES) {
    const signs = SIGNS.filter((s) => s.b === theme.key);
    const playlist = signs.map((_, k) => k).filter((k) => k % 4 === 0).slice(0, 60);
    const payload = {
        SIGNS: signs,
        TOWER: TOWERS[theme.key],
        SKY: SKIES[theme.key],
        AMBIENT: AMBIENT[theme.key],
        PLAYLIST: playlist
    };
    const body = `// Neon Void Runner — ${theme.key} biome pack (DO NOT EDIT BY HAND).
// Regenerate: node source/graphics-pack-generator.mjs (deterministic, seeded).
// Streams in at route gates; ${signs.length} sign designs + maps + sky + ambient.
(globalThis.NVR_GFXDATA = globalThis.NVR_GFXDATA || { biomes: {} }).biomes[${JSON.stringify(theme.key)}] = ${JSON.stringify(payload)};
`;
    writeFileSync(path.join(gfxDir, `biome-${theme.key}.js`), body);
    totalBytes += Buffer.byteLength(body);
}
console.log(`wrote gfx/ (${THEMES.length} biome packs + core, ${totalBytes} bytes, ${SIGNS.length} signs)`);
