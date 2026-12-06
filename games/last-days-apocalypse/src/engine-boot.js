/**
 * WebGPU primary / WebGL2 fallback — GDD §9.1
 */

import { Engine, WebGPUEngine } from '../vendor/babylon-lda.js';

/**
 * @returns {Promise<{ engine: import('../vendor/babylon-lda.js').Engine, backend: 'webgpu'|'webgl2' }>}
 */
export async function createGameEngine(canvas) {
  const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
  const forceWebGl = params?.get('gfx') === 'webgl2' || params?.get('webgl') === '1' || params?.get('forceWebGL') === '1';
  const preferWebGPU = !forceWebGl && typeof navigator !== 'undefined' && !!navigator.gpu;

  if (preferWebGPU) {
    try {
      const engine = new WebGPUEngine(canvas, {
        antialias: true,
        adaptToDeviceRatio: true,
        powerPreference: 'high-performance',
      });
      await engine.initAsync();
      return { engine, backend: 'webgpu' };
    } catch (err) {
      console.warn('WebGPU init failed — falling back to WebGL2', err);
    }
  }

  const engine = new Engine(canvas, true, {
    stencil: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  }, false);
  return { engine, backend: 'webgl2' };
}
