import {
  Engine,
  WebGPUEngine,
  Scene,
  GlowLayer,
  HemisphericLight,
  DirectionalLight,
  Color3,
  Color4,
  Vector3,
  HavokPlugin,
  PhysicsAggregate,
  PhysicsShapeType,
  PhysicsMotionType,
} from '../vendor/babylon.js';

// Field length vs Soccar (160 / 102.4). Keeps RL speed, jump, and gravity ratios on this stadium.
export const RL_SCALE = 1.5625;
export const ARENA_GRAVITY = 6.5 * RL_SCALE;
export const SIM_HZ = 120;
export const SIM_DT = 1 / SIM_HZ;
export const RL_CAR = {
  maxSpeed: 23 * RL_SCALE,
  superStart: 22 * RL_SCALE,
  superMaintain: 21 * RL_SCALE,
  throttleAccel: 16 * RL_SCALE,
  boostAccel: (2975 / 3 / 100) * RL_SCALE,
  brakeAccel: 17.5 * RL_SCALE,
  coastBrake: 17.5 * RL_SCALE * 0.22,
  jumpImpulse: (875 / 3 / 100) * RL_SCALE,
  jumpHoldAccel: (4375 / 3 / 100) * RL_SCALE,
  jumpHoldTime: 0.2,
  jumpMinHold: 0.025,
  dodgeImpulse: 5 * RL_SCALE,
  airThrottle: (200 / 3 / 100) * RL_SCALE,
  flipWindow: 1.25,
  maxAngSpeed: 5.5,
};

export async function createEngineAndScene(canvas) {
  const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
  const wantWebGPU = params?.get('gfx') === 'webgpu' && typeof navigator !== 'undefined' && !!navigator.gpu;
  let engine = null;
  let backend = 'webgl2';

  if (wantWebGPU) {
    try {
      engine = new WebGPUEngine(canvas, {
        antialias: true,
        adaptToDeviceRatio: true,
        powerPreference: 'high-performance',
      });
      await engine.initAsync();
      backend = 'webgpu';
    } catch (err) {
      console.warn('WebGPU unavailable, falling back to WebGL2:', err);
      engine = null;
    }
  }

  if (!engine) {
    engine = new Engine(canvas, true, {
      stencil: false,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    }, true);
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  engine.setHardwareScalingLevel(1 / dpr);

  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.02, 0.035, 0.085, 1.0);
  scene.ambientColor = new Color3(0.18, 0.22, 0.34);

  const hemi = new HemisphericLight('hemiLight', new Vector3(0, 1, 0), scene);
  hemi.intensity = 0.85;
  hemi.diffuse = new Color3(0.88, 0.94, 1.0);
  hemi.groundColor = new Color3(0.12, 0.16, 0.28);

  const dir = new DirectionalLight('sunLight', new Vector3(-0.35, -0.88, 0.32).normalize(), scene);
  dir.position = new Vector3(30, 55, -25);
  dir.intensity = 1.05;
  dir.diffuse = new Color3(1.0, 0.97, 0.93);

  const glow = new GlowLayer('stadiumGlow', scene, {
    mainTextureFixedSize: 512,
    blurKernelSize: 24,
  });
  glow.intensity = 0.55;

  return { engine, scene, glow, backend };
}

export async function initHavok(scene) {
  try {
    const mod = await import('../vendor/havok/HavokPhysics.js');
    const HavokPhysics = mod.default || mod;
    const wasmUrl = new URL('../vendor/havok/HavokPhysics.wasm', import.meta.url).href;
    let wasmBinary = null;
    try {
      const resp = await fetch(wasmUrl);
      if (resp.ok) wasmBinary = await resp.arrayBuffer();
    } catch {
      // Fallback to Havok's internal locateFile loader if fetch fails.
    }

    const havok = await HavokPhysics({
      ...(wasmBinary ? { wasmBinary } : {}),
      locateFile: (p) => (p.endsWith('.wasm') ? wasmUrl : p),
    });

    const plugin = new HavokPlugin(true, havok);
    // Rocket League gravity is 650 uu/s^2. Scale it to this arena so jump/boost ratios stay familiar.
    scene.enablePhysics(new Vector3(0, -ARENA_GRAVITY, 0), plugin);
    scene.manualPhysics = true;

    // Raise Havok max linear & angular speed caps so supersonic pinches and gadgets never clamp early
    try {
      if (typeof plugin.setVelocityLimits === 'function') {
        plugin.setVelocityLimits(220, 60);
      } else if (plugin._hknp?.HP_World_SetSpeedLimit) {
        plugin._hknp.HP_World_SetSpeedLimit(plugin.world, 220, 60);
      }
    } catch (e) {
      console.warn('Could not raise Havok speed limit:', e);
    }

    const stats = {
      collisionEvents: 0,
      carBallImpacts: 0,
      carCarImpacts: 0,
      arenaImpacts: 0,
    };

    return {
      ok: true,
      plugin,
      havok,
      stats,
      PhysicsAggregate,
      PhysicsShapeType,
      PhysicsMotionType,
    };
  } catch (err) {
    console.error('Havok initialization failed:', err);
    return {
      ok: false,
      plugin: null,
      stats: { collisionEvents: 0, carBallImpacts: 0, carCarImpacts: 0, arenaImpacts: 0 },
      error: String(err),
    };
  }
}

/**
 * Instantly moves a Havok body & its TransformNode/Mesh without interpolation lag.
 */
export function teleportBody(plugin, aggregate, pos, quat, linVel = null, angVel = null) {
  if (!aggregate) return;
  const tn = aggregate.transformNode;
  if (tn) {
    tn.position.copyFrom(pos);
    if (!tn.rotationQuaternion) tn.rotationQuaternion = quat.clone();
    else tn.rotationQuaternion.copyFrom(quat);
  }
  const body = aggregate.body;
  if (!body) return;
  let teleportedDirectly = false;
  if (plugin?._hknp?.HP_Body_SetQTransform && body._pluginData?.hpBodyId !== undefined) {
    try {
      plugin._hknp.HP_Body_SetQTransform(body._pluginData.hpBodyId, [
        [pos.x, pos.y, pos.z],
        [quat.x, quat.y, quat.z, quat.w],
      ]);
      teleportedDirectly = true;
    } catch { /* ignore */ }
  }
  try {
    body.disablePreStep = teleportedDirectly;
    if (!teleportedDirectly) {
      const scene = tn?.getScene?.();
      const obs = scene?.onAfterPhysicsObservable || scene?.onAfterAnimationsObservable || scene?.onBeforeRenderObservable;
      obs?.addOnce?.(() => {
        try { body.disablePreStep = true; } catch { /* ignore */ }
      });
    }
  } catch { /* ignore */ }
  if (linVel) body.setLinearVelocity(linVel);
  if (angVel) body.setAngularVelocity(angVel);
}

function isFiniteVec3(v) {
  return !!v && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
}

/**
 * Safely applies a linear world-space Havok impulse at a world-space point.
 */
export function applyBodyImpulse(body, impulse, point) {
  if (!body || !isFiniteVec3(impulse) || !isFiniteVec3(point)) return;
  if (impulse.lengthSquared() < 1e-10) return;
  body.applyImpulse(impulse, point);
}

/**
 * Safely applies a world-space Havok angular impulse.
 */
export function applyBodyAngularImpulse(body, angImpulse) {
  if (!body || !isFiniteVec3(angImpulse)) return;
  if (angImpulse.lengthSquared() < 1e-10) return;
  body.applyAngularImpulse(angImpulse);
}
