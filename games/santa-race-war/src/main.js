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
  computeMatchRewards,
  evaluateAchievements,
  generateSessionChallenges,
} from './data/progression.js';

import { initHavok, stepPhysics, teleportBody } from './physics/havok-init.js';
import { VehicleController } from './physics/vehicle.js';
import { CollisionSystem } from './physics/collisions.js';

import { buildWorld } from './world/world-builder.js';
import { CameraRig } from './world/camera.js';
import { VfxParticles } from './world/particles.js';
import { MinimapRenderer } from './world/minimap.js';

import { buildCarMesh } from './entities/car-mesh.js';
import { buildDriverMesh } from './entities/driver-mesh.js';
import { InteractablesManager } from './entities/interactables.js';

import { CombatManager } from './combat/items.js';
import { ModeManager } from './modes/mode-manager.js';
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

function blendTouchInput(baseInput, touchInput) {
  if (!touchInput) return baseInput;
  if (touchInput.throttle > baseInput.throttle) baseInput.throttle = touchInput.throttle;
  if (touchInput.brake > baseInput.brake) baseInput.brake = touchInput.brake;
  if (Math.abs(touchInput.steer) > Math.abs(baseInput.steer)) baseInput.steer = touchInput.steer;
  if (touchInput.drift) baseInput.drift = true;
  if (touchInput.nitro) baseInput.nitro = true;
  if (touchInput.itemPress) baseInput.itemPress = true;
  if (touchInput.itemHold) baseInput.itemHold = true;
  return baseInput;
}

class SantaRaceWarApp {
  constructor() {
    this.canvas = document.getElementById('renderCanvas');
    this.events = new EventBus();
    this.saveManager = new SaveManager();
    this.audio = new SynthAudio();
    this.audio.attachUnlockListeners();
    this.audio.setVolumes(this.saveManager.data.settings);
    this.audio.bindEvents(this.events);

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
    this._countdownLaunchPrimed = [false, false];
    this._playerRocketStarted = false;
    this._koStreak = 0;
    this._koStreakTimer = 0;
    this._matchDistanceMeters = 0;
    this._prevDriftTier = [0, 0];
    this._prevNitroActive = [false, false];
    this._matchCommitted = false;
    this._accumulator = 0;
    this._lastTime = 0;
    this._rafId = 0;
    this._boundEvents = [];
  }

  async init() {
    this.hud = new HudController({
      eventBus: this.events,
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
        if (veh?.isPlayer) {
          this.audio.playLapComplete(p?.finalLap || false);
          if (p?.finalLap) {
            this.audio.setMusicState({ playing: true, finalLap: true });
            this.hud.showToast('🔥 FINAL LAP!', 'gold', 2.4);
          } else {
            this.hud.showToast(`🏁 Lap ${p?.lap}`, 'info', 1.8);
          }
        }
      }),
      this.events.on(EVENT_TYPES.VEHICLE_HIT, (p) => {
        if (!p || this._handlingHit || p.fromMode) return;
        const atk = this.vehicles.find((v) => v.id === p.attackerId) || null;
        const vic = this.vehicles.find((v) => v.id === p.victimId) || null;
        if (vic) {
          this._handlingHit = true;
          try {
            const srcObj = p.source && typeof p.source === 'object'
              ? { ...p.source, fromEvent: true }
              : { type: p.source || 'combat', isHeavyRam: Boolean(p.isHeavyRam), relSpeed: p.relSpeed || 0, fromEvent: true };
            this.modeManager.handleHit(atk, vic, srcObj);
          } finally {
            this._handlingHit = false;
          }
        }
        if (p.source === 'heavy_ram' || p.isHeavyRam) {
          this.audio.playHeavyRam(p.strength || 1);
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
          this.audio.playKO();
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
          this.audio.playDriftMiniTurbo(p?.tier || 1);
          if ((p?.tier || 0) >= 3) {
            this.saveManager.data.career.driftsMagenta = (this.saveManager.data.career.driftsMagenta || 0) + 1;
          }
        }
      }),
      this.events.on(EVENT_TYPES.STUNT_LAND, (p) => {
        const veh = this.vehicles.find((v) => v.id === p?.vehicleId);
        if (veh?.isPlayer) {
          this.audio.playStuntLand();
          this.saveManager.data.career.stunts = (this.saveManager.data.career.stunts || 0) + 1;
          this.hud.showToast('🌀 STUNT BOOST!', 'gold', 1.5);
        }
      }),
      this.events.on(EVENT_TYPES.OVERTAKE, (p) => {
        if (p?.isPlayer) {
          this.saveManager.data.career.overtakes = (this.saveManager.data.career.overtakes || 0) + 1;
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
    const customization = preview.customization || this._getCarCustomization(carId);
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

  _clearMatchEntities() {
    for (const v of this.vehicles) {
      this.collisions?.unregisterVehicle(v);
      v.dispose?.();
    }
    this.vehicles.length = 0;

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
    this._countdownLaunchPrimed = [false, false];
    this._playerRocketStarted = false;
    this._koStreak = 0;
    this._koStreakTimer = 0;
    this._matchDistanceMeters = 0;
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
          ? { wrapId: 'evergreen-emerald', wheelId: 'alloy-star', underglowId: 'gold-aurora' }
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
        mass: (carSpecs.mass || 1250) * (driverMods.massMult || 1),
        baseTopSpeed: carSpecs.topSpeedMps * (driverMods.topSpeedMult || 1),
        baseEngineForce: carSpecs.accelForce * (driverMods.accelMult || 1),
        springStiffness: carSpecs.springStiffness,
        damperCompression: carSpecs.damperCompression,
        driverStats: driverMods,
        eventBus: this.events,
      });
      controller.state.driverName = isP2 ? `${driverDef.name} (P2)` : driverDef.name;
      controller.state.carName = carDef.name;
      controller.state.faction = driverDef.faction;
      controller.state.role = driverDef.role;
      controller.state.playerIndex = isP1 ? 0 : isP2 ? 1 : -1;

      teleportBody(this.havokCtx.plugin, controller.aggregate, spawn.pos, quat, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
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
    const ghostKey = `${modeId}:${reverse ? 'rev' : 'fwd'}`;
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
    });

    if (isBattle) {
      this.minimap.setArena(arena.radius || 80);
    } else {
      this.minimap.setTrack(track);
    }

    this.cameraRig.setSplitScreen(splitScreen);
    this.cameraRig.setMode(this.cameraRig.driveMode || 'chase');
    const pState = this.playerVehicle.getState();
    this.cameraRig.snapTo(
      {
        x: pState.position.x - pState.forward.x * 7,
        y: pState.position.y + 3.2,
        z: pState.position.z - pState.forward.z * 7,
      },
      {
        x: pState.position.x + pState.forward.x * 8,
        y: pState.position.y + 1.0,
        z: pState.position.z + pState.forward.z * 8,
      }
    );
    if (splitScreen && this.player2Vehicle) {
      const p2State = this.player2Vehicle.getState();
      this.cameraRig.snapPlayer2To(
        {
          x: p2State.position.x - p2State.forward.x * 7,
          y: p2State.position.y + 3.2,
          z: p2State.position.z - p2State.forward.z * 7,
        },
        {
          x: p2State.position.x + p2State.forward.x * 8,
          y: p2State.position.y + 1.0,
          z: p2State.position.z + p2State.forward.z * 8,
        }
      );
    }

    this.menus.hideMenu();
    this.menus.hidePause();
    this.menus.hideResults();
    this.hud.show();

    this._lastCountdownNum = 4;
    this.state = modeId === MODE_IDS.FREE_ROAM ? GAME_STATES.PLAYING : GAME_STATES.COUNTDOWN;
    if (this.state === GAME_STATES.COUNTDOWN) {
      this.matchContext.countdown = 3.0;
    } else {
      this.matchContext.countdown = 0;
    }
    this.audio.setMusicState({ playing: true, finalLap: false, inMenu: false });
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
    this.menus.showPause();
  }

  resumeMatch() {
    if (this.state !== GAME_STATES.PAUSED) return;
    this.menus.hidePause();
    this.state = this._prePauseState || GAME_STATES.PLAYING;
    this._accumulator = 0;
    this._lastTime = performance.now();
    this.inputManager?.clear?.();
  }

  returnToMenu() {
    this._clearMatchEntities();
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
    this.audio.setMusicState({ playing: true, finalLap: false, inMenu: true });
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

    // 1. Poll player input(s) & AI inputs
    this.inputManager.pollPlayer(0, this.playerInput, dt);
    if (!this.matchConfig?.splitScreen) {
      this.hud.getTouchInput(this.touchScratch);
      blendTouchInput(this.playerInput, this.touchScratch);
    }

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
        if (sc?.pos) this.particles.emitDriftSparks(sc.pos, { x: 0, y: 1, z: 0 }, 2);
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
        const vehState = veh.state || veh;
        this.combat.pickupItemBox(veh, {
          modeId: this.matchConfig.modeId,
          isBattle,
          totalRacers: this.vehicles.length,
        });
        if (vehState.isPlayer) this.audio.playPickup('item');
      },
      onCoinPickup: (veh) => {
        veh.addCoins?.(1);
        if (veh.isPlayer) this.audio.playPickup('coin');
      },
      onPresentPickup: (veh, p) => {
        this.modeManager.handlePickup(veh, { type: 'present', value: p?.value || 1 });
        if (veh.isPlayer) this.audio.playPickup('coin');
      },
      onBoostPad: (veh) => {
        veh.applyBoost(1.0, 1.32);
        veh.state.nitro = clamp((veh.state.nitro || 0) + 0.16, 0, 1);
      },
      onStuntRamp: (veh) => {
        veh.applyBoost(1.2, 1.24);
        veh.applyImpulse({ x: 0, y: 1850, z: 0 });
      },
    });

    // 4. Combat (12 Holiday Warfare Items, Projectiles, Hazards)
    if (itemsEnabled) {
      this.combat.step(dt, this.vehicles, this.inputsById, {
        modeId: this.matchConfig.modeId,
        isBattle,
        track: isBattle ? null : this.world.trackSpline,
        arena: isBattle ? this.world.arenaData : null,
      });
    }

    // 5. Mode rules (Laps, Checkpoints, Knockout, Endless, Time Trial Ghost, 4 Battle modes)
    this.modeManager.step(dt);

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
      rank,
      totalRacers: this.vehicles.length,
      difficulty: this.matchConfig?.difficulty || 'pro',
      kos: pState.kos || 0,
      hits: pState.hits || 0,
      stunts: pState.stuntCount || 0,
      coinsCollected: pState.coins || 0,
      rocketStart: Boolean(this._playerRocketStarted),
      splitScreen: Boolean(this.matchConfig?.splitScreen),
      elapsedSec: endResult.elapsedSec || this.matchContext?.elapsed || 0,
      bestLapMs: endResult.bestLapMs || null,
      standings,
    };

    const rewards = computeMatchRewards(matchSummary);
    const save = this.saveManager.data;
    awardCoins(save, rewards.total);

    if (isBattle) {
      save.career.battlesPlayed = (save.career.battlesPlayed || 0) + 1;
      if (rank === 1) save.career.battleWins = (save.career.battleWins || 0) + 1;
    } else {
      save.career.racesPlayed = (save.career.racesPlayed || 0) + 1;
      if (rank === 1) save.career.wins = (save.career.wins || 0) + 1;
      if (rank <= 3) save.career.podiums = (save.career.podiums || 0) + 1;
    }
    save.career.kos = (save.career.kos || 0) + (pState.kos || 0);
    save.career.hitsLanded = (save.career.hitsLanded || 0) + (pState.hits || 0);
    save.career.totalDistanceKm = Number(((save.career.totalDistanceKm || 0) + (this._matchDistanceMeters || 0) / 1000).toFixed(3));
    if (matchSummary.bestLapMs && (!save.career.bestLapMs || matchSummary.bestLapMs < save.career.bestLapMs)) {
      save.career.bestLapMs = matchSummary.bestLapMs;
    }

    const achResult = evaluateAchievements(save, matchSummary);
    const newlyUnlocked = achResult?.unlocked || [];
    const challenges = generateSessionChallenges(save.challenges?.seed || 1);
    if (!save.challenges) save.challenges = { seed: 1, progress: {}, completed: {} };
    for (const ch of challenges) {
      if (save.challenges.completed[ch.id]) continue;
      let delta = 0;
      if (ch.metric === 'races') delta = 1;
      else if (ch.metric === 'wins' && rank === 1) delta = 1;
      else if (ch.metric === 'kos') delta = pState.kos || 0;
      else if (ch.metric === 'stunts') delta = pState.stuntCount || 0;
      else if (ch.metric === 'coins') delta = pState.coins || 0;
      if (delta > 0) {
        save.challenges.progress[ch.id] = (save.challenges.progress[ch.id] || 0) + delta;
        if (save.challenges.progress[ch.id] >= ch.target) {
          save.challenges.completed[ch.id] = Date.now();
          awardCoins(save, ch.rewardCoins || 100);
        }
      }
    }
    this.saveManager.save();

    const p2State = this.player2Vehicle?.getState();
    const p2Entry = p2State ? standings.find((s) => s.id === 'player2') : null;
    const p2Rank = p2Entry?.rank ?? p2State?.rank ?? null;

    this.state = GAME_STATES.RESULTS;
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
        this.audio.playCountdown(0);
        let toastText = '🟢 GO!';
        let toastTone = 'gold';
        if (this._countdownLaunchPrimed[0] && this.playerInput.throttle > 0.5 && this.playerVehicle) {
          this.playerVehicle.applyBoost(1.1, 1.32);
          this._playerRocketStarted = true;
          this.audio.playNitroIgnite?.();
          toastText = '🚀 ROCKET START!';
          toastTone = 'rocket';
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
      this._updatePlayingVisuals(rawDt, null);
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

    // Audio telemetry (engine + drift-tier chimes + nitro ignite/blow-off)
    this.audio.updateEngine(pState);
    if ((pState.driftTier || 0) > (this._prevDriftTier[0] || 0)) {
      this.audio.playDriftTierCharge?.(pState.driftTier);
    }
    this._prevDriftTier[0] = pState.driftTier || 0;
    const p1NitroNow = Boolean(pState.nitroActive);
    if (p1NitroNow && !this._prevNitroActive[0]) {
      this.audio.playNitroIgnite?.();
    } else if (!p1NitroNow && this._prevNitroActive[0]) {
      this.audio.playTurboBlowOff?.(pState.speedKmh || 0);
    }
    this._prevNitroActive[0] = p1NitroNow;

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
      elapsedSec: this.matchContext?.elapsed || 0,
      splitDeltaSec: pState.splitDeltaSec ?? null,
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
