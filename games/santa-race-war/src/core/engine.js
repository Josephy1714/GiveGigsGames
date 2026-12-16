import {
  Engine,
  WebGPUEngine,
  Scene,
  GlowLayer,
  HemisphericLight,
  DirectionalLight,
  ShadowGenerator,
  Color3,
  Color4,
  Vector3,
} from '../../vendor/babylon.js';
import { QUALITY_PRESETS } from '../contracts.js';

export { QUALITY_PRESETS };
export const MAX_BACKING_PIXELS = 4_000_000;

const QUALITY_ORDER = ['low', 'medium', 'high'];

/**
 * Clamp backing-store resolution to a DPR cap and a maximum pixel ceiling (~4M px).
 * @param {number} cssWidth
 * @param {number} cssHeight
 * @param {number} [dprCap=1.5]
 * @param {number} [deviceDpr=1]
 * @param {number} [maxPixels=4000000]
 */
export function clampPixelCeiling(
  cssWidth,
  cssHeight,
  dprCap = 1.5,
  deviceDpr = 1,
  maxPixels = MAX_BACKING_PIXELS,
) {
  const w = Math.max(1, Math.floor(cssWidth || 1));
  const h = Math.max(1, Math.floor(cssHeight || 1));
  let effectiveDpr = Math.max(0.5, Math.min(deviceDpr || 1, dprCap || 1));
  const cssArea = w * h;
  if (cssArea * effectiveDpr * effectiveDpr > maxPixels) {
    effectiveDpr = Math.max(0.5, Math.sqrt(maxPixels / cssArea));
  }
  const width = Math.max(1, Math.floor(w * effectiveDpr));
  const height = Math.max(1, Math.floor(h * effectiveDpr));
  return {
    cssWidth: w,
    cssHeight: h,
    width,
    height,
    effectiveDpr,
    hardwareScalingLevel: 1 / effectiveDpr,
    totalPixels: width * height,
  };
}

/**
 * Pure hysteresis auto-scaler for quality presets.
 */
export function createQualityScaler({
  initialPreset = 'medium',
  autoScale = true,
  onChange = null,
} = {}) {
  let current = QUALITY_PRESETS[initialPreset] ? initialPreset : 'medium';
  let emaMs = 16.67;
  let samples = 0;
  let cooldown = 0;

  function setQuality(preset, { manual = false } = {}) {
    if (manual) autoScale = false;
    const next = QUALITY_PRESETS[preset] ? preset : 'medium';
    const changed = next !== current;
    current = next;
    emaMs = 16.67;
    samples = 0;
    cooldown = 120;
    if (changed) onChange?.(current, QUALITY_PRESETS[current]);
    return current;
  }

  function recordFrameTime(ms) {
    if (!autoScale || !Number.isFinite(ms) || ms <= 0 || ms > 250) {
      return current;
    }
    if (cooldown > 0) {
      cooldown -= 1;
      return current;
    }
    emaMs = samples === 0 ? ms : emaMs * 0.92 + ms * 0.08;
    samples += 1;
    if (samples < 45) return current;

    const idx = QUALITY_ORDER.indexOf(current);
    if (emaMs > 24.5 && idx > 0) {
      return setQuality(QUALITY_ORDER[idx - 1]);
    }
    if (emaMs < 13.5 && idx < QUALITY_ORDER.length - 1) {
      return setQuality(QUALITY_ORDER[idx + 1]);
    }
    return current;
  }

  return {
    getQuality: () => current,
    getPreset: () => QUALITY_PRESETS[current],
    getAverageMs: () => emaMs,
    setQuality,
    recordFrameTime,
  };
}

async function createBabylonEngine(canvas) {
  let preferWebGPU = false;
  if (typeof window !== 'undefined' && window.location?.search) {
    const params = new URLSearchParams(window.location.search);
    preferWebGPU = params.get('gfx') === 'webgpu';
  }

  const supportedPromise = preferWebGPU ? WebGPUEngine?.IsSupportedAsync : null;
  if (supportedPromise) {
    try {
      const supported = await supportedPromise;
      if (supported) {
        const wgpu = new WebGPUEngine(canvas, {
          antialias: true,
          powerPreference: 'high-performance',
        });
        await wgpu.initAsync();
        return { engine: wgpu, backend: 'webgpu' };
      }
    } catch {
      // Fall back to WebGL2 Engine cleanly
    }
  }

  const engine = new Engine(
    canvas,
    true,
    {
      preserveDrawingBuffer: false,
      stencil: true,
      powerPreference: 'high-performance',
      antialias: true,
      disableWebGL2Support: false,
    },
    true,
  );
  return { engine, backend: 'webgl2' };
}

/**
 * Initialize Babylon.js Engine, Scene, Arctic Twilight lighting stack,
 * DPR/pixel-ceiling ResizeObserver, hysteresis quality auto-scaler, and visibility hook.
 * @param {HTMLCanvasElement} canvas
 * @param {'low'|'medium'|'high'} [qualityPreset='medium']
 * @param {{ autoScale?: boolean, onQualityChange?: Function, onVisibilityChange?: Function }} [options]
 */
export async function createEngineAndScene(canvas, qualityPreset = 'medium', options = {}) {
  const { engine, backend } = await createBabylonEngine(canvas);
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.055, 0.11, 0.24, 1.0);
  scene.fogMode = Scene.FOGMODE_EXP2;
  scene.fogDensity = 0.00055;
  scene.fogColor = new Color3(0.075, 0.14, 0.28);

  // Arctic twilight hemispheric fill
  const hemiLight = new HemisphericLight(
    'arcticTwilightHemi',
    new Vector3(0.15, 1.0, 0.25),
    scene,
  );
  hemiLight.diffuse = new Color3(0.78, 0.88, 1.0);
  hemiLight.groundColor = new Color3(0.32, 0.38, 0.55);
  hemiLight.specular = new Color3(0.32, 0.38, 0.52);
  hemiLight.intensity = 1.15;

  // Tracking low-arctic directional sun key light
  const dirLightOffset = new Vector3(45, 82, 35);
  const dirLight = new DirectionalLight(
    'arcticSunKey',
    new Vector3(-0.45, -0.82, -0.35).normalize(),
    scene,
  );
  dirLight.position = dirLightOffset.clone();
  dirLight.diffuse = new Color3(1.0, 0.92, 0.82);
  dirLight.specular = new Color3(0.95, 0.92, 0.86);
  dirLight.intensity = 1.45;
  dirLight.shadowMinZ = 5;
  dirLight.shadowMaxZ = 220;
  dirLight.shadowOrthoScale = 0.25;

  let shadowGenerator = null;
  let glowLayer = null;
  const shadowCasters = new Map();

  let lastWidth = -1;
  let lastHeight = -1;
  let lastDpr = -1;

  function applyResolution(force = false) {
    if (!canvas) return;
    const preset = scaler.getPreset();
    const cssW = canvas.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1280);
    const cssH = canvas.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 720);
    const deviceDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const clamped = clampPixelCeiling(cssW, cssH, preset.dprCap, deviceDpr, MAX_BACKING_PIXELS);

    if (
      !force &&
      clamped.cssWidth === lastWidth &&
      clamped.cssHeight === lastHeight &&
      Math.abs(clamped.effectiveDpr - lastDpr) < 1e-4
    ) {
      return;
    }

    lastWidth = clamped.cssWidth;
    lastHeight = clamped.cssHeight;
    lastDpr = clamped.effectiveDpr;

    engine.setHardwareScalingLevel(clamped.hardwareScalingLevel);
    engine.resize();
  }

  function rebuildLightingEffects(preset) {
    if (shadowGenerator) {
      shadowGenerator.dispose();
      shadowGenerator = null;
    }
    if (preset.shadowSize > 0) {
      shadowGenerator = new ShadowGenerator(preset.shadowSize, dirLight);
      shadowGenerator.useBlurExponentialShadowMap = true;
      shadowGenerator.blurKernel = preset.shadowSize >= 1024 ? 16 : 8;
      shadowGenerator.darkness = 0.25;
      const rawAddCaster = shadowGenerator.addShadowCaster.bind(shadowGenerator);
      shadowGenerator.addShadowCaster = (mesh, includeDescendants = true) => {
        if (!mesh) return shadowGenerator;
        shadowCasters.set(mesh, Boolean(includeDescendants));
        return rawAddCaster(mesh, includeDescendants);
      };
      for (const [mesh, includeDescendants] of Array.from(shadowCasters.entries())) {
        if (!mesh || mesh.isDisposed?.()) {
          shadowCasters.delete(mesh);
        } else {
          rawAddCaster(mesh, includeDescendants);
        }
      }
    }

    if (preset.glow && !glowLayer) {
      glowLayer = new GlowLayer('arcticGlow', scene, {
        mainTextureFixedSize: 256,
        blurKernelSize: 24,
      });
      glowLayer.intensity = 0.45;
    } else if (!preset.glow && glowLayer) {
      glowLayer.dispose();
      glowLayer = null;
    }
  }

  const scaler = createQualityScaler({
    initialPreset: qualityPreset,
    autoScale: options.autoScale !== false,
    onChange: (presetId, preset) => {
      rebuildLightingEffects(preset);
      applyResolution(true);
      options.onQualityChange?.(presetId, preset);
    },
  });

  rebuildLightingEffects(scaler.getPreset());
  applyResolution(true);

  let resizeObserver = null;
  if (typeof ResizeObserver !== 'undefined' && canvas) {
    resizeObserver = new ResizeObserver(() => applyResolution(false));
    resizeObserver.observe(canvas);
  }
  const onWindowResize = () => applyResolution(false);
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', onWindowResize);
  }

  let hidden = typeof document !== 'undefined' ? !!document.hidden : false;
  const onVisibilityChange = () => {
    hidden = typeof document !== 'undefined' ? !!document.hidden : false;
    options.onVisibilityChange?.(hidden);
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange);
  }

  function addShadowCaster(mesh, includeDescendants = true) {
    if (!mesh) return;
    shadowCasters.set(mesh, Boolean(includeDescendants));
    shadowGenerator?.addShadowCaster(mesh, includeDescendants);
  }

  function updateShadowCenter(pos) {
    if (!pos) return;
    dirLight.position.set(
      pos.x + dirLightOffset.x,
      pos.y + dirLightOffset.y,
      pos.z + dirLightOffset.z,
    );
  }

  function destroy() {
    resizeObserver?.disconnect();
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', onWindowResize);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
    shadowCasters.clear();
    shadowGenerator?.dispose();
    glowLayer?.dispose();
    scene.dispose();
    engine.dispose();
  }

  return {
    engine,
    scene,
    backend,
    hemiLight,
    dirLight,
    get shadowGenerator() {
      return shadowGenerator;
    },
    get glowLayer() {
      return glowLayer;
    },
    getQuality: scaler.getQuality,
    getPreset: scaler.getPreset,
    setQuality: (preset, opts = { manual: true }) => scaler.setQuality(preset, opts),
    recordFrameTime: scaler.recordFrameTime,
    addShadowCaster,
    updateShadowCenter,
    isHidden: () => hidden,
    applyResolution,
    destroy,
  };
}
