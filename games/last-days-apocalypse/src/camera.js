/**
 * Isometric ArcRotateCamera — pitch 38°–58°, yaw 360°, zoom 10–42m (GDD §9.1)
 */

import { ArcRotateCamera, Vector3 } from '../vendor/babylon-lda.js';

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
  camera.lowerRadiusLimit = 10;
  camera.upperRadiusLimit = 42;
  camera.wheelPrecision = 40;
  camera.panningSensibility = 0;
  camera.minZ = 0.2;
  camera.maxZ = 500;
  camera.attachControl(canvas, true);
  // Orbit with middle/right mouse; leave LMB free for UI
  try {
    if (camera.inputs?.attached?.pointers) {
      camera.inputs.attached.pointers.buttons = [1, 2];
    }
  } catch {
    // Pointer input shape varies by Babylon build — defaults remain playable.
  }

  function setTarget(x, y, z) {
    camera.setTarget(new Vector3(x, y + 0.6, z));
  }

  return {
    camera,
    state: camera,
    setTarget,
    get yaw() { return camera.alpha; },
    bindInput() { /* ArcRotateCamera handles pointer/wheel */ },
  };
}
