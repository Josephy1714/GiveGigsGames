// BattleSharks 3D — Sub Gunner rail shooter path, stages & wave helpers
window.BSOceanHunter = (() => {
    'use strict';

    const STAGES = [
        { stage: 1, name: 'BS-07 Launch Sector', caption: 'Nautilus Hunter deployed. Clear the bay!', depth: 12, enemyBias: ['mine', 'diver'] },
        { stage: 2, name: 'Baroque Coral Reef', caption: 'Reef predators swarm the corridor.', depth: -8, enemyBias: ['diver', 'toxic', 'sentinel'] },
        { stage: 3, name: 'Sunken Ruins', caption: 'Scorpions nest in the arches.', depth: -45, enemyBias: ['scorpion', 'sentinel', 'mine'] },
        { stage: 4, name: 'Tartarus Deep', caption: 'Lights fail. Something hunts the black.', depth: -95, enemyBias: ['jawfish', 'sentinel', 'diver'] },
        { stage: 5, name: 'Hydrothermal Trench', caption: 'Superheated vents. Keep guns cool.', depth: -150, enemyBias: ['scorpion', 'jawfish', 'toxic'] },
        { stage: 6, name: 'Prehistoric Abyss', caption: 'Armored relics rise from the silt.', depth: -200, enemyBias: ['cyclops', 'jawfish', 'scorpion'] },
        { stage: 7, name: 'Guardian Sanctum', caption: 'Face the deep guardian. Empty the racks.', depth: -245, enemyBias: ['cyclops', 'scorpion', 'sentinel'] }
    ];

    // Descending corkscrew rail through the arena (world units)
    function buildRailPoints() {
        const pts = [];
        const total = 72;
        for (let i = 0; i < total; i++) {
            const u = i / (total - 1);
            const ang = u * Math.PI * 4.2;
            const rad = 55 + Math.sin(u * Math.PI * 3) * 28;
            const y = 22 - u * 255;
            const x = Math.cos(ang) * rad;
            const z = Math.sin(ang) * rad * 0.85 - 10;
            pts.push({ x, y, z, u, stage: Math.min(7, 1 + Math.floor(u * 7)) });
        }
        return pts;
    }

    function sampleRail(points, t) {
        if (!points || points.length < 2) {
            return {
                pos: { x: 0, y: 10, z: 0 },
                tangent: { x: 0, y: 0, z: -1 },
                stage: 1
            };
        }
        const clamped = Math.max(0, Math.min(0.9999, t));
        const f = clamped * (points.length - 1);
        const i = Math.floor(f);
        const frac = f - i;
        const a = points[i];
        const b = points[Math.min(points.length - 1, i + 1)];
        const pos = {
            x: a.x + (b.x - a.x) * frac,
            y: a.y + (b.y - a.y) * frac,
            z: a.z + (b.z - a.z) * frac
        };
        let tx = b.x - a.x, ty = b.y - a.y, tz = b.z - a.z;
        const len = Math.hypot(tx, ty, tz) || 1;
        tx /= len; ty /= len; tz /= len;
        return { pos, tangent: { x: tx, y: ty, z: tz }, stage: b.stage || a.stage || 1 };
    }

    function computeArcadeRank(score, accuracy) {
        if (score >= 3000 && accuracy >= 0.7) return 'S';
        if (score >= 1800) return 'A';
        if (score >= 800) return 'B';
        return 'C';
    }

    function waveBudget(stage, difficulty) {
        return Math.min(10, 2 + stage + Math.floor(difficulty * 0.6));
    }

    return { STAGES, buildRailPoints, sampleRail, computeArcadeRank, waveBudget };
})();
