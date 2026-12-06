import { roadFactor } from './world-roads.js';

export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

const smoothstep = (edge0, edge1, x) => {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

const blob = (x, z, cx, cz, radius) => {
  const d = Math.hypot(x - cx, z - cz);
  return d >= radius ? 0 : 1 - smoothstep(0, radius, d);
};

// Keep town wards and monumental rings level so lodges, stalls, NPCs, and daises sit flush.
const TOWN_PADS = [
  { x: 0, z: -2, r: 44, h: 0.4 },
  { x: -330, z: -160, r: 28, h: 4.4 },
  { x: 330, z: -160, r: 28, h: 2.6 },
  { x: -200, z: -20, r: 23, h: 3.1 },
  { x: 200, z: -20, r: 23, h: 1.7 },
  { x: -70, z: 330, r: 25, h: 7.4 },
  { x: 80, z: -340, r: 25, h: 3.8 }
];

const SITE_PADS = [
  { x: 0, z: 190, r: 14, h: 2.2 },
  { x: 280, z: 210, r: 14, h: 4.1 },
  { x: -280, z: 130, r: 14, h: 6.2 },
  { x: 0, z: -290, r: 15, h: 3.4 },
  { x: 0, z: 380, r: 16, h: 10.6 },
  { x: -60, z: -240, r: 14, h: 1.5 },
  { x: 240, z: -320, r: 18, h: -1.2 },
  { x: -240, z: -320, r: 18, h: -2.0 }
];

export function heightAt(x, z) {
  // Base gently rolling MoonRock heath.
  let h =
    1.35 * Math.sin(x * 0.021) * Math.cos(z * 0.018) +
    0.85 * Math.sin(z * 0.032 + x * 0.013) +
    0.42 * Math.sin(x * 0.095) * Math.cos(z * 0.088);

  // Ember Highlands (west): rugged elevated slate ridges.
  const highlands = smoothstep(-100, -310, x);
  h += highlands * (5.2 + 2.4 * Math.sin(z * 0.025) + 1.1 * Math.cos(x * 0.04));

  // Ashen Quarry basin carved out of the western slate ridge.
  h -= 4.8 * blob(x, z, -360, 40, 34);

  // Grove Reaches (east): verdant terraced hills.
  const reaches = smoothstep(100, 310, x);
  h += reaches * (3.1 + 1.6 * Math.cos(z * 0.022) + 0.8 * Math.sin(x * 0.035));

  // Southern Wastes: dry bone badlands swells.
  const wastes = smoothstep(-110, -330, z);
  h += wastes * (3.2 + 1.5 * Math.sin(x * 0.028));

  // Spore Mire sunken marsh basin (-240, -320).
  h -= 5.8 * blob(x, z, -240, -320, 48);

  // Moonstone Flats impact crater (240, -320): raised rim around a flat crystalline basin.
  const craterR = Math.hypot(x - 240, z + 320);
  if (craterR < 56) {
    const rim = Math.exp(-(((craterR - 36) / 9) ** 2)) * 4.4;
    const bowl = (1 - smoothstep(16, 32, craterR)) * 3.8;
    h += rim - bowl;
  }

  // Northern Giant's Overlook bluff rising toward Giantess.
  const northBluff = smoothstep(230, 410, z) * (1 - smoothstep(140, 340, Math.abs(x)));
  h += northBluff * 8.4;

  // Gently damp micro-ripples along roads so trails ride smoothly across terrain.
  const road = roadFactor(x, z);
  if (road > 0) {
    const micro = 0.42 * Math.sin(x * 0.095) * Math.cos(z * 0.088);
    h -= micro * road * 0.75;
  }

  // Smooth flat plateaus for the 7 warded towns and major ring monuments.
  for (const pad of TOWN_PADS) {
    const d = Math.hypot(x - pad.x, z - pad.z);
    if (d < pad.r + 16) {
      const k = 1 - smoothstep(pad.r - 3, pad.r + 16, d);
      h = h * (1 - k) + pad.h * k;
    }
  }
  for (const pad of SITE_PADS) {
    const d = Math.hypot(x - pad.x, z - pad.z);
    if (d < pad.r + 12) {
      const k = 1 - smoothstep(pad.r - 4, pad.r + 12, d);
      h = h * (1 - k) + pad.h * k;
    }
  }

  // Perimeter mountain ring outside the +/-480 playable world boundary.
  const edge = Math.max(Math.abs(x), Math.abs(z));
  if (edge > 458) {
    const t = Math.min(1.4, (edge - 458) / 42);
    const crag = 1 + 0.25 * Math.sin(x * 0.08 + z * 0.07) + 0.15 * Math.cos(z * 0.12 - x * 0.05);
    h += t * t * 24 * crag;
  }

  return h;
}
