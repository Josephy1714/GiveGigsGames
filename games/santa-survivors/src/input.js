/** Keyboard + touch + gamepad input for Santa Survivors. */

export function createInput(dom = {}) {
  const keys = new Set();
  const look = { dx: 0, dy: 0 };
  const touch = { x: 0, y: 0, active: false, jump: false, slide: false, dash: false };
  const canvas = dom.canvas;
  let lookEnabled = false;
  let swipe = null;

  function onKey(e, down) {
    const k = e.code;
    if (down) keys.add(k);
    else keys.delete(k);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault();
  }

  window.addEventListener('keydown', (e) => onKey(e, true));
  window.addEventListener('keyup', (e) => onKey(e, false));

  if (canvas) {
    window.addEventListener('mousemove', (e) => {
      if (!lookEnabled || e.sourceCapabilities?.firesTouchEvents) return;
      if (document.pointerLockElement !== canvas && e.target !== canvas) return;
      look.dx += e.movementX;
      look.dy += e.movementY;
    });

    canvas.addEventListener('pointerdown', async (e) => {
      if (!lookEnabled) return;
      if (e.pointerType === 'mouse') {
        if (e.button === 0 && document.pointerLockElement !== canvas) {
          try {
            await canvas.requestPointerLock?.();
          } catch {
            // Unlocked mouse look stays available if the browser declines capture.
          }
        }
        return;
      }
      if (swipe) return;
      swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!lookEnabled || swipe?.id !== e.pointerId) return;
      look.dx += (e.clientX - swipe.x) * 1.8;
      look.dy += (e.clientY - swipe.y) * 1.8;
      swipe.x = e.clientX;
      swipe.y = e.clientY;
    });

    const endSwipe = (e) => {
      if (swipe?.id === e.pointerId) swipe = null;
    };
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      canvas.addEventListener(event, endSwipe);
    }
  }

  // Touch stick
  const stick = dom.moveStick;
  const stickKnob = dom.moveKnob;
  let stickPointerId = null;
  if (stick) {
    const setFromPointer = (ev) => {
      const rect = stick.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = (ev.clientX - cx) / (rect.width * 0.45);
      let dy = (ev.clientY - cy) / (rect.height * 0.45);
      const mag = Math.hypot(dx, dy) || 1;
      if (mag > 1) { dx /= mag; dy /= mag; }
      touch.x = dx;
      touch.y = -dy;
      touch.active = true;
      if (stickKnob) {
        // Screen Y already increases downward; movement Y is inverted above.
        stickKnob.style.transform = `translate(${dx * 28}px, ${dy * 28}px)`;
      }
    };
    const clearStick = () => {
      stickPointerId = null;
      touch.x = 0; touch.y = 0; touch.active = false;
      if (stickKnob) stickKnob.style.transform = 'translate(0,0)';
    };
    stick.addEventListener('pointerdown', (e) => {
      if (stickPointerId !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      stickPointerId = e.pointerId;
      stick.setPointerCapture(e.pointerId);
      setFromPointer(e);
    });
    stick.addEventListener('pointermove', (e) => {
      if (e.pointerId !== stickPointerId) return;
      e.preventDefault();
      setFromPointer(e);
    });
    const endStick = (e) => {
      if (e.pointerId === stickPointerId) clearStick();
    };
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      stick.addEventListener(event, endStick);
    }
  }

  if (dom.jumpBtn) {
    const press = (v) => () => { touch.jump = v; };
    dom.jumpBtn.addEventListener('touchstart', (e) => { e.preventDefault(); touch.jump = true; }, { passive: false });
    dom.jumpBtn.addEventListener('touchend', press(false));
    dom.jumpBtn.addEventListener('mousedown', press(true));
    dom.jumpBtn.addEventListener('mouseup', press(false));
  }
  if (dom.slideBtn) {
    const press = (v) => () => { touch.slide = v; };
    dom.slideBtn.addEventListener('touchstart', (e) => { e.preventDefault(); touch.slide = true; }, { passive: false });
    dom.slideBtn.addEventListener('touchend', press(false));
    dom.slideBtn.addEventListener('mousedown', press(true));
    dom.slideBtn.addEventListener('mouseup', press(false));
  }
  if (dom.dashBtn) {
    dom.dashBtn.addEventListener('touchstart', (e) => { e.preventDefault(); touch.dash = true; }, { passive: false });
    dom.dashBtn.addEventListener('touchend', () => { touch.dash = false; });
    dom.dashBtn.addEventListener('mousedown', () => { touch.dash = true; });
    dom.dashBtn.addEventListener('mouseup', () => { touch.dash = false; });
  }

  function readGamepad() {
    const pads = navigator.getGamepads?.() || [];
    for (const p of pads) {
      if (!p) continue;
      return {
        x: Math.abs(p.axes[0]) > 0.18 ? p.axes[0] : 0,
        y: Math.abs(p.axes[1]) > 0.18 ? -p.axes[1] : 0,
        jump: p.buttons[0]?.pressed,
        slide: p.buttons[1]?.pressed || p.buttons[6]?.pressed,
        sprint: p.buttons[10]?.pressed || p.buttons[7]?.pressed,
        dash: p.buttons[2]?.pressed || p.buttons[5]?.pressed || p.buttons[7]?.pressed,
        lookX: Math.abs(p.axes[2]) > 0.12 ? p.axes[2] : 0,
        lookY: Math.abs(p.axes[3]) > 0.12 ? p.axes[3] : 0,
      };
    }
    return null;
  }

  function sample() {
    const gp = readGamepad();
    let x = 0;
    let y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y -= 1;
    if (touch.active) {
      x += touch.x;
      y += touch.y;
    }
    if (gp) {
      x += gp.x;
      y += gp.y;
      look.dx += gp.lookX * 10;
      look.dy += gp.lookY * 8;
    }

    // MegaBonk/Doom-style: do NOT normalize diagonals — diagonals are faster
    // Hold Q/C to slide; Shift = sprint + dash; E/F also dash
    const jump = keys.has('Space') || touch.jump || !!gp?.jump;
    const slide = keys.has('KeyQ') || keys.has('KeyC') || touch.slide || !!gp?.slide;
    const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight') || !!gp?.sprint;
    const dash = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyE') || keys.has('KeyF') || !!gp?.dash || !!touch.dash;
    const pause = keys.has('Escape') || keys.has('KeyP');

    const out = {
      x: Math.max(-1.35, Math.min(1.35, x)),
      y: Math.max(-1.35, Math.min(1.35, y)),
      jump,
      slide,
      sprint,
      dash,
      pause,
      lookX: look.dx,
      lookY: look.dy,
    };
    look.dx = 0;
    look.dy = 0;
    touch.jump = false;
    touch.dash = false;
    return out;
  }

  return {
    sample,
    setLookEnabled(enabled) {
      lookEnabled = enabled;
      if (enabled) return;
      if (canvas && document.pointerLockElement === canvas) document.exitPointerLock();
      if (swipe && canvas.hasPointerCapture(swipe.id)) canvas.releasePointerCapture(swipe.id);
      swipe = null;
      look.dx = 0;
      look.dy = 0;
    },
    isDown: (code) => keys.has(code),
  };
}
