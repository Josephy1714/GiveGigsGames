const start = document.getElementById('start-btn');
const status = document.getElementById('graphics-status');

document.getElementById('graphics-retry').addEventListener('click', () => location.reload());

try {
  console.info('[gravegain3dD] boot v0.14.0 — open-world systems milestone (tutorial/help/pause/settings/save-v2)');
  await import('./main.js');
  start.disabled = false;
} catch (error) {
  document.getElementById('graphics-title').textContent = 'Could not start 3D graphics';
  document.getElementById('graphics-message').textContent =
    'Reload the game to try again. If this keeps happening, check that hardware acceleration is enabled.';
  status.classList.remove('hidden');
  document.getElementById('graphics-retry').focus();
  console.warn('GraveGain 3dD startup failed', error);
}
