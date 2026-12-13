(function () {
    'use strict';

    class PhysicsController {
        arenaSurfacesAt(tilemap, x, z) {
            const arena = tilemap?.arena;
            return arena ? arena.surfaces.filter(s => x >= s.minX && x < s.maxX && z >= s.minZ && z < s.maxZ) : [];
        }

        ceilingAt(tilemap, x, z) {
            const arena = tilemap?.arena;
            const contains = room => x >= room.x * 48 && x < (room.x + room.w) * 48 &&
                z >= room.y * 48 && z < (room.y + room.h) * 48;
            const gridSize = tilemap?.gridSize || tilemap?.grid?.length || 0;
            let vault = 0;
            if (gridSize && tilemap.ceilings) {
                const tx = Math.max(0, Math.min(gridSize - 1, Math.floor(x / 48)));
                const ty = Math.max(0, Math.min(gridSize - 1, Math.floor(z / 48)));
                vault = tilemap.ceilings[ty * gridSize + tx] || 0;
            }
            if (arena && (contains(arena.room) || arena.overlookRooms?.some(contains))) {
                return Math.max(arena.ceiling || 0, vault);
            }
            if (vault > 0) return vault;
            const floorY = PhysicsController.groundHeightAt ? PhysicsController.groundHeightAt(tilemap, x, z) : 0;
            return floorY + (tilemap?.ceiling || 124);
        }

        moveEntityWithCollision(entity, dx, dy, tilemap, obstacles = [], bodyHeight = 0) {
            if (!entity || !Number.isFinite(dx) || !Number.isFinite(dy)) return;
            if (!Number.isFinite(entity.x) || !Number.isFinite(entity.y)) return;
            // Terrace ground offset (3dA gy pattern): remembered per entity,
            // refreshed on every move so renderers can ride the dungeon floor.
            if (entity.gy === undefined) {
                entity.gy = PhysicsController.groundHeightAt(tilemap, entity.x, entity.y);
            }
            // Running ground reference for the climb gate below. It tracks the
            // live tile under the entity (not the move-entry gy) so a long
            // subdivided move can walk up eased stairs one level at a time,
            // while any single sub-step climbing more than one level is
            // still rejected. Drops always pass.
            let groundRef = PhysicsController.groundHeightAt(tilemap, entity.x, entity.y);
            const hasArena = bodyHeight > 0 && Boolean(tilemap?.arena);
            const stepSize = hasArena ? 6 : 12;
            const steps = Math.min(32, Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / stepSize)));
            const stepX = dx / steps;
            const stepY = dy / steps;

            const move = (x, z) => {
                if (this.isColliding(x, z, entity.radius, tilemap, obstacles, entity)) return;
                // Terrace step rule: climbs of more than one level are
                // blocked (the move is rejected); drops are always allowed.
                if (!PhysicsController.stepReachable(tilemap, entity.x, entity.y, x, z, groundRef)) return;
                if (hasArena) {
                    const feet = Number.isFinite(entity.yElevation) ? entity.yElevation : 0;
                    const terrace = PhysicsController.groundHeightAt(tilemap, x, z);
                    const stepLimit = feet + (entity.grounded ? 7 : 0);
                    // Always keep the terrace as a floor candidate. Arena
                    // rooms used to start at 0 and ignore raised flagstone,
                    // which let players fall through the visible floor.
                    let stepTop = Math.max(terrace, feet);
                    const surfaces = this.arenaSurfacesAt(tilemap, x, z);
                    for (const surface of surfaces) {
                        if (surface.top <= stepLimit) stepTop = Math.max(stepTop, surface.top);
                    }
                    const head = stepTop + bodyHeight;
                    if (head > this.ceilingAt(tilemap, x, z) ||
                        surfaces.some(s => s.top > stepTop && s.bottom < head)) return;
                    entity.yElevation = stepTop;
                }
                entity.x = x;
                entity.y = z;
                groundRef = PhysicsController.groundHeightAt(tilemap, x, z);
            };

            for (let i = 0; i < steps; i++) {
                if (stepX) move(entity.x + stepX, entity.y);
                if (stepY) move(entity.x, entity.y + stepY);
            }
            entity.gy = PhysicsController.groundHeightAt(tilemap, entity.x, entity.y);
        }

        isColliding(x, y, radius, tilemap, obstacles = [], previousPosition = null) {
            if (tilemap?.grid) {
                const gridSize = tilemap.gridSize || tilemap.grid.length;
                const mapSize = gridSize * 48;
                if (x - radius < 0 || y - radius < 0 || x + radius > mapSize || y + radius > mapSize) return true;

                const minX = Math.floor((x - radius) / 48);
                const maxX = Math.floor((x + radius) / 48);
                const minY = Math.floor((y - radius) / 48);
                const maxY = Math.floor((y + radius) / 48);
                const radiusSq = radius * radius;
                for (let tx = minX; tx <= maxX; tx++) {
                    for (let ty = minY; ty <= maxY; ty++) {
                        const cell = tilemap.grid[tx]?.[ty];
                        if (cell !== 1 && cell !== 6) continue;
                        const closestX = Math.max(tx * 48, Math.min(x, (tx + 1) * 48));
                        const closestY = Math.max(ty * 48, Math.min(y, (ty + 1) * 48));
                        const dx = x - closestX;
                        const dy = y - closestY;
                        if (dx * dx + dy * dy < radiusSq) return true;
                    }
                }
            }

            return obstacles.some(obstacle => {
                if (!obstacle || obstacle.broken) return false;
                const obstacleY = Number.isFinite(obstacle.z) ? obstacle.z : obstacle.y;
                if (!Number.isFinite(obstacle.x) || !Number.isFinite(obstacleY)) return false;
                const combinedRadius = radius + (obstacle.radius || 16);
                const distance = Math.hypot(x - obstacle.x, y - obstacleY);
                if (distance >= combinedRadius) return false;
                if (!previousPosition) return true;
                const previousDistance = Math.hypot(previousPosition.x - obstacle.x, previousPosition.y - obstacleY);
                return distance < previousDistance;
            });
        }
    }

    // Multi-height helpers. STEP matches DungeonGenerator.stepH.
    // Mirrors 3dA collision.js: per-tile ground heights plus a climb gate.
    // 3dA allows climbs of at most half a level; 3dB allows a full level so
    // the stair corridors the generator eases (at most one level per tile)
    // stay traversable. Drops of any distance are always allowed.
    PhysicsController.STEP = 24;
    PhysicsController.groundHeightAt = function (tilemap, x, y) {
        try {
            if (!tilemap || !tilemap.heights) return 0;
            const gridSize = tilemap.gridSize || (tilemap.grid ? tilemap.grid.length : 0);
            if (!gridSize) return 0;
            const tx = Math.floor(x / 48);
            const ty = Math.floor(y / 48);
            if (tx < 0 || ty < 0 || tx >= gridSize || ty >= gridSize) return 0;
            return (tilemap.heights[ty * gridSize + tx] || 0) * (tilemap.stepH || 24);
        } catch (_) { return 0; }
    };
    PhysicsController.stepReachable = function (tilemap, fromX, fromY, toX, toY, fromGroundY) {
        try {
            if (!tilemap || !tilemap.heights) return true;
            const toH = PhysicsController.groundHeightAt(tilemap, toX, toY);
            const step = tilemap.stepH || 24;
            const fromH = (fromGroundY === undefined) ? PhysicsController.groundHeightAt(tilemap, fromX, fromY) : fromGroundY;
            // Block climbs of more than one level; dropping down is fine.
            return (toH - fromH) <= step;
        } catch (_) { return true; }
    };
    // The arena set-piece (arena room + overlook balconies) is authored in
    // absolute heights over its own floor of 0. Terrace levels govern the
    // dungeon floor everywhere else, so entity landing logic consults this
    // to decide which ground applies.
    PhysicsController.inArenaComplex = function (tilemap, x, z) {
        try {
            const arena = tilemap?.arena;
            if (!arena) return false;
            const rooms = [arena.room, ...(arena.overlookRooms || [])];
            return rooms.some(room => room &&
                x >= room.x * 48 && x < (room.x + room.w) * 48 &&
                z >= room.y * 48 && z < (room.y + room.h) * 48);
        } catch (_) { return false; }
    };

    // Combined support: terrace flagstone is ALWAYS the base floor. Arena
    // decks / sills stack on top. Optional prevY enables a fall sweep so thin
    // decks still catch a body that crossed their top during the frame.
    // ignoreAbove (drop-through) skips decks at or above that height.
    PhysicsController.supportFloorAt = function (tilemap, x, z, feetY, opts = {}) {
        try {
            const groundY = PhysicsController.groundHeightAt(tilemap, x, z) || 0;
            const feet = Number.isFinite(feetY) ? feetY : groundY;
            const prevY = opts.prevY;
            const ignoreAbove = opts.ignoreAbove;
            const loft = Math.max(feet, Number.isFinite(prevY) ? prevY : feet);
            let floor = groundY;
            const arena = tilemap?.arena;
            if (!arena?.surfaces?.length) return floor;
            for (let i = 0; i < arena.surfaces.length; i++) {
                const s = arena.surfaces[i];
                if (!s) continue;
                if (x < s.minX || x >= s.maxX || z < s.minZ || z >= s.maxZ) continue;
                if (Number.isFinite(ignoreAbove) && s.top >= ignoreAbove - 0.5) continue;
                if (s.top <= loft + 0.75) {
                    floor = Math.max(floor, s.top);
                    continue;
                }
                // Thin-deck catch: gravity stepped past the top this frame.
                if (Number.isFinite(prevY) && prevY > s.top && feet <= s.top + 0.75) {
                    floor = Math.max(floor, s.top);
                }
            }
            return floor;
        } catch (_) {
            return PhysicsController.groundHeightAt(tilemap, x, z) || 0;
        }
    };

    window.GraveGainPhysicsController = PhysicsController;
})();
