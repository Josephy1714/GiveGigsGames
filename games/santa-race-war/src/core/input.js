import { createVehicleInput } from '../contracts.js';

const TOUCH_BUTTON_MAP = [
  ['touch-left', 'left'],
  ['touch-right', 'right'],
  ['touch-gas', 'gas'],
  ['touch-brake', 'brake'],
  ['touch-drift', 'drift'],
  ['touch-nitro', 'nitro'],
  ['touch-item', 'item'],
];

const PREVENT_DEFAULT_CODES = new Set([
  'Space',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function applyDeadzone(value, deadzone = 0.15) {
  const abs = Math.abs(value);
  if (abs <= deadzone) return 0;
  return Math.sign(value) * ((abs - deadzone) / (1 - deadzone));
}

export class InputManager {
  /**
   * @param {{ canvas?: HTMLElement | null, settings?: object, getGamepads?: () => Array<any> }} [options]
   */
  constructor(options = {}) {
    this._canvas = options.canvas || null;
    this._getGamepads = options.getGamepads || null;
    this._settings = {
      autoAccelerate: false,
      gyroSteer: false,
      ...(options.settings || {}),
    };
    if (options.settings?.gyroTilt !== undefined) {
      this._settings.gyroSteer = !!options.settings.gyroTilt;
    }

    this._keys = new Set();
    this._splitScreen = false;
    this._touch = {
      left: false,
      right: false,
      gas: false,
      brake: false,
      drift: false,
      nitro: false,
      item: false,
    };
    this._touchPointers = new Map();
    this._touchButtonPointers = new Map();
    this._touchForced = null;
    this._touchDetected = false;
    this._gyroSteerVal = 0;

    this._prevItemDown = [false, false];
    this._itemHoldTime = [0, 0];
    this._prevCamDown = [false, false];
    this._prevPauseDown = false;
    this._prevResetDown = [false, false];
    this._cameraTogglePending = [false, false];
    this._pauseTogglePending = false;

    this._cleanups = [];
    this._bindEvents();
  }

  _isGamepadBHeld() {
    const pads = this._pollRawGamepads();
    for (let i = 0; i < pads.length; i++) {
      if (pads[i]?.connected && pads[i].buttons?.[1]?.pressed) return true;
    }
    return false;
  }

  _pollRawGamepads() {
    if (this._getGamepads) {
      try {
        return this._getGamepads() || [];
      } catch {
        return [];
      }
    }
    if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
      try {
        return navigator.getGamepads() || [];
      } catch {
        return [];
      }
    }
    return [];
  }

  _bindEvents() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const onKeyDown = (e) => {
      // Ignore synthetic Escape from _shared/gamepad-adapter.js when B (Nitro) is pressed
      if (e.code === 'Escape' && this._isGamepadBHeld()) return;
      if (PREVENT_DEFAULT_CODES.has(e.code)) {
        const active = document.activeElement;
        if (!active || active === document.body || active === this._canvas) {
          e.preventDefault();
        }
      }
      this._keys.add(e.code);
    };

    const onKeyUp = (e) => {
      this._keys.delete(e.code);
    };

    const onBlur = () => this.clear();
    const onVisibility = () => {
      if (document.hidden) this.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);

    this._cleanups.push(() => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
    });

    // Bind pointer events for #touch-* buttons
    for (const [id, action] of TOUCH_BUTTON_MAP) {
      const el = document.getElementById(id);
      if (!el) continue;

      const activePointers = new Set();
      this._touchButtonPointers.set(el, activePointers);
      const releasePointer = (e) => {
        activePointers.delete(e.pointerId);
        this._touchPointers.delete(e.pointerId);
        if (activePointers.size === 0) {
          this._touch[action] = false;
          el.classList?.remove('active', 'pressed');
        }
      };

      const onPointerDown = (e) => {
        e.preventDefault?.();
        activePointers.add(e.pointerId);
        this._touchPointers.set(e.pointerId, action);
        this._touch[action] = true;
        el.classList?.add('active', 'pressed');
        try {
          el.setPointerCapture?.(e.pointerId);
        } catch {
          // ignore
        }
      };

      el.addEventListener('pointerdown', onPointerDown);
      el.addEventListener('pointerup', releasePointer);
      el.addEventListener('pointercancel', releasePointer);
      el.addEventListener('pointerleave', releasePointer);
      el.addEventListener('lostpointercapture', releasePointer);

      this._cleanups.push(() => {
        el.removeEventListener('pointerdown', onPointerDown);
        el.removeEventListener('pointerup', releasePointer);
        el.removeEventListener('pointercancel', releasePointer);
        el.removeEventListener('pointerleave', releasePointer);
        el.removeEventListener('lostpointercapture', releasePointer);
      });
    }

    // Detect touch/hybrid device capability dynamically without prematurely showing overlays on menu
    const markTouchUsed = (e) => {
      if (!e || e.pointerType === 'touch' || e.type === 'touchstart') {
        this._touchDetected = true;
      }
    };
    window.addEventListener('pointerdown', markTouchUsed, { passive: true });
    window.addEventListener('touchstart', markTouchUsed, { passive: true });
    this._cleanups.push(() => {
      window.removeEventListener('pointerdown', markTouchUsed);
      window.removeEventListener('touchstart', markTouchUsed);
    });

    // Gyro orientation listener
    const onDeviceOrientation = (e) => {
      if (!this._settings.gyroSteer) {
        this._gyroSteerVal = 0;
        return;
      }
      const angle = typeof screen !== 'undefined' && screen.orientation && typeof screen.orientation.angle === 'number'
        ? screen.orientation.angle
        : (typeof window !== 'undefined' && typeof window.orientation === 'number' ? window.orientation : 0);
      const normAngle = ((angle % 360) + 360) % 360;
      let tilt = 0;
      if (normAngle === 90) {
        tilt = typeof e.beta === 'number' ? e.beta : 0;
      } else if (normAngle === 270) {
        tilt = typeof e.beta === 'number' ? -e.beta : 0;
      } else {
        tilt = typeof e.gamma === 'number' ? e.gamma : 0;
      }
      const dead = 4;
      const maxDeg = 28;
      if (Math.abs(tilt) <= dead) {
        this._gyroSteerVal = 0;
      } else {
        this._gyroSteerVal = clamp(
          (Math.sign(tilt) * (Math.abs(tilt) - dead)) / (maxDeg - dead),
          -1,
          1,
        );
      }
    };
    window.addEventListener('deviceorientation', onDeviceOrientation);
    this._cleanups.push(() => {
      window.removeEventListener('deviceorientation', onDeviceOrientation);
    });
  }

  /**
   * Programmatic key state helper (useful for deterministic tests).
   * @param {string} code
   * @param {boolean} pressed
   */
  setKey(code, pressed) {
    if (pressed) this._keys.add(code);
    else this._keys.delete(code);
  }

  setTouchVisible(visible) {
    this._touchForced = visible === null ? null : Boolean(visible);
  }

  shouldShowTouchControls() {
    if (this._touchForced !== null) return this._touchForced;
    if (this._touchDetected) return true;
    if (typeof window === 'undefined') return false;
    const coarse = window.matchMedia?.('(pointer: coarse)')?.matches;
    if (coarse) return true;
    const anyCoarse = window.matchMedia?.('(any-pointer: coarse)')?.matches;
    const hasTouch =
      typeof navigator !== 'undefined' &&
      (navigator.maxTouchPoints || 0) > 0 &&
      ('ontouchstart' in window || anyCoarse);
    return Boolean(hasTouch && (window.innerWidth <= 1280 || anyCoarse));
  }

  /**
   * Programmatic touch button state helper (useful for deterministic tests).
   * @param {'left'|'right'|'gas'|'brake'|'drift'|'nitro'|'item'} action
   * @param {boolean} pressed
   */
  setTouch(action, pressed) {
    if (action in this._touch) {
      this._touch[action] = !!pressed;
    }
  }

  setSettings(settings = {}) {
    if (!settings) return;
    if (settings.autoAccelerate !== undefined) {
      this._settings.autoAccelerate = !!settings.autoAccelerate;
    }
    if (settings.gyroSteer !== undefined) {
      this._settings.gyroSteer = !!settings.gyroSteer;
    }
    if (settings.gyroTilt !== undefined) {
      this._settings.gyroSteer = !!settings.gyroTilt;
    }
    if (!this._settings.gyroSteer) {
      this._gyroSteerVal = 0;
    }
  }

  clear() {
    this._keys.clear();
    this._touchPointers.clear();
    for (const [el, set] of this._touchButtonPointers) {
      set.clear();
      el.classList?.remove('active', 'pressed');
    }
    for (const key of Object.keys(this._touch)) {
      this._touch[key] = false;
    }
    this._gyroSteerVal = 0;
    this._itemHoldTime = [0, 0];
    this._prevItemDown = [false, false];
    this._cameraTogglePending = [false, false];
    this._pauseTogglePending = false;
  }

  setSplitScreen(enabled) {
    this._splitScreen = Boolean(enabled);
  }

  consumeCameraToggle(playerIndex = 0) {
    const idx = playerIndex === 1 ? 1 : 0;
    const val = this._cameraTogglePending[idx];
    this._cameraTogglePending[idx] = false;
    return val;
  }

  pollPause() {
    const k = this._keys;
    const pads = this._pollRawGamepads();
    const connected = [];
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) connected.push(pads[i]);
    }
    const gpStart = Boolean(connected[0]?.buttons?.[9]?.pressed);
    const pauseDown = k.has('KeyP') || k.has('Escape') || gpStart;
    if (pauseDown && !this._prevPauseDown) {
      this._pauseTogglePending = true;
    }
    this._prevPauseDown = pauseDown;
  }

  consumePauseToggle() {
    this.pollPause();
    const val = this._pauseTogglePending;
    this._pauseTogglePending = false;
    return val;
  }

  /**
   * Poll active input devices for playerIndex (0 = P1, 1 = P2) into `outInput`.
   * In 1P mode (`_splitScreen === false`), P1 accepts both WASD and Arrow keys.
   * In 2P split-screen (`_splitScreen === true`), P1 uses WASD and P2 uses Arrow keys.
   * @param {number} playerIndex
   * @param {ReturnType<typeof createVehicleInput>} [outInput]
   * @param {number} [dt=1/60]
   */
  pollPlayer(playerIndex = 0, outInput = createVehicleInput(), dt = 1 / 60) {
    const idx = playerIndex === 1 ? 1 : 0;
    const k = this._keys;
    const t = this._touch;
    const split = this._splitScreen;

    let throttle = 0;
    let brake = 0;
    let steer = 0;
    let drift = false;
    let nitro = false;
    let stunt = false;
    let itemDown = false;
    let rearView = false;
    let camDown = false;
    let resetDown = false;

    if (idx === 0) {
      const allowArrows = !split;
      throttle = (k.has('KeyW') || (allowArrows && k.has('ArrowUp')) || t.gas) ? 1 : 0;
      brake = (k.has('KeyS') || (allowArrows && k.has('ArrowDown')) || t.brake) ? 1 : 0;
      if (k.has('KeyA') || (allowArrows && k.has('ArrowLeft')) || t.left) steer -= 1;
      if (k.has('KeyD') || (allowArrows && k.has('ArrowRight')) || t.right) steer += 1;

      drift = k.has('KeyC') || k.has('ControlLeft') || (split && k.has('ShiftLeft')) || (!split && k.has('ControlRight')) || t.drift;
      nitro = k.has('Space') || (!split && (k.has('ShiftLeft') || k.has('ShiftRight'))) || t.nitro;
      stunt = nitro;
      itemDown = k.has('KeyE') || k.has('KeyF') || t.item;
      rearView = k.has('KeyQ');
      camDown = k.has('KeyV');
      resetDown = k.has('KeyR');

      if (this._settings.gyroSteer && Math.abs(this._gyroSteerVal) > 0.01) {
        steer = clamp(steer + this._gyroSteerVal, -1, 1);
      }
      if (this._settings.autoAccelerate && brake < 0.1) {
        throttle = Math.max(throttle, 1);
      }
    } else {
      // Player 2 (Arrow keys + right-side cluster)
      throttle = k.has('ArrowUp') ? 1 : 0;
      brake = k.has('ArrowDown') ? 1 : 0;
      if (k.has('ArrowLeft')) steer -= 1;
      if (k.has('ArrowRight')) steer += 1;

      drift = k.has('ShiftRight') || k.has('Slash');
      nitro = k.has('Enter') || k.has('Numpad0');
      stunt = nitro;
      itemDown = k.has('Period') || k.has('ControlRight');
      rearView = k.has('Comma');
      camDown = k.has('Backslash');
      resetDown = k.has('Backspace');
    }

    // Native Gamepad API polling (connected pad 0 -> P1, connected pad 1 -> P2 in split-screen)
    const pads = this._pollRawGamepads();
    const connectedPads = [];
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) connectedPads.push(pads[i]);
    }
    const targetPad = split ? connectedPads[idx] : connectedPads[0];
    if (targetPad && targetPad.connected) {
      const btns = targetPad.buttons || [];
      const axes = targetPad.axes || [];

      const stickX = applyDeadzone(axes[0] || 0, 0.15);
      if (Math.abs(stickX) > Math.abs(steer)) steer = stickX;
      if (btns[14]?.pressed) steer = -1;
      if (btns[15]?.pressed) steer = 1;

      const rt = btns[7]?.value ?? (btns[7]?.pressed ? 1 : 0);
      const lt = btns[6]?.value ?? (btns[6]?.pressed ? 1 : 0);
      const gpThrottle = Math.max(rt, btns[0]?.pressed ? 1 : 0, btns[12]?.pressed ? 1 : 0);
      const gpBrake = Math.max(lt, btns[13]?.pressed ? 1 : 0);
      if (gpThrottle > throttle) throttle = gpThrottle;
      if (gpBrake > brake) brake = gpBrake;

      if (btns[4]?.pressed || btns[2]?.pressed) drift = true;
      if (btns[1]?.pressed) {
        nitro = true;
        stunt = true;
      }
      if (btns[5]?.pressed) itemDown = true;
      if (btns[8]?.pressed) rearView = true;
      if (btns[3]?.pressed) camDown = true;
    }

    if (idx === 0) {
      this.pollPause();
    }

    // SR-01: Pressing Nitro automatically activates acceleration unless braking/reversing
    if (nitro && brake <= 0.05) {
      throttle = Math.max(throttle, 1);
    }

    // Edge-triggered actions per player
    const itemPress = itemDown && !this._prevItemDown[idx];
    if (itemDown) {
      this._itemHoldTime[idx] += Math.max(0, dt || 0);
    } else {
      this._itemHoldTime[idx] = 0;
    }
    const itemHold = itemDown && this._itemHoldTime[idx] >= 0.2;
    this._prevItemDown[idx] = itemDown;

    const cameraToggle = camDown && !this._prevCamDown[idx];
    if (cameraToggle) this._cameraTogglePending[idx] = true;
    this._prevCamDown[idx] = camDown;

    const reset = resetDown && !this._prevResetDown[idx];
    this._prevResetDown[idx] = resetDown;

    outInput.throttle = clamp(throttle, 0, 1);
    outInput.brake = clamp(brake, 0, 1);
    outInput.steer = clamp(steer, -1, 1);
    outInput.drift = !!drift;
    outInput.nitro = !!nitro;
    outInput.stunt = !!stunt;
    outInput.itemPress = !!itemPress;
    outInput.itemHold = !!itemHold;
    outInput.itemDown = !!itemDown;
    outInput.rearView = !!rearView;
    outInput.cameraToggle = !!cameraToggle;
    outInput.reset = !!reset;

    return outInput;
  }

  /**
   * Poll P1 active input devices into `outInput` (zero allocations).
   * @param {ReturnType<typeof createVehicleInput>} [outInput]
   * @param {number} [dt=1/60]
   */
  poll(outInput = createVehicleInput(), dt = 1 / 60) {
    return this.pollPlayer(0, outInput, dt);
  }

  destroy() {
    for (let i = 0; i < this._cleanups.length; i++) {
      this._cleanups[i]();
    }
    this._cleanups.length = 0;
    this.clear();
  }
}

/**
 * Create a unified input manager for keyboard, touch buttons, gyro tilt, and native gamepad.
 * @param {ConstructorParameters<typeof InputManager>[0]} [options]
 */
export function createInputManager(options = {}) {
  const manager = new InputManager(options);
  return {
    poll: (outInput, dt) => manager.poll(outInput, dt),
    pollPlayer: (playerIndex, outInput, dt) => manager.pollPlayer(playerIndex, outInput, dt),
    setSplitScreen: (enabled) => manager.setSplitScreen(enabled),
    setSettings: (s) => manager.setSettings(s),
    consumeCameraToggle: (playerIndex = 0) => manager.consumeCameraToggle(playerIndex),
    consumePauseToggle: () => manager.consumePauseToggle(),
    setKey: (code, pressed) => manager.setKey(code, pressed),
    setTouch: (action, pressed) => manager.setTouch(action, pressed),
    setTouchVisible: (visible) => manager.setTouchVisible(visible),
    shouldShowTouchControls: () => manager.shouldShowTouchControls(),
    clear: () => manager.clear(),
    destroy: () => manager.destroy(),
  };
}
