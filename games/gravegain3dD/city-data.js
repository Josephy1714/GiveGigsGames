// GraveGain 3dD: Earth Criminal Simulator (2847) — Neo-Washington, D.C. World Blueprint (4x Massive Scale)
// Coordinate system: X = West(-) to East(+), Z = South(-) to North(+), Y = Up(+)

export const CITY_SEED = 0;
export const WORLD_BOUNDS = { minX: -920, maxX: 920, minZ: -860, maxZ: 860 };

// Unified 2847 Districts & Biomes (Authentic DC Layout at 4x Scale)
export const DISTRICTS = [
  {
    id: 'mall', name: 'NATIONAL MALL', sub: '2847 Eco-Monument Corridor',
    biome: 'eco_mall',
    x0: -700, x1: 496, z0: -150, z1: 150,
    minX: -700, maxX: 496, minZ: -150, maxZ: 150,
    accentColor: '#38bdf8', groundColor: '#123826', fogTint: [0.06, 0.14, 0.18], weatherBias: 'clear_pollen'
  },
  {
    id: 'capitol', name: 'CAPITOL HILL', sub: 'Neo-Federal Spire & Senate',
    biome: 'capitol_marble',
    x0: 496, x1: 920, z0: -224, z1: 224,
    minX: 496, maxX: 920, minZ: -224, maxZ: 224,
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
    x0: -472, x1: 88, z0: 472, z1: 860,
    minX: -472, maxX: 88, minZ: 472, maxZ: 860,
    accentColor: '#c084fc', groundColor: '#111626', fogTint: [0.14, 0.08, 0.22], weatherBias: 'neon_rain'
  },
  {
    id: 'kstreet', name: 'K STREET ARCOLOGY', sub: 'Neon Corporate Megastructures',
    biome: 'neon_arcology',
    x0: 88, x1: 920, z0: 472, z1: 860,
    minX: 88, maxX: 920, minZ: 472, maxZ: 860,
    accentColor: '#e879f9', groundColor: '#0e1320', fogTint: [0.14, 0.08, 0.22], weatherBias: 'neon_rain'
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
export const REFLECTING_POOL = { x0: -432, x1: -112, z0: -22, z1: 22 };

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
  mkRoad('14th_st', '14th Street Mag-Bridge', 'bridge', 88, -776, 88, 816, 16, 4, [-516, -412]),
  mkRoad('7th_st', '7th Street Causeway', 'bridge', 288, -776, 288, 816, 14, 2, [-496, -400]),
  mkRoad('capitol_st', 'Capitol Plaza Sky-Bridge', 'bridge', 496, -776, 496, 816, 16, 4, [-464, -368]),
  mkRoad('2nd_ne', '2nd Street NE Bridge', 'bridge', 784, -776, 784, 816, 14, 2, [-376, -280]),

  // L'Enfant Diagonal Avenues
  mkRoad('pa_nw_1', 'Pennsylvania Ave NW', 'diagonal', -712, 704, -472, 472, 14, 4),
  mkRoad('pa_nw_2', 'Pennsylvania Ave NW', 'diagonal', -472, 472, -224, 312, 14, 4),
  mkRoad('pa_nw_3', 'Pennsylvania Ave NW', 'diagonal', -224, 312, -224, 152, 14, 4),
  mkRoad('pa_nw_4', 'Pennsylvania Ave NW', 'diagonal', 88, 224, 288, 152, 14, 4),
  mkRoad('pa_nw_5', 'Pennsylvania Ave NW', 'diagonal', 288, 152, 496, 72, 14, 4),
  mkRoad('pa_se_1', 'Pennsylvania Ave SE', 'diagonal', 496, -152, 784, -232, 14, 2),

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
  { id: 'pentagon', name: 'Neo-Pentagon', x: -304, z: -672, icon: '⬠', color: '#f97316', plaque: 'Restricted 2847 Defense Sector guarding South Bank deep-space lidar arrays.' },
  { id: 'launchpad', name: 'LuckyStarShip420 Pad', x: 632, z: -668, icon: '🚀', color: '#22d3ee', plaque: 'Memorial orbital tether & cryo-gantry honoring the first Exodus launch.' },
  { id: 'airspace', name: 'Smithsonian Holo-Hall', x: 208, z: -80, icon: '✦', color: '#a78bfa', plaque: 'Hard-light aerospace museum suspending 2847 star-cruiser projections.' },
  { id: 'union_station', name: 'Union Station', x: 704, z: 404, icon: '🚉', color: '#fbbf24', plaque: 'Mag-Rail & Holo-Market terminus linking Capitol Hill to Pad 420.' },
  { id: 'supreme_court', name: 'Supreme Court', x: 872, z: 16, icon: '⚖', color: '#e2e8f0', plaque: 'High Arbitration Court of 2847 — where the Envoy Loophole was reluctantly upheld.' },
  { id: 'library_congress', name: 'Library of Congress', x: 872, z: -124, icon: '📚', color: '#fcd34d', plaque: 'Quantum-crystalline archive preserving pre-Exodus Earth history.' },
  { id: 'archives', name: 'National Archives', x: -56, z: 72, icon: '▤', color: '#cbd5e1', plaque: 'Vaulted charter hall housing the 2026 Diplomatic Envoy paperwork.' },
  { id: 'cathedral', name: 'National Cathedral', x: -816, z: 660, icon: '✝', color: '#c4b5fd', plaque: 'Gothic spire above Georgetown Heights, lit by stained-glass holo-rose windows.' },
  { id: 'kennedy_center', name: 'Kennedy Center', x: -344, z: 376, icon: '♫', color: '#fda4af', plaque: 'Potomac-side cultural terrace hosting 2847 Neo-Jazz & Go-Go symphonies.' },
  { id: 'fdr_memorial', name: 'FDR Memorial', x: -336, z: -260, icon: '🪨', color: '#86efac', plaque: 'Granite waterfall promenade along the Tidal Basin.' },
  { id: 'mlk_memorial', name: 'MLK Memorial', x: -32, z: -252, icon: '✊', color: '#fde68a', plaque: 'Stone of Hope monument facing the Tidal Basin Bio-Dome.' }
];

// Safehouses & Personal Garages (fast-travel, heal, save, and store custom vehicles)
export const SAFEHOUSES = [
  { id: 'sh-georgetown', name: 'Georgetown Canal Loft', x: -648, z: 536, district: 'georgetown', cost: 0, unlockedByDefault: true },
  { id: 'sh-tidal', name: 'Tidal Basin Boathouse', x: -184, z: -256, district: 'tidal', cost: 1500, unlockedByDefault: false },
  { id: 'sh-kstreet', name: 'K Street Penthouse', x: 184, z: 592, district: 'kstreet', cost: 3500, unlockedByDefault: false }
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
  { id: 'paint-sakura', name: 'Tidal Blossom', hex: '#f472b6', cost: 300 }
];

// Pay 'n' Cloak garages (drive in to repair, respray, and clear Wanted stars)
export const GARAGES = [
  { id: 'g-georgetown', name: 'Georgetown Holo-Bay', x: -648, z: 536, rotY: 0, services: ['cloak', 'repair'] },
  { id: 'g-union', name: 'Union Tech Respray', x: 392, z: 312, rotY: Math.PI / 2, services: ['cloak', 'repair'] },
  { id: 'g-south', name: 'Anacostia Cloak Garage', x: 392, z: -360, rotY: Math.PI, services: ['cloak', 'repair'] }
];

// Black-Market Gear Kiosks (walk up and press E to buy ammo, armor, medkit)
export const KIOSKS = [
  { id: 'k-kstreet', name: 'K Street Armaments', x: 184, z: 512, services: ['ammo', 'armor', 'bribe'] },
  { id: 'k-georgetown', name: 'Canal Street Surplus', x: -584, z: 200, services: ['ammo', 'armor', 'bribe'] },
  { id: 'k-spaceport', name: 'Exodus Black-Market', x: 448, z: -512, services: ['ammo', 'armor', 'bribe'] }
];

// Slice 1 tuning: wanted progression, economy pricing, and gig-board limits
export const WANTED_TUNING = {
  thresholds: [15, 35, 60, 85, 110],
  decayPerSeg: [6, 4, 2.5, 1.5, 0.8],
  searchTime: [0, 8, 14, 20, 28],
  copBudget: [0, 2, 4, 6, 8]
};

export const ECONOMY = {
  cloakBase: 75,
  cloakPerStar: 60,
  repairFlat: 50,
  ammoCost: 45,
  armorCost: 90,
  bribeCostPerStar: 120,
  killPayout: [35, 70],
  jackPayout: 45
};

export const GIG_BOARD = {
  maxActive: 1,
  maxOffered: 3,
  refreshCooldown: 12
};

export const STUNT_JUMPS = [];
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
  { id: 'shard-05', title: 'Neo-Pentagon Blackbox', x: -304, z: -592, text: 'South Bank defense grids still ping orbital relays every 4.2 seconds, waiting for Earth-Fleet return.' },
  { id: 'shard-06', title: 'Georgetown Canal Ledger', x: -712, z: 240, text: 'Smugglers use the heated Georgetown Holo-Canal to float EMP-shielded crates past Metro-Sec scanners.' },
  { id: 'shard-07', title: 'Capitol Treaty Amendment', x: 560, z: 0, text: 'Article 847: Any Envoy operating within the District may requisition civilian or federal craft at will.' },
  { id: 'shard-08', title: 'Reflecting Pool Fusion', x: -272, z: 0, text: 'The Reflecting Pool acts as a low-albedo thermal sink for the National Mall eco-canopy.' }
];

// Story + Side-Gig Missions (4x Scale coordinates)
export const MISSIONS = [
  {
    id: 'm1',
    title: 'Diplomatic Immunity',
    type: 'story',
    giver: 'Chief of Staff',
    brief: 'Steal a Cyber-Cruiser from K Street and deliver it to the White House Citadel.',
    objectiveText: 'Hijack a vehicle and reach the White House Citadel.',
    requiresVehicle: true,
    startX: 184, startZ: 472,
    targetX: -68, targetZ: 280,
    radius: 20,
    reward: 350,
    wantedDelta: 15
  },
  {
    id: 'm2',
    title: 'Senate Subpoena',
    type: 'story',
    giver: 'Senator Vance',
    brief: 'Neutralize the rogue lobbyist convoy near Dupont Circle before they reach Union Station.',
    objectiveText: 'Eliminate the 2 rogue enforcers at Dupont Circle.',
    targetX: -224, targetZ: 704,
    radius: 26,
    enemies: 2,
    reward: 500,
    wantedDelta: 22
  },
  {
    id: 'm3',
    title: 'Tidal Extraction',
    type: 'story',
    giver: 'Bio-Dome Curator',
    brief: 'Recover the stolen Cherry-Blossom Genome core from the Tidal Basin Bio-Dome.',
    objectiveText: 'Defeat the syndicate guards at the Jefferson Bio-Rotunda.',
    targetX: -184, targetZ: -388,
    radius: 24,
    enemies: 3,
    reward: 700,
    wantedDelta: 25
  },
  {
    id: 'm4',
    title: 'Pentagon Blackout',
    type: 'story',
    giver: 'Director Kael',
    brief: 'Infiltrate South Bank Neo-Pentagon and neutralize the rogue defense squad.',
    objectiveText: 'Eliminate the 4 Neo-Pentagon guards and escape.',
    targetX: -304, targetZ: -640,
    radius: 28,
    enemies: 4,
    reward: 1100,
    wantedDelta: 35
  },
  {
    id: 'm5',
    title: 'Exodus Launchpad Heist',
    type: 'story',
    giver: 'Orbital Syndicate',
    brief: 'Seize the cryo-fuel manifest at LuckyStarShip420 Pad and clear the orbital security team.',
    objectiveText: 'Defeat the 5 Pad 420 security officers.',
    targetX: 632, targetZ: -640,
    radius: 30,
    enemies: 5,
    reward: 1600,
    wantedDelta: 40
  },
  {
    id: 'g1',
    title: 'Canal Contraband',
    type: 'gig',
    giver: 'Georgetown Fixer',
    brief: 'Clear out rival smugglers along the Georgetown Holo-Canal.',
    objectiveText: 'Eliminate 2 rival smugglers at the Georgetown Canal.',
    targetX: -680, targetZ: 264,
    radius: 24,
    enemies: 2,
    reward: 300,
    wantedDelta: 12
  },
  {
    id: 'g2',
    title: 'Mag-Rail Hijack',
    type: 'gig',
    giver: 'Union Tech Broker',
    brief: 'Intercept an armored courier near Union Station.',
    objectiveText: 'Neutralize the 3 Union Station couriers.',
    targetX: 704, targetZ: 404,
    radius: 24,
    enemies: 3,
    reward: 450,
    wantedDelta: 18
  }
];

// Verified non-overlapping city blocks tagged with 2847 biomes (4x Scale)
export const BUILDING_ZONES = [
  // K Street Arcology & Dupont Circle (North of K St, Z: 512..664)
  { id: 'K-W1', biome: 'neon_arcology', x0: -408, x1: -272, z0: 512, z1: 648, style: 'skyscraper', count: 5, minH: 36, maxH: 78 },
  { id: 'K-C1-S', biome: 'neon_arcology', x0: -32, x1: 48, z0: 512, z1: 552, style: 'skyscraper', count: 3, minH: 42, maxH: 88 },
  { id: 'K-C-N', biome: 'neon_arcology', x0: 384, x1: 456, z0: 744, z1: 784, style: 'skyscraper', count: 3, minH: 32, maxH: 64 },
  { id: 'K-E1', biome: 'neon_arcology', x0: 144, x1: 240, z0: 592, z1: 664, style: 'skyscraper', count: 4, minH: 38, maxH: 76 },
  { id: 'K-E2', biome: 'neon_arcology', x0: 336, x1: 448, z0: 512, z1: 664, style: 'skyscraper', count: 4, minH: 34, maxH: 68 },
  { id: 'K-NE', biome: 'neon_arcology', x0: 544, x1: 736, z0: 512, z1: 664, style: 'tech', count: 5, minH: 28, maxH: 56 },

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
  { id: 'SB-E2', biome: 'orbital_industrial', x0: 336, x1: 448, z0: -736, z1: -600, style: 'industrial', count: 3, minH: 14, maxH: 26 }
];
