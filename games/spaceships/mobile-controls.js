// Mobile controls — "Fly-stick + turret drag + ordnance thumb cluster"
// Virtual joystick fly (left thumb), drag-aim turret (right-half drag),
// FIRE / BOOST / MSL thumb buttons (right cluster), tap-to-target enemy,
// viewport/touch CSS + DPR cap, auto-pause overlay on hidden tab.

const STICK_RADIUS = 52;
const TAP_MAX_MS = 260;
const TAP_MAX_PX = 12;

function isTouchDevice() {
  return ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) ||
    window.matchMedia('(pointer: coarse)').matches;
}

function isEmbeddedOrBackground() {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('embed') === 'true' ||
      params.get('bg') === 'true' ||
      params.get('hud') === 'false' ||
      params.get('controls') === 'false' ||
      document.body?.classList.contains('is-embedded-sim') ||
      document.documentElement?.classList.contains('is-embedded-sim');
  } catch {
    return false;
  }
}

function injectTouchCSS() {
  if (document.getElementById('sj-touch-css')) return;
  const style = document.createElement('style');
  style.id = 'sj-touch-css';
  style.textContent = `
  #starfield { touch-action: none; -webkit-user-select: none; user-select: none; -webkit-tap-highlight-color: transparent; }
  html.sj-touch, html.sj-touch body { overscroll-behavior: none; position: fixed; width: 100%; height: 100%; overflow: hidden; }
  .sj-ui { position: fixed; z-index: 40; pointer-events: none; font-family: 'Orbitron', system-ui, sans-serif; }
  .sj-ui button { pointer-events: auto; touch-action: none; -webkit-user-select: none; user-select: none; }
  #sj-stick-zone { left: max(14px, env(safe-area-inset-left)); bottom: max(86px, env(safe-area-inset-bottom)); width: 132px; height: 132px; pointer-events: auto; touch-action: none; }
  #sj-stick-base { position: absolute; inset: 0; border-radius: 50%; border: 1px solid rgba(6,182,212,.45); background: radial-gradient(circle, rgba(6,182,212,.10), rgba(10,5,25,.55)); box-shadow: 0 0 18px rgba(6,182,212,.25); }
  #sj-stick-knob { position: absolute; left: 50%; top: 50%; width: 56px; height: 56px; margin: -28px 0 0 -28px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, rgba(6,182,212,.9), rgba(139,92,246,.75)); box-shadow: 0 0 14px rgba(6,182,212,.6); }
  #sj-ordnance { right: max(14px, env(safe-area-inset-right)); bottom: max(86px, env(safe-area-inset-bottom)); display: flex; align-items: flex-end; gap: 10px; pointer-events: auto; }
  #sj-utility { right: max(14px, env(safe-area-inset-right)); bottom: max(180px, env(safe-area-inset-bottom)); display: flex; gap: 8px; pointer-events: auto; }
  #sj-btn-land .surface-label, body.is-planet-surface #sj-btn-land .flight-label { display: none; }
  body.is-planet-surface #sj-btn-land .surface-label { display: inline; }
  html.sj-touch body.is-planet-surface #planet-surface-panel {
    top: max(8px, env(safe-area-inset-top)); bottom: auto;
    max-height: calc(100dvh - 232px); overflow-y: auto;
  }
  .sj-mini-btn { min-width: 44px; min-height: 44px; padding: 8px 12px; border-radius: 999px; border: 1px solid rgba(56,189,248,.55); background: rgba(10,5,25,.72); color: #e0f2fe; font-weight: 700; font-size: 11px; letter-spacing: 0.8px; backdrop-filter: blur(8px); }
  body.is-docked #sj-stick-zone, body.is-docked #sj-ordnance { opacity: 0.35; pointer-events: none; }
  body:not(.is-docked) #sj-stick-zone, body:not(.is-docked) #sj-ordnance { opacity: 1; pointer-events: auto; }
  .sj-btn { width: 64px; height: 64px; border-radius: 50%; border: 1px solid rgba(255,255,255,.25); color: #fff; font-weight: 800; font-size: 11px; letter-spacing: 1px; background: rgba(10,5,25,.6); backdrop-filter: blur(8px); }
  .sj-btn:active, .sj-btn.sj-held { transform: scale(.93); filter: brightness(1.35); }
  #sj-btn-fire { width: 84px; height: 84px; font-size: 13px; border-color: rgba(239,68,68,.7); background: radial-gradient(circle at 35% 30%, rgba(239,68,68,.85), rgba(120,20,20,.8)); box-shadow: 0 0 18px rgba(239,68,68,.5); }
  #sj-btn-boost { border-color: rgba(6,182,212,.7); box-shadow: 0 0 12px rgba(6,182,212,.4); }
  #sj-btn-msl { border-color: rgba(16,185,129,.7); box-shadow: 0 0 12px rgba(16,185,129,.4); }
  #sj-lock-toast { left: 50%; top: 76px; transform: translateX(-50%); color: #5ffaff; font-size: 12px; letter-spacing: 2px; text-shadow: 0 0 10px rgba(6,182,212,.8); opacity: 0; transition: opacity .25s; }
  #sj-motion-btn.sj-active { border-color: rgba(6,182,212,.9); background: rgba(6,182,212,.25); box-shadow: 0 0 12px rgba(6,182,212,.5); }
  body.sj-motion #sj-stick-zone { display: none; }
  #sj-motion-hint { left: 50%; bottom: max(86px, env(safe-area-inset-bottom)); transform: translateX(-50%); color: #a5f3fc; font-size: 11px; letter-spacing: 2px; text-shadow: 0 0 10px rgba(6,182,212,.8); display: none; white-space: nowrap; }
  body.sj-motion #sj-motion-hint { display: block; }
  #sj-flight { left: max(14px, env(safe-area-inset-left)); bottom: max(232px, env(safe-area-inset-bottom)); display: flex; gap: 8px; align-items: center; pointer-events: auto; }
  #sj-thr-read { color: #a5f3fc; font-size: 11px; min-width: 40px; text-align: center; text-shadow: 0 0 8px rgba(6,182,212,.8); }
  @media (max-width: 395px) { #sj-flight { bottom: max(196px, env(safe-area-inset-bottom)); gap: 6px; } }
  #sj-pause-veil { inset: 0; display: none; align-items: center; justify-content: center; background: rgba(5,3,10,.72); color: #fff; font-size: 14px; letter-spacing: 2px; pointer-events: auto; text-align: center; padding: 24px; }
  @media (max-width: 395px) {
    #sj-stick-zone { width: 104px; height: 104px; }
    #sj-ordnance { gap: 6px; }
    .sj-btn { width: 48px; height: 48px; font-size: 10px; }
    #sj-btn-fire { width: 60px; height: 60px; }
    #sj-utility { bottom: max(154px, env(safe-area-inset-bottom)); }
  }
  @media (pointer: coarse) {
    .legend-panel, .controls-panel { display: none !important; }
    .hud-overlay { padding: 12px !important; }
  }`;
  document.head.appendChild(style);
}

export class MobileControls {
  constructor(core) {
    this.core = core;
    this.enabled = false;
    this.stickId = null;
    this.stickCenter = { x: 0, y: 0 };
    this.turretId = null;
    this.turretLast = { x: 0, y: 0 };
    this.tapStart = null;
    this.raycaster = null;
    this.elements = {};
    this.canvasListeners = new AbortController();
    // Move-the-phone steering: compass-spin yaws the ship, tilt pitches it.
    this.motionMode = false;
    this.motionCal = null;
    this.motionSmooth = { x: 0, y: 0 };
    this._onDeviceOrientation = (e) => this.onDeviceOrientation(e);
  }

  init() {
    // DPR cap: keep phones at <=1.5 to hold 60fps; desktop keeps <=2.
    this.applyDprCap();
    if (!isTouchDevice() || isEmbeddedOrBackground()) return false;
    this.enabled = true;
    document.documentElement.classList.add('sj-touch');
    injectTouchCSS();
    this.buildUI();
    this.bindStick();
    this.bindOrdnance();
    this.bindTurretDragAndTap();
    this.bindAutoPause();
    this.bindFlight();
    this.bindMotionToggle();
    // Ensure core touch state exists even on older saves.
    this.core.touch = this.core.touch || { stickX: 0, stickY: 0, fire: false, boost: false, turretYaw: 0, turretPitch: 0, lockedTarget: null, missileCooldown: 0 };
    this.core.touch.active = true;
    this.core.touch.motionMode = false;
    this.core.touch.brake = false;
    return true;
  }

  applyDprCap() {
    try {
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      const cap = coarse ? 1.5 : 2;
      if (this.core?.renderer) {
        this.core.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
      }
      this.dprCap = cap;
    } catch { /* ignore */ }
  }

  buildUI() {
    const mk = (tag, id, cls, parent = document.body) => {
      const el = document.createElement(tag);
      if (id) el.id = id;
      if (cls) el.className = cls;
      parent.appendChild(el);
      return el;
    };
    const stickZone = mk('div', 'sj-stick-zone', 'sj-ui');
    const base = mk('div', 'sj-stick-base', '', stickZone);
    const knob = mk('div', 'sj-stick-knob', '', stickZone);
    const ord = mk('div', 'sj-ordnance', 'sj-ui');
    const boost = mk('button', 'sj-btn-boost', 'sj-btn', ord);
    boost.textContent = 'BOOST';
    const msl = mk('button', 'sj-btn-msl', 'sj-btn', ord);
    msl.textContent = 'MSL';
    const fire = mk('button', 'sj-btn-fire', 'sj-btn', ord);
    fire.textContent = 'FIRE';

    const util = mk('div', 'sj-utility', 'sj-ui');
    const mapBtn = mk('button', 'sj-btn-map', 'sj-mini-btn', util);
    mapBtn.textContent = '🗺️ MAP';
    const landBtn = mk('button', 'sj-btn-land', 'sj-mini-btn', util);
    landBtn.innerHTML = '<span class="flight-label">🪐 LAND/DOCK</span><span class="surface-label">🚀 TAKE OFF</span>';
    const lockBtn = mk('button', 'sj-btn-lock', 'sj-mini-btn', util);
    lockBtn.textContent = 'LOCK';
    lockBtn.addEventListener('click', () => {
      const core = window.spaceGameCore || window.game?.core;
      core?.cycleTarget?.();
    });
    const motionBtn = mk('button', 'sj-motion-btn', 'sj-mini-btn', util);
    motionBtn.textContent = '📱 TILT';
    const recenterBtn = mk('button', 'sj-recenter-btn', 'sj-mini-btn', util);
    recenterBtn.textContent = '◎';

    const toast = mk('div', 'sj-lock-toast', 'sj-ui');
    const veil = mk('div', 'sj-pause-veil', 'sj-ui');
    veil.textContent = '⏸ PAUSED — tap to resume';
    const motionHint = mk('div', 'sj-motion-hint', 'sj-ui');
    motionHint.textContent = 'SPIN BODY TO STEER · TILT TO PITCH';

    const flight = mk('div', 'sj-flight', 'sj-ui');
    const thrDown = mk('button', 'sj-thr-down', 'sj-mini-btn', flight);
    thrDown.textContent = '−THR';
    const thrRead = mk('span', 'sj-thr-read', '', flight);
    thrRead.textContent = '65%';
    const thrUp = mk('button', 'sj-thr-up', 'sj-mini-btn', flight);
    thrUp.textContent = 'THR+';
    const brkBtn = mk('button', 'sj-btn-brk', 'sj-mini-btn', flight);
    brkBtn.textContent = 'BRK';
    const camBtn = mk('button', 'sj-btn-cam', 'sj-mini-btn', flight);
    camBtn.textContent = 'CAM';
    const pauseBtn = mk('button', 'sj-btn-pause', 'sj-mini-btn', flight);
    pauseBtn.textContent = '⏸';
    const hudBtn = mk('button', 'sj-btn-hud', 'sj-mini-btn', flight);
    hudBtn.textContent = '👁';
    this.elements = { stickZone, base, knob, ord, boost, msl, fire, util, mapBtn, landBtn, motionBtn, recenterBtn, toast, veil, motionHint, flight, thrDown, thrRead, thrUp, brkBtn, camBtn, pauseBtn, hudBtn };
  }

  setKnob(dx, dy) {
    const len = Math.hypot(dx, dy) || 1;
    const cl = Math.min(len, STICK_RADIUS) / len;
    this.elements.knob.style.transform = `translate(${dx * cl}px, ${dy * cl}px)`;
  }

  bindStick() {
    const { stickZone } = this.elements;
    const core = this.core;
    const start = (e) => {
      if (this.motionMode) return;
      const t = e.changedTouches ? e.changedTouches[0] : e;
      if (this.stickId !== null) return;
      this.stickId = t.identifier ?? 'mouse';
      const r = stickZone.getBoundingClientRect();
      this.stickCenter = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      e.preventDefault();
    };
    const move = (e) => {
      const touches = Array.from(e.changedTouches);
      for (const t of touches) {
        if ((t.identifier ?? 'mouse') !== this.stickId) continue;
        const dx = t.clientX - this.stickCenter.x;
        const dy = t.clientY - this.stickCenter.y;
        const nx = Math.max(-1, Math.min(1, dx / STICK_RADIUS));
        const ny = Math.max(-1, Math.min(1, dy / STICK_RADIUS));
        core.touch.stickX = nx;
        core.touch.stickY = ny;
        this.setKnob(dx, dy);
        e.preventDefault();
      }
    };
    const end = (e) => {
      const touches = Array.from(e.changedTouches);
      for (const t of touches) {
        if ((t.identifier ?? 'mouse') !== this.stickId) continue;
        this.stickId = null;
        core.touch.stickX = 0;
        core.touch.stickY = 0;
        this.setKnob(0, 0);
      }
    };
    stickZone.addEventListener('touchstart', start, { passive: false });
    stickZone.addEventListener('touchmove', move, { passive: false });
    stickZone.addEventListener('touchend', end);
    stickZone.addEventListener('touchcancel', end);
  }

  holdButton(el, on, off) {
    let heldPointer = null;
    const release = () => {
      if (heldPointer === null) return;
      const pointerId = heldPointer;
      heldPointer = null;
      if (el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId);
      el.classList.remove('sj-held');
      off();
    };
    el.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || heldPointer !== null) return;
      heldPointer = event.pointerId;
      el.setPointerCapture(heldPointer);
      el.classList.add('sj-held');
      on();
      event.preventDefault();
    });
    el.addEventListener('lostpointercapture', (event) => {
      if (event.pointerId === heldPointer) release();
    });
    window.addEventListener('blur', release, { signal: this.canvasListeners.signal });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) release();
    }, { signal: this.canvasListeners.signal });
  }

  bindOrdnance() {
    const { fire, boost, msl, mapBtn, landBtn } = this.elements;
    const core = this.core;
    this.holdButton(
      fire,
      () => {
        if (core.planetSurface?.active) core.planetSurface.triggerJumpJet();
        else core.touch.fire = true;
      },
      () => { core.touch.fire = false; }
    );
    this.holdButton(boost, () => { core.touch.boost = true; }, () => { core.touch.boost = false; });

    const fireMslOrInteract = (e) => {
      if (e.cancelable) e.preventDefault();
      if (core.planetSurface?.active) core.interactPlanetSite();
      else core.fireMissile(core.ships[0], core.touch.lockedTarget);
    };
    msl.addEventListener('touchstart', fireMslOrInteract, { passive: false });
    msl.addEventListener('mousedown', fireMslOrInteract);

    mapBtn?.addEventListener('click', () => core.tacticalHud?.openStarMap());
    landBtn?.addEventListener('click', () => core.handleLandOrDockAction());
  }

  bindTurretDragAndTap() {
    const canvas = document.getElementById('starfield');
    if (!canvas || !window.THREE) return;
    this.raycaster = new window.THREE.Raycaster();
    canvas.style.touchAction = 'none';
    canvas.addEventListener('touchstart', (e) => {
      for (const t of Array.from(e.changedTouches)) {
        // Right-half touches aim the turret; left-half belongs to the fly-stick.
        if (t.clientX < window.innerWidth * 0.4) continue;
        if (this.turretId === null) {
          this.turretId = t.identifier;
          this.turretLast = { x: t.clientX, y: t.clientY };
          this.tapStart = { x: t.clientX, y: t.clientY, time: performance.now(), id: t.identifier };
        }
      }
    }, { passive: true, signal: this.canvasListeners.signal });
    canvas.addEventListener('touchmove', (e) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier !== this.turretId) continue;
        const dx = t.clientX - this.turretLast.x;
        const dy = t.clientY - this.turretLast.y;
        this.turretLast = { x: t.clientX, y: t.clientY };
        const c = this.core;
        // Drag right => yaw turret right; drag up => elevate.
        c.touch.turretYaw = window.THREE.MathUtils.clamp((c.touch.turretYaw || 0) - dx * 0.005, -1.2, 1.2);
        c.touch.turretPitch = window.THREE.MathUtils.clamp((c.touch.turretPitch || 0) - dy * 0.004, -0.45, 0.55);
        if (this.tapStart && Math.hypot(t.clientX - this.tapStart.x, t.clientY - this.tapStart.y) > TAP_MAX_PX) this.tapStart = null;
        e.preventDefault();
      }
    }, { passive: false, signal: this.canvasListeners.signal });
    const touchEnd = (e) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier !== this.turretId) continue;
        this.turretId = null;
        if (e.type === 'touchend' && this.tapStart && performance.now() - this.tapStart.time < TAP_MAX_MS) {
          this.tapToTarget(t.clientX, t.clientY);
        }
        this.tapStart = null;
      }
    };
    canvas.addEventListener('touchend', touchEnd, { signal: this.canvasListeners.signal });
    canvas.addEventListener('touchcancel', touchEnd, { signal: this.canvasListeners.signal });
  }

  tapToTarget(cx, cy) {
    const core = this.core;
    if (!core.camera || !this.raycaster) return;
    const ndc = new window.THREE.Vector2((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, core.camera);
    // Generous threshold so taps hit small distant ships.
    this.raycaster.params.Points = { threshold: 30 };
    const meshes = core.aliens.map((a) => a.mesh);
    const hits = this.raycaster.intersectObjects(meshes, true);
    if (!hits.length) return;
    let obj = hits[0].object;
    while (obj && !obj.userData.isShipRoot && obj.parent) obj = obj.parent;
    const alien = core.aliens.find((a) => a.mesh === obj) ||
      core.aliens.reduce((best, a) => (!best || a.pos.distanceToSquared(core.ships[0].pos) < best.pos.distanceToSquared(core.ships[0].pos)) ? a : best, null);
    if (alien && core.ships[0].pos.distanceToSquared(alien.pos) < 900 * 900) {
      core.setLockedTarget(alien);
      const toast = this.elements.toast;
      toast.textContent = `◉ LOCK ${alien.id.toUpperCase()}`;
      toast.style.opacity = '1';
      clearTimeout(this._toastT);
      this._toastT = setTimeout(() => { toast.style.opacity = '0'; }, 1200);
    }
  }

  bindFlight() {
    const { thrDown, thrUp, thrRead, brkBtn, camBtn, pauseBtn, hudBtn } = this.elements;
    const core = this.core;
    const showThr = () => {
      if (thrRead) thrRead.textContent = `${Math.round((core.flightDynamics?.throttle ?? 0.65) * 100)}%`;
    };
    showThr();
    // Hold-to-repeat throttle steppers.
    for (const [btn, d] of [[thrDown, -0.1], [thrUp, 0.1]]) {
      if (!btn) continue;
      const step = () => {
        const fd = core.flightDynamics;
        if (!fd) return;
        fd.throttle = Math.min(1, Math.max(0.05, fd.throttle + d));
        showThr();
      };
      let iv = null;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        step();
        this._thrIv = iv = setInterval(step, 130);
      });
      const stop = () => { if (iv) { clearInterval(iv); if (this._thrIv === iv) this._thrIv = null; iv = null; } };
      btn.addEventListener('pointerup', stop);
      btn.addEventListener('pointercancel', stop);
      btn.addEventListener('lostpointercapture', stop);
      window.addEventListener('blur', stop, { signal: this.canvasListeners.signal });
    }
    if (brkBtn) this.holdButton(brkBtn, () => { core.touch.brake = true; }, () => { core.touch.brake = false; });
    camBtn?.addEventListener('click', () => {
      const cd = core.cameraDirector;
      if (!cd) return;
      cd.setMode(cd.mode === 'cockpit' ? 'chase' : 'cockpit', true);
    });
    pauseBtn?.addEventListener('click', () => {
      if (core.state?.running) {
        core.stop();
        core.manuallyPaused = true;
        try { core.onAutoPause?.(true); } catch {}
      } else {
        core.start();
        try { core.onAutoPause?.(false); } catch {}
      }
    });
    hudBtn?.addEventListener('click', () => core.toggleHudMinimal?.());
  }

  bindMotionToggle() {
    const { motionBtn, recenterBtn } = this.elements;
    motionBtn?.addEventListener('click', () => this.setMotionMode(!this.motionMode));
    recenterBtn?.addEventListener('click', () => {
      if (this.motionMode) {
        this.recenterMotion();
        this.showMotionToast('◎ CENTERED');
      } else {
        this.showMotionToast('ENABLE 📱 TILT FIRST');
      }
    });
  }

  showMotionToast(text) {
    const toast = this.elements.toast;
    if (!toast) return;
    toast.textContent = text;
    toast.style.opacity = '1';
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => { toast.style.opacity = '0'; }, 1400);
  }

  recenterMotion() {
    this.motionCal = null;
    this.motionSmooth = { x: 0, y: 0 };
    if (this.core?.touch) {
      this.core.touch.stickX = 0;
      this.core.touch.stickY = 0;
    }
  }

  async setMotionMode(on) {
    if (on === this.motionMode) return;
    if (on) {
      if (!('DeviceOrientationEvent' in window)) {
        this.showMotionToast('NO MOTION SENSORS');
        return;
      }
      try {
        // iOS requires an explicit user-gesture permission grant for motion data.
        const req = window.DeviceOrientationEvent?.requestPermission;
        if (typeof req === 'function') {
          const res = await window.DeviceOrientationEvent.requestPermission();
          if (res !== 'granted') {
            this.showMotionToast('MOTION BLOCKED');
            return;
          }
        }
      } catch {
        this.showMotionToast('MOTION BLOCKED');
        return;
      }
      this.motionMode = true;
      this.recenterMotion();
      this.core.touch.motionMode = true;
      window.addEventListener('deviceorientation', this._onDeviceOrientation);
      document.body.classList.add('sj-motion');
      this.elements.motionBtn?.classList.add('sj-active');
      if (this.elements.motionBtn) this.elements.motionBtn.textContent = '🎮 STICK';
      this.showMotionToast('📱 TILT STEERING — SPIN TO STEER');
    } else {
      this.motionMode = false;
      window.removeEventListener('deviceorientation', this._onDeviceOrientation);
      document.body.classList.remove('sj-motion');
      this.elements.motionBtn?.classList.remove('sj-active');
      if (this.elements.motionBtn) this.elements.motionBtn.textContent = '📱 TILT';
      if (this.core?.touch) {
        this.core.touch.motionMode = false;
        this.core.touch.stickX = 0;
        this.core.touch.stickY = 0;
      }
    }
  }

  calibrateMotion(a, b, g) {
    this.motionCal = { a: a ?? 0, b: b ?? 0, g: g ?? 0 };
  }

  onDeviceOrientation(e) {
    if (!this.motionMode || !this.core?.touch) return;
    const a = e.alpha, b = e.beta, g = e.gamma;
    if (a == null && b == null && g == null) return;
    if (!this.motionCal) this.calibrateMotion(a, b, g);
    const cal = this.motionCal;
    // Shortest-path compass delta so spinning past north stays smooth.
    const dA = (((a ?? cal.a) - cal.a + 540) % 360) - 180;
    const dB = (b ?? cal.b) - cal.b;
    const dG = (g ?? cal.g) - cal.g;
    // Compass spin yaws (turn body right => steer right, like the stick);
    // forward/back phone tilt pitches (like pushing the stick).
    // Devices without a compass fall back to sideways tilt for steering.
    const targetX = a != null ? dA / 45 : dG / 35;
    const targetY = dB / 35;
    const cl = (v) => Math.max(-1, Math.min(1, v));
    const k = 0.35;
    this.motionSmooth.x += (cl(targetX) - this.motionSmooth.x) * k;
    this.motionSmooth.y += (cl(targetY) - this.motionSmooth.y) * k;
    this.core.touch.stickX = this.motionSmooth.x;
    this.core.touch.stickY = this.motionSmooth.y;
  }

  bindAutoPause() {
    const veil = this.elements.toast && this.elements['veil'] ? this.elements['veil'] : this.elements.veil;
    const show = () => { if (veil) veil.style.display = 'flex'; };
    const hide = () => { if (veil) veil.style.display = 'none'; };
    // Core already stops the loop on hidden; the veil makes it explicit + tappable.
    this.core.onAutoPause = (paused) => (paused ? show() : hide());
    const resetGestures = () => {
      this.stickId = this.turretId = this.tapStart = null;
      this.core.touch.stickX = this.core.touch.stickY = 0;
      this.setKnob(0, 0);
    };
    window.addEventListener('blur', resetGestures, { signal: this.canvasListeners.signal });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) resetGestures();
    }, { signal: this.canvasListeners.signal });
    if (veil) {
      veil.addEventListener('touchstart', (e) => { this.core.start(); hide(); e.preventDefault(); }, { passive: false });
      veil.addEventListener('mousedown', () => { this.core.start(); hide(); });
    }
  }

  destroy() {
    this.canvasListeners.abort();
    if (this._thrIv) { clearInterval(this._thrIv); this._thrIv = null; }
    window.removeEventListener('deviceorientation', this._onDeviceOrientation);
    document.body.classList.remove('sj-motion');
    this.motionMode = false;
    clearTimeout(this._toastT);
    this.core.onAutoPause = null;
    for (const el of Object.values(this.elements)) el?.remove?.();
    this.elements = {};
    document.documentElement.classList.remove('sj-touch');
    document.getElementById('sj-touch-css')?.remove();
  }
}
