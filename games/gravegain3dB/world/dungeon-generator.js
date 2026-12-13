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
    //   accentColor/glowColor are VISUAL ONLY (rim-light tint, accent
    //   lights, light-pool decals); they never affect layout or rules.
    var THEMES = {
        metallic_ship: {
            roomBonus: 2,
            roomWeights: { normal: 3, graveyard: 1, treasury: 2, lab: 3, armory: 1 },
            hazards: [8, 8, 2],
            graveHazards: [8],
            corridorWidth: [1, 2],
            atmosphere: { fogColor: 0x0a1628, fogDensity: 0.0028, ambientColor: 0x4a6fa5, accentColor: 0x7dd3fc, glowColor: 0x38bdf8 }
        },
        elven_grove: {
            roomBonus: 3,
            roomWeights: { normal: 3, graveyard: 2, treasury: 2, lab: 2, grove: 2 },
            hazards: [2, 5, 2],
            graveHazards: [2, 5],
            corridorWidth: [1, 2],
            atmosphere: { fogColor: 0x06231c, fogDensity: 0.0032, ambientColor: 0x2dd4bf, accentColor: 0x6ee7b7, glowColor: 0x34d399 }
        },
        dwarven_vault: {
            roomBonus: 1,
            roomWeights: { normal: 3, graveyard: 1, treasury: 3, lab: 2, forge: 2 },
            hazards: [4, 9, 4],
            graveHazards: [4],
            corridorWidth: [2, 2],
            atmosphere: { fogColor: 0x2a1206, fogDensity: 0.0030, ambientColor: 0xf59e0b, accentColor: 0xfcd34d, glowColor: 0xfbbf24 }
        },
        orc_wastes: {
            roomBonus: 2,
            roomWeights: { normal: 4, graveyard: 2, treasury: 1, lab: 1, arena: 2 },
            hazards: [6, 9, 6],
            graveHazards: [6, 9],
            corridorWidth: [1, 2],
            atmosphere: { fogColor: 0x2b0d0d, fogDensity: 0.0034, ambientColor: 0xef4444, accentColor: 0xfca5a5, glowColor: 0xf87171 }
        },
        toxic_catacombs: {
            roomBonus: 2,
            roomWeights: { normal: 3, graveyard: 2, treasury: 1, lab: 4 },
            hazards: [3, 3, 2],
            graveHazards: [3],
            corridorWidth: [1, 1],
            atmosphere: { fogColor: 0x0b2b12, fogDensity: 0.0042, ambientColor: 0x22c55e, accentColor: 0x86efac, glowColor: 0x4ade80 }
        },
        stone_crypt: {
            roomBonus: 2,
            roomWeights: { normal: 3, graveyard: 3, treasury: 2, lab: 1, armory: 1, sanctum: 1 },
            hazards: [7, 2, 7],
            graveHazards: [7, 7, 2],
            corridorWidth: [1, 2],
            // Cool slate fog + warm torch accents (concept-art crypt look).
            atmosphere: { fogColor: 0x0a1218, fogDensity: 0.0040, ambientColor: 0x3d5566, accentColor: 0xe8a060, glowColor: 0xffb070 }
        },
        citadel_darkness: {
            roomBonus: 3,
            roomWeights: { normal: 3, graveyard: 3, treasury: 2, lab: 2, sanctum: 1 },
            hazards: [7, 4, 9],
            graveHazards: [7, 4],
            corridorWidth: [2, 3],
            atmosphere: { fogColor: 0x10061c, fogDensity: 0.0038, ambientColor: 0x6b4fa0, accentColor: 0xd4a574, glowColor: 0xc4b5fd }
        }
    };

    var DEFAULT_THEME = 'stone_crypt';

    // Tile code -> overlay meaning. Consumed by game-runtime to tint the
    // instanced hazard overlays for tiles 4-9 (tiles 2/3 keep legacy mats).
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

class DungeonGenerator {
    constructor() {
        this.gridSize = 48;
        this.tileSize = 48;
        // World units per height level (half a tile, same ratio as 3dA).
        this.stepH = 24;
    }

    generate(floorNum, theme) {
        theme = resolveTheme(theme);
        var cfg = THEMES[theme];
        var grid = Array(this.gridSize).fill(null).map(() => Array(this.gridSize).fill(1));
        // Per-tile height levels (0 = ground). Indexed [y * gridSize + x].
        var heights = new Int8Array(this.gridSize * this.gridSize);
        const rooms = [];
        const roomTiles = new Uint8Array(this.gridSize * this.gridSize);
        // The smaller arena map needs room for large chambers and terraces.
        const roomCount = 8 + Math.min(3, floorNum) + Math.floor((cfg.roomBonus || 0) / 2);

        for (let attempt = 0; attempt < roomCount * 8 && rooms.length < roomCount; attempt++) {
            // Occasional grand chambers + narrow hall / alcove rooms for
            // concept-art verticality (nave, torture cell, grotto).
            const roll = Math.random();
            const grand = roll < 0.20 && rooms.length > 1;
            const narrow = !grand && roll > 0.78 && rooms.length > 2;
            const w = grand ? 12 + Math.floor(Math.random() * 5)
                : narrow ? 5 + Math.floor(Math.random() * 3)
                : Math.floor(Math.random() * 7) + 6;
            const h = grand ? 10 + Math.floor(Math.random() * 5)
                : narrow ? 8 + Math.floor(Math.random() * 5)
                : Math.floor(Math.random() * 7) + 6;
            const x = Math.floor(Math.random() * (this.gridSize - w - 4)) + 2;
            const y = Math.floor(Math.random() * (this.gridSize - h - 4)) + 2;

            let overlaps = false;
            for (const r of rooms) {
                if (x < r.x + r.w + 1 && x + w > r.x - 1 && y < r.y + r.h + 1 && y + h > r.y - 1) {
                    overlaps = true;
                    break;
                }
            }

            if (!overlaps) {
                let rType = 'normal';
                if (rooms.length === 0) rType = 'spawn';
                else if (rooms.length === roomCount - 1) rType = (floorNum % 3 === 0) ? 'boss' : 'safespace';
                else rType = pickWeighted(cfg.roomWeights);

                const room = { x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2), type: rType, level: 0 };
                if (grand) room.shape = 'grand';
                if (narrow) room.shape = 'nave';
                rooms.push(room);

                for (let rx = x; rx < x + w; rx++) {
                    for (let ry = y; ry < y + h; ry++) {
                        grid[rx][ry] = 0;
                        heights[ry * this.gridSize + rx] = 0;
                        roomTiles[ry * this.gridSize + rx] = 1;
                    }
                }
            }
        }

        const hasExit = rooms.some(r => r.type === 'safespace' || r.type === 'boss');
        if (!hasExit && rooms.length > 1) {
            rooms[rooms.length - 1].type = (floorNum % 3 === 0) ? 'boss' : 'safespace';
        }

        // Build a nearest-room route tree before assigning elevations. This
        // turns random placement into a compact, readable network and keeps
        // the boss / exit as a clear leaf destination.
        const finaleIndex = rooms.findIndex((room, index) => index > 0 && (room.type === 'safespace' || room.type === 'boss'));
        const routeOrder = rooms.map((_, index) => index).filter(index => index !== 0 && index !== finaleIndex);
        const connectedRooms = new Set([0]);
        const roomEdges = [];
        while (connectedRooms.size < rooms.length - (finaleIndex >= 0 ? 1 : 0)) {
            let best = null;
            for (const from of connectedRooms) {
                for (const to of routeOrder) {
                    if (connectedRooms.has(to)) continue;
                    const a = rooms[from], b = rooms[to];
                    const distance = Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy);
                    const score = distance + Math.random() * 0.2;
                    if (!best || score < best.score) best = { from, to, score };
                }
            }
            if (!best) break;
            roomEdges.push(best);
            connectedRooms.add(best.to);
        }
        if (finaleIndex >= 0 && !connectedRooms.has(finaleIndex)) {
            let nearest = 0, nearestDistance = Infinity;
            for (const index of connectedRooms) {
                const a = rooms[index], b = rooms[finaleIndex];
                const distance = Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy);
                if (distance < nearestDistance) { nearest = index; nearestDistance = distance; }
            }
            roomEdges.push({ from: nearest, to: finaleIndex, score: nearestDistance });
            connectedRooms.add(finaleIndex);
        }
        const adjacency = rooms.map(() => []);
        roomEdges.forEach(({ from, to }) => { adjacency[from].push(to); adjacency[to].push(from); });
        const depths = Array(rooms.length).fill(-1);
        const depthQueue = rooms.length ? [0] : [];
        if (depthQueue.length) depths[0] = 0;
        for (let qi = 0; qi < depthQueue.length; qi++) {
            const from = depthQueue[qi];
            for (const to of adjacency[from]) {
                if (depths[to] >= 0) continue;
                depths[to] = depths[from] + 1;
                depthQueue.push(to);
            }
        }
        const deepest = Math.max(1, ...depths);
        for (let i = 0; i < rooms.length; i++) {
            const depth = Math.max(0, depths[i]);
            let level = Math.min(2, Math.round((depth / deepest) * 2));
            // Keep the finale within the range of corridor stair heights.
            if (i === finaleIndex && rooms.length >= 6) level = 2;
            if (i === 0) level = 0;
            rooms[i].routeDepth = depth;
            rooms[i].level = level;
            const rm = rooms[i];
            for (let rx = rm.x; rx < rm.x + rm.w; rx++) {
                for (let ry = rm.y; ry < rm.y + rm.h; ry++) {
                    heights[ry * this.gridSize + rx] = level;
                }
            }
        }

        // Grand hall: the biggest non-special room becomes a colonnaded
        // showpiece (runtime adds the center aisle, chandeliers, medallion).
        let grandhall = null;
        for (const room of rooms) {
            if (room.type !== 'normal' && room.type !== 'lab') continue;
            if (room.w < 10 || room.h < 8) continue;
            if (!grandhall || room.w * room.h > grandhall.w * grandhall.h) grandhall = room;
        }
        if (grandhall) grandhall.epic = 'grandhall';
        // Concept-art epic tags: nave corridors, torture halls, cave grottos,
        // and raised dais chambers for lived-in verticality.
        const epicPool = rooms.filter(r => r !== grandhall && r.type !== 'spawn'
            && r.type !== 'safespace' && r.type !== 'boss' && !r.epic);
        const shuffle = (arr) => {
            for (let i = arr.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
            }
            return arr;
        };
        const tagged = shuffle(epicPool.slice());
        const epicKinds = ['crypt_nave', 'torture', 'cave_grotto', 'raised_dais', 'walkway'];
        for (let ei = 0; ei < Math.min(3, tagged.length); ei++) {
            const kind = epicKinds[ei % epicKinds.length];
            const room = tagged[ei];
            if (kind === 'crypt_nave' && (room.shape === 'nave' || room.w <= room.h)) {
                room.epic = 'crypt_nave';
            } else if (kind === 'torture' && room.w >= 6 && room.h >= 6) {
                room.epic = 'torture';
            } else if (kind === 'cave_grotto' && room.w >= 7 && room.h >= 7) {
                room.epic = 'cave_grotto';
            } else if (kind === 'raised_dais' && room.w >= 6 && room.h >= 6) {
                room.epic = 'raised_dais';
            } else if (kind === 'walkway' && room.w >= 8 && room.h >= 7) {
                room.epic = 'walkway';
            } else {
                room.epic = epicKinds[Math.floor(Math.random() * epicKinds.length)];
            }
        }
        // Lava-moat room pick (carved after all corridors, so nothing
        // overwrites the trench; see below).
        const moatRooms = rooms.filter(r => r !== grandhall && (r.type === 'normal' || r.type === 'lab')
            && r.w >= 7 && r.h >= 7 && r.type !== 'spawn' && r.type !== 'safespace' && r.type !== 'boss' && !r.epic);
        const moatPick = moatRooms.length ? moatRooms[Math.floor(Math.random() * moatRooms.length)] : null;
        var widthRange = cfg.corridorWidth || [1, 1];
        for (const edge of roomEdges) {
            var cw = widthRange[0] + Math.floor(Math.random() * (widthRange[1] - widthRange[0] + 1));
            const from = rooms[edge.from], to = rooms[edge.to];
            // Occasional dogleg corridors: bend through a mid waypoint so
            // routes feel less like sterile L-elbows.
            const manhattan = Math.abs(from.cx - to.cx) + Math.abs(from.cy - to.cy);
            if (manhattan >= 10 && Math.random() < 0.35) {
                const midX = Math.max(2, Math.min(this.gridSize - 3,
                    Math.floor((from.cx + to.cx) / 2) + (Math.floor(Math.random() * 5) - 2)));
                const midY = Math.max(2, Math.min(this.gridSize - 3,
                    Math.floor((from.cy + to.cy) / 2) + (Math.floor(Math.random() * 5) - 2)));
                const midH = Math.round(((from.level || 0) + (to.level || 0)) / 2);
                this.digCorridor(grid, heights, from.cx, from.cy, midX, midY, cw, from.level || 0, midH, roomTiles);
                this.digCorridor(grid, heights, midX, midY, to.cx, to.cy, cw, midH, to.level || 0, roomTiles);
            } else {
                this.digCorridor(grid, heights, from.cx, from.cy, to.cx, to.cy, cw, from.level || 0, to.level || 0, roomTiles);
            }
        }

        // Room hazards: lab rooms take the theme hazard set, graveyards take
        // the theme grave set, forge/treasury rooms in vault/citadel themes
        // get sparkite veins. Hazard tiles double as gameplay: tiles 2/3/4
        // are damaging overlays handled by the runtime hazard checks.
        rooms.forEach(room => {
            var tiles = null;
            if (room.type === 'lab') tiles = cfg.hazards;
            else if (room.type === 'graveyard') tiles = cfg.graveHazards;
            else if ((room.type === 'treasury' || room.type === 'forge') &&
                     (theme === 'dwarven_vault' || theme === 'citadel_darkness')) tiles = [9];
            else if (room.type === 'grove' && theme === 'elven_grove') tiles = [5, 2];
            else if (room.type === 'arena' && theme === 'orc_wastes') tiles = [6];
            else if (room.type === 'armory' && theme === 'metallic_ship') tiles = [8];
            else if (room.type === 'sanctum' && theme === 'citadel_darkness') tiles = [9, 4];
            if (!tiles) return;
            for (let hx = room.x + 1; hx < room.x + room.w - 1; hx += 3) {
                for (let hy = room.y + 1; hy < room.y + room.h - 1; hy += 3) {
                    grid[hx][hy] = tiles[Math.floor(Math.random() * tiles.length)];
                }
            }
        });

        if (rooms.length === 0) {
            const fx = Math.floor(this.gridSize / 2) - 5;
            const fy = Math.floor(this.gridSize / 2) - 5;
            rooms.push({ x: fx, y: fy, w: 10, h: 10, cx: fx + 5, cy: fy + 5, type: 'spawn', level: 0 });
            for (let rx = fx; rx < fx + 10; rx++) {
                for (let ry = fy; ry < fy + 10; ry++) {
                    grid[rx][ry] = 0;
                    heights[ry * this.gridSize + rx] = 0;
                    roomTiles[ry * this.gridSize + rx] = 1;
                }
            }
        }
        const spawnRoom = rooms.find(r => r.type === 'spawn') || rooms[0];
        if (rooms.length === 1) {
            const x = spawnRoom.cx < this.gridSize / 2 ? this.gridSize - 10 : 3;
            const y = spawnRoom.cy < this.gridSize / 2 ? this.gridSize - 10 : 3;
            const exit = { x, y, w: 7, h: 7, cx: x + 3, cy: y + 3, type: floorNum % 3 === 0 ? 'boss' : 'safespace', level: 1 };
            rooms.push(exit);
            for (let rx = x; rx < x + exit.w; rx++) {
                for (let ry = y; ry < y + exit.h; ry++) {
                    grid[rx][ry] = TILE.FLOOR;
                    heights[ry * this.gridSize + rx] = 1;
                    roomTiles[ry * this.gridSize + rx] = 1;
                }
            }
        }
        this.ensureRoomRoutes(grid, heights, spawnRoom, rooms, roomTiles);
        // Add a small number of short cross-links after the safe route is
        // guaranteed. These create readable loops and alternate approaches
        // for flanking or retreating without turning the whole floor into a
        // featureless maze of wide corridors.
        const routeCandidates = [];
        for (let from = 1; from < rooms.length - 1; from++) {
            const source = rooms[from];
            if (source.type === 'safespace' || source.type === 'boss') continue;
            for (let to = from + 1; to < rooms.length - 1; to++) {
                const target = rooms[to];
                if (target.type === 'safespace' || target.type === 'boss') continue;
                if (adjacency[from].includes(to)) continue;
                const distance = Math.abs(source.cx - target.cx) + Math.abs(source.cy - target.cy);
                if (distance >= 6 && distance <= 30) routeCandidates.push({ from, to, distance });
            }
        }
        routeCandidates.sort((a, b) => a.distance - b.distance);
        const routeLinks = [];
        const linkedRooms = new Set();
        const linkLimit = Math.min(5, Math.max(2, Math.floor(rooms.length / 4)));
        for (const link of routeCandidates) {
            if (routeLinks.length >= linkLimit) break;
            if (linkedRooms.has(link.from) && linkedRooms.has(link.to)) continue;
            const source = rooms[link.from];
            const target = rooms[link.to];
            this.digCorridor(grid, heights, source.cx, source.cy, target.cx, target.cy, 1, source.level || 0, target.level || 0, roomTiles);
            routeLinks.push(link);
            linkedRooms.add(link.from);
            linkedRooms.add(link.to);
        }
        // Lava moat carve (runs last so corridors and room hazards can't
        // overwrite the trench): a burning 2-wide strip across the room
        // with a spanning bridge. Hazard tiles stay walkable-but-painful,
        // so the bridge is the safe line and wallrunners can skim it all.
        if (moatPick) {
            const moat = moatPick;
            const horizontal = moat.w >= moat.h;
            const bridgeAt = (horizontal ? moat.x : moat.y) + 2 + Math.floor(Math.random() * Math.max(1, (horizontal ? moat.w : moat.h) - 5));
            moat.moatAxis = horizontal ? 'x' : 'z';
            moat.bridgeAt = bridgeAt;
            moat.moatWidth = 2;
            if (horizontal) {
                const zy = moat.y + Math.floor(moat.h / 2);
                for (let zx = moat.x + 1; zx < moat.x + moat.w - 1; zx++) {
                    for (let dz = -1; dz <= 0; dz++) {
                        grid[zx][zy + dz] = Math.abs(zx - bridgeAt) <= 1 ? TILE.FLOOR : TILE.LAVA;
                    }
                }
            } else {
                const zx = moat.x + Math.floor(moat.w / 2);
                for (let zy = moat.y + 1; zy < moat.y + moat.h - 1; zy++) {
                    for (let dx = -1; dx <= 0; dx++) {
                        grid[zx + dx][zy] = Math.abs(zy - bridgeAt) <= 1 ? TILE.FLOOR : TILE.LAVA;
                    }
                }
            }
            moat.epic = 'moat';
        }
        // Relaxation: no walkable step may exceed one level. Room floors
        // stay fixed; corridor tiles ease down toward their lowest open
        // neighbor so stairs never form unclimbable cliffs.
        for (let pass = 0; pass < 24; pass++) {
            let changed = false;
            for (let y = 0; y < this.gridSize; y++) {
                for (let x = 0; x < this.gridSize; x++) {
                    if (grid[x][y] !== 0 || roomTiles[y * this.gridSize + x]) continue;
                    let lo = 9, hi = -9;
                    if (x > 0 && grid[x - 1][y] === 0) {
                        lo = Math.min(lo, heights[y * this.gridSize + x - 1]);
                        hi = Math.max(hi, heights[y * this.gridSize + x - 1]);
                    }
                    if (x < this.gridSize - 1 && grid[x + 1][y] === 0) {
                        lo = Math.min(lo, heights[y * this.gridSize + x + 1]);
                        hi = Math.max(hi, heights[y * this.gridSize + x + 1]);
                    }
                    if (y > 0 && grid[x][y - 1] === 0) {
                        lo = Math.min(lo, heights[(y - 1) * this.gridSize + x]);
                        hi = Math.max(hi, heights[(y - 1) * this.gridSize + x]);
                    }
                    if (y < this.gridSize - 1 && grid[x][y + 1] === 0) {
                        lo = Math.min(lo, heights[(y + 1) * this.gridSize + x]);
                        hi = Math.max(hi, heights[(y + 1) * this.gridSize + x]);
                    }
                    if (lo < 9) {
                        const idx = y * this.gridSize + x;
                        const settled = Math.max(hi - 1, Math.min(heights[idx], lo + 1));
                        if (settled !== heights[idx]) { heights[idx] = settled; changed = true; }
                    }
                }
            }
            if (!changed) break;
        }
        // Raised dais / walkway height bumps inside epic rooms (tile heights
        // stay within one-level steps so collision never cliffs).
        for (const room of rooms) {
            if (room.epic !== 'raised_dais' && room.epic !== 'walkway') continue;
            const base = room.level || 0;
            if (base >= 2) continue;
            const padLevel = base + 1;
            if (room.epic === 'raised_dais') {
                const padW = Math.max(2, Math.floor(room.w / 3));
                const padH = Math.max(2, Math.floor(room.h / 3));
                const ox = room.x + Math.floor((room.w - padW) / 2);
                const oy = room.y + Math.floor((room.h - padH) / 2);
                for (let rx = ox; rx < ox + padW; rx++) {
                    for (let ry = oy; ry < oy + padH; ry++) {
                        heights[ry * this.gridSize + rx] = padLevel;
                    }
                }
                room.dais = { x: ox, y: oy, w: padW, h: padH, level: padLevel };
            } else {
                // Central raised walkway with lower flanks (concept-art bridge).
                const midY = room.y + Math.floor(room.h / 2);
                for (let rx = room.x + 1; rx < room.x + room.w - 1; rx++) {
                    heights[midY * this.gridSize + rx] = padLevel;
                    if (midY + 1 < room.y + room.h - 1) heights[(midY + 1) * this.gridSize + rx] = padLevel;
                }
                room.walkway = { y: midY, level: padLevel };
            }
        }
        const combatRooms = rooms.filter(room => room.type !== 'spawn' && room.type !== 'safespace')
            .sort((a, b) => b.w * b.h - a.w * a.h);
        const [arenaRoom, ...otherCombatRooms] = combatRooms;
        let arena = null;
        if (arenaRoom) {
            const x = (arenaRoom.x + arenaRoom.w / 2) * 48;
            const z = (arenaRoom.y + arenaRoom.h / 2) * 48;
            // Offset every deck by the room's terrace so elevated floors keep
            // their flagstone as solid ground under the parkour pieces.
            const baseY = (arenaRoom.level || 0) * this.stepH;
            const surfaces = [];
            const add = (minX, maxX, minZ, maxZ, top, thickness, level) => {
                const worldTop = top + baseY;
                surfaces.push({
                    minX: x + minX, maxX: x + maxX, minZ: z + minZ, maxZ: z + maxZ,
                    top: worldTop, bottom: worldTop - thickness, level, baseY
                });
            };
            add(-112, 45, -29, 29, 42, 8, 1);
            add(-45, 112, 29, 82, 84, 8, 2);
            for (let step = 1; step <= 7; step++) {
                const offset = (step - 1) * 12;
                add(-112, -64, -113 + offset, -101 + offset, step * 6, 8, 1);
                add(-45 + offset, -33 + offset, -29, 29, 42 + step * 6, 8, 2);
            }
            // The second staircase runs east from the bridge into the upper landing.
            add(39, 112, -29, 29, 84, 8, 2);
            const pursuitRoute = [
                [-88, -118, 0], [-88, 0, 42], [78, 0, 84], [78, 54, 84]
            ].map(([dx, dz, elevation]) => ({ x: x + dx, z: z + dz, elevation: elevation + baseY }));
            const launchPad = {
                x: x + 78, z: z + 112, radius: 12,
                landingX: x + 78, landingZ: z + 56,
                landingHeight: 84 + baseY, baseY
            };
            // Carry the vertical combat language beyond the main arena: all
            // combat rooms gain traversable balconies, stairs, and jump-up perches.
            const overlookRooms = otherCombatRooms.filter(room => room.type !== 'boss');
            for (const [roomIndex, room] of overlookRooms.entries()) {
                const roomX = (room.x + room.w / 2) * 48;
                const roomZ = (room.y + room.h / 2) * 48;
                const roomBase = (room.level || 0) * this.stepH;
                const addOverlook = (minX, maxX, minZ, maxZ, top, level) => {
                    const worldTop = top + roomBase;
                    surfaces.push({
                        minX: roomX + minX, maxX: roomX + maxX, minZ: roomZ + minZ,
                        maxZ: roomZ + maxZ, top: worldTop, bottom: worldTop - 8, level, baseY: roomBase
                    });
                };
                addOverlook(-44, 32, -36, 36, 42, 1);
                addOverlook(75, 125, -36, 36, 84, 2);
                for (let step = 1; step <= 7; step++) {
                    const west = -128 + (step - 1) * 12;
                    addOverlook(west, west + 12, -25, 25, step * 6, 1);
                }
                // Tall rooms get an exposed third tier. The offset makes the
                // top perch a jump destination rather than a vertical stack.
                if (roomIndex % 4 !== 2) {
                    addOverlook(-20, 34, -112, -64, 126, 3);
                    addOverlook(-64, -20, -64, -20, 108, 3);
                    addOverlook(34, 82, -112, -64, 108, 3);
                } else {
                    addOverlook(-120, -72, 62, 110, 126, 3);
                    addOverlook(-72, -24, 20, 62, 108, 3);
                }
            }
            this.connectAdjacentRooms(grid, rooms, surfaces, heights);
            arena = { room: arenaRoom, ceiling: 224 + baseY, overlookRooms, surfaces, pursuitRoute, launchPad, baseY };
        }
        const built = {
            grid, rooms, spawnRoom, arena, routeLinks, ceiling: 216, gridSize: this.gridSize,
            heights, ceilings: new Uint16Array(this.gridSize * this.gridSize), stepH: this.stepH,
            maxLevel: 2,
            theme: theme,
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

    connectAdjacentRooms(grid, rooms, surfaces, heights) {
        const ts = this.tileSize || 48;
        // Terraced gaps: carved wall tiles lerp between the two rooms'
        // levels so the shortcut never forms a 2-level cliff.
        const setGapHeight = (gx, gy, h) => {
            if (!heights) return;
            if (gx < 0 || gy < 0 || gx >= this.gridSize || gy >= this.gridSize) return;
            heights[gy * this.gridSize + gx] = Math.max(0, Math.min(2, Math.round(h)));
        };
        const addWindowSill = (gx, gy) => {
            const cx = (gx + 0.5) * ts;
            const cz = (gy + 0.5) * ts;
            const tileBase = heights
                ? (heights[gy * this.gridSize + gx] || 0) * (this.stepH || 24)
                : 0;
            surfaces.push({
                minX: cx - ts * 0.5,
                maxX: cx + ts * 0.5,
                minZ: cz - ts * 0.5,
                maxZ: cz + ts * 0.5,
                top: tileBase + 22,
                bottom: tileBase,
                level: 1
            });
        };

        for (let i = 0; i < rooms.length; i++) {
            const a = rooms[i];
            for (let j = i + 1; j < rooms.length; j++) {
                const b = rooms[j];
                // Check horizontal adjacency (1-tile or 2-tile wall between them)
                const gapX = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w));
                const overlapYStart = Math.max(a.y, b.y) + 1;
                const overlapYEnd = Math.min(a.y + a.h, b.y + b.h) - 1;
                if (gapX >= 1 && gapX <= 2 && overlapYEnd - overlapYStart >= 2) {
                    const wallStart = a.x + a.w <= b.x ? a.x + a.w : b.x + b.w;
                    const midY = Math.floor((overlapYStart + overlapYEnd) / 2);
                    const ha = a.level || 0;
                    const hb = b.level || 0;
                    for (let wx = wallStart; wx < wallStart + gapX; wx++) {
                        grid[wx][midY] = TILE.FLOOR;
                        setGapHeight(wx, midY, ha + (hb - ha) * (wx - wallStart + 1) / (gapX + 1));
                        if (midY + 1 < this.gridSize - 1) {
                            grid[wx][midY + 1] = TILE.FLOOR;
                            setGapHeight(wx, midY + 1, ha + (hb - ha) * (wx - wallStart + 1) / (gapX + 1));
                        }
                    }
                    // Add a window on the other side of the shared wall if wide enough
                    if (overlapYEnd - overlapYStart >= 4) {
                        const winY = overlapYStart;
                        for (let wx = wallStart; wx < wallStart + gapX; wx++) {
                            grid[wx][winY] = TILE.FLOOR;
                            setGapHeight(wx, winY, (ha + hb) / 2);
                            addWindowSill(wx, winY);
                        }
                    }
                    continue;
                }

                // Check vertical adjacency (1-tile or 2-tile wall between them)
                const gapY = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
                const overlapXStart = Math.max(a.x, b.x) + 1;
                const overlapXEnd = Math.min(a.x + a.w, b.x + b.w) - 1;
                if (gapY >= 1 && gapY <= 2 && overlapXEnd - overlapXStart >= 2) {
                    const wallStart = a.y + a.h <= b.y ? a.y + a.h : b.y + b.h;
                    const midX = Math.floor((overlapXStart + overlapXEnd) / 2);
                    const ha = a.level || 0;
                    const hb = b.level || 0;
                    for (let wy = wallStart; wy < wallStart + gapY; wy++) {
                        grid[midX][wy] = TILE.FLOOR;
                        setGapHeight(midX, wy, ha + (hb - ha) * (wy - wallStart + 1) / (gapY + 1));
                        if (midX + 1 < this.gridSize - 1) {
                            grid[midX + 1][wy] = TILE.FLOOR;
                            setGapHeight(midX + 1, wy, ha + (hb - ha) * (wy - wallStart + 1) / (gapY + 1));
                        }
                    }
                    if (overlapXEnd - overlapXStart >= 4) {
                        const winX = overlapXStart;
                        for (let wy = wallStart; wy < wallStart + gapY; wy++) {
                            grid[winX][wy] = TILE.FLOOR;
                            setGapHeight(winX, wy, (ha + hb) / 2);
                            addWindowSill(winX, wy);
                        }
                    }
                }
            }
        }
    }

    ensureRoomRoutes(grid, heights, spawnRoom, rooms, roomTiles) {
        let reached = this.safeTilesFrom(grid, spawnRoom.cx, spawnRoom.cy);
        for (const room of rooms) {
            if (reached[room.cx * this.gridSize + room.cy]) continue;
            this.digCorridor(grid, heights, spawnRoom.cx, spawnRoom.cy, room.cx, room.cy, 1, spawnRoom.level || 0, room.level || 0, roomTiles);
            reached = this.safeTilesFrom(grid, spawnRoom.cx, spawnRoom.cy);
        }
    }

    safeTilesFrom(grid, x, y) {
        const size = this.gridSize;
        const reached = new Uint8Array(size * size);
        const start = x * size + y;
        const queue = [start];
        reached[start] = 1;
        const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (let index = 0; index < queue.length; index++) {
            const tx = Math.floor(queue[index] / size);
            const ty = queue[index] % size;
            for (const [dx, dy] of neighbors) {
                const nx = tx + dx;
                const ny = ty + dy;
                if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
                const cell = grid[nx][ny];
                if (cell === TILE.WALL || cell === TILE.SAND || cell === TILE.TOXIC || cell === TILE.LAVA) continue;
                const key = nx * size + ny;
                if (reached[key]) continue;
                reached[key] = 1;
                queue.push(key);
            }
        }
        return reached;
    }

    digCorridor(grid, heights, x1, y1, x2, y2, width, h1, h2, roomTiles) {
        if (typeof heights === 'number') {
            // Legacy call shape digCorridor(grid, x1, y1, x2, y2, width).
            roomTiles = h1; h2 = undefined; h1 = undefined;
            width = y2; y2 = x2; x2 = y1; y1 = x1; x1 = heights; heights = null;
        }
        width = Math.max(1, width || 1);
        h1 = h1 || 0;
        h2 = (h2 === undefined || h2 === null) ? h1 : h2;
        // Stair corridors: heights lerp step-by-step between the rooms so
        // every adjacent tile differs by at most one level.
        const total = Math.abs(x2 - x1) + Math.abs(y2 - y1);
        let done = 0;
        let curX = x1;
        let curY = y1;
        const setHeight = (cx, cy, h) => {
            if (!heights) return;
            if (cx >= 0 && cy >= 0 && cx < this.gridSize && cy < this.gridSize) {
                heights[cy * this.gridSize + cx] = Math.max(0, Math.min(2, Math.round(h)));
            }
        };
        const carve = (cx, cy) => {
            const t = total === 0 ? 1 : done / total;
            const h = h1 + (h2 - h1) * t;
            for (let ox = 0; ox < width; ox++) {
                for (let oy = 0; oy < width; oy++) {
                    const gx = cx + ox;
                    const gy = cy + oy;
                    if (gx >= 0 && gx < this.gridSize && gy >= 0 && gy < this.gridSize) {
                        grid[gx][gy] = 0;
                        // Never rewrite a room floor: rooms keep their level
                        // so corridors that cross them cannot carve cliffs.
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

    window.GraveGainDungeonGenerator = DungeonGenerator;
})();
