import {
  Engine,
  Scene,
  UniversalCamera,
  Vector3,
  MeshBuilder,
  StandardMaterial,
  Color3,
  Color4,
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
});

let selectedId = 'santa';
let engine; let scene; let camera; let vfx;
let world; let movement; let playerMesh; let combat; let enemies; let gems;
let running = false;
let paused = false;
let santaShell;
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
  input.setLookEnabled(screen === 'play');
  el.title.classList.toggle('hidden', screen !== 'title');
  el.hud.classList.toggle('hidden', screen !== 'play' && screen !== 'pause');
  el.touch.classList.toggle('hidden', screen !== 'play');
  el.upgrade.classList.toggle('hidden', screen !== 'upgrade');
  el.gameover.classList.toggle('hidden', screen !== 'gameover');
  el.pause.classList.toggle('hidden', screen !== 'pause');
  const held = screen === 'upgrade' || screen === 'pause' || screen === 'gameover';
  document.body.classList.toggle('ss-hold', held);
  santaShell?.update();
}

function initEngine() {
  const touchDevice = (window.matchMedia?.('(pointer: coarse)').matches ?? false)
    || (navigator.maxTouchPoints || 0) > 0;
  engine = new Engine(canvas, true, {
    preserveDrawingBuffer: false,
    stencil: true,
    antialias: !touchDevice,
    adaptToDeviceRatio: true,
    powerPreference: 'high-performance',
  });
  // Retina tablets otherwise render over three times the CSS pixel count.
  const maxDpr = touchDevice ? 1.2 : 1.5;
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  engine.setHardwareScalingLevel(1 / dpr);

  scene = new Scene(engine);
  scene.clearColor = new Color4(0.015, 0.04, 0.08, 1);
  try {
    const ipc = scene.imageProcessingConfiguration;
    if (ipc) {
      ipc.contrast = 1.18;
      ipc.exposure = 1.08;
      ipc.toneMappingEnabled = true;
      if ('toneMappingType' in ipc) ipc.toneMappingType = 1;
      ipc.vignetteEnabled = true;
      ipc.vignetteWeight = 1.55;
      ipc.vignetteStretch = 0.35;
      ipc.vignetteColor = new Color4(0.02, 0.05, 0.1, 1);
      ipc.colorCurvesEnabled = false;
    }
  } catch (_) { /* older vendor builds */ }

  camera = new UniversalCamera('cam', new Vector3(0, 10, -14), scene);
  camera.minZ = 0.2;
  camera.maxZ = 260;
  camera.fov = 0.95;
  camera.inputs.clear();
  world = createWorld(scene);
  vfx = createVfx(scene, camera);
  heroLight = new SpotLight('heroLight', new Vector3(0, 9, 0), new Vector3(0, -1, 0), Math.PI / 2.05, 1.8, scene);
  heroLight.intensity = 1.45;
  heroLight.diffuse = Color3.FromHexString('#fff2dc');
  heroLight.specular = Color3.FromHexString('#ffe8b8');
  heroLight.range = 34;
  window.addEventListener('resize', () => {
    const next = Math.min(window.devicePixelRatio || 1, maxDpr);
    engine.setHardwareScalingLevel(1 / next);
    engine.resize();
  });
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
    xpToLevel: xpNeeded(1),
    kills: 0,
    classDef,
    passive: { ...classDef.passive },
  };
}

function xpNeeded(level) {
  // First gift is a few dozen kills, and each one after that costs more.
  // The old curve (12 cheer) popped a level-up about a second after spawn.
  const n = Math.max(1, level);
  return Math.floor(320 + (n - 1) * 140 + (n - 1) * (n - 1) * 36);
}

function onCombatHit(enemy, dealt, crit) {
  const p = enemy.pos.add(new Vector3(0, 1.1, 0));
  if (crit) {
    vfx.damageNumber(p, dealt, true);
    vfx.burst(p, '#f0d060', 12);
    vfx.shockwave(p, '#ffe08a', 2.2);
    vfx.addShake(0.4);
    vfx.freeze?.(45);
    audio.crit();
  } else if (Math.random() < 0.4) {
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
    santaShell?.update("start");

    const classDef = getClass(selectedId);
    player = resetPlayerStats(classDef);
    playerMesh = createCharacterMesh(scene, classDef);
    if (world.addShadowCaster && playerMesh?.root) {
      playerMesh.root.getChildMeshes?.(false)?.forEach((m) => world.addShadowCaster(m));
    }
    movement = createMovementController({
      baseSpeed: player.speed,
      jumpForce: player.jump,
      bound: world.bound || 92,
    });
    movement.configure({ speed: player.speed, jump: player.jump });
    // Spawn dead-center on the open plaza (monument is on the north rim)
    movement.state.pos.set(0, world.heightAt(0, 0, 40), 0);
    movement.state.yaw = 0; // face the candy-cane landmark (+Z)
    camPos.set(0, 9, -12);
    camLook.set(0, 1.4, 4);

    combat = createCombatSystem(scene, classDef, { onHit: onCombatHit });
    enemies = createEnemySystem(scene, world.heightAt);
    gems = createGemSystem(scene, MeshBuilder, StandardMaterial);

    // Opening swarm stays outside the clear hub
    enemies.update(0.016, { position: movement.state.pos }, null);

    running = true;
    paused = false;
    leveling = false;
    lastEventMinute = -1;
    lastFunnelAnnounce = -1;
    el.classLabel.textContent = classDef.name;
    vfx.banner?.(`${classDef.name.toUpperCase()} SAVES THE EVE!`);
    vfx.toast(matchMedia('(pointer: coarse)').matches
      ? 'Move with the stick. Weapons fire on their own. Red pips = enemies.'
      : 'Open plaza — WASD to move, mouse to look. Attacks fire automatically.');
    vfx.confetti?.(movement.state.pos);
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
  if (offer.alsoDuration) combat.applyUpgrade({ stat: 'duration', value: offer.alsoDuration });
  if (offer.alsoLuck) player.luck += offer.alsoLuck;
  if (offer.alsoJump) {
    player.jump *= 1 + offer.alsoJump;
    movement.configure({ speed: player.speed, jump: player.jump });
  }

  leveling = false;
  paused = false;
  show('play');
  audio.jingle();
  vfx.toast(`🎁 ${offer.title.toUpperCase()}`);
  vfx.confetti?.(movement.state.pos);
  if (offer.rarity === 'legendary' || offer.rarity === 'epic') {
    vfx.banner?.(`${offer.title.toUpperCase()}!`);
    vfx.addShake(0.25);
  }
  // One gift at a time. Banked cheer opens the next stocking after this pick.
  if (player.xp >= player.xpToLevel) tryLevelUp();
}

function tryLevelUp() {
  if (!player || leveling || player.xp < player.xpToLevel) return;
  player.xp -= player.xpToLevel;
  player.level += 1;
  player.xpToLevel = xpNeeded(player.level);
  applyPassiveOnLevel();
  player.hp = Math.min(player.maxHp, player.hp + 8);
  openLevelUp();
}

function gainXp(amount) {
  // Streaks sweeten cheer a little. They used to triple it and chain level-ups.
  const mult = 1 + Math.min(0.35, streak * 0.01);
  player.xp += amount * mult;
  tryLevelUp();
}

function endRun() {
  running = false;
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
  santaShell?.finished({ score: player.kills, unit: "KOs",
    detail: `${player.classDef.name} · ${formatTime(survived)} survived` });
}

function updateHud(elapsed, speed) {
  el.hpBar.style.width = `${Math.max(0, (player.hp / player.maxHp) * 100)}%`;
  el.hpText.textContent = `${Math.ceil(player.hp)} / ${Math.ceil(player.maxHp)}`;
  el.xpBar.style.width = `${(player.xp / player.xpToLevel) * 100}%`;
  el.level.textContent = `Nice Lv ${player.level}`;
  el.timer.textContent = `Eve ${formatTime(elapsed)}`;
  el.kills.textContent = `${player.kills}`;
  el.speed.textContent = `${speed.toFixed(1)} u/s`;
  const streakEl = document.getElementById('streak-text');
  if (streakEl) {
    streakEl.textContent = streak > 1 ? `🔥 ${streak}x` : '—';
    streakEl.classList.toggle('hot', streak >= 5);
  }
  const carolEl = document.getElementById('carol-text');
  if (carolEl && audio.currentCarol) carolEl.textContent = audio.currentCarol();
  const muteBtn = document.getElementById('mute-btn');
  if (muteBtn && audio.currentCarol) {
    muteBtn.title = `Now playing: ${audio.currentCarol()}`;
  }
  // Boss HP bar
  const bossBar = document.getElementById('boss-bar-wrap');
  const bossFill = document.getElementById('boss-bar');
  const bossName = document.getElementById('boss-name');
  const boss = enemies?.enemies?.find((e) => e.boss && e.hp > 0);
  if (bossBar && bossFill) {
    if (boss) {
      bossBar.classList.remove('hidden');
      bossFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
      if (bossName) bossName.textContent = boss.boss;
    } else {
      bossBar.classList.add('hidden');
    }
  }
}

let pauseLatch = false;
let lastEventMinute = -1;
let lastFunnelAnnounce = -1;
let slideFxCd = 0;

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

  const ts = vfx.getTimeScale ? vfx.getTimeScale() : 1;
  const sdt = dt * ts;

  streakTimer = Math.max(0, streakTimer - sdt);
  if (streakTimer <= 0) streak = 0;
  slideFxCd = Math.max(0, slideFxCd - dt);

  const moveState = movement.update(sdt, sample, (x, z, fromY) => world.heightAt(x, z, fromY));
  playerMesh.root.position.copyFrom(moveState.position);
  playerMesh.root.rotation.y = moveState.faceYaw;
  playerMesh.animate(sdt, {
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
    const f = new Vector3(Math.sin(moveState.faceYaw), 0, Math.cos(moveState.faceYaw));
    vfx.speedLines?.(moveState.position, f);
  }
  dashWas = moveState.dashing;
  iFrames = Math.max(0, iFrames - sdt);

  if (moveState.sliding && moveState.speed > player.speed * 1.2 && slideFxCd <= 0) {
    slideFxCd = 0.12;
    const f = new Vector3(moveState.velocity.x, 0, moveState.velocity.z);
    if (f.length() > 0.1) vfx.speedLines?.(moveState.position, f.normalize());
  }

  // Dash blink
  if (playerMesh.root) {
    playerMesh.root.setEnabled(!(iFrames > 0 && Math.floor(iFrames * 20) % 2 === 0 && !moveState.dashing));
  }

  combat.update(sdt, moveState, enemies.enemies);

  const { contactDamage, elapsed } = enemies.update(sdt, moveState, (e) => {
    player.kills += 1;
    streak += 1;
    streakTimer = 2.4;
    window.__ssBestStreak = Math.max(window.__ssBestStreak || 0, streak);
    const gemValue = Math.floor(e.xp * (1 + Math.min(0.8, streak * 0.02)));
    gems.spawn(e.pos.clone(), gemValue);
    const col = e.elite || e.boss ? '#f0d060' : '#5cf2a0';
    vfx.burst(e.pos, col, e.boss ? 28 : e.elite ? 16 : 9);
    vfx.shockwave(e.pos, col, e.boss ? 7 : 2.8);
    if (e.boss) {
      vfx.addShake(0.65);
      vfx.confetti?.(e.pos);
      vfx.banner?.(`${e.boss} DEFEATED!`);
      vfx.toast(`${e.boss} DOWN!`);
      audio.boss();
      player.hp = Math.min(player.maxHp, player.hp + 30);
    } else if (streak === 5 || streak === 10 || streak === 25 || streak % 50 === 0) {
      vfx.toast(`🎄 ${streak} NICE STREAK!`);
      if (streak >= 25) vfx.banner?.(`${streak} NICE STREAK!`);
      vfx.addShake(0.2);
    }
    audio.hit();
  });
  window.__ssElapsed = elapsed;

  // Timed Christmas Eve events
  const minute = Math.floor(elapsed / 60);
  if (minute > 0 && minute !== lastEventMinute) {
    lastEventMinute = minute;
    const labels = [
      null,
      'MINUTE 1 — COAL STORM',
      'MINUTE 2 — JINGLE SIEGE',
      'MINUTE 3 — NAUGHTY PEAK',
      'MINUTE 4 — MIDNIGHT RUSH',
      'MINUTE 5 — DAWN BREAKS?',
    ];
    vfx.banner?.(labels[Math.min(minute, labels.length - 1)] || `MINUTE ${minute}`);
    vfx.addShake(0.3);
  }
  const funnelTick = Math.floor(elapsed / 45);
  if (funnelTick > 0 && funnelTick !== lastFunnelAnnounce) {
    lastFunnelAnnounce = funnelTick;
    vfx.banner?.('🎁 FUNNEL WAVE INBOUND');
  }

  // Boss announce
  for (const e of enemies.enemies) {
    if (e.boss && !announcedBosses.has(e.id)) {
      announcedBosses.add(e.id);
      vfx.banner?.(e.boss);
      vfx.toast(e.boss);
      vfx.addShake(0.45);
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

  if (player.regen > 0) player.hp = Math.min(player.maxHp, player.hp + player.regen * sdt);

  gems.update(sdt, moveState, player.pickup, (value) => {
    gainXp(value);
    audio.pickup();
  });

  // Stop the rest of this frame once a stocking stuffer is on screen,
  // so enemies, snow, and the camera do not keep moving behind it.
  if (leveling || paused) {
    scene.render();
    return;
  }

  world.updateSnow(sdt, moveState.position);

  if (heroLight) {
    heroLight.position.set(moveState.position.x, moveState.position.y + 7, moveState.position.z);
    heroLight.direction.set(0, -1, 0);
    heroLight.intensity = 0.85 + Math.min(0.55, moveState.speed / 40);
  }

  const cam = movement.cameraTarget();
  const lerpCam = 1 - Math.pow(0.001, dt);
  const lerpLook = 1 - Math.pow(0.0008, dt);
  camPos = Vector3.Lerp(camPos, cam.cam, lerpCam);
  camLook = Vector3.Lerp(camLook, cam.look, lerpLook);
  const fovTarget = 0.78 + Math.min(0.32, moveState.speed / 50) + (moveState.sliding ? 0.04 : 0);
  camera.fov += (fovTarget - camera.fov) * Math.min(1, dt * 5);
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
  santaShell?.setting("muted", m);
  e.currentTarget.textContent = m ? 'Unmute Carols' : 'Mute Carols';
});

santaShell = window.GGGShellAdapter?.connect("santa-survivors", {
  hint: "Keep moving while your attacks fend off enemies.",
  state: () => !running || leveling ? "start" : paused ? "paused" : "playing",
  pause() {
    if (!running || leveling || paused) return;
    paused = true;
    show("pause");
    santaShell?.update("pause");
  },
  resume() {
    if (!paused || leveling) return;
    paused = false;
    show("play");
    santaShell?.update("resume");
  },
  restart: startRun,
  getScore: () => player?.kills || 0,
  isMuted: audio.isMuted,
  mute(value) {
    if (audio.isMuted() !== value) audio.toggleMute();
    const button = document.getElementById("mute-btn");
    if (button) button.textContent = value ? "Unmute Carols" : "Mute Carols";
  }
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
  if (running || document.body.classList.contains('ss-hold')) return;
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
