(function () {
    'use strict';

    class PhysicsController {
        moveEntityWithCollision(entity, dx, dy, tilemap) {
            if (!tilemap) { entity.x += dx; entity.y += dy; return; }
            // Sample the path so a sprint, long frame, or turn-based step
            // cannot skip a wall tile. Keep the axes independent for sliding.
            const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 16);
            const stepX = dx / steps;
            const stepY = dy / steps;
            for (let step = 0; step < steps; step++) {
                const x = entity.x + stepX;
                if (!this.isColliding(x, entity.y, entity.radius, tilemap)) entity.x = x;
                const y = entity.y + stepY;
                if (!this.isColliding(entity.x, y, entity.radius, tilemap)) entity.y = y;
            }
        }

        isColliding(x, y, radius, tilemap) {
            if (!tilemap?.grid) return false;
            const corners = [[x - radius, y - radius], [x + radius, y - radius], [x - radius, y + radius], [x + radius, y + radius]];
            return corners.some(([px, py]) => {
                const tx = Math.floor(px / 48);
                const ty = Math.floor(py / 48);
                if (tx < 0 || tx >= tilemap.gridSize || ty < 0 || ty >= tilemap.gridSize) return true;
                const cell = tilemap.grid[tx][ty];
                return cell === 1;
            });
        }
    }

    window.GraveGainPhysicsController = PhysicsController;
})();
