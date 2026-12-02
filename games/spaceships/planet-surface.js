// Deterministic Planetary Surface Expedition with Biome Props, Landed Starship, Terrain-Hugging Rover, and Jump Jets
import { PlanetGlobe } from './planet-globe.js';
import { ShipBuilder } from './ship-builder.js';

const THREE = window.THREE;

const PLANET_SCENES = {
  Ember: {
    ground: 0x8f432b,
    accent: 0xffa652,
    sky: 0x4a1d35,
    resource: 0xffc66d,
    seed: 1.1,
    amp: 1.25,
    biome: 'lava',
    fog: 0.00030, cruise: 150, climb: 230, boost: 840,
    airglow: 0xff6b2b,
    blurb: 'Volcanic rift with glowing lava pools and drifting embers. Thick hot air.'
  },
  Azure: {
    ground: 0x2f5f5a,
    accent: 0x67e8f9,
    sky: 0x13426c,
    resource: 0x70f2ff,
    seed: 2.3,
    amp: 1.0,
    biome: 'crystal',
    fog: 0.00025, cruise: 140, climb: 215, boost: 820,
    airglow: 0x38bdf8,
    blurb: 'Oceanic archipelago with crystal spires rising over shallow lagoons.'
  },
  Viridian: {
    ground: 0x3b633c,
    accent: 0x86efac,
    sky: 0x164a46,
    resource: 0xc4ff82,
    seed: 3.7,
    amp: 1.15,
    biome: 'flora',
    fog: 0.00028, cruise: 145, climb: 220, boost: 820,
    airglow: 0x34d399,
    blurb: 'Bioluminescent jungle. Glow-flora and fireflies light the canopy floor.'
  },
  Cryo: {
    ground: 0x6085a8,
    accent: 0xe0f2fe,
    sky: 0x1e3a5f,
    resource: 0x93c5fd,
    seed: 5.1,
    amp: 1.35,
    biome: 'ice',
    fog: 0.00020, cruise: 155, climb: 235, boost: 860,
    airglow: 0x7dd3fc,
    blurb: 'Glacial expanse under aurora ribbons. Thin cold air, fast handling.'
  },
  Obsidian: {
    ground: 0x27232c,
    accent: 0xf43f5e,
    sky: 0x1f0b18,
    resource: 0xfb7185,
    seed: 6.4,
    amp: 1.45,
    biome: 'basalt',
    fog: 0.00034, cruise: 135, climb: 200, boost: 780,
    airglow: 0xf43f5e,
    blurb: 'Basalt caldera choked with ash. Heavy air, sluggish climb.'
  },
  Aurelia: {
    ground: 0x6b5c43,
    accent: 0xfde047,
    sky: 0x2c1b3d,
    resource: 0xfef08a,
    seed: 7.9,
    amp: 1.1,
    biome: 'highlands',
    fog: 0.00040, cruise: 120, climb: 175, boost: 720,
    airglow: 0xfde047,
    blurb: 'Cloudbound highlands of the ringed giant. Dense storm air, slow and heavy.'
  },
  'Aurelia-IV': {
    ground: 0x5c6478,
    accent: 0xbdd2ef,
    sky: 0x080f28,
    resource: 0x72e5ff,
    seed: 9.3,
    amp: 0.85,
    biome: 'aurelia',
    fog: 0.00012, cruise: 170, climb: 260, boost: 900,
    airglow: 0x67e8f9,
    blurb: 'Airless crystal moon. Aurelia looms huge overhead; fly fast and far.'
  }
};

export class PlanetSurface {
  constructor(scene, camera, onChange) {
    this.scene = scene;
    this.camera = camera;
    this.onChange = onChange;
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.active = false;
    this.planet = null;
    this.rover = null;
    this.landedShip = null;
    this.nodes = [];
    this.cityAnchor = { x: 28, z: -24 };
    this.shipAnchor = { x: -15, z: 8 };
    this.progress = {};
    this.heldVisibility = null;
    this.elapsed = 0;

    // Rover physics state
    this.roverVy = 0;
    this.grounded = true;
    this.jumpFuel = 100;
    this.maxJumpFuel = 100;
    this.site = new THREE.Group();
    this.up = new THREE.Vector3(0, 1, 0);
    this.onJump = null;
  }

  getPlanetProgress(name) {
    return this.progress[name] || (this.progress[name] = {
      samples: 0,
      scanned: false,
      probe: false,
      outpost: false,
      city: false,
      completed: false,
      cityOwner: '',
      planetOwner: ''
    });
  }

  getTerrainHeight(x, z) {
    const { radius } = this.globe;
    const direction = new THREE.Vector3();
    let ground = radius;
    for (let i = 0; i < 2; i++) {
      direction.set(x, ground, z).applyQuaternion(this.site.quaternion).normalize();
      const surfaceRadius = radius + this.globe.height(direction);
      ground = Math.sqrt(Math.max(0, surfaceRadius ** 2 - x * x - z * z));
    }
    return ground - radius;
  }

  setSite(direction) {
    this.site.position.copy(direction).multiplyScalar(this.globe.radius);
    this.site.quaternion.setFromUnitVectors(this.up, direction);
    this.site.updateMatrixWorld(true);
  }

  disposeGroup() {
    this.globe?.dispose();
    this.globe = null;
    this.sky = null;
    this.baseModels = null;
    this.group.traverse(child => {
      if (!child.isMesh) return;
      child.geometry?.dispose();
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.forEach(material => material?.dispose());
    });
    this.group.clear();
  }

  clearSite() {
    this.site.traverse(child => {
      if (!child.isMesh) return;
      child.geometry?.dispose();
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.forEach(material => material?.dispose());
    });
    this.site.clear();
  }

  addBiomeProps(palette) {
    const propCount = 24;
    for (let i = 0; i < propCount; i++) {
      const angle = (i / propCount) * Math.PI * 2 + i * 0.37;
      const dist = 16 + ((i * 19) % 52);
      const px = Math.cos(angle) * dist;
      const pz = Math.sin(angle) * dist;
      if (Math.hypot(px - this.shipAnchor.x, pz - this.shipAnchor.z) < 9) continue;
      if (Math.hypot(px, pz) < 9) continue;
      const py = this.getTerrainHeight(px, pz);

      if (palette.biome === 'lava') {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(1.6 + (i % 3) * 0.6, 2.2, 7),
          new THREE.MeshStandardMaterial({ color: 0x3b1d1a, roughness: 0.9, flatShading: true })
        );
        cone.position.set(px, py + 0.9, pz);
        const glow = new THREE.Mesh(
          new THREE.SphereGeometry(0.75, 8, 6),
          new THREE.MeshBasicMaterial({ color: 0xff6b2b })
        );
        glow.position.set(px, py + 1.9, pz);
        this.site.add(cone, glow);
      } else if (palette.biome === 'crystal') {
        const crystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(1.3 + (i % 3) * 0.45, 0),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.2, metalness: 0.5 })
        );
        crystal.scale.set(0.7, 2.2, 0.7);
        crystal.position.set(px, py + 1.4, pz);
        crystal.rotation.set((i % 3 - 1) * 0.18, i, (i % 2 - 0.5) * 0.2);
        this.site.add(crystal);
      } else if (palette.biome === 'flora') {
        const stalk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.34, 2.6, 6),
          new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.8 })
        );
        stalk.position.set(px, py + 1.2, pz);
        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(1.5, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5),
          new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.4, roughness: 0.4 })
        );
        cap.position.set(px, py + 2.4, pz);
        this.site.add(stalk, cap);
      } else if (palette.biome === 'ice') {
        const spire = new THREE.Mesh(
          new THREE.ConeGeometry(1.1 + (i % 3) * 0.4, 4.8 + (i % 4), 5),
          new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.22, roughness: 0.18, metalness: 0.35 })
        );
        spire.position.set(px, py + 2.0, pz);
        this.site.add(spire);
      } else if (palette.biome === 'basalt') {
        const monolith = new THREE.Mesh(
          new THREE.BoxGeometry(1.2, 4.2 + (i % 3) * 1.4, 1.2),
          new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85, flatShading: true })
        );
        monolith.position.set(px, py + 1.8, pz);
        monolith.rotation.y = i * 0.5;
        const vein = new THREE.Mesh(
          new THREE.BoxGeometry(1.26, 0.25, 1.26),
          new THREE.MeshBasicMaterial({ color: 0xf43f5e })
        );
        vein.position.set(px, py + 2.5, pz);
        vein.rotation.y = i * 0.5;
        this.site.add(monolith, vein);
      } else {
        // Aurelia-IV crystal moon spires
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(2.0, 0.35, 6, 12, Math.PI),
          new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xb45309, emissiveIntensity: 0.35, roughness: 0.3 })
        );
        arch.position.set(px, py, pz);
        arch.rotation.y = i * 0.7;
        this.site.add(arch);
      }
    }

    if (palette.biome === 'aurelia') {
      // Dramatic ringed gas giant Aurelia looming in the moon's sky
      const skyGiant = new THREE.Mesh(
        new THREE.SphereGeometry(38, 28, 20),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x78350f, emissiveIntensity: 0.45, roughness: 0.6 })
      );
      skyGiant.position.set(-75, 58, -110);
      const skyRing = new THREE.Mesh(
        new THREE.RingGeometry(48, 72, 48),
        new THREE.MeshBasicMaterial({ color: 0xfde68a, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
      );
      skyRing.rotation.x = Math.PI / 2 - 0.35;
      skyRing.rotation.y = 0.25;
      skyGiant.add(skyRing);
      this.site.add(skyGiant);
    }
  }

  createSurface() {
    this.clearSite();
    this.nodes = [];
    const palette = this.palette;
    this.setSite(this.direction);
    this.addBiomeProps(palette);
    this.addPlanetSetPieces(palette);

    // Landing Beacon
    const beacon = new THREE.Group();
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.24, 4, 8),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.65, roughness: 0.3 })
    );
    mast.position.y = 2;
    const beaconLight = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 12, 8),
      new THREE.MeshBasicMaterial({ color: 0x34e7ff })
    );
    beaconLight.position.y = 4.2;
    beacon.add(mast, beaconLight);
    beacon.position.set(-9, this.getTerrainHeight(-9, -7), -7);
    this.site.add(beacon);

    // Player's Landed Starship parked near landing beacon
    this.landedShip = ShipBuilder.buildPlayerShip(this.shipOptions.shipClass || 'vanguard', this.shipOptions.livery || null);
    this.landedShip.scale.setScalar(0.55);
    this.landedShip.position.set(
      this.shipAnchor.x,
      this.getTerrainHeight(this.shipAnchor.x, this.shipAnchor.z) + 1.4,
      this.shipAnchor.z
    );
    const heading = this.forward.clone().applyQuaternion(this.site.quaternion.clone().invert());
    this.landedShip.rotation.y = Math.atan2(-heading.x, -heading.z);
    this.site.add(this.landedShip);

    // Expedition Rover
    this.rover = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.75, 3.1),
      new THREE.MeshStandardMaterial({ color: 0x22d3ee, metalness: 0.56, roughness: 0.32 })
    );
    body.position.y = 1.0;
    this.rover.add(body);
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.6, 1.25),
      new THREE.MeshStandardMaterial({ color: 0x172554, metalness: 0.3, roughness: 0.18 })
    );
    canopy.position.set(0, 1.65, -0.2);
    this.rover.add(canopy);
    const jumpThruster = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.6, 0.3, 10),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    jumpThruster.position.set(0, 0.55, 0.2);
    this.rover.add(jumpThruster);

    for (const x of [-1.25, 1.25]) {
      for (const z of [-0.95, 0.95]) {
        const wheel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.48, 0.48, 0.32, 12),
          new THREE.MeshStandardMaterial({ color: 0x172033, roughness: 0.9 })
        );
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(x, 0.48, z);
        this.rover.add(wheel);
      }
    }
    this.rover.position.set(-7, this.getTerrainHeight(-7, 3), 3);
    this.roverVy = 0;
    this.grounded = true;
    this.jumpFuel = 100;
    this.site.add(this.rover);

    // Collectible Samples & Lost Probe (grounded cleanly on terrain)
    const progress = this.getPlanetProgress(this.planet.name);

    const addNode = (id, label, kind, x, z, color, geometry) => {
      if (progress[id]) return;
      const mesh = new THREE.Mesh(
        geometry,
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.28, roughness: 0.35, metalness: 0.25 })
      );
      const baseHeight = geometry.parameters?.height ? geometry.parameters.height * 0.55 : 1.1;
      mesh.position.set(x, this.getTerrainHeight(x, z) + baseHeight, z);
      mesh.userData = { id, label, kind, baseY: mesh.position.y };
      this.site.add(mesh);
      this.nodes.push(mesh);
    };

    const sampleCoords = [[12, -4], [22, -11], [15, -21]];
    for (let i = 0; i < 3; i++) {
      const [sx, sz] = sampleCoords[i];
      addNode(
        `sample-${i}`,
        ['Luminous flora', 'Rare crystal', 'Atmosphere capsule'][i],
        'sample',
        sx,
        sz,
        palette.resource,
        new THREE.OctahedronGeometry(1.15 + i * 0.12, 0)
      );
    }
    addNode('probe', 'Missing survey probe', 'probe', -21, 18, 0xffaa5c, new THREE.BoxGeometry(2.1, 1.4, 1.7));

    // Abandoned research shelter
    const shelterY = this.getTerrainHeight(19, 16);
    const shelter = new THREE.Mesh(
      new THREE.CylinderGeometry(2.7, 3.2, 3.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x45566c, metalness: 0.2, roughness: 0.72 })
    );
    shelter.position.set(19, shelterY + 1.8, 16);
    this.site.add(shelter);
    const dish = new THREE.Mesh(
      new THREE.SphereGeometry(1.3, 12, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.22 })
    );
    dish.scale.set(1, 0.25, 1);
    dish.position.set(19, shelterY + 4.3, 16);
    this.site.add(dish);

    this.walker = new THREE.Group();
    const suit = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 1.12, 0.48),
      new THREE.MeshStandardMaterial({ color: 0xdce8f3, roughness: 0.55 })
    );
    suit.position.y = 0.86;
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.29, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x16345e, metalness: 0.55, roughness: 0.25 })
    );
    helmet.position.y = 1.65;
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.7, 0.26),
      new THREE.MeshStandardMaterial({ color: 0xf08a38, roughness: 0.7 })
    );
    pack.position.set(0, 0.92, 0.32);
    this.walker.add(suit, helmet, pack);
    this.walker.position.set(this.shipAnchor.x + 5, this.getTerrainHeight(this.shipAnchor.x + 5, this.shipAnchor.z), this.shipAnchor.z);
    this.walker.rotation.y = this.landedShip.rotation.y;
    this.walker.visible = false;
    this.site.add(this.walker);
  }

  enter(planet, direction, progress = {}, shipOptions = {}) {
    if (this.active) return false;
    this.disposeGroup();
    this.planet = planet;
    this.palette = PLANET_SCENES[planet.name] || PLANET_SCENES.Azure;
    this.progress[planet.name] = { ...this.getPlanetProgress(planet.name), ...progress };
    this.shipOptions = shipOptions;
    this.heldVisibility = this.scene.children.map(child => [child, child.visible]);
    this.oldBackground = this.scene.background;
    this.oldFog = this.scene.fog;
    this.heldVisibility.forEach(([child]) => {
      if (child !== this.camera && child !== this.group) child.visible = false;
    });
    this.globe = new PlanetGlobe(planet, this.palette);
    this.site = new THREE.Group();
    this.baseModels = new THREE.Group();
    this.group.add(this.globe.group, this.site, this.baseModels);
    const sun = new THREE.DirectionalLight(0xffefcf, 2.45);
    sun.position.set(-0.4, 0.85, 0.3);
    this.group.add(sun, new THREE.HemisphereLight(0xc4deff, this.palette.ground, 1.35));
    this.sky = this.createSky(sun.position.clone().normalize());
    this.group.add(this.sky);
    this.flightShip = ShipBuilder.buildPlayerShip(shipOptions.shipClass || 'vanguard', shipOptions.livery || null);
    this.flightShip.scale.setScalar(0.55);
    this.group.add(this.flightShip);

    this.direction = direction.clone().normalize();
    this.forward = new THREE.Vector3().crossVectors(this.up, this.direction).normalize();
    if (this.forward.lengthSq() < 0.01) this.forward.set(0, 0, -1);
    this.entryAltitude = 880;
    this.altitude = this.globe.height(this.direction) + this.entryAltitude;
    this.speed = 140;
    this.flightPitch = 0;
    this.baseTarget = null;
    this.mode = 'entry';
    this.active = true;
    this.elapsed = 0;
    this.site.visible = false;
    this.wideView = false;
    this.group.visible = true;
    this.scene.background = new THREE.Color(this.palette.sky);
    this.scene.fog = new THREE.FogExp2(this.palette.sky, this.palette.fog ?? 0.00022);
    this.cruiseSpeed = this.palette.cruise || 140;
    this.climbRate = this.palette.climb || 215;
    this.boostSpeed = this.palette.boost || 820;
    this.globe.update(this.direction);
    this.syncBaseModels();
    this.updateFlightCamera(0, true);
    return true;
  }

  // Per-planet hero set pieces: landing pad, biome landmarks, sky phenomena.
  // Everything is procedural (no assets) so offline play is unaffected.
  addPlanetSetPieces(palette) {
    const biome = palette.biome;
    const glow = (color, intensity = 0.5) => new THREE.MeshStandardMaterial({
      color, emissive: color, emissiveIntensity: intensity, roughness: 0.4
    });
    const flat = (x, z, r, color, opacity = 0.85, y = 0.25) => {
      const m = new THREE.Mesh(
        new THREE.CircleGeometry(r, 24),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, this.getTerrainHeight(x, z) + y, z);
      this.site.add(m);
      return m;
    };

    // Landing pad ring at the touchdown point (visible touchdown target).
    const pad = new THREE.Mesh(
      new THREE.RingGeometry(3.4, 4.4, 32),
      new THREE.MeshBasicMaterial({ color: palette.resource, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(this.shipAnchor.x, this.getTerrainHeight(this.shipAnchor.x, this.shipAnchor.z) + 0.35, this.shipAnchor.z);
    this.site.add(pad);

    if (biome === 'lava') {
      // Lava pools + drifting ember sparks.
      for (let i = 0; i < 5; i++) {
        const a = i * 1.256 + 0.4;
        flat(Math.cos(a) * (26 + i * 6), Math.sin(a) * (26 + i * 6), 4.5 + (i % 3), 0xff5a1f, 0.9);
      }
      for (let i = 0; i < 14; i++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffb36b }));
        const a = i * 2.4, d = 12 + ((i * 13) % 48);
        s.position.set(Math.cos(a) * d, this.getTerrainHeight(Math.cos(a) * d, Math.sin(a) * d) + 3 + (i % 5), Math.sin(a) * d);
        this.site.add(s);
      }
    } else if (biome === 'crystal') {
      // Shallow lagoon discs between the spires.
      for (let i = 0; i < 4; i++) {
        const a = i * 1.7 + 0.9;
        flat(Math.cos(a) * 30, Math.sin(a) * 30, 9 + (i % 2) * 4, 0x39d9ff, 0.35, 0.18);
      }
    } else if (biome === 'flora') {
      // Fireflies + glow-cap mushroom clusters.
      for (let i = 0; i < 16; i++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), new THREE.MeshBasicMaterial({ color: 0xc4ff82 }));
        const a = i * 1.9, d = 10 + ((i * 11) % 46);
        s.position.set(Math.cos(a) * d, this.getTerrainHeight(Math.cos(a) * d, Math.sin(a) * d) + 2.5 + (i % 4), Math.sin(a) * d);
        this.site.add(s);
      }
      for (let i = 0; i < 5; i++) {
        const a = i * 2.5 + 0.3, d = 20 + i * 7;
        const cap = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), glow(0x86efac, 0.55));
        cap.position.set(Math.cos(a) * d, this.getTerrainHeight(Math.cos(a) * d, Math.sin(a) * d) + 0.7, Math.sin(a) * d);
        this.site.add(cap);
      }
    } else if (biome === 'ice') {
      // Aurora ribbons + snow-sparkle field.
      for (let i = 0; i < 2; i++) {
        const ribbon = new THREE.Mesh(
          new THREE.PlaneGeometry(120, 7 + i * 3),
          new THREE.MeshBasicMaterial({ color: i ? 0x93c5fd : 0x67e8f9, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })
        );
        ribbon.position.set(-40 + i * 55, 55 + i * 12, -90 - i * 20);
        ribbon.rotation.set(0.2, 0.5 + i * 0.4, 0.25);
        this.site.add(ribbon);
      }
      for (let i = 0; i < 12; i++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        const a = i * 2.1, d = 12 + ((i * 9) % 44);
        s.position.set(Math.cos(a) * d, this.getTerrainHeight(Math.cos(a) * d, Math.sin(a) * d) + 1 + (i % 3), Math.sin(a) * d);
        this.site.add(s);
      }
    } else if (biome === 'basalt') {
      // Ash mounds + low ember vents.
      for (let i = 0; i < 6; i++) {
        const a = i * 1.4 + 0.6, d = 22 + i * 6;
        const mound = new THREE.Mesh(new THREE.ConeGeometry(3 + (i % 3), 1.6, 7), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 1, flatShading: true }));
        mound.position.set(Math.cos(a) * d, this.getTerrainHeight(Math.cos(a) * d, Math.sin(a) * d) + 0.4, Math.sin(a) * d);
        this.site.add(mound);
        flat(Math.cos(a) * d, Math.sin(a) * d, 1.2, 0xf43f5e, 0.8, 1.0);
      }
    } else if (biome === 'highlands') {
      // Storm decks: stacked translucent cloud slabs + a rotating storm eye.
      for (let i = 0; i < 4; i++) {
        const deck = new THREE.Mesh(
          new THREE.SphereGeometry(16 - i * 2.5, 18, 10),
          new THREE.MeshStandardMaterial({ color: 0xfde68a, transparent: true, opacity: 0.16, roughness: 1, depthWrite: false })
        );
        deck.scale.y = 0.22;
        deck.position.set(-30 + i * 18, 26 + i * 9, -55 - i * 8);
        this.site.add(deck);
      }
      const eye = new THREE.Mesh(
        new THREE.TorusGeometry(9, 1.6, 10, 28),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.7 })
      );
      eye.position.set(30, 40, -70);
      eye.rotation.x = Math.PI / 2 - 0.2;
      this.site.add(eye);
    } else {
      // Aurelia-IV: impact craters + gold survey markers under the giant.
      for (let i = 0; i < 5; i++) {
        const a = i * 1.9 + 0.7, d = 24 + i * 6;
        flat(Math.cos(a) * d, Math.sin(a) * d, 3.5 + (i % 2) * 1.5, 0x0b1020, 0.75, 0.22);
        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(3.5 + (i % 2) * 1.5, 0.5, 8, 20),
          new THREE.MeshStandardMaterial({ color: 0x8fa3bd, roughness: 0.8, flatShading: true })
        );
        rim.rotation.x = Math.PI / 2;
        rim.position.set(Math.cos(a) * d, this.getTerrainHeight(Math.cos(a) * d, Math.sin(a) * d) + 0.3, Math.sin(a) * d);
        this.site.add(rim);
      }
    }
  }

  createSky(sun) {
    const moon = this.planet.name === 'Aurelia-IV';
    const zenith = new THREE.Color(this.palette.sky).multiplyScalar(moon ? 0.33 : 0.55);
    const horizon = new THREE.Color(this.palette.sky).lerp(new THREE.Color(this.palette.accent), moon ? 0.08 : 0.24);
    const material = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        worldUp: { value: new THREE.Vector3() },
        sun: { value: sun },
        zenith: { value: zenith },
        horizon: { value: horizon },
        airless: { value: moon ? 1 : 0 }
      },
      vertexShader: `
        varying vec3 worldPoint;
        void main() {
          worldPoint = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 worldUp, sun, zenith, horizon;
        uniform float airless;
        varying vec3 worldPoint;
        void main() {
          vec3 ray = normalize(worldPoint - cameraPosition);
          float elevation = max(0.0, dot(ray, worldUp));
          float sunlight = max(0.0, dot(ray, sun));
          vec3 color = mix(horizon, zenith, smoothstep(0.0, 0.65, elevation));
          color += vec3(1.0, 0.72, 0.38) * (0.28 * pow(sunlight, 40.0) + smoothstep(0.9994, 0.9997, sunlight));
          vec2 uv = vec2(atan(ray.z, ray.x), asin(clamp(ray.y, -1.0, 1.0)));
          vec2 cell = floor(uv * 182.0);
          float seed = fract(sin(dot(cell, vec2(37.1, 113.5))) * 43758.5453);
          float star = step(0.988, seed) * (1.0 - smoothstep(0.07, 0.22, length(fract(uv * 182.0) - 0.5)));
          color += vec3(0.48, 0.63, 0.93) * star * max(airless, elevation * 0.16);
          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(this.globe.radius + 5000, 36, 20), material);
    sky.renderOrder = -100;
    return sky;
  }

  requestLanding() {
    if (this.mode !== 'flight') return false;
    this.mode = 'landing';
    this.baseTarget = null;
    this.speed = 0;
    this.flightPitch = 0;
    this.onChange?.('landing', this.getStatus());
    return true;
  }

  finishLanding() {
    this.mode = 'parked';
    this.flightShip.visible = false;
    this.site.visible = true;
    this.createSurface();
    this.updateGroundCamera(this.landedShip, 0, true);
    this.onChange?.('landed', this.getStatus());
  }

  setGroundMode(mode) {
    if (this.mode === 'parked' && mode === 'walk') {
      this.mode = 'walk';
      this.walker.position.set(this.shipAnchor.x + 5,
        this.getTerrainHeight(this.shipAnchor.x + 5, this.shipAnchor.z), this.shipAnchor.z);
      this.walker.visible = true;
    } else if (this.mode === 'walk' && mode === 'rover' &&
      this.walker.position.distanceTo(this.rover.position) < 12) {
      this.mode = 'rover';
      this.walker.visible = false;
    } else if (this.mode === 'rover' && mode === 'walk') {
      this.mode = 'walk';
      this.walker.position.copy(this.rover.position);
      this.walker.visible = true;
    } else if (this.mode === 'walk' && mode === 'parked' &&
      this.walker.position.distanceTo(this.landedShip.position) < 12) {
      this.mode = 'parked';
      this.walker.visible = false;
    } else {
      return false;
    }
    this.rover.visible = true;
    this.onChange?.('mode', this.getStatus());
    return true;
  }

  liftOff() {
    if (this.mode !== 'parked') return false;
    this.mode = 'flight';
    this.site.visible = false;
    this.flightShip.visible = true;
    this.altitude = this.globe.height(this.direction) + 38;
    this.speed = 45;
    this.updateFlightCamera(0, true);
    this.onChange?.('mode', this.getStatus());
    return true;
  }

  get groundPlayer() {
    if (this.mode === 'walk') return this.walker;
    if (this.mode === 'rover') return this.rover;
    return null;
  }

  coordinates(direction = this.direction) {
    const lat = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(direction.y, -1, 1)));
    const lon = THREE.MathUtils.radToDeg(Math.atan2(direction.x, direction.z));
    return `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? 'E' : 'W'}`;
  }

  getStatus() {
    const p = this.planet ? this.getPlanetProgress(this.planet.name) : {};
    return {
      active: this.active,
      mode: this.mode,
      altitude: this.globe ? Math.max(0, Math.round(this.altitude - this.globe.height(this.direction))) : 0,
      coordinates: this.direction ? this.coordinates() : '',
      nearShip: this.mode === 'walk' && this.walker.position.distanceTo(this.landedShip.position) < 12,
      nearRover: this.mode === 'walk' && this.walker.position.distanceTo(this.rover.position) < 12,
      baseCount: p.bases?.length || 0,
      planet: this.planet?.name,
      landingLabel: this.planet?.landingLabel || this.planet?.name,
      biome: PLANET_SCENES[this.planet?.name]?.biome || 'frontier',
      blurb: PLANET_SCENES[this.planet?.name]?.blurb || '',
      samples: p.samples || 0,
      scanned: !!p.scanned,
      probe: !!p.probe,
      outpost: !!p.outpost,
      city: !!p.city,
      cityOwner: p.cityOwner || '',
      cityOwned: Boolean(p.cityOwner),
      planetOwner: p.planetOwner || '',
      planetOwned: Boolean(p.planetOwner),
      completed: !!p.completed,
      nearby: this.nearestNode()?.userData.label || '',
      jumpFuel: Math.round(this.jumpFuel),
      grounded: this.grounded
    };
  }

  nearestNode() {
    const player = this.groundPlayer;
    if (!player) return null;
    return this.nodes
      .filter(node => node.visible)
      .sort((a, b) => a.position.distanceTo(player.position) - b.position.distanceTo(player.position))[0] || null;
  }

  interact() {
    const player = this.groundPlayer;
    if (!player) return { error: 'Get out of your ship to explore.' };
    const node = this.nearestNode();
    if (!node || Math.hypot(node.position.x - player.position.x, node.position.z - player.position.z) > 6) {
      return { error: 'Move within 6 m of a highlighted site first.' };
    }
    const data = node.userData;
    node.visible = false;
    const progress = this.getPlanetProgress(this.planet.name);
    progress[data.id] = true;
    if (data.kind === 'sample') progress.samples = Math.min(3, progress.samples + 1);
    if (data.kind === 'probe') progress.probe = true;
    const reward = data.kind === 'probe' ? 650 : 280;
    const complete = progress.samples >= 3 && progress.scanned && progress.probe;
    if (complete) progress.completed = true;
    this.onChange?.('interaction', { ...this.getStatus(), label: data.label, reward, complete });
    return { label: data.label, reward, complete };
  }

  scan() {
    if (!this.groundPlayer) return { error: 'Get out of your ship before scanning.' };
    const p = this.getPlanetProgress(this.planet.name);
    if (p.scanned) return { error: 'This landing zone has already been surveyed.' };
    p.scanned = true;
    const complete = p.samples >= 3 && p.probe;
    if (complete) p.completed = true;
    this.onChange?.('scan', { ...this.getStatus(), reward: 400, complete: p.completed });
    return { reward: 400, complete: p.completed };
  }

  buildOutpost() {
    const walker = this.mode === 'walk' ? this.walker : null;
    if (!walker) return { error: 'Step out on foot to place a base.' };
    const offset = new THREE.Vector3(-Math.sin(walker.rotation.y) * 5, 0, -Math.cos(walker.rotation.y) * 5);
    const point = this.site.localToWorld(walker.position.clone().add(offset));
    const direction = point.normalize();
    const progress = this.getPlanetProgress(this.planet.name);
    const bases = this.getBases(progress);
    if (bases.some(base => new THREE.Vector3().fromArray(base.direction).distanceTo(direction) * this.globe.radius < 12)) {
      return { error: 'Move at least 12 m from the nearest base.' };
    }
    const base = { direction: direction.toArray() };
    bases.push(base);
    progress.outpost = true;
    this.addOutpost(base);
    return { built: true };
  }

  getBases(progress = this.getPlanetProgress(this.planet.name)) {
    if (!Array.isArray(progress.bases)) {
      progress.bases = progress.outpost ? [{ direction: [0, 0, 1] }] : [];
    }
    return progress.bases;
  }

  syncBaseModels() {
    this.getBases().forEach(base => this.addOutpost(base));
    const progress = this.getPlanetProgress(this.planet.name);
    if (progress.city) this.addColonyCity(progress.cityDirection);
  }

  navigateToBase(index) {
    const base = this.getBases()[index];
    if (this.mode !== 'flight' || !base) return;
    this.baseTarget = new THREE.Vector3().fromArray(base.direction).normalize();
  }

  placeStructure(model, direction) {
    model.position.copy(direction).multiplyScalar(this.globe.radius + this.globe.height(direction));
    model.quaternion.setFromUnitVectors(this.up, direction);
    this.baseModels.add(model);
  }

  addOutpost(base) {
    const habitat = new THREE.Group();
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshStandardMaterial({ color: 0x69e8ff, transparent: true, opacity: 0.58, metalness: 0.4, roughness: 0.2, side: THREE.DoubleSide })
    );
    dome.position.y = 0.2;
    const padBase = new THREE.Mesh(
      new THREE.CylinderGeometry(3.3, 3.6, 0.7, 20),
      new THREE.MeshStandardMaterial({ color: 0x62748a, metalness: 0.5, roughness: 0.4 })
    );
    padBase.position.y = 0.25;
    // Sky beacon pillar: player bases stay visible from atmospheric flight
    // so pilots can navigate back and touch down at their own settlements.
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.9, 90, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: this.palette?.airglow ?? this.palette?.resource ?? 0x69e8ff,
        transparent: true, opacity: 0.35, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    pillar.position.y = 45;
    habitat.add(dome, padBase, pillar);
    this.placeStructure(habitat, new THREE.Vector3().fromArray(base.direction).normalize());
  }

  charterCity(owner) {
    if (!this.groundPlayer) return { error: 'Get out of your ship before chartering a city.' };
    const progress = this.getPlanetProgress(this.planet.name);
    if (progress.city) return { error: 'Your planetary city charter is already active here.' };
    progress.city = true;
    progress.cityOwner = owner;
    progress.cityDirection = this.site.localToWorld(new THREE.Vector3(this.cityAnchor.x, 0, this.cityAnchor.z)).normalize().toArray();
    this.addColonyCity(progress.cityDirection);
    this.onChange?.('charter', { ...this.getStatus() });
    return { built: true };
  }

  acquireSovereignty(owner) {
    if (!this.groundPlayer) return { error: 'Get out of your ship before acquiring a sovereignty deed.' };
    const progress = this.getPlanetProgress(this.planet.name);
    if (progress.planetOwner) return { error: `${progress.planetOwner} already holds the planetary deed.` };
    progress.planetOwner = owner;
    if (!progress.outpost) {
      const base = { direction: this.site.localToWorld(new THREE.Vector3(0, 0, -20)).normalize().toArray() };
      this.getBases(progress).push(base);
      progress.outpost = true;
      this.addOutpost(base);
    }
    if (!progress.city) {
      progress.city = true;
      progress.cityDirection = this.site.localToWorld(new THREE.Vector3(this.cityAnchor.x, 0, this.cityAnchor.z)).normalize().toArray();
      this.addColonyCity(progress.cityDirection);
    }
    if (!progress.cityOwner) progress.cityOwner = owner;
    this.onChange?.('sovereignty', { ...this.getStatus() });
    return { acquired: true };
  }

  addColonyCity(direction = [0, 0, 1]) {
    const city = new THREE.Group();
    const colors = [0x60a5fa, 0x34d399, 0xa78bfa, 0xfbbf24, 0xfb7185];
    for (let i = 0; i < 9; i++) {
      const height = 3.5 + ((i * 7) % 10);
      const building = new THREE.Mesh(
        new THREE.BoxGeometry(2.5 + (i % 3), height, 2.5 + ((i + 1) % 3)),
        new THREE.MeshStandardMaterial({
          color: colors[i % colors.length],
          emissive: colors[i % colors.length],
          emissiveIntensity: 0.16,
          metalness: 0.46,
          roughness: 0.3
        })
      );
      building.position.set(((i % 3) - 1) * 5, height / 2, (Math.floor(i / 3) - 1) * 5);
      city.add(building);
    }
    const hub = new THREE.Mesh(new THREE.SphereGeometry(2.3, 16, 12), new THREE.MeshBasicMaterial({ color: 0x67e8f9 }));
    hub.position.set(0, 9.5, 0);
    city.add(hub);
    this.placeStructure(city, new THREE.Vector3().fromArray(direction).normalize());
  }

  triggerJumpJet() {
    if (this.mode !== 'rover' || !this.rover) return false;
    if (this.jumpFuel < 15) return false;
    if (this.grounded) {
      this.roverVy = 14.5;
      this.grounded = false;
      this.jumpFuel = Math.max(0, this.jumpFuel - 28);
      this.onJump?.(this.site.localToWorld(this.rover.position.clone()));
      return true;
    } else if (this.jumpFuel >= 20) {
      this.roverVy = Math.max(this.roverVy, 9.5);
      this.jumpFuel = Math.max(0, this.jumpFuel - 20);
      this.onJump?.(this.site.localToWorld(this.rover.position.clone()));
      return true;
    }
    return false;
  }

  getRadarData() {
    const player = this.groundPlayer;
    if (!player) return null;
    return {
      roverX: player.position.x,
      roverZ: player.position.z,
      roverYaw: player.rotation.y,
      nodes: this.nodes.filter(node => node.visible).map(node => ({
        x: node.position.x, z: node.position.z, kind: node.userData.kind, label: node.userData.label
      })),
      ship: this.shipAnchor
    };
  }

  update(dt, keys, touch = {}) {
    if (!this.active) return;
    this.elapsed += dt;
    if (['entry', 'flight', 'landing'].includes(this.mode)) {
      this.updateFlight(dt, keys, touch);
      return;
    }
    const player = this.groundPlayer;
    if (!player) return;
    const moving = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - (touch.stickY || 0);
    const turn = (keys.a || keys.arrowleft ? 1 : 0) - (keys.d || keys.arrowright ? 1 : 0) - (touch.stickX || 0);
    const inRover = this.mode === 'rover';
    player.rotation.y += turn * dt * (inRover ? 2.1 : 2.8);
    const boost = keys.shift || touch.boost ? 1.5 : 1;
    const distance = THREE.MathUtils.clamp(moving, -1, 1) * (inRover ? 24 : 7) * boost * dt;
    const x = player.position.x - Math.sin(player.rotation.y) * distance;
    const z = player.position.z - Math.cos(player.rotation.y) * distance;
    // The ship is the fast way to move between regions. Keep ground movement in its tangent frame.
    if (Math.hypot(x, z) < this.globe.radius * 0.35) {
      player.position.x = x;
      player.position.z = z;
    }
    const ground = this.getTerrainHeight(player.position.x, player.position.z);
    if (inRover && (!this.grounded || this.roverVy > 0)) {
      if ((keys[' '] || touch.fire) && this.jumpFuel > 5) {
        this.roverVy += 19 * dt;
        this.jumpFuel = Math.max(0, this.jumpFuel - 34 * dt);
      }
      this.roverVy -= 26 * dt;
      player.position.y = Math.max(ground, player.position.y + this.roverVy * dt);
      this.grounded = player.position.y <= ground;
      if (this.grounded) this.roverVy = 0;
    } else {
      player.position.y = ground;
      this.grounded = true;
    }
    if (this.grounded) this.jumpFuel = Math.min(this.maxJumpFuel, this.jumpFuel + 28 * dt);
    for (const [index, node] of this.nodes.entries()) {
      if (!node.visible) continue;
      node.rotation.y += dt * (0.7 + index * 0.12);
      node.position.y = node.userData.baseY + Math.sin(this.elapsed * 2.5 + index) * 0.22;
    }
    const groundDirection = this.site.localToWorld(player.position.clone()).normalize();
    this.globe.update(groundDirection);
    this.updateGroundCamera(player, dt);
  }

  updateGroundCamera(player, dt, snap = false) {
    const onFoot = this.mode === 'walk';
    const distance = this.wideView ? 18 : (onFoot ? 5 : 9);
    const x = player.position.x + Math.sin(player.rotation.y) * distance;
    const z = player.position.z + Math.cos(player.rotation.y) * distance;
    const y = Math.max(player.position.y + (onFoot ? 2.8 : 5), this.getTerrainHeight(x, z) + 2.4);
    const cameraPosition = this.site.localToWorld(new THREE.Vector3(x, y, z));
    this.camera.position.lerp(cameraPosition, snap ? 1 : Math.min(1, dt * 7));
    this.camera.up.copy(this.up).applyQuaternion(this.site.quaternion);
    this.sky.material.uniforms.worldUp.value.copy(this.camera.up);
    this.camera.lookAt(this.site.localToWorld(player.position.clone().add(new THREE.Vector3(0, 1.4, 0))));
  }

  updateFlight(dt, keys, touch) {
    const height = this.globe.height(this.direction);
    if (this.mode === 'landing') {
      this.altitude = Math.max(height + 2, this.altitude - Math.max(36, (this.altitude - height) * 1.6) * dt);
      this.updateFlightCamera(dt);
      if (this.altitude <= height + 2.01) this.finishLanding();
      return;
    }

    const steer = (keys.a || keys.arrowleft ? 1 : 0) - (keys.d || keys.arrowright ? 1 : 0) - (touch.stickX || 0);
    const climb = (keys[' '] || keys.s || keys.arrowdown || touch.fire ? 1 : 0)
      - (keys.x || keys.w || keys.arrowup || touch.descend ? 1 : 0) + (touch.stickY || 0);
    if (Math.abs(steer) > 0.15 || Math.abs(climb) > 0.15) this.baseTarget = null;

    if (this.mode === 'entry') {
      this.altitude -= 260 * dt;
      if (this.altitude - height <= 260) {
        this.mode = 'flight';
        this.onChange?.('entered', this.getStatus());
      }
    } else {
      this.altitude = THREE.MathUtils.clamp(this.altitude + climb * (this.climbRate || 215) * dt, height + 16, 2000);
      this.flightPitch = THREE.MathUtils.lerp(this.flightPitch, climb * 0.22, Math.min(1, 4 * dt));
    }

    const boost = Boolean(keys.shift || touch.boost);
    let targetSpeed = keys.b ? 22 : (boost ? (this.boostSpeed || 820) : (this.cruiseSpeed || 140));
    if (this.baseTarget) {
      const distance = this.direction.angleTo(this.baseTarget) * this.globe.radius;
      if (distance < 37) {
        this.baseTarget = null;
        this.requestLanding();
        return;
      }
      this.forward.copy(this.baseTarget).addScaledVector(this.direction, -this.baseTarget.dot(this.direction)).normalize();
      targetSpeed = THREE.MathUtils.clamp(distance, 55, 1150);
    }
    this.speed = THREE.MathUtils.lerp(this.speed, targetSpeed, Math.min(1, dt * 3.5));
    this.forward.applyAxisAngle(this.direction, steer * dt * 1.25);
    const axis = new THREE.Vector3().crossVectors(this.direction, this.forward).normalize();
    const angle = this.speed * dt / (this.globe.radius + this.altitude);
    this.direction.applyAxisAngle(axis, angle).normalize();
    this.forward.applyAxisAngle(axis, angle).normalize();
    this.altitude = Math.max(this.altitude, this.globe.height(this.direction) + 16);
    this.globe.update(this.direction);
    this.updateFlightCamera(dt);
  }

  updateFlightCamera(dt, snap = false) {
    const pitch = this.mode === 'entry' ? -0.17 : this.flightPitch;
    const heading = this.forward.clone().addScaledVector(this.direction, pitch).normalize();
    const position = this.flightShip.position.copy(this.direction).multiplyScalar(this.globe.radius + this.altitude);
    const target = position.clone().add(heading);
    const attitude = new THREE.Matrix4().lookAt(position, target, this.direction);
    this.flightShip.quaternion.setFromRotationMatrix(attitude);
    const distance = this.wideView ? 31 : 18;
    const cameraPosition = position.clone().addScaledVector(heading, -distance).addScaledVector(this.direction, 6);
    this.camera.position.lerp(cameraPosition, snap ? 1 : Math.min(1, dt * 9));
    this.camera.up.copy(this.direction);
    this.sky.material.uniforms.worldUp.value.copy(this.direction);
    this.camera.lookAt(position.clone().addScaledVector(heading, 40));
  }

  takeoff() {
    if (!this.active) return false;
    this.active = false;
    this.group.visible = false;
    this.heldVisibility?.forEach(([child, visible]) => {
      if (child !== this.group) child.visible = visible;
    });
    this.heldVisibility = null;
    this.scene.background = this.oldBackground;
    this.scene.fog = this.oldFog;
    this.mode = null;
    this.disposeGroup();
    this.onChange?.('takeoff', this.getStatus());
    return true;
  }
}
