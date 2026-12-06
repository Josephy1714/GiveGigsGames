/* battlesharks2-mobile.js — v2-native touch layer for BattleSharks 2 ONLY.
 *
 * Vanilla IIFE. NEVER touches the parity-locked battlesharks2/ bundle sources;
 * it is injected by reference into the generated runtime bundle by
 * scripts/sync-game-bundles.mjs (existsSync-guarded) AND wired directly by
 * battlesharks2/index.html via <script src="../battlesharks2-mobile.js">.
 *
 * Activation: touch/coarse pointers or small viewport only. Tears itself down
 * on desktop resize (fine pointer + no touch + wide viewport).
 *
 * Control map (mobile) — "Joystick swim + BITE/DASH/EVO fin buttons":
 *   Left thumb  -> virtual joystick: steers the shark by driving the game's
 *                  OWN mouse-target path (window.BS2MobileHooks.aimAt when the
 *                  bundle exposes it, else real mousemove MouseEvents on
 *                  #gameCanvas, which the bundle's setupInputListeners maps
 *                  into mouse.x/mouse.y). No blind synthetic keys for swim.
 *   BITE fin    -> chomp/lunge + fire: hooks.bite() when present, else real
 *                  mousedown/mouseup (button 0) on #gameCanvas, the same
 *                  path as left-click. Hold repeats the shot on an interval.
 *   DASH fin    -> hooks.dash() when present, else real Space keydown on
 *                  window (bundle's own keydown path calls triggerDash;
 *                  requires Jet Engine, enforced in-bundle).
 *   EVO fin     -> real DOM clicks on #btnOpenLab / #btnResumeFromLab, so the
 *                  pause + overlay state machine stays consistent. Never calls
 *                  window.buyUpgrade directly (buyUpgrade-safe).
 *   GYRO toggle -> optional tilt-to-swim via deviceorientation (same aim path
 *                  as the stick; off by default, iOS permission on tap).
 *   Canvas tap  -> tap-to-devour: aim + bite at the tapped prey.
 */
(function () {
  "use strict";
  try {
    if (window.__bs2Mobile) return; // idempotent: never double-inject

    var MOBILE_MAX_WIDTH = 820;
    var FIRE_REPEAT_MS = 170;
    var STICK_REPEAT_MS = 60;
    var DOUBLE_TAP_MS = 300;
    var MIN_TARGET_PX = 48;

    function isMobileContext() {
      try {
        if (navigator && navigator.maxTouchPoints > 0) return true;
        if ("ontouchstart" in window) return true;
        if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) return true;
        if (window.innerWidth <= MOBILE_MAX_WIDTH) return true;
      } catch (e) { /* conservative: stay off */ }
      return false;
    }

    var canvas = null;
    var root = null;
    var styleEl = null;
    var coarseMq = null;
    var onCoarseChange = null;
    var onResize = null;
    var canvasTouchMoveBlock = null;
    var canvasGestureBlock = null;
    var canvasTapStart = null;
    var canvasTapEnd = null;
    var labObserver = null;
    var stickTimer = null;
    var fireTimer = null;
    var lastTapAt = 0;
    var sustainedFire = false;
    var destroyed = false;
    var gyroOn = false;
    var gyroBase = null;
    var gyroHandler = null;

    function hooks() {
      try { return window.BS2MobileHooks || null; } catch (e) { return null; }
    }

    function fireOnce() {
      try {
        var h = hooks();
        if (h && h.bite) { h.bite(); return; }
        if (!canvas) return;
        var opts = { bubbles: true, cancelable: true, button: 0, buttons: 1 };
        canvas.dispatchEvent(new MouseEvent("mousedown", opts));
        canvas.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true, button: 0 }));
      } catch (e) { /* game absent; ignore */ }
    }

    function startFireRepeat() {
      try {
        if (fireTimer) return;
        fireOnce();
        fireTimer = setInterval(fireOnce, FIRE_REPEAT_MS);
      } catch (e) { /* ignore */ }
    }

    function stopFireRepeat() {
      try {
        if (fireTimer) { clearInterval(fireTimer); fireTimer = null; }
      } catch (e) { /* ignore */ }
    }

    function dashOnce() {
      try {
        var h = hooks();
        if (h && h.dash) { h.dash(); return; }
        // The bundle's own keydown path: ' ' + thruster owned -> triggerDash().
        window.dispatchEvent(new KeyboardEvent("keydown", { key: " ", code: "Space", bubbles: true, cancelable: true }));
        window.dispatchEvent(new KeyboardEvent("keyup", { key: " ", code: "Space", bubbles: true, cancelable: true }));
      } catch (e) { /* ignore */ }
    }

    function labToggle() {
      try {
        var h = hooks();
        var overlay = document.getElementById("rdLabOverlay");
        var open = overlay && !overlay.classList.contains("hidden");
        // Prefer the bundle hook (same toggleLab path), else real DOM clicks.
        if (h && h.lab) { h.lab(); return; }
        if (open) {
          var resume = document.getElementById("btnResumeFromLab");
          if (resume) { resume.click(); return; }
          var close = document.getElementById("btnCloseLab");
          if (close) { close.click(); return; }
        }
        var trigger = document.getElementById("btnOpenLab");
        if (trigger) trigger.click();
      } catch (e) { /* ignore */ }
    }

    // Drive the bundle's own mousemove handler: canvas-relative client coords
    // are scaled into mouse.x/mouse.y by game.js setupInputListeners.
    // Prefers window.BS2MobileHooks.aimAt (direct, no synthetic events).
    function aimAt(clientX, clientY) {
      try {
        var h = hooks();
        if (h && h.aimAt) { h.aimAt(clientX, clientY); return; }
        if (!canvas) return;
        canvas.dispatchEvent(new MouseEvent("mousemove", {
          bubbles: true, cancelable: true, clientX: clientX, clientY: clientY
        }));
      } catch (e) { /* ignore */ }
    }

    function aimFromStick(dx, dy) {
      try {
        if (!canvas) return;
        var rect = canvas.getBoundingClientRect();
        if (!rect || rect.width <= 0 || rect.height <= 0) return;
        var mag = Math.sqrt(dx * dx + dy * dy);
        if (mag < 0.12) return; // dead zone: hold current target
        var cx = rect.left + rect.width / 2 + dx * rect.width * 0.45;
        var cy = rect.top + rect.height / 2 + dy * rect.height * 0.45;
        aimAt(cx, cy);
      } catch (e) { /* ignore */ }
    }

    function injectCss() {
      try {
        if (document.getElementById("bs2-mobile-css")) return;
        styleEl = document.createElement("style");
        styleEl.id = "bs2-mobile-css";
        styleEl.textContent = [
          "#gameCanvas{touch-action:none!important}",
          "body.bs2-touch #rdLabOverlay{justify-content:flex-end!important;padding:0!important}",
          "body.bs2-touch #rdLabOverlay .lab-modal{width:100%!important;max-width:100%!important;",
          " max-height:88dvh!important;border-radius:20px 20px 0 0!important;",
          " border-left:none!important;border-right:none!important;border-bottom:none!important}",
          "body.bs2-touch #rdLabOverlay .lab-content{overscroll-behavior:contain!important;",
          " -webkit-overflow-scrolling:touch!important}",
          "#bs2-mobile-root{position:fixed!important;inset:auto 0 0 0!important;z-index:30!important;",
          " display:flex!important;justify-content:space-between!important;align-items:flex-end!important;",
          " padding:0 14px calc(12px + env(safe-area-inset-bottom,0px))!important;",
          " pointer-events:none!important}",
          "#bs2-mobile-root .bs2-cluster{pointer-events:none!important;display:flex!important;",
          " align-items:flex-end!important;gap:12px!important}",
          "#bs2-mobile-root .bs2-btn,#bs2-mobile-root .bs2-stick{pointer-events:auto!important;",
          " touch-action:none!important;-webkit-tap-highlight-color:transparent!important;",
          " -webkit-user-select:none!important;user-select:none!important}",
          "#bs2-mobile-root .bs2-btn{min-width:" + MIN_TARGET_PX + "px!important;",
          " min-height:" + MIN_TARGET_PX + "px!important;width:54px!important;height:54px!important;",
          " border-radius:50%!important;border:1.5px solid rgba(0,242,254,.48)!important;",
          " background:rgba(3,10,24,.45)!important;color:#e2e8f0!important;",
          " font-size:.56rem!important;font-weight:700!important;line-height:1.1!important;",
          " backdrop-filter:blur(5px)!important;display:flex!important;flex-direction:column!important;",
          " align-items:center!important;justify-content:center!important;gap:1px!important}",
          "#bs2-mobile-root .bs2-btn .bs2-ico{font-size:1.25rem!important;line-height:1!important}",
          "#bs2-mobile-root .bs2-btn .bs2-lbl{font-size:.54rem!important;letter-spacing:.05em!important}",
          "#bs2-mobile-root .bs2-btn:active{background:rgba(0,242,254,.35)!important}",
          "#bs2-mobile-root .bs2-btn.bs2-dash{margin-bottom:10px!important}",
          "#bs2-mobile-root .bs2-btn.bs2-fire{width:68px!important;height:68px!important;",
          " border-color:rgba(255,59,48,.65)!important;background:rgba(24,8,14,.48)!important}",
          "#bs2-mobile-root .bs2-stick{position:relative!important;width:104px!important;",
          " height:104px!important;border-radius:50%!important;",
          " border:1.5px solid rgba(0,242,254,.42)!important;background:rgba(3,10,24,.38)!important;",
          " backdrop-filter:blur(4px)!important}",
          "#bs2-mobile-root .bs2-knob{position:absolute!important;left:50%!important;top:50%!important;",
          " width:44px!important;height:44px!important;border-radius:50%!important;",
          " background:rgba(0,242,254,.34)!important;border:1.5px solid rgba(0,242,254,.72)!important;",
          " transform:translate(-50%,-50%)!important}"
        ].join("\n");
        document.head.appendChild(styleEl);
        document.body.classList.add("bs2-touch");
      } catch (e) { /* ignore */ }
    }

    function buildControls() {
      try {
        if (document.getElementById("bs2-mobile-root")) return;
        root = document.createElement("div");
        root.id = "bs2-mobile-root";
        root.setAttribute("aria-label", "BattleSharks 2 touch controls");

        var left = document.createElement("div");
        left.className = "bs2-cluster";
        var stick = document.createElement("div");
        stick.className = "bs2-stick";
        stick.setAttribute("role", "application");
        stick.setAttribute("aria-label", "Swim joystick");
        var knob = document.createElement("div");
        knob.className = "bs2-knob";
        stick.appendChild(knob);
        left.appendChild(stick);

        var right = document.createElement("div");
        right.className = "bs2-cluster";
        // Fin buttons: BITE (chomp/fire) · DASH (burst) · EVO (lab) · GYRO (tilt).
        function finButton(icon, label, cls, ariaLabel) {
          var b = document.createElement("button");
          b.type = "button"; b.className = "bs2-btn " + cls;
          var ico = document.createElement("span");
          ico.className = "bs2-ico"; ico.textContent = icon;
          var lbl = document.createElement("span");
          lbl.className = "bs2-lbl"; lbl.textContent = label;
          b.appendChild(ico); b.appendChild(lbl);
          b.setAttribute("aria-label", ariaLabel);
          return b;
        }
        var dashBtn = finButton("💨", "DASH", "bs2-dash", "Dash (needs Jet Engine)");
        var fireBtn = finButton("🦈", "BITE", "bs2-fire", "Bite: chomp and fire (hold for sustained fire)");
        right.appendChild(dashBtn);
        right.appendChild(fireBtn);

        root.appendChild(left);
        root.appendChild(right);
        document.body.appendChild(root);

        // --- joystick: left thumb -> game's own mouse-target path ---
        var stickId = null, sx = 0, sy = 0, svx = 0, svy = 0;
        function stickVec(ev) {
          try {
            var r = stick.getBoundingClientRect();
            var R = r.width / 2;
            var t = null;
            for (var i = 0; i < ev.changedTouches.length; i++) {
              if (ev.changedTouches[i].identifier === stickId) { t = ev.changedTouches[i]; break; }
            }
            if (!t) return null;
            var dx = (t.clientX - (r.left + R)) / R;
            var dy = (t.clientY - (r.top + R)) / R;
            var m = Math.sqrt(dx * dx + dy * dy);
            if (m > 1) { dx /= m; dy /= m; }
            return { dx: dx, dy: dy };
          } catch (e) { return null; }
        }
        function renderKnob(dx, dy) {
          try {
            var knobR = (knob.offsetWidth || 44) / 2;
            var R = stick.getBoundingClientRect().width / 2 - knobR;
            knob.style.transform = "translate(calc(-50% + " + (dx * R) + "px),calc(-50% + " + (dy * R) + "px))";
          } catch (e) { /* ignore */ }
        }
        stick.addEventListener("touchstart", function (ev) {
          try {
            ev.preventDefault();
            if (stickId !== null) return;
            var t = ev.changedTouches[0];
            stickId = t.identifier; sx = t.clientX; sy = t.clientY;
            var v = stickVec(ev);
            if (v) { svx = v.dx; svy = v.dy; renderKnob(svx, svy); aimFromStick(svx, svy); }
            if (!stickTimer) stickTimer = setInterval(function () {
              try { if (stickId !== null) aimFromStick(svx, svy); } catch (e) { /* ignore */ }
            }, STICK_REPEAT_MS);
          } catch (e) { /* ignore */ }
        }, { passive: false });
        stick.addEventListener("touchmove", function (ev) {
          try {
            ev.preventDefault();
            var v = stickVec(ev);
            if (v) { svx = v.dx; svy = v.dy; renderKnob(svx, svy); aimFromStick(svx, svy); }
          } catch (e) { /* ignore */ }
        }, { passive: false });
        function stickEnd(ev) {
          try {
            for (var i = 0; i < ev.changedTouches.length; i++) {
              if (ev.changedTouches[i].identifier === stickId) {
                stickId = null; svx = 0; svy = 0;
                knob.style.transform = "translate(-50%,-50%)";
                if (stickTimer) { clearInterval(stickTimer); stickTimer = null; }
              }
            }
          } catch (e) { /* ignore */ }
        }
        stick.addEventListener("touchend", stickEnd);
        stick.addEventListener("touchcancel", stickEnd);
        // Mouse fallback (desktop narrow-window testing): drag steers too.
        stick.addEventListener("mousedown", function (ev) {
          try {
            var r = stick.getBoundingClientRect();
            var R = r.width / 2;
            var dx = (ev.clientX - (r.left + R)) / R;
            var dy = (ev.clientY - (r.top + R)) / R;
            var m = Math.sqrt(dx * dx + dy * dy);
            if (m > 1) { dx /= m; dy /= m; }
            renderKnob(dx, dy); aimFromStick(dx, dy);
          } catch (e) { /* ignore */ }
        });

        // --- FIRE: hold = sustained fire via the canvas mousedown path ---
        fireBtn.addEventListener("touchstart", function (ev) {
          try { ev.preventDefault(); startFireRepeat(); } catch (e) { /* ignore */ }
        }, { passive: false });
        fireBtn.addEventListener("touchend", function () { try { stopFireRepeat(); } catch (e) { /* ignore */ } });
        fireBtn.addEventListener("touchcancel", function () { try { stopFireRepeat(); } catch (e) { /* ignore */ } });
        fireBtn.addEventListener("click", function (ev) {
          try { ev.preventDefault(); fireOnce(); } catch (e) { /* ignore */ }
        });

        // --- DASH: window Space keydown path (bundle gates on Jet Engine) ---
        dashBtn.addEventListener("touchstart", function (ev) {
          try { ev.preventDefault(); dashOnce(); } catch (e) { /* ignore */ }
        }, { passive: false });
        dashBtn.addEventListener("click", function (ev) {
          try { ev.preventDefault(); dashOnce(); } catch (e) { /* ignore */ }
        });

        // --- GYRO: optional tilt-to-swim (off by default), docked in Pause options ---
        var gyroBtn = null;
        var gyroWrap = null;
        function setGyro(on) {
          try {
            gyroOn = on;
            if (gyroBtn) {
              gyroBtn.setAttribute("aria-pressed", on ? "true" : "false");
              gyroBtn.textContent = on ? "📳 Gyro Tilt: ON" : "📳 Gyro Tilt: OFF";
            }
            if (!on) {
              if (gyroHandler) window.removeEventListener("deviceorientation", gyroHandler);
              gyroHandler = null; gyroBase = null;
              return;
            }
            if (typeof DeviceOrientationEvent !== "undefined" &&
                DeviceOrientationEvent.requestPermission) {
              DeviceOrientationEvent.requestPermission().catch(function () {});
            }
            gyroBase = null;
            if (!gyroHandler) {
              gyroHandler = function (ev) {
                try {
                  if (!gyroOn || stickId !== null) return; // stick wins
                  var beta = ev.beta, gamma = ev.gamma;
                  if (beta == null || gamma == null) return;
                  if (!gyroBase) gyroBase = { beta: beta, gamma: gamma };
                  var dx = (gamma - gyroBase.gamma) / 25;
                  var dy = (beta - gyroBase.beta) / 25;
                  var m = Math.sqrt(dx * dx + dy * dy);
                  if (m > 1) { dx /= m; dy /= m; }
                  if (m < 0.12) return; // dead zone
                  aimFromStick(dx, dy);
                } catch (e) { /* ignore */ }
              };
              window.addEventListener("deviceorientation", gyroHandler);
            }
          } catch (e) { /* ignore */ }
        }
        try {
          var pauseHost = document.getElementById("pauseOptionsHost");
          if (pauseHost && !document.getElementById("bs2GyroOption")) {
            gyroWrap = document.createElement("div");
            gyroWrap.id = "bs2GyroOption";
            gyroWrap.className = "bs2-gyro-option";
            gyroWrap.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;color:#cbd5e1";
            var gyroLbl = document.createElement("span");
            gyroLbl.textContent = "Tilt Controls";
            gyroBtn = document.createElement("button");
            gyroBtn.type = "button";
            gyroBtn.className = "bs2-gyro-chip";
            gyroBtn.textContent = "📳 Gyro Tilt: OFF";
            gyroBtn.setAttribute("aria-label", "Toggle gyro tilt-to-swim");
            gyroBtn.setAttribute("aria-pressed", "false");
            gyroBtn.addEventListener("click", function (ev) {
              try { ev.preventDefault(); setGyro(!gyroOn); } catch (e) { /* ignore */ }
            });
            gyroWrap.appendChild(gyroLbl);
            gyroWrap.appendChild(gyroBtn);
            pauseHost.appendChild(gyroWrap);
          }
        } catch (e) { /* ignore */ }

        // Hide touch controls whenever a full-screen overlay (start / pause /
        // game-over / lab / codex / field guide) is up; show when playing.
        try {
          var overlayIds = ["startScreen", "pauseScreen", "gameOverScreen", "rdLabOverlay"];
          var syncVisibility = function () {
            try {
              if (!root) return;
              for (var i = 0; i < overlayIds.length; i++) {
                var el = document.getElementById(overlayIds[i]);
                if (el && !el.classList.contains("hidden")) { root.style.display = "none"; return; }
              }
              var codex = document.getElementById("bs2-codex-panel");
              if (codex && codex.classList.contains("open")) { root.style.display = "none"; return; }
              var guide = document.getElementById("battlesharks2-dlc-guide");
              if (guide && !guide.classList.contains("hidden-dlc")) { root.style.display = "none"; return; }
              root.style.display = "";
            } catch (e) { /* ignore */ }
          };
          if (window.MutationObserver) {
            labObserver = new MutationObserver(syncVisibility);
            for (var k = 0; k < overlayIds.length; k++) {
              var node = document.getElementById(overlayIds[k]);
              if (node) labObserver.observe(node, { attributes: true, attributeFilter: ["class"] });
            }
            var codexNode = document.getElementById("bs2-codex-panel");
            if (codexNode) labObserver.observe(codexNode, { attributes: true, attributeFilter: ["class"] });
            var guideNode = document.getElementById("battlesharks2-dlc-guide");
            if (guideNode) labObserver.observe(guideNode, { attributes: true, attributeFilter: ["class"] });
          }
          syncVisibility();
        } catch (e) { /* overlay watch is best-effort */ }
      } catch (e) { /* ignore */ }
    }

    function bindCanvasGestures() {
      try {
        if (!canvas || canvasTouchMoveBlock) return;
        // Scroll/zoom lock scoped to the canvas ONLY: never touches document
        // or body, so page scroll outside the game keeps working.
        canvasTouchMoveBlock = function (ev) { try { ev.preventDefault(); } catch (e) { /* ignore */ } };
        canvas.addEventListener("touchmove", canvasTouchMoveBlock, { passive: false });
        canvasGestureBlock = function (ev) { try { ev.preventDefault(); } catch (e) { /* ignore */ } };
        canvas.addEventListener("gesturestart", canvasGestureBlock);
        // Tap-to-devour: every canvas tap re-aims the shark at the tapped
        // point (the bite itself fires through the bundle's own touchstart).
        // Double-tap-hold = sustained fire via the mousedown path.
        canvasTapStart = function (ev) {
          try {
            if (ev && ev.changedTouches && ev.changedTouches.length) {
              var t = ev.changedTouches[0];
              aimAt(t.clientX, t.clientY);
            }
            var now = Date.now();
            if (now - lastTapAt <= DOUBLE_TAP_MS) {
              sustainedFire = true;
              startFireRepeat();
            }
            lastTapAt = now;
          } catch (e) { /* ignore */ }
        };
        canvasTapEnd = function () {
          try {
            if (sustainedFire) { sustainedFire = false; stopFireRepeat(); }
          } catch (e) { /* ignore */ }
        };
        canvas.addEventListener("touchstart", canvasTapStart, { passive: true });
        canvas.addEventListener("touchend", canvasTapEnd);
        canvas.addEventListener("touchcancel", canvasTapEnd);
      } catch (e) { /* ignore */ }
    }

    function destroy() {
      try {
        if (destroyed) return;
        destroyed = true;
        stopFireRepeat();
        try {
          gyroOn = false; gyroBase = null;
          if (gyroHandler) { window.removeEventListener("deviceorientation", gyroHandler); gyroHandler = null; }
        } catch (e) { /* ignore */ }
        try { if (stickTimer) { clearInterval(stickTimer); stickTimer = null; } } catch (e) { /* ignore */ }
        try {
          if (canvas) {
            if (canvasTouchMoveBlock) canvas.removeEventListener("touchmove", canvasTouchMoveBlock);
            if (canvasGestureBlock) canvas.removeEventListener("gesturestart", canvasGestureBlock);
            if (canvasTapStart) canvas.removeEventListener("touchstart", canvasTapStart);
            if (canvasTapEnd) { canvas.removeEventListener("touchend", canvasTapEnd); canvas.removeEventListener("touchcancel", canvasTapEnd); }
          }
        } catch (e) { /* ignore */ }
        try { if (labObserver) { labObserver.disconnect(); labObserver = null; } } catch (e) { /* ignore */ }
        try { if (onResize) window.removeEventListener("resize", onResize); } catch (e) { /* ignore */ }
        try {
          if (coarseMq && onCoarseChange) {
            if (coarseMq.removeEventListener) coarseMq.removeEventListener("change", onCoarseChange);
            else if (coarseMq.removeListener) coarseMq.removeListener(onCoarseChange);
          }
        } catch (e) { /* ignore */ }
        try { if (root && root.parentNode) root.parentNode.removeChild(root); } catch (e) { /* ignore */ }
        try {
          var gOpt = document.getElementById("bs2GyroOption");
          if (gOpt && gOpt.parentNode) gOpt.parentNode.removeChild(gOpt);
        } catch (e) { /* ignore */ }
        try { if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl); } catch (e) { /* ignore */ }
        try {
          var css = document.getElementById("bs2-mobile-css");
          if (css && css.parentNode) css.parentNode.removeChild(css);
        } catch (e) { /* ignore */ }
        try { document.body.classList.remove("bs2-touch"); } catch (e) { /* ignore */ }
        try { delete window.__bs2Mobile; } catch (e) { window.__bs2Mobile = undefined; }
      } catch (e) { /* teardown never throws */ }
    }

    function boot() {
      try {
        if (!isMobileContext()) return; // desktop: stay completely out
        canvas = document.getElementById("gameCanvas");
        if (!canvas) return;
        destroyed = false;
        injectCss();
        buildControls();
        bindCanvasGestures();
        window.__bs2Mobile = { version: 2, destroy: destroy };
        // Clean removal when the context flips back to desktop (resize /
        // pointer change): fine pointer + no touch + wide viewport.
        onResize = function () {
          try {
            var touchy = false;
            try {
              touchy = (navigator && navigator.maxTouchPoints > 0) || ("ontouchstart" in window);
              if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) touchy = true;
            } catch (e) { /* ignore */ }
            if (!touchy && window.innerWidth > MOBILE_MAX_WIDTH) destroy();
          } catch (e) { /* ignore */ }
        };
        window.addEventListener("resize", onResize);
        try {
          if (window.matchMedia) {
            coarseMq = window.matchMedia("(pointer: coarse)");
            onCoarseChange = function () {
              try {
                var touchy = coarseMq.matches || (navigator && navigator.maxTouchPoints > 0) || window.innerWidth <= MOBILE_MAX_WIDTH;
                if (!touchy && window.innerWidth > MOBILE_MAX_WIDTH) destroy();
              } catch (e) { /* ignore */ }
            };
            if (coarseMq.addEventListener) coarseMq.addEventListener("change", onCoarseChange);
            else if (coarseMq.addListener) coarseMq.addListener(onCoarseChange);
          }
        } catch (e) { /* matchMedia watch is best-effort */ }
      } catch (e) { /* boot never throws */ }
    }

    try {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
      } else {
        boot();
      }
    } catch (e) { /* ignore */ }
  } catch (e) { /* module never throws */ }
})();
