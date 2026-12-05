(function () {
    'use strict';

    class PhysicsController {
        moveEntityWithCollision(entity, dx, dy, tilemap, obstacles = [], bodyHeight = 0) {
            if (!entity || ![entity.x, entity.y, dx, dy].every(Number.isFinite)) return;
            const radius = entity.radius || 0;
            if (!tilemap) {
                entity.x += dx;
                entity.y += dy;
                return;
            }
            if (this.isColliding(entity.x, entity.y, radius, tilemap, obstacles, entity)) {
                PhysicsController.resolveOverlap(entity, tilemap, obstacles);
            }

            const distance = Math.max(Math.abs(dx), Math.abs(dy));
            const steps = Math.min(48, Math.max(1, Math.ceil(distance / 4)));
            const incrementX = dx / steps;
            const incrementY = dy / steps;
            let ground = PhysicsController.supportHeightAt(tilemap, entity.x, entity.y, radius);

            const canStepTo = (x, y) => {
                if (this.isColliding(x, y, radius, tilemap, obstacles, entity)) return false;
                const curFeet = Number.isFinite(entity.yElevation) ? Math.max(ground, entity.yElevation) : ground;
                if (!PhysicsController.stepReachable(tilemap, entity.x, entity.y, x, y, ground, entity.yElevation)) {
                    return false;
                }
                const nextSupport = PhysicsController.supportHeightAt(tilemap, x, y, radius);
                const step = tilemap.stepH || PhysicsController.STEP;
                if ((nextSupport - curFeet) > step + 0.001) return false;
                if (bodyHeight > 0) {
                    const ceilY = PhysicsController.ceilingHeightAt(tilemap, x, y, radius);
                    if (Math.max(nextSupport, curFeet) + bodyHeight > ceilY + 0.001) return false;
                }
                return true;
            };

            const tryStep = (x, y) => {
                if (!canStepTo(x, y)) return false;
                entity.x = x;
                entity.y = y;
                ground = PhysicsController.supportHeightAt(tilemap, x, y, radius);
                return true;
            };

            const tryAxisWithAssist = (inc, isX) => {
                if (inc === 0) return false;
                const nx = isX ? entity.x + inc : entity.x;
                const ny = isX ? entity.y : entity.y + inc;
                if (tryStep(nx, ny)) return true;

                // Gentle doorway corner-assist when moving along a single axis
                const nudge = Math.min(Math.abs(inc), 3);
                if (nudge <= 0.05) return false;
                for (const dir of [-1, 1]) {
                    const ax = isX ? nx : entity.x + dir * nudge;
                    const ay = isX ? entity.y + dir * nudge : ny;
                    if (tryStep(ax, ay)) return true;
                }
                return false;
            };

            for (let i = 0; i < steps; i++) {
                const movedX = incrementX !== 0 && (
                    incrementY === 0 ? tryAxisWithAssist(incrementX, true) : tryStep(entity.x + incrementX, entity.y)
                );
                const movedY = incrementY !== 0 && (
                    incrementX === 0 ? tryAxisWithAssist(incrementY, false) : tryStep(entity.x, entity.y + incrementY)
                );
                if (!movedX && !movedY) break;
            }

            entity.gy = PhysicsController.supportHeightAt(tilemap, entity.x, entity.y, radius);
            if (typeof entity.yElevation === 'number' && entity.yElevation < entity.gy) {
                entity.yElevation = entity.gy;
                if (typeof entity.platVy === 'number' && entity.platVy < 0) {
                    entity.platVy = 0;
                    if ('grounded' in entity) entity.grounded = true;
                }
            }
        }

        isColliding(x, y, radius, tilemap, obstacles = [], previousPosition = null) {
            const r = radius || 0;
            if (tilemap?.grid) {
                const gridSize = tilemap.gridSize || tilemap.grid.length;
                const mapSize = gridSize * 48;
                if (x - r < 0 || y - r < 0 || x + r > mapSize || y + r > mapSize) return true;

                const minX = Math.floor((x - r) / 48);
                const maxX = Math.floor((x + r) / 48);
                const minY = Math.floor((y - r) / 48);
                const maxY = Math.floor((y + r) / 48);
                const radiusSq = r * r;

                for (let tx = minX; tx <= maxX; tx++) {
                    for (let ty = minY; ty <= maxY; ty++) {
                        if (tx < 0 || tx >= gridSize || ty < 0 || ty >= gridSize) return true;
                        const cell = tilemap.grid[tx]?.[ty];
                        if (cell !== 1) continue;
                        const closestX = Math.max(tx * 48, Math.min(x, (tx + 1) * 48));
                        const closestY = Math.max(ty * 48, Math.min(y, (ty + 1) * 48));
                        const dx = x - closestX;
                        const dy = y - closestY;
                        if (dx * dx + dy * dy < radiusSq) return true;
                    }
                }
            }

            if (Array.isArray(obstacles) && obstacles.length) {
                return obstacles.some(obstacle => {
                    if (!obstacle || obstacle.broken) return false;
                    const obstacleY = Number.isFinite(obstacle.z) ? obstacle.z : obstacle.y;
                    if (!Number.isFinite(obstacle.x) || !Number.isFinite(obstacleY)) return false;
                    const combinedRadius = r + (obstacle.radius || 16);
                    const distance = Math.hypot(x - obstacle.x, y - obstacleY);
                    if (distance >= combinedRadius) return false;
                    if (!previousPosition) return true;
                    const previousDistance = Math.hypot(previousPosition.x - obstacle.x, previousPosition.y - obstacleY);
                    return distance < previousDistance;
                });
            }

            return false;
        }
    }

    // Multi-height helpers. STEP matches DungeonGenerator.stepH.
    PhysicsController.STEP = 24;

    PhysicsController._footprintSamples = function (tilemap, x, y, radius = 0) {
        const samples = [[x, y]];
        const r = Math.min((radius || 0) * 0.5, 8);
        if (r > 0.5) {
            samples.push([x - r, y], [x + r, y], [x, y - r], [x, y + r]);
        }
        if (!tilemap || !tilemap.grid) return samples;
        const gridSize = tilemap.gridSize || tilemap.grid.length;
        return samples.filter(([sx, sy]) => {
            const tx = Math.floor(sx / 48);
            const ty = Math.floor(sy / 48);
            if (tx < 0 || ty < 0 || tx >= gridSize || ty >= gridSize) return false;
            return tilemap.grid[tx]?.[ty] !== 1;
        });
    };

    PhysicsController.groundHeightAt = function (tilemap, x, y) {
        try {
            if (!tilemap || !tilemap.heights) return 0;
            const gridSize = tilemap.gridSize || (tilemap.grid ? tilemap.grid.length : 0);
            if (!gridSize) return 0;
            const tx = Math.max(0, Math.min(gridSize - 1, Math.floor(x / 48)));
            const ty = Math.max(0, Math.min(gridSize - 1, Math.floor(y / 48)));
            return (tilemap.heights[ty * gridSize + tx] || 0) * (tilemap.stepH || 24);
        } catch (_) { return 0; }
    };

    PhysicsController.supportHeightAt = function (tilemap, x, y, radius = 0) {
        try {
            if (!tilemap || !tilemap.heights) return 0;
            const samples = PhysicsController._footprintSamples(tilemap, x, y, radius);
            if (!samples.length) return PhysicsController.groundHeightAt(tilemap, x, y);
            let maxH = -Infinity;
            for (let i = 0; i < samples.length; i++) {
                const h = PhysicsController.groundHeightAt(tilemap, samples[i][0], samples[i][1]);
                if (h > maxH) maxH = h;
            }
            return maxH === -Infinity ? 0 : maxH;
        } catch (_) { return 0; }
    };

    PhysicsController.ceilingHeightAt = function (tilemap, x, y, radius = 0) {
        try {
            if (!tilemap) return 144;
            const gridSize = tilemap.gridSize || (tilemap.grid ? tilemap.grid.length : 0);
            const fallback = (x0, y0) => PhysicsController.groundHeightAt(tilemap, x0, y0) + (tilemap.defaultCeiling || 144);
            if (!gridSize || !tilemap.ceilings) return fallback(x, y);
            const samples = PhysicsController._footprintSamples(tilemap, x, y, radius);
            const pts = samples.length ? samples : [[x, y]];
            let minCeil = Infinity;
            for (let i = 0; i < pts.length; i++) {
                const tx = Math.max(0, Math.min(gridSize - 1, Math.floor(pts[i][0] / 48)));
                const ty = Math.max(0, Math.min(gridSize - 1, Math.floor(pts[i][1] / 48)));
                const c = tilemap.ceilings[ty * gridSize + tx];
                const ceilY = (c && c > 0) ? c : fallback(pts[i][0], pts[i][1]);
                if (ceilY < minCeil) minCeil = ceilY;
            }
            return minCeil === Infinity ? fallback(x, y) : minCeil;
        } catch (_) { return 144; }
    };

    PhysicsController.stepReachable = function (tilemap, fromX, fromY, toX, toY, fromGroundY, entityElevation) {
        try {
            if (!tilemap || !tilemap.heights) return true;
            const toH = PhysicsController.groundHeightAt(tilemap, toX, toY);
            const step = tilemap.stepH || 24;
            const fromH = (fromGroundY === undefined) ? PhysicsController.groundHeightAt(tilemap, fromX, fromY) : fromGroundY;
            const curFeet = Number.isFinite(entityElevation) ? Math.max(fromH, entityElevation) : fromH;
            // Climb at most one full terrace level above current feet; dropping any distance is fine.
            return (toH - curFeet) <= step + 0.001;
        } catch (_) { return true; }
    };

    PhysicsController.resolveOverlap = function (entity, tilemap, obstacles = []) {
        if (!entity || !tilemap) return false;
        const ctrl = new PhysicsController();
        const radius = entity.radius || 0;
        if (!ctrl.isColliding(entity.x, entity.y, radius, tilemap, obstacles, null)) return true;
        const baseX = entity.x;
        const baseY = entity.y;
        const distances = [4, 8, 12, 16, 24, 32, 48];
        for (let di = 0; di < distances.length; di++) {
            const d = distances[di];
            for (let a = 0; a < 8; a++) {
                const ang = (a / 8) * Math.PI * 2;
                const nx = baseX + Math.cos(ang) * d;
                const ny = baseY + Math.sin(ang) * d;
                if (!ctrl.isColliding(nx, ny, radius, tilemap, obstacles, null)) {
                    entity.x = nx;
                    entity.y = ny;
                    entity.gy = PhysicsController.supportHeightAt(tilemap, nx, ny, radius);
                    if (typeof entity.yElevation === 'number' && entity.yElevation < entity.gy) {
                        entity.yElevation = entity.gy;
                    }
                    return true;
                }
            }
        }
        return false;
    };

    window.GraveGainPhysicsController = PhysicsController;
})();
