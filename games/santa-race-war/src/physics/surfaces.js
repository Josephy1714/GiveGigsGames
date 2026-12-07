import { SURFACE_IDS } from '../contracts.js';

export { SURFACE_IDS };

export const SURFACES = Object.freeze({
  [SURFACE_IDS.ASPHALT]: Object.freeze({
    id: SURFACE_IDS.ASPHALT,
    grip: 1.00,
    drag: 1.00,
    maxSpeedCap: 1.00,
    driftBonus: 1.00,
    snowSpray: 0.05,
  }),
  [SURFACE_IDS.SNOW_DUSTED]: Object.freeze({
    id: SURFACE_IDS.SNOW_DUSTED,
    grip: 0.86,
    drag: 1.08,
    maxSpeedCap: 0.96,
    driftBonus: 1.05,
    snowSpray: 0.65,
  }),
  [SURFACE_IDS.BLACK_ICE]: Object.freeze({
    id: SURFACE_IDS.BLACK_ICE,
    grip: 0.42,
    drag: 0.94,
    maxSpeedCap: 1.02,
    driftBonus: 1.35,
    snowSpray: 0.25,
  }),
  [SURFACE_IDS.BRIDGE_TIMBER]: Object.freeze({
    id: SURFACE_IDS.BRIDGE_TIMBER,
    grip: 0.94,
    drag: 1.02,
    maxSpeedCap: 0.98,
    driftBonus: 1.00,
    snowSpray: 0.00,
  }),
  [SURFACE_IDS.RUMBLE_CURB]: Object.freeze({
    id: SURFACE_IDS.RUMBLE_CURB,
    grip: 0.92,
    drag: 1.04,
    maxSpeedCap: 0.98,
    driftBonus: 1.05,
    snowSpray: 0.10,
  }),
  [SURFACE_IDS.DEEP_SNOW_OFFROAD]: Object.freeze({
    id: SURFACE_IDS.DEEP_SNOW_OFFROAD,
    grip: 0.55,
    drag: 2.40,
    maxSpeedCap: 0.62,
    driftBonus: 0.85,
    snowSpray: 1.00,
  }),
});

/**
 * Look up driving physics properties for a surface ID (defaults to asphalt).
 *
 * @param {string | { id?: string }} surfaceId
 * @returns {{ id: string, grip: number, drag: number, maxSpeedCap: number, driftBonus: number, snowSpray: number }}
 */
export function getSurfaceProps(surfaceId) {
  if (typeof surfaceId === 'string' && Object.prototype.hasOwnProperty.call(SURFACES, surfaceId)) {
    return SURFACES[surfaceId];
  }
  if (surfaceId && typeof surfaceId === 'object' && typeof surfaceId.id === 'string') {
    return SURFACES[surfaceId.id] || SURFACES[SURFACE_IDS.ASPHALT];
  }
  return SURFACES[SURFACE_IDS.ASPHALT];
}

/**
 * Resolve surface ID from a hit mesh's metadata (defaults to asphalt).
 *
 * @param {any} mesh
 * @returns {string}
 */
export function resolveSurfaceFromMesh(mesh) {
  const id = mesh?.metadata?.surfaceId || SURFACE_IDS.ASPHALT;
  return Object.prototype.hasOwnProperty.call(SURFACES, id) ? id : SURFACE_IDS.ASPHALT;
}
