// The MADI AI Universe - source/state.js (module doc)
// Role: shared mutable state for the original hub prototype — the THREE
// scene/camera/renderer handles, the wireframe core globe, the region list,
// and the tooltip element. Bootstraps via init() and publishes the standard
// window.gameState / window.game handles for the harness.
// NOTE: design reference only. The shipped runtime state lives in game.js
// (orbital defense: integrity/score/combo/waves) and dlc-systems.js; this
// file's 4-region hub shape predates the 6-sector SECTOR_MODS table there.

let scene, camera, renderer;

let coreGlobe;

let regions = [];

let tooltip = document.getElementById('map-tooltip');


init();



// Expose VibeCodeWorker state
window.gameState = { title: "the-madi-ai-universe", get active() { return typeof gameActive !== "undefined" ? gameActive : true; } };

window.game = window.gameState;


/* fourweird-fullscreen-patch: refit canvas on fullscreen transitions (button/F/dblclick handled in index.html). */
(function () {
  'use strict';
  try {
    function fwRefit() {
      try {
        if (typeof onWindowResize === 'function') { onWindowResize(); }
      } catch (e) {}
      try {
        var fs = !!(document.fullscreenElement || document.webkitFullscreenElement);
        if (document.body) { document.body.classList.toggle('is-fullscreen', fs); }
        var f = document.querySelector('.TEMPLATE-4weird-game-frame');
        if (f) { f.classList.toggle('is-fullscreen', fs); }
      } catch (e) {}
    }
    document.addEventListener('fullscreenchange', fwRefit);
    document.addEventListener('webkitfullscreenchange', fwRefit);
    window.addEventListener('fourweird-fullscreen', fwRefit);
  } catch (e) {}
})();


