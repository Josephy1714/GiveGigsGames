export function createInputManager(canvas) {
  const keys = new Set();
  const mouseBtns = new Set();
  let prevJumpDown = false;
  let prevBallCamDown = false;
  let prevItemDown = false;
  let prevPauseDown = false;
  let prevResetDown = false;
  let prevMuteDown = false;

  // Touch state
  let touchEnabled = false;
  let stickPointerId = null;
  let stickOriginX = 0;
  let stickOriginY = 0;
  let touchSteer = 0;
  let touchThrottle = 0;
  let touchAirPitch = 0;
  const touchButtons = {
    jump: false,
    boost: false,
    drift: false,
    item: false,
  };
  const touchButtonPointers = new Map();

  const stickZone = document.getElementById('touch-stick-zone');
  const stickKnob = document.getElementById('touch-stick-knob');
  const touchRig = document.getElementById('touch-controls');

  function showTouchControlsIfNeeded(forceShow = false) {
    if (!touchRig) return;
    const coarse = window.matchMedia?.('(pointer: coarse)')?.matches || ('ontouchstart' in window && window.innerWidth <= 1024);
    if (forceShow || coarse) {
      touchEnabled = true;
      touchRig.hidden = false;
    }
  }

  function clearAllInputs() {
    keys.clear();
    mouseBtns.clear();
    smoothThrottle = 0;
    smoothSteer = 0;
    smoothPitch = 0;
    smoothYaw = 0;
    smoothRoll = 0;
    keyboardLatched = false;
    stickPointerId = null;
    touchSteer = 0;
    touchThrottle = 0;
    touchAirPitch = 0;
    if (stickKnob) stickKnob.style.transform = 'translate3d(0, 0, 0)';
    touchButtonPointers.clear();
    for (const k of Object.keys(touchButtons)) touchButtons[k] = false;
    document.querySelectorAll('.touch-btn.pressed').forEach((el) => el.classList.remove('pressed'));
  }

  function isGamepadBoostHeld() {
    try {
      const pads = navigator.getGamepads?.() || [];
      for (const pad of pads) {
        if (pad?.connected && pad.buttons?.[1]?.pressed) return true;
      }
    } catch { /* ignore */ }
    return false;
  }

  window.addEventListener('keydown', (e) => {
    // Ignore synthetic Escape key emitted by _shared/gamepad-adapter.js when controller B (Boost) is pressed
    if (e.code === 'Escape' && isGamepadBoostHeld()) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) {
      if (document.activeElement === document.body || document.activeElement === canvas) {
        e.preventDefault();
      }
    }
    keys.add(e.code);
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });

  if (canvas) {
    canvas.addEventListener('mousedown', (e) => {
      mouseBtns.add(e.button);
      if (e.button === 1 || e.button === 2) e.preventDefault();
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  window.addEventListener('mouseup', (e) => {
    mouseBtns.delete(e.button);
  });

  window.addEventListener('blur', clearAllInputs);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearAllInputs();
  });

  // Virtual thumbstick handlers
  if (stickZone) {
    const updateStick = (clientX, clientY) => {
      const maxR = 48;
      const dx = clientX - stickOriginX;
      const dy = clientY - stickOriginY;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, maxR);
      const angle = Math.atan2(dy, dx);
      const kx = Math.cos(angle) * clamped;
      const ky = Math.sin(angle) * clamped;
      if (stickKnob) {
        stickKnob.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0)`;
      }
      const dead = 0.12;
      const r = clamped / maxR;
      if (r < dead || dist < 1e-4) {
        touchSteer = 0;
        touchThrottle = 0;
        touchAirPitch = 0;
        return;
      }
      const mag = (r - dead) / (1 - dead);
      const rawX = (dx / dist) * mag;
      const rawY = (-dy / dist) * mag;
      touchSteer = Math.max(-1, Math.min(1, Math.sign(rawX) * Math.pow(Math.min(1, Math.abs(rawX) * 1.18), 1.1)));
      touchAirPitch = Math.max(-1, Math.min(1, rawY * 1.15));
      // Forward-biased ground throttle: dragging left/right drives forward smoothly unless in lower reverse wedge
      if (rawY < -0.35 && Math.abs(rawY) > Math.abs(rawX) * 0.65) {
        touchThrottle = rawY;
      } else {
        touchThrottle = Math.min(1, Math.max(Math.max(0, rawY * 1.25), Math.abs(rawX) * 0.88));
      }
    };

    stickZone.addEventListener('pointerdown', (e) => {
      showTouchControlsIfNeeded(true);
      e.preventDefault();
      if (stickPointerId !== null) return;
      stickPointerId = e.pointerId;
      try { stickZone.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      const rect = stickZone.getBoundingClientRect();
      stickOriginX = rect.left + rect.width / 2;
      stickOriginY = rect.top + rect.height / 2;
      updateStick(e.clientX, e.clientY);
    });

    stickZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== stickPointerId) return;
      e.preventDefault();
      updateStick(e.clientX, e.clientY);
    });

    const releaseStick = (e) => {
      if (e.pointerId !== stickPointerId) return;
      stickPointerId = null;
      touchSteer = 0;
      touchThrottle = 0;
      touchAirPitch = 0;
      if (stickKnob) stickKnob.style.transform = 'translate3d(0, 0, 0)';
    };
    stickZone.addEventListener('pointerup', releaseStick);
    stickZone.addEventListener('pointercancel', releaseStick);
  }

  function bindTouchButton(id, name) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      showTouchControlsIfNeeded(true);
      e.preventDefault();
      touchButtonPointers.set(e.pointerId, name);
      touchButtons[name] = true;
      el.classList.add('pressed');
      try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    });
    const up = (e) => {
      if (touchButtonPointers.get(e.pointerId) !== name) return;
      touchButtonPointers.delete(e.pointerId);
      let stillHeld = false;
      for (const v of touchButtonPointers.values()) {
        if (v === name) { stillHeld = true; break; }
      }
      touchButtons[name] = stillHeld;
      if (!stillHeld) el.classList.remove('pressed');
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  bindTouchButton('touch-jump', 'jump');
  bindTouchButton('touch-boost', 'boost');
  bindTouchButton('touch-drift', 'drift');
  bindTouchButton('touch-item', 'item');

  function pollGamepad() {
    try {
      const pads = navigator.getGamepads?.() || [];
      const pad = Array.from(pads).find((p) => p?.connected);
      if (!pad) return null;
      const dead = 0.16;
      const ax0 = pad.axes?.[0] || 0;
      const ax1 = pad.axes?.[1] || 0;
      const ax2 = pad.axes?.[2] || 0;
      const ax3 = pad.axes?.[3] || 0;
      const steer = Math.abs(ax0) < dead ? 0 : ax0;
      const pitch = Math.abs(ax1) < dead ? 0 : -ax1; // stick up = +1 (nose down in RL / throttle)
      const rightX = Math.abs(ax2) < dead ? 0 : ax2;
      const rightY = Math.abs(ax3) < dead ? 0 : -ax3;
      const rt = pad.buttons?.[7]?.value ?? (pad.buttons?.[7]?.pressed ? 1 : 0);
      const lt = pad.buttons?.[6]?.value ?? (pad.buttons?.[6]?.pressed ? 1 : 0);
      const throttle = Math.abs(rt - lt) > 0.05 ? (rt - lt) : pitch;
      return {
        steer,
        throttle,
        airPitch: pitch,
        airYaw: rightX,
        rightStickActive: Math.abs(rightX) > 0 || Math.abs(rightY) > 0,
        rightStickPitch: rightY,
        jump: !!(pad.buttons?.[0]?.pressed),
        boost: !!(pad.buttons?.[1]?.pressed || pad.buttons?.[5]?.pressed),
        drift: !!(pad.buttons?.[2]?.pressed || pad.buttons?.[4]?.pressed),
        rollL: !!(pad.buttons?.[4]?.pressed && steer < -0.2),
        rollR: !!(pad.buttons?.[4]?.pressed && steer > 0.2),
        ballCam: !!(pad.buttons?.[3]?.pressed),
        item: !!(pad.buttons?.[10]?.pressed || pad.buttons?.[11]?.pressed || pad.buttons?.[12]?.pressed),
        pause: !!(pad.buttons?.[9]?.pressed),
      };
    } catch {
      return null;
    }
  }

  let smoothThrottle = 0;
  let smoothSteer = 0;
  let smoothPitch = 0;
  let smoothYaw = 0;
  let smoothRoll = 0;
  let keyboardLatched = false;

  function follow(current, target, dt, rate) {
    const a = 1 - Math.exp(-rate * Math.max(0.001, dt));
    return current + (target - current) * a;
  }

  return {
    showTouchControlsIfNeeded,
    clearAllInputs,
    isTouchActive: () => touchEnabled,
    sample(dt = 1 / 60) {
      const gp = pollGamepad();
      const kbThrottle = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
      const kbSteer = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      const kbRoll = (keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0);

      let throttle = kbThrottle !== 0 ? kbThrottle : touchThrottle;
      let steer = kbSteer !== 0 ? kbSteer : touchSteer;
      let airPitch = kbThrottle !== 0 ? kbThrottle : touchAirPitch;
      let airYaw = 0;
      let airYawOverride = false;
      let airRoll = kbRoll;

      if (gp) {
        if (Math.abs(gp.throttle) > Math.abs(throttle)) throttle = gp.throttle;
        if (Math.abs(gp.steer) > Math.abs(steer)) steer = gp.steer;
        if (Math.abs(gp.airPitch) > Math.abs(airPitch)) airPitch = gp.airPitch;
        if (gp.rightStickActive) {
          airPitch = gp.rightStickPitch;
          airYaw = gp.airYaw;
          airYawOverride = true;
        }
      }

      const jumpDown = keys.has('Space') || mouseBtns.has(0) || touchButtons.jump || !!(gp?.jump);
      const boostDown = keys.has('KeyJ') || keys.has('KeyB') || mouseBtns.has(2) || touchButtons.boost || !!(gp?.boost);
      const driftDown = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyK') || touchButtons.drift || !!(gp?.drift);
      const itemDown = keys.has('KeyF') || keys.has('Enter') || mouseBtns.has(1) || touchButtons.item || !!(gp?.item);
      const ballCamDown = keys.has('Tab') || keys.has('KeyC') || !!(gp?.ballCam);
      const pauseDown = keys.has('KeyP') || (keys.has('Escape') && !isGamepadBoostHeld()) || !!(gp?.pause);
      const resetDown = keys.has('KeyR');
      const muteDown = keys.has('KeyM');

      const jumpPressed = jumpDown && !prevJumpDown;
      const ballCamPressed = ballCamDown && !prevBallCamDown;
      const itemPressed = itemDown && !prevItemDown;
      const pausePressed = pauseDown && !prevPauseDown;
      const resetPressed = resetDown && !prevResetDown;
      const mutePressed = muteDown && !prevMuteDown;

      prevJumpDown = jumpDown;
      prevBallCamDown = ballCamDown;
      prevItemDown = itemDown;
      prevPauseDown = pauseDown;
      prevResetDown = resetDown;
      prevMuteDown = muteDown;

      // Rocket League style: holding Drift (Shift/X) + Steer performs Air Roll in flight
      if (driftDown && airRoll === 0 && Math.abs(steer) > 0.1) {
        airRoll = steer;
      }

      const kbHeld = kbThrottle !== 0 || kbSteer !== 0 || kbRoll !== 0;
      const analogTouch = Math.abs(touchThrottle) > 0.02 || Math.abs(touchSteer) > 0.02 || Math.abs(touchAirPitch) > 0.02;
      if (kbHeld) keyboardLatched = true;
      if (keyboardLatched && !kbHeld && !gp && !analogTouch) keyboardLatched = false;

      if (keyboardLatched && !gp) {
        // Keyboard in Rocket League is instant. Car inertia, not input lag, makes driving feel smooth.
        smoothThrottle = Math.max(-1, Math.min(1, throttle));
        smoothSteer = Math.max(-1, Math.min(1, steer));
        smoothPitch = Math.max(-1, Math.min(1, airPitch));
        smoothYaw = Math.max(-1, Math.min(1, airYaw));
        smoothRoll = Math.max(-1, Math.min(1, airRoll));
      } else {
        const attack = 28;
        const release = 34;
        smoothThrottle = follow(smoothThrottle, Math.max(-1, Math.min(1, throttle)), dt, Math.abs(throttle) < Math.abs(smoothThrottle) ? release : attack);
        smoothSteer = follow(smoothSteer, Math.max(-1, Math.min(1, steer)), dt, Math.abs(steer) < Math.abs(smoothSteer) ? release : attack);
        smoothPitch = follow(smoothPitch, Math.max(-1, Math.min(1, airPitch)), dt, Math.abs(airPitch) < Math.abs(smoothPitch) ? release : attack);
        smoothYaw = follow(smoothYaw, Math.max(-1, Math.min(1, airYaw)), dt, Math.abs(airYaw) < Math.abs(smoothYaw) ? release : attack);
        smoothRoll = follow(smoothRoll, Math.max(-1, Math.min(1, airRoll)), dt, Math.abs(airRoll) < Math.abs(smoothRoll) ? release : attack);
      }

      return {
        throttle: smoothThrottle,
        steer: smoothSteer,
        airPitch: smoothPitch,
        airYaw: smoothYaw,
        airYawOverride,
        airRoll: smoothRoll,
        jumpHeld: jumpDown,
        jumpPressed,
        boost: boostDown,
        drift: driftDown,
        itemPressed,
        ballCamPressed,
        pausePressed,
        resetPressed,
        mutePressed,
      };
    },
  };
}
