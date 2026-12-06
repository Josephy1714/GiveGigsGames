/** Pure voxel grid, generators, and raycast. No rendering or physics. */

export const CS = 8;

export const AIR = 0;
export const BEDROCK = 1;
export const STONE = 2;
export const DIRT = 3;
export const CONCRETE = 4;
export const BRICK = 5;
export const TILE = 6;
export const WOOD = 7;
export const METAL = 8;
export const DRYWALL = 9;
export const GRAVEL = 10;
export const IRON = 11;
export const GOLD = 12;
export const URANIUM = 13;
export const LAMP = 14;
export const CRATE = 15;
export const ASPHALT = 16;
export const SLUDGE = 17;

export const BLOCKS = {
  [AIR]: { name: "Air", color: [0, 0, 0], solid: false, hard: 0, scrap: 0 },
  [BEDROCK]: { name: "Bedrock", color: [28, 26, 32], solid: true, hard: Infinity, scrap: 0 },
  [STONE]: { name: "Stone", color: [118, 116, 124], solid: true, hard: 7, scrap: 1 },
  [DIRT]: { name: "Dirt", color: [112, 78, 48], solid: true, hard: 1.6, scrap: 1 },
  [CONCRETE]: { name: "Concrete", color: [142, 144, 148], solid: true, hard: 5.2, scrap: 1 },
  [BRICK]: { name: "Brick", color: [148, 72, 58], solid: true, hard: 4.2, scrap: 1 },
  [TILE]: { name: "Tile", color: [92, 176, 170], solid: true, hard: 2.1, scrap: 1 },
  [WOOD]: { name: "Wood", color: [146, 104, 62], solid: true, hard: 2, scrap: 1 },
  [METAL]: { name: "Metal", color: [168, 174, 184], solid: true, hard: 6.2, scrap: 2 },
  [DRYWALL]: { name: "Drywall", color: [196, 186, 162], solid: true, hard: 1, scrap: 1 },
  [GRAVEL]: { name: "Gravel", color: [96, 90, 82], solid: true, hard: 1.7, scrap: 1 },
  [IRON]: { name: "Iron ore", color: [176, 132, 96], solid: true, hard: 5, scrap: 2 },
  [GOLD]: { name: "Gold ore", color: [212, 170, 64], solid: true, hard: 3.6, scrap: 3 },
  [URANIUM]: { name: "Uranium", color: [126, 214, 72], solid: true, hard: 4, scrap: 3, glow: "green" },
  [LAMP]: { name: "Fluorescent", color: [232, 188, 110], solid: true, hard: 1, scrap: 1, glow: "amber" },
  [CRATE]: { name: "Crate", color: [168, 112, 52], solid: true, hard: 1.1, scrap: 1, loot: true },
  [ASPHALT]: { name: "Asphalt", color: [86, 84, 80], solid: true, hard: 4.4, scrap: 1 },
  [SLUDGE]: { name: "Sludge", color: [58, 110, 48], solid: false, hard: 0.7, scrap: 1, sludge: true },
};

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(text) {
  let h = 2166136261;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export class World {
  constructor(sx, sy, sz) {
    this.sx = sx;
    this.sy = sy;
    this.sz = sz;
    this.blocks = new Uint8Array(sx * sy * sz);
    this.damage = new Map();
    this.lamps = [];
    this.spawn = { x: 8.5, y: 8, z: 8.5 };
    this.secrets = [];
    this.biome = "subway";
    this.seed = 1;
  }

  index(x, y, z) {
    return x + this.sx * (y + this.sy * z);
  }

  inBounds(x, y, z) {
    return x >= 0 && y >= 0 && z >= 0 && x < this.sx && y < this.sy && z < this.sz;
  }

  get(x, y, z) {
    x = Math.floor(x);
    y = Math.floor(y);
    z = Math.floor(z);
    if (!this.inBounds(x, y, z)) return BEDROCK;
    return this.blocks[this.index(x, y, z)];
  }

  solid(x, y, z) {
    return !!BLOCKS[this.get(x, y, z)]?.solid;
  }

  set(x, y, z, id) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || !Number.isInteger(id) || !BLOCKS[id]) return;
    x = Math.floor(x);
    y = Math.floor(y);
    z = Math.floor(z);
    if (!this.inBounds(x, y, z)) return;
    const prev = this.blocks[this.index(x, y, z)];
    if (prev === id) return;
    this.blocks[this.index(x, y, z)] = id;
    this.damage.delete(`${x},${y},${z}`);
    if (prev === LAMP) this.lamps = this.lamps.filter((p) => p.x !== x || p.y !== y || p.z !== z);
    if (id === LAMP) this.lamps.push({ x, y, z });
  }

  fill(id) {
    this.blocks.fill(id);
    this.lamps.length = 0;
    this.damage.clear();
  }

  shell() {
    const { sx, sy, sz } = this;
    for (let z = 0; z < sz; z++) {
      for (let y = 0; y < sy; y++) {
        for (let x = 0; x < sx; x++) {
          if (x === 0 || y === 0 || z === 0 || x === sx - 1 || y === sy - 1 || z === sz - 1) {
            this.set(x, y, z, BEDROCK);
          }
        }
      }
    }
  }

  carveBox(x0, y0, z0, x1, y1, z1) {
    for (let z = z0; z <= z1; z++) {
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          if (this.get(x, y, z) !== BEDROCK) this.set(x, y, z, AIR);
        }
      }
    }
  }

  paintBox(x0, y0, z0, x1, y1, z1, id) {
    for (let z = z0; z <= z1; z++) {
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          if (this.get(x, y, z) !== BEDROCK) this.set(x, y, z, id);
        }
      }
    }
  }

  paintFloor(x0, z0, x1, z1, y, id) {
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        if (!this.solid(x, y + 1, z) && this.get(x, y, z) !== BEDROCK) this.set(x, y, z, id);
      }
    }
  }

  carveSphere(cx, cy, cz, radius) {
    const r = Math.ceil(radius);
    const ix = Math.floor(cx);
    const iy = Math.floor(cy);
    const iz = Math.floor(cz);
    for (let z = iz - r; z <= iz + r; z++) {
      for (let y = iy - r; y <= iy + r; y++) {
        for (let x = ix - r; x <= ix + r; x++) {
          const dx = x + 0.5 - cx;
          const dy = y + 0.5 - cy;
          const dz = z + 0.5 - cz;
          if (dx * dx + dy * dy + dz * dz <= radius * radius && this.get(x, y, z) !== BEDROCK) {
            this.set(x, y, z, AIR);
          }
        }
      }
    }
  }

  columnSurface(x, z, preferY = 8) {
    if (x < 2 || z < 2 || x >= this.sx - 2 || z >= this.sz - 2) return null;
    let best = null;
    for (let y = 2; y < this.sy - 5; y++) {
      if (this.solid(x, y, z) && !this.solid(x, y + 1, z) && !this.solid(x, y + 2, z) && !this.solid(x, y + 3, z)) {
        const surface = { x: x + 0.5, y: y + 1, z: z + 0.5, floor: y };
        if (!best || Math.abs(surface.y - preferY) < Math.abs(best.y - preferY)) best = surface;
      }
    }
    return best;
  }

  findSurfaceNear(x, z, preferY = 8) {
    const cx = Math.floor(x);
    const cz = Math.floor(z);
    let best = null;
    for (let r = 0; r <= 16; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const hit = this.columnSurface(cx + dx, cz + dz, preferY);
          if (!hit) continue;
          const score = Math.abs(hit.y - preferY) + r * 0.15;
          if (!best || score < best.score) best = { ...hit, score };
        }
      }
      if (best && r > 2) break;
    }
    return best || { x: 6.5, y: 8, z: 6.5, floor: 7 };
  }

  randomSurface(rng, preferY = 8) {
    for (let i = 0; i < 80; i++) {
      const x = 3 + Math.floor(rng() * (this.sx - 6));
      const z = 3 + Math.floor(rng() * (this.sz - 6));
      const hit = this.columnSurface(x, z, preferY);
      if (hit) return hit;
    }
    return this.findSurfaceNear(this.sx * 0.5, this.sz * 0.5, preferY);
  }

  countAir() {
    let n = 0;
    for (let i = 0; i < this.blocks.length; i++) if (this.blocks[i] === AIR) n++;
    return n;
  }

  hurt(x, y, z, amount) {
    if (!Number.isFinite(amount) || amount <= 0) return null;
    x = Math.floor(x);
    y = Math.floor(y);
    z = Math.floor(z);
    const id = this.get(x, y, z);
    const info = BLOCKS[id];
    if (!info || !Number.isFinite(info.hard) || info.hard <= 0 || id === AIR) return null;
    const key = `${x},${y},${z}`;
    const next = (this.damage.get(key) || 0) + amount;
    if (next < info.hard) {
      this.damage.set(key, next);
      return { broken: false, id, x, y, z, ratio: next / info.hard };
    }
    this.set(x, y, z, AIR);
    return { broken: true, id, x, y, z, scrap: info.scrap, loot: !!info.loot };
  }

  carveExplosion(cx, cy, cz, radius, power) {
    const r = Math.ceil(radius);
    const ix = Math.floor(cx);
    const iy = Math.floor(cy);
    const iz = Math.floor(cz);
    const broken = [];
    const dirty = new Set();
    for (let z = iz - r; z <= iz + r; z++) {
      for (let y = iy - r; y <= iy + r; y++) {
        for (let x = ix - r; x <= ix + r; x++) {
          const dx = x + 0.5 - cx;
          const dy = y + 0.5 - cy;
          const dz = z + 0.5 - cz;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (dist > radius) continue;
          const fall = 1 - dist / Math.max(0.001, radius);
          const hit = this.hurt(x, y, z, power * (0.35 + fall));
          if (hit?.broken) {
            broken.push(hit);
            dirty.add(chunkKey(x, y, z));
          }
        }
      }
    }
    return { broken, dirty };
  }
}

export function chunkKey(x, y, z) {
  return `${Math.floor(x / CS)},${Math.floor(y / CS)},${Math.floor(z / CS)}`;
}

export function chunkOrigin(key) {
  const [cx, cy, cz] = key.split(",").map(Number);
  return { cx, cy, cz, x0: cx * CS, y0: cy * CS, z0: cz * CS };
}

export function eachChunkKey(world) {
  const keys = [];
  for (let cz = 0; cz * CS < world.sz; cz++) {
    for (let cy = 0; cy * CS < world.sy; cy++) {
      for (let cx = 0; cx * CS < world.sx; cx++) keys.push(`${cx},${cy},${cz}`);
    }
  }
  return keys;
}

const FACES = [
  { dir: [1, 0, 0], verts: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], row: 1 },
  { dir: [-1, 0, 0], verts: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], row: 1 },
  { dir: [0, 1, 0], verts: [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]], row: 0 },
  { dir: [0, -1, 0], verts: [[0, 0, 1], [1, 0, 1], [1, 0, 0], [0, 0, 0]], row: 2 },
  { dir: [0, 0, 1], verts: [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]], row: 1 },
  { dir: [0, 0, -1], verts: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]], row: 1 },
];

// Cave rock is sampled on the voxel lattice and polygonized as a continuous
// iso-surface. The source cells remain discrete, so mining and save data keep
// their voxel precision while rock silhouettes stop reading as stacked boxes.
const TETRAHEDRA = [
  [0, 5, 1, 6], [0, 1, 2, 6], [0, 2, 3, 6],
  [0, 3, 7, 6], [0, 7, 4, 6], [0, 4, 5, 6],
];
const CORNERS = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
const SMOOTH_CAVE_ROCK = new Set([BEDROCK, STONE, DIRT, GRAVEL]);

function smoothCaveGeometry(world, x0, y0, z0, x1, y1, z1) {
  const positions = [], normals = [], uvs = [], indices = [];
  const nx = x1 - x0 + 1, ny = y1 - y0 + 1, nz = z1 - z0 + 1;
  const samples = new Array(nx * ny * nz);
  const sampleIndex = (x, y, z) => (x - x0) + nx * ((y - y0) + ny * (z - z0));
  const idAt = (x, y, z) => world.get(x, y, z);
  const solidAt = (x, y, z) => SMOOTH_CAVE_ROCK.has(idAt(x, y, z)) ? 1 : 0;
  const gradientAt = (x, y, z) => {
    const gx = solidAt(x + 1, y, z) - solidAt(x - 1, y, z);
    const gy = solidAt(x, y + 1, z) - solidAt(x, y - 1, z);
    const gz = solidAt(x, y, z + 1) - solidAt(x, y, z - 1);
    const length = Math.hypot(gx, gy, gz) || 1;
    return [-gx / length, -gy / length, -gz / length];
  };
  const sample = (x, y, z, id = idAt(x, y, z)) => {
    const index = sampleIndex(x, y, z);
    if (samples[index]) return samples[index];
    const value = { p: [x + 0.5, y + 0.5, z + 0.5], n: gradientAt(x, y, z), inside: SMOOTH_CAVE_ROCK.has(id), id };
    samples[index] = value;
    return value;
  };
  const edge = (a, b) => {
    const p = a.p.map((v, i) => (v + b.p[i]) * 0.5);
    const n = a.n.map((v, i) => v + b.n[i]);
    const len = Math.hypot(...n) || 1;
    return { p, n: n.map((v) => v / len), id: a.inside ? a.id : b.id };
  };
  const emit = (a, b, c, outward, origin) => {
    const cross = [
      (b.p[1] - a.p[1]) * (c.p[2] - a.p[2]) - (b.p[2] - a.p[2]) * (c.p[1] - a.p[1]),
      (b.p[2] - a.p[2]) * (c.p[0] - a.p[0]) - (b.p[0] - a.p[0]) * (c.p[2] - a.p[2]),
      (b.p[0] - a.p[0]) * (c.p[1] - a.p[1]) - (b.p[1] - a.p[1]) * (c.p[0] - a.p[0]),
    ];
    const facing = cross.reduce((sum, value, axis) => sum + value * outward[axis], 0);
    // Babylon's left-handed meshes wind clockwise when viewed from the front.
    if (facing > 0) [b, c] = [c, b];
    const length = Math.hypot(...cross);
    const faceNormal = cross.map((value) => (facing > 0 ? value : -value) / length);
    const id = a.id;
    const [nx, ny, nz] = faceNormal.map(Math.abs);
    const horizontal = ny >= Math.max(nx, nz);
    const uAxis = !horizontal && nx > nz ? 2 : 0;
    const vAxis = horizontal ? 2 : 1;
    const row = horizontal ? (faceNormal[1] > 0 ? 0 : 2) : 1;
    const base = positions.length / 3;
    for (const v of [a, b, c]) {
      positions.push(...v.p);
      normals.push(...(v.n.some(Boolean) ? v.n : faceNormal));
      const u = (id + 0.12 + (v.p[uAxis] - origin[uAxis]) * 0.76) / 18;
      const texV = (row + 0.18 + (1 - v.p[vAxis] + origin[vAxis]) * 0.64) / 3;
      uvs.push(u, texV);
    }
    indices.push(base, base + 1, base + 2);
  };
  for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const ids = CORNERS.map(([dx, dy, dz]) => idAt(x + dx, y + dy, z + dz));
    const firstSolid = SMOOTH_CAVE_ROCK.has(ids[0]);
    if (ids.every((id) => SMOOTH_CAVE_ROCK.has(id) === firstSolid)) continue;
    const cube = CORNERS.map(([dx, dy, dz], i) => sample(x + dx, y + dy, z + dz, ids[i]));
    for (const tet of TETRAHEDRA) {
      const inside = tet.filter((i) => cube[i].inside).map((i) => cube[i]);
      const outside = tet.filter((i) => !cube[i].inside).map((i) => cube[i]);
      if (!inside.length || !outside.length) continue;
      const outward = [0, 1, 2].map((axis) =>
        outside.reduce((sum, v) => sum + v.p[axis], 0) / outside.length -
        inside.reduce((sum, v) => sum + v.p[axis], 0) / inside.length);
      const origin = cube[0].p;
      if (inside.length === 1) emit(edge(inside[0], outside[0]), edge(inside[0], outside[1]), edge(inside[0], outside[2]), outward, origin);
      else if (inside.length === 3) emit(edge(outside[0], inside[0]), edge(outside[0], inside[1]), edge(outside[0], inside[2]), outward, origin);
      else if (inside.length === 2) {
        const ac = edge(inside[0], outside[0]), ad = edge(inside[0], outside[1]);
        const bc = edge(inside[1], outside[0]), bd = edge(inside[1], outside[1]);
        emit(ac, ad, bc, outward, origin);
        emit(ad, bd, bc, outward, origin);
      }
    }
  }
  return { positions, normals, uvs, indices };
}

export function chunkGeometry(world, key) {
  const { x0, y0, z0 } = chunkOrigin(key);
  const x1 = Math.min(world.sx, x0 + CS);
  const y1 = Math.min(world.sy, y0 + CS);
  const z1 = Math.min(world.sz, z0 + CS);
  const positions = [];
  const normals = [];
  const uvs = [];
  const glowPositions = [];
  const glowNormals = [];
  const glowUvs = [];
  const sludgePositions = [];
  const sludgeNormals = [];
  const typeCount = 18;

  const pushFace = (bucketP, bucketN, bucketC, x, y, z, face, id) => {
    const row = face.row;
    const u0 = (id + 0.12) / typeCount;
    const u1 = (id + 0.88) / typeCount;
    const v0 = (row + 0.18) / 3;
    const v1 = (row + 0.82) / 3;
    const uv = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]];
    for (let i = 0; i < 4; i++) {
      const v = face.verts[i];
      bucketP.push(x + v[0], y + v[1], z + v[2]);
      bucketN.push(face.dir[0], face.dir[1], face.dir[2]);
      bucketC.push(uv[i][0], uv[i][1]);
    }
    const base = bucketP.length / 3 - 4;
    if (face.dir[1] === 0) return [base, base + 2, base + 1, base, base + 3, base + 2];
    return [base, base + 1, base + 2, base, base + 2, base + 3];
  };

  const indices = [];
  const glowIndices = [];
  const sludgeIndices = [];
  const smooth = world.biome === "cave"
    ? smoothCaveGeometry(world, x0, y0, z0, x1, y1, z1)
    : { positions: [], normals: [], uvs: [], indices: [] };

  for (let z = z0; z < z1; z++) {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const id = world.get(x, y, z);
        const info = BLOCKS[id];
        if (!info || id === AIR) continue;
        if (world.biome === "cave" && SMOOTH_CAVE_ROCK.has(id)) continue;
        if (info.sludge) {
          const yTop = y + 0.22;
          const quad = [[0.08, yTop, 0.92], [0.92, yTop, 0.92], [0.92, yTop, 0.08], [0.08, yTop, 0.08]];
          const base = sludgePositions.length / 3;
          for (const v of quad) {
            sludgePositions.push(x + v[0], v[1], z + v[2]);
            sludgeNormals.push(0, 1, 0);
          }
          sludgeIndices.push(base, base + 2, base + 1, base, base + 3, base + 2);
          continue;
        }
        if (!info.solid) continue;
        for (const face of FACES) {
          const nx = x + face.dir[0];
          const ny = y + face.dir[1];
          const nz = z + face.dir[2];
          if (world.solid(nx, ny, nz)) continue;
          if (info.glow) glowIndices.push(...pushFace(glowPositions, glowNormals, glowUvs, x, y, z, face, id));
          else indices.push(...pushFace(positions, normals, uvs, x, y, z, face, id));
        }
      }
    }
  }

  return {
    opaque: { positions, normals, uvs, indices },
    glow: { positions: glowPositions, normals: glowNormals, uvs: glowUvs, indices: glowIndices },
    sludge: { positions: sludgePositions, normals: sludgeNormals, indices: sludgeIndices },
    smooth,
  };
}

export function greedyBoxes(world, key) {
  const { x0, y0, z0 } = chunkOrigin(key);
  const x1 = Math.min(world.sx, x0 + CS);
  const y1 = Math.min(world.sy, y0 + CS);
  const z1 = Math.min(world.sz, z0 + CS);
  const sx = x1 - x0;
  const sy = y1 - y0;
  const sz = z1 - z0;
  const vis = new Uint8Array(sx * sy * sz);
  const at = (x, y, z) => x + sx * (y + sy * z);
  const solidAt = (x, y, z) => world.solid(x0 + x, y0 + y, z0 + z);
  const boxes = [];
  for (let y = 0; y < sy; y++) {
    for (let z = 0; z < sz; z++) {
      for (let x = 0; x < sx; x++) {
        if (vis[at(x, y, z)] || !solidAt(x, y, z)) continue;
        let w = 1;
        while (x + w < sx && !vis[at(x + w, y, z)] && solidAt(x + w, y, z)) w++;
        let d = 1;
        outerZ: while (z + d < sz) {
          for (let k = 0; k < w; k++) {
            if (vis[at(x + k, y, z + d)] || !solidAt(x + k, y, z + d)) break outerZ;
          }
          d++;
        }
        let h = 1;
        outerY: while (y + h < sy) {
          for (let dz = 0; dz < d; dz++) {
            for (let dx = 0; dx < w; dx++) {
              if (vis[at(x + dx, y + h, z + dz)] || !solidAt(x + dx, y + h, z + dz)) break outerY;
            }
          }
          h++;
        }
        for (let iy = 0; iy < h; iy++) {
          for (let iz = 0; iz < d; iz++) {
            for (let ix = 0; ix < w; ix++) vis[at(x + ix, y + iy, z + iz)] = 1;
          }
        }
        boxes.push({ x: x0 + x, y: y0 + y, z: z0 + z, w, h, d });
      }
    }
  }
  return boxes;
}

function facingYaw(world, x, y, z) {
  let bestYaw = 0.4;
  let best = -1;
  const iy = Math.floor(y);
  for (let i = 0; i < 24; i++) {
    const yaw = (i / 24) * Math.PI * 2;
    const sx = Math.sin(yaw);
    const sz = Math.cos(yaw);
    const hit = raycast(world, x, y, z, sx, -0.08, sz, 28);
    const dist = hit ? hit.dist : 28;
    let floor = 0;
    for (let step = 2; step <= 14; step += 2) {
      const ix = Math.floor(x + sx * step);
      const iz = Math.floor(z + sz * step);
      for (let dy = 1; dy >= -2; dy--) {
        if (world.get(ix, iy + dy, iz) === AIR && world.solid(ix, iy + dy - 1, iz)) {
          floor += 1;
          break;
        }
      }
    }
    const score = dist + floor * 4;
    if (score > best) {
      best = score;
      bestYaw = yaw;
    }
  }
  return bestYaw;
}

export function raycast(world, ox, oy, oz, dx, dy, dz, maxDist) {
  const len = Math.hypot(dx, dy, dz) || 1;
  dx /= len;
  dy /= len;
  dz /= len;
  let x = Math.floor(ox);
  let y = Math.floor(oy);
  let z = Math.floor(oz);
  const stepX = dx >= 0 ? 1 : -1;
  const stepY = dy >= 0 ? 1 : -1;
  const stepZ = dz >= 0 ? 1 : -1;
  const tDeltaX = dx === 0 ? Infinity : Math.abs(1 / dx);
  const tDeltaY = dy === 0 ? Infinity : Math.abs(1 / dy);
  const tDeltaZ = dz === 0 ? Infinity : Math.abs(1 / dz);
  const frac = (v) => v - Math.floor(v);
  let tMaxX = dx === 0 ? Infinity : (dx > 0 ? 1 - frac(ox) : frac(ox) || 1) * tDeltaX;
  let tMaxY = dy === 0 ? Infinity : (dy > 0 ? 1 - frac(oy) : frac(oy) || 1) * tDeltaY;
  let tMaxZ = dz === 0 ? Infinity : (dz > 0 ? 1 - frac(oz) : frac(oz) || 1) * tDeltaZ;
  let prev = null;
  let dist = 0;
  for (let i = 0; i < 192; i++) {
    if (world.solid(x, y, z)) return { x, y, z, prev, dist, id: world.get(x, y, z) };
    if (tMaxX <= tMaxY && tMaxX <= tMaxZ) {
      if (tMaxX > maxDist) return null;
      prev = { x, y, z };
      dist = tMaxX;
      x += stepX;
      tMaxX += tDeltaX;
    } else if (tMaxY <= tMaxZ) {
      if (tMaxY > maxDist) return null;
      prev = { x, y, z };
      dist = tMaxY;
      y += stepY;
      tMaxY += tDeltaY;
    } else {
      if (tMaxZ > maxDist) return null;
      prev = { x, y, z };
      dist = tMaxZ;
      z += stepZ;
      tMaxZ += tDeltaZ;
    }
  }
  return null;
}

function touchesAir(world, x, y, z) {
  return !world.solid(x + 1, y, z) || !world.solid(x - 1, y, z) || !world.solid(x, y + 1, z)
    || !world.solid(x, y - 1, z) || !world.solid(x, y, z + 1) || !world.solid(x, y, z - 1);
}

function vein(world, rng, id, count) {
  for (let i = 0; i < count; i++) {
    const x = 3 + Math.floor(rng() * (world.sx - 6));
    const y = 3 + Math.floor(rng() * (world.sy - 8));
    const z = 3 + Math.floor(rng() * (world.sz - 6));
    if (!world.solid(x, y, z) || world.get(x, y, z) === BEDROCK) continue;
    if (!touchesAir(world, x, y, z)) continue;
    world.set(x, y, z, id);
    if (world.solid(x + 1, y, z) && world.get(x + 1, y, z) !== BEDROCK && rng() > 0.4) world.set(x + 1, y, z, id);
    if (world.solid(x, y - 1, z) && world.get(x, y - 1, z) !== BEDROCK && rng() > 0.55) world.set(x, y - 1, z, id);
  }
}

function placeProps(world, rng, preferY) {
  world.secrets = [];
  const kinds = ["walkman", "vhs", "cube"];
  for (let i = 0; i < 3; i++) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const spot = world.randomSurface(rng, preferY + (i === 2 ? 8 : 0));
      const farSpawn = Math.hypot(spot.x - world.spawn.x, spot.z - world.spawn.z) > 9;
      const farOther = world.secrets.every((s) => Math.hypot(s.x - spot.x, s.z - spot.z) > 8);
      if (!farSpawn || !farOther) continue;
      world.secrets.push({ x: spot.x, y: spot.y + 0.85, z: spot.z, kind: kinds[i] });
      break;
    }
  }
  for (let i = 0; i < 7; i++) {
    const spot = world.randomSurface(rng, preferY);
    if (Math.hypot(spot.x - world.spawn.x, spot.z - world.spawn.z) < 4) continue;
    const x = Math.floor(spot.x);
    const y = Math.floor(spot.y);
    const z = Math.floor(spot.z);
    if (!world.solid(x, y, z) && world.solid(x, y - 1, z)) world.set(x, y, z, CRATE);
  }
}

function genSubway(world, rng) {
  world.fill(CONCRETE);
  world.carveBox(3, 8, 20, 44, 13, 28);
  world.paintFloor(3, 20, 44, 28, 7, TILE);
  world.paintBox(3, 7, 24, 44, 7, 27, GRAVEL);
  for (let x = 4; x <= 43; x += 2) {
    world.set(x, 7, 24, METAL);
    world.set(x, 7, 27, METAL);
  }
  world.paintBox(3, 8, 20, 44, 8, 22, TILE);
  world.carveBox(4, 9, 20, 43, 13, 22);
  for (let x = 4; x <= 43; x++) world.set(x, 8, 22, METAL);
  for (let x = 8; x <= 40; x += 8) {
    if (world.get(x, 12, 20) === AIR) world.set(x, 12, 20, LAMP);
  }

  const rooms = [
    [4, 8, 5, 14, 12, 16],
    [18, 8, 32, 30, 12, 42],
    [34, 8, 6, 44, 12, 16],
  ];
  for (const r of rooms) {
    world.carveBox(r[0], r[1], r[2], r[3], r[4], r[5]);
    world.paintFloor(r[0], r[2], r[3], r[5], r[1] - 1, WOOD);
  }
  world.carveBox(8, 9, 16, 11, 12, 20);
  world.carveBox(22, 9, 28, 25, 12, 32);
  world.carveBox(36, 9, 16, 39, 12, 20);

  for (let i = 0; i < 8; i++) {
    const x = 40;
    const y = 8 + i;
    const z = 28 + i;
    world.paintBox(x, y, z, x + 2, y, z + 1, TILE);
    world.carveBox(x, y + 1, z, x + 2, y + 3, z + 1);
  }
  world.carveBox(8, 18, 30, 42, 22, 40);
  world.paintFloor(8, 30, 42, 40, 17, DRYWALL);
  for (let x = 12; x <= 40; x += 7) world.set(x, 22, 34, LAMP);
  world.carveBox(40, 16, 35, 42, 18, 37);

  for (let y = 30; y >= 24; y--) world.paintBox(2, y, 2, 45, y, 45, y > 27 ? ASPHALT : CONCRETE);
  vein(world, rng, IRON, 10);
  vein(world, rng, GOLD, 4);
  world.shell();
  world.spawn = world.findSurfaceNear(22, 21, 9);
}

function genSewer(world, rng) {
  world.fill(BRICK);
  let x = 8;
  let y = 10;
  let z = 8;
  for (let worm = 0; worm < 3; worm++) {
    x = 6 + Math.floor(rng() * 10);
    y = 8 + Math.floor(rng() * 4);
    z = 6;
    for (let i = 0; i < 90; i++) {
      world.carveSphere(x, y, z, 2.2);
      const turn = rng();
      if (turn < 0.5) x += rng() < 0.5 ? -1 : 1;
      else if (turn < 0.75) y += rng() < 0.5 ? -1 : 1;
      else z += 1;
      if (rng() < 0.2) z += rng() < 0.5 ? -1 : 1;
      x = Math.max(4, Math.min(world.sx - 5, x));
      y = Math.max(5, Math.min(18, y));
      z = Math.max(4, Math.min(world.sz - 5, z));
    }
  }
  world.carveBox(8, 7, 8, 18, 13, 18);
  world.carveBox(28, 12, 24, 40, 20, 36);
  world.carveBox(18, 7, 18, 22, 20, 22);
  for (let z = 4; z < world.sz - 4; z++) {
    for (let x = 4; x < world.sx - 4; x++) {
      for (let y = 4; y < 16; y++) {
        if (world.get(x, y, z) === AIR && world.solid(x, y - 1, z) && rng() < 0.55) world.set(x, y, z, SLUDGE);
      }
    }
  }
  vein(world, rng, IRON, 8);
  vein(world, rng, GOLD, 5);
  world.shell();
  world.spawn = world.findSurfaceNear(12, 12, 9);
  const pad = world.spawn;
  const fx = Math.floor(pad.x);
  const fz = Math.floor(pad.z);
  const fy = pad.floor;
  for (let dz = -5; dz <= 5; dz++) {
    for (let dx = -5; dx <= 5; dx++) {
      const d2 = dx * dx + dz * dz;
      if (d2 > 26) continue;
      world.set(fx + dx, fy, fz + dz, d2 > 16 ? METAL : BRICK);
      for (let h = 1; h <= 3; h++) {
        if (world.get(fx + dx, fy + h, fz + dz) === SLUDGE) world.set(fx + dx, fy + h, fz + dz, AIR);
      }
    }
  }
}

function genShelter(world, rng) {
  world.fill(CONCRETE);
  for (let gz = 0; gz < 3; gz++) {
    for (let gx = 0; gx < 3; gx++) {
      const x0 = 4 + gx * 14;
      const z0 = 4 + gz * 14;
      world.carveBox(x0, 8, z0, x0 + 10, 12, z0 + 10);
      world.paintFloor(x0, z0, x0 + 10, z0 + 10, 7, WOOD);
      if ((gx + gz) % 2 === 0) world.set(x0 + 5, 12, z0 + 5, LAMP);
      if (world.get(x0 + 9, 10, z0 + 8) === AIR) world.set(x0 + 9, 10, z0 + 8, LAMP);
      for (let bz = 1; bz <= 8; bz += 3) {
        if (bz >= 4 && bz <= 6) continue;
        const x = x0 + 1;
        const z = z0 + bz;
        if (world.get(x, 8, z) !== AIR || !world.solid(x, 7, z)) continue;
        world.set(x, 8, z, WOOD);
        if (world.get(x, 8, z + 1) === AIR && world.solid(x, 7, z + 1)) world.set(x, 8, z + 1, WOOD);
      }
      if (world.get(x0 + 8, 8, z0 + 1) === AIR && world.solid(x0 + 8, 7, z0 + 1)) world.set(x0 + 8, 8, z0 + 1, CRATE);
      if (gx === 1 && gz === 1) {
        world.paintBox(x0 + 2, 8, z0 + 2, x0 + 8, 11, z0 + 4, GRAVEL);
        world.carveBox(x0 + 2, 8, z0 + 2, x0 + 8, 10, z0 + 3);
      }
    }
  }
  for (let g = 0; g < 3; g++) {
    const a = 4 + g * 14 + 4;
    world.carveBox(a, 8, 14, a + 2, 11, 18);
    world.carveBox(a, 8, 28, a + 2, 11, 32);
    world.carveBox(14, 8, a, 18, 11, a + 2);
    world.carveBox(28, 8, a, 32, 11, a + 2);
  }
  world.carveBox(20, 13, 20, 28, 18, 28);
  world.paintFloor(20, 20, 28, 28, 12, DRYWALL);
  world.carveBox(23, 12, 23, 25, 13, 25);
  for (let i = 0; i < 8; i++) {
    const x = 6 + Math.floor(rng() * 34);
    const z = 6 + Math.floor(rng() * 34);
    const y = 9;
    if (world.get(x, y, z) === AIR && world.solid(x, y - 1, z)) world.set(x, y, z, DRYWALL);
  }
  vein(world, rng, IRON, 6);
  vein(world, rng, GOLD, 3);
  world.shell();
  world.spawn = world.findSurfaceNear(8, 8, 8);
}

function genCave(world, rng) {
  world.fill(STONE);
  const path = [];
  let x = 10;
  let y = 10;
  let z = 8;
  for (let worm = 0; worm < 4; worm++) {
    x = 8 + Math.floor(rng() * 12);
    y = 8 + Math.floor(rng() * 6);
    z = 6;
    for (let i = 0; i < 70; i++) {
      const radius = 2.4 + rng() * 1.3;
      world.carveSphere(x, y, z, radius);
      path.push(x, y, z, radius);
      x += Math.floor(rng() * 3) - 1;
      y += Math.floor(rng() * 3) - 1;
      z += rng() < 0.65 ? 1 : Math.floor(rng() * 3) - 1;
      x = Math.max(4, Math.min(world.sx - 5, x));
      y = Math.max(5, Math.min(22, y));
      z = Math.max(4, Math.min(world.sz - 5, z));
    }
  }
  for (let z = 6; z < world.sz - 6; z++) {
    for (let x = 6; x < world.sx - 6; x++) {
      for (let y = 4; y < 20; y++) {
        if (world.get(x, y, z) === AIR && world.get(x, y - 1, z) === STONE && rng() < 0.35) world.set(x, y - 1, z, DIRT);
      }
    }
  }
  vein(world, rng, IRON, 14);
  vein(world, rng, GOLD, 8);
  vein(world, rng, URANIUM, 7);
  smoothCaveFloor(world);
  layCavePath(world, path);
  // Carve after laying tunnel paths so their floors cannot hang across the arena.
  world.carveSphere(28, 12, 26, 8);
  world.carveSphere(30, 14, 24, 5);
  world.shell();
  // Start on the lip of the main chamber with its open floor in view.
  world.spawn = world.findSurfaceNear(27, 22, 5);
  world.lookYaw = Math.atan2(28 - world.spawn.x, 26 - world.spawn.z);
}

function smoothCaveFloor(world) {
  const drops = [];
  for (let z = 2; z < world.sz - 2; z++) {
    for (let x = 2; x < world.sx - 2; x++) {
      for (let y = 4; y < 22; y++) {
        const here = world.get(x, y, z);
        if (here <= AIR || here === BEDROCK || world.get(x, y - 1, z) !== AIR) continue;
        let hold = 0;
        if (world.solid(x + 1, y, z)) hold += 1;
        if (world.solid(x - 1, y, z)) hold += 1;
        if (world.solid(x, y, z + 1)) hold += 1;
        if (world.solid(x, y, z - 1)) hold += 1;
        if (world.solid(x, y + 1, z)) hold += 1;
        if (hold <= 1) drops.push(x, y, z);
      }
    }
  }
  for (let i = 0; i < drops.length; i += 3) world.set(drops[i], drops[i + 1], drops[i + 2], AIR);
}

function layCavePath(world, path) {
  for (let i = 0; i < path.length; i += 4) {
    const cx = path[i];
    const cy = path[i + 1];
    const cz = path[i + 2];
    const fy = Math.max(2, Math.floor(cy - path[i + 3] + 1.15));
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const x = cx + dx;
        const z = cz + dz;
        if (!world.inBounds(x, fy + 2, z)) continue;
        for (let h = 1; h <= 2; h++) {
          const id = world.get(x, fy + h, z);
          if (id !== AIR && id !== BEDROCK && id !== DIRT && id !== LAMP) world.set(x, fy + h, z, AIR);
        }
        if (world.get(x, fy + 1, z) !== AIR) continue;
        if (world.get(x, fy, z) !== BEDROCK) world.set(x, fy, z, DIRT);
      }
    }
    if ((i / 4) % 8 === 0) {
      const lx = cx + 2;
      const ly = fy + 1;
      if (world.inBounds(lx, ly, cz) && world.get(lx, ly, cz) === AIR) world.set(lx, ly, cz, LAMP);
    }
  }
  bridgeCavePath(world);
  bridgeCavePath(world);
}

function bridgeCavePath(world) {
  const fills = [];
  for (let z = 2; z < world.sz - 2; z++) {
    for (let x = 2; x < world.sx - 2; x++) {
      for (let y = 3; y < 22; y++) {
        if (world.get(x, y, z) !== AIR || world.get(x, y + 1, z) !== AIR) continue;
        const across = world.get(x - 1, y, z) === DIRT && world.get(x + 1, y, z) === DIRT;
        const along = world.get(x, y, z - 1) === DIRT && world.get(x, y, z + 1) === DIRT;
        if (across || along) fills.push(x, y, z);
      }
    }
  }
  for (let i = 0; i < fills.length; i += 3) world.set(fills[i], fills[i + 1], fills[i + 2], DIRT);
}

function genMorgue(world, rng) {
  world.fill(DRYWALL);
  for (let gz = 0; gz < 3; gz++) {
    for (let gx = 0; gx < 3; gx++) {
      const x0 = 4 + gx * 14;
      const z0 = 4 + gz * 14;
      world.carveBox(x0, 8, z0, x0 + 10, 12, z0 + 10);
      world.paintFloor(x0, z0, x0 + 10, z0 + 10, 7, TILE);
      if ((gx + gz) % 2 === 0) world.set(x0 + 5, 12, z0 + 5, LAMP);
      // drawer wall: two stacked metal fronts with a gap, so they read as drawers.
      for (let d = 0; d < 4; d++) {
        const x = x0 + 1 + d * 2;
        world.set(x, 8, z0, METAL);
        world.set(x, 10, z0, METAL);
      }
      if (gx === 1 && gz === 1) {
        world.carveBox(x0 + 3, 6, z0 + 3, x0 + 7, 8, z0 + 7);
        world.paintFloor(x0 + 3, z0 + 3, x0 + 7, z0 + 7, 5, ASPHALT);
      }
    }
  }
  for (let g = 0; g < 3; g++) {
    const a = 4 + g * 14 + 4;
    world.carveBox(a, 8, 14, a + 2, 11, 18);
    world.carveBox(a, 8, 28, a + 2, 11, 32);
    world.carveBox(14, 8, a, 18, 11, a + 2);
    world.carveBox(28, 8, a, 32, 11, a + 2);
  }
  for (let i = 0; i < 10; i++) {
    const x = 6 + Math.floor(rng() * 34);
    const z = 6 + Math.floor(rng() * 34);
    const y = 9;
    if (world.get(x, y, z) === AIR && world.solid(x, y - 1, z)) world.set(x, y, z, WOOD);
  }
  vein(world, rng, IRON, 5);
  vein(world, rng, GOLD, 2);
  world.shell();
  world.spawn = world.findSurfaceNear(8, 8, 8);
}

function genFoundry(world, rng) {
  world.fill(STONE);
  world.carveBox(4, 8, 4, 44, 13, 44);
  world.paintFloor(4, 4, 44, 44, 7, ASPHALT);
  // Crucible channels: one-block uranium lines. Standing on them burns.
  for (let x = 4; x <= 44; x += 10) {
    world.paintBox(x, 7, 4, x, 7, 44, URANIUM);
  }
  for (let z = 4; z <= 44; z += 10) {
    world.paintBox(4, 7, z, 44, 7, z, URANIUM);
  }
  // Catwalk ribs: narrow metal walkways on support posts, hop up for a vantage.
  for (let x = 8; x <= 32; x += 8) {
    world.paintFloor(x, 10, x, 38, 9, METAL);
    for (let z = 12; z <= 36; z += 8) {
      world.set(x, 7, z, METAL);
      world.set(x, 8, z, METAL);
      if (z % 16 === 4) world.set(x, 10, z, LAMP);
    }
  }
  // Furnace rooms on the edges.
  world.carveBox(4, 8, 4, 12, 13, 12);
  world.paintFloor(4, 4, 12, 12, 7, METAL);
  world.carveBox(36, 8, 36, 44, 13, 44);
  world.paintFloor(36, 36, 44, 44, 7, METAL);
  for (let i = 0; i < 6; i++) {
    const x = 6 + Math.floor(rng() * 34);
    const z = 6 + Math.floor(rng() * 34);
    if (world.get(x, 8, z) === AIR && world.solid(x, 7, z)) world.set(x, 8, z, CRATE);
  }
  vein(world, rng, IRON, 16);
  vein(world, rng, GOLD, 8);
  vein(world, rng, URANIUM, 12);
  world.shell();
  world.spawn = world.findSurfaceNear(10, 10, 9);
  const sx = Math.floor(world.spawn.x);
  const sz = Math.floor(world.spawn.z);
  const sy = world.spawn.floor;
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (world.get(sx + dx, sy, sz + dz) === URANIUM) world.set(sx + dx, sy, sz + dz, ASPHALT);
    }
  }
}

export function generateWorld(biome, seed) {
  const world = new World(48, 32, 48);
  world.biome = biome;
  world.seed = seed >>> 0;
  const rng = mulberry32(world.seed);
  if (biome === "sewer") genSewer(world, rng);
  else if (biome === "shelter") genShelter(world, rng);
  else if (biome === "cave") genCave(world, rng);
  else if (biome === "morgue") genMorgue(world, rng);
  else if (biome === "foundry") genFoundry(world, rng);
  else genSubway(world, rng);
  const prefer = world.spawn.y;
  placeProps(world, rng, prefer);
  const sx = Math.floor(world.spawn.x);
  const sy = Math.floor(world.spawn.y);
  const sz = Math.floor(world.spawn.z);
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (world.get(sx + dx, sy, sz + dz) === SLUDGE) world.set(sx + dx, sy, sz + dz, AIR);
    }
  }
  world.spawn.y += 0.95;
  if (biome === "morgue") world.lookYaw = Math.PI;
  else if (world.lookYaw == null && biome !== "subway" && biome !== "sewer") {
    world.lookYaw = facingYaw(world, world.spawn.x, world.spawn.y + 0.62, world.spawn.z);
  }
  if (biome === "cave" && world.lookYaw != null) {
    const dx = Math.sin(world.lookYaw);
    const dz = Math.cos(world.lookYaw);
    hangLamp(world, world.spawn.x + dx * 7, world.spawn.z + dz * 7);
    hangLamp(world, world.spawn.x + dx * 14, world.spawn.z + dz * 14);
  }
  hangLamp(world, world.spawn.x + 8, world.spawn.z + 2);
  hangLamp(world, world.spawn.x - 7, world.spawn.z + 4);
  hangLamp(world, world.spawn.x + 3, world.spawn.z + 9);
  return world;
}

function hangLamp(world, x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  if (!world.inBounds(ix, 2, iz)) return;
  let y = Math.floor(world.spawn.y) + 1;
  while (y < world.sy - 1 && !world.solid(ix, y, iz)) y += 1;
  if (y >= world.sy - 1 || world.get(ix, y, iz) === BEDROCK) return;
  if (y - world.spawn.y < 2.6) return;
  world.set(ix, y, iz, LAMP);
}
