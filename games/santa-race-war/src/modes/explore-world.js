/**
 * Santa Race War — Open World Explore Activities & 3D World Objects
 *
 * Manages Golden Presents, North Pole Landmark Discoveries, and Aurora Stunt Rings
 * for the playable Open World Explore mode (works headless in Node or with Babylon 3D meshes).
 */

import {
  Color3,
  MeshBuilder,
  PBRMaterial,
  StandardMaterial,
  TransformNode,
  Vector3,
} from '../../vendor/babylon.js';
import { EVENT_TYPES } from '../core/events.js';
import { clamp, dist3, lerp } from '../core/math.js';
import { awardCoins } from '../core/save.js';
import { getDriverModifiers } from '../data/drivers.js';
import { querySurfaceHeight } from '../combat/hazards.js';
import { getVehState } from './race-mode.js';

export const EXPLORE_LANDMARKS = Object.freeze([
  { id: 'christmas-plaza', name: 'Christmas Village Plaza', x: 0, z: -286, radius: 48, reward: 50 },
  { id: 'snowglobe-colosseum', name: 'Snowglobe Colosseum', x: 0, z: 0, radius: 72, reward: 50 },
  { id: 'gingerbread-ridge', name: 'Gingerbread Market Ridge', x: 355, z: -32, radius: 86, reward: 50 },
  { id: 'glacier-viaduct', name: 'Glacier Viaduct Summit', x: 55, z: 285, radius: 52, reward: 50 },
  { id: 'frozen-lake', name: 'Frozen Lake Ice Basin', x: -125, z: 225, radius: 68, reward: 50 },
  { id: 'aurora-cavern', name: 'Aurora Crystal Cavern', x: -392, z: -32, radius: 78, reward: 50 },
]);

export const EXPLORE_PRESENT_SPOTS = Object.freeze([
  { id: 'gift-royal-start', label: 'Royal Boulevard Gate', x: 0, y: 2.2, z: -238, reward: 35 },
  { id: 'gift-royal-arch', label: 'Colosseum South Esplanade', x: 0, y: 1.85, z: -135, reward: 35 },
  { id: 'gift-colosseum-turntable', label: 'Colosseum Turntable', x: 0, y: 2.5, z: -11.5, arenaGround: true, reward: 35 },
  { id: 'gift-colosseum-deck', label: 'Colosseum NE Gift Deck', x: 42.8, y: 6.5, z: 42.8, arenaGround: true, reward: 35 },
  { id: 'gift-east-causeway', label: 'Gingerbread East Causeway', x: 168, y: 3.3, z: -2, reward: 35 },
  { id: 'gift-frost-shortcut', label: 'Frost Shortcut Hairpin', x: 226, y: 6.8, z: -32, reward: 35 },
  { id: 'gift-viaduct-summit', label: 'Glacier Viaduct Overlook', x: 6, y: 30.0, z: 300, reward: 35 },
  { id: 'gift-frozen-lake-center', label: 'Frozen Lake Ice Sheet', x: -125, y: 0.05, z: 225, reward: 35 },
  { id: 'gift-north-causeway', label: 'North Lake Timber Link', x: 0, y: 1.55, z: 152, reward: 35 },
  { id: 'gift-aurora-cavern', label: 'Aurora Crystal Cavern', x: -398, y: 9.0, z: -68, reward: 35 },
  { id: 'gift-west-causeway', label: 'Workshop West Causeway', x: -185, y: 3.1, z: 5, reward: 35 },
  { id: 'gift-starlight-crest', label: 'Starlight Ramp Summit', x: -174, y: 22.0, z: -324, reward: 35 },
]);

export const EXPLORE_RING_SPOTS = Object.freeze([
  { id: 'ring-south-blvd', label: 'Royal Boulevard Gate', x: 0, y: 4.5, z: -205, yaw: 0, reward: 25 },
  { id: 'ring-colosseum-south', label: 'South Snowglobe Portal', x: 0, y: 3.6, z: -74, yaw: 0, reward: 25 },
  { id: 'ring-colosseum-north', label: 'North Snowglobe Portal', x: 0, y: 3.6, z: 74, yaw: 0, reward: 25 },
  { id: 'ring-frozen-lake-a', label: 'Frozen Lake Drift East', x: -65, y: 2.4, z: 215, yaw: Math.PI * 0.5, reward: 25 },
  { id: 'ring-frozen-lake-b', label: 'Frozen Lake Drift West', x: -185, y: 2.4, z: 230, yaw: Math.PI * 0.5, reward: 25 },
  { id: 'ring-east-causeway', label: 'Gingerbread Boost Gate', x: 185, y: 5.8, z: -4, yaw: Math.PI * 0.5, reward: 25 },
  { id: 'ring-west-causeway', label: 'Workshop Express Gate', x: -215, y: 5.9, z: 6, yaw: Math.PI * 0.5, reward: 25 },
  { id: 'ring-starlight-ramp', label: 'Starlight Sky Ring', x: -146, y: 14.5, z: -310, yaw: -Math.PI * 0.35, reward: 25 },
]);

export class ExploreWorldManager {
  /**
   * @param {any} [scene=null]
   * @param {object} [options]
   */
  constructor(scene = null, options = {}) {
    this.scene = scene || null;
    this.track = options.track || null;
    this.arena = options.arena || null;
    this.heightAt = options.heightAt || this.track?.heightAt || null;
    this.events = options.events || null;
    this.audio = options.audio || null;
    this.particles = options.particles || null;
    this.saveManager = options.saveManager || null;
    this.onToast = options.onToast || null;

    this._elapsed = 0;
    this._root = this.scene ? new TransformNode('exploreActivitiesRoot', this.scene) : null;
    this._mats = null;
    this._meshes = [];
    this._jackpots = { presents: false, landmarks: false, rings: false };
    this._activeLandmarkId = null;
    this._zoneSwitchCooldown = 0;
    this._zoneInitialized = false;
    this._lastZoneSwitchPos = { x: 0, z: 0 };
    this.coinsEarned = 0;
    this.currentZoneName = 'Christmas Village Plaza';

    if (this.scene) {
      this._initMaterials();
    }

    this.landmarks = EXPLORE_LANDMARKS.map((lm) => ({
      ...lm,
      discovered: false,
      beaconMesh: null,
    }));

    this.presents = EXPLORE_PRESENT_SPOTS.map((sp) => {
      const groundY = this._resolveGroundY(sp.x, sp.y, sp.z, sp.arenaGround);
      const item = {
        ...sp,
        type: 'explore-present',
        collected: false,
        position: { x: sp.x, y: groundY + 1.05, z: sp.z },
        baseY: groundY + 1.05,
        mesh: null,
      };
      if (this.scene) item.mesh = this._createPresentMesh(item);
      return item;
    });

    this.rings = EXPLORE_RING_SPOTS.map((rg) => {
      const groundY = this._resolveGroundY(rg.x, rg.y - 2.2, rg.z, false);
      const y = rg.id === 'ring-starlight-ramp' ? rg.y : Math.max(rg.y, groundY + 2.35);
      const ring = {
        ...rg,
        cleared: false,
        position: { x: rg.x, y, z: rg.z },
        mesh: null,
      };
      if (this.scene) ring.mesh = this._createRingMesh(ring);
      return ring;
    });

    if (this.scene) {
      for (let i = 0; i < this.landmarks.length; i++) {
        this.landmarks[i].beaconMesh = this._createLandmarkBeacon(this.landmarks[i]);
      }
    }
  }

  _resolveGroundY(x, fallbackY, z, useArena = false) {
    if (useArena && this.arena?.getGroundHeightAt) {
      return this.arena.getGroundHeightAt(x, z, fallbackY + 1.5);
    }
    if (Number.isFinite(fallbackY)) return fallbackY;
    if (typeof this.heightAt === 'function') return this.heightAt(x, z);
    return querySurfaceHeight({ x, y: fallbackY ?? 2, z }, this.track, this.arena);
  }

  _initMaterials() {
    const s = this.scene;
    const goldMat = new PBRMaterial('exploreGiftGoldMat', s);
    goldMat.albedoColor = new Color3(1.0, 0.8, 0.16);
    goldMat.emissiveColor = new Color3(0.45, 0.32, 0.04);
    goldMat.metallic = 0.65;
    goldMat.roughness = 0.22;

    const ribbonMat = new PBRMaterial('exploreGiftRibbonMat', s);
    ribbonMat.albedoColor = new Color3(0.92, 0.14, 0.22);
    ribbonMat.emissiveColor = new Color3(0.32, 0.04, 0.06);
    ribbonMat.roughness = 0.25;

    const ringActiveMat = new StandardMaterial('exploreRingActiveMat', s);
    ringActiveMat.diffuseColor = new Color3(0.22, 0.92, 1.0);
    ringActiveMat.emissiveColor = new Color3(0.25, 0.9, 1.0);
    ringActiveMat.alpha = 0.85;
    ringActiveMat.disableLighting = true;

    const ringDoneMat = new StandardMaterial('exploreRingDoneMat', s);
    ringDoneMat.diffuseColor = new Color3(0.24, 0.95, 0.45);
    ringDoneMat.emissiveColor = new Color3(0.18, 0.72, 0.34);
    ringDoneMat.alpha = 0.4;
    ringDoneMat.disableLighting = true;

    const beaconUndiscMat = new StandardMaterial('exploreBeaconUndiscMat', s);
    beaconUndiscMat.diffuseColor = new Color3(0.25, 0.88, 1.0);
    beaconUndiscMat.emissiveColor = new Color3(0.22, 0.78, 1.0);
    beaconUndiscMat.alpha = 0.24;
    beaconUndiscMat.disableLighting = true;

    const beaconDiscMat = new StandardMaterial('exploreBeaconDiscMat', s);
    beaconDiscMat.diffuseColor = new Color3(1.0, 0.84, 0.22);
    beaconDiscMat.emissiveColor = new Color3(0.95, 0.72, 0.14);
    beaconDiscMat.alpha = 0.14;
    beaconDiscMat.disableLighting = true;

    this._mats = { goldMat, ribbonMat, ringActiveMat, ringDoneMat, beaconUndiscMat, beaconDiscMat };
  }

  _createPresentMesh(item) {
    const node = new TransformNode(`explorePresent-${item.id}`, this.scene);
    node.position = new Vector3(item.position.x, item.position.y, item.position.z);
    if (this._root) node.parent = this._root;

    const box = MeshBuilder.CreateBox(`${item.id}-box`, { width: 1.55, height: 1.45, depth: 1.55 }, this.scene);
    box.material = this._mats.goldMat;
    box.isPickable = false;
    box.parent = node;

    const ribA = MeshBuilder.CreateBox(`${item.id}-ribA`, { width: 1.62, height: 1.52, depth: 0.34 }, this.scene);
    ribA.material = this._mats.ribbonMat;
    ribA.isPickable = false;
    ribA.parent = node;

    const ribB = MeshBuilder.CreateBox(`${item.id}-ribB`, { width: 0.34, height: 1.52, depth: 1.62 }, this.scene);
    ribB.material = this._mats.ribbonMat;
    ribB.isPickable = false;
    ribB.parent = node;

    this._meshes.push(node, box, ribA, ribB);
    return node;
  }

  _createRingMesh(ring) {
    const torus = MeshBuilder.CreateTorus(
      `exploreRing-${ring.id}`,
      { diameter: 9.2, thickness: 0.55, tessellation: 24 },
      this.scene
    );
    torus.position = new Vector3(ring.position.x, ring.position.y, ring.position.z);
    torus.rotation.x = Math.PI * 0.5;
    torus.rotation.y = ring.yaw || 0;
    torus.material = this._mats.ringActiveMat;
    torus.isPickable = false;
    if (this._root) torus.parent = this._root;
    this._meshes.push(torus);
    return torus;
  }

  _createLandmarkBeacon(lm) {
    const groundY = this._resolveGroundY(lm.x, null, lm.z, lm.id === 'snowglobe-colosseum');
    const col = MeshBuilder.CreateCylinder(
      `exploreLandmark-${lm.id}`,
      { diameterTop: 2.2, diameterBottom: 4.8, height: 28, tessellation: 12 },
      this.scene
    );
    col.position = new Vector3(lm.x, groundY + 14, lm.z);
    col.material = this._mats.beaconUndiscMat;
    col.isPickable = false;
    if (this._root) col.parent = this._root;
    this._meshes.push(col);
    return col;
  }

  _award(amount, reason) {
    const disc = this.saveManager?.data?.exploreDiscovered;
    if (reason && Array.isArray(disc)) {
      if (disc.includes(reason)) return;
      disc.push(reason);
    }
    this.coinsEarned += amount;
    if (this.saveManager?.data) {
      awardCoins(this.saveManager.data, amount, reason);
      this.saveManager.save?.();
    }
  }

  step(dt, vehicles = []) {
    const stepDt = clamp(dt || 1 / 60, 0.001, 0.1);
    this._elapsed += stepDt;

    for (let v = 0; v < vehicles.length; v++) {
      const veh = vehicles[v];
      const vs = getVehState(veh);
      if (!vs || vs.eliminated || !vs.position || !vs.isPlayer) continue;

      const mods = vs.driverId ? getDriverModifiers(vs.driverId) : null;
      const pickupMult = mods?.pickupRadiusMult ?? 1.0;

      const isPrimaryPlayer = vs.id === 'player' || (vs.isPlayer && vs.playerIndex !== 1 && v === 0);

      // 1. Landmark Discoveries & Current District Zone (with +-14m hysteresis + 4m displacement lock so stationary cars never oscillate BUG-20)
      let insideZone = null;
      let insideId = null;
      const activeLm = this._activeLandmarkId
        ? this.landmarks.find((l) => l.id === this._activeLandmarkId)
        : null;
      if (isPrimaryPlayer && activeLm) {
        const dActive = Math.hypot(vs.position.x - activeLm.x, vs.position.z - activeLm.z);
        if (dActive <= activeLm.radius + 14) {
          insideZone = activeLm.name;
          insideId = activeLm.id;
        }
      }
      for (let i = 0; i < this.landmarks.length; i++) {
        const lm = this.landmarks[i];
        const dXZ = Math.hypot(vs.position.x - lm.x, vs.position.z - lm.z);
        if (dXZ <= lm.radius) {
          if (isPrimaryPlayer && !insideZone) {
            insideZone = lm.name;
            insideId = lm.id;
          }
          if (!lm.discovered) {
            lm.discovered = true;
            if (lm.beaconMesh && this._mats) {
              lm.beaconMesh.material = this._mats.beaconDiscMat;
            }
            this._award(lm.reward, `explore-landmark:${lm.id}`);
            const discoveredCount = this.landmarks.filter((l) => l.discovered).length;
            this.audio?.playLapComplete?.(false);
            this.onToast?.(`📍 Discovered ${lm.name}! (${discoveredCount}/${this.landmarks.length} · +${lm.reward} 💰)`, 'gold', 2.8);
            if (!this._jackpots.landmarks && discoveredCount === this.landmarks.length) {
              this._jackpots.landmarks = true;
              this._award(150, 'explore-all-landmarks');
              this.onToast?.('🗺️ ALL 6 LANDMARKS DISCOVERED! +150 💰', 'gold', 3.4);
            }
          }
        }
      }
      if (isPrimaryPlayer) {
        this._zoneSwitchCooldown = Math.max(0, (this._zoneSwitchCooldown || 0) - stepDt);
        let nextZone = insideZone;
        if (!nextZone) {
          const pz = vs.position.z;
          if (this.currentZoneName === 'Northern Ice Frontier') {
            nextZone = pz >= 132 ? 'Northern Ice Frontier' : (pz < -176 ? 'Candy Village District' : 'North Pole Valley');
          } else if (this.currentZoneName === 'Candy Village District') {
            nextZone = pz <= -162 ? 'Candy Village District' : (pz > 148 ? 'Northern Ice Frontier' : 'North Pole Valley');
          } else if (pz > 148) {
            nextZone = 'Northern Ice Frontier';
          } else if (pz < -176) {
            nextZone = 'Candy Village District';
          } else {
            nextZone = 'North Pole Valley';
          }
        }
        const movedFromLastSwitch = Math.hypot(
          vs.position.x - this._lastZoneSwitchPos.x,
          vs.position.z - this._lastZoneSwitchPos.z
        );
        if (!this._zoneInitialized) {
          this.currentZoneName = nextZone;
          this._activeLandmarkId = insideId;
          this._lastZoneSwitchPos = { x: vs.position.x, z: vs.position.z };
          this._zoneInitialized = true;
        } else if (nextZone !== this.currentZoneName) {
          if (movedFromLastSwitch >= 4.0 && (insideId || this._zoneSwitchCooldown <= 0)) {
            this.currentZoneName = nextZone;
            this._activeLandmarkId = insideId;
            this._lastZoneSwitchPos = { x: vs.position.x, z: vs.position.z };
            this._zoneSwitchCooldown = 0.85;
          }
        } else {
          this._activeLandmarkId = insideId;
        }
      }

      // 2. Hidden Golden Presents
      const giftRadius = 4.4 * pickupMult;
      for (let i = 0; i < this.presents.length; i++) {
        const pr = this.presents[i];
        if (pr.collected) continue;
        if (dist3(vs.position, pr.position) <= giftRadius) {
          pr.collected = true;
          pr.mesh?.setEnabled?.(false);
          this._award(pr.reward, `explore-present:${pr.id}`);
          vs.score = (vs.score || 0) + 100;
          vs.nitro = clamp((vs.nitro || 0) + 0.35, 0, 1);
          const gotCount = this.presents.filter((p) => p.collected).length;
          this.audio?.playPickup?.('coin');
          this.particles?.emitExplosion?.(pr.position, [1.0, 0.85, 0.25], 24);
          this.onToast?.(`🎁 Golden Present Found! (${gotCount}/${this.presents.length} · +${pr.reward} 💰)`, 'gold', 2.4);
          if (!this._jackpots.presents && gotCount === this.presents.length) {
            this._jackpots.presents = true;
            this._award(150, 'explore-all-presents');
            this.onToast?.('🎁 ALL 12 GOLDEN PRESENTS FOUND! +150 💰', 'gold', 3.4);
          }
        }
      }

      // 3. Aurora Stunt & Speed Rings
      const ringRadius = 5.4 * pickupMult;
      for (let i = 0; i < this.rings.length; i++) {
        const rg = this.rings[i];
        if (rg.cleared) continue;
        if (dist3(vs.position, rg.position) <= ringRadius) {
          rg.cleared = true;
          if (rg.mesh && this._mats) {
            rg.mesh.material = this._mats.ringDoneMat;
          }
          this._award(rg.reward, `explore-ring:${rg.id}`);
          vs.score = (vs.score || 0) + 75;
          vs.nitro = clamp((vs.nitro || 0) + 0.25, 0, 1);
          if (typeof veh.applyBoost === 'function') {
            veh.applyBoost(1.2, 1.32);
          } else {
            vs.boostTimer = Math.max(vs.boostTimer || 0, 1.2);
            vs.boostMult = Math.max(vs.boostMult || 1, 1.32);
          }
          const clearedCount = this.rings.filter((r) => r.cleared).length;
          this.audio?.playStuntLand?.();
          this.particles?.emitExplosion?.(rg.position, [0.25, 0.92, 1.0], 24);
          this.onToast?.(`🌀 Aurora Ring Cleared! (${clearedCount}/${this.rings.length} · +${rg.reward} 💰)`, 'info', 2.2);
          if (!this._jackpots.rings && clearedCount === this.rings.length) {
            this._jackpots.rings = true;
            this._award(150, 'explore-all-rings');
            this.onToast?.('🌀 ALL 8 AURORA RINGS CLEARED! +150 💰', 'gold', 3.4);
          }
        }
      }
    }

    // Animate 3D collectibles & rings cleanly
    if (this.scene) {
      for (let i = 0; i < this.presents.length; i++) {
        const pr = this.presents[i];
        if (!pr.collected && pr.mesh) {
          const bob = Math.sin(this._elapsed * 3.4 + i) * 0.25;
          pr.mesh.position.y = pr.baseY + bob;
          pr.mesh.rotation.y = this._elapsed * 1.8 + i * 0.4;
        }
      }
      for (let i = 0; i < this.rings.length; i++) {
        const rg = this.rings[i];
        if (rg.mesh) {
          const pulse = rg.cleared ? 0.9 : 1 + Math.sin(this._elapsed * 4.2 + i) * 0.05;
          rg.mesh.scaling.set(pulse, pulse, pulse);
        }
      }
    }
  }

  getSummary() {
    const presentsCollected = this.presents.filter((p) => p.collected).length;
    const landmarksDiscovered = this.landmarks.filter((l) => l.discovered).length;
    const ringsCleared = this.rings.filter((r) => r.cleared).length;
    const minimapMarkers = [];

    for (let i = 0; i < this.presents.length; i++) {
      const p = this.presents[i];
      if (!p.collected) minimapMarkers.push({ kind: 'present', x: p.position.x, z: p.position.z });
    }
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (!r.cleared) minimapMarkers.push({ kind: 'ring', x: r.position.x, z: r.position.z });
    }
    for (let i = 0; i < this.landmarks.length; i++) {
      const l = this.landmarks[i];
      if (!l.discovered) minimapMarkers.push({ kind: 'landmark', x: l.x, z: l.z });
    }

    return {
      presentsCollected,
      presentsTotal: this.presents.length,
      landmarksDiscovered,
      landmarksTotal: this.landmarks.length,
      ringsCleared,
      ringsTotal: this.rings.length,
      coinsEarned: this.coinsEarned,
      currentZoneName: this.currentZoneName,
      minimapMarkers,
    };
  }

  dispose() {
    for (let i = 0; i < this._meshes.length; i++) {
      this._meshes[i]?.dispose?.();
    }
    this._meshes.length = 0;
    if (this._mats) {
      for (const m of Object.values(this._mats)) m?.dispose?.();
      this._mats = null;
    }
    if (this._root) {
      this._root.dispose();
      this._root = null;
    }
  }
}
