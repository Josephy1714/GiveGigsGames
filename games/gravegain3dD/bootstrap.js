const start = document.getElementById('start-btn');
const status = document.getElementById('graphics-status');
const loading = document.getElementById('game-loading');
const loadingMessage = document.getElementById('loading-message');
const battleRoyale = new URLSearchParams(location.search).get('mode') === 'battle-royale';

if (battleRoyale) {
  document.body.classList.add('battle-royale-page');
  document.getElementById('royale').hidden = false;
}

const nextPaint = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));

// Determinate boot progress: main.js reports real build stages through this
// hook; the bar only moves on completed work, never wall-clock estimates.
const bootFill = document.getElementById('loading-fill');
const bootPct = document.getElementById('loading-pct');
const bootStages = [...document.querySelectorAll('#loading-stages li')];
let bootStageKey = '';
window.__ggBootLog = [];
window.__ggBootStage = (key, label, pct) => {
  try {
    window.__ggBootLog.push({ key, label, pct, t: Date.now() });
    bootStageKey = key;
    if (loadingMessage && label) loadingMessage.textContent = label;
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    if (bootFill) bootFill.style.width = clamped + '%';
    if (bootPct) bootPct.textContent = clamped + '%';
    for (const li of bootStages) {
      const k = li.dataset.stage;
      li.classList.toggle('done', !!bootStageKey && stageOrder(k) < stageOrder(bootStageKey));
      li.classList.toggle('active', k === bootStageKey);
    }
  } catch { /* loading UI is best-effort */ }
};
function stageOrder(k) {
  return ['code', 'city', 'traffic', 'people', 'services', 'sky', 'ready'].indexOf(k);
}

document.getElementById('graphics-retry').addEventListener('click', () => location.reload());

try {
  if (!battleRoyale) {
    console.info('[gravegain3dD] boot v0.15.2 — safehouse FT/stash/heat-clear, unified drones, career verbs (save-v3)');
  }
  await nextPaint();
  if (battleRoyale) {
    const { startBattleRoyale } = await import('./battle-royale.js');
    startBattleRoyale();
  } else {
    window.__ggBootStage('code', 'Fetching game code…', 4);
    await nextPaint();
    await import('./main.js');
    window.__ggBootStage('ready', 'Neo-Washington D.C. is ready', 100);
    start.disabled = false;
    loading.classList.add('hidden');
  }
} catch (error) {
  loading.classList.add('hidden');
  document.getElementById('graphics-title').textContent = 'Could not start 3D graphics';
  document.getElementById('graphics-message').textContent =
    'Reload the game to try again. If this keeps happening, check that hardware acceleration is enabled.';
  status.classList.remove('hidden');
  document.getElementById('graphics-retry').focus();
  console.warn('GraveGain 3dD startup failed', error);
}
