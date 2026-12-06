/* MADI shared touch rig — "Pipeline thumb-stick + summit buttons" (top-level games).
 * Ported from ../html/madi/madi-touch-rig.js for the six top-level games:
 * temple-of-lost-revenue, the-lost-city-of-customers, the-cave-of-bottlenecks,
 * the-ai-expedition, the-pipeline-mountain, the-madi-ai-universe.
 * Injected via <script src="../madi-touch-rig.js"></script> before each game.js.
 * Provides on touch/coarse-pointer devices:
 *  - Left analog thumb-stick (pipeline stick): sets common movement globals
 *    (moveDirection / rotateDir / moveDir), synthesizes Arrow/WASD key events,
 *    and calls movePlayer(dr,dc) on grid games with press-and-hold repeat.
 *  - Right summit buttons: JUMP/ACTION (Space/ArrowUp + jump()/triggerExtend()/
 *    fireBeam()/canvas tap) and INTERACT (Enter/KeyE + dialogue-advance tap).
 *  - Touch CSS (touch-action:none, no scroll/zoom/select, 44px+ targets).
 *  - Viewport meta hardening + tap-to-advance dialogue/overlays (falls back to
 *    the overlay's primary start button, since these games use .btn-primary
 *    instead of [data-next] controls).
 * Safe no-op on desktop (fine pointer, no touch) and when already installed.
 */
(function () {
  try {
    if (window.__madiTouchRigInstalled) return;
    window.__madiTouchRigInstalled = true;

    var isTouchDevice = (function () {
      try {
        if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return true;
        if ('ontouchstart' in window || (navigator && navigator.maxTouchPoints > 0)) return true;
      } catch (e) {}
      return false;
    })();
    if (!isTouchDevice) return;

    /* 1. Viewport hardening (static HTML also patched; this is the runtime backstop). */
    try {
      var meta = document.querySelector('meta[name="viewport"]');
      if (meta) {
        var content = meta.getAttribute('content') || '';
        if (content.indexOf('maximum-scale') === -1) content += ', maximum-scale=1.0';
        if (content.indexOf('user-scalable') === -1) content += ', user-scalable=no';
        if (content.indexOf('viewport-fit') === -1) content += ', viewport-fit=cover';
        meta.setAttribute('content', content.replace(/^,\s*/, ''));
      }
    } catch (e) {}

    /* 2. Shared touch CSS. */
    try {
      if (!document.getElementById('madi-touch-rig-css')) {
        var css = document.createElement('style');
        css.id = 'madi-touch-rig-css';
        css.textContent = [
          '.TEMPLATE-4weird-game-frame,.TEMPLATE-4weird-game-frame canvas,#TEMPLATE-4weird-gameCanvas{',
          'touch-action:none !important;overscroll-behavior:contain !important;',
          '-webkit-user-select:none !important;user-select:none !important;',
          '-webkit-tap-highlight-color:transparent !important;}',
          'body{overscroll-behavior-y:none !important;}',
          '.TEMPLATE-4weird-overlay-content .btn,.TEMPLATE-4weird-overlay-content button{',
          'min-height:44px;min-width:44px;}',
          '#madi-rig{position:absolute;inset:auto 0 0 0;display:flex;justify-content:space-between;',
          'align-items:flex-end;padding:0 18px calc(16px + env(safe-area-inset-bottom));',
          'z-index:38;pointer-events:none;}',
          '#madi-rig.madi-hidden{display:none !important;}',
          '#madi-stick{pointer-events:auto;width:124px;height:124px;border-radius:50%;position:relative;',
          'background:radial-gradient(circle at 50% 35%,rgba(139,92,246,.28),rgba(6,182,212,.14) 70%,rgba(0,0,0,.35));',
          'border:2px solid rgba(139,92,246,.65);box-shadow:0 0 18px rgba(139,92,246,.35);touch-action:none;}',
          '#madi-knob{position:absolute;left:50%;top:50%;width:56px;height:56px;border-radius:50%;',
          'transform:translate(-50%,-50%);background:linear-gradient(135deg,#8b5cf6,#06b6d4);',
          'border:2px solid rgba(255,255,255,.7);box-shadow:0 4px 14px rgba(0,0,0,.5);}',
          '#madi-summit{display:flex;flex-direction:column;gap:10px;align-items:center;pointer-events:auto;}',
          '.madi-summit-btn{border-radius:50%;font-weight:800;color:#fff;cursor:pointer;',
          'font-family:Orbitron,Inter,system-ui,sans-serif;touch-action:manipulation;',
          'min-width:64px;min-height:64px;border:2px solid rgba(255,255,255,.65);}',
          '#madi-btn-jump{width:76px;height:76px;font-size:.8rem;',
          'background:linear-gradient(135deg,#10b981,#06b6d4);box-shadow:0 0 16px rgba(16,185,129,.5);}',
          '#madi-btn-act{width:64px;height:64px;font-size:.75rem;',
          'background:linear-gradient(135deg,#8b5cf6,#ec4899);box-shadow:0 0 16px rgba(139,92,246,.5);}',
          '.madi-summit-btn:active{transform:scale(.93);filter:brightness(1.25);}',
          /* Hide legacy per-game buttons when the unified rig is active. */
          '.mobile-controls.madi-superseded,#mobile-controls.madi-superseded{display:none !important;}',
          '@media (max-width:640px){',
          '#madi-stick{width:112px;height:112px;}#madi-btn-jump{width:72px;height:72px;}}',
          '@media (max-height:460px){',
          '#madi-rig{padding:0 12px calc(10px + env(safe-area-inset-bottom));}',
          '#madi-stick{width:96px;height:96px;}#madi-knob{width:46px;height:46px;}',
          '#madi-btn-jump{width:64px;height:64px;min-width:56px;min-height:56px;font-size:.72rem;}',
          '#madi-btn-act{width:56px;height:56px;min-width:52px;min-height:52px;font-size:.68rem;}}'
        ].join('\n');
        document.head.appendChild(css);
      }
    } catch (e) {}

    function frame() {
      return document.querySelector('.TEMPLATE-4weird-game-frame') || document.body;
    }

    function keyEvent(type, code, key) {
      try {
        var ev;
        try {
          ev = new KeyboardEvent(type, { code: code, key: key, bubbles: true, cancelable: true });
        } catch (err) {
          ev = document.createEvent('Event');
          ev.initEvent(type, true, true);
          ev.code = code; ev.key = key;
        }
        window.dispatchEvent(ev);
        document.dispatchEvent(ev);
      } catch (e) {}
    }

    /* Track currently held directions so keyup is balanced. */
    var held = {};
    function setDir(code, key, down) {
      if (down && !held[code]) { held[code] = true; keyEvent('keydown', code, key); }
      else if (!down && held[code]) { held[code] = false; keyEvent('keyup', code, key); }
    }

    function setPollGlobals(x, y) {
      /* Continuous games poll these globals each frame. */
      try {
        if (typeof window.moveDirection !== 'undefined' || document.getElementById('btn-left')) {
          if (x < -0.3) window.moveDirection = -1;
          else if (x > 0.3) window.moveDirection = 1;
          else if (Math.abs(x) <= 0.3) window.moveDirection = 0;
        }
      } catch (e) {}
      try {
        if (typeof window.rotateDir !== 'undefined') {
          if (x < -0.3) window.rotateDir = (document.getElementById('btn-left') ? window.rotateDir : -1);
          else if (x > 0.3) window.rotateDir = 1;
          else window.rotateDir = 0;
        }
      } catch (e) {}
      try {
        if (typeof window.moveDir !== 'undefined') {
          if (x < -0.3) window.moveDir = -1;
          else if (x > 0.3) window.moveDir = 1;
          else window.moveDir = 0;
        }
      } catch (e) {}
      void y;
    }

    /* Grid-game (temple) movement with hold-to-repeat. */
    var repeatTimer = null;
    var lastGridDir = null;
    function gridStep(dx, dy) {
      try {
        if (typeof window.movePlayer === 'function') { window.movePlayer(dx, dy); return; }
        if (typeof movePlayer === 'function') { movePlayer(dx, dy); return; }
      } catch (e) {}
      if (dx === -1) { keyEvent('keydown', 'ArrowUp', 'ArrowUp'); }
      else if (dx === 1) { keyEvent('keydown', 'ArrowDown', 'ArrowDown'); }
      else if (dy === -1) { keyEvent('keydown', 'ArrowLeft', 'ArrowLeft'); }
      else if (dy === 1) { keyEvent('keydown', 'ArrowRight', 'ArrowRight'); }
    }
    function gridRepeatStart(dx, dy) {
      gridRepeatStop();
      lastGridDir = { dx: dx, dy: dy };
      gridStep(dx, dy);
      repeatTimer = setInterval(function () {
        try { gridStep(lastGridDir.dx, lastGridDir.dy); } catch (e) {}
      }, 220);
    }
    function gridRepeatStop() {
      if (repeatTimer) { clearInterval(repeatTimer); repeatTimer = null; }
      lastGridDir = null;
    }

    function isHoldToFireGame() {
      try {
        return typeof window.fireBeam === 'function' || typeof window.setFireHeld === 'function';
      } catch (e) { return false; }
    }

    function setFireHold(on) {
      try {
        if (typeof window.setFireHeld === 'function') window.setFireHeld(!!on);
        else window.fireHeld = !!on;
      } catch (e) {}
    }

    function doJumpAction() {
      var handled = false;
      /* Prefer direct game functions when present. */
      try {
        if (typeof window.jump === 'function') { window.jump(); handled = true; }
        else if (typeof jump === 'function') { jump(); handled = true; }
      } catch (e) {}
      try {
        if (typeof window.triggerExtend === 'function') { window.triggerExtend(); handled = true; }
        else if (typeof triggerExtend === 'function') { triggerExtend(); handled = true; }
      } catch (e) {}
      try {
        if (typeof window.fireBeam === 'function') { window.fireBeam(); handled = true; }
        else if (typeof fireBeam === 'function') { fireBeam(); handled = true; }
      } catch (e) {}
      /* Fall back to synthesized Space/ArrowUp + canvas tap (covers runners). */
      keyEvent('keydown', 'Space', ' ');
      if (!isHoldToFireGame()) keyEvent('keyup', 'Space', ' ');
      keyEvent('keydown', 'ArrowUp', 'ArrowUp');
      keyEvent('keyup', 'ArrowUp', 'ArrowUp');
      if (!handled) {
        try {
          var canvas = document.getElementById('TEMPLATE-4weird-gameCanvas');
          if (canvas) {
            var r = canvas.getBoundingClientRect();
            var opts = { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
            canvas.dispatchEvent(new MouseEvent('click', opts));
          }
        } catch (e) {}
      }
    }

    function releaseJumpAction() {
      try {
        if (isHoldToFireGame()) {
          setFireHold(false);
          keyEvent('keyup', 'Space', ' ');
        }
      } catch (e) {}
    }

    function doInteract() {
      /* Tap-to-advance dialogue: prefer explicit next/continue controls. */
      try {
        var dlg = document.querySelector(
          '#TEMPLATE-4weird-start-screen:not(.hidden) [data-next],.dialogue:not([hidden]) [data-next],' +
          '.dialogue-next,#dialogue-next,[data-dialogue-next],.story-next,#story-next'
        );
        if (dlg) { dlg.click(); return; }
      } catch (e) {}
      keyEvent('keydown', 'Enter', 'Enter');
      keyEvent('keyup', 'Enter', 'Enter');
      keyEvent('keydown', 'KeyE', 'e');
      keyEvent('keyup', 'KeyE', 'e');
      /* Also treat as canvas tap so tap-target games (scanner/claw/hub) advance. */
      try {
        var canvas = document.getElementById('TEMPLATE-4weird-gameCanvas');
        if (canvas) {
          var r = canvas.getBoundingClientRect();
          canvas.dispatchEvent(new MouseEvent('click', {
            bubbles: true, cancelable: true,
            clientX: r.left + r.width / 2, clientY: r.top + r.height / 2
          }));
        }
      } catch (e) {}
    }

    /* Tap-to-advance: tapping overlay body text advances dialogue instead of doing nothing.
       These top-level games use .btn-primary start buttons (no [data-next]), so fall back
       to the overlay's primary button when no explicit next control exists. */
    try {
      document.addEventListener('touchend', function (e) {
        try {
          if (!e || !e.target) return;
          var t = e.target;
          if (t.closest && t.closest('#madi-rig')) return;
          if (t.closest && t.closest('button,a,input,textarea,select')) return;
          var overlay = t.closest && t.closest('.TEMPLATE-4weird-overlay-content');
          if (overlay) {
            var next = overlay.querySelector('[data-next],.dialogue-next,#dialogue-next,[data-dialogue-next],.story-next,#story-next');
            if (!next) next = overlay.querySelector('.btn-primary,button');
            if (next) { e.preventDefault(); next.click(); }
          }
        } catch (x) {}
      }, { passive: false });
    } catch (e) {}

    /* Double-tap-hold guard: prevent iOS double-tap zoom on the frame. */
    try {
      var lastTouchEnd = 0;
      document.addEventListener('touchend', function (e) {
        try {
          var t = e.target;
          if (t && t.closest && t.closest('#madi-rig, button, a, input, textarea, select, [role="button"]')) return;
          var now = Date.now();
          if (now - lastTouchEnd < 300) {
            if (t && t.closest && t.closest('.TEMPLATE-4weird-game-frame')) {
              e.preventDefault();
            }
          }
          lastTouchEnd = now;
        } catch (x) {}
      }, { passive: false });
    } catch (e) {}

    function build() {
      try {
        var host = frame();
        if (!host || document.getElementById('madi-rig')) return;
        if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
        if (document.body) document.body.classList.add('madi-touch-active');

        /* Supersede legacy per-game buttons with the unified scheme. */
        try {
          var legacyControls = document.querySelectorAll('#mobile-controls, .mobile-controls');
          for (var lc = 0; lc < legacyControls.length; lc++) {
            legacyControls[lc].classList.add('madi-superseded');
          }
        } catch (e) {}

        var rig = document.createElement('div');
        rig.id = 'madi-rig';
        rig.setAttribute('aria-label', 'MADI touch controls: pipeline thumb-stick and summit buttons');
        rig.innerHTML =
          '<div id="madi-stick" aria-label="Pipeline thumb-stick: drag to move or steer">' +
            '<div id="madi-knob"></div></div>' +
          '<div id="madi-summit">' +
            '<button class="madi-summit-btn" id="madi-btn-jump" aria-label="Jump or action">JUMP</button>' +
            '<button class="madi-summit-btn" id="madi-btn-act" aria-label="Interact or advance dialogue">ACT</button>' +
          '</div>';
        host.appendChild(rig);

        var stick = rig.querySelector('#madi-stick');
        var knob = rig.querySelector('#madi-knob');
        var stickRadius = 38;
        var activeTouch = null;
        var curX = 0, curY = 0;

        function applyStick(dx, dy) {
          var len = Math.sqrt(dx * dx + dy * dy);
          if (len > stickRadius) { dx = dx / len * stickRadius; dy = dy / len * stickRadius; }
          knob.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
          curX = dx / stickRadius; curY = dy / stickRadius;
          var dead = 0.3;
          var left = curX < -dead, right = curX > dead, up = curY < -dead, down = curY > dead;
          setDir('ArrowLeft', 'ArrowLeft', left);
          setDir('ArrowRight', 'ArrowRight', right);
          setDir('ArrowUp', 'ArrowUp', up);
          setDir('ArrowDown', 'ArrowDown', down);
          setDir('KeyA', 'a', left);
          setDir('KeyD', 'd', right);
          setDir('KeyW', 'w', up);
          setDir('KeyS', 's', down);
          setPollGlobals(curX, curY);
          /* Grid games: dominant-axis step with hold repeat. */
          if (left || right || up || down) {
            var gx = 0, gy = 0;
            if (Math.abs(curX) >= Math.abs(curY)) gy = curX < 0 ? -1 : 1;
            else gx = curY < 0 ? -1 : 1;
            var sig = gx + ',' + gy;
            if (sig !== stick._sig) { stick._sig = sig; gridRepeatStart(gx, gy); }
          } else {
            stick._sig = null; gridRepeatStop();
          }
        }
        function releaseStick() {
          activeTouch = null; stick._sig = null;
          knob.style.transform = 'translate(-50%,-50%)';
          curX = 0; curY = 0;
          ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].forEach(function (c) {
            setDir(c, c, false);
          });
          setPollGlobals(0, 0);
          gridRepeatStop();
        }
        function stickPos(t) {
          var r = stick.getBoundingClientRect();
          return { dx: t.clientX - (r.left + r.width / 2), dy: t.clientY - (r.top + r.height / 2), id: t.identifier };
        }
        stick.addEventListener('touchstart', function (e) {
          try { e.preventDefault(); var t = e.changedTouches[0]; activeTouch = t.identifier; var p = stickPos(t); applyStick(p.dx, p.dy); } catch (x) {}
        }, { passive: false });
        stick.addEventListener('touchmove', function (e) {
          try {
            e.preventDefault();
            for (var i = 0; i < e.changedTouches.length; i++) {
              var t = e.changedTouches[i];
              if (t.identifier === activeTouch) { var p = stickPos(t); applyStick(p.dx, p.dy); }
            }
          } catch (x) {}
        }, { passive: false });
        function onTouchEnd(e) {
          try {
            for (var i = 0; i < e.changedTouches.length; i++) {
              if (e.changedTouches[i].identifier === activeTouch) releaseStick();
            }
          } catch (x) {}
        }
        stick.addEventListener('touchend', onTouchEnd);
        stick.addEventListener('touchcancel', onTouchEnd);
        /* Mouse fallback for hybrid laptops in touch mode. */
        stick.addEventListener('mousedown', function (e) {
          try {
            e.preventDefault();
            var r = stick.getBoundingClientRect();
            applyStick(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
            var mv = function (ev) {
              var rr = stick.getBoundingClientRect();
              applyStick(ev.clientX - (rr.left + rr.width / 2), ev.clientY - (rr.top + rr.height / 2));
            };
            var up = function () { releaseStick(); document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); };
            document.addEventListener('mousemove', mv);
            document.addEventListener('mouseup', up);
          } catch (x) {}
        });

        function bindHold(btn, fn, onRelease) {
          btn.addEventListener('touchstart', function (e) { try { e.preventDefault(); fn(); } catch (x) {} }, { passive: false });
          btn.addEventListener('mousedown', function (e) { try { e.preventDefault(); fn(); } catch (x) {} });
          btn.addEventListener('touchend', function (e) {
            try { e.preventDefault(); if (onRelease) onRelease(); } catch (x) {}
          }, { passive: false });
          btn.addEventListener('touchcancel', function (e) {
            try { e.preventDefault(); if (onRelease) onRelease(); } catch (x) {}
          }, { passive: false });
          btn.addEventListener('mouseup', function () { try { if (onRelease) onRelease(); } catch (x) {} });
          btn.addEventListener('mouseleave', function () { try { if (onRelease) onRelease(); } catch (x) {} });
        }
        var jumpBtn = rig.querySelector('#madi-btn-jump');
        /* Label + hold-to-fire are decided lazily: game.js may load after this build. */
        try {
          setTimeout(function () {
            try {
              if (isHoldToFireGame() && jumpBtn) {
                jumpBtn.textContent = 'FIRE';
                jumpBtn.setAttribute('aria-label', 'Hold to fire action beams');
              }
            } catch (x) {}
          }, 0);
        } catch (e) {}
        bindHold(jumpBtn, function () {
          try { if (isHoldToFireGame()) setFireHold(true); } catch (x) {}
          doJumpAction();
        }, releaseJumpAction);
        bindHold(rig.querySelector('#madi-btn-act'), doInteract);

        /* Hide rig while a full overlay menu (pause/game-over) or modal dialog needs big tap targets —
           keep it visible on start screen so users discover touch before playing. */
        try {
          var pause = document.getElementById('TEMPLATE-4weird-pause-screen');
          var over = document.getElementById('TEMPLATE-4weird-game-over-screen');
          var isDialogOpen = function () {
            var dlgs = document.querySelectorAll('[role="dialog"],#dlc-guide');
            for (var i = 0; i < dlgs.length; i++) {
              var el = dlgs[i];
              if (el && el.offsetParent !== null && getComputedStyle(el).display !== 'none') return true;
            }
            return false;
          };
          var syncVis = function () {
            var hide = (pause && !pause.classList.contains('hidden')) ||
              (over && !over.classList.contains('hidden')) ||
              isDialogOpen();
            rig.classList.toggle('madi-hidden', !!hide);
          };
          setInterval(syncVis, 500);
        } catch (e) {}

        /* Keep auxiliary HUD/DLC bottom bars out of #madi-stick and #madi-summit across MADI games. */
        try {
          var clearTimer = null;
          var ctrlObserver = null;
          var observeTargets = function () {
            if (!ctrlObserver) return;
            try { ctrlObserver.observe(host, { childList: true }); } catch (e) {}
            if (document.body && document.body !== host) {
              try { ctrlObserver.observe(document.body, { childList: true }); } catch (e) {}
            }
          };
          var rectsOverlap = function (a, b, pad) {
            return !(a.right <= b.left - pad || a.left >= b.right + pad || a.bottom <= b.top - pad || a.top >= b.bottom + pad);
          };
          var clearControlZone = function () {
            try {
              if (ctrlObserver) ctrlObserver.disconnect();
              var lifted = document.querySelectorAll('[data-madi-lifted="1"]');
              for (var l = 0; l < lifted.length; l++) {
                lifted[l].style.removeProperty('bottom');
                lifted[l].style.removeProperty('top');
                lifted[l].removeAttribute('data-madi-lifted');
              }
              if (rig.classList.contains('madi-hidden') || getComputedStyle(rig).display === 'none') return;
              var hostRect = host.getBoundingClientRect();
              var stickEl = rig.querySelector('#madi-stick');
              var summitEl = rig.querySelector('#madi-summit');
              var stickRect = stickEl ? stickEl.getBoundingClientRect() : null;
              var summitRect = summitEl ? summitEl.getBoundingClientRect() : null;
              if (!stickRect || stickRect.width <= 0) return;

              var stickClear = Math.ceil(hostRect.bottom - stickRect.top) + 12;
              var summitClear = summitRect && summitRect.width > 0 ? Math.ceil(hostRect.bottom - summitRect.top) + 12 : stickClear;
              var containers = [host];
              if (document.body && document.body !== host) containers.push(document.body);
              var seen = [];
              var leftItems = [], rightItems = [], centerItems = [];

              for (var c = 0; c < containers.length; c++) {
                var children = containers[c].children;
                for (var i = 0; i < children.length; i++) {
                  var el = children[i];
                  if (!el || seen.indexOf(el) !== -1) continue;
                  seen.push(el);
                  var id = el.id || '';
                  var tag = el.tagName;
                  if (id === 'madi-rig' || id === 'mobile-controls' || id === 'gg-game-select' || id === 'dlc-guide') continue;
                  if (tag === 'CANVAS' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK' || tag === 'MAIN') continue;
                  if (el.getAttribute('data-madi-managed') === '1' || el.getAttribute('role') === 'dialog') continue;
                  if (el.classList && (el.classList.contains('TEMPLATE-4weird-game-overlay') || el.classList.contains('screen-overlay'))) continue;
                  if (el.querySelector && el.querySelector('#TEMPLATE-4weird-gameCanvas')) continue;
                  var cs = getComputedStyle(el);
                  if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                  if (cs.position !== 'absolute' && cs.position !== 'fixed') continue;
                  var rect = el.getBoundingClientRect();
                  if (rect.width <= 0 || rect.height <= 0) continue;
                  if (rect.width > hostRect.width * 0.75 && rect.height > hostRect.height * 0.75) continue;

                  var hitStick = rectsOverlap(rect, stickRect, 8);
                  var hitSummit = summitRect && summitRect.width > 0 ? rectsOverlap(rect, summitRect, 8) : false;
                  if (!hitStick && !hitSummit) continue;

                  if (hitStick && hitSummit) {
                    centerItems.push({ el: el, rect: rect });
                  } else if (hitStick) {
                    if (rect.right > stickRect.right + 24 && rect.left < hostRect.left + hostRect.width * 0.5) {
                      centerItems.push({ el: el, rect: rect });
                    } else {
                      leftItems.push({ el: el, rect: rect });
                    }
                  } else {
                    rightItems.push({ el: el, rect: rect });
                  }
                }
              }

              var liftBucket = function (items, startBottom) {
                items.sort(function (a, b) { return b.rect.bottom - a.rect.bottom; });
                var cursor = startBottom;
                for (var k = 0; k < items.length; k++) {
                  var item = items[k];
                  item.el.style.setProperty('bottom', cursor + 'px', 'important');
                  item.el.style.setProperty('top', 'auto', 'important');
                  item.el.setAttribute('data-madi-lifted', '1');
                  cursor += Math.ceil(item.rect.height) + 8;
                }
              };
              liftBucket(leftItems, stickClear);
              liftBucket(rightItems, summitClear);
              liftBucket(centerItems, Math.max(stickClear, summitClear));
            } catch (e) {} finally {
              observeTargets();
            }
          };
          var scheduleClear = function () {
            if (clearTimer) clearTimeout(clearTimer);
            clearTimer = setTimeout(clearControlZone, 40);
          };
          if (typeof MutationObserver === 'function') {
            ctrlObserver = new MutationObserver(scheduleClear);
            observeTargets();
          }
          setTimeout(clearControlZone, 0);
          setTimeout(clearControlZone, 300);
          window.addEventListener('load', clearControlZone);
          window.addEventListener('resize', scheduleClear);
          window.addEventListener('fourweird-resize', scheduleClear);
        } catch (e) {}
      } catch (e) {}
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
    else build();
  } catch (e) {}
})();
