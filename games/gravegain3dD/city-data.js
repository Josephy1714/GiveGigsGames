// GraveGain 3dD: Earth Criminal Simulator (2847) — Neo-Washington, D.C. World Blueprint (4x Massive Scale)
// Coordinate system: X = West(-) to East(+), Z = South(-) to North(+), Y = Up(+)

export const CITY_SEED = 0;
export const WORLD_BOUNDS = { minX: -920, maxX: 920, minZ: -860, maxZ: 860 };

// 3D terrain: rolling hills ring the monumental core, and a gentle everywhere-
// slope rolls the districts themselves — no truly flat ground on land. Road
// corridors drape (retain most height); structure pads stay relatively flatter
// but still gently sloping. Each hill is a smooth dome: height H at center
// falling to 0 at radius r with zero slope at both ends. getSurfaceHeight()
// folds this in; terrainSlope() exposes the finite-difference gradient.
export const TERRAIN_HILLS = [
  { id: 'foundry-ridge', name: 'Foundry Ridge', x: -880, z: 0, r: 90, h: 14 },
  { id: 'glover-rise', name: 'Glover Rise', x: -880, z: -660, r: 90, h: 13 },
  { id: 'hawthorne-knoll', name: 'Hawthorne Knoll', x: -560, z: -220, r: 55, h: 10 },
  { id: 'buzzard-bluffs', name: 'Buzzard Bluffs', x: -20, z: -710, r: 55, h: 9 },
  { id: 'takoma-ridge', name: 'Takoma Ridge', x: 880, z: 820, r: 60, h: 9 },
  { id: 'blue-plains-rise', name: 'Blue Plains Rise', x: 880, z: -700, r: 60, h: 9 },
  { id: 'rfk-terrace', name: 'RFK Terrace', x: 880, z: 240, r: 60, h: 9 },
  // Kept west of Anacostia corridor so the NE river carve does not flatten the peak.
  { id: 'fort-totten-rise', name: 'Fort Totten Rise', x: 720, z: 560, r: 55, h: 9 },
  { id: 'brookland-rise', name: 'Brookland Rise', x: 650, z: 500, r: 65, h: 8 },
  // East of Rock Creek park strip (x≈−768); rim stays clear of creek carve to avoid cliffs.
  { id: 'tenleytown-knoll', name: 'Tenleytown Knoll', x: -620, z: 240, r: 65, h: 10 },
  { id: 'oxon-bluff', name: 'Oxon Bluff', x: 450, z: -620, r: 60, h: 8 },
  { id: 'brightwood-rise', name: 'Brightwood Rise', x: -500, z: 750, r: 55, h: 7 },
];

function terrainNoise2D(x, z, seed) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx0 = x - ix, fz0 = z - iz;
  const fade = (v) => v * v * (3 - 2 * v);
  const fx = fade(fx0), fz = fade(fz0);
  const hash = (px, pz) => {
    let h = Math.imul(px | 0, 374761393) + Math.imul(pz | 0, 668265263) + seed;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967295 * 2 - 1;
  };
  const a = hash(ix, iz), b = hash(ix + 1, iz);
  const c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  const north = a + (b - a) * fx;
  const south = c + (d - c) * fx;
  return north + (south - north) * fz;
}

// Domain-warped fBm + ridged noise for the outskirts: broad plateaus, winding
// ridge lines and river-cut valleys instead of uniform lumps. Bounded ~[0, 34].
function fbm2D(x, z, seed, octaves) {
  let amp = 0.5, freq = 1, sum = 0, norm = 0;
  for (let o = 0; o < octaves; o++) {
    const rx = x * freq * 0.8 + z * freq * 0.6 + o * 17.3;
    const rz = -x * freq * 0.6 + z * freq * 0.8 - o * 9.1;
    sum += (terrainNoise2D(rx, rz, seed + o * 101) * 0.5 + 0.5) * amp;
    norm += amp; amp *= 0.5; freq *= 2.03;
  }
  return sum / norm;
}
export function generatedOutskirtsHeight(x, z) {
  const wx = x + (terrainNoise2D(x / 210, z / 210, 0x11a7) * 60);
  const wz = z + (terrainNoise2D(x / 210 + 40, z / 210, 0x22b9) * 60);
  const base = fbm2D(wx / 320, wz / 320, 0x51f15e, 5);
  const ridge = 1 - Math.abs(terrainNoise2D(wx / 240, wz / 240, 0x2d7a9b));
  const ridged = ridge * ridge;
  const mask = Math.max(0, Math.min(1, (base - 0.38) / 0.3));
  const mountains = ridged * mask * mask * (3 - 2 * mask) * 22;
  const rolling = Math.max(0, base - 0.3) * 30;
  const detail = fbm2D(x / 38, z / 38, 0x74c3a1, 3) * 2.2;
  return Math.max(0, rolling + mountains + detail - 3);
}
// Smooth deterministic height field sampled by the voxel terrain mesher and
// shared by movement, traffic, NPCs, wildlife, and battle royale boundaries.
export function terrainHeight(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return 0;
  let best = 0;
  for (let i = 0; i < TERRAIN_HILLS.length; i++) {
    const hill = TERRAIN_HILLS[i];
    const dx = x - hill.x;
    const dz = z - hill.z;
    const distSq = dx * dx + dz * dz;
    if (distSq >= hill.r * hill.r) continue;
    const dist = Math.sqrt(distSq);
    const t = 1 - dist / hill.r;
    const smooth = t * t * (3 - 2 * t);
    const h = hill.h * smooth;
    if (h > best) best = h;
  }
  if (Math.abs(z - getPotomacCenterZ(x)) < getPotomacHalfWidth(x) + 60) return 0;
  {
    const a0 = ANACOSTIA_CURVE[0].z, a1 = ANACOSTIA_CURVE[ANACOSTIA_CURVE.length - 1].z;
    if (z <= a0 && z >= a1 && Math.abs(x - getAnacostiaCenterX(z)) < getAnacostiaHalfWidth(z) + 48) return 0;
  }
  if (isInRockCreek(x, z, 18)) return 0;
  const basinClearance = TIDAL_BASIN.radius + 60;
  if ((x - TIDAL_BASIN.x) ** 2 + (z - TIDAL_BASIN.z) ** 2 < basinClearance ** 2) return 0;

  // Generated rolling beyond authored districts (55m blend band).
  let districtDistance = Infinity;
  for (const district of DISTRICTS) {
    const minX = district.minX - 55, maxX = district.maxX + 55;
    const minZ = district.minZ - 55, maxZ = district.maxZ + 55;
    const dx = Math.max(minX - x, 0, x - maxX);
    const dz = Math.max(minZ - z, 0, z - maxZ);
    if (dx === 0 && dz === 0) { districtDistance = 0; break; }
    districtDistance = Math.min(districtDistance, Math.hypot(dx, dz));
  }
  const districtBlendT = Math.max(0, Math.min(1, (districtDistance - 20) / 150));
  const districtBlend = districtBlendT * districtBlendT * (3 - 2 * districtBlendT);
  if (districtBlend > 0) {
    const generatedRollingHeight = generatedOutskirtsHeight(x, z) * districtBlend;
    best = Math.max(best, generatedRollingHeight);
  }

  // District-interior rolling: amplified gentle slopes everywhere on land.
  const rolling = districtRolling(x, z);
  let combined = Math.max(best, rolling);

  // Pads: relatively flatter for doorways, but retain ~28% of variation +
  // a gentle local tilt so pads are never a billiard table at constant y.
  const pad = padFactor(x, z);
  if (pad < 1) {
    const padBase = 0.42 + Math.sin(x * 0.047) * 0.08 + Math.cos(z * 0.041) * 0.07;
    const retain = 0.28 + 0.72 * pad;
    combined = padBase + (combined - padBase) * retain;
  }

  // Road drape: corridors follow terrain instead of zeroing to a flat plane.
  // Soften only high-frequency micro on-road for drivability; absolute height
  // stays (roads ride the same field as the mesh).
  let clearance = 20;
  for (const road of roadFootprints) {
    const dx = x - road.x, dz = z - road.z;
    const along = Math.abs(dx * road.ux + dz * road.uz) - road.halfLength;
    const across = Math.abs(dz * road.ux - dx * road.uz) - road.halfWidth - 3;
    clearance = Math.min(clearance, Math.max(along, across));
  }
  const edgeT = Math.max(0, clearance) / 20;
  const edgeSmooth = edgeT * edgeT * (3 - 2 * edgeT);
  // Micro-undulation: always present on land; quieter on road centers and
  // scaled down on tall hill peaks so authored dome heights stay accurate.
  const microAmp = 0.055 + 0.045 * edgeSmooth;
  const micro = Math.sin(x * 0.097) * Math.sin(z * 0.113) * microAmp
    + Math.sin(x * 0.031 + z * 0.027) * (0.025 + 0.02 * edgeSmooth);
  const microScale = best > 1.5 ? Math.max(0.12, 1 - (best - 1.5) / 9) : 1;
  return combined + micro * microScale;
}

// Gentle everywhere-slope for district interiors: broad 280m swells + medium
// 110m undulation + fine 48m ripple, floored so structure bases stay buried.
// Amplitude softens slightly in the monumental mall band for vehicle climb.
// Roads drape (above); pads soften but do not erase slope.
export function districtRolling(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return 0;
  const broad = terrainNoise2D(x / 280, z / 280, 0x9e3779) * 0.5 + 0.5;
  const medium = terrainNoise2D(x / 110, z / 110, 0x3c6ef0) * 0.5 + 0.5;
  const fine = terrainNoise2D(x / 48, z / 48, 0x51a3c7) * 0.5 + 0.5;
  let h = broad * 3.9 + medium * 1.7 + fine * 0.5 - 1.55;
  // Mall corridor (≈|z|<120, |x|<520): keep rolling but trim peaks ~35%.
  const mallZ = Math.max(0, 1 - Math.abs(z) / 140);
  const mallX = Math.max(0, 1 - Math.abs(x) / 560);
  const mallSoft = mallZ * mallX;
  if (mallSoft > 0) h = 0.55 + (h - 0.55) * (1 - 0.35 * mallSoft);
  return Math.max(0.38, h);
}

// Soft pads under structures/entrances — relatively flatter, never billiard-flat.
// Static pads come from in-file data; builders (gun shops, clinics, ranges)
// register their own via registerTerrainPad (no import cycle: this module
// never imports the builders).
const TERRAIN_PADS = [];
export function registerTerrainPad(x, z, r, blend = 18) {
  if (!Number.isFinite(x) || !Number.isFinite(z) || !(r > 0)) return;
  TERRAIN_PADS.push({ x, z, r, blend: Math.max(4, blend || 18) });
}
function padFactor(x, z) {
  let f = 1;
  const visit = (px, pz, r, blend) => {
    const d = Math.hypot(x - px, z - pz);
    if (d >= r + blend) return;
    const t = Math.max(0, Math.min(1, (d - r) / blend));
    const s = t * t * (3 - 2 * t);
    if (s < f) f = s;
  };
  for (const lm of LANDMARKS) visit(lm.x, lm.z, 26, 20);
  for (const s of SAFEHOUSES) visit(s.x, s.z, 22, 16);
  for (const c of CIRCLES) visit(c.x, c.z, (c.outerR || 30) + 10, 16);
  for (const g of GARAGES) visit(g.x, g.z, 20, 16);
  for (const k of KIOSKS) visit(k.x, k.z, 14, 14);
  for (const s of LORE_SHARDS) visit(s.x, s.z, 10, 12);
  for (const p of TERRAIN_PADS) visit(p.x, p.z, p.r, p.blend);
  return f;
}

// Finite-difference gradient of the full height field (pads + taper
// included), for slope lean, vehicle attitude and climb costs.
export function terrainSlope(x, z, eps = 2.0) {
  const hL = terrainHeight(x - eps, z);
  const hR = terrainHeight(x + eps, z);
  const hD = terrainHeight(x, z - eps);
  const hU = terrainHeight(x, z + eps);
  const gx = (hR - hL) / (2 * eps);
  const gz = (hU - hD) / (2 * eps);
  return { gx, gz, grade: Math.hypot(gx, gz) };
}

// Unified 2847 Districts & Biomes — condensed Neo-DC topology (relative DC axes, not literal 4× geo).
// First-match wins in getDistrictAt; keep monumental core before fill-in bands.
export const DISTRICTS = [
  {
    id: 'mall', name: 'NATIONAL MALL', sub: '2847 Eco-Monument Corridor',
    biome: 'eco_mall',
    x0: -700, x1: 600, z0: -150, z1: 150,
    minX: -700, maxX: 600, minZ: -150, maxZ: 150,
    accentColor: '#38bdf8', groundColor: '#123826', fogTint: [0.06, 0.14, 0.18], weatherBias: 'clear_pollen'
  },
  {
    id: 'capitol', name: 'CAPITOL HILL', sub: 'Neo-Federal Spire & Senate',
    biome: 'capitol_marble',
    x0: 600, x1: 920, z0: -224, z1: 224,
    minX: 600, maxX: 920, minZ: -224, maxZ: 224,
    accentColor: '#fde68a', groundColor: '#1b2636', fogTint: [0.14, 0.14, 0.16], weatherBias: 'solar_haze'
  },
  {
    id: 'executive', name: 'EXECUTIVE QUARTER', sub: 'White House Citadel',
    biome: 'executive_citadel',
    x0: -224, x1: 88, z0: 150, z1: 472,
    minX: -224, maxX: 88, minZ: 150, maxZ: 472,
    accentColor: '#60a5fa', groundColor: '#153a2a', fogTint: [0.08, 0.14, 0.22], weatherBias: 'clear'
  },
  {
    id: 'foggy', name: 'FOGGY BOTTOM', sub: 'State Dept & Kennedy Terrace',
    biome: 'executive_citadel',
    x0: -472, x1: -224, z0: 150, z1: 472,
    minX: -472, maxX: -224, minZ: 150, maxZ: 472,
    accentColor: '#93c5fd', groundColor: '#162430', fogTint: [0.10, 0.14, 0.20], weatherBias: 'mist'
  },
  {
    id: 'downtown', name: 'DOWNTOWN · PENN QUARTER', sub: 'Holo-Archives & Metro Center',
    biome: 'magrail_hub',
    x0: 88, x1: 496, z0: 150, z1: 472,
    minX: 88, maxX: 496, minZ: 150, maxZ: 472,
    accentColor: '#818cf8', groundColor: '#161e2e', fogTint: [0.10, 0.10, 0.20], weatherBias: 'clear'
  },
  {
    id: 'eastmarket', name: 'UNION TECH DISTRICT', sub: 'Mag-Rail & Holo-Markets',
    biome: 'magrail_hub',
    x0: 496, x1: 920, z0: 224, z1: 472,
    minX: 496, maxX: 920, minZ: 224, maxZ: 472,
    accentColor: '#a78bfa', groundColor: '#161e2e', fogTint: [0.10, 0.10, 0.20], weatherBias: 'clear'
  },
  {
    id: 'dupont', name: 'DUPONT CIRCLE', sub: 'Embassy Row & Holo-Fountain',
    biome: 'neon_arcology',
    x0: -472, x1: 88, z0: 472, z1: 760,
    minX: -472, maxX: 88, minZ: 472, maxZ: 760,
    accentColor: '#c084fc', groundColor: '#111626', fogTint: [0.14, 0.08, 0.22], weatherBias: 'neon_rain'
  },
  {
    id: 'kstreet', name: 'K STREET ARCOLOGY', sub: 'Neon Corporate Megastructures',
    biome: 'neon_arcology',
    x0: 88, x1: 400, z0: 472, z1: 640,
    minX: 88, maxX: 400, minZ: 472, maxZ: 640,
    accentColor: '#e879f9', groundColor: '#0e1320', fogTint: [0.14, 0.08, 0.22], weatherBias: 'neon_rain'
  },
  {
    id: 'logan', name: 'LOGAN CIRCLE', sub: 'Embassy Flats & Holo-Courts',
    biome: 'neon_arcology',
    x0: 88, x1: 400, z0: 640, z1: 760,
    minX: 88, maxX: 400, minZ: 640, maxZ: 760,
    accentColor: '#d8b4fe', groundColor: '#101422', fogTint: [0.13, 0.08, 0.20], weatherBias: 'neon_rain'
  },
  {
    id: 'ustreet', name: 'U STREET CORRIDOR', sub: 'Go-Go Neon & Night Markets',
    biome: 'neon_arcology',
    x0: 88, x1: 400, z0: 760, z1: 860,
    minX: 88, maxX: 400, minZ: 760, maxZ: 860,
    accentColor: '#f0abfc', groundColor: '#0f1220', fogTint: [0.15, 0.07, 0.20], weatherBias: 'neon_rain'
  },
  {
    id: 'noma', name: 'NOMA · NORTH OF MASS', sub: 'Mag-Rail Lofts & Parcel Towers',
    biome: 'magrail_hub',
    x0: 400, x1: 700, z0: 472, z1: 700,
    minX: 400, maxX: 700, minZ: 472, maxZ: 700,
    accentColor: '#a5b4fc', groundColor: '#141a28', fogTint: [0.10, 0.10, 0.18], weatherBias: 'clear'
  },
  {
    id: 'northeast', name: 'NORTHEAST · BROOKLAND', sub: 'Residential Arcology Flank',
    biome: 'magrail_hub',
    x0: 400, x1: 920, z0: 700, z1: 860,
    minX: 400, maxX: 920, minZ: 700, maxZ: 860,
    accentColor: '#93c5fd', groundColor: '#121826', fogTint: [0.09, 0.11, 0.18], weatherBias: 'clear'
  },
  {
    id: 'georgetown', name: 'GEORGETOWN CANAL QUARTER', sub: 'Historic Brick & Holo-Canal',
    biome: 'canal_quarter',
    x0: -920, x1: -472, z0: 150, z1: 860,
    minX: -920, maxX: -472, minZ: 150, maxZ: 860,
    accentColor: '#fb7185', groundColor: '#1c1824', fogTint: [0.16, 0.10, 0.16], weatherBias: 'mist'
  },
  {
    id: 'tidal', name: 'TIDAL BASIN BIO-DOME', sub: 'Eternal Blossom Preserve',
    biome: 'blossom_biodome',
    x0: -472, x1: 208, z0: -464, z1: -150,
    minX: -472, maxX: 208, minZ: -464, maxZ: -150,
    accentColor: '#f472b6', groundColor: '#1c2e2b', fogTint: [0.16, 0.10, 0.18], weatherBias: 'blossom_petals'
  },
  {
    id: 'navyyard', name: 'NAVY YARD WATERFRONT', sub: 'Anacostia Docks & Mag-Drydocks',
    biome: 'orbital_industrial',
    x0: 208, x1: 920, z0: -464, z1: -224,
    minX: 208, maxX: 920, minZ: -464, maxZ: -224,
    accentColor: '#38bdf8', groundColor: '#141e28', fogTint: [0.06, 0.15, 0.20], weatherBias: 'mist'
  },
  {
    id: 'pentagon', name: 'SOUTH BANK · NEO-PENTAGON', sub: 'Restricted 2847 Defense Sector',
    biome: 'fortified_defense',
    x0: -900, x1: -80, z0: -860, z1: -544,
    minX: -900, maxX: -80, minZ: -860, maxZ: -544,
    accentColor: '#f97316', groundColor: '#1a181c', fogTint: [0.18, 0.11, 0.08], weatherBias: 'ash_amber',
    restricted: true
  },
  {
    id: 'spaceport', name: 'PAD 420 ORBITAL ZONE', sub: 'Orbital Tether & Cryo-Gantries',
    biome: 'orbital_industrial',
    x0: 112, x1: 920, z0: -860, z1: -464,
    minX: 112, maxX: 920, minZ: -860, maxZ: -464,
    accentColor: '#22d3ee', groundColor: '#141b24', fogTint: [0.06, 0.15, 0.20], weatherBias: 'ion_sparks'
  },
  {
    id: 'potomac', name: 'POTOMAC RIVERFRONT', sub: 'Metro-DC Basin (2847)',
    biome: 'river_basin',
    x0: -920, x1: 920, z0: -860, z1: 860,
    minX: -920, maxX: 920, minZ: -860, maxZ: 860,
    accentColor: '#38bdf8', groundColor: '#0f2233', fogTint: [0.06, 0.13, 0.21], weatherBias: 'mist'
  }
];

export const BIOMES = DISTRICTS;

export function getDistrictAt(x, z) {
  for (let i = 0; i < DISTRICTS.length - 1; i++) {
    const d = DISTRICTS[i];
    if (x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1) return d;
  }
  return DISTRICTS[DISTRICTS.length - 1];
}

// Curved Potomac River & Georgetown Canal geometry (4x Scale)
export const POTOMAC_CURVE = [
  { x: -960, z: -256, halfW: 52 },
  { x: -780, z: -336, halfW: 52 },
  { x: -712, z: -376, halfW: 52 },
  { x: -580, z: -424, halfW: 56 },
  { x: -472, z: -456, halfW: 56 },
  { x: -328, z: -488, halfW: 52 },
  { x: -184, z: -504, halfW: 48 },
  { x: -40, z: -488, halfW: 52 },
  { x: 88, z: -464, halfW: 52 },
  { x: 288, z: -448, halfW: 48 },
  { x: 392, z: -436, halfW: 48 },
  { x: 496, z: -416, halfW: 48 },
  { x: 632, z: -376, halfW: 48 },
  { x: 784, z: -328, halfW: 48 },
  { x: 960, z: -272, halfW: 48 }
];

export const GEORGETOWN_CANAL = { x0: -904, x1: -504, z: 264, halfW: 9.6 };
export const TIDAL_BASIN = { x: -184, z: -312, radius: 92, islandX: -184, islandZ: -388, islandR: 42 };
// Reflecting Pool: Lincoln (west) → Washington Spire; extended west toward Lincoln Cyber-Memorial.
export const REFLECTING_POOL = { x0: -520, x1: -112, z0: -22, z1: 22 };

// Anacostia River — N→S east of Capitol/Union, swinging SW to join Potomac at Navy Yard (condensed).
export const ANACOSTIA_CURVE = [
  { z: 780, x: 900, halfW: 24 },
  { z: 500, x: 820, halfW: 28 },
  { z: 250, x: 770, halfW: 30 },
  { z: 50, x: 740, halfW: 32 },
  { z: -150, x: 680, halfW: 34 },
  { z: -320, x: 560, halfW: 36 },
  { z: -440, x: 400, halfW: 40 }
];

// Rock Creek Park corridor — narrow N–S water/park strip west of Georgetown canal band.
export const ROCK_CREEK = { x: -768, halfW: 14, z0: -180, z1: 820 };

// Margin for props/buildings vs drivable asphalt (callers should pass this; road paint exempt).
export const ROAD_PROP_MARGIN = 2.0;

export function getPotomacCenterZ(x) {
  if (x <= POTOMAC_CURVE[0].x) return POTOMAC_CURVE[0].z;
  const last = POTOMAC_CURVE[POTOMAC_CURVE.length - 1];
  if (x >= last.x) return last.z;
  for (let i = 0; i < POTOMAC_CURVE.length - 1; i++) {
    const a = POTOMAC_CURVE[i];
    const b = POTOMAC_CURVE[i + 1];
    if (x >= a.x && x <= b.x) {
      const t = (x - a.x) / (b.x - a.x);
      return a.z + (b.z - a.z) * t;
    }
  }
  return -464;
}

export function getPotomacHalfWidth(x) {
  if (x <= POTOMAC_CURVE[0].x) return POTOMAC_CURVE[0].halfW;
  const last = POTOMAC_CURVE[POTOMAC_CURVE.length - 1];
  if (x >= last.x) return last.halfW;
  for (let i = 0; i < POTOMAC_CURVE.length - 1; i++) {
    const a = POTOMAC_CURVE[i];
    const b = POTOMAC_CURVE[i + 1];
    if (x >= a.x && x <= b.x) {
      const t = (x - a.x) / (b.x - a.x);
      return a.halfW + (b.halfW - a.halfW) * t;
    }
  }
  return 52;
}

export function getAnacostiaCenterX(z) {
  if (z >= ANACOSTIA_CURVE[0].z) return ANACOSTIA_CURVE[0].x;
  const last = ANACOSTIA_CURVE[ANACOSTIA_CURVE.length - 1];
  if (z <= last.z) return last.x;
  for (let i = 0; i < ANACOSTIA_CURVE.length - 1; i++) {
    const a = ANACOSTIA_CURVE[i];
    const b = ANACOSTIA_CURVE[i + 1];
    if (z <= a.z && z >= b.z) {
      const t = (a.z - z) / (a.z - b.z);
      return a.x + (b.x - a.x) * t;
    }
  }
  return last.x;
}

export function getAnacostiaHalfWidth(z) {
  if (z >= ANACOSTIA_CURVE[0].z) return ANACOSTIA_CURVE[0].halfW;
  const last = ANACOSTIA_CURVE[ANACOSTIA_CURVE.length - 1];
  if (z <= last.z) return last.halfW;
  for (let i = 0; i < ANACOSTIA_CURVE.length - 1; i++) {
    const a = ANACOSTIA_CURVE[i];
    const b = ANACOSTIA_CURVE[i + 1];
    if (z <= a.z && z >= b.z) {
      const t = (a.z - z) / (a.z - b.z);
      return a.halfW + (b.halfW - a.halfW) * t;
    }
  }
  return last.halfW;
}

export function isInRockCreek(x, z, margin = 0) {
  if (z < ROCK_CREEK.z0 - margin || z > ROCK_CREEK.z1 + margin) return false;
  return Math.abs(x - ROCK_CREEK.x) < ROCK_CREEK.halfW + margin;
}

// L'Enfant Traffic Circles (4x Scale)
export const CIRCLES = [
  { id: 'lincoln_circle', name: 'Lincoln Memorial Circle', x: -584, z: 0, outerR: 76, innerR: 52, monument: 'Lincoln Cyber-Memorial' },
  { id: 'washington_circle', name: 'Washington Circle', x: -472, z: 472, outerR: 36, innerR: 16, monument: 'Washington Cyber-Equestrian' },
  { id: 'dupont_circle', name: 'Dupont Circle', x: -224, z: 704, outerR: 36, innerR: 16, monument: 'Dupont Holo-Fountain' },
  { id: 'logan_circle', name: 'Logan Circle', x: 88, z: 704, outerR: 36, innerR: 16, monument: 'Logan Cyber-Statue' }
];

function mkRoad(id, name, type, x1, z1, x2, z2, width, lanes, bridgeZ) {
  const r = {
    id,
    name,
    type,
    points: [{ x: x1, z: z1 }, { x: x2, z: z2 }],
    width,
    lanes,
    x1, z1, x2, z2
  };
  if (bridgeZ) r.bridgeZ = bridgeZ;
  return r;
}

// Dual-compatible Road Network: orthogonal avenues, bridges, and L'Enfant diagonal avenues
export function getTrafficSignalPhase(time, eastWest) {
  const cycle = time % 18;
  const approach = cycle - (eastWest ? 0 : 9);
  if (approach >= 0 && approach < 7) return 'green';
  if (approach >= 7 && approach < 8) return 'amber';
  return 'red';
}

export const ROADS = [
  // East-West Avenues & Lettered Cross-Streets
  mkRoad('const_ave', 'Constitution Ave', 'avenue', -800, 152, 820, 152, 16, 4),
  mkRoad('indep_ave', 'Independence Ave', 'avenue', -800, -152, 820, -152, 16, 4),
  mkRoad('g_st', 'G Street NW', 'street', -472, 312, 496, 312, 12, 2),
  mkRoad('k_st', 'K Street NW', 'avenue', -800, 472, 820, 472, 16, 4),
  mkRoad('m_st', 'M Street Corridor', 'avenue', -800, 704, 820, 704, 14, 2),
  mkRoad('u_st', 'U Street / Florida Ave', 'street', -712, 816, 784, 816, 12, 2),
  mkRoad('south_bank', 'South Bank Pkwy', 'avenue', -800, -560, 820, -560, 16, 4),
  mkRoad('pentagon_s', 'Pentagon Loop S', 'avenue', -800, -776, 820, -776, 14, 2),

  // North-South Numbered Streets & Potomac Bridges
  mkRoad('wisconsin', 'Wisconsin Ave', 'bridge', -712, -776, -712, 816, 14, 2, [-428, -324]),
  mkRoad('arlington', 'Arlington Memorial Way', 'bridge', -472, -776, -472, 816, 16, 4, [-512, -400]),
  mkRoad('17th_st', '17th Street NW', 'street', -224, 152, -224, 816, 14, 2),
  // 16th Street NW — White House meridian (x≈−68) from Constitution through Dupont latitudes
  mkRoad('16th_st', '16th Street NW', 'street', -68, 152, -68, 816, 14, 2),
  mkRoad('14th_st', '14th Street Mag-Bridge', 'bridge', 88, -776, 88, 816, 16, 4, [-516, -412]),
  mkRoad('7th_st', '7th Street Causeway', 'bridge', 288, -776, 288, 816, 14, 2, [-496, -400]),
  mkRoad('capitol_st', 'Capitol Plaza Sky-Bridge', 'bridge', 496, -776, 496, 816, 16, 4, [-464, -368]),
  mkRoad('2nd_ne', '2nd Street NE Bridge', 'bridge', 784, -776, 784, 816, 14, 2, [-376, -280]),

  // L'Enfant Diagonal — ONE continuous Pennsylvania Ave White House → Capitol (no vertical stub / gap)
  mkRoad('pa_nw_1', 'Pennsylvania Ave NW', 'diagonal', -712, 704, -472, 472, 14, 4),
  mkRoad('pa_nw_2', 'Pennsylvania Ave NW', 'diagonal', -472, 472, -224, 312, 14, 4),
  mkRoad('pa_wh_1', 'Pennsylvania Ave NW', 'diagonal', -224, 312, -40, 224, 14, 4),
  mkRoad('pa_wh_2', 'Pennsylvania Ave NW', 'diagonal', -40, 224, 120, 160, 14, 4),
  mkRoad('pa_cap_1', 'Pennsylvania Ave NW', 'diagonal', 120, 160, 320, 96, 14, 4),
  mkRoad('pa_cap_2', 'Pennsylvania Ave NW', 'diagonal', 320, 96, 496, 40, 14, 4),
  mkRoad('pa_cap_3', 'Pennsylvania Ave NW', 'diagonal', 496, 40, 632, 0, 14, 4),
  mkRoad('pa_se_1', 'Pennsylvania Ave SE', 'diagonal', 632, 0, 820, -160, 14, 2),

  mkRoad('mass_1', 'Massachusetts Ave', 'diagonal', -712, 816, -224, 704, 14, 4),
  mkRoad('mass_2', 'Massachusetts Ave', 'diagonal', -224, 704, 88, 576, 14, 4),
  mkRoad('mass_3', 'Massachusetts Ave', 'diagonal', 88, 576, 288, 472, 14, 4),
  mkRoad('mass_4', 'Massachusetts Ave', 'diagonal', 288, 472, 496, 352, 14, 4),
  mkRoad('mass_5', 'Massachusetts Ave', 'diagonal', 496, 352, 784, 192, 14, 4),

  mkRoad('conn_1', 'Connecticut Ave NW', 'diagonal', -344, 816, -224, 704, 14, 2),
  mkRoad('conn_2', 'Connecticut Ave NW', 'diagonal', -224, 704, -144, 472, 14, 2),

  mkRoad('ri_1', 'Rhode Island Ave NW', 'diagonal', -224, 472, 88, 704, 14, 2),
  mkRoad('ri_2', 'Rhode Island Ave NW', 'diagonal', 88, 704, 368, 816, 14, 2),

  mkRoad('md_sw_1', 'Maryland Ave SW', 'diagonal', 88, -288, 288, -152, 14, 2),
  mkRoad('md_sw_2', 'Maryland Ave SW', 'diagonal', 288, -152, 496, -72, 14, 2),
  mkRoad('md_ne_1', 'Maryland Ave NE', 'diagonal', 496, 152, 784, 336, 14, 2)
];

const roadFootprints = ROADS.map((road) => {
  const dx = road.x2 - road.x1, dz = road.z2 - road.z1;
  const length = Math.hypot(dx, dz);
  return {
    x: (road.x1 + road.x2) * 0.5, z: (road.z1 + road.z2) * 0.5,
    ux: dx / length, uz: dz / length,
    halfLength: length * 0.5, halfWidth: road.width * 0.5,
  };
});

// True if an oriented AABB overlaps any ROADS footprint or CIRCLES ring.
// INTENTIONAL ROAD CONTENT (exempt via margin/caller): asphalt/sidewalk slabs, laneDash,
// crosswalk paint, signal housing, bridge decks — never buildings/trees/furniture/clutter.
export function overlapsDrivableRoad(x, z, width, depth, yaw = 0, margin = 0) {
  const hx = width * 0.5, hz = depth * 0.5;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  for (const road of roadFootprints) {
    const dx = x - road.x, dz = z - road.z;
    const along = Math.abs(road.ux * c - road.uz * s);
    const across = Math.abs(road.ux * s + road.uz * c);
    const length = road.halfLength + margin, halfWidth = road.halfWidth + margin;
    // Test both axes of each oriented rectangle, including diagonal avenues.
    if (Math.abs(dx * road.ux + dz * road.uz) >= length + along * hx + across * hz) continue;
    if (Math.abs(dz * road.ux - dx * road.uz) >= halfWidth + across * hx + along * hz) continue;
    if (Math.abs(dx * c - dz * s) >= hx + along * length + across * halfWidth) continue;
    if (Math.abs(dx * s + dz * c) >= hz + across * length + along * halfWidth) continue;
    return true;
  }
  for (const circle of CIRCLES) {
    const dx = x - circle.x, dz = z - circle.z;
    const lx = Math.abs(dx * c - dz * s), lz = Math.abs(dx * s + dz * c);
    const nearSq = Math.max(0, lx - hx) ** 2 + Math.max(0, lz - hz) ** 2;
    const farSq = (lx + hx) ** 2 + (lz + hz) ** 2;
    if (nearSq < (circle.outerR + margin) ** 2 && farSq > (circle.innerR - margin) ** 2) return true;
  }
  return false;
}

// Build connected road graph splitting at all intersections + 8-node circle loops
export function buildRoadGraph() {
  const EPS = 0.5;
  const round2 = (v) => Math.round(v * 100) / 100;

  // Clip E-W roads to [-712, 784] for the AI graph so outer curb stubs don't form dead-end nodes
  const segs = ROADS.map((r) => {
    let x1 = r.x1, z1 = r.z1, x2 = r.x2, z2 = r.z2;
    if (Math.abs(z1 - z2) < 0.01 && Math.abs(x1 - (-800)) < 0.01 && Math.abs(x2 - 820) < 0.01) {
      x1 = -712;
      x2 = 784;
    }
    return { id: r.id, name: r.name, type: r.type, x1, z1, x2, z2, pts: [{ x: x1, z: z1, t: 0 }, { x: x2, z: z2, t: 1 }] };
  });

  // Add Lincoln Circle junction vertex on Arlington Memorial Way (-472, 0)
  const arlSeg = segs.find((s) => s.id === 'arlington');
  if (arlSeg) {
    const t0 = (0 - arlSeg.z1) / (arlSeg.z2 - arlSeg.z1);
    arlSeg.pts.push({ x: -472, z: 0, t: t0 });
  }

  // Find all segment-segment intersections and point-on-segment splits
  for (let i = 0; i < segs.length; i++) {
    const a = segs[i];
    const adx = a.x2 - a.x1;
    const adz = a.z2 - a.z1;
    const alen2 = adx * adx + adz * adz;
    for (let j = i + 1; j < segs.length; j++) {
      const b = segs[j];
      const bdx = b.x2 - b.x1;
      const bdz = b.z2 - b.z1;
      const denom = adx * bdz - adz * bdx;
      if (Math.abs(denom) > 1e-6) {
        const dx = b.x1 - a.x1;
        const dz = b.z1 - a.z1;
        const t = (dx * bdz - dz * bdx) / denom;
        const u = (dx * adz - dz * adx) / denom;
        if (t >= -0.002 && t <= 1.002 && u >= -0.002 && u <= 1.002) {
          const ct = Math.max(0, Math.min(1, t));
          const cu = Math.max(0, Math.min(1, u));
          const ix = round2(a.x1 + adx * ct);
          const iz = round2(a.z1 + adz * ct);
          a.pts.push({ x: ix, z: iz, t: ct });
          b.pts.push({ x: ix, z: iz, t: cu });
        }
      } else {
        const blen2 = bdx * bdx + bdz * bdz;
        for (const p of [{ x: b.x1, z: b.z1 }, { x: b.x2, z: b.z2 }]) {
          const t = ((p.x - a.x1) * adx + (p.z - a.z1) * adz) / alen2;
          if (t > 0.002 && t < 0.998) {
            const px = a.x1 + adx * t;
            const pz = a.z1 + adz * t;
            if (Math.hypot(p.x - px, p.z - pz) < EPS) a.pts.push({ x: round2(p.x), z: round2(p.z), t });
          }
        }
        for (const p of [{ x: a.x1, z: a.z1 }, { x: a.x2, z: a.z2 }]) {
          const u = ((p.x - b.x1) * bdx + (p.z - b.z1) * bdz) / blen2;
          if (u > 0.002 && u < 0.998) {
            const px = b.x1 + bdx * u;
            const pz = b.z1 + bdz * u;
            if (Math.hypot(p.x - px, p.z - pz) < EPS) b.pts.push({ x: round2(p.x), z: round2(p.z), t: u });
          }
        }
      }
    }
  }

  // Deduplicate vertices (excluding nodes inside traffic circle interiors)
  const rawNodes = [];
  const rawEdges = [];

  function findCircleContaining(x, z) {
    for (const c of CIRCLES) {
      if (c.id === 'lincoln_circle') {
        if (Math.hypot(x - c.x, z - c.z) < c.outerR - 6) return c;
      } else {
        if (Math.hypot(x - c.x, z - c.z) < c.outerR - 2) return c;
      }
    }
    return null;
  }

  function getOrAddNode(x, z, circle) {
    for (let i = 0; i < rawNodes.length; i++) {
      if (Math.hypot(rawNodes[i].x - x, rawNodes[i].z - z) < EPS) return i;
    }
    const id = rawNodes.length;
    rawNodes.push({ id, x: round2(x), z: round2(z), circle: circle || null });
    return id;
  }

  // Build circle ring nodes (8-node loop per circle)
  const circleRings = new Map();
  for (const c of CIRCLES) {
    const r = (c.outerR + c.innerR) * 0.5;
    const ringIds = [];
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2;
      const nx = c.x + Math.cos(ang) * r;
      const nz = c.z + Math.sin(ang) * r;
      ringIds.push(getOrAddNode(nx, nz, c.id));
    }
    for (let k = 0; k < 8; k++) {
      const a = ringIds[k];
      const b = ringIds[(k + 1) % 8];
      const len = Math.hypot(rawNodes[b].x - rawNodes[a].x, rawNodes[b].z - rawNodes[a].z);
      rawEdges.push({ a, b, len, roadId: c.id, name: c.name, type: 'circle', oneWay: false });
    }
    circleRings.set(c.id, { circle: c, r, ringIds });
  }

  function nearestRingNode(circleId, px, pz) {
    const entry = circleRings.get(circleId);
    if (!entry) return -1;
    let best = entry.ringIds[0];
    let bestD = Infinity;
    for (const nid of entry.ringIds) {
      const d = Math.hypot(rawNodes[nid].x - px, rawNodes[nid].z - pz);
      if (d < bestD) { bestD = d; best = nid; }
    }
    return best;
  }

  // Split each road segment at its sorted intersection points
  for (const s of segs) {
    s.pts.sort((p, q) => p.t - q.t);
    const dedup = [];
    for (const p of s.pts) {
      if (!dedup.length || Math.hypot(dedup[dedup.length - 1].x - p.x, dedup[dedup.length - 1].z - p.z) >= EPS) {
        dedup.push(p);
      }
    }
    for (let i = 0; i < dedup.length - 1; i++) {
      const p1 = dedup[i];
      const p2 = dedup[i + 1];
      const c1 = findCircleContaining(p1.x, p1.z);
      const c2 = findCircleContaining(p2.x, p2.z);
      if (c1 && c2 && c1.id === c2.id) continue;

      const a = c1 ? nearestRingNode(c1.id, p2.x, p2.z) : getOrAddNode(p1.x, p1.z);
      const b = c2 ? nearestRingNode(c2.id, p1.x, p1.z) : getOrAddNode(p2.x, p2.z);
      if (a === b) continue;

      const len = Math.hypot(rawNodes[b].x - rawNodes[a].x, rawNodes[b].z - rawNodes[a].z);
      if (len < 1) continue;
      rawEdges.push({ a, b, len, roadId: s.id, name: s.name, type: s.type, oneWay: false });
    }
  }

  // Connect Lincoln Circle east ring node directly to Arlington Way (-472, 0)
  const arlLincolnId = rawNodes.findIndex((n) => Math.hypot(n.x - (-472), n.z - 0) < 2.0);
  if (arlLincolnId >= 0) {
    const ringNode = nearestRingNode('lincoln_circle', -472, 0);
    if (ringNode >= 0 && ringNode !== arlLincolnId) {
      const len = Math.hypot(rawNodes[arlLincolnId].x - rawNodes[ringNode].x, rawNodes[arlLincolnId].z - rawNodes[ringNode].z);
      rawEdges.push({ a: ringNode, b: arlLincolnId, len, roadId: 'lincoln_link', name: 'Lincoln Circle Link', type: 'circle', oneWay: false });
    }
  }

  // Build adjacency list & deduplicate parallel edges
  const adj = rawNodes.map(() => []);
  const edgeSet = new Set();
  const edges = [];
  for (const e of rawEdges) {
    const key = e.a < e.b ? `${e.a}-${e.b}` : `${e.b}-${e.a}`;
    if (edgeSet.has(key)) continue;
    edgeSet.add(key);
    const idx = edges.length;
    edges.push(e);
    adj[e.a].push({ to: e.b, edge: idx, len: e.len });
    adj[e.b].push({ to: e.a, edge: idx, len: e.len });
  }

  const nodes = rawNodes.map((n, i) => ({
    ...n,
    // Vehicle traffic consumes neighbor IDs directly from each node; retain
    // the edge-rich `adj` result below for pathfinding callers as well.
    neighbors: adj[i].map((link) => link.to),
    degree: adj[i].length,
    isIntersection: adj[i].length >= 3
  }));

  return { nodes, edges, adj };
}

// Iconic 2847 DC Landmarks (used for minimap, full map, and 3D builder)
export const LANDMARKS = [
  { id: 'washington', name: 'Washington Spire', x: 0, z: 0, icon: '▲', color: '#38bdf8', plaque: '2847 Orbital Telemetry Obelisk — relays deep-space pings across the National Mall.' },
  { id: 'capitol', name: 'Neo-Capitol Dome', x: 632, z: 0, icon: '🏛', color: '#f8fafc', plaque: 'Seat of the Earth-Orbital Compact; its holo-rotunda projects live treaty votes.' },
  { id: 'lincoln', name: 'Lincoln Cyber-Memorial', x: -584, z: 0, icon: '⛩', color: '#fde68a', plaque: 'Restored marble colonnade overlooking the Reflecting Pool fusion-mirror.' },
  { id: 'whitehouse', name: 'White House Citadel', x: -68, z: 312, icon: '★', color: '#ffffff', plaque: 'Fortified Executive Quarter hub with automated Metro-Sec drone perimeters.' },
  { id: 'jefferson', name: 'Jefferson Bio-Rotunda', x: -184, z: -388, icon: '◎', color: '#f472b6', plaque: 'Centerpiece of the Tidal Basin Bio-Dome, fed by perpetual cherry-blossom mist.' },
  // Pentagon anchor unified with megadetail/pentagon-fortress.js + armorDeck (−488, −700).
  { id: 'pentagon', name: 'Neo-Pentagon', x: -488, z: -700, icon: '⬠', color: '#f97316', plaque: 'Restricted 2847 Defense Sector guarding South Bank deep-space lidar arrays.' },
  { id: 'launchpad', name: 'LuckyStarShip420 Pad', x: 632, z: -668, icon: '🚀', color: '#22d3ee', plaque: 'Memorial orbital tether & cryo-gantry honoring the first Exodus launch.' },
  { id: 'airspace', name: 'Smithsonian Holo-Hall', x: 208, z: -80, icon: '✦', color: '#a78bfa', plaque: 'Hard-light aerospace museum suspending 2847 star-cruiser projections.' },
  { id: 'union_station', name: 'Union Station', x: 704, z: 404, icon: '🚉', color: '#fbbf24', plaque: 'Mag-Rail & Holo-Market terminus NE of Capitol Hill.' },
  // Distinct from Union Station: SW waterfront Mag-Rail depot (megadetail/union-depot.js @ 190,−460).
  { id: 'union_depot', name: 'Union Depot · SW Mag-Rail', x: 190, z: -460, icon: '🚆', color: '#f59e0b', plaque: 'Anacostia-side freight & orbital-courier transfer decks south of the Mall.' },
  { id: 'supreme_court', name: 'Supreme Court', x: 696, z: 40, icon: '⚖', color: '#e2e8f0', plaque: 'High Arbitration Court of 2847 — where the Envoy Loophole was reluctantly upheld.' },
  { id: 'library_congress', name: 'Library of Congress', x: 696, z: -112, icon: '📚', color: '#fcd34d', plaque: 'Quantum-crystalline archive preserving pre-Exodus Earth history.' },
  { id: 'archives', name: 'National Archives', x: -56, z: 72, icon: '▤', color: '#cbd5e1', plaque: 'Vaulted charter hall housing the 2026 Diplomatic Envoy paperwork.' },
  { id: 'cathedral', name: 'National Cathedral', x: -816, z: 660, icon: '✝', color: '#c4b5fd', plaque: 'Gothic spire above Georgetown Heights, lit by stained-glass holo-rose windows.' },
  // Kennedy on Potomac north bank west of Tidal Basin (condensed Foggy Bottom waterfront).
  { id: 'kennedy_center', name: 'Kennedy Center', x: -420, z: -392, icon: '♫', color: '#fda4af', plaque: 'Potomac-side cultural terrace hosting 2847 Neo-Jazz & Go-Go symphonies.' },
  { id: 'fdr_memorial', name: 'FDR Memorial', x: -336, z: -260, icon: '🪨', color: '#86efac', plaque: 'Granite waterfall promenade along the Tidal Basin.' },
  { id: 'mlk_memorial', name: 'MLK Memorial', x: -32, z: -252, icon: '✊', color: '#fde68a', plaque: 'Stone of Hope monument facing the Tidal Basin Bio-Dome.' },
  { id: 'dupont_fountain', name: 'Dupont Holo-Fountain', x: -224, z: 704, icon: '⛲', color: '#c084fc', plaque: 'Embassy Row ring where lobby convoys stage before Union runs.' },
  { id: 'precinct_9', name: 'Metro-Sec Precinct 9', x: 336, z: 272, icon: '🚔', color: '#60a5fa', plaque: 'Downtown lockup notorious for holding Fixer crews between Senate hearings.' },
  { id: 'station_47', name: 'Station 47 Fire Hall', x: -552, z: 512, icon: '🚒', color: '#f87171', plaque: 'Georgetown canal-quarter fire hall; borrows mag-engines when ion storms hit.' },
  { id: 'metro_center', name: 'Metro Center Holo-Hub', x: 192, z: 312, icon: '◈', color: '#818cf8', plaque: 'Penn Quarter interchange where rideshare surges spike every Senate vote.' },
  { id: 'vodafone', name: 'Anacostia Mag-Drydock', x: 392, z: -360, icon: '⚓', color: '#38bdf8', plaque: 'Navy Yard cranes that lift orbital couriers out of the brackish Anacostia.' }
];

// Safehouses & Personal Garages (fast-travel, heal, save, and store custom vehicles)
export const SAFEHOUSES = [
  { id: 'sh-georgetown', name: 'Georgetown Canal Loft', x: -648, z: 536, district: 'georgetown', cost: 0, unlockedByDefault: true },
  { id: 'sh-tidal', name: 'Tidal Basin Boathouse', x: -184, z: -256, district: 'tidal', cost: 1500, unlockedByDefault: false },
  { id: 'sh-kstreet', name: 'K Street Penthouse', x: 184, z: 592, district: 'kstreet', cost: 3500, unlockedByDefault: false },
  { id: 'sh-dupont', name: 'Embassy Row Safe Flat', x: -320, z: 680, district: 'dupont', cost: 2200, unlockedByDefault: false },
  { id: 'sh-downtown', name: 'Penn Quarter Backroom', x: 192, z: 368, district: 'downtown', cost: 2800, unlockedByDefault: false },
  { id: 'sh-capitol', name: 'Capitol Hill Safe Suite', x: 560, z: 96, district: 'capitol', cost: 4200, unlockedByDefault: false },
  { id: 'sh-navyyard', name: 'Drydock Sleeping Berth', x: 448, z: -320, district: 'navyyard', cost: 1800, unlockedByDefault: false },
  { id: 'sh-spaceport', name: 'Pad 420 Cargo Pod', x: 560, z: -560, district: 'spaceport', cost: 5000, unlockedByDefault: false },
  { id: 'sh-foggy', name: 'Foggy Bottom Cutout', x: -360, z: 312, district: 'foggy', cost: 2600, unlockedByDefault: false }
];

// Cyberware Upgrades (purchasable at Kiosks / Safehouses)
export const CYBERWARE_UPGRADES = [
  { id: 'cw-reflex', name: 'Synaptic Reflex Booster', cost: 800, desc: '+20% sprint & dodge-roll speed' },
  { id: 'cw-subdermal', name: 'Subdermal Alloy Weave', cost: 1200, desc: '+35 max armor capacity' },
  { id: 'cw-optic', name: 'Kiroshi-2847 Optics', cost: 950, desc: 'Highlights Lore Shards & witnesses further' },
  { id: 'cw-capacitor', name: 'Bio-Capacitor Core', cost: 1400, desc: '+25% faster turbo & ability recharge' }
];

// Custom Vehicle Paints (for Personal Garages & Pay 'n' Cloak)
export const CUSTOM_PAINTS = [
  { id: 'paint-cyan', name: 'Neo-DC Cyan', hex: '#22d3ee', cost: 150 },
  { id: 'paint-magenta', name: 'K-Street Magenta', hex: '#e879f9', cost: 200 },
  { id: 'paint-gold', name: 'Capitol Gold', hex: '#fbbf24', cost: 350 },
  { id: 'paint-crimson', name: 'Envoy Crimson', hex: '#ef4444', cost: 250 },
  { id: 'paint-obsidian', name: 'Stealth Obsidian', hex: '#0f172a', cost: 400 },
  { id: 'paint-sakura', name: 'Tidal Blossom', hex: '#f472b6', cost: 300 },
  { id: 'paint-marble', name: 'Capitol Marble', hex: '#e2e8f0', cost: 175 },
  { id: 'paint-violet', name: 'Dupont Violet', hex: '#a78bfa', cost: 225 },
  { id: 'paint-river', name: 'Potomac Teal', hex: '#14b8a6', cost: 200 },
  { id: 'paint-brick', name: 'Georgetown Brick', hex: '#c2410c', cost: 225 },
  { id: 'paint-amber', name: 'Pentagon Amber', hex: '#f97316', cost: 275 },
  { id: 'paint-exodus', name: 'Pad 420 Ice', hex: '#67e8f9', cost: 450 },
  { id: 'paint-mist', name: 'Foggy Slate', hex: '#64748b', cost: 180 },
  { id: 'paint-neon-lime', name: 'Mall Eco-Lime', hex: '#84cc16', cost: 320 }
];

// Custom paint finishes (clear-coat treatments applied over any CUSTOM_PAINTS color).
export const CUSTOM_FINISHES = [
  { id: 'gloss', name: 'Showroom Gloss', cost: 0 },
  { id: 'matte', name: 'Matte', cost: 150 },
  { id: 'metallic', name: 'Metallic Flake', cost: 300 },
  { id: 'chrome', name: 'Chrome', cost: 600 },
  { id: 'iridescent', name: 'Holo Iridescent', cost: 800 }
];

// Neon underglow options (tints the per-vehicle trimMat; no extra materials).
export const NEON_OPTIONS = [
  { id: 'neon-none', name: 'No Neon', cost: 0 },
  { id: 'neon-cyan', name: 'Cyan Underglow', hex: '#22d3ee', cost: 200 },
  { id: 'neon-magenta', name: 'Magenta Underglow', hex: '#e879f9', cost: 250 },
  { id: 'neon-gold', name: 'Gold Underglow', hex: '#fbbf24', cost: 350 },
  { id: 'neon-cop', name: 'Interceptor Strobe', copOnly: true, cost: 400 }
];

// Wheel options by vehicle class (car = ground non-micro, flyer = canFly,
// cycle/scoot/board/hover = microStyle). Visual diameter + trim tint only.
export const WHEEL_OPTIONS = [
  { id: 'wheel-stock', name: 'Stock', cost: 0, classes: ['car', 'flyer', 'cycle', 'scoot', 'board'] },
  { id: 'wheel-mag', name: 'Mag Pods', cost: 300, classes: ['car', 'flyer'] },
  { id: 'wheel-turbo', name: 'Turbo Fans', cost: 550, classes: ['car', 'flyer'] },
  { id: 'wheel-grip', name: 'Grip Tires', cost: 200, classes: ['cycle', 'scoot'] },
  { id: 'wheel-street54', name: '54mm Street', cost: 120, classes: ['board'] },
  { id: 'wheel-cruiser60', name: '60mm Cruiser', cost: 180, classes: ['board'] },
  { id: 'wheel-glow', name: 'LED Core', cost: 320, classes: ['board', 'scoot', 'cycle'] },
  { id: 'wheel-hovercoil', name: 'Repulsor Coil', cost: 450, classes: ['hover'] }
];

// Skateboard truck options (visual stance + turn/grip feel, boards only).
export const TRUCK_OPTIONS = [
  { id: 'truck-stock', name: 'Stock Trucks', cost: 0, classes: ['board'] },
  { id: 'truck-hollow', name: 'Hollow Lights', cost: 150, classes: ['board'] },
  { id: 'truck-titanium', name: 'Titanium', cost: 320, classes: ['board'] }
];

// Skateboard deck + grip-art options (deck re-tints bodyMat, art reuses trimMat).
export const DECK_OPTIONS = [
  { id: 'deck-stock', name: 'Stock Deck', cost: 0 },
  { id: 'deck-popsicle', name: 'Popsicle 8.0', cost: 100 },
  { id: 'deck-shaped', name: 'Shaped 8.75', cost: 160 },
  { id: 'deck-longboard', name: 'Dancer Longboard', cost: 240 },
  { id: 'deck-carbon', name: 'Carbon E-Deck', cost: 500, boardIds: ['esk8'] }
];
export const GRIP_ART = [
  { id: 'grip-black', name: 'Black Grip', cost: 0 },
  { id: 'grip-dcflag', name: 'DC Flag', cost: 120 },
  { id: 'grip-anacostia', name: 'Anacostia Nights', cost: 180 },
  { id: 'grip-holo', name: 'Holo Flames', cost: 300 }
];

// Board-shop catalogs: deck finishes, side rails, deck stickers (Pay 'n' Cloak board menu).
export const BOARD_FINISHES = [
  { id: 'finish-matte', name: 'Sidewalk Matte', color: [0.16, 0.17, 0.20], spec: 0.12, cost: 150 },
  { id: 'finish-gloss', name: 'Gallery Gloss', color: [0.10, 0.72, 0.96], spec: 0.65, cost: 200 },
  { id: 'finish-metal', name: 'K-Street Chrome', color: [0.75, 0.78, 0.85], spec: 0.95, cost: 350 },
  { id: 'finish-neon', name: 'Anacostia Neon', color: [0.12, 0.14, 0.20], spec: 0.45, cost: 400, trimBoost: [0.35, 1.0, 0.85] },
  { id: 'finish-crimson', name: 'Envoy Crimson', color: [0.60, 0.08, 0.12], spec: 0.55, cost: 250 }
];
export const BOARD_RAILS = [
  { id: 'rail-stock', name: 'Stock Rails', color: null, cost: 0 },
  { id: 'rail-cyan', name: 'Cyan Rails', color: [0.13, 0.83, 0.93], cost: 80 },
  { id: 'rail-magenta', name: 'Magenta Rails', color: [0.91, 0.35, 0.98], cost: 120 },
  { id: 'rail-gold', name: 'Capitol Gold Rails', color: [0.98, 0.75, 0.15], cost: 175 }
];
export const BOARD_STICKERS = [
  { id: 'sticker-none', name: 'No Stickers', color: null, cost: 0, count: 0 },
  { id: 'sticker-bolt', name: 'Volt-Bolt Slaps', color: [1.0, 0.85, 0.15], cost: 50, count: 2 },
  { id: 'sticker-blossom', name: 'Tidal Blossoms', color: [0.96, 0.45, 0.71], cost: 90, count: 2 },
  { id: 'sticker-ghost', name: 'Exodus Ghost', color: [0.85, 0.95, 1.0], cost: 120, count: 1 }
];

// Car visual parts (additive meshes reuse bodyMat/trimMat; micro rejects spoiler).
export const CAR_VISUAL_PARTS = [
  { id: 'wheels-street', slot: 'wheels', name: 'Street Mag Set', cost: 150, desc: 'Trim-ring wheel kit (visual)' },
  { id: 'wheels-sport', slot: 'wheels', name: 'Sport Mag Set', cost: 300, desc: 'Sport wheel kit (visual)' },
  { id: 'wheels-halo', slot: 'wheels', name: 'Halo Ring Set', cost: 500, desc: 'Glowing halo rings (visual)' },
  { id: 'spoiler-lip', slot: 'spoiler', name: 'Lip Spoiler', cost: 200, desc: 'Rear lip (visual, cars/flyers only)' },
  { id: 'spoiler-gt', slot: 'spoiler', name: 'GT Wing', cost: 400, desc: 'Full GT wing (visual, cars/flyers only)' },
  { id: 'neon-kit', slot: 'neon', name: 'Neon Underglow Kit', cost: 180, desc: 'Enables underglow color (uses any CUSTOM_PAINTS color, no extra fee)' },
  { id: 'armor-shell', slot: 'armor', name: 'Armor Shell Plating', cost: 0, desc: 'Auto-fitted visual when armor perf tier owned (not sold separately)' }
];

// Performance mods (additive deltas on top of spec stats; tiered per slot).
export const PERF_MODS = [
  { id: 'engine-1', slot: 'engine', tier: 1, name: 'Street Tune', cost: 300, delta: { maxSpeed: 4, accel: 3 }, desc: '+4 top speed, +3 accel' },
  { id: 'engine-2', slot: 'engine', tier: 2, name: 'Sport Tune', cost: 650, requires: 'engine-1', delta: { maxSpeed: 8, accel: 6 }, desc: '+8 top speed, +6 accel (total)' },
  { id: 'engine-3', slot: 'engine', tier: 3, name: 'Works Tune', cost: 1100, requires: 'engine-2', delta: { maxSpeed: 12, accel: 9 }, desc: '+12 top speed, +9 accel (total)' },
  { id: 'tires-sport', slot: 'tires', tier: 1, name: 'Sport Compound', cost: 250, delta: { turn: 0.25 }, desc: '+0.25 turn' },
  { id: 'tires-slick', slot: 'tires', tier: 2, name: 'Slick Compound', cost: 550, requires: 'tires-sport', delta: { turn: 0.45 }, desc: '+0.45 turn (total)' },
  { id: 'susp-street', slot: 'susp', tier: 1, name: 'Street Dampers', cost: 300, delta: { maxSpeed: 2, turn: 0.12 }, desc: '+2 top speed, +0.12 turn' },
  { id: 'susp-race', slot: 'susp', tier: 2, name: 'Race Dampers', cost: 600, requires: 'susp-street', delta: { maxSpeed: 4, turn: 0.22 }, desc: '+4 top speed, +0.22 turn (total)' },
  { id: 'armor-1', slot: 'armor', tier: 1, name: 'Bolted Plating I', cost: 350, delta: { maxHp: 40, maxSpeed: -1 }, desc: '+40 hull, -1 top speed' },
  { id: 'armor-2', slot: 'armor', tier: 2, name: 'Bolted Plating II', cost: 700, requires: 'armor-1', delta: { maxHp: 80, maxSpeed: -2 }, desc: '+80 hull, -2 top speed (total)' },
  { id: 'armor-3', slot: 'armor', tier: 3, name: 'Bolted Plating III', cost: 1100, requires: 'armor-2', delta: { maxHp: 120, maxSpeed: -3 }, desc: '+120 hull, -3 top speed (total)' }
];

// Pay 'n' Cloak garages (drive in to repair, respray, and clear Wanted stars)
export const GARAGES = [
  { id: 'g-georgetown', name: 'Georgetown Holo-Bay', x: -648, z: 536, rotY: 0, services: ['cloak', 'repair'] },
  { id: 'g-union', name: 'Union Tech Respray', x: 392, z: 312, rotY: Math.PI / 2, services: ['cloak', 'repair'] },
  { id: 'g-south', name: 'Anacostia Cloak Garage', x: 392, z: -360, rotY: Math.PI, services: ['cloak', 'repair'] },
  { id: 'g-mall', name: 'Constitution Pay \'n\' Cloak', x: -272, z: 152, rotY: 0, services: ['cloak', 'repair'] },
  { id: 'g-dupont', name: 'Dupont Circle Respray', x: -224, z: 664, rotY: Math.PI * 0.75, services: ['cloak', 'repair'] },
  { id: 'g-capitol', name: 'Capitol Plaza Cloak Bay', x: 544, z: 72, rotY: -Math.PI / 2, services: ['cloak', 'repair'] },
  { id: 'g-pad420', name: 'Exodus Orbital Garage', x: 560, z: -592, rotY: Math.PI / 4, services: ['cloak', 'repair'] },
  { id: 'g-kstreet', name: 'K-Street Neon Bay', x: 144, z: 512, rotY: Math.PI, services: ['cloak', 'repair'] }
];

// Black-Market Gear Kiosks (walk up and press E to buy ammo, armor, medkit)
export const KIOSKS = [
  { id: 'k-mall', name: 'National Mall Supply', x: 0, z: 28, services: ['ammo', 'armor', 'bribe'] },
  { id: 'k-kstreet', name: 'K Street Armaments', x: 184, z: 512, services: ['ammo', 'armor', 'bribe'] },
  { id: 'k-georgetown', name: 'Canal Street Surplus', x: -584, z: 200, services: ['ammo', 'armor', 'bribe'] },
  { id: 'k-spaceport', name: 'Exodus Black-Market', x: 448, z: -512, services: ['ammo', 'armor', 'bribe'] }
];

// Slice 1 tuning: wanted progression, economy pricing, and gig-board limits
// Wanted: thresholds[0..4] -> 1..5 stars; decayPerSeg indexes by current star (1-based slot).
// searchTime[wanted] grace before pursuit escalates; copBudget[wanted] active units (characters.js).
export const WANTED_TUNING = {
  thresholds: [12, 32, 58, 82, 108],
  decayPerSeg: [7, 4.5, 2.8, 1.6, 0.75],
  searchTime: [0, 9, 15, 22, 30],
  copBudget: [0, 2, 3, 5, 7]
};

// Economy fields read in main.js: fareBase, farePerUnit, cloakBase, cloakPerStar, repairPerHull, bribeCost.
// minimap.js also reads cloakBase/cloakPerStar/bribeCost. killPayout/jackPayout wired in main.js combat/hijack rewards.
export const ECONOMY = {
  fareBase: 42,
  farePerUnit: 0.38,
  cloakBase: 70,
  cloakPerStar: 55,
  repairFlat: 50,
  repairPerHull: 2.25,
  bribeCost: 115,
  ammoCost: 48,
  armorCost: 95,
  bribeCostPerStar: 115,
  killPayout: [35, 72],
  jackPayout: 48
};

// main.js reads cooldownSec; ensureGigOffers() currently caps at 4 offers (maxOffered aligned).
export const GIG_BOARD = {
  maxActive: 1,
  maxOffered: 4,
  refreshCooldown: 10,
  cooldownSec: 55
};

// Election-season canvassing (g10). Orange = Ember Party (order/markets/security,
// future-Republican); Green = Bloom Party (commons/care/blossoms, future-Democrat).
// convincePay lands per flipped voter on top of the gig reward; pityPay is the
// walk-away stipend when the pitch misses. Votes persist in the save tally.
export const CANVASS = {
  sides: {
    orange: { name: 'ORANGE', party: 'Ember Party', candidate: 'Bex Calloway', color: '#fb923c', pitch: 'order, markets and a strong Grid' },
    green: { name: 'GREEN', party: 'Bloom Party', candidate: 'Sable Okafor', color: '#4ade80', pitch: 'commons, care and blooming streets' },
  },
  convincePay: 90,
  pityPay: 20,
};

export const getRampHeight = () => 0;

// Ramp-Truck Mobile Jump Routes
export const RAMP_TRUCK_ROUTES = [
  {
    id: 'rt-mall',
    name: 'Constitution Stunt Hauler',
    speed: 14,
    waypoints: [
      { x: -640, z: 152 }, { x: 640, z: 152 }, { x: 640, z: -152 }, { x: -640, z: -152 }
    ]
  },
  {
    id: 'rt-kstreet',
    name: 'K-Street Express Hauler',
    speed: 16,
    waypoints: [
      { x: -712, z: 472 }, { x: 784, z: 472 }, { x: 784, z: 704 }, { x: -712, z: 704 }
    ]
  },
  {
    id: 'rt-potomac',
    name: 'Potomac Bridge Runner',
    speed: 15,
    waypoints: [
      { x: -472, z: -776 }, { x: 496, z: -776 }, { x: 496, z: 152 }, { x: -472, z: 152 }
    ]
  }
];

// Collectible Lore Shards (2847 Neo-DC Worldbuilding)
export const LORE_SHARDS = [
  { id: 'shard-01', title: '2026 Envoy Charter', x: -56, z: 120, text: 'Declassified 2026 memo: the Diplomatic Envoy was granted blanket traffic-and-ballistic immunity across DC.' },
  { id: 'shard-02', title: 'Exodus Flight 420 Log', x: 632, z: -560, text: 'LuckyStarShip420 departed Pad 420 on 4/20/2420 with 4,200 colonists bound for Tau Ceti.' },
  { id: 'shard-03', title: 'Tidal Bio-Dome Blueprint', x: -184, z: -328, text: 'Eternal sakura mist is sustained by fusion-warmed Potomac water pumped beneath the Jefferson Bio-Rotunda.' },
  { id: 'shard-04', title: 'K-Street Arcology Memo', x: 240, z: 540, text: 'After the 2310 Sea-Level Compact, lobbyists moved vertically into 90-story neon arcologies.' },
  { id: 'shard-05', title: 'Neo-Pentagon Blackbox', x: -488, z: -620, text: 'South Bank defense grids still ping orbital relays every 4.2 seconds, waiting for Earth-Fleet return.' },
  { id: 'shard-06', title: 'Georgetown Canal Ledger', x: -712, z: 240, text: 'Smugglers use the heated Georgetown Holo-Canal to float EMP-shielded crates past Metro-Sec scanners.' },
  { id: 'shard-07', title: 'Capitol Treaty Amendment', x: 560, z: 0, text: 'Article 847: Any Envoy operating within the District may requisition civilian or federal craft at will.' },
  { id: 'shard-08', title: 'Reflecting Pool Fusion', x: -272, z: 0, text: 'The Reflecting Pool acts as a low-albedo thermal sink for the National Mall eco-canopy.' }
];

// 10-mission future-crime saga + 2 side gigs (4x Scale coordinates).
// Each story mission is a multi-step chain: hit, heat, payoff. Voice lines live in voices.js.
export const MISSIONS = [
  {
    id: 'm1', title: '01 · Diplomatic Immunity', type: 'story', giver: 'Chief of Staff',
    brief: 'Steal a Cyber-Cruiser from K Street, ghost the heat, deliver to the White House Citadel.',
    objectiveText: 'Hijack a vehicle and reach the White House Citadel.',
    reward: 350, wantedDelta: 15,
    steps: [
      { type: 'drive', x: 184, z: 472, radius: 18, prompt: 'Jack a Cyber-Cruiser on K Street', requireVehicle: 'any' },
      { type: 'lose_wanted', x: -40, z: 152, radius: 22, prompt: 'Ghost the Metro-Sec heat', requireVehicle: 'none' },
      { type: 'drive', x: -40, z: 312, radius: 30, prompt: 'Deliver to the White House Citadel', requireVehicle: 'any', wantedOnComplete: 1 },
    ],
  },
  {
    id: 'm2', title: '02 · Senate Subpoena', type: 'story', giver: 'Senator Vance',
    brief: 'Bury the lobbyist convoy at Dupont Circle before it reaches Union Station.',
    objectiveText: 'Hit both convoy stops, then vanish.',
    reward: 500, wantedDelta: 22,
    steps: [
      { type: 'reach', x: -224, z: 704, radius: 26, prompt: 'Ambush the convoy at Dupont Circle', requireVehicle: 'none', wantedOnComplete: 2 },
      { type: 'reach', x: 320, z: 560, radius: 22, prompt: 'Intercept the runner near Union approach', requireVehicle: 'none' },
      { type: 'lose_wanted', x: 96, z: 420, radius: 22, prompt: 'Lose the Senate heat', requireVehicle: 'none' },
    ],
  },
  {
    id: 'm3', title: '03 · Tidal Extraction', type: 'story', giver: 'Bio-Dome Curator',
    brief: 'Take back the Cherry-Blossom Genome core from the Jefferson Bio-Rotunda.',
    objectiveText: 'Breach the Bio-Rotunda and exfiltrate with the core.',
    reward: 700, wantedDelta: 25,
    steps: [
      { type: 'reach', x: -184, z: -388, radius: 24, prompt: 'Breach the Jefferson Bio-Rotunda', requireVehicle: 'none', wantedOnComplete: 2 },
      { type: 'reach', x: -46, z: -168, radius: 20, prompt: 'Exfiltrate through the Tidal Basin', requireVehicle: 'none' },
      { type: 'lose_wanted', x: -120, z: 40, radius: 22, prompt: 'Go dark in the Mall canopy', requireVehicle: 'none' },
    ],
  },
  {
    id: 'm4', title: '04 · Pentagon Blackout', type: 'story', giver: 'Director Kael',
    brief: 'South Bank Neo-Pentagon went dark. Four rogue guns. Lights out.',
    objectiveText: 'Storm the Pentagon courtyard and escape.',
    reward: 1100, wantedDelta: 35,
    steps: [
      { type: 'reach', x: -488, z: -660, radius: 28, prompt: 'Breach the Neo-Pentagon gate', requireVehicle: 'none', wantedOnComplete: 3 },
      { type: 'clear', x: -220, z: -560, radius: 28, killCount: 4, prompt: 'Clear the courtyard squad (0/4)', requireVehicle: 'none' },
      { type: 'drive', x: -80, z: -420, radius: 22, prompt: 'Escape in any vehicle', requireVehicle: 'any' },
      { type: 'lose_wanted', x: 40, z: -240, radius: 24, prompt: 'Drop the military heat', requireVehicle: 'none' },
    ],
  },
  {
    id: 'm5', title: '05 · Exodus Launchpad Heist', type: 'story', giver: 'Orbital Syndicate',
    brief: 'Crack the cryo-fuel manifest at LuckyStarShip420 Pad.',
    objectiveText: 'Hit the pad, crack the manifest, run the perimeter.',
    reward: 1600, wantedDelta: 40,
    steps: [
      { type: 'drive', x: 632, z: -640, radius: 30, prompt: 'Storm Pad 420 security', requireVehicle: 'any', wantedOnComplete: 3 },
      { type: 'reach', x: 520, z: -560, radius: 22, prompt: 'Crack the fuel manifest', requireVehicle: 'none' },
      { type: 'lose_wanted', x: 320, z: -420, radius: 24, prompt: 'Outrun the orbital lockdown', requireVehicle: 'none' },
    ],
  },
  {
    id: 'm6', title: '06 · Neon Rain Requiem', type: 'story', giver: 'Georgetown Fixer',
    brief: 'A K-Street snitch runs with your bounty. Chase him through the neon rain.',
    objectiveText: 'Run down the snitch, then disappear.',
    reward: 900, wantedDelta: 28,
    steps: [
      { type: 'drive', x: 144, z: 592, radius: 22, prompt: 'Chase the snitch down K Street', requireVehicle: 'any', wantedOnComplete: 2 },
      { type: 'reach', x: -32, z: 512, radius: 20, prompt: 'Cut him off at the metro totem', requireVehicle: 'none' },
      { type: 'lose_wanted', x: -200, z: 420, radius: 22, prompt: 'Vanish into the canal quarter', requireVehicle: 'none' },
    ],
  },
  {
    id: 'm7', title: '07 · Ghost Convoy GP', type: 'story', giver: 'Orbital Syndicate',
    brief: 'Potomac street circuit. Beat the drone pacers gate by gate.',
    objectiveText: 'Win the Ghost Convoy Grand Prix.',
    reward: 1200, wantedDelta: 20, timeLimit: 240,
    steps: [
      { type: 'race_start', x: 60, z: -40, radius: 13, prompt: 'Line up on the Potomac grid', requireVehicle: 'ground' },
      { type: 'checkpoint', x: 220, z: -120, radius: 13, prompt: 'Gate 2 · riverside sweeper', requireVehicle: 'ground' },
      { type: 'checkpoint', x: -140, z: -180, radius: 13, prompt: 'Final gate · blossom straight', requireVehicle: 'ground' },
    ],
  },
  {
    id: 'm8', title: '08 · Undercity Uprising', type: 'story', giver: 'Bio-Dome Curator',
    brief: 'Three barricades, three warlords. Break the Undercity siege.',
    objectiveText: 'Break all three barricades.',
    reward: 1400, wantedDelta: 32,
    steps: [
      { type: 'clear', x: -552, z: 296, radius: 30, killCount: 3, prompt: 'Break barricade 1 · Georgetown depth (0/3)', requireVehicle: 'none', wantedOnComplete: 2 },
      { type: 'clear', x: -664, z: 512, radius: 30, killCount: 3, prompt: 'Break barricade 2 · canal warrens (0/3)', requireVehicle: 'none' },
      { type: 'clear', x: -408, z: 192, radius: 30, killCount: 3, prompt: 'Break barricade 3 · executive underpass (0/3)', requireVehicle: 'none' },
      { type: 'lose_wanted', x: -200, z: 120, radius: 24, prompt: 'Scatter before the crackdown', requireVehicle: 'none' },
    ],
  },
  {
    id: 'm9', title: '09 · Precinct Storm', type: 'story', giver: 'Director Kael',
    brief: 'Precinct 9 holds our people. Storm the lockup, then ghost.',
    objectiveText: 'Storm Precinct 9 and lose the heat.',
    reward: 1700, wantedDelta: 38,
    steps: [
      { type: 'clear', x: 336, z: 272, radius: 30, killCount: 5, prompt: 'Storm Precinct 9 lockup (0/5)', requireVehicle: 'none', wantedOnComplete: 4 },
      { type: 'drive', x: 544, z: 376, radius: 24, prompt: 'Exfiltrate the freed crew', requireVehicle: 'any' },
      { type: 'lose_wanted', x: 240, z: 120, radius: 26, prompt: 'Ghost a 4-star manhunt', requireVehicle: 'none' },
    ],
  },
  {
    id: 'm10', title: '10 · Orbital Reckoning', type: 'story', giver: 'Orbital Syndicate',
    brief: 'The traitor, the vault, the shuttle. End it at Pad 420 before liftoff.',
    objectiveText: 'Finish the reckoning at Pad 420.',
    reward: 2500, wantedDelta: 45, timeLimit: 360,
    steps: [
      { type: 'drive', x: 632, z: -640, radius: 30, prompt: 'Return to Pad 420 — loud', requireVehicle: 'any', wantedOnComplete: 3 },
      { type: 'reach', x: 420, z: -520, radius: 24, prompt: 'Crack the orbital vault', requireVehicle: 'none' },
      { type: 'clear', x: 240, z: -420, radius: 28, killCount: 4, prompt: 'Stop the traitor — clear the shuttle pad (0/4)', requireVehicle: 'none' },
      { type: 'lose_wanted', x: 0, z: -200, radius: 26, prompt: 'Disappear — become legend', requireVehicle: 'none' },
    ],
  },
  {
    id: 'g1', title: 'Canal Contraband', type: 'gig', giver: 'Georgetown Fixer',
    brief: 'Rival smugglers hijacked your canal run. Reclaim the stash, dump the goods upriver, and ghost Metro-Sec.',
    objectiveText: 'Reclaim the stash, move the contraband, lose the heat.',
    reward: 380, wantedDelta: 14,
    steps: [
      { type: 'reach', x: -680, z: 264, radius: 24, prompt: 'Reclaim the canal stash from the rival crew', requireVehicle: 'none', wantedOnComplete: 1 },
      { type: 'reach', x: -752, z: 392, radius: 22, prompt: 'Dump the EMP crates at the upstream dead-drop', requireVehicle: 'none' },
      { type: 'lose_wanted', x: -648, z: 536, radius: 26, prompt: 'Vanish into the Georgetown loft district', requireVehicle: 'none' },
    ],
  },
  {
    id: 'g2', title: 'Mag-Rail Hijack', type: 'gig', giver: 'Union Tech Broker',
    brief: 'An armored mag-rail courier is unloading at Union Station. Snatch the manifest, burn across the 14th Street bridge, and drop the heat.',
    objectiveText: 'Snatch the courier, escape with wheels, lose pursuit.',
    reward: 520, wantedDelta: 20,
    steps: [
      { type: 'reach', x: 704, z: 404, radius: 24, prompt: 'Snatch the armored courier at Union Station', requireVehicle: 'none', wantedOnComplete: 2 },
      { type: 'drive', x: 88, z: 152, radius: 22, prompt: 'Escape across the 14th Street mag-bridge', requireVehicle: 'any' },
      { type: 'lose_wanted', x: 192, z: 312, radius: 24, prompt: 'Lose Metro-Sec in the Metro Center warrens', requireVehicle: 'none' },
    ],
  },
  {
    id: 'g3', title: 'Scoop Chaser: Paparazzi', type: 'gig', giver: 'Shutterbugz Feed',
    brief: 'Orbital heiress Vex Moreau lands at Union Tech Market at dusk. Beat the rival drones to the red carpet, tail her entourage to the afterparty, then vanish before her bodyguards make you the story.',
    objectiveText: 'Get the photos, dodge the entourage, sell the scoop.',
    reward: 600, wantedDelta: 18, timeLimit: 360,
    steps: [
      { type: 'photo', x: 704, z: 300, radius: 22, prompt: 'Crash the red carpet — AIM & FIRE to snap the scoop', requireVehicle: 'none', timeLimit: 120 },
      { type: 'drive', x: 544, z: 376, radius: 24, prompt: 'Tail the entourage to the afterparty — keep your distance', requireVehicle: 'any' },
      { type: 'lose_wanted', x: 320, z: 240, radius: 22, prompt: 'Lose the angry bodyguards and sell the scoop', requireVehicle: 'none' },
    ],
  },
  {
    id: 'g4', title: 'V-VIP Escort: Bodyguard', type: 'gig', giver: 'K-Street Concierge',
    brief: 'A nervous envoy courier needs a shadow from the K-Street arcology to the White House Citadel. Ride shotgun, draw the heat, and deliver them breathing.',
    objectiveText: 'Meet the client, escort them downtown, shake pursuit.',
    reward: 750, wantedDelta: 25,
    steps: [
      { type: 'reach', x: 184, z: 472, radius: 18, prompt: 'Meet the client on K Street', requireVehicle: 'none' },
      { type: 'channel', x: -68, z: 280, radius: 26, channelTime: 8, prompt: 'Hold cover at the Citadel gate while the client clears security', requireVehicle: 'any', wantedOnComplete: 3 },
      { type: 'lose_wanted', x: 40, z: 180, radius: 24, prompt: 'Shake the tail and close the contract', requireVehicle: 'none' },
    ],
  },
  {
    id: 'g5', title: 'Surge Shift: Rideshare', type: 'gig', giver: 'ZoomPool Dispatch',
    brief: 'Surge pricing is spiking across Neo-DC. Chain three fares — Union Tech Market, the Georgetown Canal Pier, and Pad 420 — before the surge dies. Any wheels work; ratings matter.',
    objectiveText: 'Chain three surge fares before the timer runs out.',
    reward: 800, wantedDelta: 8, timeLimit: 420,
    steps: [
      { type: 'drive', x: 96, z: 42, radius: 20, prompt: 'Fare 1: pickup at Union Tech Market', requireVehicle: 'any', timeLimit: 140 },
      { type: 'drive', x: -146, z: 78, radius: 20, prompt: 'Fare 2: Georgetown Canal Pier — five stars or else', requireVehicle: 'any', timeLimit: 140 },
      { type: 'drive', x: 632, z: -668, radius: 28, prompt: 'Fare 3: LuckyStarShip420 Pad — the big tip', requireVehicle: 'any', timeLimit: 140 },
    ],
  },
  {
    id: 'g6', title: 'Neon Eats Blitz: Delivery', type: 'gig', giver: 'Neon Eats App',
    brief: 'Three piping-hot orders, one dying timer. Grab the bags at the K-Street ghost kitchen, then thread the White House South Gate and the Neo-Capitol Plaza before the noodles go cold.',
    objectiveText: 'Grab the bags, nail every drop before the food dies.',
    reward: 650, wantedDelta: 8, timeLimit: 360,
    steps: [
      { type: 'reach', x: 22, z: 118, radius: 18, prompt: 'Grab the order bags at the K-Street ghost kitchen', requireVehicle: 'none', timeLimit: 90 },
      { type: 'drive', x: -17, z: 42, radius: 20, prompt: 'Drop 1: White House South Gate — still steaming', requireVehicle: 'any', timeLimit: 130 },
      { type: 'drive', x: 124, z: 16, radius: 20, prompt: 'Drop 2: Neo-Capitol Plaza — beat the cold timer', requireVehicle: 'any', timeLimit: 130 },
    ],
  },
  {
    id: 'g7', title: 'Auxiliary Patrol: Cop', type: 'gig', giver: 'Director Kael',
    brief: 'Metro-Sec is short-staffed and deputizing anyone with a pulse. Walk the South Bank beat, check the Precinct 9 lockup, salute the Capitol Dome, then go off duty clean.',
    objectiveText: 'Walk the beat: three checkpoints, then clock out.',
    reward: 1000, wantedDelta: 12,
    steps: [
      { type: 'clear', x: -488, z: -660, radius: 28, killCount: 2, prompt: 'Beat 1: secure South Bank Neo-Pentagon (0/2)', requireVehicle: 'none' },
      { type: 'clear', x: 336, z: 272, radius: 26, killCount: 2, prompt: 'Beat 2: lock down Precinct 9 (0/2)', requireVehicle: 'none' },
      { type: 'reach', x: 124, z: 16, radius: 22, prompt: 'Beat 3: salute the Neo-Capitol Plaza', requireVehicle: 'none' },
      { type: 'lose_wanted', x: 0, z: -120, radius: 24, prompt: 'Clock out — go home clean', requireVehicle: 'none' },
    ],
  },
  {
    id: 'g8', title: 'Blaze Response: Firefighter', type: 'gig', giver: 'Station 47 Chief',
    brief: 'Ion storms have set the canal quarter and the south bank ablaze. Run Station 47\u2019s borrowed engine to all three fires before they spread. Sirens optional, speed mandatory.',
    objectiveText: 'Hit all three fires before they spread.',
    reward: 950, wantedDelta: 10, timeLimit: 360,
    steps: [
      { type: 'channel', x: -664, z: 512, radius: 26, channelTime: 6, prompt: 'Fire 1: canal warrens — hold the hose on the blaze', requireVehicle: 'any', timeLimit: 120 },
      { type: 'channel', x: -220, z: -560, radius: 24, channelTime: 7, prompt: 'Fire 2: courtyard blaze — vent the block on foot', requireVehicle: 'none', timeLimit: 120 },
      { type: 'channel', x: 240, z: -420, radius: 26, channelTime: 6, prompt: 'Fire 3: arcology canyon — drown the vault row', requireVehicle: 'any', timeLimit: 120 },
    ],
  },
  {
    id: 'g9', title: 'Trauma Team: Medic', type: 'gig', giver: 'Trauma Team Dispatcher',
    brief: 'Two crash victims, one golden hour. Stabilize the cyclist at the Lincoln Cyber-Memorial, then burn rubber to the Tidal Basin clinic with the second patient flatlining in the back.',
    objectiveText: 'Stabilize on scene, then outrun the flatline.',
    reward: 900, wantedDelta: 10, timeLimit: 360,
    steps: [
      { type: 'channel', x: -124, z: 14, radius: 20, channelTime: 5, prompt: 'Stabilize the cyclist — hold the trauma seal', requireVehicle: 'none', timeLimit: 120 },
      { type: 'channel', x: -46, z: -42, radius: 22, channelTime: 4, prompt: 'Deliver to Tidal Basin clinic — keep them breathing', requireVehicle: 'any', wantedOnComplete: 1, timeLimit: 150 },
      { type: 'lose_wanted', x: -120, z: 120, radius: 22, prompt: 'Slip the traffic citations and file the report', requireVehicle: 'none' },
    ],
  },
  {
    id: 'g10', title: 'Ground Game: Canvasser', type: 'gig', giver: 'Civic Action PAC (anonymous)',
    brief: 'Election season: ORANGE vs GREEN, and the trailing side pays cash for doors. Talk voters down in three precincts — YES touts your side\'s plan, NO smears the rival. Hopeful voters want promises, angry voters want a target. Flipped votes pay a bonus on top of the gig.',
    objectiveText: 'Canvass 3 precincts: convince 2 voters in each.',
    reward: 550, wantedDelta: 6,
    steps: [
      { type: 'canvass', x: 0, z: 120, radius: 26, need: 2, prompt: 'Precinct 1: National Mall — convince 2 voters (0/2)', requireVehicle: 'none' },
      { type: 'canvass', x: 184, z: 472, radius: 24, need: 2, prompt: 'Precinct 2: K Street — convince 2 voters (0/2)', requireVehicle: 'none' },
      { type: 'canvass', x: -46, z: -42, radius: 24, need: 2, prompt: 'Precinct 3: Tidal Basin — convince 2 voters (0/2)', requireVehicle: 'none' },
    ],
  }
];

// Current mission flow is step-based. Keep older single-target mission data
// playable by converting its legacy target fields into a single objective.
for (const mission of MISSIONS) {
  if (Array.isArray(mission.steps) && mission.steps.length > 0) continue;
  const x = Number.isFinite(mission.targetX) ? mission.targetX : mission.startX;
  const z = Number.isFinite(mission.targetZ) ? mission.targetZ : mission.startZ;
  if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
  mission.steps = [{
    type: mission.requiresVehicle ? 'drive' : 'reach',
    x,
    z,
    radius: Number.isFinite(mission.radius) ? mission.radius : 14,
    prompt: mission.objectiveText || mission.brief || mission.title,
    requireVehicle: mission.requiresVehicle ? 'any' : 'none'
  }];
}

// Career ladder: every gig (g1-g10) is a profession with 4 XP ranks.
// Replaying gigs earns XP (60 + 20 per step); higher ranks multiply gig pay.
// Per-gig XP on complete: 60 + 20 * steps.length (main.js). Four ranks per CAREERS entry.
export const CAREER_XP_RANKS = [
  { at: 0, mult: 1 },
  { at: 140, mult: 1.25 },
  { at: 380, mult: 1.5 },
  { at: 760, mult: 2 },
];
export const CAREERS = [
  { id: 'g1', profession: 'SMUGGLER', ranks: ['DECKHAND', 'CANAL RUNNER', 'CONTRABAND KING', 'GHOST OF THE CANAL'] },
  { id: 'g2', profession: 'REPO AGENT', ranks: ['PAPER PUSHER', 'LICENSED REPO', 'ASSET REAPER', 'GHOST REPOSSESSOR'] },
  { id: 'g3', profession: 'PAPARAZZI', ranks: ['LENS NOOB', 'SCOOP HOUND', 'FRONT-PAGE FIXTURE', 'MOST WANTED LENS'] },
  { id: 'g4', profession: 'BODYGUARD', ranks: ['DOORSTOP', 'LICENSED SHADOW', 'V-VIP SHIELD', 'UNTOUCHABLE'] },
  { id: 'g5', profession: 'RIDESHARE DRIVER', ranks: ['ROOKIE FARE', 'SURGE CHASER', 'FIVE-STAR ICON', 'KING OF THE CURB'] },
  { id: 'g6', profession: 'DELIVERY RIDER', ranks: ['COLD BAGGER', 'HOT HANDLER', 'NEON DASHER', 'FLAVOR GHOST'] },
  { id: 'g7', profession: 'AUXILIARY COP', ranks: ['CADET', 'BEAT WALKER', 'PRECINCT PILLAR', 'BADGE OF LEGENDS'] },
  { id: 'g8', profession: 'FIREFIGHTER', ranks: ['BUCKET HAND', 'HOSE JOCKEY', 'BLAZE TAMER', 'PHOENIX OF STATION 47'] },
  { id: 'g9', profession: 'COMBAT MEDIC', ranks: ['INTERN', 'FIELD STITCHER', 'TRAUMA ANGEL', 'LIFEBRINGER'] },
  { id: 'g10', profession: 'CANVASSER', ranks: ['CLIPBOARD ROOKIE', 'DOOR KNOCKER', 'WARD HEELER', 'KINGMAKER'] },
];

// Verified non-overlapping city blocks tagged with 2847 biomes (4x Scale)
export const BUILDING_ZONES = [
  // K Street Arcology & Dupont Circle (North of K St, Z: 512..664)
  { id: 'K-W1', biome: 'neon_arcology', x0: -408, x1: -272, z0: 512, z1: 648, style: 'skyscraper', count: 5, minH: 36, maxH: 78 },
  { id: 'K-C1-S', biome: 'neon_arcology', x0: -32, x1: 48, z0: 512, z1: 552, style: 'skyscraper', count: 3, minH: 42, maxH: 88 },
  { id: 'K-C-N', biome: 'neon_arcology', x0: 384, x1: 456, z0: 744, z1: 784, style: 'skyscraper', count: 3, minH: 32, maxH: 64 },
  { id: 'K-E1', biome: 'neon_arcology', x0: 144, x1: 240, z0: 592, z1: 664, style: 'skyscraper', count: 4, minH: 38, maxH: 76 },
  { id: 'K-E2', biome: 'neon_arcology', x0: 336, x1: 448, z0: 512, z1: 664, style: 'skyscraper', count: 4, minH: 34, maxH: 68 },
  { id: 'K-NE', biome: 'magrail_hub', x0: 544, x1: 736, z0: 512, z1: 664, style: 'tech', count: 5, minH: 28, maxH: 56 },

  // North Rim (clear of U St 816, Mass/Conn/RI diagonals & circles)
  { id: 'NR-W1', biome: 'canal_quarter', x0: -856, x1: -752, z0: 744, z1: 824, style: 'georgetown', count: 4, minH: 18, maxH: 32 },
  { id: 'NR-E', biome: 'neon_arcology', x0: 544, x1: 736, z0: 744, z1: 784, style: 'tech', count: 4, minH: 26, maxH: 48 },

  // Executive, Foggy Bottom, Downtown & Union Tech District (Z: 192..432)
  { id: 'EX-W', biome: 'executive_citadel', x0: -416, x1: -304, z0: 192, z1: 288, style: 'federal', count: 4, minH: 20, maxH: 36 },
  { id: 'EX-E', biome: 'executive_citadel', x0: 144, x1: 248, z0: 256, z1: 432, style: 'federal', count: 4, minH: 22, maxH: 40 },
  { id: 'UN-S', biome: 'magrail_hub', x0: 336, x1: 448, z0: 192, z1: 272, style: 'tech', count: 4, minH: 22, maxH: 42 },
  { id: 'UN-E-N', biome: 'magrail_hub', x0: 544, x1: 736, z0: 376, z1: 432, style: 'tech', count: 4, minH: 22, maxH: 40 },

  // Georgetown Canal Quarter (West of Arlington Way, Z: 192..664)
  { id: 'GT-N', biome: 'canal_quarter', x0: -856, x1: -752, z0: 512, z1: 664, style: 'georgetown', count: 5, minH: 14, maxH: 28 },
  { id: 'GT-S-W', biome: 'canal_quarter', x0: -664, x1: -624, z0: 192, z1: 232, style: 'georgetown', count: 2, minH: 12, maxH: 20 },
  { id: 'GT-S-E', biome: 'canal_quarter', x0: -552, x1: -512, z0: 192, z1: 232, style: 'georgetown', count: 2, minH: 12, maxH: 20 },
  { id: 'GT-W-S', biome: 'canal_quarter', x0: -856, x1: -752, z0: 192, z1: 232, style: 'georgetown', count: 3, minH: 12, maxH: 22 },
  { id: 'GT-W-M', biome: 'canal_quarter', x0: -856, x1: -752, z0: 296, z1: 432, style: 'georgetown', count: 4, minH: 14, maxH: 24 },
  { id: 'GT-W-N', biome: 'canal_quarter', x0: -664, x1: -544, z0: 296, z1: 416, style: 'georgetown', count: 4, minH: 14, maxH: 26 },

  // Southeast Federal, Navy Yard & Spaceport Support (Z: -384..-192)
  { id: 'SE-1', biome: 'blossom_biodome', x0: 136, x1: 240, z0: -384, z1: -304, style: 'federal', count: 3, minH: 16, maxH: 28 },
  { id: 'SE-2', biome: 'orbital_industrial', x0: 336, x1: 448, z0: -304, z1: -192, style: 'tech', count: 4, minH: 18, maxH: 34 },
  { id: 'SE-3-S', biome: 'capitol_marble', x0: 544, x1: 656, z0: -296, z1: -232, style: 'tech', count: 3, minH: 18, maxH: 32 },

  // South Bank & Pad 420 Support (Z: -736..-600)
  { id: 'SB-W', biome: 'fortified_defense', x0: -664, x1: -512, z0: -736, z1: -600, style: 'tech', count: 4, minH: 16, maxH: 30 },
  { id: 'SB-E1', biome: 'orbital_industrial', x0: 136, x1: 248, z0: -736, z1: -600, style: 'industrial', count: 3, minH: 16, maxH: 28 },
  { id: 'SB-E2', biome: 'orbital_industrial', x0: 336, x1: 448, z0: -736, z1: -600, style: 'industrial', count: 3, minH: 14, maxH: 26 },

  // Density fill — previously empty L'Enfant blocks (keep clear of diagonals / circles / water)
  { id: 'DT-W', biome: 'magrail_hub', x0: 144, x1: 248, z0: 336, z1: 432, style: 'tech', count: 4, minH: 24, maxH: 48 },
  { id: 'DT-C', biome: 'magrail_hub', x0: 336, x1: 448, z0: 336, z1: 432, style: 'skyscraper', count: 4, minH: 28, maxH: 56 },
  { id: 'FB-C', biome: 'executive_citadel', x0: -416, x1: -304, z0: 336, z1: 432, style: 'federal', count: 4, minH: 18, maxH: 34 },
  { id: 'CAP-N', biome: 'capitol_marble', x0: 544, x1: 656, z0: 64, z1: 144, style: 'federal', count: 3, minH: 16, maxH: 30 },
  { id: 'CAP-S', biome: 'capitol_marble', x0: 544, x1: 656, z0: -144, z1: -64, style: 'federal', count: 3, minH: 16, maxH: 28 },
  { id: 'CAP-E', biome: 'capitol_marble', x0: 784, x1: 856, z0: -64, z1: 64, style: 'federal', count: 3, minH: 18, maxH: 32 },
  { id: 'DUP-W', biome: 'neon_arcology', x0: -408, x1: -272, z0: 744, z1: 824, style: 'skyscraper', count: 4, minH: 30, maxH: 64 },
  { id: 'DUP-E', biome: 'neon_arcology', x0: 144, x1: 272, z0: 744, z1: 824, style: 'skyscraper', count: 4, minH: 32, maxH: 68 },
  { id: 'K-MID', biome: 'neon_arcology', x0: -208, x1: -80, z0: 592, z1: 664, style: 'skyscraper', count: 4, minH: 36, maxH: 72 },
  { id: 'GT-CANAL', biome: 'canal_quarter', x0: -664, x1: -544, z0: 512, z1: 664, style: 'georgetown', count: 5, minH: 12, maxH: 24 },
  { id: 'NY-W', biome: 'orbital_industrial', x0: 240, x1: 336, z0: -384, z1: -280, style: 'industrial', count: 3, minH: 14, maxH: 26 },
  { id: 'NY-E', biome: 'orbital_industrial', x0: 544, x1: 656, z0: -384, z1: -280, style: 'industrial', count: 3, minH: 16, maxH: 28 },
  { id: 'PAD-N', biome: 'orbital_industrial', x0: 544, x1: 720, z0: -600, z1: -512, style: 'industrial', count: 4, minH: 14, maxH: 30 },
  { id: 'PEN-E', biome: 'fortified_defense', x0: -208, x1: -112, z0: -736, z1: -600, style: 'tech', count: 3, minH: 14, maxH: 26 }
];
