// GraveGain3DC — Pure obstacle & ledge vaulting (mantle) math & clearance helpers

export const VAULT_CONFIG = {
    minRiseGround: 0.45,
    maxRiseGround: 2.65,
    minRiseAir: 0.20,
    maxRiseAir: 2.20,
    maxAutoRiseAir: 1.75,
    maxAutoVelY: 3.5,
    edgeGapGround: 0.65,
    edgeGapAir: 0.85,
    edgeGapAuto: 0.70,
    minSurfaceSpan: 0.9,
    landingInsetPad: 0.15,
    minDuration: 0.16,
    maxDuration: 0.30,
    cooldown: 0.18,
    padCooldown: 0.12,
    crestLift: 0.10
};

function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
}

/**
 * Check whether an axis-aligned cylinder/box footprint is free of solid blocks.
 * @param {number} x
 * @param {number} y Feet elevation
 * @param {number} z
 * @param {number} radius
 * @param {number} height
 * @param {Array<object>} solidBlocks
 * @param {number} [epsY=0.05]
 * @returns {boolean}
 */
export function hasSpaceClearance(x, y, z, radius, height, solidBlocks, epsY = 0.05) {
    if (!Array.isArray(solidBlocks)) return true;
    const minX = x - radius;
    const maxX = x + radius;
    const minZ = z - radius;
    const maxZ = z + radius;
    const minY = y + epsY;
    const maxY = y + height - epsY;
    if (maxY <= minY) return true;

    for (let i = 0; i < solidBlocks.length; i++) {
        const b = solidBlocks[i];
        if (maxX > b.minX && minX < b.maxX &&
            maxZ > b.minZ && minZ < b.maxZ &&
            maxY > b.minY && minY < b.maxY) {
            return false;
        }
    }
    return true;
}

/**
 * Find the best reachable obstacle or ledge to vault onto, or null if none qualifies.
 */
export function findVaultTarget({
    pos,
    vel,
    wish,
    forward,
    grounded,
    radius,
    height,
    solidBlocks,
    halfBound = null,
    trigger = 'air'
}) {
    if (!pos || !Array.isArray(solidBlocks) || solidBlocks.length === 0) return null;

    let minRise;
    let maxRise;
    let maxGap;
    let strictMinRise = false;

    if (trigger === 'ground') {
        minRise = VAULT_CONFIG.minRiseGround;
        maxRise = VAULT_CONFIG.maxRiseGround;
        maxGap = VAULT_CONFIG.edgeGapGround;
        strictMinRise = true;
    } else if (trigger === 'auto') {
        if ((vel?.y ?? 0) > VAULT_CONFIG.maxAutoVelY) return null;
        minRise = VAULT_CONFIG.minRiseAir;
        maxRise = VAULT_CONFIG.maxAutoRiseAir;
        maxGap = VAULT_CONFIG.edgeGapAuto;
    } else if (trigger === 'probe') {
        if (grounded) {
            minRise = VAULT_CONFIG.minRiseGround;
            maxRise = VAULT_CONFIG.maxRiseGround;
            maxGap = VAULT_CONFIG.edgeGapGround;
            strictMinRise = true;
        } else {
            minRise = VAULT_CONFIG.minRiseAir;
            maxRise = VAULT_CONFIG.maxRiseAir;
            maxGap = VAULT_CONFIG.edgeGapAir;
        }
    } else {
        minRise = VAULT_CONFIG.minRiseAir;
        maxRise = VAULT_CONFIG.maxRiseAir;
        maxGap = VAULT_CONFIG.edgeGapAir;
    }

    const wx = wish?.x || 0;
    const wz = wish?.z || 0;
    const wishLen = Math.hypot(wx, wz);
    const wnx = wishLen > 0.001 ? wx / wishLen : 0;
    const wnz = wishLen > 0.001 ? wz / wishLen : 0;

    const fx = forward?.x || 0;
    const fz = forward?.z || 0;
    const fwdLen = Math.hypot(fx, fz);
    const fnx = fwdLen > 0.001 ? fx / fwdLen : 0;
    const fnz = fwdLen > 0.001 ? fz / fwdLen : 0;

    let best = null;
    let bestScore = Infinity;

    for (let i = 0; i < solidBlocks.length; i++) {
        const b = solidBlocks[i];
        if (b.w < VAULT_CONFIG.minSurfaceSpan || b.d < VAULT_CONFIG.minSurfaceSpan) continue;
        if (halfBound !== null && halfBound !== undefined) {
            if (b.minX < -halfBound || b.maxX > halfBound || b.minZ < -halfBound || b.maxZ > halfBound) {
                continue;
            }
        }

        const rise = b.maxY - pos.y;
        if (strictMinRise ? (rise <= minRise || rise > maxRise) : (rise < minRise || rise > maxRise)) {
            continue;
        }

        const edgeX = clamp(pos.x, b.minX, b.maxX);
        const edgeZ = clamp(pos.z, b.minZ, b.maxZ);
        const edgeDist = Math.hypot(edgeX - pos.x, edgeZ - pos.z);
        if (edgeDist <= 0.01 || edgeDist > radius + maxGap) continue;

        const insetX = Math.min(b.w * 0.5, radius + VAULT_CONFIG.landingInsetPad);
        const insetZ = Math.min(b.d * 0.5, radius + VAULT_CONFIG.landingInsetPad);
        const landX = clamp(pos.x, b.minX + insetX, b.maxX - insetX);
        const landZ = clamp(pos.z, b.minZ + insetZ, b.maxZ - insetZ);
        const landY = b.maxY;

        if (halfBound !== null && halfBound !== undefined) {
            if (Math.abs(landX) > halfBound - radius || Math.abs(landZ) > halfBound - radius) {
                continue;
            }
        }

        const toX = landX - pos.x;
        const toZ = landZ - pos.z;
        const toLen = Math.hypot(toX, toZ);
        if (toLen < 0.05) continue;
        const dirX = toX / toLen;
        const dirZ = toZ / toLen;

        const wishDot = wishLen > 0.001 ? wnx * dirX + wnz * dirZ : 0;
        const lookDot = fwdLen > 0.001 ? fnx * dirX + fnz * dirZ : 0;

        if (trigger === 'ground') {
            if (!(wishLen > 0.2 && wishDot > 0.35 && lookDot > -0.15)) continue;
        } else if (trigger === 'auto') {
            if (!(wishLen > 0.35 && wishDot > 0.60 && lookDot > 0.35)) continue;
        } else if (trigger === 'probe') {
            const ok = grounded
                ? ((wishLen > 0.2 && wishDot > 0.35 && lookDot > -0.15) || lookDot > 0.65)
                : ((wishLen > 0.15 && wishDot > 0.20) || (lookDot > 0.50 && wishDot >= -0.2));
            if (!ok) continue;
        } else {
            if (!((wishLen > 0.15 && wishDot > 0.20) || (lookDot > 0.50 && wishDot >= -0.2))) continue;
        }

        if (!hasSpaceClearance(landX, landY, landZ, radius * 0.9, height, solidBlocks, 0.05)) {
            continue;
        }

        const climbMinY = pos.y + height * 0.5;
        const climbMaxY = landY + height - 0.05;
        if (climbMaxY - climbMinY > 0.1) {
            if (!hasSpaceClearance(pos.x, climbMinY, pos.z, radius * 0.75, climbMaxY - climbMinY, solidBlocks, 0.02)) {
                continue;
            }
        }

        const midX = (pos.x + landX) * 0.5;
        const midZ = (pos.z + landZ) * 0.5;
        if (!hasSpaceClearance(midX, landY, midZ, radius * 0.75, height, solidBlocks, 0.08)) {
            continue;
        }

        const score = edgeDist * 1.4 + rise * 0.35 - Math.max(0, lookDot) * 0.6 - Math.max(0, wishDot) * 0.5;
        if (score < bestScore) {
            bestScore = score;
            best = { endX: landX, endY: landY, endZ: landZ, rise, dirX, dirZ, edgeDist, block: b };
        }
    }

    return best;
}

/**
 * Create mutable vault animation state for a selected target.
 */
export function createVaultState(pos, vel, target, tiltSign = 1) {
    const duration = clamp(0.14 + target.rise * 0.065, VAULT_CONFIG.minDuration, VAULT_CONFIG.maxDuration);
    const carrySpeed = Math.min(18, Math.hypot(vel?.x || 0, vel?.z || 0));
    return {
        startX: pos.x,
        startY: pos.y,
        startZ: pos.z,
        endX: target.endX,
        endY: target.endY,
        endZ: target.endZ,
        rise: target.rise,
        dirX: target.dirX,
        dirZ: target.dirZ,
        carrySpeed,
        elapsed: 0,
        duration,
        tiltSign
    };
}

/**
 * Advance an active vault by dt and compute interpolated pose + exit momentum.
 */
export function stepVaultState(vault, dt, wish) {
    vault.elapsed = Math.min(vault.duration, vault.elapsed + Math.max(0, dt));
    const t = vault.duration > 0 ? vault.elapsed / vault.duration : 1;

    if (t >= 1) {
        const wx = wish?.x || 0;
        const wz = wish?.z || 0;
        const wishLen = Math.hypot(wx, wz);
        let exitVx = 0;
        let exitVz = 0;
        if (wishLen > 0.15) {
            const exitSpeed = Math.max(7.5, vault.carrySpeed * 0.8);
            exitVx = (wx / wishLen) * exitSpeed;
            exitVz = (wz / wishLen) * exitSpeed;
        }
        return {
            x: vault.endX,
            y: vault.endY,
            z: vault.endZ,
            done: true,
            cameraRoll: 0,
            weaponDip: 0,
            exitVx,
            exitVz
        };
    }

    const yEase = 1 - Math.pow(1 - t, 2.4);
    const xzRaw = clamp((t - 0.12) / 0.88, 0, 1);
    const xzEase = xzRaw * xzRaw * (3 - 2 * xzRaw);
    const crest = Math.sin(t * Math.PI) * VAULT_CONFIG.crestLift;
    const wave = Math.sin(t * Math.PI);

    return {
        x: vault.startX + (vault.endX - vault.startX) * xzEase,
        y: vault.startY + (vault.endY - vault.startY) * yEase + crest,
        z: vault.startZ + (vault.endZ - vault.startZ) * xzEase,
        done: false,
        cameraRoll: wave * 0.035 * vault.tiltSign,
        weaponDip: wave,
        exitVx: 0,
        exitVz: 0
    };
}
