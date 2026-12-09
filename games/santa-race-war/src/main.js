/**
 * Santa Race War — Main Entrypoint & Runtime Orchestrator
 */

import {
  MeshBuilder,
  PBRMaterial,
  StandardMaterial,
  Color3,
  Vector3,
  Quaternion,
  SpotLight,
} from '../vendor/babylon.js';

import {
  GAME_STATES,
  MODE_IDS,
  FIXED_DT,
  MAX_FRAME_DT,
  MAX_SUBSTEPS,
  createVehicleInput,
} from './contracts.js';
import { EventBus, EVENT_TYPES } from './core/events.js';
import { clamp, wrapAngle } from './core/math.js';
import { createEngineAndScene } from './core/engine.js';
import { createInputManager } from './core/input.js';
import { SaveManager, awardCoins } from './core/save.js';
import { CARS, getCarById, getComputedCarSpecs } from './data/cars.js';
import { DRIVERS, getDriverById, getDriverModifiers } from './data/drivers.js';
import {
  applyMatchProgression,
  computeMatchRewards,
  evaluateAchievements,
  generateSessionChallenges,
} from './data/progression.js';

import { initHavok, stepPhysics } from './physics/havok-init.js';
import { VehicleController } from './physics/vehicle.js';
import { CollisionSystem } from './physics/collisions.js';

import { buildWorld } from './world/world-builder.js';
import { CameraRig, computeChaseCameraTarget } from './world/camera.js';
import { VfxParticles } from './world/particles.js';
import { MinimapRenderer } from './world/minimap.js';

import { buildCarMesh } from './entities/car-mesh.js';
import { buildDriverMesh } from './entities/driver-mesh.js';
import { InteractablesManager } from './entities/interactables.js';

import { CombatManager } from './combat/items.js';
import { resolveCombatHit } from './combat/hazards.js';
import { ModeManager } from './modes/mode-manager.js';
import { resolveEndlessTrafficCollisions } from './modes/race-mode.js';
import { RaceAIController } from './ai/race-ai.js';
import { BattleAIController } from './ai/battle-ai.js';

import { SynthAudio } from './audio/synth-audio.js';
import { HudController } from './ui/hud.js';
import { MenuController } from './ui/menus.js';

const BATTLE_MODES = new Set([
  MODE_IDS.ORNAMENT_WAR,
  MODE_IDS.PRESENT_RUSH,
  MODE_IDS.STAR_CROWN,
  MODE_IDS.BLIZZARD_DERBY,
]);

const MODE_DISPLAY_NAMES = Object.freeze({
  [MODE_IDS.GRAND_PRIX]: 'GRAND PRIX',
  [MODE_IDS.TIME_TRIAL]: 'TIME TRIAL',
  [MODE_IDS.KNOCKOUT]: 'KNOCKOUT',
  [MODE_IDS.ENDLESS]: 'ENDLESS SLEIGH-RUN',
  [MODE_IDS.FREE_ROAM]: 'FREE ROAM',
  [MODE_IDS.ORNAMENT_WAR]: 'ORNAMENT WAR',
  [MODE_IDS.PRESENT_RUSH]: 'PRESENT RUSH',
  [MODE_IDS.STAR_CROWN]: 'STAR CROWN',
  [MODE_IDS.BLIZZARD_DERBY]: 'BLIZZARD DERBY',
});

function buildGarageTurntable(scene, pos) {
  const baseMat = new PBRMaterial('garagePadMat', scene);
  baseMat.albedoColor = new Color3(0.14, 0.19, 0.30);
  baseMat.metallic = 0.72;
  baseMat.roughness = 0.28;

  const ringMat = new StandardMaterial('garageRingMat', scene);
  ringMat.diffuseColor = new Color3(0.22, 0.85, 1.0);
  ringMat.emissiveColor = new Color3(0.25, 0.78, 1.0);

  const pad = MeshBuilder.CreateCylinder('garageTurntablePad', {
    diameter: 6.4,
    height: 0.28,
    tessellation: 28,
  }, scene);
  pad.position.set(pos.x, pos.y - 0.14, pos.z);
  pad.material = baseMat;
  pad.receiveShadows = true;

  const ring = MeshBuilder.CreateCylinder('garageTurntableRing', {
    diameter: 6.65,
    height: 0.08,
    tessellation: 28,
  }, scene);
  ring.position.set(pos.x, pos.y - 0.04, pos.z);
  ring.material = ringMat;

  const spot = new SpotLight(
    'garageSpot',
    new Vector3(pos.x + 3.5, pos.y + 8.5, pos.z - 4.5),
    new Vector3(-0.35, -0.85, 0.4).normalize(),
    Math.PI * 0.42,
    8,
    scene
  );
  spot.intensity = 1.65;
  spot.diffuse = new Color3(1.0, 0.96, 0.9);

  return {
    pad,
    ring,
    spot,
    dispose() {
      spot.dispose();
      ring.dispose();
      pad.dispose();
      ringMat.dispose();
      baseMat.dispose();
    },
  };
}

function yawToQuat(yawRad) {
  return Quaternion.FromEulerAngles(0, yawRad, 0);
}

class SantaRaceWarApp {
  constructor() {
    this.canvas = document.getElementById('renderCanvas');
    this.events = new EventBus();
    this.saveManager = new SaveManager();
    this.audio = new SynthAudio();
    this.audio.attachUnlockListeners();
    this.audio.setVolumes(this.saveManager.data.settings);
    this.audio.bindEvents(this.events, {
      isPlayerId: (id) => Boolean(this.vehicles.find((v) => v.id === id)?.isPlayer),
    });

    this.state = GAME_STATES.LOADING;
    this.engineCtx = null;
    this.havokCtx = null;
    this.world = null;
    this.cameraRig = null;
    this.particles = null;
    this.minimap = null;
    this.inputManager = null;
    this.hud = null;
    this.menus = null;
    this.modeManager = new ModeManager();

    // Garage preview
    this.turntablePos = { x: 18, y: 0.4, z: 12 };
    this.turntableMesh = null;
    this.previewCarMesh = null;
    this.previewDriverMesh = null;
    this.previewAngle = 0;

    // Active match runtime
    this.matchConfig = null;
    this.matchContext = null;
    this.vehicles = [];
    this.vehicleMeshes = new Map();
    this.driverMeshes = new Map();
    this.aiControllers = new Map();
    this.collisions = null;
    this.combat = null;
    this.interactables = null;
    this.playerVehicle = null;
    this.player2Vehicle = null;
    this.playerInput = createVehicleInput();
    this.player2Input = createVehicleInput();
    this.touchScratch = createVehicleInput();
    this.inputsById = Object.create(null);

    this._lastCountdownNum = 4;
    this._goBannerTimer = 0;
    this._countdownLaunchPrimed = [false, false];
    this._playerRocketStarted = false;
    this._koStreak = 0;
    this._koStreakTimer = 0;
    this._matchDistanceMeters = 0;
    this._matchItemsUsed = 0;
    this._matchOvertakes = 0;
    this._matchDriftsMagenta = 0;
    this._matchStunts = 0;
    this._starterNitroCooldown = 0;
    this._prevDriftTier = [0, 0];
    this._prevNitroActive = [false, false];
    this._matchCommitted = false;
    this._accumulator = 0;
    this._lastTime = 0;
    this._rafId = 0;
    this._boundEvents = [];
    this._collectiblesScratch = [];
    this.ghostCarMesh = null;
    this.trafficPool = [];
    this._trafficMats = null;
    this._trafficHitCooldowns = new Map();
  }

  async init() {
    this.hud = new HudController({
      eventBus: this.events,
      handleKoToast: false,
      shouldShowTouch: () => Boolean(this.inputManager?.shouldShowTouchControls?.()),
      onPause: () => this.togglePause(),
      onCameraToggle: () => {
        if (this.cameraRig) {
          const mode = this.cameraRig.cycleDriveMode();
          this.hud?.showToast(mode === 'hood' ? '📷 Hood Cam' : '📷 Chase Cam', 'info', 1.2);
        }
      },
    });

    this.menus = new MenuController({
      saveManager: this.saveManager,
      audio: this.audio,
      onStartMatch: (cfg) => this.startMatch(cfg),
      onGaragePreviewChange: (preview) => this._updateGaragePreview(preview),
      onSettingsChange: (settings) => this._applySettings(settings),
      onResume: () => this.resumeMatch(),
      onRestart: () => {
        if (this.matchConfig) this.startMatch(this.matchConfig);
      },
      onQuitToMenu: () => this.returnToMenu(),
    });

    this.menus.setLoadingProgress(15, 'Initializing Babylon.js 9 renderer…');
    const quality = this.saveManager.data.settings?.quality || 'medium';
    this.engineCtx = await createEngineAndScene(this.canvas, quality, {
      onVisibilityChange: (hidden) => {
        if (hidden && this.state === GAME_STATES.PLAYING) {
          this.pauseMatch();
        }
      },
    });

    this.menus.setLoadingProgress(38, 'Loading Havok WASM physics kernel…');
    this.havokCtx = await initHavok(this.engineCtx.scene, -22.0);
    if (!this.havokCtx?.plugin) {
      throw new Error(`Havok failed to initialize: ${this.havokCtx?.error || 'missing plugin'}`);
    }

    this.menus.setLoadingProgress(64, 'Sculpting North Pole GP & Snowglobe Colosseum…');
    this.world = buildWorld(this.engineCtx.scene, { quality });

    // Place garage turntable in Christmas Plaza overlooking Start Gantry & Giant Tree
    const plazaStart = this.world.trackSpline.sampleAtS(0);
    const tx = plazaStart.pos.x + plazaStart.binormal.x * 19;
    const tz = plazaStart.pos.z + plazaStart.binormal.z * 19;
    const ty = (this.world.heightAt ? this.world.heightAt(tx, tz) : plazaStart.pos.y) + 0.35;
    this.turntablePos = { x: tx, y: ty, z: tz };
    this.turntableMesh = buildGarageTurntable(this.engineCtx.scene, this.turntablePos);

    this.menus.setLoadingProgress(82, 'Preparing VFX, 3D camera & controls…');
    this.cameraRig = new CameraRig(this.engineCtx.scene, {
      canvas: this.canvas,
      mode: 'garage',
      turntablePos: this.turntablePos,
    });
    this.particles = new VfxParticles(this.engineCtx.scene, {
      snowCount: this.engineCtx.getPreset().snowCount,
    });
    this.minimap = new MinimapRenderer(this.hud.getMinimapCanvas(), {
      track: this.world.trackSpline,
    });
    this.inputManager = createInputManager({
      settings: this.saveManager.data.settings,
    });

    this._wireMatchEvents();
    this._updateGaragePreview({
      carId: this.saveManager.data.selectedCar,
      driverId: this.saveManager.data.selectedDriver,
      customization: this._getCarCustomization(this.saveManager.data.selectedCar),
    });

    this.menus.setLoadingProgress(100, 'Ready to race!');
    this.menus.hideLoading();
    this.state = GAME_STATES.MENU;
    this.menus.showMenu('main');
    this.audio.setMusicState({ playing: true, finalLap: false, inMenu: true });

    this._lastTime = performance.now();
    this._loop = this._loop.bind(this);
    this._rafId = requestAnimationFrame(this._loop);

    if (this.canvas) {
      this.canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        if (this.state === GAME_STATES.PLAYING) this.pauseMatch();
      });
      this.canvas.addEventListener('webglcontextrestored', () => {
        this.engineCtx?.applyResolution?.(true);
      });
    }
  }

  _wireMatchEvents() {
    this._boundEvents.forEach((u) => u());
    this._boundEvents = [
      this.events.on(EVENT_TYPES.LAP_COMPLETE, (p) => {
        const veh = this.vehicles.find((v) => v.id === p?.vehicleId);
        if (veh?.isPlayer || p?.isPlayer) {
          if (p?.finalLap ?? p?.isFinalLap) {
            this.hud.showToast('🔥 FINAL LAP!', 'gold', 2.4);
          } else {
            this.hud.showToast(`🏁 Lap ${p?.lap}`, 'info', 1.8);
          }
        }
      }),
      this.events.on(EVENT_TYPES.VEHICLE_HIT, (p) => {
        if (!p || this._handlingHit || p.fromMode || p.absorbed) return;
        const atk = this.vehicles.find((v) => v.id === p.attackerId) || null;
        const vic = this.vehicles.find((v) => v.id === (p.victimId ?? p.targetId)) || null;
        if (vic) {
          this._handlingHit = true;
          try {
            const srcObj = p.source && typeof p.source === 'object'
              ? { ...p.source, fromEvent: true }
              : {
                  type: p.source || p.type || 'combat',
                  isHeavyRam: Boolean(p.isHeavyRam),
                  relSpeed: p.relSpeed || 0,
                  instantKO: Boolean(p.instantKO),
                  fromEvent: true,
                };
            this.modeManager.handleHit(atk, vic, srcObj);
          } finally {
            this._handlingHit = false;
          }
        }
        if (p.source === 'heavy_ram' || p.isHeavyRam) {
          if (atk?.isPlayer || vic?.isPlayer) {
            this.cameraRig?.triggerShake(p.shakeIntensity || 0.35, p.shakeDuration || 0.25);
          }
          const fxPos = p.contactPos || vic?.state?.position;
          if (fxPos) {
            this.particles?.emitExplosion(fxPos, { color: { r: 1, g: 0.72, b: 0.25 } });
          }
        }
      }),
      this.events.on(EVENT_TYPES.KO, (p) => {
        if (!p) return;
        if (p.attackerIsPlayer) {
          this._koStreak = (this._koStreak || 0) + 1;
          this._koStreakTimer = 8.0;
          this.cameraRig?.triggerShake(0.42, 0.28);
          const streakLabel = this._koStreak >= 4
            ? `👑 RAMPAGE x${this._koStreak}!`
            : this._koStreak === 3
              ? '⚡ TRIPLE KO!'
              : this._koStreak === 2
                ? '🔥 DOUBLE KO!'
                : `💥 KO! ${p.victimName || 'Rival'}`;
          this.hud.showToast(streakLabel, 'gold', 2.2);
        }
      }),
      this.events.on(EVENT_TYPES.CROWN_CHANGE, (p) => {
        if (!p) return;
        if (p.holderId) {
          this.hud.showToast(p.isPlayer ? '⭐ STAR CROWN CLAIMED!' : `👑 ${p.holderName || 'Rival'} took the Crown!`, p.isPlayer ? 'gold' : 'info', 2.0);
        } else {
          this.hud.showToast('⭐ STAR CROWN KNOCKED LOOSE!', 'gold', 1.8);
        }
      }),
      this.events.on('item:roulette_tick', (p) => {
        const veh = this.vehicles.find((v) => v.id === p?.vehicleId);
        if (veh?.isPlayer) {
          this.audio.playUiClick();
        }
      }),
      this.events.on(EVENT_TYPES.DRIFT_TURBO, (p) => {
        const veh = this.vehicles.find((v) => v.id === p?.vehicleId);
        if (veh?.isPlayer) {
          if ((p?.tier || 0) >= 3) {
            this._matchDriftsMagenta = (this._matchDriftsMagenta || 0) + 1;
          }
        }
      }),
      this.events.on(EVENT_TYPES.STUNT_LAND, (p) => {
        const veh = this.vehicles.find((v) => v.id === p?.vehicleId);
        if (veh?.isPlayer) {
          this._matchStunts = (this._matchStunts || 0) + 1;
          this.hud.showToast('🌀 STUNT BOOST!', 'gold', 1.5);
        }
      }),
      this.events.on(EVENT_TYPES.OVERTAKE, (p) => {
        if (p?.isPlayer) {
          this._matchOvertakes = (this._matchOvertakes || 0) + 1;
        }
      }),
      this.events.on(EVENT_TYPES.ITEM_USE, (p) => {
        const veh = this.vehicles.find((v) => v.id === p?.vehicleId);
        if (veh?.isPlayer) {
          this._matchItemsUsed = (this._matchItemsUsed || 0) + 1;
        }
      }),
    ];
  }

  _applySettings(settings) {
    if (!settings) return;
    if (this.engineCtx && settings.quality && settings.quality !== this.engineCtx.getQuality()) {
      this.engineCtx.setQuality(settings.quality);
    }
    this.inputManager?.setSettings(settings);
    this.audio?.setVolumes(settings);
  }

  _clearGaragePreview() {
    if (this.previewDriverMesh) {
      this.previewDriverMesh.dispose?.();
      this.previewDriverMesh = null;
    }
    if (this.previewCarMesh) {
      this.previewCarMesh.dispose?.();
      this.previewCarMesh = null;
    }
  }

  _getCarCustomization(carId) {
    const customs = this.saveManager.data?.carCustomizations || {};
    return customs[carId] || {
      wrapId: 'candy-crimson',
      wheelId: 'alloy-star',
      underglowId: 'frost-cyan',
      upgrades: { engine: 1, tires: 1, nitro: 1, suspension: 1, armor: 1 },
    };
  }

  _updateGaragePreview(preview = {}) {
    if (!this.engineCtx?.scene) return;
    const carId = preview.carId || this.saveManager.data.selectedCar || 'sleigh-runner-90';
    const driverId = preview.driverId || this.saveManager.data.selectedDriver || 'nick-prime';
    const customization =
      preview.customization ||
      (preview.wrapId ? preview : null) ||
      this._getCarCustomization(carId);
    const carSpec = getCarById(carId);
    const driverDef = getDriverById(driverId);

    this._clearGaragePreview();
    this.previewCarMesh = buildCarMesh(
      this.engineCtx.scene,
      carSpec,
      customization,
      this.engineCtx.shadowGenerator
    );
    this.previewCarMesh.root.position.set(this.turntablePos.x, this.turntablePos.y + 0.36, this.turntablePos.z);
    this.previewCarMesh.root.rotationQuaternion = yawToQuat(this.previewAngle);

    this.previewDriverMesh = buildDriverMesh(this.engineCtx.scene, driverDef);
    this.previewDriverMesh.root.parent = this.previewCarMesh.bodyNode;
    this.previewDriverMesh.root.position.set(0, 0.52, -0.14);

    if (this.cameraRig) {
      this.cameraRig.setTurntableTarget(this.turntablePos);
    }
  }

  _clearEndlessTrafficPool() {
    for (let i = 0; i < this.trafficPool.length; i++) {
      const entry = this.trafficPool[i];
      for (let m = 0; m < entry.meshes.length; m++) {
        entry.meshes[m]?.dispose?.();
      }
      entry.root?.dispose?.();
    }
    this.trafficPool.length = 0;
    if (this._trafficMats) {
      for (const mat of Object.values(this._trafficMats)) {
        mat?.dispose?.();
      }
      this._trafficMats = null;
    }
    this._trafficHitCooldowns?.clear?.();
  }

  _initEndlessTrafficPool(scene, traffic = []) {
    this._clearEndlessTrafficPool();
    if (!scene || !Array.isArray(traffic) || traffic.length === 0) return;

    const cabMat = new PBRMaterial('trafficCabMat', scene);
    cabMat.albedoColor = new Color3(0.84, 0.14, 0.18);
    cabMat.metallic = 0.45;
    cabMat.roughness = 0.3;

    const cargoMat = new PBRMaterial('trafficCargoMat', scene);
    cargoMat.albedoColor = new Color3(0.08, 0.45, 0.28);
    cargoMat.metallic = 0.2;
    cargoMat.roughness = 0.55;

    const darkMat = new PBRMaterial('trafficDarkMat', scene);
    darkMat.albedoColor = new Color3(0.09, 0.1, 0.13);
    darkMat.roughness = 0.78;

    const beaconMat = new StandardMaterial('trafficBeaconMat', scene);
    beaconMat.diffuseColor = new Color3(1.0, 0.72, 0.12);
    beaconMat.emissiveColor = new Color3(1.2, 0.85, 0.16);
    beaconMat.disableLighting = true;

    this._trafficMats = { cabMat, cargoMat, darkMat, beaconMat };

    for (let i = 0; i < traffic.length; i++) {
      const tr = traffic[i];
      const root = MeshBuilder.CreateBox(`trafficChassis_${i}`, { width: 2.05, height: 0.42, depth: 4.8 }, scene);
      root.isPickable = false;
      root.material = darkMat;
      const meshes = [root];

      const cargo = MeshBuilder.CreateBox(`trafficCargo_${i}`, { width: 2.18, height: 1.75, depth: 3.1 }, scene);
      cargo.parent = root;
      cargo.position.set(0, 1.05, -0.75);
      cargo.material = cargoMat;
      cargo.isPickable = false;
      meshes.push(cargo);

      const cab = MeshBuilder.CreateBox(`trafficCab_${i}`, { width: 2.0, height: 1.35, depth: 1.45 }, scene);
      cab.parent = root;
      cab.position.set(0, 0.85, 1.55);
      cab.material = cabMat;
      cab.isPickable = false;
      meshes.push(cab);

      const beacon = MeshBuilder.CreateBox(`trafficBeacon_${i}`, { width: 0.65, height: 0.22, depth: 0.32 }, scene);
      beacon.parent = root;
      beacon.position.set(0, 1.66, 1.55);
      beacon.material = beaconMat;
      beacon.isPickable = false;
      meshes.push(beacon);

      const wheelOffsets = [[-0.98, 1.45], [0.98, 1.45], [-0.98, -1.55], [0.98, -1.55]];
      for (let w = 0; w < wheelOffsets.length; w++) {
        const wheel = MeshBuilder.CreateCylinder(`trafficWheel_${i}_${w}`, { diameter: 0.76, height: 0.3, tessellation: 12 }, scene);
        wheel.parent = root;
        wheel.position.set(wheelOffsets[w][0], -0.1, wheelOffsets[w][1]);
        wheel.rotation.z = Math.PI / 2;
        wheel.material = darkMat;
        wheel.isPickable = false;
        meshes.push(wheel);
      }

      if (tr?.pos) {
        root.position.set(tr.pos.x, tr.pos.y, tr.pos.z);
        const tDir = tr.direction || 1;
        const yaw = Math.atan2((tr.tangent?.x || 0) * tDir, (tr.tangent?.z ?? 1) * tDir);
        root.rotationQuaternion = yawToQuat(yaw);
      }
      this.trafficPool.push({ root, meshes });
    }
  }

  _updateEndlessTrafficPool() {
    const traffic = this.modeManager?.activeMode?.getTrafficObstacles?.();
    if (!traffic || this.trafficPool.length === 0) return;
    const count = Math.min(traffic.length, this.trafficPool.length);
    for (let i = 0; i < count; i++) {
      const tr = traffic[i];
      const entry = this.trafficPool[i];
      if (!tr?.pos || !entry?.root) continue;
      entry.root.position.set(tr.pos.x, tr.pos.y, tr.pos.z);
      const tDir = tr.direction || 1;
      const yaw = Math.atan2((tr.tangent?.x || 0) * tDir, (tr.tangent?.z ?? 1) * tDir);
      entry.root.rotationQuaternion = yawToQuat(yaw);
    }
  }

  _initTimeTrialGhostVisual(scene, carSpecs, cust) {
    if (this.ghostCarMesh) {
      this.ghostCarMesh.dispose?.();
      this.ghostCarMesh = null;
    }
    if (!scene) return;
    const ghostMesh = buildCarMesh(
      scene,
      carSpecs,
      {
        ...cust,
        wrapId: 'glacier-cobalt',
        primaryColor: '#38bdf8',
        secondaryColor: '#e0f2fe',
        accentColor: '#7dd3fc',
        pattern: 'solid',
        underglowId: 'frost-cyan',
      },
      null
    );
    const meshes = ghostMesh.meshes || [];
    for (let i = 0; i < meshes.length; i++) {
      meshes[i].isPickable = false;
      meshes[i].isVisible = false;
    }
    const mats = ghostMesh.materials || [];
    for (let i = 0; i < mats.length; i++) {
      const m = mats[i];
      if (!m) continue;
      m.alpha = 0.42;
      m.transparencyMode = 2;
      if (m.emissiveColor) m.emissiveColor = new Color3(0.18, 0.72, 1.0);
    }
    this.ghostCarMesh = ghostMesh;
  }

  _updateTimeTrialGhostVisual(dt) {
    if (!this.ghostCarMesh?.root) return;
    const sample = this.modeManager?.activeMode?.ghostSample;
    const meshes = this.ghostCarMesh.meshes || [];
    if (!sample) {
      for (let i = 0; i < meshes.length; i++) meshes[i].isVisible = false;
      return;
    }
    for (let i = 0; i < meshes.length; i++) meshes[i].isVisible = true;
    this.ghostCarMesh.root.position.set(sample.x, sample.y, sample.z);
    this.ghostCarMesh.root.rotationQuaternion = yawToQuat(sample.yaw || 0);
    this.ghostCarMesh.updateVisuals({ speedMps: 24, grounded: true, nitroActive: false }, dt);
  }

  _clearMatchEntities() {
    for (const v of this.vehicles) {
      this.collisions?.unregisterVehicle(v);
      v.dispose?.();
    }
    this.vehicles.length = 0;

    if (this.ghostCarMesh) {
      this.ghostCarMesh.dispose?.();
      this.ghostCarMesh = null;
    }
    this._clearEndlessTrafficPool();

    for (const dm of this.driverMeshes.values()) dm.dispose?.();
    this.driverMeshes.clear();

    for (const cm of this.vehicleMeshes.values()) cm.dispose?.();
    this.vehicleMeshes.clear();

    this.aiControllers.clear();

    this.collisions?.dispose?.();
    this.collisions = null;

    this.combat?.dispose?.();
    this.combat = null;

    this.interactables?.dispose?.();
    this.interactables = null;

    this.playerVehicle = null;
    this.player2Vehicle = null;
    this.matchContext = null;
    this.inputsById = Object.create(null);
  }

  startMatch(cfg = {}) {
    this._clearMatchEntities();
    this._clearGaragePreview();

    const modeId = cfg.modeId || MODE_IDS.GRAND_PRIX;
    const isBattle = BATTLE_MODES.has(modeId);
    const isTimeTrial = modeId === MODE_IDS.TIME_TRIAL;
    const splitScreen = !isTimeTrial && Boolean(cfg.splitScreen);
    const racerCount = isTimeTrial
      ? 1
      : Math.max(splitScreen ? 2 : 1, isBattle ? Math.min(8, Number(cfg.racerCount) || 8) : (Number(cfg.racerCount) || 8));
    const reverse = Boolean(cfg.reverse);
    const difficulty = cfg.difficulty || 'pro';
    const itemsEnabled = isTimeTrial ? false : (cfg.itemsEnabled !== false);
    const p2CarId = cfg.p2CarId || 'tinsel-turbo-s';
    const p2DriverId = cfg.p2DriverId || 'ss-carol';

    this.matchConfig = { modeId, splitScreen, difficulty, reverse, itemsEnabled, racerCount, p2CarId, p2DriverId };
    this._matchCommitted = false;
    this._goBannerTimer = 0;
    this._countdownLaunchPrimed = [false, false];
    this._playerRocketStarted = false;
    this._koStreak = 0;
    this._koStreakTimer = 0;
    this._matchDistanceMeters = 0;
    this._matchItemsUsed = 0;
    this._matchOvertakes = 0;
    this._matchDriftsMagenta = 0;
    this._matchStunts = 0;
    this._starterNitroCooldown = 0;
    this._prevDriftTier = [0, 0];
    this._prevNitroActive = [false, false];
    this._accumulator = 0;
    this.inputManager?.clear?.();
    this.inputManager?.setSplitScreen(splitScreen);

    const scene = this.engineCtx.scene;
    const track = this.world.trackSpline;
    const arena = this.world.arenaData;

    this.collisions = new CollisionSystem(scene, this.events);
    this.interactables = new InteractablesManager(scene, {
      events: this.events,
      shadowGen: this.engineCtx.shadowGenerator,
      track: isBattle ? null : track,
      arena: isBattle ? arena : null,
      modeId,
    });
    this.combat = new CombatManager(scene, {
      events: this.events,
      track: isBattle ? null : track,
      arena: isBattle ? arena : null,
      modeId,
      deferModeRules: true,
    });

    const save = this.saveManager.data;
    const playerCarId = save.selectedCar || 'sleigh-runner-90';
    const playerDriverId = save.selectedDriver || 'nick-prime';
    const playerCust = this._getCarCustomization(playerCarId);

    const spawns = [];
    if (isBattle) {
      const pads = arena.spawnPads || [];
      for (let i = 0; i < racerCount; i++) {
        const p = pads[i % pads.length] || { x: Math.cos(i) * 40, y: 1.5, z: Math.sin(i) * 40, yaw: i + Math.PI };
        spawns.push({ pos: { x: p.x, y: p.y + 0.6, z: p.z }, yaw: p.yaw ?? Math.atan2(-p.x, -p.z) });
      }
    } else {
      for (let i = 0; i < racerCount; i++) {
        const g = track.getGridTransform(i, reverse ? -1 : 1);
        spawns.push({ pos: { x: g.pos.x, y: g.pos.y + 0.65, z: g.pos.z }, yaw: g.yaw });
      }
    }

    for (let i = 0; i < racerCount; i++) {
      const isP1 = i === 0;
      const isP2 = splitScreen && i === 1;
      const isPlayer = isP1 || isP2;
      const carDef = isP1
        ? getCarById(playerCarId)
        : isP2
          ? getCarById(p2CarId)
          : CARS[(i * 2 + 1) % CARS.length];
      const driverDef = isP1
        ? getDriverById(playerDriverId)
        : isP2
          ? getDriverById(p2DriverId)
          : DRIVERS[(i * 3 + 2) % DRIVERS.length];
      const upgrades = isP1
        ? playerCust.upgrades
        : isP2
          ? this._getCarCustomization(p2CarId).upgrades
          : { engine: 2, tires: 2, nitro: 2, suspension: 2, armor: 2 };
      const cust = isP1
        ? playerCust
        : isP2
          ? { wrapId: 'evergreen-tactical', wheelId: 'alloy-star', underglowId: 'north-gold' }
          : {
              wrapId: null,
              primaryColor: driverDef.primaryColor || driverDef.suitColor,
              accentColor: driverDef.accentColor || driverDef.trimColor,
            };
      const carSpecs = getComputedCarSpecs(carDef.id, upgrades);
      const driverMods = getDriverModifiers(driverDef.id);

      const carMesh = buildCarMesh(scene, carSpecs, cust, this.engineCtx.shadowGenerator);
      const driverMesh = buildDriverMesh(scene, driverDef);
      driverMesh.root.parent = carMesh.bodyNode;
      driverMesh.root.position.set(0, 0.52, -0.14);

      const spawn = spawns[i];
      const quat = yawToQuat(spawn.yaw);
      const vehId = isP1 ? 'player' : isP2 ? 'player2' : `ai-${i}`;

      const controller = new VehicleController(scene, {
        id: vehId,
        isPlayer,
        carId: carDef.id,
        driverId: driverDef.id,
        transformNode: carMesh.root,
        position: spawn.pos,
        rotationQuaternion: quat,
        mass: carSpecs.mass || 1080,
        baseTopSpeed: carSpecs.topSpeedMps,
        baseEngineForce: carSpecs.accelForce,
        gripMult: carSpecs.gripMult,
        suspension: carSpecs.suspension,
        springStiffness: carSpecs.suspension.stiffness,
        damperCompression: carSpecs.suspension.damping,
        damperRebound: Math.round(carSpecs.suspension.damping * 0.8),
        nitroCapacity: carSpecs.nitroCapacity,
        nitroPowerMult: carSpecs.nitroPowerMult,
        armorRating: carSpecs.armorRating,
        driverStats: driverMods,
        eventBus: this.events,
      });
      controller.state.driverName = isP2 ? `${driverDef.name} (P2)` : driverDef.name;
      controller.state.carName = carDef.name;
      controller.state.faction = driverDef.faction;
      controller.state.role = driverDef.role;
      controller.state.playerIndex = isP1 ? 0 : isP2 ? 1 : -1;

      controller.teleport(spawn.pos, quat, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
      this.collisions.registerVehicle(controller);

      this.vehicles.push(controller);
      this.vehicleMeshes.set(vehId, carMesh);
      this.driverMeshes.set(vehId, driverMesh);
      this.inputsById[vehId] = createVehicleInput();

      if (isP1) {
        this.playerVehicle = controller;
      } else if (isP2) {
        this.player2Vehicle = controller;
      } else {
        const ai = isBattle
          ? new BattleAIController({ difficulty, id: vehId })
          : new RaceAIController({ difficulty, id: vehId });
        this.aiControllers.set(vehId, ai);
      }
    }

    // Initialize mode
    const savedGhosts = isTimeTrial ? this.saveManager.loadGhosts() : {};
    const ghostKey = `${modeId}:${reverse ? -1 : 1}`;
    this.matchContext = this.modeManager.startMode(modeId, {
      modeId,
      difficulty,
      reverse,
      itemsEnabled,
      racerCount,
      totalLaps: 3,
      vehicles: this.vehicles,
      track: isBattle ? null : track,
      arena: isBattle ? arena : null,
      events: this.events,
      combat: this.combat,
      audio: this.audio,
      particles: this.particles,
      saveManager: this.saveManager,
      savedGhost: savedGhosts[ghostKey] || null,
      bestLapMs: isTimeTrial ? (this.saveManager.data?.career?.bestLapMs ?? null) : null,
      externalArenaPresents: isBattle && modeId === MODE_IDS.PRESENT_RUSH,
    });

    if (isTimeTrial && this.modeManager.activeMode?.ghostPlayer?.hasFrames?.()) {
      const pSpecs = getComputedCarSpecs(playerCarId, playerCust.upgrades);
      this._initTimeTrialGhostVisual(scene, pSpecs, playerCust);
    } else if (modeId === MODE_IDS.ENDLESS) {
      this._initEndlessTrafficPool(scene, this.modeManager.activeMode?.getTrafficObstacles?.() || []);
    }

    if (isBattle) {
      this.minimap.setArena(arena.radius || 80);
    } else {
      this.minimap.setTrack(track);
    }

    this.cameraRig.setSplitScreen(splitScreen);
    this.cameraRig.setMode(this.cameraRig.driveMode || 'chase');
    const engine = this.engineCtx?.scene?.getEngine?.();
    const rawAspect = engine ? engine.getRenderWidth() / Math.max(1, engine.getRenderHeight()) : 16 / 9;
    const pState = this.playerVehicle.getState();
    const p1CamAspect = splitScreen ? (rawAspect >= 1 ? rawAspect * 0.5 : rawAspect * 2) : rawAspect;
    const p1Snap = computeChaseCameraTarget({
      pos: pState.position,
      forward: pState.forward,
      velocity: pState.velocity,
      speed: 0,
      aspect: p1CamAspect,
      fovBaseDeg: this.cameraRig.fovBaseDeg,
      fovNitroDeg: this.cameraRig.fovNitroDeg,
    });
    this.cameraRig.snapTo(p1Snap.position, p1Snap.target);
    if (splitScreen && this.player2Vehicle) {
      const p2State = this.player2Vehicle.getState();
      const p2Snap = computeChaseCameraTarget({
        pos: p2State.position,
        forward: p2State.forward,
        velocity: p2State.velocity,
        speed: 0,
        aspect: p1CamAspect,
        fovBaseDeg: this.cameraRig.fovBaseDeg,
        fovNitroDeg: this.cameraRig.fovNitroDeg,
      });
      this.cameraRig.snapPlayer2To(p2Snap.position, p2Snap.target);
    }

    this.menus.hideMenu();
    this.menus.hidePause();
    this.menus.hideResults();
    this.hud.show();

    this._lastCountdownNum = 4;
    this._goBannerTimer = 0;
    this.state = modeId === MODE_IDS.FREE_ROAM ? GAME_STATES.PLAYING : GAME_STATES.COUNTDOWN;
    if (this.state === GAME_STATES.COUNTDOWN) {
      this.matchContext.countdown = 3.0;
    } else {
      this.matchContext.countdown = 0;
    }
    this.audio.updateEngine({ active: false, speedKmh: 0, dt: 1 / 60 });
    this.audio.setMusicState({ paused: false, playing: true, finalLap: false, inMenu: false });
  }

  togglePause() {
    if (this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.COUNTDOWN) {
      this.pauseMatch();
    } else if (this.state === GAME_STATES.PAUSED) {
      this.resumeMatch();
    }
  }

  pauseMatch() {
    if (this.state !== GAME_STATES.PLAYING && this.state !== GAME_STATES.COUNTDOWN) return;
    this._prePauseState = this.state;
    this.state = GAME_STATES.PAUSED;
    this.audio.setMusicState({ paused: true });
    this.audio.updateEngine({ active: false, speedKmh: 0, dt: 1 / 60 });
    this.menus.showPause();
  }

  resumeMatch() {
    if (this.state !== GAME_STATES.PAUSED) return;
    this.menus.hidePause();
    this.state = this._prePauseState || GAME_STATES.PLAYING;
    this._accumulator = 0;
    this._lastTime = performance.now();
    this.inputManager?.clear?.();
    this.audio.setMusicState({ paused: false, playing: true, inMenu: false });
  }

  returnToMenu() {
    this._clearMatchEntities();
    this._goBannerTimer = 0;
    this.audio.updateEngine({ active: false, speedKmh: 0, dt: 1 / 60 });
    this.inputManager?.setSplitScreen(false);
    this.cameraRig?.setSplitScreen(false);
    this.hud.hide();
    this.menus.hidePause();
    this.menus.hideResults();
    this.state = GAME_STATES.MENU;
    this.cameraRig.setMode('garage');
    this._updateGaragePreview({
      carId: this.saveManager.data.selectedCar,
      driverId: this.saveManager.data.selectedDriver,
      customization: this._getCarCustomization(this.saveManager.data.selectedCar),
    });
    this.menus.showMenu('main');
    this.audio.setMusicState({ paused: false, playing: true, finalLap: false, inMenu: true });
  }

  _recoverVehicle(veh) {
    if (!veh) return;
    const isBattle = BATTLE_MODES.has(this.matchConfig?.modeId);
    let pos;
    let yaw = 0;
    if (isBattle) {
      const pads = this.world.arenaData.spawnPads || [];
      const pad = pads[0] || { x: 0, y: 2.0, z: 38, yaw: Math.PI };
      pos = { x: pad.x, y: pad.y + 0.8, z: pad.z };
      yaw = pad.yaw ?? Math.atan2(-pad.x, -pad.z);
    } else {
      const rec = this.world.trackSpline.getRecoveryTransform(
        veh.state.position,
        this.matchConfig?.reverse ? -1 : 1,
        0.85
      );
      pos = { x: rec.pos.x, y: rec.pos.y + 0.85, z: rec.pos.z };
      yaw = rec.yaw;
    }
    const quat = yawToQuat(yaw);
    veh.teleport(pos, quat);
    veh.state.invulnTimer = Math.max(veh.state.invulnTimer || 0, 1.5);
    if (veh.isPlayer) {
      this.hud.showToast('🔄 Recovered to Track', 'info', 1.4);
    }
  }

  _stepSimulation(dt) {
    const isBattle = BATTLE_MODES.has(this.matchConfig?.modeId);
    const itemsEnabled = Boolean(this.matchConfig?.itemsEnabled);

    // 1. Poll player input(s) & AI inputs (InputManager owns keyboard, touch, gyro & gamepad)
    this.inputManager.pollPlayer(0, this.playerInput, dt);

    if (this.inputManager.consumeCameraToggle?.(0)) {
      const mode = this.cameraRig.cycleDriveMode(0);
      this.hud.showToast(mode === 'hood' ? '📷 P1 Hood Cam' : '📷 P1 Chase Cam', 'info', 1.2);
    }
    this.cameraRig.setLookBack(this.playerInput.rearView, 0);

    if (this.playerInput.reset && this.playerVehicle) {
      this._recoverVehicle(this.playerVehicle);
    }
    this.inputsById[this.playerVehicle.id] = this.playerInput;

    if (this.matchConfig?.splitScreen && this.player2Vehicle) {
      this.inputManager.pollPlayer(1, this.player2Input, dt);
      if (this.inputManager.consumeCameraToggle?.(1)) {
        this.cameraRig.cycleDriveMode(1);
      }
      this.cameraRig.setLookBack(this.player2Input.rearView, 1);
      if (this.player2Input.reset) {
        this._recoverVehicle(this.player2Vehicle);
      }
      this.inputsById[this.player2Vehicle.id] = this.player2Input;
    }

    const aiContext = {
      track: this.world.trackSpline,
      arena: this.world.arenaData,
      reverse: Boolean(this.matchConfig?.reverse),
      vehicles: this.vehicles,
      itemBoxes: this.interactables?.itemBoxes || [],
      boostPads: this.interactables?.boostPads || [],
      presents: this.interactables?.presents || [],
      hazards: this.combat?.hazards?.slicks || [],
      stormRadius: this.matchContext?.stormRadius ?? 80,
      crownPos: this.matchContext?.crownPos || null,
      crownHolderId: this.matchContext?.crownHolderId || null,
    };

    for (let i = 0; i < this.vehicles.length; i++) {
      const veh = this.vehicles[i];
      if (!veh.isPlayer) {
        const ai = this.aiControllers.get(veh.id);
        if (ai) {
          this.inputsById[veh.id] = ai.step(dt, veh, aiContext);
        }
      }
      // Recover if vehicle falls out of world bounds
      if (veh.state.position.y < -35) {
        this._recoverVehicle(veh);
      }
    }

    // 2. Step Havok & Vehicle controllers
    for (let i = 0; i < this.vehicles.length; i++) {
      const veh = this.vehicles[i];
      const inp = this.inputsById[veh.id] || createVehicleInput();
      veh.step(dt, inp, this.vehicles, isBattle ? this.world.arenaData : this.world.trackSpline);
    }
    stepPhysics(this.engineCtx.scene, dt);
    this.collisions.step(dt);

    const scrapes = this.collisions.consumeWallScrapes?.();
    if (scrapes && scrapes.length > 0 && this.particles) {
      for (let i = 0; i < scrapes.length; i++) {
        const sc = scrapes[i];
        const pt = sc?.point || sc?.pos;
        if (pt) {
          this.particles.emitWallSparks(pt, sc.normal, sc.intensity ?? 0.6, sc.tangentDir);
        }
      }
    }

    if (this.playerVehicle?.state) {
      this._matchDistanceMeters += (this.playerVehicle.state.speedMps || 0) * dt;
    }
    if (this._koStreakTimer > 0) {
      this._koStreakTimer = Math.max(0, this._koStreakTimer - dt);
      if (this._koStreakTimer === 0) this._koStreak = 0;
    }

    // 3. Interactables (Item Boxes, Coins, Presents, Boost Pads, Train, Snowmen)
    this.interactables.update(dt, this.vehicles, {
      onItemBox: (veh) => {
        if (!itemsEnabled) return;
        this.combat.pickupItemBox(veh, {
          modeId: this.matchConfig.modeId,
          isBattle,
          totalRacers: this.vehicles.length,
        });
      },
      onCoinPickup: (veh, p) => {
        const vehState = veh.getState?.() ?? (veh.state || veh);
        veh.addCoins?.(p?.value || 1);
        if (vehState.isPlayer) this.audio.playPickup('coin');
      },
      onPresentPickup: (veh, p) => {
        const vehState = veh.getState?.() ?? (veh.state || veh);
        this.modeManager.handlePickup(veh, {
          type: p?.golden || (p?.value || 1) >= 5 ? 'golden-present' : 'present',
          value: p?.value || 1,
          golden: Boolean(p?.golden || (p?.value || 1) >= 5),
        });
        if (vehState.isPlayer) this.audio.playPickup('coin');
      },
      onBoostPad: (veh) => {
        const vehState = veh.getState?.() ?? (veh.state || veh);
        veh.applyBoost(1.0, 1.32);
        vehState.nitro = clamp((vehState.nitro || 0) + 0.16, 0, 1);
      },
      onStuntRamp: (veh) => {
        veh.applyBoost(1.2, 1.24);
        veh.applyImpulse({ x: 0, y: 1850, z: 0 });
      },
      onTrainHit: (veh, point) => {
        const vehState = veh.getState?.() ?? (veh.state || veh);
        const fwd = vehState.forward || { x: 0, y: 0, z: 1 };
        resolveCombatHit(
          veh,
          {
            type: 'train',
            attackerId: null,
            spinOutDuration: 1.4,
            speedDamp: 0.4,
            velocityDelta: { x: -fwd.x * 8, y: 6.5, z: -fwd.z * 8 },
            point,
          },
          {
            events: this.events,
            modeId: this.matchConfig.modeId,
            hazards: this.combat?.hazards || null,
            deferModeRules: true,
          }
        );
      },
    });

    // 4. Combat (12 Holiday Warfare Items, Projectiles, Hazards)
    if (itemsEnabled) {
      const collectibles = this._collectiblesScratch;
      collectibles.length = 0;
      const worldCoins = this.interactables?.coins;
      if (worldCoins) {
        for (let i = 0; i < worldCoins.length; i++) collectibles.push(worldCoins[i]);
      }
      const activeMode = this.modeManager?.activeMode;
      if (activeMode?.droppedOrnaments) {
        for (let i = 0; i < activeMode.droppedOrnaments.length; i++) collectibles.push(activeMode.droppedOrnaments[i]);
      }
      if (activeMode?.droppedPresents) {
        for (let i = 0; i < activeMode.droppedPresents.length; i++) collectibles.push(activeMode.droppedPresents[i]);
      }
      if (activeMode?.crown && !activeMode.crown.holderId && (activeMode.crown.pickupCooldown || 0) <= 0) {
        collectibles.push(activeMode.crown);
      }

      this.combat.step(dt, this.vehicles, this.inputsById, {
        modeId: this.matchConfig.modeId,
        isBattle,
        track: isBattle ? null : this.world.trackSpline,
        arena: isBattle ? this.world.arenaData : null,
        collectibles,
        deferModeRules: true,
      });
    }

    // 5. Mode rules (Laps, Checkpoints, Knockout, Endless, Time Trial Ghost, 4 Battle modes)
    if (this.matchConfig?.modeId === MODE_IDS.TIME_TRIAL) {
      this._starterNitroCooldown = Math.max(0, (this._starterNitroCooldown || 0) - dt);
      if (this.playerInput.itemPress && this._starterNitroCooldown <= 0) {
        const ttMode = this.modeManager.activeMode;
        if (ttMode?.consumeStarterNitro?.(this.playerVehicle)) {
          this._starterNitroCooldown = 0.6;
          this.audio.playNitroIgnite?.();
          this.hud.showToast(`⚡ STARTER NITRO! (${ttMode.starterNitros} left)`, 'gold', 1.3);
        }
      }
    }

    this.modeManager.step(dt);

    if (this.matchConfig?.modeId === MODE_IDS.ENDLESS) {
      const traffic = this.modeManager.activeMode?.getTrafficObstacles?.() || [];
      resolveEndlessTrafficCollisions(this.vehicles, traffic, this._trafficHitCooldowns, dt, {
        onCollision: (veh, truck, hitInfo) => {
          const vs = veh.getState?.() ?? veh.state ?? veh;
          this.modeManager.handleHit(truck, veh, { type: 'traffic', sourceId: truck.id });
          this.events.emit(EVENT_TYPES.VEHICLE_HIT, {
            attackerId: truck.id,
            victimId: vs.id,
            targetId: vs.id,
            source: { type: 'traffic', sourceId: truck.id },
            point: hitInfo.point,
            fromMode: true,
          });
          this.particles?.emitWallSparks?.(hitInfo.point, hitInfo.normal, 0.85, truck.tangent);
          if (vs.isPlayer) {
            this.audio?.playHeavyRam?.(0.75);
            this.cameraRig?.triggerShake?.(0.32, 0.22);
          }
        },
      });
    }

    // 6. Check match finish
    if (this.modeManager.isFinished() && !this._matchCommitted) {
      this._onMatchFinished();
    }
  }

  _onMatchFinished() {
    this._matchCommitted = true;
    const endResult = this.modeManager.getEndResult() || {};
    const standings = endResult.standings || this.modeManager.getScoreboard() || [];
    const pState = this.playerVehicle.getState();
    const playerEntry = standings.find((s) => s.isPlayer) || {};
    const rank = playerEntry.rank ?? pState.rank ?? 1;
    const isBattle = BATTLE_MODES.has(this.matchConfig?.modeId);

    const matchSummary = {
      modeId: this.matchConfig?.modeId,
      isBattle,
      reverse: Boolean(this.matchConfig?.reverse),
      rank,
      totalRacers: this.vehicles.length,
      difficulty: this.matchConfig?.difficulty || 'pro',
      kos: pState.kos || 0,
      hitsLanded: pState.hits || 0,
      stunts: Math.max(this._matchStunts || 0, pState.stuntCount || 0),
      driftsMagenta: this._matchDriftsMagenta || 0,
      overtakes: this._matchOvertakes || 0,
      itemsUsed: this._matchItemsUsed || 0,
      coinsCollected: pState.coins || 0,
      distanceKm: (this._matchDistanceMeters || 0) / 1000,
      rocketStart: Boolean(this._playerRocketStarted),
      splitScreen: Boolean(this.matchConfig?.splitScreen),
      elapsedSec: endResult.elapsedSec ?? endResult.elapsed ?? this.matchContext?.elapsed ?? 0,
      timeMs: endResult.timeMs || null,
      bestLapMs: endResult.bestLapMs || null,
      standings,
    };

    const save = this.saveManager.data;
    const progResult = applyMatchProgression(save, matchSummary);
    const rewards = progResult.rewards;
    const newlyUnlocked = progResult.achievements?.unlocked || [];
    this.saveManager.save();

    const p2State = this.player2Vehicle?.getState();
    const p2Entry = p2State ? standings.find((s) => s.id === 'player2') : null;
    const p2Rank = p2Entry?.rank ?? p2State?.rank ?? null;

    this._goBannerTimer = 0;
    this.state = GAME_STATES.RESULTS;
    this.audio.updateEngine({ active: false, speedKmh: 0, dt: 1 / 60 });
    this.audio.setMusicState({ paused: false, playing: false, finalLap: false, inMenu: true });
    this.audio.playRaceFinish(rank);
    this.menus.showResults({
      modeId: this.matchConfig?.modeId,
      splitScreen: Boolean(this.matchConfig?.splitScreen),
      rank,
      p2Rank,
      bestLapMs: matchSummary.bestLapMs,
      rewards,
      coinsEarned: rewards.total,
      unlockedAchievements: newlyUnlocked,
      standings,
    });
  }

  _loop(now) {
    this._rafId = requestAnimationFrame(this._loop);

    const rawDt = Math.min(MAX_FRAME_DT, Math.max(0.0001, (now - this._lastTime) / 1000));
    this._lastTime = now;

    if (this.engineCtx?.isHidden?.()) return;

    const frameStart = performance.now();

    // Pause hotkey check
    if (this.inputManager?.consumePauseToggle?.()) {
      this.togglePause();
    }

    // World animations (aurora, tree lights, snowdome)
    if (this.state !== GAME_STATES.PAUSED) {
      this.world?.update(rawDt);
    }

    // Menu / Garage live turntable orbit
    if (this.state === GAME_STATES.MENU || this.state === GAME_STATES.GARAGE) {
      this.previewAngle = wrapAngle(this.previewAngle + rawDt * 0.32);
      if (this.previewCarMesh?.root) {
        this.previewCarMesh.root.rotationQuaternion = yawToQuat(this.previewAngle);
        this.previewCarMesh.updateVisuals({ speedMps: 0, grounded: true, nitroActive: false }, rawDt);
      }
      this.cameraRig?.update({}, rawDt, { mode: 'garage', turntablePos: this.turntablePos });
      this.particles?.update(rawDt, this.cameraRig?.camera?.position || this.turntablePos, []);
    } else if (this.state === GAME_STATES.COUNTDOWN) {
      this.matchContext.countdown = Math.max(0, (this.matchContext.countdown || 0) - rawDt);
      const num = Math.ceil(this.matchContext.countdown);
      if (num !== this._lastCountdownNum && num >= 1 && num <= 3) {
        this._lastCountdownNum = num;
        this.audio.playCountdown(num);
      }
      // Poll inputs during final 0.65s for Rocket Start timing
      this.inputManager.pollPlayer(0, this.playerInput, rawDt);
      if (this.matchConfig?.splitScreen) {
        this.inputManager.pollPlayer(1, this.player2Input, rawDt);
      }
      if (this.matchContext.countdown <= 0.65) {
        if (this.playerInput.throttle > 0.5) this._countdownLaunchPrimed[0] = true;
        if (this.matchConfig?.splitScreen && this.player2Input.throttle > 0.5) this._countdownLaunchPrimed[1] = true;
      }
      if (this.matchContext.countdown <= 0) {
        this.state = GAME_STATES.PLAYING;
        this._goBannerTimer = 0.85;
        this.audio.playCountdown(0);
        let toastText = '🟢 GO!';
        let toastTone = 'gold';
        if (this.matchConfig?.modeId === MODE_IDS.TIME_TRIAL) {
          this.modeManager.activeMode?.consumeStarterNitro?.(this.playerVehicle);
          this._starterNitroCooldown = 0.6;
        }
        if (this._countdownLaunchPrimed[0] && this.playerInput.throttle > 0.5 && this.playerVehicle) {
          this.playerVehicle.applyBoost(1.1, 1.32);
          this._playerRocketStarted = true;
          this.audio.playNitroIgnite?.();
          toastText = '🚀 ROCKET START!';
          toastTone = 'rocket';
        } else if (this.matchConfig?.modeId === MODE_IDS.TIME_TRIAL) {
          this.audio.playNitroIgnite?.();
          toastText = '⚡ STARTER NITRO!';
          toastTone = 'gold';
        }
        if (this.matchConfig?.splitScreen && this._countdownLaunchPrimed[1] && this.player2Input.throttle > 0.5 && this.player2Vehicle) {
          this.player2Vehicle.applyBoost(1.1, 1.32);
        }
        this.hud.showToast(toastText, toastTone, 1.3);
      }
      this._updatePlayingVisuals(rawDt, num > 0 ? String(num) : 'GO!');
    } else if (this.state === GAME_STATES.PLAYING) {
      this._accumulator += rawDt;
      let steps = 0;
      while (this._accumulator >= FIXED_DT && steps < MAX_SUBSTEPS) {
        this._stepSimulation(FIXED_DT);
        this._accumulator -= FIXED_DT;
        steps++;
      }
      if (steps >= MAX_SUBSTEPS) this._accumulator = 0;
      if (this._goBannerTimer > 0) {
        this._goBannerTimer = Math.max(0, this._goBannerTimer - rawDt);
      }
      this._updatePlayingVisuals(rawDt, this._goBannerTimer > 0 ? 'GO!' : null);
    }

    this.engineCtx?.scene?.render();
    this.engineCtx?.recordFrameTime?.(performance.now() - frameStart);
  }

  _updatePlayingVisuals(dt, countdownText) {
    const pState = this.playerVehicle?.getState();
    if (!pState) return;

    // Update vehicle & driver visual articulation
    for (let i = 0; i < this.vehicles.length; i++) {
      const veh = this.vehicles[i];
      const st = veh.getState();
      const cm = this.vehicleMeshes.get(veh.id);
      const dm = this.driverMeshes.get(veh.id);
      cm?.updateVisuals(st, dt);
      dm?.updateSteering(st.steerAngle || 0, dt, st);
    }

    if (this.matchConfig?.modeId === MODE_IDS.TIME_TRIAL) {
      this._updateTimeTrialGhostVisual(dt);
    } else if (this.matchConfig?.modeId === MODE_IDS.ENDLESS) {
      this._updateEndlessTrafficPool();
    }

    // Battle Lock-On target for camera
    let lockTarget = null;
    if (BATTLE_MODES.has(this.matchConfig?.modeId) && this.vehicles.length > 1) {
      let bestDistSq = Infinity;
      for (const v of this.vehicles) {
        if (v.isPlayer || v.state.eliminated) continue;
        if (v.state.hasCrown) {
          lockTarget = v.state.position;
          break;
        }
        const dx = v.state.position.x - pState.position.x;
        const dz = v.state.position.z - pState.position.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          lockTarget = v.state.position;
        }
      }
    }

    this.cameraRig.update(pState, dt, { lockOnTarget: lockTarget });
    const p2State = this.matchConfig?.splitScreen ? this.player2Vehicle?.getState() : null;
    if (p2State) {
      this.cameraRig.updatePlayer2(p2State, dt, { lockOnTarget: lockTarget });
    }
    this.engineCtx.updateShadowCenter(pState.position);
    this.particles.update(dt, this.cameraRig.camera?.position || pState.position, this.vehicles.map((v) => v.getState()));

    // Audio telemetry (SynthAudio.updateEngine owns P1 engine + drift-tier chimes + nitro ignite/blow-off)
    this.audio.updateEngine({ ...pState, dt });

    if (p2State) {
      if ((p2State.driftTier || 0) > (this._prevDriftTier[1] || 0)) {
        this.audio.playDriftTierCharge?.(p2State.driftTier);
      }
      this._prevDriftTier[1] = p2State.driftTier || 0;
    }

    // Minimap
    const isBattle = BATTLE_MODES.has(this.matchConfig?.modeId);
    this.minimap.render({
      vehicles: this.vehicles.map((v) => v.getState()),
      itemBoxes: this.interactables?.itemBoxes || [],
      presents: this.interactables?.presents || [],
      crownPos: this.matchContext?.crownPos || null,
      stormRadius: isBattle ? (this.matchContext?.stormRadius ?? null) : null,
    });

    // HUD
    const scoreboard = this.modeManager.getScoreboard();
    const rearThreat = Boolean(pState.rearThreat);
    const p1Boosting = pState.nitroActive || pState.miniTurboTimer > 0 || pState.stuntBoostTimer > 0 || pState.rocketTimer > 0;
    const p2Boosting = p2State && (p2State.nitroActive || p2State.miniTurboTimer > 0 || p2State.stuntBoostTimer > 0 || p2State.rocketTimer > 0);
    const speedlineIntensity = (p1Boosting || p2Boosting)
      ? clamp((Math.max(pState.speedKmh || 0, p2State?.speedKmh || 0) - 90) / 140, 0.35, 1)
      : clamp(((pState.speedKmh || 0) - 180) / 120, 0, 0.5);

    const activeMode = this.modeManager?.activeMode;
    const isTimedCountdown =
      this.matchConfig?.modeId === MODE_IDS.ENDLESS ||
      this.matchConfig?.modeId === MODE_IDS.ORNAMENT_WAR ||
      this.matchConfig?.modeId === MODE_IDS.PRESENT_RUSH;
    const displayTimeSec = isTimedCountdown
      ? (this.matchContext?.timeRemaining ?? activeMode?.timeRemaining ?? 0)
      : (this.matchContext?.elapsed || 0);

    this.hud.update({
      dt,
      visible: true,
      splitScreen: Boolean(this.matchConfig?.splitScreen),
      speedlineIntensity,
      modeLabel: MODE_DISPLAY_NAMES[this.matchConfig?.modeId] || 'GRAND PRIX',
      rank: pState.rank || 1,
      lap: pState.lap || 1,
      totalLaps: this.matchContext?.totalLaps || 3,
      lapLabel: isBattle
        ? `SCORE ${Math.floor(pState.score || 0)}`
        : `LAP ${pState.lap || 1} / ${this.matchContext?.totalLaps || 3}`,
      elapsedSec: displayTimeSec,
      splitDeltaSec: pState.splitDeltaSec ?? activeMode?.splitDeltaSec ?? null,
      speedKmh: pState.speedKmh || 0,
      speedUnit: this.saveManager.data.settings?.speedUnit || 'kmh',
      gear: pState.gear || 1,
      nitroRatio: pState.nitro ?? 1,
      driftActive: pState.driftActive,
      driftTime: pState.driftTime,
      driftTier: pState.driftTier,
      heldItem: pState.heldItem,
      coins: pState.coins || 0,
      comboText: pState.slipstreamActive ? 'SLIPSTREAM' : (pState.miniTurboTimer > 0 ? 'TURBO' : ''),
      scoreboard: isBattle || this.matchConfig?.modeId === MODE_IDS.KNOCKOUT ? scoreboard : null,
      countdownText,
      rocketHint: this.state === GAME_STATES.COUNTDOWN,
      wrongWay: pState.wrongWay,
      rearThreat,
      p2: p2State ? {
        rank: p2State.rank || 2,
        lap: p2State.lap || 1,
        totalLaps: this.matchContext?.totalLaps || 3,
        lapLabel: isBattle
          ? `SCORE ${Math.floor(p2State.score || 0)}`
          : `LAP ${p2State.lap || 1} / ${this.matchContext?.totalLaps || 3}`,
        speedKmh: p2State.speedKmh || 0,
        gear: p2State.gear || 1,
        nitroRatio: p2State.nitro ?? 1,
        coins: p2State.coins || 0,
        driftActive: p2State.driftActive,
        driftTime: p2State.driftTime,
        driftTier: p2State.driftTier,
        heldItem: p2State.heldItem,
        wrongWay: p2State.wrongWay,
      } : null,
    });
  }
}

function bootSantaRaceWar() {
  const app = new SantaRaceWarApp();
  window.__santaRaceWar = app;
  app.init().catch((err) => {
    console.error('Santa Race War failed to boot:', err);
    const status = document.getElementById('loading-status');
    if (status) {
      status.textContent = `Boot error: ${err?.message || err}`;
    }
  });
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', bootSantaRaceWar);
  } else {
    bootSantaRaceWar();
  }
}
