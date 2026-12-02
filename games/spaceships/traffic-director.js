// TrafficDirector - ambient civilian freight traffic between stations.
// Freighters fly ping-pong lanes station-to-station with smooth steering,
// giving the system a lived-in feel. They are radar-visible (green, like
// wingmen: entries expose { id, pos }) but never join combat, targeting,
// collisions, or autopilot obstacle lists.
import { ShipBuilder } from './ship-builder.js';

const THREE = window.THREE;
const SHIPS_PER_LANE = 2;
const MAX_LANES = 4;
const HAIL_RANGE = 380;
const HAIL_COOLDOWN = 75;

const FREIGHTER_NAMES = [
  'SS Meridian', 'SS Long Haul', 'MV Kestrel', 'SS Borealis',
  'MV Dustrunner', 'SS Halcyon', 'MV Ironclad Promise', 'SS Velvet Void',
  'MV Starling', 'SS Copperhead', 'MV Wayfarer', 'SS Tempest Rose'
];
const FREIGHTER_CARGO = [
  'medical supplies', 'reactor parts', 'colonist rations', 'mining drones',
  'terraforming seed stock', 'luxury textiles', 'water ice', 'engine coils'
];

function hailLine(entry) {
  const [a, b] = entry.route;
  const lines = [
    `${entry.name} hauling ${entry.cargo} to ${b} — clear skies, pilot.`,
    `${entry.name} on the ${a} run — watch for raiders out here.`,
    `${entry.name}: ${entry.cargo} bound for ${b}. Safe flying.`,
    `${entry.name} to traffic control: holding lane, no complaints.`
  ];
  return `📻 ${lines[Math.floor(Math.random() * lines.length)]}`;
}

function distressLine(entry) {
  return `🆘 ${entry.name} under pirate attack! Requesting immediate assistance!`;
}

function thanksLine(entry) {
  const lines = [
    `${entry.name}: raider destroyed — you saved our cargo! Much obliged, pilot.`,
    `${entry.name}: we're back underway thanks to you. The lanes owe you one.`,
    `${entry.name}: pirate down! Drinks are on us next time you dock.`
  ];
  return `📻 ${lines[Math.floor(Math.random() * lines.length)]}`;
}

function ramLine(entry) {
  const lines = [
    `${entry.name}: hey! Watch the paint, pilot!`,
    `${entry.name}: you just rammed a civilian freighter! Report filed.`,
    `${entry.name}: ow! Keep your distance, hotshot.`
  ];
  return `📻 ${lines[Math.floor(Math.random() * lines.length)]}`;
}

export class TrafficDirector {
  constructor(scene) {
    this.scene = scene || null;
    this.fx = null;
    this.ships = [];
    this.onHail = null;
    this.onRequestRaid = null;
    this.onRescueReward = null;
    this.onEscortArrived = null;
    this._hailClock = 0;
    this._nameIdx = 0;
    this._raidTimer = 70 + Math.random() * 50;
    this._t = 0;
    this._steer = new THREE.Vector3();
    this._look = new THREE.Vector3();
    this._rear = new THREE.Vector3();
    this._nozzle = new THREE.Vector3();
  }

  start(stations, fx = null) {
    this.dispose();
    if (fx) this.fx = fx;
    this._raidTimer = 70 + Math.random() * 50;
    if (!this.scene) return;
    const ports = (stations || []).filter(s => s && s.mesh && s.mesh.position);
    if (ports.length < 2) return;

    const lanes = [];
    for (let i = 0; i < ports.length && lanes.length < MAX_LANES; i++) {
      for (let j = i + 1; j < ports.length && lanes.length < MAX_LANES; j++) {
        lanes.push([ports[i], ports[j]]);
      }
    }

    const upRef = new THREE.Vector3(0, 1, 0);
    lanes.forEach(([portA, portB], li) => {
      const a = portA.mesh.position;
      const b = portB.mesh.position;
      const dir = b.clone().sub(a);
      const len = Math.max(1, dir.length());
      dir.normalize();
      const side = new THREE.Vector3().crossVectors(dir, upRef);
      if (side.lengthSq() < 0.01) side.set(1, 0, 0);
      side.normalize();
      const up = new THREE.Vector3().crossVectors(side, dir).normalize();
      for (let k = 0; k < SHIPS_PER_LANE; k++) {
        const lat = (k === 0 ? 1 : -1) * (48 + li * 22 + Math.random() * 24);
        const vert = (((li + k) % 2 === 0) ? 1 : -1) * (28 + Math.random() * 38);
        const off = side.clone().multiplyScalar(lat).addScaledVector(up, vert);
        const margin = Math.min(170, len * 0.12);
        const p0 = a.clone().addScaledVector(dir, margin).add(off);
        const p1 = b.clone().addScaledVector(dir, -margin).add(off);
        const mesh = ShipBuilder.buildShip('human', Math.random() * 10);
        mesh.scale.setScalar(1.9);
        const startT = Math.random();
        const endIdx = Math.random() < 0.5 ? 1 : 0;
        mesh.position.copy(p0.clone().lerp(p1, startT));
        this.scene.add(mesh);
        // Wingtip strobes plus constant port/starboard running lights so
        // freighters read as traffic at long range even with dark liveries.
        const strobeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const strobeGeo = new THREE.SphereGeometry(0.85, 6, 6);
        const strobes = [-7.5, 7.5].map(x => {
          const m = new THREE.Mesh(strobeGeo, strobeMat);
          m.position.set(x, 1.6, -2);
          mesh.add(m);
          return m;
        });
        const navGeo = new THREE.SphereGeometry(0.5, 6, 6);
        const portLight = new THREE.Mesh(navGeo, new THREE.MeshBasicMaterial({ color: 0xff2222 }));
        portLight.position.set(-8.5, 1.2, 0);
        mesh.add(portLight);
        const starboardLight = new THREE.Mesh(navGeo, new THREE.MeshBasicMaterial({ color: 0x22ff44 }));
        starboardLight.position.set(8.5, 1.2, 0);
        mesh.add(starboardLight);
        const entry = {
          id: `traffic_${li}_${k}`,
          strobes,
          strobeSeed: Math.random() * 10,
          colorHex: 0x34d399,
          mesh,
          pos: mesh.position,
          vel: new THREE.Vector3(),
          ends: [p0, p1],
          docks: [
            a.clone().addScaledVector(dir, 70).add(off),
            b.clone().addScaledVector(dir, -70).add(off)
          ],
          off,
          mode: 'cruise',
          dockTimer: 0,
          endIdx,
          target: (endIdx === 0 ? p0 : p1).clone(),
          bobPhase: Math.random() * Math.PI * 2,
          name: FREIGHTER_NAMES[this._nameIdx++ % FREIGHTER_NAMES.length],
          cargo: FREIGHTER_CARGO[Math.floor(Math.random() * FREIGHTER_CARGO.length)],
          route: [portA.name || 'Outpost Alpha', portB.name || 'Vulcan Refinery'],
          lastHail: -Math.random() * HAIL_COOLDOWN,
          hull: 120,
          maxHull: 120,
          baseSpeed: 26 + Math.random() * 14,
          raider: null,
          lastRaider: null,
          distressed: false,
          disabled: false,
          repairTimer: 0,
          ramCooldown: 0,
          lastRamHail: -999
        };
        entry.speed = entry.baseSpeed;
        // Ship models face -Z; Object3D.lookAt aims +Z at the target, so aim
        // behind the ship to face the direction of travel.
        this._look.copy(entry.pos).sub(entry.target).add(entry.pos);
        mesh.lookAt(this._look);
        this.ships.push(entry);
      }
    });
  }

  update(dt, lead = null, aliens = null) {
    if (!this.ships.length || !(dt > 0)) return;
    this._t += dt;
    this._hailClock += dt;
    const leadPos = lead?.pos ?? null;
    const leadVel = lead?.vel ?? null;

    // Pirate raid scheduler: every so often one raider peels off to hit a lane.
    this._raidTimer -= dt;
    if (this._raidTimer <= 0) {
      this._raidTimer = 85 + Math.random() * 65;
      if (this.onRequestRaid && aliens) {
        const liveRaids = aliens.filter(a => a.prey && a.health > 0).length;
        const victim = this.ships.find(s => !s.disabled && s.hull > 0 && (!s.raider || !aliens.includes(s.raider)));
        if (liveRaids < 2 && victim) {
          try { this.onRequestRaid(victim); } catch {}
        }
      }
    }

    for (const s of this.ships) {
      // Resolve raider death: freighter thanks its rescuer, or starts repairs.
      // lastRaider covers pirates that broke off to fight back before dying.
      for (const key of ['raider', 'lastRaider']) {
        if (s[key] && (!aliens || !aliens.includes(s[key]))) {
          s[key] = null;
          s.distressed = false;
          if (!s.disabled && s.hull > 0) {
            s.lastHail = this._hailClock;
            try { this.onHail?.(thanksLine(s)); } catch {}
            try { this.onRescueReward?.(s); } catch {}
          } else if (s.disabled && s.repairTimer <= 0) {
            s.repairTimer = 30;
          }
        }
      }
      // Jury-rig repairs on disabled freighters.
      if (s.disabled) {
        s.repairTimer -= dt;
        if (s.repairTimer <= 0) {
          s.disabled = false;
          s.hull = 50;
          s.speed = s.baseSpeed;
          s.lastHail = this._hailClock;
          try { this.onHail?.(`📻 ${s.name} is back underway — thanks for driving off that pirate.`); } catch {}
        }
      }
      // Steer this ship's raider (if any) on an intercept course.
      if (s.raider && aliens?.includes(s.raider)) this.updateRaider(s.raider, s, dt);
      // Lane state machine: cruise the lane, flare to a docking approach,
      // hold for cargo exchange, then depart for the far end.
      let cruiseSpeed = s.speed;
      if (!s.disabled) {
        if (s.mode === 'cruise') {
          this._steer.copy(s.target).sub(s.pos);
          if (this._steer.length() < 60) {
            s.mode = 'docking';
            s.target.copy(s.docks[s.endIdx]);
          }
        } else if (s.mode === 'docking') {
          this._steer.copy(s.target).sub(s.pos);
          const dockDist = this._steer.length();
          cruiseSpeed = Math.min(s.baseSpeed, 10 + dockDist * 0.3);
          if (dockDist < 14) {
            s.mode = 'docked';
            s.dockTimer = 15 + Math.random() * 12;
            s.speed = 0;
            cruiseSpeed = 0;
            try { this.onEscortArrived?.(s); } catch {}
          }
        } else if (s.mode === 'docked') {
          s.dockTimer -= dt;
          cruiseSpeed = 0;
          if (s.dockTimer <= 0) {
            s.endIdx = 1 - s.endIdx;
            s.target.copy(s.ends[s.endIdx]);
            s.mode = 'cruise';
            s.speed = s.baseSpeed;
            cruiseSpeed = s.speed;
          }
        }
      }
      this._steer.copy(s.target).sub(s.pos);
      this._steer.normalize().multiplyScalar(Math.max(0, cruiseSpeed));
      const k = 1 - Math.exp(-dt * 1.1);
      s.vel.lerp(this._steer, k);
      s.pos.addScaledVector(s.vel, dt);
      s.pos.y += Math.sin(this._t * 0.7 + s.bobPhase) * dt * 1.5;
      if (s.vel.lengthSq() > 4) {
        this._look.copy(s.pos).sub(s.vel);
        s.mesh.lookAt(this._look);
      }
      // Aviation-style strobe; disabled ships flash a rapid SOS instead.
      const strobeRate = s.disabled ? 4.2 : 1.4;
      const strobeDuty = s.disabled ? 0.3 : 0.1;
      const strobeOn = ((this._t * strobeRate + s.strobeSeed) % 1.0) < strobeDuty;
      for (const st of s.strobes) st.visible = strobeOn;
      // Engine exhaust plumes, same system as player/wingman ships.
      if (this.fx && Math.random() < Math.min(1, dt * 26)) {
        this._rear.set(0, 0, 1).applyQuaternion(s.mesh.quaternion).normalize();
        const mounts = s.mesh.userData.enginePositions;
        if (mounts?.length) {
          for (const mount of mounts) {
            this._nozzle.set(mount[0], mount[1], mount[2]);
            s.mesh.localToWorld(this._nozzle);
            this.fx.spawnThrustParticle(this._nozzle, this._rear, s.colorHex, false);
          }
        } else {
          this._nozzle.set(0, 0, 1.4);
          s.mesh.localToWorld(this._nozzle);
          this.fx.spawnThrustParticle(this._nozzle, this._rear, s.colorHex, false);
        }
      }
      // Passing freighters hail the player on comms (rare, proximity-gated).
      if (this.onHail && leadPos && this._hailClock - s.lastHail > HAIL_COOLDOWN &&
          s.pos.distanceToSquared(leadPos) < HAIL_RANGE * HAIL_RANGE) {
        s.lastHail = this._hailClock;
        try { this.onHail(hailLine(s)); } catch {}
      }
      // Ramming feedback for the lead ship (bounce itself is physics).
      if (s.ramCooldown > 0) s.ramCooldown -= dt;
      if (leadPos) this.checkRam(s, leadPos, leadVel);
    }
  }

  // Flies one pirate raider: intercept the freighter, chew its hull at close
  // range. If the raider takes a hit it breaks off and fights back (the core
  // alien loop resumes once prey is cleared).
  updateRaider(al, prey, dt) {
    if (!al || al.health <= 0 || !al.pos || !prey.pos) return;
    // Bloodied raiders (below half hull) abandon the prize and fight back.
    // The freighter remembers its attacker so the rescue thanks still fires.
    if (al.health < al.maxHealth * 0.5) {
      al.prey = null;
      prey.raider = null;
      prey.lastRaider = al;
      prey.distressed = false;
      return;
    }
    this._steer.copy(prey.pos).sub(al.pos);
    const dist = this._steer.length();
    const arrive = Math.min(1, dist / 120);
    const raidSpeed = (al.maxSpeed || 175) * (0.55 + 0.45 * arrive);
    this._steer.normalize().multiplyScalar(raidSpeed);
    const k = 1 - Math.exp(-dt * 1.6);
    al.vel.lerp(this._steer, k);
    al.pos.addScaledVector(al.vel, dt);
    if (al.vel.lengthSq() > 4) {
      this._look.copy(al.pos).sub(al.vel);
      al.mesh.lookAt(this._look);
    }
    if (this.fx && Math.random() < Math.min(1, dt * 22)) {
      this._rear.set(0, 0, 1).applyQuaternion(al.mesh.quaternion).normalize();
      this._nozzle.set(0, 0, 1.4);
      al.mesh.localToWorld(this._nozzle);
      this.fx.spawnThrustParticle(this._nozzle, this._rear, al.colorHex || 0xef4444, false);
    }
    if (dist < 70 && !prey.disabled) {
      prey.hull = Math.max(0, prey.hull - 6 * dt);
      if (!prey.distressed) {
        prey.distressed = true;
        prey.lastHail = this._hailClock;
        try { this.onHail?.(distressLine(prey)); } catch {}
      }
      if (this.fx && Math.random() < Math.min(1, dt * 9)) {
        this._nozzle.copy(prey.pos).add(new THREE.Vector3(
          (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 14));
        this.fx.spawnExplosion(this._nozzle, 0xffb020, 5);
      }
      if (prey.hull <= 0) {
        prey.disabled = true;
        prey.speed = 0;
        prey.repairTimer = 0;
        prey.lastHail = this._hailClock;
        try { this.onHail?.(`🆘 ${prey.name} is dead in the water! Hull breached — we need help!`); } catch {}
      }
    }
  }

  // Called by the core combat loop when any alien dies (including raiders
  // that respawn elsewhere: the kill still counts as a rescue).
  notifyRaiderKilled(al) {
    if (!al) return;
    for (const s of this.ships) {
      if (s.raider === al || s.lastRaider === al) {
        s.raider = null;
        s.lastRaider = null;
        s.distressed = false;
        if (!s.disabled && s.hull > 0) {
          s.lastHail = this._hailClock;
          try { this.onHail?.(thanksLine(s)); } catch {}
          try { this.onRescueReward?.(s); } catch {}
        } else if (s.disabled && s.repairTimer <= 0) {
          s.repairTimer = 30;
        }
      }
    }
  }

  // Collision bodies for the flight-dynamics obstacle system: freighters
  // are solid to every ship (bounce + autopilot avoidance included).
  collisionBodies() {
    return this.ships.map(s => ({ center: s.pos, radius: 12, entry: s }));
  }

  // Ramming feedback: the flight model bounces positions apart; here the
  // freighter takes a dent, sparks, and complains on comms. Only genuine
  // impacts count — the bounce shell keeps brushes outside this range, and a
  // closing-speed gate keeps gentle contact quiet.
  checkRam(entry, leadPos, leadVel) {
    if (!entry || entry.disabled || !leadPos || entry.ramCooldown > 0) return false;
    this._steer.copy(entry.pos).sub(leadPos);
    const dist = this._steer.length();
    if (dist > 40 || dist < 0.001) return false;
    const closing = leadVel ? leadVel.dot(this._steer.normalize()) : 100;
    if (closing < 30) return false;
    entry.ramCooldown = 1.5;
    // Impact momentum: the fighter sheds most of its velocity, the heavy
    // freighter barely shudders (and _steer already holds the push direction).
    if (leadVel) leadVel.multiplyScalar(0.25);
    entry.vel.addScaledVector(this._steer, 3);
    entry.hull = Math.max(0, entry.hull - 6);
    if (this.fx) {
      this._nozzle.copy(entry.pos).add(new THREE.Vector3(
        (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 10));
      this.fx.spawnExplosion(this._nozzle, 0xffd23f, 6);
    }
    if (this._hailClock - entry.lastRamHail > 45) {
      entry.lastRamHail = this._hailClock;
      try { this.onHail?.(ramLine(entry)); } catch {}
    }
    if (entry.hull <= 0 && !entry.disabled) {
      entry.disabled = true;
      entry.speed = 0;
      entry.repairTimer = 0;
      entry.lastHail = this._hailClock;
      try { this.onHail?.(`🆘 ${entry.name} is dead in the water! Hull breached — we need help!`); } catch {}
    }
    return true;
  }

  dispose() {
    for (const s of this.ships) {
      if (s.mesh) this.scene?.remove(s.mesh);
      if (s.raider) s.raider.prey = null;
    }
    this.ships = [];
  }
}
