// GraveGain3DC — Linear campaign operations (Halo-inspired, pure ES module, no top-level BABYLON dependency)
//
// Five hand-built linear maps: fight from the southern insertion to the
// northern extraction point. Shapes mirror the MAPS entries in maps.js so
// loadMap() consumes them unchanged, plus an `extraction` socket consumed
// by the campaign runner in main.js.

// Block helper: centered box {x,y,z,w,h,d,style,solid?}
const B = (x, y, z, w, h, d, style = 'primary', solid = true) => ({ x, y, z, w, h, d, style, solid });

function perimeterWalls(half, h, style, gapNorth = 0, gapSouth = 0) {
    // Boundary walls with optional gaps (width) centered on north/south edges.
    const blocks = [];
    const t = 4;
    if (gapSouth > 0) {
        const seg = (half * 2 - gapSouth) / 2;
        blocks.push(
            { x: -(gapSouth / 2 + seg / 2), y: h / 2, z: -half, w: seg, h, d: t, style },
            { x: (gapSouth / 2 + seg / 2), y: h / 2, z: -half, w: seg, h, d: t, style }
        );
    } else {
        blocks.push({ x: 0, y: h / 2, z: -half, w: half * 2, h, d: t, style });
    }
    if (gapNorth > 0) {
        const seg = (half * 2 - gapNorth) / 2;
        blocks.push(
            { x: -(gapNorth / 2 + seg / 2), y: h / 2, z: half, w: seg, h, d: t, style },
            { x: (gapNorth / 2 + seg / 2), y: h / 2, z: half, w: seg, h, d: t, style }
        );
    } else {
        blocks.push({ x: 0, y: h / 2, z: half, w: half * 2, h, d: t, style });
    }
    blocks.push(
        { x: -half, y: h / 2, z: 0, w: t, h, d: half * 2, style },
        { x: half, y: h / 2, z: 0, w: t, h, d: half * 2, style }
    );
    return blocks;
}

const baseMap = {
    hasFloor: true,
    floorSize: 130,
    halfBound: 62,
    voidY: null,
    jumpPads: [],
    hazards: []
};

export const CAMPAIGN_MAPS = {
    op_autumns_wake: Object.assign({}, baseMap, {
        id: 'op_autumns_wake',
        name: 'AUTUMN\u2019S WAKE',
        tagline: 'Escape the burning colony ship. Corridor to corridor, reach the lifeboat bay.',
        accent: '#ff7b24',
        clearColor: [0.07, 0.02, 0.02, 1],
        fogColor: [0.16, 0.05, 0.04],
        fogDensity: 0.012,
        hemiColor: [1.0, 0.62, 0.45],
        hemiIntensity: 0.8,
        dirColor: [1.0, 0.5, 0.25],
        dirIntensity: 0.85,
        floorColor: [0.10, 0.10, 0.13],
        floorEmissive: [0.03, 0.01, 0.01],
        palette: {
            primary: [0.13, 0.13, 0.16],
            primaryEmissive: [0.05, 0.02, 0.01],
            platform: [0.20, 0.18, 0.16],
            platformEmissive: [0.06, 0.02, 0.0],
            trim: [0.90, 0.35, 0.05],
            trimEmissive: [0.55, 0.12, 0.0],
            pad: [0.0, 0.85, 0.75],
            padEmissive: [0.0, 0.5, 0.4]
        },
        blocks: [
            ...perimeterWalls(62, 6, 'primary'),
            // S-curving escape corridor: west wall segments
            B(-11, 3, -44, 6, 6, 24), B(-15, 3, -14, 14, 6, 36),
            B(-11, 3, 18, 6, 6, 28), B(-15, 3, 44, 14, 6, 24),
            // East wall segments (mirrored chicane)
            B(11, 3, -40, 6, 6, 32), B(15, 3, -6, 14, 6, 36),
            B(11, 3, 26, 6, 6, 28), B(15, 3, 48, 14, 6, 16),
            // Reactor core midship + glow trim rails
            B(0, 2, 0, 8, 4, 8, 'platform'),
            B(-4.5, 1.1, 0, 1.2, 2.2, 8, 'trim'), B(4.5, 1.1, 0, 1.2, 2.2, 8, 'trim'),
            // Escape pods (lifeboat bay, north)
            B(-8, 2.5, 46, 5, 5, 9, 'platform'), B(8, 2.5, 46, 5, 5, 9, 'platform'),
            B(0, 1.2, 52, 10, 2.4, 3, 'trim'),
            // Fallen ceiling debris as cover
            B(-4, 1, -28, 5, 2, 4), B(5, 1, -6, 4, 2, 5),
            B(-5, 1, 16, 5, 2, 4), B(4, 1, 34, 4, 2, 5),
            // Ceiling beams across the whole run
            B(0, 9.5, -40, 26, 2, 2.5), B(0, 9.5, -20, 26, 2, 2.5),
            B(0, 9.5, 0, 26, 2, 2.5), B(0, 9.5, 20, 26, 2, 2.5),
            B(0, 9.5, 40, 26, 2, 2.5),
            // Wall pipes running the corridor length
            B(-7.6, 4.4, -6, 1.2, 1.2, 64, 'trim'), B(7.6, 4.4, -6, 1.2, 1.2, 64, 'trim'),
            B(-7.6, 3.1, -6, 0.8, 0.8, 64, 'platform'), B(7.6, 3.1, -6, 0.8, 0.8, 64, 'platform'),
            // Deck edge light strips guiding the escape route
            B(-2.5, 0.25, -10, 0.7, 0.5, 90, 'trim', false), B(2.5, 0.25, -10, 0.7, 0.5, 90, 'trim', false),
            // Reactor crane + hanging hooks
            B(0, 9, 0, 12, 1.5, 3, 'primary'),
            B(-3, 6.5, 0, 1, 5, 1, 'trim'), B(3, 6.5, 0, 1, 5, 1, 'trim'),
            // Alert light pylons along the chicane
            B(-8, 1.5, -30, 1.5, 3, 1.5, 'trim'), B(8, 1.5, -30, 1.5, 3, 1.5, 'trim'),
            B(-8, 1.5, -2, 1.5, 3, 1.5, 'trim'), B(8, 1.5, -2, 1.5, 3, 1.5, 'trim'),
            B(-8, 1.5, 26, 1.5, 3, 1.5, 'trim'), B(8, 1.5, 26, 1.5, 3, 1.5, 'trim'),
            // Pod gantry + dorsal frame over the lifeboats
            B(-8, 5.8, 46, 5.5, 1, 9.5, 'trim'), B(8, 5.8, 46, 5.5, 1, 9.5, 'trim'),
            B(0, 8, 48, 22, 1.5, 2, 'primary'),
            // Extra rubble + cargo clutter
            B(-4, 0.7, -36, 3, 1.4, 3), B(5, 0.7, 10, 3.5, 1.4, 3),
            B(-3, 1, -10, 2, 2, 2), B(3.5, 1, 2, 2, 2, 2), B(-2, 1, 14, 2, 1, 2)
        ],
        jumpPads: [
            { x: -5.5, y: 0, z: -20, vx: 0, vy: 22, vz: 14, radius: 2.4 },
            { x: 5.5, y: 0, z: 12, vx: 0, vy: 22, vz: -14, radius: 2.4 }
        ],
        hazards: [
            { x: -5.5, z: -20, w: 3, d: 24, maxY: 2, dps: 10, bounceVy: 8 },
            { x: 5.5, z: 12, w: 3, d: 24, maxY: 2, dps: 10, bounceVy: 8 }
        ],
        playerSpawn: [0, 0, -50],
        friendlySpawns: [[-4, 0, -48], [4, 0, -48], [-8, 0, -44], [8, 0, -44], [0, 0, -44], [-12, 0, -40]],
        enemySpawns: [[0, 0, -28], [-8, 0, -10], [8, 0, -10], [0, 0, 8], [-6, 0, 24], [6, 0, 24], [0, 0, 40]],
        rtsCamera: { pos: [0, 55, -60], target: [0, 0, 10] },
        extraction: { x: 0, y: 0, z: 48, r: 6, label: 'LIFEBOAT BAY' }
    }),

    op_ringfall_beach: Object.assign({}, baseMap, {
        id: 'op_ringfall_beach',
        name: 'RINGFALL BEACH',
        tagline: 'Storm the beach under the burning ring. Rock spires, bunkers, then the light bridge.',
        accent: '#37e6ff',
        clearColor: [0.35, 0.62, 0.85, 1],
        fogColor: [0.45, 0.68, 0.85],
        fogDensity: 0.004,
        hemiColor: [0.9, 0.95, 1.0],
        hemiIntensity: 1.0,
        dirColor: [1.0, 0.95, 0.8],
        dirIntensity: 1.0,
        floorColor: [0.55, 0.48, 0.32],
        floorEmissive: [0.05, 0.04, 0.02],
        palette: {
            primary: [0.42, 0.38, 0.30],
            primaryEmissive: [0.03, 0.03, 0.02],
            platform: [0.30, 0.34, 0.38],
            platformEmissive: [0.02, 0.05, 0.06],
            trim: [0.0, 0.75, 0.85],
            trimEmissive: [0.0, 0.4, 0.5],
            pad: [0.0, 0.85, 0.75],
            padEmissive: [0.0, 0.5, 0.4]
        },
        blocks: [
            ...perimeterWalls(62, 5, 'primary'),
            // Crashed drop pod (spawn cover)
            B(-6, 2.5, -46, 6, 5, 10, 'platform'), B(6, 2, -48, 5, 4, 6, 'platform'),
            // Rock spire field (tall cover pillars)
            B(-18, 9, -30, 7, 18, 7), B(14, 7, -28, 6, 14, 6),
            B(-6, 11, -14, 8, 22, 8), B(20, 8, -10, 6, 16, 6),
            B(-22, 7, 2, 6, 14, 6), B(8, 9, 4, 7, 18, 7),
            B(-10, 6, 16, 5, 12, 5), B(18, 10, 18, 7, 20, 7),
            // Bunkers mid-beach
            B(-12, 1.5, -2, 10, 3, 2.5, 'platform'), B(12, 1.5, 8, 10, 3, 2.5, 'platform'),
            B(0, 1.5, -34, 12, 3, 2.5, 'platform'),
            // Forerunner arch gate
            B(-8, 8, 28, 4, 16, 4, 'trim'), B(8, 8, 28, 4, 16, 4, 'trim'),
            B(0, 17, 28, 20, 3, 4, 'trim'),
            B(-8, 2, 28, 1.5, 4, 4.5, 'platform'), B(8, 2, 28, 1.5, 4, 4.5, 'platform'),
            // Light bridge platform (extraction)
            B(0, 1, 46, 16, 2, 14, 'platform'),
            B(0, 0.6, 46, 10, 1.2, 8, 'pad'),
            // Bridge side curbs + glow rails onto it
            B(-7, 2.6, 44, 1.2, 1.2, 10, 'platform'), B(7, 2.6, 44, 1.2, 1.2, 10, 'platform'),
            B(-3, 0.4, 40, 0.8, 0.8, 10, 'trim', false), B(3, 0.4, 40, 0.8, 0.8, 10, 'trim', false),
            // Beach fortifications: trench lines + sandbag arcs
            B(-16, 1, -36, 8, 2, 2, 'platform'), B(16, 1, -36, 8, 2, 2, 'platform'),
            B(-20, 1, -20, 6, 2, 2, 'platform'), B(20, 1, -20, 6, 2, 2, 'platform'),
            B(0, 0.8, -8, 14, 1.6, 2, 'platform'),
            // Dune ridges (low sweeping cover) flanking the advance
            B(-28, 1, -8, 10, 2, 26, 'primary'), B(28, 1, -8, 10, 2, 26, 'primary'),
            B(-26, 0.6, 22, 8, 1.2, 18, 'primary'), B(26, 0.6, 22, 8, 1.2, 18, 'primary'),
            // Wreckage field: broken dropship wing + engine block
            B(-12, 2, 12, 8, 4, 3, 'platform'), B(-12, 5, 12, 8, 2, 3, 'trim'),
            B(12, 1.5, -2, 5, 3, 5, 'primary'),
            // Signal pylons marking the lane (emissive beacons)
            B(-5, 2.5, -6, 1, 5, 1, 'trim'), B(5, 2.5, -6, 1, 5, 1, 'trim'),
            B(-5, 2.5, 14, 1, 5, 1, 'trim'), B(5, 2.5, 14, 1, 5, 1, 'trim'),
            // Ring-fragment in the sky? No — fallen fragment embedded in sand
            B(24, 3, 34, 12, 6, 8, 'platform'), B(24, 6.8, 34, 12, 1.6, 8, 'trim'),
            // Foil-like waterline shimmer strips (non-solid)
            B(-10, 0.15, -48, 20, 0.3, 3, 'pad', false), B(12, 0.15, -44, 16, 0.3, 2.5, 'pad', false)
        ],
        jumpPads: [
            { x: -14, y: 0, z: 30, vx: 0, vy: 24, vz: 0, radius: 2.4 },
            { x: 14, y: 0, z: 30, vx: 0, vy: 24, vz: 0, radius: 2.4 }
        ],
        hazards: [],
        playerSpawn: [0, 0, -52],
        friendlySpawns: [[-6, 0, -50], [6, 0, -50], [-12, 0, -46], [12, 0, -46], [0, 0, -46], [-3, 0, -44]],
        enemySpawns: [[-14, 0, -28], [14, 0, -28], [0, 0, -12], [-18, 0, 4], [18, 0, 4], [0, 0, 20], [0, 2, 46]],
        rtsCamera: { pos: [0, 60, -70], target: [0, 0, 10] },
        extraction: { x: 0, y: 2, z: 46, r: 7, label: 'LIGHT BRIDGE' }
    }),

    op_silent_vault: Object.assign({}, baseMap, {
        id: 'op_silent_vault',
        name: 'SILENT VAULT',
        tagline: 'Land soft on the black-sand shore, thread the drowned tunnel, wake the vault.',
        accent: '#5f7cff',
        clearColor: [0.01, 0.03, 0.07, 1],
        fogColor: [0.04, 0.08, 0.18],
        fogDensity: 0.011,
        hemiColor: [0.55, 0.65, 1.0],
        hemiIntensity: 0.7,
        dirColor: [0.5, 0.6, 1.0],
        dirIntensity: 0.6,
        floorColor: [0.16, 0.15, 0.14],
        floorEmissive: [0.01, 0.02, 0.04],
        palette: {
            primary: [0.16, 0.17, 0.22],
            primaryEmissive: [0.02, 0.03, 0.07],
            platform: [0.20, 0.22, 0.30],
            platformEmissive: [0.03, 0.05, 0.10],
            trim: [0.35, 0.45, 1.0],
            trimEmissive: [0.15, 0.2, 0.7],
            pad: [0.0, 0.85, 0.75],
            padEmissive: [0.0, 0.5, 0.4]
        },
        blocks: [
            ...perimeterWalls(62, 5, 'primary'),
            // Landing shore rocks
            B(-14, 4, -44, 8, 8, 8), B(12, 3, -46, 6, 6, 6),
            // Drowned tunnel (narrow, z -36..-8)
            B(-7, 3, -22, 6, 6, 32), B(7, 3, -22, 6, 6, 32),
            B(0, 5.5, -38, 20, 1.5, 2.5, 'platform'),
            // Vault antechamber pillars
            B(-12, 6, 2, 5, 12, 5), B(12, 6, 2, 5, 12, 5),
            B(-12, 6, 20, 5, 12, 5), B(12, 6, 20, 5, 12, 5),
            // Map-room dais + beam + halo rings
            B(0, 1, 34, 14, 2, 14, 'platform'),
            B(0, 5, 34, 2.5, 8, 2.5, 'trim'),
            B(-9, 1.2, 44, 6, 2.4, 2, 'platform'), B(9, 1.2, 44, 6, 2.4, 2, 'platform'),
            B(0, 9.5, 34, 10, 1, 10, 'trim'),
            B(0, 0.4, 34, 12, 0.8, 12, 'trim', false),
            // Rubble cover inside vault
            B(-6, 1, 12, 5, 2, 4), B(6, 1, 26, 4, 2, 5),
            B(4, 0.8, 0, 3, 1.6, 3), B(-5, 0.8, 18, 3, 1.6, 3),
            // Tunnel mouth frame + drowned gate teeth
            B(-7, 6, -36, 2, 12, 2, 'trim'), B(7, 6, -36, 2, 12, 2, 'trim'),
            B(0, 12.5, -36, 16, 2, 2, 'trim'),
            B(-4, 1, -30, 1.5, 2, 1.5), B(4, 1, -30, 1.5, 2, 1.5),
            B(-2.5, 0.5, -24, 1.2, 1, 12, 'platform'), B(2.5, 0.5, -24, 1.2, 1, 12, 'platform'),
            // Sunken statues flanking the approach
            B(-14, 3, -8, 4, 6, 4, 'platform'), B(-14, 7.5, -8, 3, 3, 3, 'trim'),
            B(14, 3, -8, 4, 6, 4, 'platform'), B(14, 7.5, -8, 3, 3, 3, 'trim'),
            // Vault antechamber braziers + floor inlay
            B(-12, 1, 2, 2.5, 2, 2.5, 'trim'), B(12, 1, 2, 2.5, 2, 2.5, 'trim'),
            B(0, 0.35, 14, 6, 0.7, 6, 'trim', false),
            // Rear gallery overlook (low balcony stubs)
            B(-14, 2, 38, 5, 4, 5), B(14, 2, 38, 5, 4, 5),
            // Kelp-strand light strips along the tunnel floor
            B(-3.5, 0.3, -22, 0.8, 0.6, 24, 'trim', false), B(3.5, 0.3, -22, 0.8, 0.6, 24, 'trim', false)
        ],
        jumpPads: [
            { x: 0, y: 0, z: -8, vx: 0, vy: 22, vz: 10, radius: 2.4 }
        ],
        hazards: [],
        playerSpawn: [0, 0, -52],
        friendlySpawns: [[-5, 0, -50], [5, 0, -50], [-10, 0, -46], [10, 0, -46], [0, 0, -46], [3, 0, -44]],
        enemySpawns: [[-4, 0, -30], [4, 0, -30], [0, 0, -16], [-10, 0, 6], [10, 0, 6], [0, 0, 28], [0, 2, 34]],
        rtsCamera: { pos: [0, 58, -66], target: [0, 0, 10] },
        extraction: { x: 0, y: 2, z: 34, r: 6, label: 'MAP ROOM' }
    }),

    op_the_stacks: Object.assign({}, baseMap, {
        id: 'op_the_stacks',
        name: 'THE STACKS',
        tagline: 'Shelf-canyons of the drowned archive. Something nests between the aisles.',
        accent: '#4dff88',
        clearColor: [0.01, 0.06, 0.03, 1],
        fogColor: [0.04, 0.12, 0.06],
        fogDensity: 0.013,
        hemiColor: [0.6, 1.0, 0.7],
        hemiIntensity: 0.75,
        dirColor: [0.5, 1.0, 0.6],
        dirIntensity: 0.65,
        floorColor: [0.08, 0.12, 0.08],
        floorEmissive: [0.01, 0.04, 0.01],
        palette: {
            primary: [0.10, 0.14, 0.10],
            primaryEmissive: [0.01, 0.05, 0.01],
            platform: [0.14, 0.18, 0.12],
            platformEmissive: [0.02, 0.06, 0.02],
            trim: [0.25, 1.0, 0.5],
            trimEmissive: [0.1, 0.55, 0.2],
            pad: [0.0, 0.85, 0.75],
            padEmissive: [0.0, 0.5, 0.4]
        },
        blocks: [
            ...perimeterWalls(62, 6, 'primary'),
            // Shelf rows: tall stacks with 8-wide aisles (aisles at x -4..4, -28..-20, 20..28)
            B(-14, 8, -30, 12, 16, 30), B(14, 8, -30, 12, 16, 30),
            B(-34, 8, -30, 12, 16, 30), B(34, 8, -30, 12, 16, 30),
            B(-14, 8, 6, 12, 16, 30), B(14, 8, 6, 12, 16, 30),
            B(-34, 8, 6, 12, 16, 30), B(34, 8, 6, 12, 16, 30),
            B(-14, 7, 36, 12, 14, 22), B(14, 7, 36, 12, 14, 22),
            // Glowing index rails down the aisles
            B(0, 0.8, -30, 1.2, 1.6, 26, 'trim'),
            B(0, 0.8, 6, 1.2, 1.6, 26, 'trim'),
            B(-24, 0.8, -12, 1.2, 1.6, 26, 'trim'),
            B(24, 0.8, -12, 1.2, 1.6, 26, 'trim'),
            // Index core dais at the far end
            B(0, 1, 48, 16, 2, 10, 'platform'),
            B(0, 6, 48, 3, 10, 3, 'trim'),
            B(0, 11, 48, 8, 1.2, 8, 'platform'),
            B(0, 0.35, 48, 18, 0.7, 12, 'trim', false),
            // Shelf end-caps with glyph plates
            B(-14, 8, -44, 12, 16, 2, 'platform'), B(14, 8, -44, 12, 16, 2, 'platform'),
            B(-14, 3, -44, 4, 1.2, 0.6, 'trim'), B(14, 3, -44, 4, 1.2, 0.6, 'trim'),
            B(-14, 8, 20, 12, 16, 2, 'platform'), B(14, 8, 20, 12, 16, 2, 'platform'),
            // Toppled shelf barricades mid-aisle
            B(-2, 1, -14, 4, 2, 3, 'platform'), B(2, 1, 2, 4, 2, 3, 'platform'),
            B(-24, 1, 2, 4, 2, 3, 'platform'), B(24, 1, 2, 4, 2, 3, 'platform'),
            // Hanging index chains (visual)
            B(-4, 12, -30, 1, 12, 1, 'trim'), B(4, 12, -30, 1, 12, 1, 'trim'),
            B(-4, 12, 6, 1, 12, 1, 'trim'), B(4, 12, 6, 1, 12, 1, 'trim'),
            // Nest pods (organic lumps the swarm burst from)
            B(-8, 1.5, -36, 3, 3, 3, 'platform'), B(8, 1.5, -36, 3, 3, 3, 'platform'),
            B(-6, 1.2, 36, 2.4, 2.4, 2.4, 'platform'), B(6, 1.2, 36, 2.4, 2.4, 2.4, 'platform'),
            // Skylight shafts (open ceiling slits with glow trim)
            B(-8, 14.5, -12, 2, 1, 20, 'trim'), B(8, 14.5, -12, 2, 1, 20, 'trim'),
            B(-8, 14.5, 24, 2, 1, 20, 'trim'), B(8, 14.5, 24, 2, 1, 20, 'trim')
        ],
        jumpPads: [
            { x: 0, y: 0, z: -44, vx: 0, vy: 22, vz: 12, radius: 2.4 },
            { x: 0, y: 0, z: 24, vx: 0, vy: 22, vz: 12, radius: 2.4 }
        ],
        hazards: [],
        playerSpawn: [0, 0, -52],
        friendlySpawns: [[-4, 0, -50], [4, 0, -50], [-8, 0, -48], [8, 0, -48], [0, 0, -48], [2, 0, -46]],
        enemySpawns: [[0, 0, -32], [-24, 0, -16], [24, 0, -16], [0, 0, 2], [-24, 0, 18], [24, 0, 18], [0, 0, 38]],
        rtsCamera: { pos: [0, 62, -68], target: [0, 0, 12] },
        extraction: { x: 0, y: 2, z: 48, r: 6, label: 'INDEX CORE' }
    }),

    op_pale_city: Object.assign({}, baseMap, {
        id: 'op_pale_city',
        name: 'PALE CITY',
        tagline: 'A dead colony street under a pale sky. Reach the monument. End the siege.',
        accent: '#c9a7ff',
        clearColor: [0.05, 0.04, 0.09, 1],
        fogColor: [0.10, 0.08, 0.18],
        fogDensity: 0.009,
        hemiColor: [0.75, 0.7, 1.0],
        hemiIntensity: 0.8,
        dirColor: [0.85, 0.8, 1.0],
        dirIntensity: 0.7,
        floorColor: [0.13, 0.12, 0.16],
        floorEmissive: [0.02, 0.02, 0.04],
        palette: {
            primary: [0.16, 0.15, 0.20],
            primaryEmissive: [0.03, 0.03, 0.06],
            platform: [0.22, 0.20, 0.26],
            platformEmissive: [0.04, 0.04, 0.08],
            trim: [0.75, 0.6, 1.0],
            trimEmissive: [0.35, 0.25, 0.6],
            pad: [0.0, 0.85, 0.75],
            padEmissive: [0.0, 0.5, 0.4]
        },
        blocks: [
            ...perimeterWalls(62, 7, 'primary'),
            // Street canyon: hab blocks left and right, gaps as side alleys
            B(-20, 9, -38, 16, 18, 20), B(20, 9, -38, 16, 18, 20),
            B(-20, 7, -8, 16, 14, 20), B(20, 7, -8, 16, 14, 20),
            B(-20, 8, 22, 16, 16, 20), B(20, 8, 22, 16, 16, 20),
            // Barricades and wrecks in the street
            B(-5, 1.2, -28, 5, 2.4, 2, 'platform'), B(5, 1.2, -12, 5, 2.4, 2, 'platform'),
            B(-4, 1, 4, 4, 2, 5), B(5, 1, 18, 5, 2, 4),
            B(0, 1.2, 32, 8, 2.4, 2, 'platform'),
            // Monument plaza: pillar ring + central spire
            B(0, 2, 48, 18, 4, 10, 'platform'),
            B(-7, 6, 48, 2.5, 12, 2.5, 'trim'), B(7, 6, 48, 2.5, 12, 2.5, 'trim'),
            B(0, 9, 48, 3, 18, 3, 'trim'),
            B(0, 13.5, 48, 10, 1, 10, 'platform'),
            // Dropship pad markings
            B(-4, 0.5, 56, 2, 1, 6, 'pad'), B(4, 0.5, 56, 2, 1, 6, 'pad'),
            // Rooftop billboards + antennae (skyline detail)
            B(-20, 19.5, -38, 6, 1, 0.8, 'trim'), B(20, 19.5, -38, 6, 1, 0.8, 'trim'),
            B(-20, 16, -8, 1, 8, 1, 'trim'), B(20, 16, 8, 1, 8, 1, 'trim'),
            B(0, 2, -8, 10, 4, 2, 'platform'),
            // Street lamps down the canyon (emissive posts)
            B(-9, 2.5, -20, 1, 5, 1, 'trim'), B(9, 2.5, -20, 1, 5, 1, 'trim'),
            B(-9, 2.5, 4, 1, 5, 1, 'trim'), B(9, 2.5, 4, 1, 5, 1, 'trim'),
            B(-9, 2.5, 28, 1, 5, 1, 'trim'), B(9, 2.5, 28, 1, 5, 1, 'trim'),
            // Side-alley gates (arch frames over alleys)
            B(-12, 4, -38, 1.5, 8, 12, 'trim'), B(12, 4, -38, 1.5, 8, 12, 'trim'),
            B(-12, 4, 22, 1.5, 8, 12, 'trim'), B(12, 4, 22, 1.5, 8, 12, 'trim'),
            // Plaza crowd barriers + wrecked barricade truck
            B(-12, 1, 40, 8, 2, 2, 'platform'), B(12, 1, 40, 8, 2, 2, 'platform'),
            B(0, 1.5, 38, 6, 3, 3, 'primary')
        ],
        jumpPads: [
            { x: -12, y: 0, z: 8, vx: 6, vy: 22, vz: 0, radius: 2.4 },
            { x: 12, y: 0, z: 8, vx: -6, vy: 22, vz: 0, radius: 2.4 }
        ],
        hazards: [],
        playerSpawn: [0, 0, -52],
        friendlySpawns: [[-5, 0, -50], [5, 0, -50], [-10, 0, -47], [10, 0, -47], [0, 0, -47], [3, 0, -45]],
        enemySpawns: [[0, 0, -30], [-8, 0, -14], [8, 0, -14], [0, 0, 2], [-10, 0, 20], [10, 0, 20], [0, 2, 48]],
        rtsCamera: { pos: [0, 60, -70], target: [0, 0, 12] },
        extraction: { x: 0, y: 4, z: 48, r: 7, label: 'MONUMENT PAD' }
    })
};

export const CAMPAIGN_MAP_LIST = [
    CAMPAIGN_MAPS.op_autumns_wake,
    CAMPAIGN_MAPS.op_ringfall_beach,
    CAMPAIGN_MAPS.op_silent_vault,
    CAMPAIGN_MAPS.op_the_stacks,
    CAMPAIGN_MAPS.op_pale_city
];

export const OP_MISSIONS = [
    {
        track: 'OP', num: 1,
        title: 'OP 1 · AUTUMN\u2019S WAKE',
        map: 'op_autumns_wake',
        briefing: 'The colony ship is lost — reactor going critical, hull coming apart. Fight corridor to corridor toward the lifeboat bay while the ship burns around you.',
        objective: 'Push through the reactor deck and reach the lifeboat bay.',
        blocks: [
            { x: -11, y: 3, z: 18, w: 2, h: 3, d: 8, style: 'trim' },
            { x: 11, y: 3, z: -6, w: 2, h: 3, d: 8, style: 'trim' }
        ],
        waves: [
            { soldiers: 3, wildlife: 0, cue: 'HOLDOUT · ship security has gone rogue near the first chicane. Break through before the fire spreads.', spawns: [[0, 0, -28], [-6, 0, -24], [6, 0, -24]] },
            { soldiers: 2, wildlife: 1, cue: 'REACTOR DECK · two rifles screen a feral stowaway by the core. Mind the burning deck plates.', spawns: [[-6, 0, 4], [6, 0, 4], [0, 0, 10]] },
            { soldiers: 3, wildlife: 0, cue: 'LIFEBOAT BAY · the last security detail guards the pods. Punch through and board.', spawns: [[-6, 0, 28], [6, 0, 28], [0, 0, 40]] }
        ],
        extraction: { x: 0, y: 0, z: 48, r: 6, label: 'LIFEBOAT BAY' }
    },
    {
        track: 'OP', num: 2,
        title: 'OP 2 · RINGFALL BEACH',
        map: 'op_ringfall_beach',
        briefing: 'Combat drop onto a burning ring-world shore. Cross the spire field under fire, breach the gate, and take the light bridge before the ring wakes up.',
        objective: 'Storm the beach, breach the arch gate, take the light bridge.',
        blocks: [
            { x: 0, y: 1, z: -20, w: 8, h: 2, d: 3, style: 'platform' },
            { x: -16, y: 1, z: 12, w: 6, h: 2, d: 6, style: 'primary' }
        ],
        waves: [
            { soldiers: 3, wildlife: 0, cue: 'BEACHHEAD · entrenched rifles behind the first spires. Use the rocks, keep moving up-beach.', spawns: [[-14, 0, -28], [14, 0, -28], [0, 0, -20]] },
            { soldiers: 2, wildlife: 2, cue: 'ROCK GARDEN · rifles hold the bunkers while native fauna rush the gaps. Split their formation.', spawns: [[-12, 0, -2], [12, 0, 8], [-18, 0, 4], [18, 0, 4]] },
            { soldiers: 2, wildlife: 1, cue: 'GATE GUARD · the last detail holds the arch. Break it and run the bridge.', spawns: [[-6, 0, 22], [6, 0, 22], [0, 0, 30]] }
        ],
        extraction: { x: 0, y: 2, z: 46, r: 7, label: 'LIGHT BRIDGE' }
    },
    {
        track: 'OP', num: 3,
        title: 'OP 3 · SILENT VAULT',
        map: 'op_silent_vault',
        briefing: 'Land soft, stay quiet. Thread the drowned tunnel into the vault antechamber and wake what sleeps on the map-room dais.',
        objective: 'Infiltrate the vault and reach the map room.',
        blocks: [
            { x: 0, y: 3.5, z: 34, w: 6, h: 1.5, d: 6, style: 'trim' },
            { x: -7, y: 2, z: -22, w: 1.4, h: 4, d: 10, style: 'pad' }
        ],
        waves: [
            { soldiers: 2, wildlife: 1, cue: 'SHORELINE · a pair of scouts and something feral patrol the tunnel mouth. Drop them quietly.', spawns: [[-4, 0, -32], [4, 0, -32], [0, 0, -26]] },
            { soldiers: 2, wildlife: 1, cue: 'ANTECHAMBER · vault wardens between the pillars, fauna in the dark corners. Clear both.', spawns: [[-8, 0, 8], [8, 0, 8], [0, 0, 16]] },
            { soldiers: 1, wildlife: 2, cue: 'MAP ROOM · one warden and two nest-guards coil around the dais. Take the room.', spawns: [[0, 0, 28], [-8, 0, 32], [8, 0, 32]] }
        ],
        extraction: { x: 0, y: 2, z: 34, r: 6, label: 'MAP ROOM' }
    },
    {
        track: 'OP', num: 4,
        title: 'OP 4 · THE STACKS',
        map: 'op_the_stacks',
        briefing: 'The archive goes down forever and something nests in it. Sweep the aisles shelf by shelf — the index core is at the far end, and it is awake.',
        objective: 'Sweep the shelf aisles and reach the index core.',
        blocks: [
            { x: 0, y: 1, z: 38, w: 8, h: 2, d: 4, style: 'trim' },
            { x: -12, y: 2, z: -6, w: 4, h: 4, d: 4, style: 'platform' }
        ],
        waves: [
            { soldiers: 1, wildlife: 3, cue: 'AISLE ONE · mostly fauna in the first stacks, one rifle herding them. Burn the nest pockets.', spawns: [[0, 0, -32], [-20, 0, -24], [20, 0, -24], [0, 0, -24]] },
            { soldiers: 2, wildlife: 2, cue: 'AISLE TWO · rifles on the rails, fauna on the floor. Watch the cross-aisles.', spawns: [[-8, 0, 0], [8, 0, 0], [-20, 0, 8], [20, 0, 8]] },
            { soldiers: 2, wildlife: 3, cue: 'INDEX CORE · the swarm guards the core with two rifles in support. End it.', spawns: [[-10, 0, 34], [10, 0, 34], [0, 0, 40], [-4, 0, 44], [4, 0, 44]] }
        ],
        extraction: { x: 0, y: 2, z: 48, r: 6, label: 'INDEX CORE' }
    },
    {
        track: 'OP', num: 5,
        title: 'OP 5 · PALE CITY',
        map: 'op_pale_city',
        briefing: 'One street left in the colony. Run the canyon, hold the barricades, and take the monument pad while the siege closes in.',
        objective: 'Run the canyon, break the siege, take the monument pad.',
        blocks: [
            { x: 0, y: 1.5, z: -38, w: 10, h: 3, d: 2.5, style: 'platform' },
            { x: -12, y: 8, z: 48, w: 2, h: 16, d: 2, style: 'trim' }
        ],
        waves: [
            { soldiers: 3, wildlife: 0, cue: 'STREET SWEEP · three rifles work the barricades. Flank through the alleys.', spawns: [[-6, 0, -30], [6, 0, -30], [0, 0, -24]] },
            { soldiers: 2, wildlife: 2, cue: 'CROSSFIRE · rifles high on the hab ledges, fauna rushing the street. Keep moving.', spawns: [[-10, 0, 2], [10, 0, 2], [-4, 0, 10], [4, 0, 10]] },
            { soldiers: 3, wildlife: 2, cue: 'MONUMENT · the siege converges on the plaza. Break it and board the pad.', spawns: [[-8, 4, 48], [8, 4, 48], [0, 0, 38], [-12, 0, 42], [12, 0, 42]] }
        ],
        extraction: { x: 0, y: 4, z: 48, r: 7, label: 'MONUMENT PAD' }
    }
];

