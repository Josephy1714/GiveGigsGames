const directions = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];

// Units headed to the same area share a reverse search from their destination.
export function createRTSNavigation(bound, obstacles, clearance) {
    const step = 2;
    const side = Math.floor(bound * 2 / step);
    const origin = -(side - 1) * step / 2;
    const size = side * side;
    const open = new Uint8Array(size);
    const cache = new Map();
    const cellX = index => origin + (index % side) * step;
    const cellZ = index => origin + Math.floor(index / side) * step;
    const cellAt = (x, z) => {
        const axis = value => Math.max(0, Math.min(side - 1, Math.round((value - origin) / step)));
        return axis(x) + axis(z) * side;
    };

    for (let i = 0; i < size; i++) {
        const x = cellX(i), z = cellZ(i);
        open[i] = !obstacles.some(block =>
            Math.abs(x - block.x) < block.w / 2 + clearance &&
            Math.abs(z - block.z) < block.d / 2 + clearance);
    }

    function nearestOpen(x, z) {
        const index = cellAt(x, z);
        if (open[index]) return index;
        let closest = -1, best = Infinity;
        for (let i = 0; i < size; i++) {
            if (!open[i]) continue;
            const distance = (x - cellX(i)) ** 2 + (z - cellZ(i)) ** 2;
            if (distance < best) { best = distance; closest = i; }
        }
        return closest;
    }

    function flowTo(goal) {
        if (cache.has(goal)) return cache.get(goal);
        const next = new Int32Array(size).fill(-1);
        const queue = new Int32Array(size);
        let length = 1;
        queue[0] = goal;
        next[goal] = goal;
        for (let head = 0; head < length; head++) {
            const current = queue[head];
            const x = current % side, z = Math.floor(current / side);
            for (const [dx, dz] of directions) {
                const nx = x + dx, nz = z + dz;
                if (nx < 0 || nz < 0 || nx >= side || nz >= side) continue;
                const neighbor = nx + nz * side;
                if (!open[neighbor] || next[neighbor] !== -1) continue;
                if (dx && dz && (!open[current + dx] || !open[current + dz * side])) continue;
                next[neighbor] = current;
                queue[length++] = neighbor;
            }
        }
        if (cache.size >= 192) cache.delete(cache.keys().next().value);
        cache.set(goal, next);
        return next;
    }

    return {
        steer(position, target, direction) {
            const start = cellAt(position.x, position.z);
            const targetCell = cellAt(target.x, target.z);
            const goal = open[targetCell] ? targetCell : nearestOpen(target.x, target.z);
            if (goal < 0) return direction.setAll(0);
            const next = open[start] ? flowTo(goal)[start] : nearestOpen(position.x, position.z);
            if (next < 0) return direction.setAll(0);
            const exact = start === goal && targetCell === goal;
            const x = exact ? target.x : cellX(next);
            const z = exact ? target.z : cellZ(next);
            const dx = x - position.x, dz = z - position.z;
            if (start === goal && dx * dx + dz * dz < .3) return direction.setAll(0);
            return direction.set(dx, 0, dz);
        }
    };
}
