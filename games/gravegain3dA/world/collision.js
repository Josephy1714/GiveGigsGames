(function () {
    'use strict';

    class PhysicsController {
        moveEntityWithCollision(entity, dx, dy, tilemap) {
            if (!tilemap) { entity.x += dx; entity.y += dy; return; }
            if (entity.gy === undefined) {
                entity.gy = GraveGainPhysicsController.groundHeightAt(tilemap, entity.x, entity.y);
            }
            const oldX = entity.x;
            const oldY = entity.y;
            entity.x += dx;
            if (this.isColliding(entity.x, entity.y, entity.radius, tilemap) ||
                !GraveGainPhysicsController.stepReachable(tilemap, oldX, oldY, entity.x, entity.y, entity.gy)) entity.x = oldX;
            entity.y += dy;
            if (this.isColliding(entity.x, entity.y, entity.radius, tilemap) ||
                !GraveGainPhysicsController.stepReachable(tilemap, oldX, oldY, entity.x, entity.y, entity.gy)) entity.y = oldY;
            entity.gy = GraveGainPhysicsController.groundHeightAt(tilemap, entity.x, entity.y);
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
