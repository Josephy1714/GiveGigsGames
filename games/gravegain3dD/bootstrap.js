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
    loadingMessage.textContent = 'Building the city, landmarks, and traffic…';
    await nextPaint();
    await import('./main.js');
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
