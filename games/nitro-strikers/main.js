import {
  MeshBuilder,
  StandardMaterial,
  Color3,
  Vector3,
  Quaternion,
} from './vendor/babylon.js';
import { createEngineAndScene, initHavok, teleportBody, applyBodyImpulse, applyBodyAngularImpulse, SIM_DT } from './src/physics.js';
import { createArena, ARENA } from './src/arena.js';
import { createBall, BALL_RADIUS } from './src/ball.js';
import { createCar } from './src/car.js';
import { createArenaCamera } from './src/camera.js';
import { createInputManager } from './src/input.js';
import { createBotController } from './src/ai.js';
import { createBattleManager, BATTLE_GADGETS } from './src/rumble.js';
import { createAudioEngine } from './src/audio.js';

const SAVE_PROFILE_KEY = 'nitro-strikers:profile';
const SAVE_SETTINGS_KEY = 'nitro-strikers:settings';

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : { ...fallback };
  } catch {
    return { ...fallback };
  }
}

function saveJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch { /* ignore */ }
}

const defaultProfile = {
  wins: 0,
  goals: 0,
  saves: 0,
  aerials: 0,
  demos: 0,
  topShotKph: 0,
  chassis: 'vanguard',
  trimHex: '#00e5ff',
  boostHex: '#38bdf8',
};

const defaultSettings = {
  mode: 'soccer',
  teamSize: 2,
  difficulty: 'allstar',
  duration: 180,
  team: 0,
  ballCamDefault: false,
  cameraShake: true,
  music: true,
  sfx: true,
};

const profile = loadJson(SAVE_PROFILE_KEY, defaultProfile);
const settings = loadJson(SAVE_SETTINGS_KEY, defaultSettings);

const canvas = document.getElementById('renderCanvas');
const loadingOverlay = document.getElementById('loading-overlay');
const loadingStatus = document.getElementById('loading-status');
const loadingProgress = document.getElementById('loading-progress');
const lobbyScreen = document.getElementById('lobby-screen');
const controlsModal = document.getElementById('controls-modal');
const hudEl = document.getElementById('hud');
const pauseScreen = document.getElementById('pause-screen');
const postmatchScreen = document.getElementById('postmatch-screen');

// HUD refs
const elScoreCobalt = document.getElementById('score-cobalt');
const elScoreSolar = document.getElementById('score-solar');
const elMatchClock = document.getElementById('match-clock');
const elModeBadge = document.getElementById('mode-badge');
const elZeroClockTag = document.getElementById('zero-clock-tag');
const elBoostValue = document.getElementById('boost-value');
const elBoostArc = document.getElementById('boost-arc');
const elSpeedValue = document.getElementById('speed-value');
const elSupersonic = document.getElementById('supersonic-tag');
const elHudGoals = document.getElementById('hud-goals');
const elHudSaves = document.getElementById('hud-saves');
const elHudPts = document.getElementById('hud-pts');
const elCenterCallout = document.getElementById('center-callout');
const elCalloutMain = document.getElementById('callout-main');
const elCalloutSub = document.getElementById('callout-sub');
const elMedalFeed = document.getElementById('medal-feed');
const elBattleSlot = document.getElementById('battle-slot');
const elGadgetRingFill = document.getElementById('gadget-ring-fill');
const elGadgetIcon = document.getElementById('gadget-icon');
const elGadgetStatus = document.getElementById('gadget-status');
const elGadgetName = document.getElementById('gadget-name');
const elGadgetHint = document.getElementById('gadget-hint');
const elTouchItem = document.getElementById('touch-item');
const btnBallCam = document.getElementById('btn-ballcam');
const btnMute = document.getElementById('btn-mute');
const btnResetBall = document.getElementById('btn-reset-ball');

const BOT_NAMES_COBALT = ['Viper', 'Apex', 'Pulse'];
const BOT_NAMES_SOLAR = ['Blaze', 'Magma', 'Fury'];

const KICKOFF_SLOTS = [
  { x: -20.4, z: -35.2, yaw: 0.50 },
  { x: 20.4, z: -35.2, yaw: -0.50 },
  { x: -32.0, z: -48.5, yaw: 0.18 },
  { x: 32.0, z: -48.5, yaw: -0.18 },
  { x: 0, z: -56.0, yaw: 0 },
];

const RESPAWN_SPOTS = [
  { x: -34, z: -68 },
  { x: 34, z: -68 },
  { x: -18, z: -72 },
  { x: 18, z: -72 },
  { x: 0, z: -70 },
];

function pickKickoffSlot(teamIndex, teamSize) {
  if (teamSize <= 1) return KICKOFF_SLOTS[4];
  if (teamSize === 2) return KICKOFF_SLOTS[teamIndex] || KICKOFF_SLOTS[0];
  return [KICKOFF_SLOTS[2], KICKOFF_SLOTS[3], KICKOFF_SLOTS[4]][teamIndex] || KICKOFF_SLOTS[4];
}

(async function boot() {
  loadingProgress.style.width = '40%';
  const { engine, scene, backend } = await createEngineAndScene(canvas);
  loadingStatus.textContent = 'Loading Havok Physics WASM…';
  loadingProgress.style.width = '75%';

  const physics = await initHavok(scene);
  if (!physics.ok) {
    loadingStatus.textContent = 'Havok physics failed to start. Try reloading.';
  } else {
    loadingStatus.textContent = 'Building Hyperion Dome stadium…';
  }
  loadingProgress.style.width = '100%';

  const arena = createArena(scene, physics);
  const ball = createBall(scene, physics);
  const arenaCam = createArenaCamera(scene);
  const inputMgr = createInputManager(canvas);
  const botAI = createBotController();
  const audio = createAudioEngine();

  const bodyToCar = new Map();
  let lastArenaBounceAudioAt = 0;

  // Explosion particle pool (lightweight Babylon spheres)
  const fxParticles = [];
  const fxMatCache = new Map();
  function getFxMat(color) {
    const key = `${color.r.toFixed(2)}_${color.g.toFixed(2)}_${color.b.toFixed(2)}`;
    if (!fxMatCache.has(key)) {
      const m = new StandardMaterial(`fx_${key}`, scene);
      m.emissiveColor = color;
      m.diffuseColor = color;
      m.disableLighting = true;
      fxMatCache.set(key, m);
    }
    return fxMatCache.get(key);
  }

  function spawnExplosion(pos, color, count = 16) {
    const mat = getFxMat(color);
    for (let i = 0; i < count; i++) {
      if (fxParticles.length > 72) {
        const old = fxParticles.shift();
        old.mesh.dispose();
      }
      const sp = MeshBuilder.CreateSphere('fx', { diameter: 0.65 + Math.random() * 0.9, segments: 6 }, scene);
      sp.position.copyFrom(pos);
      sp.material = mat;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.65;
      const spd = 12 + Math.random() * 24;
      fxParticles.push({
        mesh: sp,
        vel: new Vector3(Math.cos(theta) * Math.sin(phi) * spd, Math.cos(phi) * spd + 5, Math.sin(theta) * Math.sin(phi) * spd),
        life: 0.55 + Math.random() * 0.45,
        maxLife: 1.0,
      });
    }
  }

  function addToast(text, tone = 'cobalt') {
    const div = document.createElement('div');
    div.className = `medal-toast ${tone}`;
    div.textContent = text;
    elMedalFeed.prepend(div);
    while (elMedalFeed.children.length > 4) elMedalFeed.lastChild.remove();
    setTimeout(() => div.remove(), 2600);
  }

  const battleMgr = createBattleManager(scene, physics, audio, addToast);

  // Match state
  let phase = 'lobby'; // lobby | countdown | playing | goal_replay | paused | postmatch
  let phaseBeforePause = 'playing';
  let cars = [];
  let playerCar = null;
  let score = [0, 0];
  let matchTimer = 180;
  let overtime = false;
  let countdownTimer = 0;
  let lastBeepSecond = 4;
  let replayTimer = 0;
  let firstTouchAwarded = false;
  let lastShotBannerKph = 0;
  let elapsed = 0;
  let kickoffLive = false;
  let kickoffStallTimer = 0;
  const pendingBallHits = new Map();
  let lobbyShowcaseCar = createCar(scene, { ok: false }, {
    id: 'showcase',
    name: 'Showcase',
    team: settings.team,
    isPlayer: false,
    chassis: profile.chassis,
    trimHex: profile.trimHex,
    boostHex: profile.boostHex,
  });
  lobbyShowcaseCar.spawnAt(new Vector3(0, 0.65, 0), 0.35, 100);

  function rebuildProfileStatsUI() {
    document.getElementById('stat-wins').textContent = profile.wins;
    document.getElementById('stat-goals').textContent = profile.goals;
    document.getElementById('stat-saves').textContent = profile.saves;
    document.getElementById('stat-aerials').textContent = profile.aerials;
    document.getElementById('stat-demos').textContent = profile.demos;
    document.getElementById('stat-topshot').textContent = profile.topShotKph;
  }

  function rebuildShowcaseCar() {
    if (lobbyShowcaseCar?.root) lobbyShowcaseCar.root.dispose();
    lobbyShowcaseCar = createCar(scene, { ok: false }, {
      id: 'showcase',
      name: 'Showcase',
      team: settings.team,
      isPlayer: false,
      chassis: profile.chassis,
      trimHex: profile.trimHex,
      boostHex: profile.boostHex,
    });
    lobbyShowcaseCar.spawnAt(new Vector3(0, 0.65, 0), 0.35, 100);
    lobbyShowcaseCar.root.setEnabled(phase === 'lobby');
  }

  function disposeMatchCars() {
    bodyToCar.clear();
    for (const c of cars) {
      if (c.aggregate) c.aggregate.dispose();
      if (c.root) c.root.dispose();
    }
    cars = [];
    playerCar = null;
  }

  function setupKickoffPositions() {
    arena.resetPads();
    ball.reset(new Vector3(0, BALL_RADIUS + 0.06, 0));
    battleMgr.clearEffects();
    firstTouchAwarded = false;

    const teamCounts = [0, 0];
    const teamSize = settings.mode === 'freeplay' ? 1 : Number(settings.teamSize);
    for (const car of cars) {
      const slotIdx = teamCounts[car.team]++;
      const slot = pickKickoffSlot(slotIdx, teamSize);
      const zSign = car.team === 0 ? 1 : -1;
      const pos = new Vector3(slot.x * zSign, 0.68, slot.z * zSign);
      const yaw = car.team === 0 ? slot.yaw : Math.PI + slot.yaw;
      car.spawnAt(pos, yaw, settings.mode === 'freeplay' ? 100 : 33);
      car.battleItem = null;
      car.battleChargeTimer = 10.0;
    }
    kickoffLive = settings.mode !== 'freeplay';
    kickoffStallTimer = 8.0;
    pendingBallHits.clear();

    if (playerCar) arenaCam.snapTo(playerCar, ball.pos);
  }

  function startMatch() {
    scene.physicsEnabled = false;
    audio.unlock();
    audio.setMusicEnabled(settings.music);
    audio.setSfxEnabled(settings.sfx);

    lobbyShowcaseCar.root.setEnabled(false);
    disposeMatchCars();
    botAI.clear();
    battleMgr.clearEffects();

    const isFreeplay = settings.mode === 'freeplay';
    const perTeam = isFreeplay ? 1 : Number(settings.teamSize);

    // Spawn Cobalt (team 0) and Solar (team 1)
    for (let t = 0; t < (isFreeplay ? 1 : 2); t++) {
      for (let i = 0; i < perTeam; i++) {
        const isHuman = (t === Number(settings.team) && i === 0) || (isFreeplay && i === 0);
        const botNamePool = t === 0 ? BOT_NAMES_COBALT : BOT_NAMES_SOLAR;
        const car = createCar(scene, physics, {
          id: `t${t}_${i}`,
          name: isHuman ? 'YOU' : botNamePool[i % botNamePool.length],
          team: isHuman ? Number(settings.team) : t,
          isPlayer: isHuman,
          chassis: isHuman ? profile.chassis : ['vanguard', 'razorback', 'titan'][(i + t) % 3],
          trimHex: isHuman ? profile.trimHex : (t === 0 ? '#00e5ff' : '#ff7a1a'),
          boostHex: isHuman ? profile.boostHex : (t === 0 ? '#38bdf8' : '#fb923c'),
        });
        cars.push(car);
        if (car.aggregate?.body) {
          bodyToCar.set(car.aggregate.body, car);
          car.aggregate.body.getCollisionObservable().add((ev) => {
            const otherBody = ev.collider === car.aggregate.body ? ev.collidedAgainst : ev.collider;
            const otherCar = bodyToCar.get(otherBody);
            if (otherCar && otherCar !== car) {
              physics.stats.collisionEvents += 1;
              handleCarCarContact(car, otherCar, ev.point, ev.normal);
            }
          });
        }
        if (isHuman) playerCar = car;
      }
    }

    score = [0, 0];
    overtime = false;
    matchTimer = isFreeplay ? 0 : Number(settings.duration);

    lobbyScreen.hidden = true;
    controlsModal.hidden = true;
    pauseScreen.hidden = true;
    postmatchScreen.hidden = true;
    hudEl.hidden = false;

    arenaCam.setBallCam(settings.ballCamDefault);
    btnBallCam.classList.toggle('active', arenaCam.isBallCam());
    btnBallCam.textContent = arenaCam.isBallCam() ? '🎥 BALL CAM' : '🎥 CAR CAM';

    const isBattle = settings.mode === 'battle';
    elBattleSlot.hidden = !isBattle;
    elTouchItem.hidden = !isBattle;
    btnResetBall.hidden = !isFreeplay;
    elModeBadge.textContent = isBattle ? 'BATTLE' : isFreeplay ? 'FREE PLAY' : 'SOCCER';
    elZeroClockTag.hidden = true;

    inputMgr.showTouchControlsIfNeeded(false);
    setupKickoffPositions();

    if (isFreeplay) {
      scene.physicsEnabled = true;
      phase = 'playing';
      elCenterCallout.hidden = true;
    } else {
      scene.physicsEnabled = false;
      phase = 'countdown';
      countdownTimer = 3.0;
      lastBeepSecond = 4;
      elCenterCallout.hidden = false;
      elCalloutMain.textContent = '3';
      elCalloutSub.textContent = isBattle ? 'BATTLE MODE — GADGETS IN 10s' : 'GET READY FOR KICKOFF';
    }
    updateScoreAndClockUI();
  }

  function formatClock(sec) {
    if (settings.mode === 'freeplay') return '∞';
    const s = Math.max(0, Math.ceil(sec));
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return `${overtime ? '+' : ''}${mins}:${rem < 10 ? '0' : ''}${rem}`;
  }

  function updateScoreAndClockUI() {
    elScoreCobalt.textContent = String(score[0]);
    elScoreSolar.textContent = String(score[1]);
    elMatchClock.textContent = formatClock(matchTimer);
    if (playerCar) {
      elHudGoals.textContent = String(playerCar.goals);
      elHudSaves.textContent = String(playerCar.saves);
      elHudPts.textContent = String(playerCar.score);
    }
  }

  function showCallout(main, sub, color = '#00e5ff') {
    elCenterCallout.hidden = false;
    elCalloutMain.textContent = main;
    elCalloutMain.style.color = color;
    elCalloutSub.textContent = sub || '';
  }

  function finishMatch() {
    phase = 'postmatch';
    hudEl.hidden = true;
    pauseScreen.hidden = true;
    postmatchScreen.hidden = false;
    audio.updateContinuous(0, false, false);

    const cobaltWin = score[0] >= score[1];
    const playerWon = playerCar && ((playerCar.team === 0 && score[0] > score[1]) || (playerCar.team === 1 && score[1] > score[0]));
    if (playerWon) profile.wins += 1;
    saveJson(SAVE_PROFILE_KEY, profile);
    rebuildProfileStatsUI();

    document.getElementById('post-mode-tag').textContent =
      `${settings.mode === 'battle' ? 'BATTLE MODE' : 'SOCCER MODE'} FINAL${overtime ? ' · OVERTIME' : ''}`;
    const winnerEl = document.getElementById('post-winner');
    winnerEl.textContent = cobaltWin ? 'COBALT SURGE WINS!' : 'SOLAR BLAZE WINS!';
    winnerEl.style.color = cobaltWin ? '#00e5ff' : '#ff7a1a';

    document.getElementById('post-score-cobalt').textContent = String(score[0]);
    document.getElementById('post-score-solar').textContent = String(score[1]);
    document.getElementById('btn-post-switch').textContent =
      settings.mode === 'battle' ? 'Switch to Soccer' : 'Switch to Battle';

    const sorted = [...cars].sort((a, b) => b.score - a.score);
    const topScore = sorted[0]?.score || 0;
    const tbody = document.getElementById('post-scoreboard-body');
    tbody.innerHTML = '';
    for (const c of sorted) {
      const tr = document.createElement('tr');
      tr.className = `${c.team === 0 ? 'is-cobalt' : 'is-solar'}${c.isPlayer ? ' is-player' : ''}`;
      const mvp = c.score === topScore && topScore > 0 ? ' 👑' : '';
      tr.innerHTML = `<td>${c.name}${mvp}</td><td>${c.score}</td><td>${c.goals}</td><td>${c.assists}</td><td>${c.saves}</td><td>${c.shots}</td><td>${c.demos}</td>`;
      tbody.appendChild(tr);
    }
  }

  function handleGoalScored(scoringTeam) {
    if (phase !== 'playing') return;
    const isFreeplay = settings.mode === 'freeplay';
    const ballSpeedKph = Math.round(ball.speed * 3.6);
    lastShotBannerKph = Math.max(ballSpeedKph, lastShotBannerKph);

    // Goal explosion blast wave launches all living cars outward!
    const blastCenter = ball.pos.clone();
    spawnExplosion(blastCenter, scoringTeam === 0 ? new Color3(0, 0.9, 1) : new Color3(1, 0.48, 0.1), 28);
    audio.playGoalExplosion();
    if (settings.cameraShake) arenaCam.addShake(0.95);

    for (const c of cars) {
      if (!c.alive) continue;
      const outDir = c.pos.subtract(blastCenter);
      if (outDir.lengthSquared() < 0.1) outDir.set(0, 1, 0);
      outDir.normalize();
      c.grounded = false;
      c.jumpGrace = 0.25;
      c.impactSpinTimer = 2.5;
      const blastDelta = outDir.scale(34).add(new Vector3(0, 14, 0));
      c.vel.addInPlace(blastDelta);
      if (c.aggregate?.body) {
        applyBodyImpulse(c.aggregate.body, blastDelta.scale(c.mass), c.pos);
        applyBodyAngularImpulse(
          c.aggregate.body,
          new Vector3((Math.random() - 0.5) * 900, (Math.random() - 0.5) * 900, (Math.random() - 0.5) * 900),
        );
      }
    }

    ball.setVisible(false);

    if (isFreeplay) {
      showCallout('GOAL!', `${ballSpeedKph} KPH`, scoringTeam === 0 ? '#00e5ff' : '#ff7a1a');
      phase = 'goal_replay';
      replayTimer = 2.0;
      return;
    }

    score[scoringTeam] += 1;

    // Attribute goal & assist
    let scorer = ball.lastTouchCar && ball.lastTouchTeam === scoringTeam ? ball.lastTouchCar : null;
    if (scorer) {
      scorer.goals += 1;
      scorer.score += 100;
      if (scorer.isPlayer) {
        profile.goals += 1;
        profile.topShotKph = Math.max(profile.topShotKph, ballSpeedKph);
        saveJson(SAVE_PROFILE_KEY, profile);
      }
    }
    if (ball.prevTouchCar && ball.prevTouchTeam === scoringTeam && ball.prevTouchCar !== scorer) {
      ball.prevTouchCar.assists += 1;
      ball.prevTouchCar.score += 50;
    }

    const scorerName = scorer ? scorer.name : (scoringTeam === 0 ? 'COBALT SURGE' : 'SOLAR BLAZE');
    showCallout(
      scoringTeam === 0 ? 'COBALT SCORED!' : 'SOLAR SCORED!',
      `${scorerName} · ${ballSpeedKph} KPH`,
      scoringTeam === 0 ? '#00e5ff' : '#ff7a1a',
    );
    updateScoreAndClockUI();

    phase = 'goal_replay';
    replayTimer = 3.0;
  }

  function computeCarBallOBBContact(car, ballPos) {
    const yOffset = 0.10;
    const center = car.pos.add(car.up.scale(yOffset));
    const rel = ballPos.subtract(center);
    const lx = Vector3.Dot(rel, car.right);
    const ly = Vector3.Dot(rel, car.up);
    const lz = Vector3.Dot(rel, car.forward);

    const hx = car.spec.bodyW * 0.52;
    const hy = (car.spec.bodyH + car.spec.cabinH * 0.5) * 0.55;
    const hz = car.spec.bodyL * 0.52;

    const cx = Math.max(-hx, Math.min(hx, lx));
    const cy = Math.max(-hy, Math.min(hy, ly));
    const cz = Math.max(-hz, Math.min(hz, lz));

    const contactPt = center
      .add(car.right.scale(cx))
      .add(car.up.scale(cy))
      .add(car.forward.scale(cz));
    const outVec = ballPos.subtract(contactPt);
    const dist = outVec.length();
    let obbNormal;
    if (dist > 1e-4) {
      obbNormal = outVec.scale(1 / dist);
    } else if (rel.lengthSquared() > 1e-4) {
      obbNormal = rel.clone().normalize();
    } else {
      obbNormal = car.forward.clone();
    }

    return {
      hit: dist <= BALL_RADIUS + 0.16,
      contactPt,
      obbNormal,
      lx,
      ly,
      lz,
      hx,
      hy,
      hz,
    };
  }

  function isRoofCarry(car, obb) {
    const relSpeed = ball.vel.subtract(car.vel).length();
    const onRoof = obb.ly > obb.hy * 0.12
      && Math.abs(obb.lx) < obb.hx * 0.95
      && obb.lz > -obb.hz * 0.55
      && obb.lz < obb.hz * 0.85;
    const airHood = !car.grounded
      && ball.pos.y > car.pos.y + 0.35
      && Vector3.Distance(car.pos, ball.pos) < BALL_RADIUS + car.spec.hitRadius + 0.55;
    const attacking = car.dodgePowerTimer > 0.12 || car.jumpDirTimer > 0.22;
    return (onRoof || airHood) && relSpeed < 11.5 && !attacking && obb.hit;
  }

  function tryFlipReset(car, obb) {
    if (car.grounded || car.hasFlip) return;
    const toBall = ball.pos.subtract(car.pos);
    const dist = toBall.length();
    if (dist < 0.2) return;
    const toBallN = toBall.scale(1 / dist);
    const wheelsFaceBall = Vector3.Dot(car.up.scale(-1), toBallN) > 0.70;
    const underside = obb.ly < -obb.hy * 0.05;
    const close = dist < BALL_RADIUS + car.spec.bodyH + 1.25;
    if (wheelsFaceBall && underside && close && car.up.y > -0.05) {
      car.hasFlip = true;
      car.flipWindow = 1.35;
      if (car.isPlayer) addToast('FLIP RESET! +25', 'gold');
      car.score += 25;
    }
  }

  function computeCarBallStrike(car, contactPt, contactNormal) {
    const obb = computeCarBallOBBContact(car, ball.pos);
    const toBall = ball.pos.subtract(car.pos);
    let surfNormal = obb.obbNormal.clone();
    if (contactNormal) {
      const cn = contactNormal.clone();
      if (Vector3.Dot(cn, toBall) < 0) cn.scaleInPlace(-1);
      if (cn.lengthSquared() > 1e-4) {
        cn.normalize();
        surfNormal = surfNormal.scale(0.55).add(cn.scale(0.45)).normalize();
      }
    }

    const havokCurVel = ball.vel.clone();
    if (ball.aggregate?.body) ball.aggregate.body.getLinearVelocityToRef(havokCurVel);

    const rel = havokCurVel.subtract(car.vel);
    const closing = Math.max(0, -Vector3.Dot(rel, surfNormal));
    const carAlong = Math.max(0, Vector3.Dot(car.vel, surfNormal));
    const soft = car.grounded && closing < 7.5 && car.dodgePowerTimer <= 0 && car.jumpDirTimer <= 0.08 && rel.length() < 10;

    let strikeDir = surfNormal.clone();
    if (car.dodgePowerTimer > 0 && car.dodgeDir.lengthSquared() > 0.1) {
      strikeDir = car.dodgeDir.scale(0.62).add(surfNormal.scale(0.38)).normalize();
    } else if (car.jumpDirTimer > 0 && car.lastJumpDir.lengthSquared() > 0.1) {
      strikeDir = car.lastJumpDir.scale(0.40).add(surfNormal.scale(0.60)).normalize();
    }

    const isRoofHit = obb.ly > obb.hy + BALL_RADIUS * 0.42 && Math.abs(obb.lx) < obb.hx && Math.abs(obb.lz) < obb.hz;
    if (isRoofHit && (car.dodgePowerTimer > 0 || car.jumpDirTimer > 0.18)) {
      strikeDir.y = Math.max(0.42 * car.spec.flickScale, Math.min(0.74, strikeDir.y + 0.16));
      strikeDir.normalize();
    } else if (car.grounded && !soft) {
      strikeDir.y = Math.max(0.02, Math.min(0.18, strikeDir.y * 0.4 + 0.06));
      strikeDir.normalize();
    }

    let transfer = closing * 0.50 + carAlong * 0.26;
    if (car.dodgePowerTimer > 0) transfer += 9.2 * car.spec.flickScale;
    else if (car.jumpDirTimer > 0) transfer += 3.0;
    transfer *= car.spec.shotScale;
    if (car.powerRamTimer > 0) transfer *= 1.55;

    let targetVel;
    if (soft) {
      targetVel = Vector3.Lerp(havokCurVel, car.vel.add(surfNormal.scale(2.1)), 0.58);
    } else {
      const bounce = closing > 0.4 ? surfNormal.scale(closing * 0.38) : Vector3.Zero();
      targetVel = havokCurVel.add(bounce).add(strikeDir.scale(transfer));
    }
    const tSpd = targetVel.length();
    if (tSpd > 72) targetVel.scaleInPlace(72 / tSpd);

    const impactRatio = Math.max(0, Math.min(1, (closing + car.speed * 0.25) / 45));
    const spinScale = 0.28 + impactRatio * 0.7;
    const cutSpin = Vector3.Cross(strikeDir, car.vel.subtract(havokCurVel)).scale(0.38 * spinScale);
    const sideSlice = Vector3.Up().scale((-obb.lx / (obb.hx || 1)) * car.speed * 0.22 * spinScale);
    const flipSpin = car.dodgePowerTimer > 0 ? car.flipSpinAxis.scale(5.2 * spinScale) : Vector3.Zero();
    const spinVec = cutSpin.add(sideSlice).add(flipSpin);
    const spLen = spinVec.length();
    if (spLen > 28) spinVec.scaleInPlace(28 / spLen);

    return {
      car,
      obb,
      usePt: contactPt ? contactPt.clone() : obb.contactPt,
      surfNormal,
      targetVel,
      spinVec,
      closing,
      soft,
      weight: Math.max(0.35, closing * car.spec.fiftyScale + car.speed * 0.18),
      incomingVel: havokCurVel,
    };
  }

  function applyBallStrike(strike, awardMedals) {
    const { car, usePt, surfNormal, targetVel, spinVec, closing, incomingVel } = strike;
    car.ballHitCooldown = strike.soft ? 0.035 : 0.055;
    physics.stats.carBallImpacts += 1;
    ball.unfreeze();
    kickoffLive = false;

    const deltaBallVel = targetVel.subtract(incomingVel);
    if (ball.aggregate?.body) {
      applyBodyImpulse(ball.aggregate.body, deltaBallVel.scale(ball.mass), usePt);
      ball.aggregate.body.setAngularVelocity(spinVec);
    }
    ball.vel.copyFrom(targetVel);
    ball.angVel.copyFrom(spinVec);
    ball.recordTouch(car);

    if (car.aggregate?.body) {
      applyBodyImpulse(
        car.aggregate.body,
        surfNormal.scale(-ball.mass * Math.min(16, closing) * car.spec.recoil),
        usePt,
      );
    }

    const shotKph = Math.round(targetVel.length() * 3.6);
    if (car.isPlayer) profile.topShotKph = Math.max(profile.topShotKph, shotKph);
    audio.playBallHit(Math.min(1, targetVel.length() / 42));
    if (car.isPlayer && settings.cameraShake && targetVel.length() > 26) arenaCam.addShake(0.24);

    if (!awardMedals) return;
    if (!firstTouchAwarded && settings.mode !== 'freeplay') {
      firstTouchAwarded = true;
      car.score += 10;
      if (car.isPlayer) addToast('FIRST TOUCH +10', 'cobalt');
    }
    if (!car.grounded && ball.pos.y > 5.5) {
      car.aerials += 1;
      car.score += 25;
      if (car.isPlayer) {
        profile.aerials += 1;
        addToast('AERIAL HIT +25', 'gold');
      }
    }
    const enemyZ = car.team === 0 ? ARENA.HZ : -ARENA.HZ;
    const ownZ = -enemyZ;
    if (Math.sign(targetVel.z) === Math.sign(enemyZ) && Math.abs(targetVel.z) > 14 && Math.abs(ball.pos.x + (targetVel.x / (targetVel.z || 1)) * (enemyZ - ball.pos.z)) < ARENA.GOAL_HALF_W + 2) {
      car.shots += 1;
      car.score += 10;
      if (car.isPlayer) addToast('SHOT ON GOAL +10', 'cobalt');
    } else if (Math.abs(ball.pos.z - ownZ) < 18 && Math.sign(incomingVel.z) === Math.sign(ownZ) && Math.sign(targetVel.z) !== Math.sign(ownZ)) {
      const epic = Math.abs(ball.pos.z - ownZ) < 6.5;
      car.saves += 1;
      car.score += epic ? 75 : 50;
      if (car.isPlayer) {
        profile.saves += 1;
        addToast(epic ? 'EPIC SAVE! +75' : 'SAVE! +50', 'gold');
      }
    }
  }

  function handleCarBallContact(car, contactPt, contactNormal) {
    if (!ball.visible || ball.spikedToCar || !car || !car.alive) return;
    pendingBallHits.set(car, {
      point: contactPt ? contactPt.clone() : null,
      normal: contactNormal ? contactNormal.clone() : null,
    });
  }

  function applyBallCarry(dt) {
    if (!ball.visible || ball.spikedToCar || ball.frozenTimer > 0) return;
    let carrier = null;
    let best = Infinity;
    for (const car of cars) {
      car.carryingBall = false;
      if (!car.alive) continue;
      const obb = computeCarBallOBBContact(car, ball.pos);
      if (!isRoofCarry(car, obb)) continue;
      const d = Vector3.Distance(car.pos, ball.pos);
      if (d < best) {
        best = d;
        carrier = car;
      }
    }
    if (!carrier) return;
    carrier.carryingBall = true;
    const hy = (carrier.spec.bodyH + carrier.spec.cabinH * 0.5) * 0.55;
    const carryPt = carrier.pos
      .add(carrier.up.scale(hy + BALL_RADIUS * 0.92))
      .add(carrier.forward.scale(0.42));
    const toCarry = carryPt.subtract(ball.pos);
    const desired = carrier.vel.add(toCarry.scale(carrier.grounded ? 9.5 : 7.2));
    const delta = desired.subtract(ball.vel).scale(Math.min(1, dt * 14));
    if (ball.aggregate?.body) {
      applyBodyImpulse(ball.aggregate.body, delta.scale(ball.mass), ball.pos);
    }
    ball.vel.addInPlace(delta);
    ball.recordTouch(carrier);
    kickoffLive = false;
  }

  function flushBallContacts() {
    if (!ball.visible || ball.spikedToCar) {
      pendingBallHits.clear();
      return;
    }

    for (const car of cars) {
      if (!car.alive || car.ballHitCooldown > 0) continue;
      const obb = computeCarBallOBBContact(car, ball.pos);
      if (obb.hit) handleCarBallContact(car, obb.contactPt, obb.obbNormal);
    }

    const strikes = [];
    for (const [car, hit] of pendingBallHits.entries()) {
      if (!car.alive) continue;
      if (car.spikesTimer > 0) {
        ball.spikedToCar = car;
        ball.recordTouch(car);
        if (car.isPlayer) addToast('BALL SPIKED!', 'gold');
        pendingBallHits.clear();
        return;
      }
      const obb = computeCarBallOBBContact(car, ball.pos);
      tryFlipReset(car, obb);
      if (car.carryingBall || isRoofCarry(car, obb)) continue;
      if (car.ballHitCooldown > 0) continue;
      strikes.push(computeCarBallStrike(car, hit.point, hit.normal));
    }
    pendingBallHits.clear();
    if (!strikes.length) return;

    if (strikes.length === 1) {
      applyBallStrike(strikes[0], true);
      return;
    }

    let acc = Vector3.Zero();
    let spin = Vector3.Zero();
    let wsum = 0;
    let best = strikes[0];
    for (const s of strikes) {
      acc.addInPlace(s.targetVel.scale(s.weight));
      spin.addInPlace(s.spinVec.scale(s.weight));
      wsum += s.weight;
      if (s.weight > best.weight) best = s;
    }
    const blended = acc.scale(1 / Math.max(0.001, wsum));
    let pinch = false;
    for (let i = 0; i < strikes.length; i++) {
      for (let j = i + 1; j < strikes.length; j++) {
        if (Vector3.Dot(strikes[i].surfNormal, strikes[j].surfNormal) < -0.22) pinch = true;
      }
    }
    if (pinch) {
      const axis = strikes[0].car.pos.subtract(strikes[1].car.pos);
      if (axis.lengthSquared() > 1e-4) {
        axis.normalize();
        const pinchDir = Vector3.Cross(axis, Vector3.Up());
        if (pinchDir.lengthSquared() > 1e-4) {
          pinchDir.normalize();
          if (Vector3.Dot(pinchDir, blended) < 0) pinchDir.scaleInPlace(-1);
          blended.addInPlace(pinchDir.scale(10 + best.closing * 0.22));
        }
      }
      blended.scaleInPlace(1.16);
      if (best.car.isPlayer) addToast('PINCH!', 'gold');
    }
    const spd = blended.length();
    if (spd > 76) blended.scaleInPlace(76 / spd);
    applyBallStrike({
      ...best,
      targetVel: blended,
      spinVec: spin.scale(1 / Math.max(0.001, wsum)),
    }, true);
    for (const s of strikes) {
      if (s.car !== best.car) s.car.ballHitCooldown = 0.05;
    }
  }

  function handleCarCarContact(a, b, point, normal) {
    if (!a || !b || a === b || !a.alive || !b.alive) return;
    const diff = b.pos.subtract(a.pos);
    const dist = diff.length();
    const dir = dist > 0.05 ? diff.scale(1 / dist) : (normal ? normal.clone().normalize() : new Vector3(1, 0, 0));

    const closingAB = Vector3.Dot(a.vel.subtract(b.vel), dir);
    const aDemosB = a.team !== b.team && ((a.isSupersonic && Vector3.Dot(dir, a.forward) > 0.45 && closingAB > 16) || a.powerRamTimer > 0);
    const bDemosA = a.team !== b.team && ((b.isSupersonic && Vector3.Dot(dir.scale(-1), b.forward) > 0.45 && closingAB < -16) || b.powerRamTimer > 0);

    if (aDemosB && !bDemosA) {
      spawnExplosion(b.pos, new Color3(1, 0.45, 0.1), 20);
      b.demolish();
      a.demos += 1;
      a.score += 30;
      if (a.isPlayer) {
        profile.demos += 1;
        addToast(`DEMOLISHED ${b.name}! +30`, 'solar');
      }
      if (b.isPlayer) addToast(`DEMOLISHED BY ${a.name}!`, 'solar');
      audio.playDemoExplosion();
      if (settings.cameraShake) arenaCam.addShake(0.6);
      if (ball.spikedToCar === b) ball.spikedToCar = null;
      return;
    }
    if (bDemosA && !aDemosB) {
      spawnExplosion(a.pos, new Color3(1, 0.45, 0.1), 20);
      a.demolish();
      b.demos += 1;
      b.score += 30;
      if (b.isPlayer) {
        profile.demos += 1;
        addToast(`DEMOLISHED ${a.name}! +30`, 'solar');
      }
      if (a.isPlayer) addToast(`DEMOLISHED BY ${b.name}!`, 'solar');
      audio.playDemoExplosion();
      if (settings.cameraShake) arenaCam.addShake(0.6);
      if (ball.spikedToCar === a) ball.spikedToCar = null;
      return;
    }

    // Physical Havok bump + angular spin impulse (guarded by cooldown)
    if (a.carBumpCooldown <= 0 && b.carBumpCooldown <= 0) {
      a.carBumpCooldown = 0.16;
      b.carBumpCooldown = 0.16;
      physics.stats.carCarImpacts += 1;

      const relVel = a.vel.subtract(b.vel);
      const closing = Math.max(4, Vector3.Dot(relVel, dir));
      const totalMass = a.mass + b.mass;
      const fifty = ((a.spec.fiftyScale || 1) + (b.spec.fiftyScale || 1)) * 0.5;
      const pushMag = (9.5 + closing * 0.42) * fifty;
      const impulseB = dir.scale(pushMag * (a.mass / totalMass) * b.mass).add(new Vector3(0, 2.2 * b.mass, 0));
      const impulseA = dir.scale(-pushMag * (b.mass / totalMass) * a.mass).add(new Vector3(0, 2.2 * a.mass, 0));
      const hitPt = point || a.pos.add(b.pos).scale(0.5);

      applyBodyImpulse(b.aggregate?.body, impulseB, hitPt);
      applyBodyImpulse(a.aggregate?.body, impulseA, hitPt);
      b.vel.addInPlace(impulseB.scale(1 / b.mass));
      a.vel.addInPlace(impulseA.scale(1 / a.mass));

      const spinAxis = Vector3.Cross(Vector3.Up(), dir);
      if (spinAxis.lengthSquared() < 1e-4) spinAxis.set(0, 1, 0);
      else spinAxis.normalize();
      applyBodyAngularImpulse(b.aggregate?.body, spinAxis.scale(180).add(new Vector3(0, 140, 0)));
      applyBodyAngularImpulse(a.aggregate?.body, spinAxis.scale(-180).add(new Vector3(0, -140, 0)));
      a.impactSpinTimer = 0.28;
      b.impactSpinTimer = 0.28;
    }
  }

  // Subscribe to Havok native ball collision callbacks
  if (ball.aggregate?.body) {
    ball.aggregate.body.getCollisionObservable().add((ev) => {
      physics.stats.collisionEvents += 1;
      const otherBody = ev.collider === ball.aggregate.body ? ev.collidedAgainst : ev.collider;
      const car = bodyToCar.get(otherBody);
      if (car) {
        const toBallDir = ball.pos.subtract(car.pos);
        let normal = null;
        if (ev.normal && Number.isFinite(ev.normal.x) && Number.isFinite(ev.normal.y) && Number.isFinite(ev.normal.z) && ev.normal.lengthSquared() > 1e-4) {
          normal = ev.normal.clone().normalize();
          if (Vector3.Dot(normal, toBallDir) < 0) normal.scaleInPlace(-1);
        } else if (toBallDir.lengthSquared() > 1e-4) {
          normal = toBallDir.normalize();
        } else {
          normal = new Vector3(0, 1, 0);
        }
        handleCarBallContact(car, ev.point, normal);
      } else if (ev.type === 'COLLISION_STARTED' && (ev.impulse || 0) > 120) {
        physics.stats.arenaImpacts += 1;
        const nowMs = performance.now();
        if (phase === 'playing' && nowMs - lastArenaBounceAudioAt > 90) {
          lastArenaBounceAudioAt = nowMs;
          audio.playBallHit(Math.min(0.85, (ev.impulse || 120) / 800));
        }
      }
    });
  }

  function resolveCarBallCollisions() {
    flushBallContacts();
  }

  function resolveCarCarCollisions() {
    for (let i = 0; i < cars.length; i++) {
      const a = cars[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < cars.length; j++) {
        const b = cars[j];
        if (!b.alive) continue;
        const diff = b.pos.subtract(a.pos);
        const dist = diff.length();
        const reach = (a.spec.hitRadius + b.spec.hitRadius) * 0.92;
        if (dist >= reach) continue;
        const dir = dist > 0.05 ? diff.scale(1 / dist) : new Vector3(1, 0, 0);
        handleCarCarContact(a, b, a.pos.add(b.pos).scale(0.5), dir);
      }
    }
  }

  function updateBoostPadsForCars() {
    for (const car of cars) {
      if (!car.alive || car.boost >= 99.5) continue;
      for (const pad of arena.boostPads) {
        if (!pad.active) continue;
        if (car.pos.y > 3.2) continue;
        const dx = car.pos.x - pad.x;
        const dz = car.pos.z - pad.z;
        if (dx * dx + dz * dz < pad.radiusSq) {
          pad.active = false;
          pad.timer = pad.respawnTime;
          pad.orb.setEnabled(false);
          car.boost = Math.min(100, car.boost + pad.amount);
          if (car.isPlayer) audio.playBoostPad(pad.big);
        }
      }
    }
  }

  function updateBattleSlotUI() {
    if (settings.mode !== 'battle' || !playerCar) return;
    if (playerCar.battleItem) {
      elBattleSlot.classList.add('ready');
      elGadgetRingFill.style.strokeDashoffset = '0';
      elGadgetIcon.textContent = playerCar.battleItem.icon;
      elGadgetStatus.textContent = 'READY [F]';
      elGadgetName.textContent = playerCar.battleItem.name;
      elGadgetHint.textContent = playerCar.battleItem.hint;
    } else if (playerCar.spikesTimer > 0 || playerCar.powerRamTimer > 0 || playerCar.tornadoTimer > 0 || playerCar.magnetTimer > 0) {
      const activeDur = Math.max(playerCar.spikesTimer, playerCar.powerRamTimer, playerCar.tornadoTimer, playerCar.magnetTimer);
      elBattleSlot.classList.add('ready');
      elGadgetRingFill.style.strokeDashoffset = String(214 * (1 - activeDur / 6.5));
      elGadgetStatus.textContent = 'ACTIVE';
      elGadgetName.textContent = `${activeDur.toFixed(1)}s`;
      elGadgetHint.textContent = 'Power active!';
    } else {
      elBattleSlot.classList.remove('ready');
      const pct = 1 - Math.max(0, Math.min(1, playerCar.battleChargeTimer / 10.0));
      elGadgetRingFill.style.strokeDashoffset = String(214 * (1 - pct));
      const spinIdx = Math.floor(elapsed * 12) % BATTLE_GADGETS.length;
      elGadgetIcon.textContent = playerCar.battleChargeTimer < 1.2 ? BATTLE_GADGETS[spinIdx].icon : '⚡';
      elGadgetStatus.textContent = playerCar.battleChargeTimer < 1.2 ? 'ROLLING…' : 'CHARGING';
      elGadgetName.textContent = `${Math.ceil(playerCar.battleChargeTimer)}s`;
      elGadgetHint.textContent = 'Battle Gadget';
    }
  }

  function updatePlayerHudUI() {
    if (!playerCar) return;
    const boostInt = Math.round(playerCar.boost);
    elBoostValue.textContent = String(boostInt);
    elBoostArc.style.strokeDasharray = `${(boostInt / 100) * 235} 315`;
    elSpeedValue.textContent = String(Math.round(playerCar.speed * 3.6));
    elSupersonic.hidden = !playerCar.isSupersonic;
    updateBattleSlotUI();
    updateScoreAndClockUI();
  }

  function pauseMatch() {
    if (phase !== 'playing' && phase !== 'countdown') return;
    phaseBeforePause = phase;
    phase = 'paused';
    scene.physicsEnabled = false;
    pauseScreen.hidden = false;
    inputMgr.clearAllInputs();
    audio.updateContinuous(0, false, false);
    document.getElementById('pause-mode-info').textContent =
      `${settings.mode === 'battle' ? 'Battle Mode' : settings.mode === 'freeplay' ? 'Free Play' : 'Soccer Mode'} · ${settings.teamSize}v${settings.teamSize}`;
    document.getElementById('opt-ballcam').checked = arenaCam.isBallCam();
    document.getElementById('opt-shake').checked = settings.cameraShake;
    document.getElementById('opt-music').checked = settings.music;
    document.getElementById('opt-sfx').checked = settings.sfx;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseMatch();
  });

  function resumeMatch() {
    if (phase !== 'paused') return;
    phase = phaseBeforePause;
    scene.physicsEnabled = phase === 'playing' || phase === 'goal_replay';
    pauseScreen.hidden = true;
  }

  function returnToLobby() {
    phase = 'lobby';
    scene.physicsEnabled = false;
    pauseScreen.hidden = true;
    postmatchScreen.hidden = true;
    hudEl.hidden = true;
    elCenterCallout.hidden = true;
    lobbyScreen.hidden = false;
    audio.updateContinuous(0, false, false);
    disposeMatchCars();
    battleMgr.clearEffects();
    ball.reset(new Vector3(0, BALL_RADIUS + 0.06, 0));
    ball.setVisible(false);
    rebuildShowcaseCar();
  }

  // Bind Lobby UI
  document.querySelectorAll('.mode-card').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === settings.mode);
    btn.addEventListener('click', () => {
      audio.unlock();
      settings.mode = btn.dataset.mode;
      saveJson(SAVE_SETTINGS_KEY, settings);
      document.querySelectorAll('.mode-card').forEach((b) => b.classList.toggle('active', b === btn));
      document.getElementById('match-config-grid').classList.toggle('is-freeplay', settings.mode === 'freeplay');
    });
  });
  document.getElementById('match-config-grid').classList.toggle('is-freeplay', settings.mode === 'freeplay');

  document.querySelectorAll('.segmented').forEach((group) => {
    const key = group.dataset.setting;
    group.querySelectorAll('button').forEach((btn) => {
      btn.classList.toggle('active', String(settings[key]) === btn.dataset.value);
      btn.addEventListener('click', () => {
        audio.unlock();
        const raw = btn.dataset.value;
        settings[key] = key === 'difficulty' ? raw : Number(raw);
        saveJson(SAVE_SETTINGS_KEY, settings);
        group.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b === btn));
        if (key === 'team') rebuildShowcaseCar();
      });
    });
  });

  document.querySelectorAll('.chassis-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.chassis === profile.chassis);
    btn.addEventListener('click', () => {
      audio.unlock();
      profile.chassis = btn.dataset.chassis;
      saveJson(SAVE_PROFILE_KEY, profile);
      document.querySelectorAll('.chassis-btn').forEach((b) => b.classList.toggle('active', b === btn));
      rebuildShowcaseCar();
    });
  });

  document.querySelectorAll('#trim-swatches .swatch').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.color === profile.trimHex);
    btn.addEventListener('click', () => {
      audio.unlock();
      profile.trimHex = btn.dataset.color;
      saveJson(SAVE_PROFILE_KEY, profile);
      document.querySelectorAll('#trim-swatches .swatch').forEach((b) => b.classList.toggle('active', b === btn));
      lobbyShowcaseCar.setColors(profile.trimHex, profile.boostHex);
    });
  });

  document.querySelectorAll('#boost-swatches .swatch').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.color === profile.boostHex);
    btn.addEventListener('click', () => {
      audio.unlock();
      profile.boostHex = btn.dataset.color;
      saveJson(SAVE_PROFILE_KEY, profile);
      document.querySelectorAll('#boost-swatches .swatch').forEach((b) => b.classList.toggle('active', b === btn));
      lobbyShowcaseCar.setColors(profile.trimHex, profile.boostHex);
    });
  });

  document.getElementById('btn-play').addEventListener('click', startMatch);
  document.getElementById('btn-controls').addEventListener('click', () => { controlsModal.hidden = false; });
  document.getElementById('btn-close-controls').addEventListener('click', () => { controlsModal.hidden = true; });

  btnBallCam.addEventListener('click', () => {
    const on = arenaCam.toggleBallCam();
    btnBallCam.classList.toggle('active', on);
    btnBallCam.textContent = on ? '🎥 BALL CAM' : '🎥 CAR CAM';
  });
  btnMute.addEventListener('click', () => {
    audio.unlock();
    const m = audio.setMuted(!audio.isMuted());
    btnMute.textContent = m ? '🔇' : '🔊';
  });
  document.getElementById('btn-pause').addEventListener('click', pauseMatch);
  btnResetBall.addEventListener('click', () => {
    if (settings.mode === 'freeplay') setupKickoffPositions();
  });

  document.getElementById('btn-resume').addEventListener('click', resumeMatch);
  document.getElementById('btn-restart').addEventListener('click', startMatch);
  document.getElementById('btn-switch-mode').addEventListener('click', () => {
    settings.mode = settings.mode === 'battle' ? 'soccer' : 'battle';
    saveJson(SAVE_SETTINGS_KEY, settings);
    startMatch();
  });
  document.getElementById('btn-lobby').addEventListener('click', returnToLobby);

  document.getElementById('btn-rematch').addEventListener('click', startMatch);
  document.getElementById('btn-post-switch').addEventListener('click', () => {
    settings.mode = settings.mode === 'battle' ? 'soccer' : 'battle';
    saveJson(SAVE_SETTINGS_KEY, settings);
    startMatch();
  });
  document.getElementById('btn-post-lobby').addEventListener('click', returnToLobby);

  document.getElementById('opt-ballcam').addEventListener('change', (e) => {
    settings.ballCamDefault = e.target.checked;
    arenaCam.setBallCam(settings.ballCamDefault);
    btnBallCam.classList.toggle('active', settings.ballCamDefault);
    btnBallCam.textContent = settings.ballCamDefault ? '🎥 BALL CAM' : '🎥 CAR CAM';
    saveJson(SAVE_SETTINGS_KEY, settings);
  });
  document.getElementById('opt-shake').addEventListener('change', (e) => {
    settings.cameraShake = e.target.checked;
    saveJson(SAVE_SETTINGS_KEY, settings);
  });
  document.getElementById('opt-music').addEventListener('change', (e) => {
    settings.music = e.target.checked;
    audio.setMusicEnabled(settings.music);
    saveJson(SAVE_SETTINGS_KEY, settings);
  });
  document.getElementById('opt-sfx').addEventListener('change', (e) => {
    settings.sfx = e.target.checked;
    audio.setSfxEnabled(settings.sfx);
    saveJson(SAVE_SETTINGS_KEY, settings);
  });

  window.addEventListener('resize', () => {
    engine.resize();
  });

  // Ready to show Lobby
  rebuildProfileStatsUI();
  ball.setVisible(false);
  loadingOverlay.hidden = true;
  lobbyScreen.hidden = false;

  // Main Render + Simulation Loop
  let lastNow = performance.now();
  let simAcc = 0;
  const MAX_SIM_STEPS = 8;
  const idleInput = { throttle: 0, steer: 0, airPitch: 0, airRoll: 0, airYaw: 0, jumpHeld: false, jumpPressed: false, boost: false, drift: false };

  engine.runRenderLoop(() => {
    const now = performance.now();
    const frameDt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;
    elapsed += frameDt;

    // Update particle bursts
    for (let i = fxParticles.length - 1; i >= 0; i--) {
      const p = fxParticles[i];
      p.life -= frameDt;
      if (p.life <= 0) {
        p.mesh.dispose();
        fxParticles.splice(i, 1);
      } else {
        p.vel.y -= 16 * frameDt;
        p.mesh.position.addInPlace(p.vel.scale(frameDt));
        const sc = Math.max(0.1, p.life);
        p.mesh.scaling.set(sc, sc, sc);
      }
    }

    const inp = inputMgr.sample(frameDt);
    if (inp.mutePressed) {
      audio.unlock();
      const m = audio.setMuted(!audio.isMuted());
      btnMute.textContent = m ? '🔇' : '🔊';
    }

    if (phase === 'lobby') {
      simAcc = 0;
      lobbyShowcaseCar.root.rotationQuaternion = Quaternion.RotationYawPitchRoll(0.35 + elapsed * 0.45, 0, 0);
      arenaCam.updateOrbitLobby(elapsed);
      scene.render();
      return;
    }

    if (phase === 'postmatch') {
      simAcc = 0;
      arenaCam.updateOrbitLobby(elapsed);
      scene.render();
      return;
    }

    if (inp.pausePressed) {
      if (phase === 'paused') resumeMatch();
      else pauseMatch();
    }

    if (phase === 'paused') {
      simAcc = 0;
      scene.render();
      return;
    }

    if (inp.ballCamPressed && playerCar) {
      const on = arenaCam.toggleBallCam();
      btnBallCam.classList.toggle('active', on);
      btnBallCam.textContent = on ? '🎥 BALL CAM' : '🎥 CAR CAM';
    }

    if (inp.resetPressed && settings.mode === 'freeplay') {
      setupKickoffPositions();
    }

    if (phase === 'countdown') {
      countdownTimer -= frameDt;
      const ceilSec = Math.max(1, Math.ceil(countdownTimer));
      if (ceilSec !== lastBeepSecond && countdownTimer > 0) {
        lastBeepSecond = ceilSec;
        elCalloutMain.textContent = String(ceilSec);
        elCalloutMain.style.color = '#ffffff';
        audio.playCountdown(false);
      }
      if (countdownTimer <= 0) {
        phase = 'playing';
        scene.physicsEnabled = true;
        simAcc = 0;
        audio.playCountdown(true);
        showCallout('GO!', '', '#00e5ff');
        setTimeout(() => {
          if (phase === 'playing') elCenterCallout.hidden = true;
        }, 650);
      }
      if (playerCar) arenaCam.update(frameDt, playerCar, ball.pos);
      scene.render();
      return;
    }

    if (phase === 'goal_replay') {
      simAcc += frameDt;
      let replaySteps = 0;
      while (simAcc >= SIM_DT && replaySteps < MAX_SIM_STEPS && phase === 'goal_replay') {
        replayTimer -= SIM_DT;
        arena.updatePads(SIM_DT, elapsed);
        for (const car of cars) {
          car.update(SIM_DT, idleInput, { t: elapsed });
        }
        scene.stepPhysics(SIM_DT);
        simAcc -= SIM_DT;
        replaySteps += 1;
      }
      if (replaySteps === MAX_SIM_STEPS) simAcc = 0;
      if (playerCar) arenaCam.update(frameDt, playerCar, ball.pos);
      if (replayTimer <= 0 && phase === 'goal_replay') {
        if (overtime && score[0] !== score[1]) {
          finishMatch();
          scene.render();
          return;
        }
        elCenterCallout.hidden = true;
        setupKickoffPositions();
        simAcc = 0;
        if (settings.mode === 'freeplay') {
          scene.physicsEnabled = true;
          phase = 'playing';
        } else {
          scene.physicsEnabled = false;
          phase = 'countdown';
          countdownTimer = 2.6;
          lastBeepSecond = 3;
          showCallout('3', '', '#ffffff');
        }
      }
      scene.render();
      return;
    }

    simAcc += frameDt;
    let simSteps = 0;
    let firstSimStep = true;
    while (simAcc >= SIM_DT && simSteps < MAX_SIM_STEPS && phase === 'playing') {
      const dt = SIM_DT;
      const stepInp = {
        ...inp,
        jumpPressed: firstSimStep && inp.jumpPressed,
        itemPressed: firstSimStep && inp.itemPressed,
      };
      arena.updatePads(dt, elapsed);

    // Active Playing Loop
    ball.syncFromPhysics(dt);
    flushBallContacts();

    // Respawn demolished cars after 3s
    for (const car of cars) {
      if (!car.alive) {
        car.demoTimer -= dt;
        if (car.demoTimer <= 0) {
          const zSign = car.team === 0 ? 1 : -1;
          let bestSpot = RESPAWN_SPOTS[0];
          let bestScore = -Infinity;
          for (const spot of RESPAWN_SPOTS) {
            const pos = new Vector3(spot.x, 0.7, spot.z * zSign);
            let score = Vector3.Distance(pos, ball.pos);
            for (const other of cars) {
              if (!other.alive || other === car) continue;
              score += Math.min(18, Vector3.Distance(pos, other.pos));
            }
            if (score > bestScore) {
              bestScore = score;
              bestSpot = spot;
            }
          }
          car.spawnAt(new Vector3(bestSpot.x, 0.7, bestSpot.z * zSign), car.team === 0 ? 0 : Math.PI, 33);
        }
      }
    }

    // Compute AI roles & step all cars
    const roles0 = botAI.assignTeamRoles(cars.filter((c) => c.team === 0), ball.pos, -ARENA.HZ);
    const roles1 = botAI.assignTeamRoles(cars.filter((c) => c.team === 1), ball.pos, ARENA.HZ);

    for (const car of cars) {
      if (!car.alive) continue;
      let carInput;
      if (car.isPlayer) {
        carInput = stepInp;
      } else {
        const role = (car.team === 0 ? roles0.get(car.id) : roles1.get(car.id)) || 'striker';
        carInput = botAI.decideBotInput(dt, car, role, ball, cars, arena, settings.difficulty, settings.mode);
      }

      if (settings.mode === 'battle' && carInput.itemPressed && car.battleItem) {
        const res = battleMgr.tryActivate(car, cars, ball, spawnExplosion);
        if (!res.activated && res.reason === 'range' && car.isPlayer) {
          addToast('OUT OF RANGE', 'solar');
        }
      }

      car.update(dt, carInput, {
        unlimitedBoost: settings.mode === 'freeplay',
        ballPos: ball.pos,
        showBallArrow: car.isPlayer && !arenaCam.isBallCam(),
        t: elapsed,
        onJump: (c, isDouble) => { if (c.isPlayer) audio.playJump(isDouble); },
        onFlip: (c) => { if (c.isPlayer) audio.playFlip(); },
      });
    }

    battleMgr.update(dt, cars, ball, true);
    applyBallCarry(dt);
    resolveCarBallCollisions();
    resolveCarCarCollisions();
    updateBoostPadsForCars();

    // Goal detection: whole ball across the line and inside the frame
    const ballInFrame = Math.abs(ball.pos.x) <= ARENA.GOAL_HALF_W - 0.08
      && ball.pos.y >= BALL_RADIUS * 0.28
      && ball.pos.y <= ARENA.GOAL_H - BALL_RADIUS * 0.12;
    if (ball.visible && ballInFrame) {
      if (ball.pos.z > ARENA.HZ + BALL_RADIUS * 0.92) {
        handleGoalScored(0);
      } else if (ball.pos.z < -ARENA.HZ - BALL_RADIUS * 0.92) {
        handleGoalScored(1);
      }
    }

    if (kickoffLive && settings.mode !== 'freeplay' && phase === 'playing') {
      if (ball.lastTouchCar || ball.speed > 2.4) {
        kickoffLive = false;
      } else {
        kickoffStallTimer -= dt;
        if (kickoffStallTimer <= 0) {
          showCallout('KICKOFF RESET', 'BALL WAS NOT PLAYED', '#facc15');
          setupKickoffPositions();
          scene.physicsEnabled = false;
          phase = 'countdown';
          countdownTimer = 2.2;
          lastBeepSecond = 3;
        }
      }
    }

    // Match Clock & Rocket League 0:00 Keep-It-Up / Overtime
    if (settings.mode !== 'freeplay' && phase === 'playing') {
      if (!overtime) {
        matchTimer -= dt;
        if (matchTimer <= 0) {
          matchTimer = 0;
          elZeroClockTag.hidden = false;
          // End when ball touches ground!
          if (ball.pos.y <= BALL_RADIUS + 0.28 && Math.abs(ball.vel.y) < 4.5) {
            if (score[0] === score[1]) {
              overtime = true;
              elZeroClockTag.hidden = true;
              showCallout('OVERTIME!', 'NEXT GOAL WINS', '#facc15');
              setTimeout(() => {
                if (phase === 'playing') {
                  elCenterCallout.hidden = true;
                }
              }, 1400);
              setupKickoffPositions();
              scene.physicsEnabled = false;
              phase = 'countdown';
              countdownTimer = 2.6;
              lastBeepSecond = 3;
            } else {
              finishMatch();
            }
          }
        }
      } else {
        matchTimer += dt;
      }
    }

      scene.stepPhysics(dt);
      simAcc -= SIM_DT;
      simSteps += 1;
      firstSimStep = false;
    }
    if (simSteps === MAX_SIM_STEPS) simAcc = 0;

    if (playerCar && phase === 'playing') {
      audio.updateContinuous(Math.min(1, playerCar.speed / 36), playerCar.boosting, playerCar.alive);
      arenaCam.update(frameDt, playerCar, ball.pos);
    } else if (playerCar) {
      arenaCam.update(frameDt, playerCar, ball.pos);
    }
    updatePlayerHudUI();

    scene.render();
  });

  // Diagnostic handle for testing & inspection
  window.__nitroStrikers = {
    getState() {
      return {
        phase,
        mode: settings.mode,
        teamSize: settings.teamSize,
        difficulty: settings.difficulty,
        backend,
        havokReady: physics.ok,
        physicsStats: { ...physics.stats },
        score: [...score],
        matchTimer,
        overtime,
        ball: {
          pos: [ball.pos.x, ball.pos.y, ball.pos.z],
          vel: [ball.vel.x, ball.vel.y, ball.vel.z],
          angVel: [ball.angVel.x, ball.angVel.y, ball.angVel.z],
          speed: ball.speed,
          frozen: ball.frozenTimer > 0,
          spiked: !!ball.spikedToCar,
        },
        player: playerCar ? {
          pos: [playerCar.pos.x, playerCar.pos.y, playerCar.pos.z],
          vel: [playerCar.vel.x, playerCar.vel.y, playerCar.vel.z],
          angVel: [playerCar.angVel.x, playerCar.angVel.y, playerCar.angVel.z],
          lastJumpDir: [playerCar.lastJumpDir.x, playerCar.lastJumpDir.y, playerCar.lastJumpDir.z],
          dodgeDir: [playerCar.dodgeDir.x, playerCar.dodgeDir.y, playerCar.dodgeDir.z],
          speed: playerCar.speed,
          boost: playerCar.boost,
          grounded: playerCar.grounded,
          upY: playerCar.up.y,
          forwardY: playerCar.forward.y,
          hasFlip: playerCar.hasFlip,
          isSupersonic: playerCar.isSupersonic,
          battleItem: playerCar.battleItem?.id || null,
          battleChargeTimer: playerCar.battleChargeTimer,
          score: playerCar.score,
          goals: playerCar.goals,
        } : null,
        carCount: cars.length,
        ballCam: arenaCam.isBallCam(),
      };
    },
    awardPlayerGadget(id) {
      if (!playerCar) return false;
      const g = BATTLE_GADGETS.find((x) => x.id === id) || BATTLE_GADGETS[0];
      playerCar.battleItem = g;
      playerCar.battleChargeTimer = 0;
      return true;
    },
    setClock(sec) {
      matchTimer = sec;
    },
  };
})();
