// Road network, crossroads signposts, and roadside lanterns for the 1 km² MoonRock world.
// Pure road geometry (ROADS, roadFactor) has zero Babylon dependency so geometry.js,
// atlas.js, and Node tests can import it directly.

export const ROADS = [
  // North Great Road: Three Roads -> Warden's Cross -> Beacon -> Northroad Arch -> Giant's Overlook
  { from: [0, -2], to: [0, 80], width: 8, kind: 'main' },
  { from: [0, 80], to: [0, 190], width: 7.5, kind: 'main' },
  { from: [0, 190], to: [0, 280], width: 7, kind: 'main' },
  { from: [0, 280], to: [0, 380], width: 6.5, kind: 'main' },
  { from: [0, 280], to: [-70, 330], width: 6.5, kind: 'main' },
  { from: [-70, 330], to: [-120, 280], width: 5, kind: 'trail' },

  // West Highland Road: Three Roads -> Ember Post -> Iron Hearth
  { from: [0, -2], to: [-200, -20], width: 7.5, kind: 'main' },
  { from: [-200, -20], to: [-330, -160], width: 7, kind: 'main' },
  // Highland Spurs
  { from: [-200, -20], to: [-160, 120], width: 5, kind: 'trail' },
  { from: [-160, 120], to: [-280, 130], width: 5.5, kind: 'trail' },
  { from: [-160, 120], to: [-120, 280], width: 5, kind: 'trail' },
  { from: [-280, 130], to: [-300, 60], width: 5, kind: 'trail' },
  { from: [-300, 60], to: [-360, 40], width: 5, kind: 'trail' },
  { from: [-300, 60], to: [-200, -20], width: 5, kind: 'trail' },

  // East Grove Road: Three Roads -> Mire Hollow -> Grovewatch
  { from: [0, -2], to: [200, -20], width: 7.5, kind: 'main' },
  { from: [200, -20], to: [330, -160], width: 7, kind: 'main' },
  // Grove Spurs
  { from: [200, -20], to: [160, 140], width: 5, kind: 'trail' },
  { from: [160, 140], to: [280, 210], width: 5.5, kind: 'trail' },
  { from: [160, 140], to: [140, 280], width: 5, kind: 'trail' },
  { from: [140, 280], to: [0, 280], width: 5, kind: 'trail' },
  { from: [280, 210], to: [300, 60], width: 5, kind: 'trail' },
  { from: [300, 60], to: [360, 40], width: 5, kind: 'trail' },
  { from: [300, 60], to: [200, -20], width: 5, kind: 'trail' },
  { from: [200, -20], to: [150, -150], width: 5, kind: 'trail' },
  { from: [150, -150], to: [330, -160], width: 5, kind: 'trail' },

  // South Wastes Road: Three Roads -> Bone Crown Stones -> Southridge
  { from: [0, -2], to: [0, -290], width: 7.5, kind: 'main' },
  { from: [0, -290], to: [80, -340], width: 6.5, kind: 'main' },
  // Southern Spurs (Wastes, Spore Mire, Moonstone Flats)
  { from: [0, -150], to: [-90, -180], width: 5, kind: 'trail' },
  { from: [-90, -180], to: [-60, -240], width: 5, kind: 'trail' },
  { from: [-60, -240], to: [0, -290], width: 5, kind: 'trail' },
  { from: [-330, -160], to: [-240, -320], width: 5, kind: 'trail' },
  { from: [-240, -320], to: [0, -290], width: 5, kind: 'trail' },
  { from: [330, -160], to: [240, -320], width: 5, kind: 'trail' },
  { from: [240, -320], to: [80, -340], width: 5, kind: 'trail' }
];

function segmentDistance(x, z, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq <= 1e-6) return Math.hypot(x - ax, z - az);
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lenSq));
  return Math.hypot(x - (ax + dx * t), z - (az + dz * t));
}

/** Smooth 0..1 factor measuring proximity to any MoonRock road or trail. */
export function roadFactor(x, z) {
  let best = 0;
  for (const seg of ROADS) {
    const d = segmentDistance(x, z, seg.from[0], seg.from[1], seg.to[0], seg.to[1]);
    if (d >= seg.width) continue;
    const u = 1 - d / seg.width;
    const smooth = u * u * (3 - 2 * u);
    if (smooth > best) best = smooth;
  }
  return best;
}

/** Build roadside lantern posts, trail milestones, crossroads signposts, and marsh planks. */
export function buildRoads(scene, palette, helpers) {
  const { CreateBox, CreateCylinder, CreateSphere } = helpers.MeshBuilder;
  const { place, heightAt, towns, chapters, places } = helpers;
  const { slate, bark, road, amber, spore, bone } = palette;

  const postProto = place(CreateCylinder('Road post proto', { diameter: .2, height: 1.85, tessellation: 6 }, scene), slate, 0, -40, 0);
  const lanternProto = place(CreateSphere('Road lantern proto', { diameter: .36, segments: 6 }, scene), amber, 0, -40, 0);
  const cairnProto = place(CreateCylinder('Trail cairn proto', { diameterTop: .25, diameterBottom: .62, height: 1.05, tessellation: 6 }, scene), road, 0, -40, 0);
  const signPostProto = place(CreateBox('Signpost proto', { width: .22, height: 2.3, depth: .22 }, scene), bark, 0, -40, 0);
  const signArmProto = place(CreateBox('Sign arm proto', { width: 1.35, height: .22, depth: .09 }, scene), road, 0, -40, 0);
  const plankProto = place(CreateBox('Road plank proto', { width: 2.6, height: .12, depth: .55 }, scene), bark, 0, -40, 0);

  const isClearSpot = (x, z) => {
    for (const town of towns) {
      if (Math.hypot(x - town.x, z - town.z) <= town.radius + 3.5) return false;
    }
    for (const site of chapters) {
      if (Math.hypot(x - site.x, z - site.z) <= 10) return false;
    }
    for (const p of places) {
      if (p.kind !== 'town' && Math.hypot(x - p.x, z - p.z) <= 9) return false;
    }
    return true;
  };

  for (const seg of ROADS) {
    const [ax, az] = seg.from;
    const [bx, bz] = seg.to;
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 12) continue;
    const nx = -dz / len;
    const nz = dx / len;
    const step = seg.kind === 'main' ? 32 : 58;
    const count = Math.floor(len / step);

    for (let i = 1; i < count; i++) {
      const t = i / count;
      const cx = ax + dx * t;
      const cz = az + dz * t;
      const offset = seg.width * .68;
      if (seg.kind === 'main') {
        for (const side of [-1, 1]) {
          const px = cx + nx * offset * side;
          const pz = cz + nz * offset * side;
          if (!isClearSpot(px, pz)) continue;
          const py = heightAt(px, pz);
          place(postProto.createInstance('Road post'), slate, px, py + .92, pz);
          const glow = az < -100 || bz < -100 ? bone : amber;
          const cap = place(lanternProto.createInstance('Road lantern'), glow, px, py + 1.9, pz);
          if (glow === bone) cap.scaling.setAll(1.1);
        }
      } else {
        const side = i % 2 ? 1 : -1;
        const px = cx + nx * offset * side;
        const pz = cz + nz * offset * side;
        if (!isClearSpot(px, pz)) continue;
        const py = heightAt(px, pz);
        place(cairnProto.createInstance('Trail cairn'), road, px, py + .52, pz);
        if (px > 120 || pz < -220) {
          const tip = place(lanternProto.createInstance('Trail spore'), spore, px, py + 1.15, pz);
          tip.scaling.setAll(.75);
        }
      }
    }

    // Add weathered timber planks on the Mire and Hollow marsh approach trails.
    if ((ax === -240 && az === -320) || (bx === -240 && bz === -320) || (ax === 200 && az === -20 && bz === 140)) {
      const plankCount = Math.min(28, Math.floor(len / 8));
      const yaw = Math.atan2(dx, dz);
      for (let i = 2; i < plankCount - 1; i++) {
        const t = i / plankCount;
        const px = ax + dx * t;
        const pz = az + dz * t;
        if (!isClearSpot(px, pz)) continue;
        const py = heightAt(px, pz);
        const plank = place(plankProto.createInstance('Marsh plank'), bark, px, py + .08, pz);
        plank.rotation.y = yaw;
      }
    }
  }

  // Crossroads 4-way signposts at major trail junctions outside town centers.
  const junctions = [
    [0, -150, [.2, 1.8, -1.1]],
    [-160, 120, [.6, -1.2, 2.2]],
    [160, 140, [-.5, 1.1, 2.5]],
    [-300, 60, [.3, 2.1]],
    [300, 60, [-.3, -2.1]],
    [0, 280, [0, 1.57, -1.57]]
  ];
  for (const [jx, jz, arms] of junctions) {
    const sx = jx + 4.5;
    const sz = jz + 4.5;
    const sy = heightAt(sx, sz);
    place(signPostProto.createInstance('Crossroad post'), bark, sx, sy + 1.15, sz);
    arms.forEach((angle, idx) => {
      const arm = place(signArmProto.createInstance('Sign arm'), road, sx, sy + 1.7 + idx * .26, sz);
      arm.rotation.y = angle;
    });
  }
}
