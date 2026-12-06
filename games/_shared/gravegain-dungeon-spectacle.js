(function () {
    'use strict';

    /**
     * Turns a finished GraveGain floor into a vaulted, set-piece dungeon.
     * Layout mutations stay walkable (one-step height changes, no sealed
     * routes). Mesh ceilings and LevelDecor.dress read the result.
     */
    const EDGE_CLEAR = 168;

    function impress(dungeon) {
        if (!dungeon || !dungeon.grid || !dungeon.rooms || !dungeon.rooms.length) return dungeon;
        const grid = dungeon.grid;
        const rooms = dungeon.rooms;
        const gs = dungeon.gridSize || grid.length;
        const heights = dungeon.heights;
        const stepH = dungeon.stepH || 24;
        const maxLevel = Number.isFinite(dungeon.maxLevel) ? dungeon.maxLevel : 2;
        if (!dungeon.ceilings || dungeon.ceilings.length !== gs * gs) {
            dungeon.ceilings = new Uint16Array(gs * gs);
        }
        const ceilings = dungeon.ceilings;
        const mainArena = dungeon.arena && dungeon.arena.room;
        const protectedRooms = new Set();
        if (mainArena) protectedRooms.add(mainArena);
        (dungeon.arena && dungeon.arena.overlookRooms || []).forEach(function (room) { protectedRooms.add(room); });

        const spawnIdx = Math.max(0, rooms.findIndex(function (r) { return r.type === 'spawn'; }));
        const stairsIdx = rooms.findIndex(function (r) {
            return r.hasStairsDown || r.type === 'boss' || r.type === 'safespace';
        });

        function inside(room, x, y) {
            return x >= room.x && x < room.x + room.w && y >= room.y && y < room.y + room.h;
        }
        function roomAt(x, y) {
            for (let i = 0; i < rooms.length; i++) {
                if (inside(rooms[i], x, y)) return i;
            }
            return -1;
        }
        function inBounds(x, y) {
            return x >= 0 && y >= 0 && x < gs && y < gs;
        }
        function isWall(x, y) {
            return inBounds(x, y) && grid[x][y] === 1;
        }
        function isOpen(x, y) {
            return inBounds(x, y) && grid[x][y] !== 1;
        }
        function heightAt(x, y) {
            return heights ? (heights[y * gs + x] || 0) : 0;
        }
        function reachableFromSpawn() {
            const seen = new Uint8Array(gs * gs);
            const start = rooms[spawnIdx];
            const q = [start.cx, start.cy];
            if (!isOpen(start.cx, start.cy)) return seen;
            seen[start.cy * gs + start.cx] = 1;
            const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
            for (let qi = 0; qi < q.length; qi += 2) {
                const x = q[qi], y = q[qi + 1];
                const h = heightAt(x, y);
                for (let d = 0; d < dirs.length; d++) {
                    const nx = x + dirs[d][0], ny = y + dirs[d][1];
                    if (!isOpen(nx, ny) || seen[ny * gs + nx]) continue;
                    if (Math.abs(heightAt(nx, ny) - h) > 1) continue;
                    seen[ny * gs + nx] = 1;
                    q.push(nx, ny);
                }
            }
            return seen;
        }
        function allRoomsReachable(seen) {
            for (let i = 0; i < rooms.length; i++) {
                const room = rooms[i];
                let ok = false;
                for (let x = room.x; x < room.x + room.w && !ok; x++) {
                    for (let y = room.y; y < room.y + room.h && !ok; y++) {
                        if (isOpen(x, y) && seen[y * gs + x]) ok = true;
                    }
                }
                if (!ok) return false;
            }
            return true;
        }
        function commitIfReachable(mutate, revert) {
            mutate();
            if (!allRoomsReachable(reachableFromSpawn())) {
                revert();
                return false;
            }
            return true;
        }

        const owner = new Int16Array(gs * gs);
        owner.fill(-1);
        for (let i = 0; i < rooms.length; i++) {
            const room = rooms[i];
            for (let x = room.x; x < room.x + room.w; x++) {
                for (let y = room.y; y < room.y + room.h; y++) {
                    if (isOpen(x, y)) owner[y * gs + x] = i;
                }
            }
        }

        function canCarve(tiles, level) {
            if (!tiles.length) return false;
            const set = {};
            for (let i = 0; i < tiles.length; i++) set[tiles[i][0] + ',' + tiles[i][1]] = 1;
            const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
            for (let i = 0; i < tiles.length; i++) {
                const x = tiles[i][0], y = tiles[i][1];
                if (x < 1 || y < 1 || x >= gs - 1 || y >= gs - 1) return false;
                if (!isWall(x, y) || roomAt(x, y) >= 0) return false;
                for (let d = 0; d < dirs.length; d++) {
                    const nx = x + dirs[d][0], ny = y + dirs[d][1];
                    if (!isOpen(nx, ny) || set[nx + ',' + ny]) continue;
                    if (Math.abs(heightAt(nx, ny) - level) > 1) return false;
                }
            }
            return true;
        }
        function carve(tiles, level, roomIndex) {
            for (let i = 0; i < tiles.length; i++) {
                const x = tiles[i][0], y = tiles[i][1];
                grid[x][y] = 0;
                if (heights) heights[y * gs + x] = level;
                owner[y * gs + x] = roomIndex;
            }
        }
        function rect(x0, y0, x1, y1) {
            const tiles = [];
            const xa = Math.min(x0, x1), xb = Math.max(x0, x1);
            const ya = Math.min(y0, y1), yb = Math.max(y0, y1);
            for (let x = xa; x <= xb; x++) {
                for (let y = ya; y <= yb; y++) tiles.push([x, y]);
            }
            return tiles;
        }
        function tryCarve(roomIndex, makeTiles) {
            const room = rooms[roomIndex];
            const level = room.level || 0;
            for (let depth = 4; depth >= 2; depth--) {
                const tiles = makeTiles(depth);
                if (!canCarve(tiles, level)) continue;
                const prev = tiles.map(function (t) {
                    return { tile: grid[t[0]][t[1]], h: heightAt(t[0], t[1]), own: owner[t[1] * gs + t[0]] };
                });
                if (commitIfReachable(
                    function () { carve(tiles, level, roomIndex); },
                    function () {
                        for (let i = 0; i < tiles.length; i++) {
                            const x = tiles[i][0], y = tiles[i][1];
                            grid[x][y] = prev[i].tile;
                            if (heights) heights[y * gs + x] = prev[i].h;
                            owner[y * gs + x] = prev[i].own;
                        }
                    }
                )) return tiles;
            }
            return null;
        }

        function mutable(i) {
            return i >= 0 && !protectedRooms.has(rooms[i]);
        }
        function skipShape(i) {
            return i < 0 || i === spawnIdx || rooms[i] === mainArena;
        }
        function area(room) { return room.w * room.h; }

        let cathedral = -1;
        for (let i = 0; i < rooms.length; i++) {
            if (skipShape(i)) continue;
            const room = rooms[i];
            if (room.w < 8 || room.h < 7) continue;
            if (cathedral < 0 || area(room) > area(rooms[cathedral])) cathedral = i;
        }
        if (!(cathedral >= 0 && rooms[cathedral].epic === 'grandhall')) {
            for (let i = 0; i < rooms.length; i++) {
                if (rooms[i].epic === 'grandhall' && !skipShape(i) && rooms[i].w >= 8 && rooms[i].h >= 7) {
                    cathedral = i;
                    break;
                }
            }
        }

        const used = {};
        if (cathedral >= 0) used[cathedral] = 1;
        let apse = stairsIdx;
        if (apse < 0 || used[apse] || skipShape(apse) || rooms[apse] === mainArena) {
            apse = -1;
            for (let i = 0; i < rooms.length; i++) {
                if (used[i] || skipShape(i)) continue;
                if (rooms[i].w < 6 || rooms[i].h < 6) continue;
                if (apse < 0 || area(rooms[i]) > area(rooms[apse])) apse = i;
            }
        }
        if (apse >= 0) used[apse] = 1;

        let octagon = -1;
        const octagonBias = { sanctum: 4, lab: 3, treasury: 3, forge: 3, grove: 2 };
        let octagonScore = -1;
        for (let i = 0; i < rooms.length; i++) {
            if (used[i] || skipShape(i)) continue;
            const room = rooms[i];
            if (room.w < 8 || room.h < 8) continue;
            const score = area(room) + (octagonBias[room.type] || 0) * 20;
            if (score > octagonScore) { octagonScore = score; octagon = i; }
        }
        if (octagon >= 0) used[octagon] = 1;

        const chapels = [];
        for (let i = 0; i < rooms.length && chapels.length < 2; i++) {
            if (used[i] || skipShape(i)) continue;
            const room = rooms[i];
            if (room.w < 6 || room.h < 6) continue;
            chapels.push(i);
            used[i] = 1;
        }

        const carved = {};
        function carveArm(roomIndex, horizontal) {
            const room = rooms[roomIndex];
            const tiles = tryCarve(roomIndex, function (depth) {
                if (horizontal) {
                    const y0 = room.cy - 1, y1 = room.cy + 1;
                    const west = rect(room.x - depth, y0, room.x - 1, y1);
                    const east = rect(room.x + room.w, y0, room.x + room.w + depth - 1, y1);
                    return west.concat(east);
                }
                const x0 = room.cx - 1, x1 = room.cx + 1;
                const north = rect(x0, room.y - depth, x1, room.y - 1);
                const south = rect(x0, room.y + room.h, x1, room.y + room.h + depth - 1);
                return north.concat(south);
            });
            if (tiles) carved[roomIndex] = (carved[roomIndex] || []).concat(tiles);
            return tiles;
        }
        function carveBay(roomIndex, side) {
            const room = rooms[roomIndex];
            const alongX = room.w >= room.h;
            return tryCarve(roomIndex, function (depth) {
                const span = 2;
                if (alongX) {
                    const x = room.cx + (side < 0 ? -3 : 2);
                    const y = side < 0 ? room.y - depth : room.y + room.h;
                    const y1 = side < 0 ? room.y - 1 : room.y + room.h + depth - 1;
                    return rect(x, y, x + span, y1);
                }
                const y = room.cy + (side < 0 ? -3 : 2);
                const x = side < 0 ? room.x - depth : room.x + room.w;
                const x1 = side < 0 ? room.x - 1 : room.x + room.w + depth - 1;
                return rect(x, y, x1, y + span);
            });
        }

        if (cathedral >= 0) {
            rooms[cathedral].spectacle = 'cathedral';
            if (mutable(cathedral)) carveArm(cathedral, rooms[cathedral].w < rooms[cathedral].h);
        }
        if (apse >= 0) {
            rooms[apse].spectacle = 'apse';
            const room = rooms[apse];
            const spawn = rooms[spawnIdx];
            const awayX = Math.abs(room.cx - spawn.cx) >= Math.abs(room.cy - spawn.cy);
            const side = awayX ? (room.cx >= spawn.cx ? 1 : -1) : (room.cy >= spawn.cy ? 1 : -1);
            const tiles = mutable(apse) ? tryCarve(apse, function (depth) {
                if (awayX) {
                    const x = side > 0 ? room.x + room.w : room.x - depth;
                    const x1 = side > 0 ? room.x + room.w + depth - 1 : room.x - 1;
                    const full = rect(x, room.cy - 2, x1, room.cy + 2);
                    return full.filter(function (t) {
                        const outer = side > 0 ? t[0] === x1 : t[0] === x;
                        return !(outer && Math.abs(t[1] - room.cy) === 2);
                    });
                }
                const y = side > 0 ? room.y + room.h : room.y - depth;
                const y1 = side > 0 ? room.y + room.h + depth - 1 : room.y - 1;
                const full = rect(room.cx - 2, y, room.cx + 2, y1);
                return full.filter(function (t) {
                    const outer = side > 0 ? t[1] === y1 : t[1] === y;
                    return !(outer && Math.abs(t[0] - room.cx) === 2);
                });
            }) : null;
            if (tiles) carved[apse] = tiles;
        }
        chapels.forEach(function (index, n) {
            rooms[index].spectacle = 'chapel';
            const bay = mutable(index) ? (carveBay(index, n % 2 === 0 ? -1 : 1) || carveBay(index, n % 2 === 0 ? 1 : -1)) : null;
            if (bay) carved[index] = bay;
        });
        if (octagon >= 0) {
            rooms[octagon].spectacle = 'octagon';
            const room = rooms[octagon];
            const corners = [
                [room.x, room.y], [room.x + 1, room.y], [room.x, room.y + 1],
                [room.x + room.w - 1, room.y], [room.x + room.w - 2, room.y], [room.x + room.w - 1, room.y + 1],
                [room.x, room.y + room.h - 1], [room.x + 1, room.y + room.h - 1], [room.x, room.y + room.h - 2],
                [room.x + room.w - 1, room.y + room.h - 1], [room.x + room.w - 2, room.y + room.h - 1], [room.x + room.w - 1, room.y + room.h - 2]
            ];
            const unique = [];
            const seenCorner = {};
            corners.forEach(function (c) {
                const key = c[0] + ',' + c[1];
                if (seenCorner[key] || !inBounds(c[0], c[1])) return;
                seenCorner[key] = 1;
                if (roomAt(c[0], c[1]) !== octagon || !isOpen(c[0], c[1])) return;
                if (room.hasStairsDown && Math.abs(c[0] - room.cx) <= 1 && Math.abs(c[1] - room.cy) <= 1) return;
                unique.push(c);
            });
            if (unique.length && mutable(octagon)) {
                const prev = unique.map(function (t) { return grid[t[0]][t[1]]; });
                commitIfReachable(
                    function () {
                        unique.forEach(function (t) {
                            grid[t[0]][t[1]] = 1;
                            owner[t[1] * gs + t[0]] = -1;
                        });
                    },
                    function () {
                        unique.forEach(function (t, i) {
                            grid[t[0]][t[1]] = prev[i];
                            owner[t[1] * gs + t[0]] = octagon;
                        });
                    }
                );
            }
        }

        function tryDais(roomIndex, tiles) {
            const room = rooms[roomIndex];
            const level = room.level || 0;
            if (!heights || level >= maxLevel || tiles.length < 4) return false;
            const next = level + 1;
            const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
            const set = {};
            for (let i = 0; i < tiles.length; i++) {
                const x = tiles[i][0], y = tiles[i][1];
                if (!isOpen(x, y)) return false;
                if (room.hasStairsDown && Math.abs(x - room.cx) <= 1 && Math.abs(y - room.cy) <= 1) return false;
                set[x + ',' + y] = 1;
            }
            for (let i = 0; i < tiles.length; i++) {
                const x = tiles[i][0], y = tiles[i][1];
                for (let d = 0; d < dirs.length; d++) {
                    const nx = x + dirs[d][0], ny = y + dirs[d][1];
                    if (!isOpen(nx, ny) || set[nx + ',' + ny]) continue;
                    if (heightAt(nx, ny) !== level) return false;
                }
            }
            const prev = tiles.map(function (t) { return heightAt(t[0], t[1]); });
            return commitIfReachable(
                function () {
                    tiles.forEach(function (t) { heights[t[1] * gs + t[0]] = next; });
                    room.dais = true;
                },
                function () {
                    tiles.forEach(function (t, i) { heights[t[1] * gs + t[0]] = prev[i]; });
                    room.dais = false;
                }
            );
        }

        const spawn = rooms[spawnIdx];
        function farEnd(room) {
            const awayX = Math.abs(room.cx - spawn.cx) >= Math.abs(room.cy - spawn.cy);
            const positive = awayX ? room.cx >= spawn.cx : room.cy >= spawn.cy;
            return { awayX: awayX, positive: positive };
        }
        if (cathedral >= 0) {
            const room = rooms[cathedral];
            const end = farEnd(room);
            const tiles = [];
            if (end.awayX) {
                const x = end.positive ? room.x + room.w - 3 : room.x + 1;
                for (let dx = 0; dx < 2; dx++) {
                    for (let y = room.cy - 1; y <= room.cy + 1; y++) tiles.push([x + dx, y]);
                }
            } else {
                const y = end.positive ? room.y + room.h - 3 : room.y + 1;
                for (let dy = 0; dy < 2; dy++) {
                    for (let x = room.cx - 1; x <= room.cx + 1; x++) tiles.push([x, y + dy]);
                }
            }
            if (mutable(cathedral)) tryDais(cathedral, tiles.filter(function (t) { return inBounds(t[0], t[1]); }));
        }
        if (apse >= 0) {
            const room = rooms[apse];
            const end = farEnd(room);
            const tiles = [];
            if (end.awayX) {
                const x = end.positive ? Math.min(room.x + room.w - 2, room.cx + 1) : Math.max(room.x, room.cx - 2);
                for (let dx = 0; dx < 2; dx++) {
                    for (let y = room.cy - 1; y <= room.cy + 1; y++) tiles.push([x + dx, y]);
                }
            } else {
                const y = end.positive ? Math.min(room.y + room.h - 2, room.cy + 1) : Math.max(room.y, room.cy - 2);
                for (let dy = 0; dy < 2; dy++) {
                    for (let x = room.cx - 1; x <= room.cx + 1; x++) tiles.push([x, y + dy]);
                }
            }
            if (mutable(apse)) tryDais(apse, tiles.filter(function (t) { return inBounds(t[0], t[1]) && inside(room, t[0], t[1]); }));
        }

        if (!rooms[spawnIdx].spectacle && rooms[spawnIdx].w >= 6 && rooms[spawnIdx].h >= 6 && rooms[spawnIdx] !== mainArena) {
            rooms[spawnIdx].spectacle = 'entry';
        }

        function crownFor(room) {
            if (room.spectacle === 'cathedral' || room.type === 'boss' || room.epic === 'grandhall') return 150;
            if (room.spectacle === 'octagon' || room.spectacle === 'apse') return 110;
            if (room.spectacle === 'entry') return 80;
            if (room.spectacle === 'chapel') return 56;
            if (room === mainArena) return 130;
            if (Math.min(room.w, room.h) >= 8) return 96;
            return 52;
        }
        function baseClear(room) {
            return Math.max(room.ceilingHeight || 0, dungeon.ceiling || 0, dungeon.defaultCeiling || 0, EDGE_CLEAR);
        }

        for (let i = 0; i < rooms.length; i++) {
            const room = rooms[i];
            const crown = crownFor(room);
            const base = baseClear(room);
            const roomFloor = (room.level || 0) * stepH;
            const half = Math.max(1, Math.min(room.w, room.h) / 2);
            for (let y = 0; y < gs; y++) {
                for (let x = 0; x < gs; x++) {
                    if (owner[y * gs + x] !== i || !isOpen(x, y)) continue;
                    const annex = !inside(room, x, y);
                    const edge = Math.min(x - room.x, room.x + room.w - 1 - x, y - room.y, room.y + room.h - 1 - y);
                    const t = annex ? 0.25 : Math.max(0, Math.min(1, edge / half));
                    let extra = t * crown;
                    if (!annex && room.spectacle === 'cathedral' && edge >= half - 0.6) extra += 90;
                    const floorY = heightAt(x, y) * stepH;
                    const plane = (annex ? floorY : roomFloor) + (annex ? Math.round(base * 0.78) : base) + extra;
                    ceilings[y * gs + x] = Math.max(floorY + 150, Math.round(plane));
                }
            }
            if (!room.ceilingHeight) room.ceilingHeight = base;
        }

        for (let y = 1; y < gs - 1; y++) {
            for (let x = 1; x < gs - 1; x++) {
                if (!isOpen(x, y) || owner[y * gs + x] >= 0) continue;
                const floorY = heightAt(x, y) * stepH;
                const existing = ceilings[y * gs + x];
                const base = existing > floorY ? existing : floorY + Math.max(dungeon.ceiling || 0, dungeon.defaultCeiling || 0, EDGE_CLEAR);
                const lifted = Math.max(base, floorY + 150);
                const openX = isOpen(x - 1, y) && isOpen(x + 1, y);
                const openZ = isOpen(x, y - 1) && isOpen(x, y + 1);
                let bonus = 28;
                if (openX && !openZ) bonus = (x % 4 === 0) ? 72 : 0;
                else if (openZ && !openX) bonus = (y % 4 === 0) ? 72 : 0;
                ceilings[y * gs + x] = Math.round(lifted + bonus);
            }
        }

        function pushColumn(list, x, y, room) {
            if (!inBounds(x, y) || !isOpen(x, y)) return;
            if (room && room.hasStairsDown && Math.abs(x - room.cx) <= 1 && Math.abs(y - room.cy) <= 1) return;
            if (Math.abs(x - room.cx) + Math.abs(y - room.cy) === 0) return;
            list.push({ tx: x, ty: y });
        }
        function windowsAlong(room, axis) {
            const windows = [];
            if (axis === 'x') {
                for (let x = room.x + 1; x < room.x + room.w - 1 && windows.length < 16; x += 2) {
                    [[room.y, -1], [room.y + room.h - 1, 1]].forEach(function (side) {
                        if (isWall(x, side[0] + side[1]) && isOpen(x, side[0])) {
                            windows.push({ tx: x, ty: side[0], dx: 0, dy: side[1] });
                        }
                    });
                }
            } else {
                for (let y = room.y + 1; y < room.y + room.h - 1 && windows.length < 16; y += 2) {
                    [[room.x, -1], [room.x + room.w - 1, 1]].forEach(function (side) {
                        if (isWall(side[0] + side[1], y) && isOpen(side[0], y)) {
                            windows.push({ tx: side[0], ty: y, dx: side[1], dy: 0 });
                        }
                    });
                }
            }
            return windows;
        }
        function roseFor(room, axis) {
            const end = farEnd(room);
            if (axis === 'x') {
                const tx = end.positive ? room.x + room.w - 1 : room.x;
                const dx = end.positive ? 1 : -1;
                if (!isOpen(tx, room.cy) || !isWall(tx + dx, room.cy)) return null;
                return { tx: tx, ty: room.cy, dx: dx, dy: 0 };
            }
            const ty = end.positive ? room.y + room.h - 1 : room.y;
            const dy = end.positive ? 1 : -1;
            if (!isOpen(room.cx, ty) || !isWall(room.cx, ty + dy)) return null;
            return { tx: room.cx, ty: ty, dx: 0, dy: dy };
        }

        const spectacles = [];
        if (cathedral >= 0) {
            const room = rooms[cathedral];
            const axis = room.w >= room.h ? 'x' : 'z';
            const columns = [];
            const ribs = [];
            if (axis === 'x') {
                const y0 = room.y + 1, y1 = room.y + room.h - 2;
                for (let x = room.x + 2; x < room.x + room.w - 2; x += 3) {
                    pushColumn(columns, x, y0, room);
                    if (y1 !== y0) pushColumn(columns, x, y1, room);
                    if (y1 - y0 >= 2 && isOpen(x, room.cy)) {
                        ribs.push({ tx: x, ty: (y0 + y1) / 2, spanTiles: y1 - y0, axis: 'z' });
                    }
                }
            } else {
                const x0 = room.x + 1, x1 = room.x + room.w - 2;
                for (let y = room.y + 2; y < room.y + room.h - 2; y += 3) {
                    pushColumn(columns, x0, y, room);
                    if (x1 !== x0) pushColumn(columns, x1, y, room);
                    if (x1 - x0 >= 2 && isOpen(room.cx, y)) {
                        ribs.push({ tx: (x0 + x1) / 2, ty: y, spanTiles: x1 - x0, axis: 'x' });
                    }
                }
            }
            spectacles.push({
                kind: 'cathedral', room: cathedral, axis: axis,
                columns: columns, ribs: ribs, windows: windowsAlong(room, axis),
                rose: roseFor(room, axis), oculus: { tx: room.cx, ty: room.cy }, inlay: true
            });
        }
        if (apse >= 0) {
            const room = rooms[apse];
            const axis = room.w >= room.h ? 'x' : 'z';
            const columns = [];
            [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(function (o) {
                pushColumn(columns, room.cx + o[0], room.cy + o[1], room);
            });
            const end = farEnd(room);
            let altar = { tx: room.cx, ty: room.cy };
            if (end.awayX) altar = { tx: end.positive ? room.x + room.w - 2 : room.x + 1, ty: room.cy };
            else altar = { tx: room.cx, ty: end.positive ? room.y + room.h - 2 : room.y + 1 };
            if (!isOpen(altar.tx, altar.ty)) altar = { tx: room.cx, ty: room.cy };
            spectacles.push({
                kind: 'apse', room: apse, axis: axis,
                columns: columns, ribs: [], windows: windowsAlong(room, axis).slice(0, 8),
                rose: roseFor(room, axis), oculus: { tx: room.cx, ty: room.cy },
                inlay: true, altar: altar
            });
        }
        if (octagon >= 0) {
            const room = rooms[octagon];
            const columns = [];
            const rx = Math.max(2, Math.floor(room.w / 2) - 2);
            const ry = Math.max(2, Math.floor(room.h / 2) - 2);
            for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
                pushColumn(columns, Math.round(room.cx + Math.cos(a) * rx), Math.round(room.cy + Math.sin(a) * ry), room);
            }
            spectacles.push({
                kind: 'octagon', room: octagon, axis: 'x',
                columns: columns, ribs: [], windows: windowsAlong(room, room.w >= room.h ? 'x' : 'z').slice(0, 8),
                rose: null, oculus: { tx: room.cx, ty: room.cy }, inlay: true
            });
        }
        chapels.forEach(function (index) {
            const room = rooms[index];
            const bay = carved[index] || [];
            let altar = { tx: room.cx, ty: room.cy };
            if (bay.length) {
                let sx = 0, sy = 0;
                bay.forEach(function (t) { sx += t[0]; sy += t[1]; });
                const tx = Math.round(sx / bay.length), ty = Math.round(sy / bay.length);
                if (isOpen(tx, ty)) altar = { tx: tx, ty: ty };
            }
            const columns = [];
            pushColumn(columns, altar.tx - 1, altar.ty, room);
            pushColumn(columns, altar.tx + 1, altar.ty, room);
            spectacles.push({
                kind: 'chapel', room: index, axis: room.w >= room.h ? 'x' : 'z',
                columns: columns, ribs: [], windows: [],
                rose: null, oculus: null, inlay: false, altar: altar
            });
        });
        if (rooms[spawnIdx].spectacle === 'entry') {
            const room = rooms[spawnIdx];
            spectacles.push({
                kind: 'entry', room: spawnIdx, axis: room.w >= room.h ? 'x' : 'z',
                columns: [], ribs: [], windows: windowsAlong(room, room.w >= room.h ? 'x' : 'z').slice(0, 6),
                rose: null, oculus: { tx: room.cx, ty: room.cy }, inlay: true
            });
        }

        dungeon.spectacles = spectacles;
        return dungeon;
    }

    function dress(opts) {
        const THREE = window.THREE;
        const dungeon = opts && opts.dungeon;
        if (!THREE || !dungeon || !dungeon.spectacles || !dungeon.spectacles.length) return;
        const specs = dungeon.spectacles;
        const addMesh = opts.addMesh;
        const palette = opts.palette || { stone: 0x3b4958, dark: 0x25303b, metal: 0x72502e, accent: 0xb6a27c, glow: 0x83e8d4 };
        const isLow = !!opts.isLow;
        const gs = dungeon.gridSize;
        const floorY = opts.floorElevation || function (x, y) {
            return (dungeon.heights ? (dungeon.heights[y * gs + x] || 0) : 0) * (dungeon.stepH || 24);
        };
        const ceilY = function (x, y) {
            const c = dungeon.ceilings && dungeon.ceilings[y * gs + x];
            return c > 0 ? c : floorY(x, y) + 180;
        };

        const stone = new THREE.MeshStandardMaterial({ color: palette.stone, roughness: 0.78, metalness: 0.16 });
        const dark = new THREE.MeshStandardMaterial({ color: palette.dark, roughness: 0.9, metalness: 0.08 });
        const metal = new THREE.MeshStandardMaterial({ color: palette.metal, roughness: 0.38, metalness: 0.72 });
        const glow = new THREE.MeshStandardMaterial({
            color: palette.glow, emissive: palette.glow, emissiveIntensity: 1.15, roughness: 0.28
        });
        const accent = new THREE.MeshStandardMaterial({
            color: palette.accent, emissive: palette.accent, emissiveIntensity: 0.85, roughness: 0.32
        });
        const glass = new THREE.MeshStandardMaterial({
            color: palette.glow, emissive: palette.glow, emissiveIntensity: 1.35,
            roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.72,
            side: THREE.DoubleSide
        });
        const rayMat = new THREE.MeshBasicMaterial({
            color: palette.glow, transparent: true, opacity: 0.045,
            depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
        });
        if (opts.animPulse) {
            opts.animPulse(glow, 1.15, 0.4, 1.3);
            opts.animPulse(accent, 0.85, 0.3, 1.1);
            opts.animPulse(glass, 1.35, 0.45, 0.8);
        }

        const columns = [], caps = [], bases = [], rings = [], ribs = [], keys = [];
        const windows = [], mullions = [], bars = [], altars = [], rays = [], ringsFloor = [];
        const dummy = new THREE.Object3D();

        function bake(geo, mat, items, orient) {
            if (!items.length) return;
            const mesh = new THREE.InstancedMesh(geo, mat, items.length);
            mesh.frustumCulled = false;
            mesh.userData.lifted = true;
            items.forEach(function (item, index) {
                dummy.position.set(item.x, item.y, item.z);
                dummy.scale.set(1, 1, 1);
                dummy.rotation.set(0, 0, 0);
                dummy.quaternion.identity();
                if (orient) orient(dummy, item);
                else {
                    dummy.scale.set(item.sx || 1, item.sy || 1, item.sz || 1);
                    if (item.ry) dummy.rotation.y = item.ry;
                }
                dummy.updateMatrix();
                mesh.setMatrixAt(index, dummy.matrix);
            });
            mesh.instanceMatrix.needsUpdate = true;
            addMesh(mesh);
        }

        let rayBudget = isLow ? 2 : 4;
        specs.forEach(function (spec) {
            (spec.columns || []).forEach(function (col) {
                const y0 = floorY(col.tx, col.ty);
                const y1 = ceilY(col.tx, col.ty);
                const h = Math.max(56, y1 - y0 - 12);
                const x = col.tx * 48 + 24;
                const z = col.ty * 48 + 24;
                bases.push({ x: x, y: y0 + 3, z: z });
                columns.push({ x: x, y: y0 + 6 + h / 2, z: z, sy: h / 64 });
                caps.push({ x: x, y: y0 + 6 + h, z: z });
                rings.push({ x: x, y: y0 + 6 + h * 0.62, z: z });
                rings.push({ x: x, y: y0 + 14, z: z });
            });

            (spec.ribs || []).forEach(function (rib) {
                const samples = 6;
                const half = Math.max(48, rib.spanTiles * 48 / 2);
                const cx = rib.tx * 48 + 24;
                const cz = rib.ty * 48 + 24;
                const tx = Math.max(0, Math.min(gs - 1, Math.round(rib.tx)));
                const ty = Math.max(0, Math.min(gs - 1, Math.round(rib.ty)));
                const crown = ceilY(tx, ty) - 14;
                const spring = Math.max(floorY(tx, ty) + 72, crown - (spec.kind === 'cathedral' ? 78 : 48));
                const pointAt = function (t) {
                    const k = Math.pow(1 - Math.abs(t * 2 - 1), 1.35);
                    const y = spring + Math.max(24, crown - spring) * k;
                    if (rib.axis === 'x') return { x: cx - half + t * half * 2, y: y, z: cz };
                    return { x: cx, y: y, z: cz - half + t * half * 2 };
                };
                for (let s = 0; s < samples; s++) {
                    const a = pointAt(s / samples);
                    const b = pointAt((s + 1) / samples);
                    const len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
                    if (len < 4 || len > 140) continue;
                    const along = rib.axis === 'x' ? (b.x - a.x) : (b.z - a.z);
                    ribs.push({
                        x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2,
                        pitch: rib.axis === 'z' ? -Math.atan2(b.y - a.y, along) : 0,
                        roll: rib.axis === 'x' ? Math.atan2(b.y - a.y, along) : 0,
                        sz: len / 10
                    });
                }
                const top = pointAt(0.5);
                keys.push({ x: top.x, y: top.y + 3, z: top.z });
            });

            (spec.windows || []).forEach(function (win) {
                const y0 = floorY(win.tx, win.ty);
                const clear = Math.max(80, ceilY(win.tx, win.ty) - y0);
                const x = win.tx * 48 + 24 + win.dx * 22;
                const z = win.ty * 48 + 24 + win.dy * 22;
                const y = y0 + clear * 0.64;
                const ry = win.dx !== 0 ? Math.PI / 2 : 0;
                windows.push({ x: x, y: y, z: z, ry: ry, sy: Math.min(1.35, clear / 220) });
                mullions.push({ x: x, y: y, z: z, ry: ry, sy: Math.min(1.35, clear / 220) });
                bars.push({ x: x, y: y, z: z, ry: ry });
            });

            if (spec.oculus) {
                const y0 = floorY(spec.oculus.tx, spec.oculus.ty);
                const y1 = ceilY(spec.oculus.tx, spec.oculus.ty);
                const clear = y1 - y0;
                ringsFloor.push({
                    x: spec.oculus.tx * 48 + 24,
                    y: y0 + 0.7,
                    z: spec.oculus.ty * 48 + 24,
                    s: spec.kind === 'cathedral' ? 1.7 : 1.15
                });
                // Keep the shaft in the upper vault. A cone down to the floor
                // swallows the camera and reads as a solid triangle.
                if (spec.kind !== 'entry' && rayBudget > 0 && clear > 140) {
                    rayBudget--;
                    const bottom = y0 + clear * 0.62;
                    const h = Math.max(36, y1 - 8 - bottom);
                    rays.push({
                        x: spec.oculus.tx * 48 + 24,
                        y: bottom + h / 2,
                        z: spec.oculus.ty * 48 + 24,
                        sy: h / 70
                    });
                }
            }

            if (spec.altar && dungeon.grid[spec.altar.tx] && dungeon.grid[spec.altar.tx][spec.altar.ty] !== 1) {
                const y0 = floorY(spec.altar.tx, spec.altar.ty);
                altars.push({ x: spec.altar.tx * 48 + 24, y: y0 + 7, z: spec.altar.ty * 48 + 24 });
            }

            if (spec.inlay) {
                const room = dungeon.rooms[spec.room];
                if (room) {
                    const y0 = floorY(room.cx, room.cy) + 0.65;
                    const alongX = (spec.axis || 'x') === 'x';
                    const len = Math.max(room.w, room.h) * 48 * 0.72;
                    const runner = new THREE.Mesh(
                        new THREE.BoxGeometry(alongX ? len : 18, 0.5, alongX ? 18 : len),
                        metal
                    );
                    runner.position.set(room.cx * 48 + 24, y0, room.cy * 48 + 24);
                    runner.userData.lifted = true;
                    addMesh(runner);
                    const thread = new THREE.Mesh(
                        new THREE.BoxGeometry(alongX ? len * 0.92 : 3.2, 0.55, alongX ? 3.2 : len * 0.92),
                        glow
                    );
                    thread.position.set(room.cx * 48 + 24, y0 + 0.2, room.cy * 48 + 24);
                    thread.userData.lifted = true;
                    addMesh(thread);
                }
            }

            if (spec.rose) {
                const y0 = floorY(spec.rose.tx, spec.rose.ty);
                const clear = Math.max(90, ceilY(spec.rose.tx, spec.rose.ty) - y0);
                const group = new THREE.Group();
                group.position.set(
                    spec.rose.tx * 48 + 24 + spec.rose.dx * 23,
                    y0 + clear * 0.68,
                    spec.rose.ty * 48 + 24 + spec.rose.dy * 23
                );
                group.lookAt(
                    group.position.x + spec.rose.dx,
                    group.position.y,
                    group.position.z + spec.rose.dy
                );
                const outer = new THREE.Mesh(new THREE.RingGeometry(16, 22, 28), metal);
                const inner = new THREE.Mesh(new THREE.RingGeometry(6, 9, 20), glow);
                const pane = new THREE.Mesh(new THREE.CircleGeometry(15, 24), glass);
                group.add(outer, inner, pane);
                for (let i = 0; i < 8; i++) {
                    const petal = new THREE.Mesh(new THREE.CircleGeometry(3.2, 10), i % 2 ? accent : glow);
                    const a = (i / 8) * Math.PI * 2;
                    petal.position.set(Math.cos(a) * 11, Math.sin(a) * 11, 0.4);
                    group.add(petal);
                }
                group.userData.lifted = true;
                addMesh(group);
            }
        });

        bake(new THREE.CylinderGeometry(4.2, 5.4, 64, 10), stone, columns, function (d, item) {
            d.scale.set(1, item.sy || 1, 1);
        });
        bake(new THREE.BoxGeometry(16, 7, 16), dark, caps);
        bake(new THREE.CylinderGeometry(8, 9, 6, 10), dark, bases);
        bake(new THREE.TorusGeometry(6.2, 0.55, 6, 16), metal, rings, function (d) {
            d.rotation.x = Math.PI / 2;
        });
        bake(new THREE.BoxGeometry(4.5, 6, 10), stone, ribs, function (d, item) {
            d.rotation.set(item.pitch || 0, 0, item.roll || 0);
            d.scale.set(1, 1, item.sz || 1);
        });
        bake(new THREE.OctahedronGeometry(3.2, 0), glow, keys);
        bake(new THREE.PlaneGeometry(30, 46), glass, windows, function (d, item) {
            d.rotation.y = item.ry || 0;
            d.scale.set(1, item.sy || 1, 1);
        });
        bake(new THREE.BoxGeometry(1.4, 46, 1.4), dark, mullions, function (d, item) {
            d.rotation.y = item.ry || 0;
            d.scale.set(1, item.sy || 1, 1);
        });
        bake(new THREE.BoxGeometry(30, 1.3, 1.4), dark, bars, function (d, item) {
            d.rotation.y = item.ry || 0;
        });
        bake(new THREE.CylinderGeometry(2.5, 9, 70, 12, 1, true), rayMat, rays, function (d, item) {
            d.scale.set(1, item.sy || 1, 1);
        });
        bake(new THREE.RingGeometry(10, 16, 28), glow, ringsFloor, function (d, item) {
            d.rotation.x = -Math.PI / 2;
            d.scale.set(item.s || 1, item.s || 1, 1);
        });
        bake(new THREE.BoxGeometry(22, 14, 14), dark, altars);
        if (altars.length) {
            const tops = altars.map(function (a) { return { x: a.x, y: a.y + 8, z: a.z }; });
            bake(new THREE.BoxGeometry(16, 2, 8), glow, tops);
        }

        if (opts.addPointLight && !isLow) {
            specs.forEach(function (spec) {
                if (!spec.oculus) return;
                const y = ceilY(spec.oculus.tx, spec.oculus.ty) - 18;
                opts.addPointLight(palette.glow, spec.kind === 'cathedral' ? 1.8 : 1.2, 220,
                    spec.oculus.tx * 48 + 24, y, spec.oculus.ty * 48 + 24);
            });
        }
    }

    window.GraveGainDungeonSpectacle = { impress: impress, dress: dress };
})();
