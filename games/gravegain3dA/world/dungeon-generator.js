(function () {
    'use strict';

    // Tile codes. 0/1/2/3 are legacy (floor/wall/water/poison) and keep their
    // original rendering. 4-9 are theme hazards, rendered as tinted overlays
    // by game-runtime (see buildDungeonLayer hazard block).
    var TILE = {
        FLOOR: 0, WALL: 1, WATER: 2, TOXIC: 3, LAVA: 4,
        CRYSTAL: 5, SAND: 6, BONE: 7, METAL: 8, SPARK: 9
    };

    // Per-theme dungeon config. atmosphere is consumed by game-runtime:
    //   scene.fog.color/density <- fogColor/fogDensity,
    //   scene.background        <- fogColor,
    //   ambientLight.color      <- ambientColor.
    var THEMES = {
        metallic_ship: {
            label: 'Metallic Ship',
            roomBonus: 2,
            roomWeights: { normal: 3, graveyard: 1, treasury: 2, lab: 3, armory: 2 },
            hazards: [8, 8, 2],
            graveHazards: [8],
            corridorWidth: [2, 2],
            ceilingRange: [144, 210],
            terrain: { maxLevel: 2, tierDivisor: 2 },
            atmosphere: { fogColor: 0x0a1628, fogDensity: 0.0026, ambientColor: 0x4a6fa5 }
        },
        elven_grove: {
            label: 'Elven Grove',
            roomBonus: 3,
            roomWeights: { normal: 3, graveyard: 2, treasury: 2, lab: 2, grove: 3 },
            hazards: [2, 5, 2],
            graveHazards: [2, 5],
            corridorWidth: [2, 3],
            ceilingRange: [168, 240],
            terrain: { maxLevel: 4, tierDivisor: 2 },
            atmosphere: { fogColor: 0x06231c, fogDensity: 0.0028, ambientColor: 0x2dd4bf }
        },
        dwarven_vault: {
            label: 'Dwarven Vault',
            roomBonus: 2,
            roomWeights: { normal: 3, graveyard: 1, treasury: 3, lab: 2, forge: 3 },
            hazards: [4, 9, 4],
            graveHazards: [4],
            corridorWidth: [2, 2],
            ceilingRange: [160, 232],
            terrain: { maxLevel: 4, tierDivisor: 1 },
            atmosphere: { fogColor: 0x2a1206, fogDensity: 0.0028, ambientColor: 0xf59e0b }
        },
        orc_wastes: {
            label: 'Orc Wastes',
            roomBonus: 2,
            roomWeights: { normal: 4, graveyard: 2, treasury: 1, lab: 1, arena: 3 },
            hazards: [6, 9, 6],
            graveHazards: [6, 9],
            corridorWidth: [2, 2],
            ceilingRange: [148, 216],
            terrain: { maxLevel: 3, tierDivisor: 2 },
            atmosphere: { fogColor: 0x2b0d0d, fogDensity: 0.0031, ambientColor: 0xef4444 }
        },
        toxic_catacombs: {
            label: 'Toxic Catacombs',
            roomBonus: 2,
            roomWeights: { normal: 3, graveyard: 2, treasury: 1, lab: 4 },
            hazards: [3, 3, 2],
            graveHazards: [3],
            corridorWidth: [1, 2],
            ceilingRange: [136, 188],
            terrain: { maxLevel: 2, tierDivisor: 2 },
            atmosphere: { fogColor: 0x0b2b12, fogDensity: 0.0036, ambientColor: 0x22c55e }
        },
        stone_crypt: {
            label: 'Stone Crypt',
            roomBonus: 2,
            roomWeights: { normal: 3, graveyard: 3, treasury: 2, lab: 1, armory: 1, sanctum: 1 },
            hazards: [7, 2, 7],
            graveHazards: [7, 7, 2],
            corridorWidth: [1, 2],
            ceilingRange: [152, 232],
            terrain: { maxLevel: 3, tierDivisor: 2 },
            // Cool slate fog + warm torch accents (courtyard / keep concept art).
            atmosphere: {
                fogColor: 0x0a1218, fogDensity: 0.0034, ambientColor: 0x3d5566,
                accentColor: 0xe8a060, glowColor: 0xffb070
            }
        },
        citadel_darkness: {
            label: 'Citadel of Darkness',
            roomBonus: 3,
            roomWeights: { normal: 3, graveyard: 3, treasury: 2, lab: 2, sanctum: 2 },
            hazards: [7, 4, 9],
            graveHazards: [7, 4],
            corridorWidth: [2, 3],
            ceilingRange: [168, 248],
            terrain: { maxLevel: 4, tierDivisor: 2 },
            atmosphere: {
                fogColor: 0x10061c, fogDensity: 0.0033, ambientColor: 0x6b4fa0,
                accentColor: 0xd4a574, glowColor: 0xc4b5fd
            }
        }
    };

    var DEFAULT_THEME = 'stone_crypt';

    var HAZARD_LEGEND = {
        2: { name: 'water', color: 0x1d4ed8 },
        3: { name: 'toxic', color: 0x22c55e },
        4: { name: 'lava', color: 0xef4416, emissive: true },
        5: { name: 'crystal', color: 0x2dd4bf, emissive: true },
        6: { name: 'sand', color: 0xc2a165 },
        7: { name: 'bone', color: 0xd6d3d1 },
        8: { name: 'metal', color: 0x64748b },
        9: { name: 'sparkite', color: 0xf43f5e, emissive: true }
    };

    function resolveTheme(theme) {
        if (typeof theme === 'string' && THEMES[theme]) return theme;
        return DEFAULT_THEME;
    }

    function themeConfig(theme) {
        var cfg = THEMES[theme] || THEMES[DEFAULT_THEME];
        if (!cfg.ceilingRange) cfg.ceilingRange = [144, 216];
        if (!cfg.label) {
            cfg.label = String(theme || DEFAULT_THEME)
                .replace(/_/g, ' ')
                .replace(/\b\w/g, function (c) { return c.toUpperCase(); });
        }
        return cfg;
    }

    function pickWeighted(weights) {
        var total = 0;
        var k;
        for (k in weights) { if (weights.hasOwnProperty(k)) total += weights[k]; }
        var roll = Math.random() * total;
        for (k in weights) {
            if (!weights.hasOwnProperty(k)) continue;
            roll -= weights[k];
            if (roll <= 0) return k;
        }
        return 'normal';
    }

    function pickRoomDimensions(archetype) {
        if (archetype === 'gallery') {
            const horiz = Math.random() < 0.5;
            const longSide = 12 + Math.floor(Math.random() * 5); // 12..16
            const shortSide = 6 + Math.floor(Math.random() * 3); // 6..8
            return horiz ? { w: longSide, h: shortSide } : { w: shortSide, h: longSide };
        }
        if (archetype === 'cathedral') {
            return {
                w: 11 + Math.floor(Math.random() * 5), // 11..15
                h: 11 + Math.floor(Math.random() * 5)
            };
        }
        if (archetype === 'courtyard') {
            // Wide vaulted yard (concept-art cavern courtyard).
            return {
                w: 12 + Math.floor(Math.random() * 5), // 12..16
                h: 12 + Math.floor(Math.random() * 5)
            };
        }
        if (archetype === 'keep') {
            // Multi-zone keep footprint (great hall scale).
            return {
                w: 10 + Math.floor(Math.random() * 4), // 10..13
                h: 9 + Math.floor(Math.random() * 4)
            };
        }
        if (archetype === 'compact') {
            return {
                w: 6 + Math.floor(Math.random() * 3), // 6..8
                h: 6 + Math.floor(Math.random() * 3)
            };
        }
        // standard
        return {
            w: 8 + Math.floor(Math.random() * 4), // 8..11
            h: 8 + Math.floor(Math.random() * 4)
        };
    }

    class DungeonGenerator {
        constructor() {
            this.gridSize = 70;
            this.tileSize = 48;
            this.stepH = 24;
        }

        generate(floorNum, theme) {
            floorNum = Math.max(1, Number(floorNum) || 1);
            theme = resolveTheme(theme);
            var cfg = themeConfig(theme);
            var gridSize = this.gridSize;
            var grid = Array(gridSize).fill(null).map(() => Array(gridSize).fill(TILE.WALL));
            var heights = new Int8Array(gridSize * gridSize);
            var ceilings = new Uint16Array(gridSize * gridSize);
            var biomeMap = new Uint8Array(gridSize * gridSize);
            var roomTiles = new Uint8Array(gridSize * gridSize);
            const rooms = [];
            const roomCount = 12 + Math.min(6, floorNum) + (cfg.roomBonus || 0);

            // Place varied room archetypes with a >= 2-tile wall buffer so
            // corridors always have room to ramp smoothly between heights.
            // courtyard/keep mirror the cavern-yard and cutaway-keep concept art.
            const archetypes = [
                'standard', 'gallery', 'cathedral', 'courtyard',
                'compact', 'keep', 'gallery', 'standard'
            ];
            for (let attempt = 0; attempt < roomCount * 10 && rooms.length < roomCount; attempt++) {
                const archetype = rooms.length === 0
                    ? 'standard'
                    : archetypes[(rooms.length + attempt) % archetypes.length];
                const dims = pickRoomDimensions(archetype);
                const w = dims.w;
                const h = dims.h;
                if (w >= gridSize - 6 || h >= gridSize - 6) continue;
                const x = Math.floor(Math.random() * (gridSize - w - 4)) + 2;
                const y = Math.floor(Math.random() * (gridSize - h - 4)) + 2;

                let overlaps = false;
                for (const r of rooms) {
                    if (x < r.x + r.w + 2 && x + w + 2 > r.x && y < r.y + r.h + 2 && y + h + 2 > r.y) {
                        overlaps = true;
                        break;
                    }
                }

                if (!overlaps) {
                    const rType = rooms.length === 0 ? 'spawn' : pickWeighted(cfg.roomWeights);
                    rooms.push({
                        x, y, w, h,
                        cx: x + Math.floor(w / 2),
                        cy: y + Math.floor(h / 2),
                        type: rType,
                        archetype: archetype,
                        level: 0,
                        biome: theme,
                        biomeIndex: 0
                    });

                    for (let rx = x; rx < x + w; rx++) {
                        for (let ry = y; ry < y + h; ry++) {
                            grid[rx][ry] = TILE.FLOOR;
                            heights[ry * gridSize + rx] = 0;
                            roomTiles[ry * gridSize + rx] = 1;
                        }
                    }
                }
            }

            if (rooms.length === 0) {
                const fx = Math.floor(gridSize / 2) - 5;
                const fy = Math.floor(gridSize / 2) - 5;
                rooms.push({
                    x: fx, y: fy, w: 10, h: 10, cx: fx + 5, cy: fy + 5,
                    type: 'spawn', archetype: 'standard', level: 0, biome: theme, biomeIndex: 0
                });
                for (let rx = fx; rx < fx + 10; rx++) {
                    for (let ry = fy; ry < fy + 10; ry++) {
                        grid[rx][ry] = TILE.FLOOR;
                        roomTiles[ry * gridSize + rx] = 1;
                    }
                }
            }

            if (rooms.length === 1) {
                // Guarantee at least two distinct rooms so stairs down is never spawn.
                const r0 = rooms[0];
                const sx = r0.x + r0.w + 4 < gridSize - 8 ? r0.x + r0.w + 3 : Math.max(2, r0.x - 9);
                const sy = r0.y;
                rooms.push({
                    x: sx, y: sy, w: 7, h: 7, cx: sx + 3, cy: sy + 3,
                    type: 'safespace', archetype: 'compact', level: 1, biome: theme, biomeIndex: 0
                });
                for (let rx = sx; rx < sx + 7; rx++) {
                    for (let ry = sy; ry < sy + 7; ry++) {
                        grid[rx][ry] = TILE.FLOOR;
                        roomTiles[ry * gridSize + rx] = 1;
                    }
                }
            }

            // Build nearest-neighbor spanning tree from spawn (room 0) first,
            // then choose the deepest leaf room as the Stairs Downwards destination.
            const connected = new Set([0]);
            const roomEdges = [];
            while (connected.size < rooms.length) {
                let best = null;
                for (const from of connected) {
                    for (let to = 0; to < rooms.length; to++) {
                        if (connected.has(to)) continue;
                        const a = rooms[from], b = rooms[to];
                        const dist = Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy);
                        const score = dist + Math.random() * 0.25;
                        if (!best || score < best.score) best = { from, to, score, dist };
                    }
                }
                if (!best) break;
                roomEdges.push(best);
                connected.add(best.to);
            }

            const adjacency = rooms.map(() => []);
            roomEdges.forEach(({ from, to }) => {
                adjacency[from].push(to);
                adjacency[to].push(from);
            });

            const depths = Array(rooms.length).fill(-1);
            const depthQueue = [0];
            depths[0] = 0;
            for (let qi = 0; qi < depthQueue.length; qi++) {
                const from = depthQueue[qi];
                for (const to of adjacency[from]) {
                    if (depths[to] >= 0) continue;
                    depths[to] = depths[from] + 1;
                    depthQueue.push(to);
                }
            }

            const spawn = rooms[0];
            let finaleIndex = 1;
            let bestExitScore = -Infinity;
            for (let i = 1; i < rooms.length; i++) {
                const r = rooms[i];
                const manhattan = Math.abs(r.cx - spawn.cx) + Math.abs(r.cy - spawn.cy);
                const leafBonus = adjacency[i].length === 1 ? 12 : 0;
                const score = (depths[i] || 0) * 10 + manhattan + leafBonus;
                if (score > bestExitScore) {
                    bestExitScore = score;
                    finaleIndex = i;
                }
            }

            const stairsRoom = rooms[finaleIndex];
            stairsRoom.type = (floorNum % 3 === 0) ? 'boss' : 'safespace';
            stairsRoom.hasStairsDown = true;

            // --- Multi-biome zones within the same level (2-3 distinct biomes) ---
            const allThemeKeys = Object.keys(THEMES);
            const otherKeys = allThemeKeys.filter(k => k !== theme);
            // Deterministic-friendly shuffle using Math.random so seeded runs vary cleanly
            for (let i = otherKeys.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                const tmp = otherKeys[i];
                otherKeys[i] = otherKeys[j];
                otherKeys[j] = tmp;
            }
            const targetBiomes = rooms.length >= 8 ? 3 : 2;
            const biomes = [theme];
            for (let i = 0; i < otherKeys.length && biomes.length < targetBiomes; i++) {
                biomes.push(otherKeys[i]);
            }

            // Pick spatial anchor rooms for each biome wing
            const anchorIndices = [0];
            if (biomes.length >= 3) {
                // Anchor 2 = stairsRoom; Anchor 1 = room farthest from both spawn and stairsRoom
                let midAnchor = -1;
                let midScore = -Infinity;
                for (let i = 1; i < rooms.length; i++) {
                    if (i === finaleIndex) continue;
                    const r = rooms[i];
                    const d0 = Math.hypot(r.cx - spawn.cx, r.cy - spawn.cy);
                    const d2 = Math.hypot(r.cx - stairsRoom.cx, r.cy - stairsRoom.cy);
                    const s = Math.min(d0, d2) + (d0 + d2) * 0.25;
                    if (s > midScore) { midScore = s; midAnchor = i; }
                }
                if (midAnchor < 0) midAnchor = Math.min(1, rooms.length - 1);
                anchorIndices.push(midAnchor, finaleIndex);
            } else {
                anchorIndices.push(finaleIndex);
            }

            for (let i = 0; i < rooms.length; i++) {
                let bestB = 0;
                let bestD = Infinity;
                const r = rooms[i];
                for (let b = 0; b < anchorIndices.length; b++) {
                    const anchor = rooms[anchorIndices[b]];
                    const d = Math.hypot(r.cx - anchor.cx, r.cy - anchor.cy);
                    if (d < bestD) { bestD = d; bestB = b; }
                }
                r.biomeIndex = bestB;
                r.biome = biomes[bestB];
                r.routeDepth = Math.max(0, depths[i] || 0);
            }

            // --- Elevation assignment along the spanning tree ---
            const terrain = cfg.terrain || { maxLevel: 3, tierDivisor: 2 };
            const maxLevel = Math.max(2, terrain.maxLevel || 3);
            const deepest = Math.max(1, ...depths);
            const levels = Array(rooms.length).fill(0);
            const bfsQ = [0];
            const visitedOrder = new Set([0]);
            for (let qi = 0; qi < bfsQ.length; qi++) {
                const from = bfsQ[qi];
                for (const to of adjacency[from]) {
                    if (visitedOrder.has(to)) continue;
                    visitedOrder.add(to);
                    bfsQ.push(to);

                    const a = rooms[from], b = rooms[to];
                    const manhattan = Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy);
                    const maxEdgeStep = Math.max(1, Math.floor(Math.max(1, manhattan - 3) / 3));
                    const targetProgress = Math.pow((depths[to] || 1) / deepest, Math.max(1, (terrain.tierDivisor || 2) / 2));
                    let desired = Math.min(maxLevel, Math.round(targetProgress * maxLevel));
                    if (to === finaleIndex && rooms.length >= 5) desired = maxLevel;
                    // Add slight dramatic variation on non-finale rooms
                    if (to !== finaleIndex && Math.random() < 0.25 && desired > 0) desired -= 1;

                    const diff = desired - levels[from];
                    const clampedDiff = Math.max(-maxEdgeStep, Math.min(maxEdgeStep, diff));
                    levels[to] = Math.max(0, Math.min(maxLevel, levels[from] + clampedDiff));
                }
            }

            for (let i = 0; i < rooms.length; i++) {
                const rm = rooms[i];
                rm.level = levels[i];
                for (let rx = rm.x; rx < rm.x + rm.w; rx++) {
                    for (let ry = rm.y; ry < rm.y + rm.h; ry++) {
                        heights[ry * gridSize + rx] = rm.level;
                    }
                }
            }

            // Dig main spanning tree corridors using local biome corridor width.
            // Occasional doglegs keep routes from reading as sterile L-elbows.
            for (const edge of roomEdges) {
                const from = rooms[edge.from], to = rooms[edge.to];
                const bCfg = themeConfig(from.biome || theme);
                const widthRange = bCfg.corridorWidth || [1, 2];
                const cw = widthRange[0] + Math.floor(Math.random() * (widthRange[1] - widthRange[0] + 1));
                const manhattan = Math.abs(from.cx - to.cx) + Math.abs(from.cy - to.cy);
                if (manhattan >= 12 && Math.random() < 0.4) {
                    const midX = Math.max(2, Math.min(gridSize - 3,
                        Math.floor((from.cx + to.cx) / 2) + (Math.floor(Math.random() * 5) - 2)));
                    const midY = Math.max(2, Math.min(gridSize - 3,
                        Math.floor((from.cy + to.cy) / 2) + (Math.floor(Math.random() * 5) - 2)));
                    const midH = Math.round(((from.level || 0) + (to.level || 0)) / 2);
                    this.digCorridor(grid, heights, from.cx, from.cy, midX, midY, cw, from.level, midH, roomTiles, maxLevel);
                    this.digCorridor(grid, heights, midX, midY, to.cx, to.cy, cw, midH, to.level, roomTiles, maxLevel);
                } else {
                    this.digCorridor(grid, heights, from.cx, from.cy, to.cx, to.cy, cw, from.level, to.level, roomTiles, maxLevel);
                }
            }

            // Optional tactical loop corridors between nearby non-exit rooms
            const routeCandidates = [];
            for (let from = 1; from < rooms.length; from++) {
                const source = rooms[from];
                if (source.hasStairsDown) continue;
                for (let to = from + 1; to < rooms.length; to++) {
                    const target = rooms[to];
                    if (target.hasStairsDown) continue;
                    if (adjacency[from].includes(to)) continue;
                    if (Math.abs((source.level || 0) - (target.level || 0)) > 2) continue;
                    const distance = Math.abs(source.cx - target.cx) + Math.abs(source.cy - target.cy);
                    if (distance >= 7 && distance <= 30) routeCandidates.push({ from, to, distance });
                }
            }
            routeCandidates.sort((a, b) => a.distance - b.distance);
            const linkedRooms = new Set();
            const linkLimit = Math.min(5, Math.max(2, Math.floor(rooms.length / 4)));
            for (const link of routeCandidates) {
                if (linkedRooms.size / 2 >= linkLimit) break;
                if (linkedRooms.has(link.from) && linkedRooms.has(link.to)) continue;
                const source = rooms[link.from], target = rooms[link.to];
                this.digCorridor(grid, heights, source.cx, source.cy, target.cx, target.cy, 2,
                    source.level || 0, target.level || 0, roomTiles, maxLevel);
                linkedRooms.add(link.from);
                linkedRooms.add(link.to);
            }

            // Helper: identify doorway tiles (room edge tiles touching outside open corridor)
            const isDoorwayZone = (tx, ty) => {
                for (let ox = -1; ox <= 1; ox++) {
                    for (let oy = -1; oy <= 1; oy++) {
                        const nx = tx + ox, ny = ty + oy;
                        if (nx < 0 || ny < 0 || nx >= gridSize || ny >= gridSize) continue;
                        if (grid[nx][ny] !== TILE.WALL && !roomTiles[ny * gridSize + nx]) return true;
                    }
                }
                return false;
            };

            // Grand hall & moat landmarks
            const grandHall = rooms.filter(r => !r.hasStairsDown &&
                (r.type === 'normal' || r.type === 'lab' || r.type === 'sanctum' || r.archetype === 'keep') &&
                r.w >= 10 && r.h >= 8)
                .sort((a, b) => b.w * b.h - a.w * a.h)[0];
            if (grandHall) grandHall.epic = 'grandhall';

            // Concept-art epic tags: courtyard yard, keep hall, torture, nave, grotto, walkway.
            const epicPool = rooms.filter(r => r !== grandHall && !r.hasStairsDown &&
                r.type !== 'spawn' && !r.epic);
            const shuffle = (arr) => {
                for (let i = arr.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
                }
                return arr;
            };
            const tagged = shuffle(epicPool.slice());
            for (let ei = 0; ei < Math.min(4, tagged.length); ei++) {
                const room = tagged[ei];
                if (room.archetype === 'courtyard') room.epic = 'courtyard';
                else if (room.archetype === 'keep' || room.type === 'armory') room.epic = room.type === 'armory' ? 'armory' : 'great_hall';
                else if (room.archetype === 'gallery') room.epic = 'crypt_nave';
                else if (room.w >= 8 && room.h >= 8 && ei % 4 === 0) room.epic = 'torture';
                else if (room.w >= 9 && room.h >= 9 && ei % 4 === 1) room.epic = 'cave_grotto';
                else if (room.w >= 8 && room.h >= 7) room.epic = 'walkway';
                else room.epic = 'raised_dais';
            }

            const moatRooms = rooms.filter(r => r !== grandHall && !r.hasStairsDown &&
                r.type !== 'spawn' && !r.epic && (r.type === 'normal' || r.type === 'lab') && r.w >= 8 && r.h >= 8);
            if (moatRooms.length && floorNum >= 2) {
                const moat = moatRooms[Math.floor(Math.random() * moatRooms.length)];
                const horizontal = moat.w >= moat.h;
                const span = horizontal ? moat.w : moat.h;
                const bridgeAt = (horizontal ? moat.x : moat.y) + 2 + Math.floor(Math.random() * Math.max(1, span - 4));
                moat.moatAxis = horizontal ? 'x' : 'z';
                moat.bridgeAt = bridgeAt;
                if (horizontal) {
                    const z = moat.y + Math.floor(moat.h / 2);
                    for (let x = moat.x + 1; x < moat.x + moat.w - 1; x++) {
                        if (Math.abs(x - bridgeAt) <= 1) continue;
                        grid[x][z] = TILE.LAVA;
                    }
                } else {
                    const x = moat.x + Math.floor(moat.w / 2);
                    for (let y = moat.y + 1; y < moat.y + moat.h - 1; y++) {
                        if (Math.abs(y - bridgeAt) <= 1) continue;
                        grid[x][y] = TILE.LAVA;
                    }
                }
                moat.epic = 'moat';
            }

            // Interior room architecture: chamfered corners, colonnade pillars,
            // courtyard terraces, raised dais / sunken basin / walkway strips.
            for (const room of rooms) {
                if (room.type === 'spawn' || room.hasStairsDown || room.epic === 'moat') continue;
                const clearOfCenter = (tx, ty) => Math.abs(tx - room.cx) > 1 || Math.abs(ty - room.cy) > 1;

                // Chamfered corners on large cathedral / courtyard rooms
                if ((room.archetype === 'cathedral' || room.archetype === 'courtyard') &&
                    room.w >= 11 && room.h >= 11) {
                    const corners = [
                        [room.x, room.y],
                        [room.x + room.w - 1, room.y],
                        [room.x, room.y + room.h - 1],
                        [room.x + room.w - 1, room.y + room.h - 1]
                    ];
                    for (const [cx0, cy0] of corners) {
                        if (!isDoorwayZone(cx0, cy0) && clearOfCenter(cx0, cy0)) {
                            grid[cx0][cy0] = TILE.WALL;
                        }
                    }
                }

                // Colonnade pillars in wide halls/cathedrals/courtyards/keeps
                if ((room.archetype === 'gallery' || room.archetype === 'cathedral' ||
                    room.archetype === 'courtyard' || room.archetype === 'keep' ||
                    room.epic === 'grandhall' || room.epic === 'crypt_nave') &&
                    room.w >= 10 && room.h >= 8) {
                    const pxL = room.x + 2;
                    const pxR = room.x + room.w - 3;
                    for (let py = room.y + 2; py < room.y + room.h - 2; py += 3) {
                        if (clearOfCenter(pxL, py) && !isDoorwayZone(pxL, py)) grid[pxL][py] = TILE.WALL;
                        if (pxR !== pxL && clearOfCenter(pxR, py) && !isDoorwayZone(pxR, py)) grid[pxR][py] = TILE.WALL;
                    }
                }

                // Courtyard: raised perimeter terraces + lower center yard
                // (matches the tiered cavern-courtyard concept art).
                if ((room.epic === 'courtyard' || room.archetype === 'courtyard') &&
                    room.w >= 11 && room.h >= 11 && room.level < maxLevel) {
                    const rim = room.level + 1;
                    for (let tx = room.x; tx < room.x + room.w; tx++) {
                        for (let ty = room.y; ty < room.y + room.h; ty++) {
                            if (grid[tx][ty] === TILE.WALL) continue;
                            const onRim = tx <= room.x + 1 || tx >= room.x + room.w - 2 ||
                                ty <= room.y + 1 || ty >= room.y + room.h - 2;
                            // Leave doorway approaches at room level.
                            if (onRim && !isDoorwayZone(tx, ty)) {
                                heights[ty * gridSize + tx] = rim;
                            }
                        }
                    }
                    // Corner stair pads so rim is reachable from the yard.
                    const stairs = [
                        [room.x + 2, room.y + 2],
                        [room.x + room.w - 3, room.y + 2],
                        [room.x + 2, room.y + room.h - 3],
                        [room.x + room.w - 3, room.y + room.h - 3]
                    ];
                    for (const [sx, sy] of stairs) {
                        if (grid[sx]?.[sy] !== TILE.WALL) heights[sy * gridSize + sx] = room.level;
                    }
                    room.epic = room.epic || 'courtyard';
                    continue;
                }

                // Walkway: raised central bridge strip with lower flanks.
                if (room.epic === 'walkway' && room.w >= 8 && room.h >= 7 && room.level < maxLevel) {
                    const midY = room.y + Math.floor(room.h / 2);
                    const pad = room.level + 1;
                    for (let tx = room.x + 1; tx < room.x + room.w - 1; tx++) {
                        if (grid[tx][midY] !== TILE.WALL) heights[midY * gridSize + tx] = pad;
                        if (midY + 1 < room.y + room.h - 1 && grid[tx][midY + 1] !== TILE.WALL) {
                            heights[(midY + 1) * gridSize + tx] = pad;
                        }
                    }
                    continue;
                }

                // Raised dais / great-hall center platform
                if ((room.epic === 'raised_dais' || room.epic === 'great_hall' || room.epic === 'grandhall') &&
                    room.w >= 8 && room.h >= 8 && room.level < maxLevel) {
                    const padW = Math.max(2, Math.floor(room.w / 3));
                    const padH = Math.max(2, Math.floor(room.h / 3));
                    const ox = room.x + Math.floor((room.w - padW) / 2);
                    const oy = room.y + Math.floor((room.h - padH) / 2);
                    for (let tx = ox; tx < ox + padW; tx++) {
                        for (let ty = oy; ty < oy + padH; ty++) {
                            if (grid[tx][ty] !== TILE.WALL) {
                                heights[ty * gridSize + tx] = room.level + 1;
                            }
                        }
                    }
                    continue;
                }

                // Interior 1-level dais or sunken pit in select rooms
                if (room.w >= 9 && room.h >= 9 && Math.random() < 0.55) {
                    const raise = room.level < maxLevel && (room.level === 0 || Math.random() < 0.6);
                    const delta = raise ? 1 : (room.level > 0 ? -1 : 0);
                    if (delta !== 0) {
                        const dx0 = room.cx - 1, dx1 = room.cx + 1;
                        const dy0 = room.cy - 1, dy1 = room.cy + 1;
                        for (let tx = dx0; tx <= dx1; tx++) {
                            for (let ty = dy0; ty <= dy1; ty++) {
                                if (grid[tx][ty] !== TILE.WALL) {
                                    heights[ty * gridSize + tx] = room.level + delta;
                                }
                            }
                        }
                    }
                }
            }

            // Ensure moat bridge stays clear floor
            const moat = rooms.find(room => room.epic === 'moat');
            if (moat) {
                for (let offset = -1; offset <= 1; offset++) {
                    const x = moat.moatAxis === 'x' ? moat.bridgeAt + offset : moat.cx;
                    const y = moat.moatAxis === 'x' ? moat.cy : moat.bridgeAt + offset;
                    if (x >= 0 && y >= 0 && x < gridSize && y < gridSize) grid[x][y] = TILE.FLOOR;
                }
            }

            // --- Height relaxation + guaranteed step-cap repair ---
            const relaxHeights = () => {
                // Phase A: ease non-room corridor tiles toward neighbors
                for (let pass = 0; pass < 36; pass++) {
                    let changed = false;
                    for (let y = 0; y < gridSize; y++) {
                        for (let x = 0; x < gridSize; x++) {
                            if (grid[x][y] === TILE.WALL || roomTiles[y * gridSize + x]) continue;
                            let lo = 99, hi = -99;
                            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                                const nx = x + dx, ny = y + dy;
                                if (nx < 0 || ny < 0 || nx >= gridSize || ny >= gridSize) continue;
                                if (grid[nx][ny] === TILE.WALL) continue;
                                const nh = heights[ny * gridSize + nx];
                                if (nh < lo) lo = nh;
                                if (nh > hi) hi = nh;
                            }
                            if (lo < 99) {
                                const idx = y * gridSize + x;
                                let settled = heights[idx];
                                if (hi - lo <= 2) {
                                    settled = Math.max(hi - 1, Math.min(settled, lo + 1));
                                } else {
                                    settled = Math.floor((lo + hi) / 2);
                                }
                                settled = Math.max(0, Math.min(maxLevel, settled));
                                if (settled !== heights[idx]) { heights[idx] = settled; changed = true; }
                            }
                        }
                    }
                    if (!changed) break;
                }

                // Phase B: global repair across ALL walkable tiles until |dh| <= 1 everywhere
                for (let pass = 0; pass < 60; pass++) {
                    let fixed = false;
                    for (let y = 0; y < gridSize; y++) {
                        for (let x = 0; x < gridSize; x++) {
                            if (grid[x][y] === TILE.WALL) continue;
                            const idx = y * gridSize + x;
                            for (const [dx, dy] of [[1, 0], [0, 1]]) {
                                const nx = x + dx, ny = y + dy;
                                if (nx >= gridSize || ny >= gridSize || grid[nx][ny] === TILE.WALL) continue;
                                const nidx = ny * gridSize + nx;
                                const diff = heights[idx] - heights[nidx];
                                if (diff > 1) {
                                    heights[idx] = heights[nidx] + 1;
                                    fixed = true;
                                } else if (diff < -1) {
                                    heights[nidx] = heights[idx] + 1;
                                    fixed = true;
                                }
                            }
                        }
                    }
                    if (!fixed) break;
                }
            };

            relaxHeights();

            // Audit full BFS reachability (|dh| <= 1 over non-wall tiles); bridge any isolated room.
            const findReachable = () => {
                const seen = new Uint8Array(gridSize * gridSize);
                const q = [{ x: spawn.cx, y: spawn.cy }];
                seen[spawn.cy * gridSize + spawn.cx] = 1;
                for (let qi = 0; qi < q.length; qi++) {
                    const cur = q[qi];
                    const ch = heights[cur.y * gridSize + cur.x];
                    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                        const nx = cur.x + dx, ny = cur.y + dy;
                        if (nx < 0 || ny < 0 || nx >= gridSize || ny >= gridSize) continue;
                        if (grid[nx][ny] === TILE.WALL) continue;
                        const ni = ny * gridSize + nx;
                        if (seen[ni]) continue;
                        if (Math.abs(heights[ni] - ch) > 1) continue;
                        seen[ni] = 1;
                        q.push({ x: nx, y: ny });
                    }
                }
                return seen;
            };

            for (let repairAttempt = 0; repairAttempt < 3; repairAttempt++) {
                const seen = findReachable();
                const unreachable = [];
                for (const rm of rooms) {
                    let ok = false;
                    for (let rx = rm.x; rx < rm.x + rm.w && !ok; rx++) {
                        for (let ry = rm.y; ry < rm.y + rm.h && !ok; ry++) {
                            if (grid[rx][ry] !== TILE.WALL && seen[ry * gridSize + rx]) ok = true;
                        }
                    }
                    if (!ok) unreachable.push(rm);
                }
                if (!unreachable.length) break;
                for (const target of unreachable) {
                    let anchor = spawn;
                    let bestDist = Infinity;
                    for (const candidate of rooms) {
                        if (candidate === target) continue;
                        if (!seen[candidate.cy * gridSize + candidate.cx]) continue;
                        const d = Math.abs(candidate.cx - target.cx) + Math.abs(candidate.cy - target.cy);
                        if (d < bestDist) { bestDist = d; anchor = candidate; }
                    }
                    this.digCorridor(grid, heights, anchor.cx, anchor.cy, target.cx, target.cy, 2,
                        heights[anchor.cy * gridSize + anchor.cx], heights[target.cy * gridSize + target.cx], roomTiles, maxLevel);
                }
                relaxHeights();
            }

            // Sync room.level to settled floor center
            for (const rm of rooms) {
                rm.level = heights[rm.cy * gridSize + rm.cx];
            }

            // Stamp biomeMap across the entire grid
            for (let y = 0; y < gridSize; y++) {
                for (let x = 0; x < gridSize; x++) {
                    let bestB = 0;
                    let bestD = Infinity;
                    for (let i = 0; i < rooms.length; i++) {
                        const r = rooms[i];
                        if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) {
                            bestB = r.biomeIndex;
                            break;
                        }
                        const d = Math.abs(x - r.cx) + Math.abs(y - r.cy);
                        if (d < bestD) { bestD = d; bestB = r.biomeIndex; }
                    }
                    biomeMap[y * gridSize + x] = bestB;
                }
            }

            // Assign taller, varied per-room and per-corridor ceiling heights
            for (const rm of rooms) {
                const bCfg = themeConfig(rm.biome);
                const cRange = bCfg.ceilingRange || [144, 216];
                const lo = cRange[0];
                const hi = cRange[1];
                let ceilH;
                if (rm.hasStairsDown || rm.epic === 'grandhall' || rm.epic === 'courtyard' ||
                    rm.epic === 'great_hall' || rm.archetype === 'cathedral' ||
                    rm.archetype === 'courtyard' || rm.archetype === 'keep' ||
                    rm.archetype === 'gallery' || rm.type === 'boss' || rm.type === 'sanctum') {
                    ceilH = Math.round(lo + (hi - lo) * (0.65 + Math.random() * 0.35));
                } else if (rm.archetype === 'compact') {
                    ceilH = Math.round(lo + (hi - lo) * (0.05 + Math.random() * 0.25));
                } else {
                    ceilH = Math.round(lo + (hi - lo) * (0.25 + Math.random() * 0.45));
                }
                rm.ceilingHeight = Math.max(128, ceilH);
                const roomCeilY = rm.level * this.stepH + rm.ceilingHeight;
                for (let rx = rm.x; rx < rm.x + rm.w; rx++) {
                    for (let ry = rm.y; ry < rm.y + rm.h; ry++) {
                        const idx = ry * gridSize + rx;
                        const tileFloorY = heights[idx] * this.stepH;
                        ceilings[idx] = Math.max(tileFloorY + 104, roomCeilY);
                    }
                }
            }
            for (let y = 0; y < gridSize; y++) {
                for (let x = 0; x < gridSize; x++) {
                    const idx = y * gridSize + x;
                    if (grid[x][y] === TILE.WALL || ceilings[idx] > 0) continue;
                    const tileFloorY = heights[idx] * this.stepH;
                    const bIdx = biomeMap[idx] || 0;
                    ceilings[idx] = tileFloorY + 114 + (bIdx % 3) * 8;
                }
            }

            // Room hazards keyed to each room's local biome (placed safely after relaxation)
            rooms.forEach(room => {
                if (room.type === 'spawn' || room.hasStairsDown || room.epic === 'moat') return;
                const rTheme = room.biome || theme;
                const rCfg = themeConfig(rTheme);
                let tiles = null;
                if (room.type === 'lab') tiles = rCfg.hazards;
                else if (room.type === 'graveyard') tiles = rCfg.graveHazards;
                else if ((room.type === 'treasury' || room.type === 'forge') &&
                         (rTheme === 'dwarven_vault' || rTheme === 'citadel_darkness')) tiles = [9];
                else if (room.type === 'grove' && rTheme === 'elven_grove') tiles = [5, 2];
                else if (room.type === 'arena' && rTheme === 'orc_wastes') tiles = [6];
                else if (room.type === 'armory' && rTheme === 'metallic_ship') tiles = [8];
                else if (room.type === 'sanctum' && rTheme === 'citadel_darkness') tiles = [9, 4];
                if (!tiles || !tiles.length) return;
                for (let hx = room.x + 1; hx < room.x + room.w - 1; hx += 3) {
                    for (let hy = room.y + 1; hy < room.y + room.h - 1; hy += 3) {
                        if (grid[hx][hy] === TILE.WALL) continue;
                        if (Math.abs(hx - room.cx) <= 1 && Math.abs(hy - room.cy) <= 1) continue;
                        if (isDoorwayZone(hx, hy)) continue;
                        grid[hx][hy] = tiles[Math.floor(Math.random() * tiles.length)];
                    }
                }
            });

            // Guarantee spawn & stairs centers are always clean floor
            grid[spawn.cx][spawn.cy] = TILE.FLOOR;
            for (let ox = -1; ox <= 1; ox++) {
                for (let oy = -1; oy <= 1; oy++) {
                    const sx = stairsRoom.cx + ox, sy = stairsRoom.cy + oy;
                    if (sx >= stairsRoom.x && sx < stairsRoom.x + stairsRoom.w &&
                        sy >= stairsRoom.y && sy < stairsRoom.y + stairsRoom.h) {
                        if (grid[sx][sy] !== TILE.WALL) grid[sx][sy] = TILE.FLOOR;
                    }
                }
            }
            grid[stairsRoom.cx][stairsRoom.cy] = TILE.FLOOR;

            const stairsPos = {
                tx: stairsRoom.cx,
                ty: stairsRoom.cy,
                x: stairsRoom.cx * this.tileSize + 24,
                y: stairsRoom.cy * this.tileSize + 24
            };

            const built = {
                grid,
                rooms,
                spawnRoom: spawn,
                stairsRoom,
                stairsPos,
                gridSize,
                heights,
                ceilings,
                stepH: this.stepH,
                defaultCeiling: 144,
                theme,
                biomes,
                biomeMap,
                maxLevel,
                atmosphere: {
                    fogColor: cfg.atmosphere.fogColor,
                    fogDensity: cfg.atmosphere.fogDensity,
                    ambientColor: cfg.atmosphere.ambientColor,
                    accentColor: cfg.atmosphere.accentColor,
                    glowColor: cfg.atmosphere.glowColor
                },
                hazardLegend: HAZARD_LEGEND
            };
            if (window.GraveGainDungeonSpectacle && typeof window.GraveGainDungeonSpectacle.impress === 'function') {
                window.GraveGainDungeonSpectacle.impress(built);
            }
            return built;
        }

        digCorridor(grid, heights, x1, y1, x2, y2, width, h1, h2, roomTiles, maxLevel) {
            width = Math.max(1, width || 1);
            h1 = h1 || 0;
            h2 = (h2 === undefined || h2 === null) ? h1 : h2;
            maxLevel = Math.max(1, maxLevel || 3);
            const total = Math.abs(x2 - x1) + Math.abs(y2 - y1);
            let done = 0;
            let curX = x1;
            let curY = y1;
            const setHeight = (cx, cy, h) => {
                if (cx >= 1 && cy >= 1 && cx < this.gridSize - 1 && cy < this.gridSize - 1) {
                    heights[cy * this.gridSize + cx] = Math.max(0, Math.min(maxLevel, Math.round(h)));
                }
            };
            const carve = (cx, cy) => {
                const t = total === 0 ? 1 : done / total;
                const h = h1 + (h2 - h1) * t;
                for (let ox = 0; ox < width; ox++) {
                    for (let oy = 0; oy < width; oy++) {
                        const gx = cx + ox;
                        const gy = cy + oy;
                        if (gx >= 1 && gy >= 1 && gx < this.gridSize - 1 && gy < this.gridSize - 1) {
                            grid[gx][gy] = TILE.FLOOR;
                            if (!roomTiles || !roomTiles[gy * this.gridSize + gx]) setHeight(gx, gy, h);
                        }
                    }
                }
            };
            while (curX !== x2) {
                carve(curX, curY);
                done++;
                curX += (x2 > curX) ? 1 : -1;
            }
            while (curY !== y2) {
                carve(curX, curY);
                done++;
                curY += (y2 > curY) ? 1 : -1;
            }
            carve(curX, curY);
        }
    }

    DungeonGenerator.THEMES = THEMES;
    DungeonGenerator.TILE = TILE;
    DungeonGenerator.HAZARD_LEGEND = HAZARD_LEGEND;
    DungeonGenerator.DEFAULT_THEME = DEFAULT_THEME;
    DungeonGenerator.getThemeConfig = themeConfig;

    window.GraveGainDungeonGenerator = DungeonGenerator;
})();
