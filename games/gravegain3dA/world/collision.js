(function () {
    'use strict';

    class PhysicsController {
        moveEntityWithCollision(entity, dx, dy, tilemap) {
            if (!entity || ![entity.x, entity.y, dx, dy].every(Number.isFinite)) return;
            if (!tilemap) { entity.x += dx; entity.y += dy; return; }
            const distance = Math.max(Math.abs(dx), Math.abs(dy));
            const steps = Math.max(1, Math.ceil(distance / 12));
            const incrementX = dx / steps;
            const incrementY = dy / steps;
            const radius = entity.radius || 0;
            let ground = PhysicsController.groundHeightAt(tilemap, entity.x, entity.y);
            const tryStep = (x, y) => {
                if (this.isColliding(x, y, radius, tilemap) ||
                    !PhysicsController.stepReachable(tilemap, entity.x, entity.y, x, y, ground)) return false;
                entity.x = x;
                entity.y = y;
                ground = PhysicsController.groundHeightAt(tilemap, x, y);
                return true;
            };
            for (let i = 0; i < steps; i++) {
                const movedX = incrementX !== 0 && tryStep(entity.x + incrementX, entity.y);
                const movedY = incrementY !== 0 && tryStep(entity.x, entity.y + incrementY);
                if (!movedX && !movedY) break;
            }
            entity.gy = ground;
        }

        isColliding(x, y, radius, tilemap) {
            if (!tilemap?.grid) return false;
            const corners = [[x - radius, y - radius], [x + radius, y - radius], [x - radius, y + radius], [x + radius, y + radius]];
            return corners.some(([px, py]) => {
                const tx = Math.floor(px / 48);
                const ty = Math.floor(py / 48);
                if (tx < 0 || tx >= tilemap.gridSize || ty < 0 || ty >= tilemap.gridSize) return true;
                const cell = tilemap.grid[tx][ty];
                return cell === 1 || cell === 6;
            });
        }
    }

    // Multi-height helpers. STEP matches DungeonGenerator.stepH.
    PhysicsController.STEP = 24;
    PhysicsController.groundHeightAt = function (tilemap, x, y) {
        try {
            if (!tilemap || !tilemap.heights) return 0;
            const tx = Math.floor(x / 48);
            const ty = Math.floor(y / 48);
            if (tx < 0 || ty < 0 || tx >= tilemap.gridSize || ty >= tilemap.gridSize) return 0;
            return (tilemap.heights[ty * tilemap.gridSize + tx] || 0) * (tilemap.stepH || 24);
        } catch (_) { return 0; }
    };
    PhysicsController.stepReachable = function (tilemap, fromX, fromY, toX, toY, fromGroundY) {
        try {
            if (!tilemap || !tilemap.heights) return true;
            const toH = PhysicsController.groundHeightAt(tilemap, toX, toY);
            const step = tilemap.stepH || 24;
            const fromH = (fromGroundY === undefined) ? PhysicsController.groundHeightAt(tilemap, fromX, fromY) : fromGroundY;
            // Climb at most one full terrace level per step; dropping any distance is fine.
            return (toH - fromH) <= step + 0.001;
        } catch (_) { return true; }
    };

    window.GraveGainPhysicsController = PhysicsController;
})();
