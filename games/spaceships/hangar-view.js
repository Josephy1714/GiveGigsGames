// HangarView - 3D animated docking-bay interior shown while docked.
// One themed bay per station (outpost / refinery / citadel): landing pad,
// animated gantry crane, chasing floor strips, pulsing beacons, drifting dust,
// glowing bay door, back-wall signage, and a parked NPC shuttle. The player's
// ship and wingmen are parked on the pad (mesh placement only — the flight sim
// is paused while docked, so logical positions are untouched and restored on
// undock by the existing undock placement code).
import { ShipBuilder } from './ship-builder.js';

const THREE = window.THREE;

const HANGAR_THEMES = {
  outpost: { floor: 0x1a2433, wall: 0x27334a, trim: 0x06b6d4, glow: 0x54f5ee, warm: 0xbfe9ff, label: 'STARFLEET OUTPOST' },
  refinery: { floor: 0x2a1c12, wall: 0x40260f, trim: 0xff7a1a, glow: 0xffb020, warm: 0xffd9a0, label: 'VULCAN REFINERY' },
  citadel: { floor: 0x241d12, wall: 0x3d3016, trim: 0xd4af37, glow: 0xffe9a8, warm: 0xfff3d6, label: 'AURELIA CITADEL' }
};
const DEFAULT_THEME = HANGAR_THEMES.outpost;
const DEFAULT_OFFSET = new THREE.Vector3(0, -150, 0);

function canvasSignTexture(stationName, themeLabel) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#05080e';
  g.fillRect(0, 0, 512, 160);
  g.strokeStyle = 'rgba(120,200,255,0.5)';
  g.lineWidth = 4;
  g.strokeRect(8, 8, 496, 144);
  g.textAlign = 'center';
  g.fillStyle = '#cfe9ff';
  g.font = 'bold 44px monospace';
  g.fillText(themeLabel, 256, 68);
  g.fillStyle = '#7fd8ff';
  g.font = 'bold 30px monospace';
  g.fillText(`${stationName} — BAY 07`, 256, 118);
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

export class HangarView {
  constructor(scene) {
    this.scene = scene || null;
    this.group = null;
    this.station = null;
    this.ships = [];
    this.slots = [];
    this.lights = [];
    this.beacons = [];
    this.strips = [];
    this.crane = null;
    this.dust = null;
    this.dustBase = null;
    this.door = null;
    this.signTexture = null;
    this.padRing = null;
    this.shuttle = null;
    this._t = 0;
    this.doorT = 0;
    this._snap = false;
    this._camA = new THREE.Vector3();
    this._camB = new THREE.Vector3();
    this._look = new THREE.Vector3();
    this._tmp = new THREE.Vector3();
  }

  show(station, ships, offset = null) {
    this.hide();
    if (!this.scene || !station) return;
    this.station = station;
    this.hangarOffset = offset ? offset.clone() : DEFAULT_OFFSET.clone();
    this.ships = (ships || []).slice(0, 7);
    const theme = HANGAR_THEMES[station.theme] || DEFAULT_THEME;
    const T = theme;
    this._t = 0;
    this.doorT = 0;
    this._snap = true;

    const group = new THREE.Group();
    group.name = `hangar_${station.id || station.theme}`;
    const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.35, ...opts });
    const glowMat = (color) => new THREE.MeshBasicMaterial({ color });

    // Floor + landing pad with glowing ring.
    const floor = new THREE.Mesh(new THREE.BoxGeometry(140, 4, 110), mat(T.floor));
    floor.position.y = -2;
    group.add(floor);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(15, 16, 1.2, 28), mat(0x11161f, { roughness: 0.5, metalness: 0.6 }));
    pad.position.set(0, 0.6, 12);
    group.add(pad);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(15.5, 0.7, 8, 40), glowMat(T.trim));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 1.3, 12);
    group.add(ring);
    this.padRing = ring;

    // Walls (back/sides/ceiling); front wall is a door frame.
    const wallMat = mat(T.wall);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(140, 44, 4), wallMat);
    backWall.position.set(0, 22, 53);
    group.add(backWall);
    for (const side of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(4, 44, 110), wallMat);
      w.position.set(side * 68, 22, 0);
      group.add(w);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(6, 44, 6), mat(T.floor));
      pillar.position.set(side * 64, 22, -20);
      group.add(pillar);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 10), glowMat(0xff3030).clone());
      beacon.position.set(side * 64, 40, -20);
      group.add(beacon);
      this.beacons.push(beacon);
    }
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(140, 4, 110), mat(T.floor));
    ceil.position.y = 44;
    group.add(ceil);
    // Ceiling light bars.
    for (let i = -1; i <= 1; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(40, 1, 3), glowMat(T.glow));
      bar.position.set(0, 41.5, i * 28);
      group.add(bar);
    }
    // Door frame + forcefield door (slides open on arrival).
    for (const side of [-1, 1]) {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(8, 30, 6), mat(T.floor));
      jamb.position.set(side * 29, 15, -53);
      group.add(jamb);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(66, 8, 6), mat(T.floor));
    lintel.position.set(0, 33, -53);
    group.add(lintel);
    this.door = new THREE.Mesh(
      new THREE.PlaneGeometry(50, 26),
      new THREE.MeshBasicMaterial({ color: T.trim, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    this.door.position.set(0, 13, -53);
    group.add(this.door);

    // Chasing floor strips.
    for (let i = 0; i < 8; i++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(3, 0.3, 10), glowMat(T.trim).clone());
      const side = i % 2 === 0 ? -1 : 1;
      strip.position.set(side * 52, 0.2, -35 + Math.floor(i / 2) * 24);
      group.add(strip);
      this.strips.push(strip);
    }

    // Overhead gantry crane (slides along x).
    const crane = new THREE.Group();
    const beam = new THREE.Mesh(new THREE.BoxGeometry(110, 3, 5), mat(0x39424f, { metalness: 0.7, roughness: 0.4 }));
    crane.add(beam);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(8, 6, 7), mat(T.trim));
    cab.position.y = -4;
    crane.add(cab);
    const cable = new THREE.Mesh(new THREE.BoxGeometry(0.6, 12, 0.6), mat(0x111318));
    cable.position.y = -12;
    crane.add(cable);
    const hook = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), glowMat(T.glow));
    hook.position.y = -19;
    crane.add(hook);
    crane.position.set(0, 38, -8);
    group.add(crane);
    this.crane = crane;

    // Back-wall signage.
    this.signTexture = canvasSignTexture(station.name || station.id || 'STATION', T.label);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(52, 16),
      new THREE.MeshBasicMaterial({ map: this.signTexture })
    );
    sign.position.set(0, 26, 50.8);
    sign.rotation.y = Math.PI;
    group.add(sign);

    // Parked NPC shuttle for scale and life.
    try {
      const shuttle = ShipBuilder.buildShip('human', 3.7);
      shuttle.scale.setScalar(1.1);
      shuttle.position.set(-46, 4, -24);
      shuttle.rotation.y = 0.7;
      group.add(shuttle);
      this.shuttle = shuttle;
    } catch { this.shuttle = null; }

    // Drifting dust motes.
    const dustCount = 120;
    const dp = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dp[i * 3] = (Math.random() - 0.5) * 120;
      dp[i * 3 + 1] = Math.random() * 38 + 2;
      dp[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    this.dustBase = dp.slice();
    const dustGeom = new THREE.BufferGeometry();
    dustGeom.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    this.dust = new THREE.Points(dustGeom, new THREE.PointsMaterial({
      color: T.glow, size: 0.5, transparent: true, opacity: 0.5,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    group.add(this.dust);

    // Interior lighting (removed on hide).
    const key = new THREE.PointLight(T.warm, 1.3, 160);
    key.position.set(0, 32, 10);
    group.add(key);
    this.lights.push(key);
    const doorGlow = new THREE.PointLight(T.trim, 1.0, 110);
    doorGlow.position.set(0, 14, -44);
    group.add(doorGlow);
    this.lights.push(doorGlow);

    // Park ships on the pad (mesh placement only; sim is paused while docked).
    this.slots = [];
    const slotOffsets = [
      [0, 5, 14], [-26, 5, 22], [26, 5, 22],
      [-46, 5, 32], [46, 5, 32], [-12, 5, 34], [12, 5, 34]
    ];
    this.ships.forEach((ship, idx) => {
      if (!ship?.mesh) return;
      const [ox, oy, oz] = slotOffsets[idx % slotOffsets.length];
      const local = new THREE.Vector3(ox, oy, oz);
      this.slots.push({ ship, mesh: ship.mesh, local });
      ship.mesh.position.copy(local).add(group.position);
      this._look.copy(ship.mesh.position).add(new THREE.Vector3(0, 0, -40));
      ship.mesh.lookAt(this._look);
    });

    this.group = group;
    this.scene.add(group);
    this.syncToStation();
  }

  syncToStation() {
    if (!this.group || !this.station?.mesh) return;
    this.group.position.copy(this.station.mesh.position).add(this.hangarOffset || DEFAULT_OFFSET);
    this.slots.forEach((slot, idx) => {
      slot.mesh.position.copy(slot.local).add(this.group.position);
      if (idx === 0) slot.mesh.position.y += Math.sin(this._t * 0.9) * 0.8;
    });
  }

  update(dt, camera, elapsed) {
    if (!this.group || !this.scene) return false;
    if (!(dt > 0)) return true;
    this._t += dt;
    this.syncToStation();

    // Bay door slides open over the first seconds after docking.
    this.doorT = Math.min(1, this.doorT + dt * 0.35);
    if (this.door) {
      this.door.position.x = -25 * this.doorT;
      this.door.material.opacity = 0.55 * (1 - this.doorT * 0.5);
    }
    // Crane patrol, beacon pulse, strip chase, dust drift.
    if (this.crane) this.crane.position.x = Math.sin(this._t * 0.08) * 25;
    this.beacons.forEach((b, i) => {
      const s = 1 + 0.35 * Math.sin(this._t * 4 + i * Math.PI);
      b.scale.setScalar(s);
    });
    this.strips.forEach((s, i) => {
      s.visible = (((this._t * 3) | 0) + i) % 4 < 2;
    });
    if (this.padRing) this.padRing.rotation.z = this._t * 0.4;
    if (this.dust) {
      const pos = this.dust.geometry.attributes.position;
      const arr = pos.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] = this.dustBase[i] + Math.sin(this._t * 0.2 + i) * 2;
        arr[i + 1] = this.dustBase[i + 1] + Math.sin(this._t * 0.3 + i * 0.7) * 1.5;
      }
      pos.needsUpdate = true;
    }
    // Slow cinematic dolly inside the bay. Anchors are relative to the bay
    // itself (not the ship: the lead's pad slot already sits 14m deep), with
    // wide margins — the bay orbits its station and the camera tracks that
    // motion with a small lag, so edge-hugging anchors end up in the walls.
    const lead = this.slots[0];
    if (camera && lead && this.group) {
      const phase = (Math.sin(this._t * 0.07) + 1) / 2;
      this._camA.copy(this.group.position).add(this._tmp.set(-20, 14, 38));
      this._camB.copy(this.group.position).add(this._tmp.set(20, 16, 30));
      this._camA.lerp(this._camB, phase);
      if (this._snap) {
        camera.position.copy(this._camA);
        this._snap = false;
      }
      camera.position.lerp(this._camA, Math.min(1, dt * 2.2));
      this._look.copy(lead.mesh.position);
      this._look.y += 4;
      camera.lookAt(this._look);
    }
    return true;
  }

  hide() {
    // Restore parked ships to their logical positions (the lead ship is then
    // repositioned by undockFromStation; wingmen have no such step).
    for (const slot of this.slots) {
      if (slot.ship?.pos) slot.mesh.position.copy(slot.ship.pos);
    }
    if (this.group && this.scene) {
      // NOTE: no geometry disposal here — the parked shuttle reuses the
      // ShipBuilder shared-geometry cache, which must stay alive.
      this.scene.remove(this.group);
      if (this.signTexture) this.signTexture.dispose?.();
      this.signTexture = null;
    }
    this.group = null;
    this.beacons = [];
    this.strips = [];
    this.crane = null;
    this.dust = null;
    this.dustBase = null;
    this.door = null;
    this.padRing = null;
    this.shuttle = null;
    this.lights = [];
    this.slots = [];
    this.ships = [];
    this.station = null;
  }
}
