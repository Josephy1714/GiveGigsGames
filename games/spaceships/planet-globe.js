// Cube-sphere tiles keep the terrain continuous across the poles and the date line.
const THREE = window.THREE;
const DIVISIONS = 12;
const FACES = [
  (u, v) => [1, v, -u], (u, v) => [-1, v, u],
  (u, v) => [u, 1, -v], (u, v) => [u, -1, v],
  (u, v) => [u, v, 1], (u, v) => [-u, v, -1]
];

export class PlanetGlobe {
  constructor(planet, palette) {
    this.radius = planet.surfaceRadius || 7600;
    this.palette = palette;
    this.group = new THREE.Group();
    this.tiles = new Map();
    this.material = new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.95, flatShading: true
    });
    this.ground = new THREE.Color(palette.ground);
    this.accent = new THREE.Color(palette.accent);
    this.shadow = this.ground.clone().multiplyScalar(0.56);
    this.lastCenter = new THREE.Vector3();
  }

  height(direction) {
    const { x, y, z } = direction;
    const { seed, amp } = this.palette;
    const continents = Math.sin(6 * x + 5 * z + seed) * Math.cos(8 * y - 3 * z + seed);
    const ranges = Math.sin(31 * (x + z) + seed) * Math.cos(27 * y + 17 * x);
    const ridges = 1 - Math.abs(Math.sin(62 * x - 59 * y + 23 * z + seed));
    const detail = Math.sin(220 * x + 181 * y) * Math.cos(198 * z - 244 * y + seed);
    return amp * (145 * continents + 69 * ranges + 48 * ridges ** 3 + 7 * detail);
  }

  update(direction) {
    if (this.lastCenter.distanceToSquared(direction) * this.radius ** 2 < 52 ** 2) return;
    this.lastCenter.copy(direction);
    const needed = new Set();
    const center = new THREE.Vector3();
    const visit = (face, depth, x, y, size, u, v) => {
      center.set(...FACES[face](u + size / 2, v + size / 2)).normalize();
      const distance = center.distanceTo(direction);
      if (depth < 7 && distance < size * 1.45 + 0.014) {
        for (let dy = 0; dy < 2; dy++) {
          for (let dx = 0; dx < 2; dx++) {
            visit(face, depth + 1, x * 2 + dx, y * 2 + dy, size / 2, u + dx * size / 2, v + dy * size / 2);
          }
        }
        return;
      }
      const key = [face, depth, x, y].join('/');
      needed.add(key);
      if (!this.tiles.has(key)) {
        const tile = this.createTile(face, u, v, size);
        this.tiles.set(key, tile);
        this.group.add(tile);
      }
    };

    FACES.forEach((_, face) => visit(face, 0, 0, 0, 2, -1, -1));
    for (const [key, tile] of this.tiles) {
      if (needed.has(key)) continue;
      this.group.remove(tile);
      tile.geometry.dispose();
      this.tiles.delete(key);
    }
  }

  createTile(face, u, v, size) {
    const positions = [];
    const colors = [];
    const indices = [];
    const direction = new THREE.Vector3();
    const point = new THREE.Vector3();
    const color = new THREE.Color();
    const side = DIVISIONS + 1;

    for (let row = 0; row < side; row++) {
      for (let column = 0; column < side; column++) {
        direction.set(...FACES[face](u + column * size / DIVISIONS, v + row * size / DIVISIONS)).normalize();
        const height = this.height(direction);
        point.copy(direction).multiplyScalar(this.radius + height);
        positions.push(point.x, point.y, point.z);
        const band = THREE.MathUtils.clamp((height + 150) / 390, 0, 1);
        color.copy(this.shadow).lerp(this.ground, Math.min(1, band * 1.7));
        color.lerp(this.accent, band ** 3 * 0.57);
        colors.push(color.r, color.g, color.b);
        if (column < DIVISIONS && row < DIVISIONS) {
          const a = row * side + column;
          indices.push(a, a + 1, a + side, a + 1, a + side + 1, a + side);
        }
      }
    }

    // Overlapping skirts cover cracks where terrain tiles have different resolutions.
    const edges = [
      Array.from({ length: side }, (_, i) => i),
      Array.from({ length: side }, (_, i) => i * side + DIVISIONS),
      Array.from({ length: side }, (_, i) => side * side - 1 - i),
      Array.from({ length: side }, (_, i) => (DIVISIONS - i) * side)
    ];
    const skirtDepth = Math.max(3, this.radius * size * 0.055);
    for (const edge of edges) {
      const start = positions.length / 3;
      edge.forEach((index, i) => {
        point.fromArray(positions, index * 3);
        point.setLength(point.length() - skirtDepth);
        positions.push(point.x, point.y, point.z);
        colors.push(...colors.slice(index * 3, index * 3 + 3));
        if (i > 0) indices.push(edge[i - 1], start + i - 1, index, index, start + i - 1, start + i);
      });
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return new THREE.Mesh(geometry, this.material);
  }

  dispose() {
    for (const tile of this.tiles.values()) tile.geometry.dispose();
    this.tiles.clear();
    this.group.clear();
    this.material.dispose();
  }
}
