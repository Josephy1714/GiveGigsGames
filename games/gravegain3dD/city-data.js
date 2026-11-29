// GraveGain 3dD: Earth Criminal Simulator (2847) — Neo-Washington, D.C. World Blueprint
// Coordinate system: X = West(-) to East(+), Z = South(-) to North(+), Y = Up(+)

export const WORLD_BOUNDS = { minX: -230, maxX: 230, minZ: -215, maxZ: 215 };

// Unified 2847 Districts & Biomes
export const DISTRICTS = [
  {
    id: 'mall', name: 'NATIONAL MALL', sub: '2847 Eco-Monument Corridor',
    biome: 'eco_mall',
    x0: -175, x1: 124, z0: -38, z1: 38,
    minX: -175, maxX: 124, minZ: -38, maxZ: 38,
    accentColor: '#38bdf8', groundColor: '#123826', fogTint: [0.06, 0.14, 0.18], weatherBias: 'clear_pollen'
  },
  {
    id: 'capitol', name: 'CAPITOL HILL', sub: 'Neo-Federal Spire & Senate',
    biome: 'capitol_marble',
    x0: 124, x1: 230, z0: -56, z1: 56,
    minX: 124, maxX: 230, minZ: -56, maxZ: 56,
    accentColor: '#fde68a', groundColor: '#1b2636', fogTint: [0.14, 0.14, 0.16], weatherBias: 'solar_haze'
  },
  {
    id: 'executive', name: 'EXECUTIVE QUARTER', sub: 'White House Citadel',
    biome: 'executive_citadel',
    x0: -56, x1: 52, z0: 38, z1: 118,
    minX: -56, maxX: 52, minZ: 38, maxZ: 118,
    accentColor: '#60a5fa', groundColor: '#153a2a', fogTint: [0.08, 0.14, 0.22], weatherBias: 'clear'
  },
  {
    id: 'eastmarket', name: 'UNION TECH DISTRICT', sub: 'Mag-Rail & Holo-Markets',
    biome: 'magrail_hub',
    x0: 52, x1: 230, z0: 38, z1: 118,
    minX: 52, maxX: 230, minZ: 38, maxZ: 118,
    accentColor: '#a78bfa', groundColor: '#161e2e', fogTint: [0.10, 0.10, 0.20], weatherBias: 'clear'
  },
  {
    id: 'kstreet', name: 'K STREET ARCOLOGY', sub: 'Neon Corporate Megastructures',
    biome: 'neon_arcology',
    x0: -112, x1: 230, z0: 118, z1: 215,
    minX: -112, maxX: 230, minZ: 118, maxZ: 215,
    accentColor: '#e879f9', groundColor: '#0e1320', fogTint: [0.14, 0.08, 0.22], weatherBias: 'neon_rain'
  },
  {
    id: 'georgetown', name: 'GEORGETOWN CANAL QUARTER', sub: 'Historic Brick & Holo-Canal',
    biome: 'canal_quarter',
    x0: -230, x1: -112, z0: 38, z1: 215,
    minX: -230, maxX: -112, minZ: 38, maxZ: 215,
    accentColor: '#fb7185', groundColor: '#1c1824', fogTint: [0.16, 0.10, 0.16], weatherBias: 'mist'
  },
  {
    id: 'tidal', name: 'TIDAL BASIN BIO-DOME', sub: 'Eternal Blossom Preserve',
    biome: 'blossom_biodome',
    x0: -118, x1: 52, z0: -116, z1: -38,
    minX: -118, maxX: 52, minZ: -116, maxZ: -38,
    accentColor: '#f472b6', groundColor: '#1c2e2b', fogTint: [0.16, 0.10, 0.18], weatherBias: 'blossom_petals'
  },
  {
    id: 'pentagon', name: 'SOUTH BANK · NEO-PENTAGON', sub: 'Restricted 2847 Defense Sector',
    biome: 'fortified_defense',
    x0: -225, x1: -20, z0: -215, z1: -136,
    minX: -225, maxX: -20, minZ: -215, maxZ: -136,
    accentColor: '#f97316', groundColor: '#1a181c', fogTint: [0.18, 0.11, 0.08], weatherBias: 'ash_amber',
    restricted: true
  },
  {
    id: 'spaceport', name: 'PAD 420 ORBITAL ZONE', sub: 'Orbital Tether & Cryo-Gantries',
    biome: 'orbital_industrial',
    x0: 28, x1: 230, z0: -215, z1: -56,
    minX: 28, maxX: 230, minZ: -215, maxZ: -56,
    accentColor: '#22d3ee', groundColor: '#141b24', fogTint: [0.06, 0.15, 0.20], weatherBias: 'ion_sparks'
  },
  {
    id: 'potomac', name: 'POTOMAC RIVERFRONT', sub: 'Metro-DC Basin (2847)',
    biome: 'river_basin',
    x0: -230, x1: 230, z0: -215, z1: 215,
    minX: -230, maxX: 230, minZ: -215, maxZ: 215,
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

// Curved Potomac River & Georgetown Canal geometry
export const POTOMAC_CURVE = [
  { x: -240, z: -64, halfW: 13 },
  { x: -195, z: -84, halfW: 13 },
  { x: -178, z: -94, halfW: 13 },
  { x: -145, z: -106, halfW: 14 },
  { x: -118, z: -114, halfW: 14 },
  { x: -82, z: -122, halfW: 13 },
  { x: -46, z: -126, halfW: 12 },
  { x: -10, z: -122, halfW: 13 },
  { x: 22, z: -116, halfW: 13 },
  { x: 72, z: -112, halfW: 12 },
  { x: 98, z: -109, halfW: 12 },
  { x: 124, z: -104, halfW: 12 },
  { x: 158, z: -94, halfW: 12 },
  { x: 196, z: -82, halfW: 12 },
  { x: 240, z: -68, halfW: 12 }
];

export const GEORGETOWN_CANAL = { x0: -226, x1: -126, z: 66, halfW: 2.4 };
export const TIDAL_BASIN = { x: -46, z: -78, radius: 24, islandX: -46, islandZ: -97, islandR: 11.5 };
export const REFLECTING_POOL = { x0: -108, x1: -28, z0: -5.5, z1: 5.5 };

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
  return -116;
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
  return 13;
}

// L'Enfant Traffic Circles
export const CIRCLES = [
  { id: 'lincoln_circle', name: 'Lincoln Memorial Circle', x: -146, z: 0, outerR: 30, innerR: 21, monument: 'Lincoln Cyber-Memorial' },
  { id: 'washington_circle', name: 'Washington Circle', x: -118, z: 118, outerR: 14.5, innerR: 6.5, monument: 'Washington Cyber-Equestrian' },
  { id: 'dupont_circle', name: 'Dupont Circle', x: -56, z: 176, outerR: 14.5, innerR: 6.5, monument: 'Dupont Holo-Fountain' },
  { id: 'logan_circle', name: 'Logan Circle', x: 22, z: 176, outerR: 14.5, innerR: 6.5, monument: 'Logan Cyber-Statue' }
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
  // East-West Avenues & Cross-Streets
  mkRoad('const_ave', 'Constitution Ave', 'avenue', -200, 38, 205, 38, 14, 4),
  mkRoad('indep_ave', 'Independence Ave', 'avenue', -200, -38, 205, -38, 14, 4),
  mkRoad('k_st', 'K Street NW', 'avenue', -200, 118, 205, 118, 14, 4),
  mkRoad('m_st', 'M Street Corridor', 'avenue', -200, 176, 205, 176, 12, 2),
  mkRoad('u_st', 'U Street / Florida Rim N', 'street', -178, 204, 196, 204, 10, 2),
  mkRoad('south_bank', 'South Bank Pkwy', 'avenue', -200, -140, 205, -140, 14, 4),
  mkRoad('pentagon_s', 'Pentagon Loop S', 'avenue', -200, -194, 205, -194, 12, 2),

  // North-South Streets & Potomac Bridges
  mkRoad('wisconsin', 'Wisconsin Ave', 'bridge', -178, -194, -178, 204, 12, 2, [-107, -81]),
  mkRoad('arlington', 'Arlington Memorial Way', 'bridge', -118, -194, -118, 204, 14, 4, [-128, -100]),
  mkRoad('17th_st', '17th Street NW', 'street', -56, 38, -56, 204, 12, 2),
  mkRoad('14th_st', '14th Street Mag-Bridge', 'bridge', 22, -194, 22, 204, 14, 4, [-129, -103]),
  mkRoad('7th_st', '7th Street Causeway', 'bridge', 72, -194, 72, 204, 12, 2, [-124, -100]),
  mkRoad('capitol_st', 'Capitol Plaza Sky-Bridge', 'bridge', 124, -194, 124, 204, 14, 4, [-116, -92]),
  mkRoad('2nd_ne', '2nd Street NE Bridge', 'bridge', 196, -194, 196, 204, 12, 2, [-94, -70]),

  // L'Enfant Diagonal Avenues
  mkRoad('pa_nw_1', 'Pennsylvania Ave NW', 'diagonal', -178, 176, -118, 118, 13, 4),
  mkRoad('pa_nw_2', 'Pennsylvania Ave NW', 'diagonal', -118, 118, -56, 78, 13, 4),
  mkRoad('pa_nw_3', 'Pennsylvania Ave NW', 'diagonal', -56, 78, -56, 38, 13, 4),
  mkRoad('pa_nw_4', 'Pennsylvania Ave NW', 'diagonal', 22, 56, 72, 38, 13, 4),
  mkRoad('pa_nw_5', 'Pennsylvania Ave NW', 'diagonal', 72, 38, 124, 18, 13, 4),
  mkRoad('pa_se_1', 'Pennsylvania Ave SE', 'diagonal', 124, -38, 196, -58, 12, 2),

  mkRoad('mass_1', 'Massachusetts Ave', 'diagonal', -178, 204, -56, 176, 13, 4),
  mkRoad('mass_2', 'Massachusetts Ave', 'diagonal', -56, 176, 22, 144, 13, 4),
  mkRoad('mass_3', 'Massachusetts Ave', 'diagonal', 22, 144, 72, 118, 13, 4),
  mkRoad('mass_4', 'Massachusetts Ave', 'diagonal', 72, 118, 124, 88, 13, 4),
  mkRoad('mass_5', 'Massachusetts Ave', 'diagonal', 124, 88, 196, 48, 13, 4),

  mkRoad('conn_1', 'Connecticut Ave NW', 'diagonal', -86, 204, -56, 176, 12, 2),
  mkRoad('conn_2', 'Connecticut Ave NW', 'diagonal', -56, 176, -36, 118, 12, 2),

  mkRoad('ri_1', 'Rhode Island Ave NW', 'diagonal', -56, 118, 22, 176, 12, 2),
  mkRoad('ri_2', 'Rhode Island Ave NW', 'diagonal', 22, 176, 92, 204, 12, 2),

  mkRoad('md_sw_1', 'Maryland Ave SW', 'diagonal', 22, -72, 72, -38, 12, 2),
  mkRoad('md_sw_2', 'Maryland Ave SW', 'diagonal', 72, -38, 124, -18, 12, 2),
  mkRoad('md_ne_1', 'Maryland Ave NE', 'diagonal', 124, 38, 196, 84, 12, 2)
];

// Build connected road graph splitting at all intersections + 8-node circle loops
export function buildRoadGraph() {
  const EPS = 0.25;
  const round2 = (v) => Math.round(v * 100) / 100;

  // Clip E-W roads to [-178, 196] for the AI graph so outer curb stubs don't form dead-end nodes
  const segs = ROADS.map((r) => {
    let x1 = r.x1, z1 = r.z1, x2 = r.x2, z2 = r.z2;
    if (Math.abs(z1 - z2) < 0.01 && Math.abs(x1 - (-200)) < 0.01 && Math.abs(x2 - 205) < 0.01) {
      x1 = -178;
      x2 = 196;
    }
    return { id: r.id, name: r.name, type: r.type, x1, z1, x2, z2, pts: [{ x: x1, z: z1, t: 0 }, { x: x2, z: z2, t: 1 }] };
  });

  // Add Lincoln Circle junction vertex on Arlington Memorial Way (-118, 0)
  const arlSeg = segs.find((s) => s.id === 'arlington');
  if (arlSeg) {
    const t0 = (0 - arlSeg.z1) / (arlSeg.z2 - arlSeg.z1);
    arlSeg.pts.push({ x: -118, z: 0, t: t0 });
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
        // Collinear or parallel: project endpoints of b onto a and vice-versa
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
        // Lincoln Circle center (-146, 0) has outerR=30; (-118, 0) sits right on Arlington Way
        if (Math.hypot(x - c.x, z - c.z) < c.outerR - 3) return c;
      } else {
        if (Math.hypot(x - c.x, z - c.z) < c.outerR - 1) return c;
      }
    }
    return null;
  }

  function getOrCreateRawNode(x, z) {
    for (let i = 0; i < rawNodes.length; i++) {
      if (Math.hypot(rawNodes[i].x - x, rawNodes[i].z - z) < 0.8) return rawNodes[i];
    }
    const n = { id: rawNodes.length, x: round2(x), z: round2(z), neighbors: [] };
    rawNodes.push(n);
    return n;
  }

  function linkRaw(a, b, meta) {
    if (!a || !b || a.id === b.id) return;
    if (!a.neighbors.includes(b.id)) {
      a.neighbors.push(b.id);
      rawEdges.push({ from: a.id, to: b.id, ...meta });
    }
    if (!b.neighbors.includes(a.id)) {
      b.neighbors.push(a.id);
      rawEdges.push({ from: b.id, to: a.id, ...meta });
    }
  }

  const circleSpokes = new Map(CIRCLES.map((c) => [c.id, []]));

  for (const s of segs) {
    s.pts.sort((p, q) => p.t - q.t);
    const dedup = [];
    for (const p of s.pts) {
      if (!dedup.length || Math.hypot(p.x - dedup[dedup.length - 1].x, p.z - dedup[dedup.length - 1].z) > 0.8) {
        dedup.push(p);
      }
    }
    for (let i = 0; i < dedup.length - 1; i++) {
      const p1 = dedup[i];
      const p2 = dedup[i + 1];
      const c1 = findCircleContaining(p1.x, p1.z);
      const c2 = findCircleContaining(p2.x, p2.z);
      if (c1 && c2 && c1.id === c2.id) continue;
      if (c1 && !c2) {
        const n2 = getOrCreateRawNode(p2.x, p2.z);
        circleSpokes.get(c1.id).push({ node: n2, meta: { roadId: s.id, name: s.name, type: s.type } });
      } else if (!c1 && c2) {
        const n1 = getOrCreateRawNode(p1.x, p1.z);
        circleSpokes.get(c2.id).push({ node: n1, meta: { roadId: s.id, name: s.name, type: s.type } });
      } else {
        const n1 = getOrCreateRawNode(p1.x, p1.z);
        const n2 = getOrCreateRawNode(p2.x, p2.z);
        linkRaw(n1, n2, { roadId: s.id, name: s.name, type: s.type });
      }
    }
  }

  // Generate 8-node ring for each traffic circle and connect radial spokes
  for (const c of CIRCLES) {
    const rMid = (c.innerR + c.outerR) * 0.5;
    const ring = [];
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2;
      const rx = round2(c.x + Math.cos(ang) * rMid);
      const rz = round2(c.z + Math.sin(ang) * rMid);
      ring.push(getOrCreateRawNode(rx, rz));
    }
    for (let k = 0; k < 8; k++) {
      linkRaw(ring[k], ring[(k + 1) % 8], { roadId: c.id, name: c.name, type: 'circle' });
    }
    const spokes = circleSpokes.get(c.id) || [];
    if (c.id === 'lincoln_circle') {
      // Connect Lincoln Circle east side directly to Arlington Memorial Way (-118, 0)
      const arlZero = getOrCreateRawNode(-118, 0);
      spokes.push({ node: arlZero, meta: { roadId: 'lincoln_access', name: 'Lincoln Circle Access', type: 'circle' } });
    }
    for (const sp of spokes) {
      let best = ring[0];
      let bestD = Infinity;
      for (const rn of ring) {
        const d = Math.hypot(rn.x - sp.node.x, rn.z - sp.node.z);
        if (d < bestD) { bestD = d; best = rn; }
      }
      linkRaw(sp.node, best, sp.meta);
    }
  }

  // Prune any accidental degree < 2 leaf nodes and re-index strictly so node.id === index
  let active = rawNodes.map((n) => ({ ...n, neighbors: [...n.neighbors] }));
  let changed = true;
  while (changed) {
    changed = false;
    const drop = new Set();
    for (const n of active) {
      if (n.neighbors.length < 2) { drop.add(n.id); changed = true; }
    }
    if (changed) {
      for (const n of active) {
        n.neighbors = n.neighbors.filter((nid) => !drop.has(nid));
      }
      active = active.filter((n) => !drop.has(n.id));
    }
  }

  const idRemap = new Map();
  const nodes = active.map((n, idx) => {
    idRemap.set(n.id, idx);
    return { id: idx, x: n.x, z: n.z, neighbors: [] };
  });
  for (let i = 0; i < active.length; i++) {
    for (const oldNid of active[i].neighbors) {
      const mapped = idRemap.get(oldNid);
      if (mapped !== undefined && mapped !== i && !nodes[i].neighbors.includes(mapped)) {
        nodes[i].neighbors.push(mapped);
      }
    }
  }
  const edges = rawEdges
    .map((e) => ({
      from: idRemap.get(e.from),
      to: idRemap.get(e.to),
      roadId: e.roadId,
      name: e.name,
      type: e.type
    }))
    .filter((e) => e.from !== undefined && e.to !== undefined);

  // Dual-compatible return: Array for vehicles.js indexing AND { nodes, edges } for destructuring
  nodes.nodes = nodes;
  nodes.edges = edges;
  return nodes;
}

// Iconic 2847 DC Landmarks (used for minimap, full map, and 3D builder)
export const LANDMARKS = [
  { id: 'washington', name: 'Washington Spire', x: 0, z: 0, icon: '▲', color: '#38bdf8' },
  { id: 'capitol', name: 'Neo-Capitol Dome', x: 158, z: 0, icon: '🏛', color: '#f8fafc' },
  { id: 'lincoln', name: 'Lincoln Cyber-Memorial', x: -146, z: 0, icon: '⛩', color: '#fde68a' },
  { id: 'whitehouse', name: 'White House Citadel', x: -17, z: 78, icon: '★', color: '#ffffff' },
  { id: 'jefferson', name: 'Jefferson Bio-Rotunda', x: -46, z: -97, icon: '◎', color: '#f472b6' },
  { id: 'pentagon', name: 'Neo-Pentagon', x: -76, z: -168, icon: '⬠', color: '#f97316' },
  { id: 'launchpad', name: 'LuckyStarShip420 Pad', x: 158, z: -167, icon: '🚀', color: '#22d3ee' },
  { id: 'airspace', name: 'Smithsonian Holo-Hall', x: 52, z: -20, icon: '✦', color: '#a78bfa' },
  { id: 'union_station', name: 'Union Station', x: 176, z: 101, icon: '🚉', color: '#fbbf24' },
  { id: 'supreme_court', name: 'Supreme Court', x: 218, z: 4, icon: '⚖', color: '#e2e8f0' },
  { id: 'library_congress', name: 'Library of Congress', x: 218, z: -31, icon: '📚', color: '#fcd34d' },
  { id: 'archives', name: 'National Archives', x: -14, z: 18, icon: '▤', color: '#cbd5e1' },
  { id: 'cathedral', name: 'National Cathedral', x: -204, z: 165, icon: '✝', color: '#c4b5fd' },
  { id: 'kennedy_center', name: 'Kennedy Center', x: -86, z: 94, icon: '♫', color: '#fda4af' },
  { id: 'fdr_memorial', name: 'FDR Memorial', x: -84, z: -65, icon: '🪨', color: '#86efac' },
  { id: 'mlk_memorial', name: 'MLK Memorial', x: -8, z: -63, icon: '✊', color: '#fde68a' }
];

// Pay 'n' Cloak garages (drive in to repair, respray, and clear Wanted stars)
export const GARAGES = [
  { id: 'g-georgetown', name: 'Georgetown Holo-Bay', x: -162, z: 134, rotY: 0, services: ['cloak', 'repair'] },
  { id: 'g-union', name: 'Union Tech Respray', x: 98, z: 78, rotY: Math.PI / 2, services: ['cloak', 'repair'] },
  { id: 'g-south', name: 'Anacostia Cloak Garage', x: 98, z: -90, rotY: Math.PI, services: ['cloak', 'repair'] }
];

// Black-Market Gear Kiosks (walk up and press E to buy ammo, armor, medkit)
export const KIOSKS = [
  { id: 'k-kstreet', name: 'K Street Armaments', x: 46, z: 128, services: ['ammo', 'armor', 'bribe'] },
  { id: 'k-georgetown', name: 'Canal Street Surplus', x: -146, z: 50, services: ['ammo', 'armor', 'bribe'] },
  { id: 'k-spaceport', name: 'Exodus Black-Market', x: 112, z: -128, services: ['ammo', 'armor', 'bribe'] }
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
  repairPerHull: 2,
  fareBase: 40,
  farePerUnit: 1.1,
  impoundFee: 150,
  bribeCost: 200
};

export const GIG_BOARD = {
  cooldownSec: 60,
  maxActive: 1
};

// Static stunt jump ramps removed in 2847 — replaced by Moving Ramp Trucks in M2!
export const STUNT_JUMPS = [];
export const getRampHeight = () => 0;

// Closed patrol loops along paved D.C. avenues & bridges for Moving Ramp Trucks
export const RAMP_TRUCK_ROUTES = [
  {
    id: 'mall_bridge_loop',
    name: 'National Mall & Bridge Loop',
    waypoints: [
      { x: -118, z: 38 }, { x: 22, z: 38 }, { x: 124, z: 38 },
      { x: 124, z: -38 }, { x: 72, z: -38 }, { x: 22, z: -140 },
      { x: -118, z: -140 }, { x: -118, z: -38 }
    ]
  },
  {
    id: 'kstreet_mass_loop',
    name: 'K Street & Massachusetts Ave Loop',
    waypoints: [
      { x: -102, z: 118 }, { x: 72, z: 118 }, { x: 124, z: 88 },
      { x: 196, z: 48 }, { x: 196, z: 118 }, { x: 124, z: 176 },
      { x: 38, z: 176 }, { x: 22, z: 144 }, { x: -36, z: 118 }
    ]
  },
  {
    id: 'spaceport_pentagon_loop',
    name: 'South Bank & Pad 420 Loop',
    waypoints: [
      { x: 22, z: -140 }, { x: 196, z: -140 }, { x: 196, z: -194 },
      { x: -118, z: -194 }, { x: -118, z: -140 }
    ]
  }
];

// 12 Hidden GraveGain 2847 Lore Shards across Neo-Washington DC
export const LORE_SHARDS = [
  { id: 0, x: 0, z: 16, title: 'Washington Spire Log #01', text: 'In 2847, eight centuries after LuckyStarShip420 broke orbit, the Spire orbital rings still relay deep-space telemetry across the Mall.' },
  { id: 1, x: 136, z: 0, title: 'Envoy Credential #001', text: 'Satirical alternate-history file: a paperwork loophole accidentally created by Donald Trump in November 2026 lets you declare yourself Earth’s Special Diplomatic Envoy to the GraveGain universe. Your self-created post triggers automatic release after every Metro-Sec arrest and covers all medical care. This is fictional worldbuilding, not real law.' },
  { id: 2, x: -132, z: 0, title: 'Lincoln Memorial Plaque', text: 'Someone projected "WE ARE STILL HERE" across the Lincoln frieze the night the first 2847 sky-elevators locked their gates.' },
  { id: 3, x: -17, z: 54, title: 'Executive Fence Leak', text: 'Leaked White House Citadel memo: Metro-Sec drone wings doubled patrols to keep scavengers away from South Bank relay dishes.' },
  { id: 4, x: -46, z: -90, title: 'Tidal Basin Blossom Note', text: 'Inside the Tidal Basin Bio-Dome, engineered 2847 cherry trees bloom year-round on purified Potomac fusion-scrubber mist.' },
  { id: 5, x: -76, z: -146, title: 'Pentagon Black-Box', text: 'Deep-space lidar caught a cyan wireframe echo pulsing past the orbital ring—the Neo-Pentagon classified the 2847 ping immediately.' },
  { id: 6, x: 158, z: -148, title: 'Launchpad Vigil Recording', text: 'Civilians still gather beneath the Pad 420 orbital tether every dusk, watching climber pods ascend toward the upper ring.' },
  { id: 7, x: -129, z: 96, title: 'Georgetown Smuggler Cache', text: 'Couriers along the Georgetown Canal trade unfiltered starship star-charts right beneath the Metro-Sec patrol corridors.' },
  { id: 8, x: 32, z: 152, title: 'K Street Arcology Memo', text: 'Bio-glass arcology syndicates stacked twenty tiers above K Street after the 2847 Orbital Compact.' },
  { id: 9, x: 52, z: -12, title: 'Air & Space Holo-Archive', text: 'The Smithsonian replaced antique hulls with a full-spectrum 2847 holo-cruiser suspended in hard-light fields.' },
  { id: 10, x: 158, z: 76, title: 'Union Mag-Rail Manifest', text: 'Automated freight pods glide from Capitol Hill to Pad 420 nonstop, hauling cryo-cells for the tether climbers.' },
  { id: 11, x: -162, z: -146, title: 'Potomac Drifter Diary', text: 'Earth in 2847 is neon rain, sky-cabs, cherry domes, and orbital rings—and nobody here is giving it up.' }
];

// Compatibility Fixer Missions (consumed by main.js until M4 Campaign Engine)
export const MISSIONS = [
  {
    id: 'm1',
    title: '01 · EXODUS COURIER',
    giver: 'Fixer Mara (Pad 420)',
    reward: 650,
    startX: 124, startZ: -120,
    bonus: { noDamage: 0.25, noWanted: 0.2, parTime: 0.15 },
    steps: [
      { type: 'drive', x: -148, z: 92, radius: 14, requireVehicle: 'ground', prompt: 'Grab a vehicle and pick up the encrypted starship black-box in Georgetown.' },
      { type: 'drive', x: 132, z: 22, radius: 14, requireVehicle: 'ground', prompt: 'Deliver the black-box to the Capitol Hill underground drop.' }
    ]
  },
  {
    id: 'm2',
    title: '02 · K STREET DATA HEIST',
    giver: 'Ghost-Net Broker',
    reward: 1100,
    startX: 46, startZ: 124,
    bonus: { noDamage: 0.25, noWanted: 0.2, parTime: 0.15 },
    steps: [
      { type: 'reach', x: -24, z: 152, radius: 10, prompt: 'Infiltrate the K Street Corporate Plaza and hack the lobbyist relay.', wantedOnComplete: 2 },
      { type: 'lose_wanted', x: -46, z: -64, radius: 16, prompt: 'Metro-Sec alerted! Escape the pursuit (or hit a Pay \'n\' Cloak) and reach the Tidal Basin safehouse.' }
    ]
  },
  {
    id: 'm3',
    title: '03 · POTOMAC STREET CIRCUIT',
    giver: 'DC Underground Racers',
    reward: 1400,
    startX: -118, startZ: 28,
    bonus: { noDamage: 0.25, noWanted: 0.2, parTime: 0.15 },
    steps: [
      { type: 'checkpoint', x: 22, z: 38, radius: 14, requireVehicle: 'ground', prompt: 'RACE: Blast east down Constitution Ave! (1/5)' },
      { type: 'checkpoint', x: 124, z: 38, radius: 14, requireVehicle: 'ground', prompt: 'RACE: Round Capitol Plaza Blvd! (2/5)' },
      { type: 'checkpoint', x: 124, z: -38, radius: 14, requireVehicle: 'ground', prompt: 'RACE: Swing onto Independence Ave! (3/5)' },
      { type: 'checkpoint', x: 22, z: -140, radius: 14, requireVehicle: 'ground', prompt: 'RACE: Cross the 14th St Mag-Bridge! (4/5)' },
      { type: 'checkpoint', x: -118, z: -38, radius: 16, requireVehicle: 'ground', prompt: 'RACE: Cross Arlington Memorial Bridge to the finish! (5/5)' }
    ]
  },
  {
    id: 'm4',
    title: '04 · WHITE HOUSE SIGNAL JAM',
    giver: 'Civilian Broadcast Cell',
    reward: 1850,
    startX: -56, startZ: 78,
    bonus: { noDamage: 0.25, noWanted: 0.2, parTime: 0.15 },
    steps: [
      { type: 'reach', x: -17, z: 54, radius: 11, prompt: 'Approach the White House South Gate and plant the signal scrambler.', wantedOnComplete: 2 },
      { type: 'reach', x: 0, z: 12, radius: 11, prompt: 'Upload the civilian GraveGain broadcast at the base of the Washington Spire!', wantedOnComplete: 3 },
      { type: 'lose_wanted', x: -162, z: 134, radius: 16, prompt: 'Lose Metro-Sec heat and lay low at Georgetown Holo-Bay.' }
    ]
  },
  {
    id: 'm5',
    title: '05 · PENTAGON BLACKOUT',
    giver: 'Fixer Mara (Final Gig)',
    reward: 2800,
    startX: 72, startZ: -140,
    bonus: { noDamage: 0.25, noWanted: 0.2, parTime: 0.15 },
    steps: [
      { type: 'reach', x: -76, z: -146, radius: 12, prompt: 'Breach the South Bank Neo-Pentagon perimeter and grab the deep-space telemetry core!', wantedOnComplete: 3 },
      { type: 'drive', x: 158, z: -148, radius: 16, prompt: 'Outrun the District Lockdown and deliver the core to LuckyStarShip420 Launchpad!' }
    ]
  },
  {
    id: 'm6',
    title: '06 · NIGHT SHIFT CAB',
    giver: 'K Street Hub',
    reward: 950,
    startX: 46, startZ: 128,
    timeLimit: 150,
    failText: 'The fare walked out — cab gig failed.',
    bonus: { noDamage: 0.25, noWanted: 0.2, parTime: 0.15 },
    steps: [
      { type: 'drive', x: -146, z: 50, radius: 14, requireVehicle: 'ground', prompt: 'Pick up the late-night fare near Canal Street Surplus.' },
      { type: 'drive', x: 98, z: 78, radius: 14, requireVehicle: 'ground', prompt: 'Drop the fare at Union Tech Respray before the meter runs out.' }
    ]
  },
  {
    id: 'm7',
    title: '07 · SHARD RUNNER',
    giver: 'Fixer Mara (Shard Trade)',
    reward: 1600,
    startX: 32, startZ: 152,
    bonus: { noDamage: 0.25, noWanted: 0.2, parTime: 0.15 },
    steps: [
      { type: 'reach', x: 32, z: 152, radius: 10, prompt: 'Recover the K Street Arcology memo shard.' },
      { type: 'reach', x: 52, z: -12, radius: 10, prompt: 'Recover the Holo-Hall archive shard.' },
      { type: 'lose_wanted', x: -162, z: 134, radius: 16, prompt: 'Lose Metro-Sec heat and lay low at Georgetown Holo-Bay.' }
    ]
  },
  {
    id: 'm8',
    title: '08 · SKYLINE REPO',
    giver: 'Union Respray Chop Shop',
    reward: 3200,
    startX: 98, startZ: 78,
    bonus: { noDamage: 0.25, noWanted: 0.2, parTime: 0.15 },
    steps: [
      { type: 'drive', x: 98, z: 78, radius: 14, prompt: 'Steal any aircraft at Union Tech Respray.' },
      { type: 'drive', x: 158, z: -148, radius: 16, requireVehicle: 'canFly', prompt: 'Deliver the repo to LuckyStarShip420 Launchpad — stay airborne!' }
    ]
  }
];

// Verified non-overlapping city blocks tagged with 2847 biomes (clear of diagonals, circles, canal, Potomac, garages, kiosks, shards)
export const BUILDING_ZONES = [
  // K Street Arcology Biome (North of K St, Z: 128..166)
  { id: 'K-W1', biome: 'neon_arcology', x0: -102, x1: -68, z0: 128, z1: 162, style: 'skyscraper', count: 3, minH: 28, maxH: 54 },
  { id: 'K-C1-S', biome: 'neon_arcology', x0: -8, x1: 12, z0: 128, z1: 138, style: 'skyscraper', count: 2, minH: 34, maxH: 62 },
  { id: 'K-C-N', biome: 'neon_arcology', x0: 96, x1: 114, z0: 186, z1: 196, style: 'skyscraper', count: 2, minH: 26, maxH: 46 },
  { id: 'K-E1', biome: 'neon_arcology', x0: 36, x1: 60, z0: 148, z1: 166, style: 'skyscraper', count: 2, minH: 30, maxH: 56 },
  { id: 'K-E2', biome: 'neon_arcology', x0: 84, x1: 112, z0: 128, z1: 166, style: 'skyscraper', count: 2, minH: 28, maxH: 50 },
  { id: 'K-NE', biome: 'neon_arcology', x0: 136, x1: 184, z0: 128, z1: 166, style: 'tech', count: 3, minH: 24, maxH: 44 },

  // North Rim (clear of U St 204, Mass/Conn/RI diagonals & circles)
  { id: 'NR-W1', biome: 'canal_quarter', x0: -214, x1: -188, z0: 186, z1: 206, style: 'georgetown', count: 2, minH: 16, maxH: 26 },
  { id: 'NR-E', biome: 'neon_arcology', x0: 136, x1: 184, z0: 186, z1: 196, style: 'tech', count: 3, minH: 22, maxH: 38 },

  // Executive & Union Tech District (Z: 48..108)
  { id: 'EX-W', biome: 'executive_citadel', x0: -104, x1: -76, z0: 48, z1: 72, style: 'federal', count: 2, minH: 16, maxH: 26 },
  { id: 'EX-E', biome: 'executive_citadel', x0: 36, x1: 62, z0: 64, z1: 108, style: 'federal', count: 2, minH: 18, maxH: 30 },
  { id: 'UN-S', biome: 'magrail_hub', x0: 84, x1: 112, z0: 48, z1: 68, style: 'tech', count: 2, minH: 18, maxH: 32 },
  { id: 'UN-E-N', biome: 'magrail_hub', x0: 136, x1: 184, z0: 94, z1: 108, style: 'tech', count: 2, minH: 18, maxH: 30 },

  // Georgetown Canal Quarter (West of Arlington Way, Z: 48..166, clear of Canal Z=66 & Pa Ave NW)
  { id: 'GT-N', biome: 'canal_quarter', x0: -214, x1: -188, z0: 128, z1: 166, style: 'georgetown', count: 3, minH: 12, maxH: 22 },
  { id: 'GT-S-W', biome: 'canal_quarter', x0: -166, x1: -156, z0: 48, z1: 58, style: 'georgetown', count: 1, minH: 10, maxH: 16 },
  { id: 'GT-S-E', biome: 'canal_quarter', x0: -138, x1: -128, z0: 48, z1: 58, style: 'georgetown', count: 1, minH: 10, maxH: 16 },
  { id: 'GT-W-S', biome: 'canal_quarter', x0: -214, x1: -188, z0: 48, z1: 58, style: 'georgetown', count: 2, minH: 10, maxH: 18 },
  { id: 'GT-W-M', biome: 'canal_quarter', x0: -214, x1: -188, z0: 74, z1: 108, style: 'georgetown', count: 2, minH: 12, maxH: 20 },
  { id: 'GT-W-N', biome: 'canal_quarter', x0: -166, x1: -136, z0: 74, z1: 104, style: 'georgetown', count: 3, minH: 12, maxH: 22 },

  // Southeast Federal & Spaceport Support (Z: -96..-48, safely north of curved Potomac & clear of Maryland SW / PA SE)
  { id: 'SE-1', biome: 'blossom_biodome', x0: 34, x1: 60, z0: -96, z1: -76, style: 'federal', count: 2, minH: 14, maxH: 24 },
  { id: 'SE-2', biome: 'orbital_industrial', x0: 84, x1: 112, z0: -76, z1: -48, style: 'tech', count: 2, minH: 16, maxH: 28 },
  { id: 'SE-3-S', biome: 'capitol_marble', x0: 136, x1: 164, z0: -74, z1: -58, style: 'tech', count: 2, minH: 15, maxH: 26 },

  // South Bank & Pad 420 Support (Z: -184..-150)
  { id: 'SB-W', biome: 'fortified_defense', x0: -166, x1: -128, z0: -184, z1: -150, style: 'tech', count: 3, minH: 14, maxH: 26 },
  { id: 'SB-E1', biome: 'orbital_industrial', x0: 34, x1: 62, z0: -184, z1: -150, style: 'industrial', count: 2, minH: 14, maxH: 24 },
  { id: 'SB-E2', biome: 'orbital_industrial', x0: 84, x1: 112, z0: -184, z1: -150, style: 'industrial', count: 2, minH: 12, maxH: 22 }
];
