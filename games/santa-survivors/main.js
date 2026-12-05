import {
  Engine,
  Scene,
  UniversalCamera,
  Vector3,
  MeshBuilder,
  StandardMaterial,
  Color3,
  SpotLight,
} from './vendor/babylon.js';
import { CLASSES, getClass } from './src/classes.js';
import { createCharacterMesh } from './src/characters.js';
import { createInput } from './src/input.js';
import { createMovementController } from './src/movement.js';
import { createWorld } from './src/world.js';
import { createCombatSystem } from './src/combat.js';
import { createEnemySystem, createGemSystem } from './src/enemies.js';
import { rollOffers, rarityColor } from './src/upgrades.js';
import { createAudio } from './src/audio.js';
import { createVfx } from './src/vfx.js';

const canvas = document.getElementById('renderCanvas');
const el = {
  title: document.getElementById('title-screen'),
  select: document.getElementById('class-grid'),
  startBtn: document.getElementById('start-btn'),
  hud: document.getElementById('hud'),
  hpBar: document.getElementById('hp-bar'),
  hpText: document.getElementById('hp-text'),
  xpBar: document.getElementById('xp-bar'),
  level: document.getElementById('level-text'),
  timer: document.getElementById('timer-text'),
  kills: document.getElementById('kills-text'),
  classLabel: document.getElementById('class-label'),
  speed: document.getElementById('speed-text'),
  upgrade: document.getElementById('upgrade-modal'),
  upgradeCards: document.getElementById('upgrade-cards'),
  gameover: document.getElementById('gameover-screen'),
  goStats: document.getElementById('go-stats'),
  againBtn: document.getElementById('again-btn'),
  menuBtn: document.getElementById('menu-btn'),
  pause: document.getElementById('pause-screen'),
  touch: document.getElementById('touch-controls'),
  moveStick: document.getElementById('move-stick'),
  moveKnob: document.getElementById('move-knob'),
  jumpBtn: document.getElementById('btn-jump'),
  slideBtn: document.getElementById('btn-slide'),
};

const audio = createAudio();
const input = createInput({
  canvas,
  moveStick: el.moveStick,
  moveKnob: el.moveKnob,
  jumpBtn: el.jumpBtn,
  slideBtn: el.slideBtn,
  dashBtn: document.getElementById('btn-dash'),
  allowLock: false,
});

let selectedId = 'santa';
let engine; let scene; let camera; let vfx;
let world; let movement; let playerMesh; let combat; let enemies; let gems;
let running = false;
let paused = false;
let leveling = false;
let player;
let camPos = new Vector3(0, 8, -12);
let camLook = new Vector3(0, 1, 0);
let streak = 0;
let streakTimer = 0;
let announcedBosses = new Set();
let heroLight = null;
let iFrames = 0;
let dashWas = false;

function formatTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function buildClassCards() {
  el.select.innerHTML = '';
  CLASSES.forEach((c) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `class-card${c.id === selectedId ? ' active' : ''}`;
    card.style.setProperty('--accent', c.color);
    card.innerHTML = `
      <span class="swatch" style="background:${c.color}"></span>
      <strong>${c.name}</strong>
      <em>${c.tagline}</em>
      <p>${c.blurb}</p>
      <small>${c.weapon.name} · HP ${c.stats.hp} · SPD ${c.stats.speed.toFixed(1)}</small>
    `;
    card.addEventListener('click', () => {
      selectedId = c.id;
      buildClassCards();
      audio.jingle();
    });
    el.select.appendChild(card);
  });
}

function show(screen) {
  el.title.classList.toggle('hidden', screen !== 'title');
  el.hud.classList.toggle('hidden', screen !== 'play' && screen !== 'pause');
  el.touch.classList.toggle('hidden', screen !== 'play');
  el.upgrade.classList.toggle('hidden', screen !== 'upgrade');
  el.gameover.classList.toggle('hidden', screen !== 'gameover');
  el.pause.classList.toggle('hidden', screen !== 'pause');
}

function initEngine() {
  engine = new Engine(canvas, true, {
    preserveDrawingBuffer: false,
    stencil: false,
    antialias: true,
    powerPreference: 'high-performance',
  });
  scene = new Scene(engine);
  camera = new UniversalCamera('cam', new Vector3(0, 10, -14), scene);
  camera.minZ = 0.2;
  camera.maxZ = 220;
  camera.inputs.clear();
  world = createWorld(scene);
  vfx = createVfx(scene, camera);
  heroLight = new SpotLight('heroLight', new Vector3(0, 8, 0), new Vector3(0, -1, 0), Math.PI / 2.4, 2, scene);
  heroLight.intensity = 0.85;
  heroLight.diffuse = Color3.FromHexString('#fff0d4');
  window.addEventListener('resize', () => engine.resize());
}

function resetPlayerStats(classDef) {
  return {
    hp: classDef.stats.hp,
    maxHp: classDef.stats.hp,
    speed: classDef.stats.speed,
    jump: classDef.stats.jump,
    pickup: classDef.stats.pickup,
    armor: classDef.stats.armor || 0,
    luck: classDef.stats.luck || 1,
    regen: 0,
    level: 1,
    xp: 0,
    xpToLevel: 12,
    kills: 0,
    classDef,
    passive: { ...classDef.passive },
  };
}

function xpNeeded(level) {
  return Math.floor(12 + level * 7 + level * level * 0.65);
}

function onCombatHit(enemy, dealt, crit) {
  const p = enemy.pos.add(new Vector3(0, 1.1, 0));
  if (crit) {
    vfx.damageNumber(p, dealt, true);
    vfx.burst(p, '#f0d060', 10);
    vfx.addShake(0.35);
    audio.crit();
  } else if (Math.random() < 0.35) {
    vfx.damageNumber(p, dealt, false);
  }
}

function startRun() {
  try {
    audio.unlock();
    audio.jingle();

    if (playerMesh) playerMesh.dispose();
    if (combat) combat.dispose();
    if (enemies) enemies.clear();
    if (gems) gems.clear();
    if (vfx) vfx.clear();
    announcedBosses = new Set();
    streak = 0;
    streakTimer = 0;
    window.__ssBestStreak = 0;
    window.__ssElapsed = 0;

    const classDef = getClass(selectedId);
    player = resetPlayerStats(classDef);
    playerMesh = createCharacterMesh(scene, classDef);
    movement = createMovementController({
      baseSpeed: player.speed,
      jumpForce: player.jump,
      bound: world.bound || 92,
    });
    movement.configure({ speed: player.speed, jump: player.jump });
    movement.state.pos.set(0, world.heightAt(0, 0, 40), 0);
    camPos.set(0, 8, -10);
    camLook.set(0, 1.2, 0);

    combat = createCombatSystem(scene, classDef, { onHit: onCombatHit });
    enemies = createEnemySystem(scene, world.heightAt);
    gems = createGemSystem(scene, MeshBuilder, StandardMaterial);

    // Opening gift swarm
    enemies.update(0.016, { position: movement.state.pos }, null);

    running = true;
    paused = false;
    leveling = false;
    input.setAllowLock(true);
    el.classLabel.textContent = classDef.name;
    vfx.toast(`${classDef.name.toUpperCase()} SAVES THE EVE!`);
    show('play');
  } catch (err) {
    console.error(err);
    window.__ssErr = String(err);
    alert(`Failed to start run: ${err.message || err}`);
  }
}

function openLevelUp() {
  leveling = true;
  paused = true;
  document.exitPointerLock?.();
  const offers = rollOffers(3, player.luck);
  el.upgradeCards.innerHTML = '';
  offers.forEach((offer, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'upgrade-card';
    btn.style.borderColor = rarityColor(offer.rarity);
    btn.innerHTML = `<span class="rarity">${offer.rarity} · ${idx + 1}</span><strong>${offer.title}</strong><p>${offer.desc}</p>`;
    btn.addEventListener('click', () => pickUpgrade(offer));
    el.upgradeCards.appendChild(btn);
  });
  audio.level();
  show('upgrade');
}

function applyPassiveOnLevel() {
  const p = player.passive.perLevel || {};
  if (p.hp) { player.maxHp += p.hp; player.hp = Math.min(player.maxHp, player.hp + p.hp); }
  if (p.armor) player.armor += p.armor;
  if (p.speed) { player.speed += p.speed; movement.configure({ speed: player.speed, jump: player.jump }); }
  if (p.jump) { player.jump += p.jump; movement.configure({ speed: player.speed, jump: player.jump }); }
  if (p.luck) player.luck += p.luck;
  if (p.pickup) player.pickup += p.pickup;
  if (p.crit) combat.applyUpgrade({ stat: 'crit', value: p.crit });
  if (p.damage) combat.applyUpgrade({ stat: 'damage', value: p.damage });
}

function pickUpgrade(offer) {
  if (offer.stat) combat.applyUpgrade(offer);
  if (offer.player === 'speed') {
    player.speed *= 1 + offer.value;
    movement.configure({ speed: player.speed, jump: player.jump });
  }
  if (offer.player === 'jump') {
    player.jump *= 1 + offer.value;
    movement.configure({ speed: player.speed, jump: player.jump });
  }
  if (offer.player === 'hp') {
    player.maxHp += offer.value;
    player.hp = Math.min(player.maxHp, player.hp + offer.value);
  }
  if (offer.player === 'pickup') player.pickup *= 1 + offer.value;
  if (offer.player === 'armor') player.armor += offer.value;
  if (offer.player === 'luck') player.luck += offer.value;
  if (offer.player === 'regen') player.regen += offer.value;
  if (offer.alsoHp) {
    player.maxHp += offer.alsoHp;
    player.hp = Math.min(player.maxHp, player.hp + offer.alsoHp);
  }
  if (offer.alsoDamage) combat.applyUpgrade({ stat: 'damage', value: offer.alsoDamage });

  leveling = false;
  paused = false;
  show('play');
  audio.jingle();
  vfx.toast(`🎁 ${offer.title.toUpperCase()}`);
}

function gainXp(amount) {
  const mult = 1 + Math.min(1.5, streak * 0.03);
  player.xp += amount * mult;
  while (player.xp >= player.xpToLevel) {
    player.xp -= player.xpToLevel;
    player.level += 1;
    player.xpToLevel = xpNeeded(player.level);
    applyPassiveOnLevel();
    openLevelUp();
  }
}

function endRun() {
  running = false;
  input.setAllowLock(false);
  document.exitPointerLock?.();
  audio.stopMusic();
  const survived = window.__ssElapsed || 0;
  el.goStats.innerHTML = `
    <div class="go-row"><span>Champion</span><b>${player.classDef.name}</b></div>
    <div class="go-row"><span>Christmas Eve</span><b>${formatTime(survived)}</b></div>
    <div class="go-row"><span>Nice Level</span><b>${player.level}</b></div>
    <div class="go-row"><span>Nice List</span><b>${player.kills}</b></div>
    <div class="go-row"><span>Best streak</span><b>${window.__ssBestStreak || 0}</b></div>
  `;
  vfx.toast(player.kills >= 50 ? '🎄 MERRY ENOUGH!' : 'Naughty dawn…');
  show('gameover');
}

function updateHud(elapsed, speed) {
  el.hpBar.style.width = `${Math.max(0, (player.hp / player.maxHp) * 100)}%`;
  el.hpText.textContent = `${Math.ceil(player.hp)} / ${Math.ceil(player.maxHp)}`;
  el.xpBar.style.width = `${(player.xp / player.xpToLevel) * 100}%`;
  el.level.textContent = `Nice Lv ${player.level}`;
  el.timer.textContent = `Eve ${formatTime(elapsed)}`;
  el.kills.textContent = `${player.kills}`;
  el.speed.textContent = `${speed.toFixed(1)} u/s`;
  const muteBtn = document.getElementById('mute-btn');
  if (muteBtn && audio.currentCarol) {
    muteBtn.title = `Now playing: ${audio.currentCarol()}`;
  }
}

let pauseLatch = false;

function tick() {
  const dt = Math.min(0.05, engine.getDeltaTime() / 1000);

  if (!running || !player) {
    scene.render();
    return;
  }

  const sample = input.sample();
  if (sample.pause && !leveling) {
    if (!pauseLatch) {
      paused = !paused;
      show(paused ? 'pause' : 'play');
      pauseLatch = true;
    }
  } else {
    pauseLatch = false;
  }

  if (paused || leveling) {
    scene.render();
    return;
  }

  streakTimer = Math.max(0, streakTimer - dt);
  if (streakTimer <= 0) streak = 0;

  const moveState = movement.update(dt, sample, (x, z, fromY) => world.heightAt(x, z, fromY));
  playerMesh.root.position.copyFrom(moveState.position);
  playerMesh.root.rotation.y = moveState.faceYaw;
  playerMesh.animate(dt, {
    moving: moveState.moving,
    airborne: moveState.airborne,
    sliding: moveState.sliding,
    dashing: moveState.dashing,
    speed: moveState.speed,
  });

  if (moveState.dashing && !dashWas) {
    audio.dash();
    vfx.shockwave(moveState.position, '#9fd3ff', 3.5);
    vfx.addShake(0.18);
    iFrames = Math.max(iFrames, 0.22);
  }
  dashWas = moveState.dashing;
  iFrames = Math.max(0, iFrames - dt);

  // Dash blink
  if (playerMesh.root) {
    playerMesh.root.setEnabled(!(iFrames > 0 && Math.floor(iFrames * 20) % 2 === 0 && !moveState.dashing));
  }

  combat.update(dt, moveState, enemies.enemies);

  const { contactDamage, elapsed } = enemies.update(dt, moveState, (e) => {
    player.kills += 1;
    streak += 1;
    streakTimer = 2.2;
    window.__ssBestStreak = Math.max(window.__ssBestStreak || 0, streak);
    gems.spawn(e.pos.clone(), e.xp);
    const col = e.elite || e.boss ? '#f0d060' : '#5cf2a0';
    vfx.burst(e.pos, col, e.boss ? 20 : e.elite ? 14 : 8);
    vfx.shockwave(e.pos, col, e.boss ? 6 : 2.5);
    if (e.boss) {
      vfx.addShake(0.55);
      vfx.toast(`${e.boss} DOWN!`);
      audio.boss();
    } else if (streak === 5 || streak === 10 || streak === 25 || streak % 50 === 0) {
      vfx.toast(`🎄 ${streak} NICE STREAK!`);
      vfx.addShake(0.2);
    }
    audio.hit();
  });
  window.__ssElapsed = elapsed;

  // Boss announce
  for (const e of enemies.enemies) {
    if (e.boss && !announcedBosses.has(e.id)) {
      announcedBosses.add(e.id);
      vfx.toast(e.boss);
      vfx.addShake(0.4);
      audio.boss();
    }
  }

  if (contactDamage > 0 && iFrames <= 0 && !moveState.dashing) {
    const taken = contactDamage * (1 - Math.min(0.7, player.armor));
    player.hp -= taken;
    audio.hurt();
    vfx.addShake(0.35);
    iFrames = 0.55;
  }

  if (player.regen > 0) player.hp = Math.min(player.maxHp, player.hp + player.regen * dt);

  gems.update(dt, moveState, player.pickup, (value) => {
    gainXp(value);
    audio.pickup();
  });

  world.updateSnow(dt, moveState.position);

  if (heroLight) {
    heroLight.position.set(moveState.position.x, moveState.position.y + 7, moveState.position.z);
    heroLight.direction.set(0, -1, 0);
  }

  const cam = movement.cameraTarget();
  const lerpCam = 1 - Math.pow(0.001, dt);
  const lerpLook = 1 - Math.pow(0.0008, dt);
  camPos = Vector3.Lerp(camPos, cam.cam, lerpCam);
  camLook = Vector3.Lerp(camLook, cam.look, lerpLook);
  // Speed FOV punch
  const fovTarget = 0.8 + Math.min(0.28, moveState.speed / 55);
  camera.fov += (fovTarget - camera.fov) * Math.min(1, dt * 4);
  vfx.update(dt, camPos, camLook);

  updateHud(elapsed, moveState.speed);

  if (player.hp <= 0) endRun();

  scene.render();
}

function spawnMenuSnow() {
  const host = document.getElementById('snowfall');
  if (!host || host.childElementCount) return;
  for (let i = 0; i < 48; i++) {
    const flake = document.createElement('i');
    flake.className = 'snowflake';
    flake.style.left = `${Math.random() * 100}%`;
    flake.style.width = flake.style.height = `${3 + Math.random() * 6}px`;
    flake.style.animationDuration = `${7 + Math.random() * 10}s`;
    flake.style.animationDelay = `${-Math.random() * 12}s`;
    flake.style.opacity = `${0.35 + Math.random() * 0.55}`;
    host.appendChild(flake);
  }
}

buildClassCards();
spawnMenuSnow();
initEngine();
engine.runRenderLoop(tick);

el.startBtn.addEventListener('click', () => startRun());
el.againBtn.addEventListener('click', () => startRun());
el.menuBtn.addEventListener('click', () => {
  running = false;
  audio.stopMusic();
  if (enemies) enemies.clear();
  if (gems) gems.clear();
  if (combat) combat.dispose();
  if (playerMesh) playerMesh.dispose();
  if (vfx) vfx.clear();
  show('title');
});

document.getElementById('resume-btn')?.addEventListener('click', () => {
  paused = false;
  show('play');
});

document.getElementById('mute-btn')?.addEventListener('click', (e) => {
  const m = audio.toggleMute();
  e.currentTarget.textContent = m ? 'Unmute Carols' : 'Mute Carols';
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') {
    const m = audio.toggleMute();
    const btn = document.getElementById('mute-btn');
    if (btn) btn.textContent = m ? 'Unmute Carols' : 'Mute Carols';
  }
  if (leveling && ['Digit1', 'Digit2', 'Digit3'].includes(e.code)) {
    const idx = Number(e.code.slice(-1)) - 1;
    const card = el.upgradeCards.children[idx];
    card?.click();
  }
});

scene.onBeforeRenderObservable.add(() => {
  if (running) return;
  const t = performance.now() * 0.00025;
  camera.position.set(Math.sin(t) * 42, 26, Math.cos(t) * 42);
  camera.setTarget(new Vector3(8, 8, 6));
  world?.updateSnow(engine.getDeltaTime() / 1000, Vector3.Zero());
});

// Debug probe for verticality / platforms
window.__ssProbe = (x, z, fromY = 40) => ({
  y: world?.heightAt(x, z, fromY) ?? null,
  bound: world?.bound ?? null,
  mapSize: world?.mapSize ?? null,
  player: movement
    ? { x: movement.state.pos.x, y: movement.state.pos.y, z: movement.state.pos.z, grounded: movement.state.grounded }
    : null,
  groundBounds: world?.ground?.getBoundingInfo?.()?.boundingBox
    ? {
      minY: world.ground.getBoundingInfo().boundingBox.minimumWorld.y,
      maxY: world.ground.getBoundingInfo().boundingBox.maximumWorld.y,
    }
    : null,
});
window.__ssWarp = (x, y, z) => {
  if (!movement) return false;
  movement.state.pos.set(x, y, z);
  movement.state.vel.set(0, 0, 0);
  return true;
};

show('title');
