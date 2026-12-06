/**
 * Isometric ArcRotateCamera — pitch 38°–58°, yaw 360°, zoom 10–48m (GDD §9.1)
 * Desktop: RMB/MMB orbit. Phone: one-finger drag on canvas + optional rotate buttons.
 */

import { ArcRotateCamera, Vector3 } from '../vendor/babylon-lda.js';

function isTouchPrimary() {
  try {
    return window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  } catch {
    return 'ontouchstart' in window;
  }
}

export function createIsoCamera(scene, canvas, target = new Vector3(0, 1, 0)) {
  const camera = new ArcRotateCamera(
    'iso',
    Math.PI / 4,
    (48 * Math.PI) / 180,
    22,
    target.clone ? target.clone() : new Vector3(target.x || 0, target.y || 1, target.z || 0),
    scene,
  );
  camera.lowerBetaLimit = (38 * Math.PI) / 180;
  camera.upperBetaLimit = (58 * Math.PI) / 180;
  camera.lowerRadiusLimit = 9;
  camera.upperRadiusLimit = 48;
  camera.wheelPrecision = 36;
  camera.fov = 0.72;
  camera.panningSensibility = 0;
  camera.minZ = 0.2;
  camera.maxZ = 500;
  camera.attachControl(canvas, true);

  const touch = isTouchPrimary();
  try {
    if (camera.inputs?.attached?.pointers) {
      // Desktop: keep LMB free for UI. Mobile: allow finger (button 0) to orbit the canvas.
      camera.inputs.attached.pointers.buttons = touch ? [0, 1, 2] : [1, 2];
      if (touch) {
        camera.angularSensibilityX = 1200;
        camera.angularSensibilityY = 1200;
        camera.pinchPrecision = 80;
      }
    }
  } catch {
    // Pointer input shape varies by Babylon build — defaults remain playable.
  }

  // One-finger drag on the canvas for orbit when Babylon's pointer filter misses touch.
  if (touch) {
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target !== canvas) return;
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      try { canvas.setPointerCapture(e.pointerId); } catch { /* */ }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      camera.alpha -= dx * 0.005;
      camera.beta = Math.min(
        camera.upperBetaLimit,
        Math.max(camera.lowerBetaLimit, camera.beta + dy * 0.004),
      );
    });
    const endDrag = () => { dragging = false; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('lostpointercapture', endDrag);
  }

  function setTarget(x, y, z) {
    camera.setTarget(new Vector3(x, y + 0.6, z));
  }

  function rotate(deltaAlpha) {
    camera.alpha += deltaAlpha;
  }

  return {
    camera,
    state: camera,
    setTarget,
    rotate,
    touch,
    get yaw() { return camera.alpha; },
    bindInput() { /* ArcRotateCamera + touch helpers */ },
  };
}
