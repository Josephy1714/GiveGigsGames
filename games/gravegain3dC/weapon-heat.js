// GraveGain3DC — Pure weapon heat / overheat auto-switch selection helper

/**
 * Pick the coolest non-overheated weapon other than currentIdx, breaking ties in cyclic order.
 * Returns -1 when no other ready weapon exists.
 * @param {number} currentIdx
 * @param {number[]} weaponHeat
 * @param {boolean[]} weaponOverheated
 * @returns {number}
 */
export function pickNextCoolWeapon(currentIdx, weaponHeat, weaponOverheated) {
    if (!Array.isArray(weaponHeat) || weaponHeat.length <= 1) return -1;
    const count = weaponHeat.length;
    const base = ((Math.trunc(currentIdx || 0) % count) + count) % count;
    let best = -1;
    let bestHeat = Infinity;

    for (let offset = 1; offset < count; offset++) {
        const cand = (base + offset) % count;
        if (weaponOverheated?.[cand]) continue;
        const heat = Number.isFinite(weaponHeat[cand]) ? weaponHeat[cand] : 0;
        if (heat < bestHeat - 1e-3) {
            best = cand;
            bestHeat = heat;
        }
    }
    return best;
}
