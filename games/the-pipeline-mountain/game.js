// The Pipeline Mountain - 3D Vertical Climber with Biomes, Platform Variety & Jetpacks
'use strict';

let scene, camera, renderer, clock;
let player, starPoints, pipelineAtm;
let platforms = [];
let items = [];
let drones = [];
let particles = [];
let trailPts = [];

let altitude = 0;
let medals = 0;
let medalStreak = 0;
let bounceCombo = 0;
let gameActive = false;
let isMuted = false;

let playerY = 0;
let playerX = 0;
let velocityY = 13;
let slideVX = 0;
const gravity = -22;
const jumpForce = 13;
const horizontalSpeed = 9.6;
const LAND_RADIUS = 1.52;
const COYOTE_MS = 110;
const JUMP_BUFFER_MS = 140;
let coyoteTimer = 0;
let jumpBufferTimer = 0;
let lastLandPlat = null;
let moveDirection = 0;
window.moveDirection = 0;
let jetpackTimer = 0;
let spinTimer = 0;
let squashY = 1.0;
let shakeTime = 0;
let fovKick = 0;
let windTimer = 0;
let windDir = 0;
let worldTime = 0;
let lastBiomeName = '';

const SAVE_KEY = 'the-pipeline-mountain:best';
let bestAlt = readBest();

const startScreen = document.getElementById('TEMPLATE-4weird-start-screen');
const pauseScreen = document.getElementById('TEMPLATE-4weird-pause-screen');
const gameOverScreen = document.getElementById('TEMPLATE-4weird-game-over-screen');
const startBtn = document.getElementById('TEMPLATE-4weird-start-btn');
const resumeBtn = document.getElementById('TEMPLATE-4weird-resume-btn');
const restartBtn = document.getElementById('TEMPLATE-4weird-restart-btn');
const playAgainBtn = document.getElementById('TEMPLATE-4weird-play-again-btn');

const zoneSpan = document.getElementById('game-zone');
const altSpan = document.getElementById('game-alt');
const medalsSpan = document.getElementById('game-medals');
const bestSpan = document.getElementById('game-best');
const feedEl = document.getElementById('mountain-feed');
const endDesc = document.getElementById('end-desc');
const finalAltSpan = document.getElementById('final-alt-val');
const finalMedalsSpan = document.getElementById('final-medals-val');
const comboSpan = document.getElementById('game-combo');

window.gameState = { title: 'the-pipeline-mountain', get active() { return gameActive; } };
window.game = window.gameState;

let platGeo, medalGeo, jetGeo, droneGeo, sparkGeo;
let systemMat, springMat, movingMat, fragileMat, medalMat, jetMat, droneMat;

let audioCtx = null;
function initAudio() {
    try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    } catch (_) {}
}
function playSfx(kind) {
    if (isMuted) return;
    initAudio();
    if (!audioCtx) return;
    try {
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        if (kind === 'bounce') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(300 + bounceCombo * 18, now);
            osc.frequency.exponentialRampToValueAtTime(580 + bounceCombo * 20, now + 0.09);
            gain.gain.setValueAtTime(0.07, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
            osc.start(now); osc.stop(now + 0.1);
        } else if (kind === 'spring') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(420, now);
            osc.frequency.exponentialRampToValueAtTime(1060, now + 0.18);
            gain.gain.setValueAtTime(0.11, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
            osc.start(now); osc.stop(now + 0.2);
        } else if (kind === 'crumble') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(240, now);
            osc.frequency.linearRampToValueAtTime(110, now + 0.11);
            gain.gain.setValueAtTime(0.07, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            osc.start(now); osc.stop(now + 0.12);
        } else if (kind === 'medal') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(660, now);
            osc.frequency.setValueAtTime(880, now + 0.05);
            gain.gain.setValueAtTime(0.09, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
            osc.start(now); osc.stop(now + 0.16);
        } else if (kind === 'jetpack') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(240, now);
            osc.frequency.exponentialRampToValueAtTime(760, now + 0.26);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
            osc.start(now); osc.stop(now + 0.28);
        } else if (kind === 'checkpoint') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(520, now);
            osc.frequency.setValueAtTime(780, now + 0.08);
            osc.frequency.setValueAtTime(1040, now + 0.16);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
            osc.start(now); osc.stop(now + 0.28);
        } else if (kind === 'over') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(210, now);
            osc.frequency.exponentialRampToValueAtTime(55, now + 0.38);
            gain.gain.setValueAtTime(0.12, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
            osc.start(now); osc.stop(now + 0.4);
        }
    } catch (_) {}
}

function readBest() {
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return 0;
        const d = JSON.parse(raw);
        return Number.isFinite(d?.alt) ? d.alt : (Number(raw) || 0);
    } catch (_) { return 0; }
}
function saveBest() {
    const a = Math.floor(altitude);
    if (a > bestAlt) bestAlt = a;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ alt: bestAlt, medals: medals })); } catch (_) {}
    if (bestSpan) bestSpan.textContent = bestAlt + 'm';
}

function getBiomeInfo(alt) {
    if (window.PMGraphics && typeof PMGraphics.getBiomeInfo === 'function') {
        return PMGraphics.getBiomeInfo(alt);
    }
    if (alt >= 450) return { name: 'Void Apex', bg: 0x02010a, fog: 0.007, accent: 0xfbbf24 };
    if (alt >= 280) return { name: 'Orbit Peak', bg: 0x090518, fog: 0.009, accent: 0xf472b6 };
    if (alt >= 180) return { name: 'Aurora Ridge', bg: 0x0a1628, fog: 0.011, accent: 0x34d399 };
    if (alt >= 120) return { name: 'Stratosphere', bg: 0x16092e, fog: 0.012, accent: 0xa78bfa };
    if (alt >= 50) return { name: 'Cloud Deck', bg: 0x0b1f3a, fog: 0.014, accent: 0x7dd3fc };
    return { name: 'Basecamp', bg: 0x040814, fog: 0.016, accent: 0x38bdf8 };
}

function reducedMotionOn() {
    try {
        const raw = localStorage.getItem('pmount-dlc-settings-v1');
        if (!raw) return false;
        const s = JSON.parse(raw);
        return !!(s && s.reducedMotion);
    } catch (_) { return false; }
}

init();

(function () {
  'use strict';
  try {
    function fwRefit() {
      try { if (typeof onWindowResize === 'function') onWindowResize(); } catch (e) {}
      try {
        var fs = !!(document.fullscreenElement || document.webkitFullscreenElement);
        if (document.body) document.body.classList.toggle('is-fullscreen', fs);
        var f = document.querySelector('.TEMPLATE-4weird-game-frame');
        if (f) f.classList.toggle('is-fullscreen', fs);
      } catch (e) {}
    }
    document.addEventListener('fullscreenchange', fwRefit);
    document.addEventListener('webkitfullscreenchange', fwRefit);
    window.addEventListener('fourweird-fullscreen', fwRefit);
  } catch (e) {}
})();

function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040814);
    scene.fog = new THREE.FogExp2(0x040814, 0.016);

    camera = new THREE.PerspectiveCamera(58, 800 / 600, 0.1, 140);
    camera.position.set(0, 5, 12.6);

    const canvas = document.getElementById('TEMPLATE-4weird-gameCanvas');
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    if (renderer.outputEncoding !== undefined && THREE.sRGBEncoding) {
        renderer.outputEncoding = THREE.sRGBEncoding;
    }
    clock = new THREE.Clock();

    scene.add(new THREE.AmbientLight(0xe0f2fe, 0.42));
    const dirLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
    dirLight.position.set(5, 20, 8);
    scene.add(dirLight);
    const fill = new THREE.DirectionalLight(0xf97316, 0.35);
    fill.position.set(-6, 8, 4);
    scene.add(fill);

    // Shared geometries & materials (fallback when PMGraphics absent)
    platGeo = new THREE.BoxGeometry(2.85, 0.42, 1.8);
    medalGeo = new THREE.TorusGeometry(0.34, 0.09, 8, 16);
    jetGeo = new THREE.ConeGeometry(0.32, 0.72, 6);
    droneGeo = new THREE.OctahedronGeometry(0.48, 0);
    sparkGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);

    systemMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0c4a6e, roughness: 0.45 });
    springMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x065f46, roughness: 0.4 });
    movingMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0e7490, roughness: 0.35 });
    fragileMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, roughness: 0.6 });
    medalMat = new THREE.MeshPhongMaterial({ color: 0xfacc15, emissive: 0x713f12, shininess: 100 });
    jetMat = new THREE.MeshPhongMaterial({ color: 0xf97316, emissive: 0x9a3412, shininess: 110 });
    droneMat = new THREE.MeshPhongMaterial({ color: 0xe879f9, emissive: 0x701a75, shininess: 100 });

    if (window.PMGraphics && typeof PMGraphics.buildAtmosphere === 'function') {
        pipelineAtm = PMGraphics.buildAtmosphere(scene);
        const info = getBiomeInfo(0);
        if (PMGraphics.applyBiome) PMGraphics.applyBiome(scene, pipelineAtm, info);
    } else {
        buildStarfield();
    }
    createPlayer();
    generatePlatforms(0, 28);
    installSessionControls();

    window.jump = function jump() {
        if (!gameActive) return;
        jumpBufferTimer = JUMP_BUFFER_MS;
        if (velocityY < 4) velocityY = Math.max(velocityY, jumpForce * 0.92);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    startBtn.addEventListener('click', function () { initAudio(); resetGame(); });
    resumeBtn.addEventListener('click', resumeGame);
    restartBtn.addEventListener('click', resetGame);
    playAgainBtn.addEventListener('click', resetGame);

    const btnLeft = document.getElementById('btn-left');
    const btnRight = document.getElementById('btn-right');
    const setLeft = function (e) { e.preventDefault(); moveDirection = -1; };
    const setRight = function (e) { e.preventDefault(); moveDirection = 1; };
    const clearMove = function (e) { e.preventDefault(); moveDirection = 0; };

    btnLeft.addEventListener('mousedown', setLeft);
    btnLeft.addEventListener('touchstart', setLeft, { passive: false });
    btnLeft.addEventListener('mouseup', clearMove);
    btnLeft.addEventListener('touchend', clearMove);
    btnLeft.addEventListener('touchcancel', clearMove);
    btnLeft.addEventListener('mouseleave', clearMove);

    btnRight.addEventListener('mousedown', setRight);
    btnRight.addEventListener('touchstart', setRight, { passive: false });
    btnRight.addEventListener('mouseup', clearMove);
    btnRight.addEventListener('touchend', clearMove);
    btnRight.addEventListener('touchcancel', clearMove);
    btnRight.addEventListener('mouseleave', clearMove);

    window.addEventListener('resize', onWindowResize);
    onWindowResize();
    updateHUD();
    animate();
}

function buildStarfield() {
    const count = 260;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 26;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 24;
        pos[i * 3 + 2] = -5 - Math.random() * 14;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    starPoints = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.1, transparent: true, opacity: 0.72 }));
    scene.add(starPoints);
}

function createPlayer() {
    if (window.PMGraphics && typeof PMGraphics.buildPlayerRig === 'function') {
        player = PMGraphics.buildPlayerRig();
    } else {
        player = new THREE.Group();
        const bodyMat = new THREE.MeshPhongMaterial({ color: 0x3b82f6, emissive: 0x1e3a8a, shininess: 90 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.78, 0.82), bodyMat);
        body.position.y = 0.4;
        player.add(body);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 16), bodyMat);
        head.position.set(0, 1.0, 0);
        player.add(head);
    }
    scene.add(player);
}

function clearDynamic() {
    for (const p of platforms) scene.remove(p.mesh);
    for (const it of items) scene.remove(it.mesh);
    for (const d of drones) scene.remove(d.mesh);
    for (const sp of particles) { scene.remove(sp.mesh); sp.mesh.material.dispose(); }
    platforms = []; items = []; drones = []; particles = [];
    trailPts = [];
}

function pickPlatformType(y, i) {
    const roll = Math.random();
    if (y > 90 && roll < 0.07) return 'checkpoint';
    if (y > 20 && roll < 0.18) return 'moving';
    if (y > 70 && roll < 0.34) return 'ice';
    if (roll < 0.32) return 'spring';
    if (i > 1 && roll < 0.48) return 'fragile';
    return 'system';
}

function fallbackPlatMat(type) {
    if (type === 'spring') return springMat;
    if (type === 'moving') return movingMat;
    if (type === 'fragile') return fragileMat;
    if (type === 'ice') return new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x0c4a6e, roughness: 0.2 });
    if (type === 'checkpoint') return new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xb45309, roughness: 0.35 });
    return systemMat;
}

function generatePlatforms(startY, count) {
    let previousX = platforms.length ? platforms[platforms.length - 1].mesh.position.x : 0;
    for (let i = 0; i < count; i++) {
        const y = startY + i * 2.55 + 2.0;
        const x = !platforms.length && i === 0 ? 0 : Math.max(-4.3, Math.min(4.3, previousX + (Math.random() - 0.5) * 5.2));
        previousX = x;

        const type = pickPlatformType(y, i);
        let vx = 0;
        if (type === 'moving') {
            vx = (Math.random() < 0.5 ? -1 : 1) * (1.8 + Math.min(2.4, y * 0.012));
        }

        let mesh;
        if (window.PMGraphics && typeof PMGraphics.makePlatformGroup === 'function') {
            mesh = PMGraphics.makePlatformGroup(type);
            mesh.userData.pmType = type;
        } else {
            mesh = new THREE.Mesh(platGeo, fallbackPlatMat(type));
        }
        mesh.position.set(x, y, 0);
        scene.add(mesh);
        platforms.push({ mesh: mesh, type: type, vx: vx, broken: false, used: false });

        // Medal or Rocket Jetpack pickup
        if (Math.random() < 0.11 && y > 18) {
            let jet;
            if (window.PMGraphics && PMGraphics.makePickupMesh) jet = PMGraphics.makePickupMesh('jetpack');
            else jet = new THREE.Mesh(jetGeo, jetMat);
            jet.position.set(x, y + 0.95, 0);
            scene.add(jet);
            items.push({ mesh: jet, kind: 'jetpack' });
        } else if (Math.random() < 0.55) {
            let med;
            if (window.PMGraphics && PMGraphics.makePickupMesh) med = PMGraphics.makePickupMesh('medal');
            else med = new THREE.Mesh(medalGeo, medalMat);
            med.position.set(x, y + 0.85, 0);
            scene.add(med);
            items.push({ mesh: med, kind: 'medal' });
        }

        // Bug drone hazard above 40m
        const droneChance = y > 200 ? 0.24 : (y > 40 ? 0.18 : 0);
        if (droneChance && Math.random() < droneChance) {
            let dMesh;
            if (window.PMGraphics && PMGraphics.makeDroneMesh) dMesh = PMGraphics.makeDroneMesh();
            else dMesh = new THREE.Mesh(droneGeo, droneMat);
            dMesh.position.set((Math.random() - 0.5) * 8, y + 1.35, 0);
            scene.add(dMesh);
            const speed = 2.2 + Math.min(2.5, y * 0.004);
            drones.push({ mesh: dMesh, vx: (Math.random() < 0.5 ? -1 : 1) * speed });
        }
    }
}

function spawnBurst(pos, color, count) {
    if (reducedMotionOn()) return;
    for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 1 }));
        m.position.copy(pos);
        scene.add(m);
        particles.push({
            mesh: m,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 6,
            vz: (Math.random() - 0.5) * 2.5,
            life: 0.42
        });
    }
}

function kickCamera(shake, fov) {
    if (reducedMotionOn()) return;
    shakeTime = Math.max(shakeTime, shake || 0);
    fovKick = Math.max(fovKick, fov || 0);
}

function updateHUD() {
    const biome = getBiomeInfo(altitude);
    zoneSpan.textContent = biome.name;
    altSpan.textContent = Math.floor(altitude) + 'm';
    medalsSpan.textContent = String(medals);
    bestSpan.textContent = bestAlt + 'm';
    if (comboSpan) {
        comboSpan.textContent = bounceCombo > 1 ? ('x' + bounceCombo) : '—';
        comboSpan.parentElement && comboSpan.parentElement.classList.toggle('is-hot', bounceCombo >= 5);
    }
    const fill = document.getElementById('alt-progress-fill');
    if (fill) {
        const next = Math.ceil((altitude + 0.01) / 100) * 100;
        const prev = next - 100;
        const pct = Math.max(0, Math.min(1, (altitude - prev) / 100));
        fill.style.width = (pct * 100).toFixed(1) + '%';
    }
}

function startGame() {
    pauseScreen.classList.add('hidden');
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    clock.getDelta();
    gameActive = true;
}

function pauseGame() {
    if (!gameActive) return;
    gameActive = false;
    pauseScreen.classList.remove('hidden');
}

function resumeGame() {
    if (pauseScreen.classList.contains('hidden')) return;
    clock.getDelta();
    pauseScreen.classList.add('hidden');
    gameActive = true;
}

function resetGame() {
    clearDynamic();
    playerX = 0;
    playerY = 0;
    velocityY = jumpForce;
    slideVX = 0;
    moveDirection = 0;
    window.moveDirection = 0;
    jetpackTimer = 0;
    spinTimer = 0;
    squashY = 1.0;
    shakeTime = 0;
    fovKick = 0;
    windTimer = 0;
    windDir = 0;
    bounceCombo = 0;
    altitude = 0;
    medals = 0;
    medalStreak = 0;
    lastBiomeName = '';
    player.position.set(0, 0, 0);
    player.rotation.set(0, 0, 0);
    camera.position.y = 3;
    camera.position.x = 0;
    camera.fov = 58;
    camera.updateProjectionMatrix();
    scene.background.setHex(0x040814);
    scene.fog.color.setHex(0x040814);
    if (scene.fog.isFogExp2) scene.fog.density = 0.016;
    if (pipelineAtm && window.PMGraphics && PMGraphics.applyBiome) {
        PMGraphics.applyBiome(scene, pipelineAtm, getBiomeInfo(0));
    }
    generatePlatforms(0, 28);
    feedEl.textContent = 'Green Springs · Cyan Rails · Red Spreadsheets · Blue Ice slides · Gold Checkpoints!';
    updateHUD();
    startGame();
}

function endGame(reason) {
    gameActive = false;
    saveBest();
    kickCamera(0.45, 8);
    endDesc.textContent = (reason || 'Fell off the climb!') + ' Best Altitude: ' + bestAlt + 'm';
    finalAltSpan.textContent = Math.floor(altitude) + 'm';
    finalMedalsSpan.textContent = String(medals);
    const comboFinal = document.getElementById('final-combo-val');
    if (comboFinal) comboFinal.textContent = String(bounceCombo);
    gameOverScreen.classList.remove('hidden');
    playSfx('over');
}

function onKeyDown(e) {
    if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
    if (e.repeat && ['Escape', 'KeyP'].includes(e.code)) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') moveDirection = -1;
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') moveDirection = 1;
    else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (gameActive) pauseGame();
        else if (!pauseScreen.classList.contains('hidden')) resumeGame();
    }
}

function onKeyUp(e) {
    if ((e.code === 'ArrowLeft' || e.code === 'KeyA') && moveDirection === -1) moveDirection = 0;
    if ((e.code === 'ArrowRight' || e.code === 'KeyD') && moveDirection === 1) moveDirection = 0;
}

function onWindowResize() {
    const canvas = document.getElementById('TEMPLATE-4weird-gameCanvas');
    const w = canvas.clientWidth || 800;
    const h = canvas.clientHeight || 600;
    const ratio = renderer.getPixelRatio();
    if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio)) {
        renderer.setSize(w, h, false);
    }
    const aspect = w / h;
    if (camera.aspect !== aspect) {
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
    }
}

function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    worldTime += dt;

    if (gameActive) {
        const effDir = moveDirection || window.moveDirection || 0;
        // Stratosphere+ wind gusts
        if (altitude > 120) {
            windTimer -= dt;
            if (windTimer <= 0) {
                windTimer = 2.8 + Math.random() * 3.5;
                windDir = (Math.random() - 0.5) * 2;
                if (altitude > 180 && Math.random() < 0.4) {
                    feedEl.textContent = 'WIND SHEAR! Hold against the gust!';
                }
            }
        } else {
            windDir = 0;
        }

        playerX += (effDir * horizontalSpeed + slideVX + windDir * 2.4) * dt;
        slideVX *= Math.pow(0.15, dt);

        // Seamless horizontal wrap-around
        if (playerX > 5.6) playerX = -5.5;
        else if (playerX < -5.6) playerX = 5.5;

        const prevY = playerY;
        const gScale = altitude > 280 ? 0.88 : (altitude > 180 ? 0.94 : 1);
        if (jetpackTimer > 0) {
            jetpackTimer -= dt;
            velocityY = 20.5;
            playerY += velocityY * dt;
            if (!reducedMotionOn() && Math.random() < 0.55) {
                spawnBurst(new THREE.Vector3(playerX, playerY - 0.2, 0), 0xf97316, 1);
            }
        } else {
            playerY += velocityY * dt;
            velocityY += gravity * gScale * dt;
        }

        // Moving platforms
        for (const p of platforms) {
            if (p.vx) {
                p.mesh.position.x += p.vx * dt;
                if (p.mesh.position.x > 4.4 || p.mesh.position.x < -4.4) p.vx *= -1;
            }
            if (window.PMGraphics && PMGraphics.pulsePlatform) {
                PMGraphics.pulsePlatform(p.mesh, worldTime);
            }
        }

        if (coyoteTimer > 0) coyoteTimer = Math.max(0, coyoteTimer - dt * 1000);
        if (jumpBufferTimer > 0) jumpBufferTimer = Math.max(0, jumpBufferTimer - dt * 1000);

        // Platform landing check
        if ((velocityY < 0 || jumpBufferTimer > 0) && jetpackTimer <= 0) {
            for (let i = platforms.length - 1; i >= 0; i--) {
                const plat = platforms[i];
                if (plat.broken) continue;
                const top = plat.mesh.position.y + 0.24;
                const nearTop = prevY >= top - 0.22 && playerY <= top + 0.08;
                const overLedge = Math.abs(playerX - plat.mesh.position.x) <= LAND_RADIUS;
                if ((nearTop || (coyoteTimer > 0 && lastLandPlat === plat && overLedge && playerY <= top + 0.35)) && overLedge) {
                    playerY = top;
                    squashY = 0.68;
                    bounceCombo++;
                    lastLandPlat = plat;
                    coyoteTimer = COYOTE_MS;
                    jumpBufferTimer = 0;
                    if (plat.type === 'spring') {
                        velocityY = jumpForce * 1.75;
                        spinTimer = 0.55;
                        spawnBurst(plat.mesh.position, 0x34d399, 12);
                        playSfx('spring');
                        kickCamera(0.12, 4);
                        feedEl.textContent = 'SPRING PAD! Super Boost!' + (bounceCombo >= 5 ? ' Combo x' + bounceCombo + '!' : '');
                    } else if (plat.type === 'fragile') {
                        velocityY = jumpForce;
                        plat.broken = true;
                        spawnBurst(plat.mesh.position, 0xef4444, 10);
                        scene.remove(plat.mesh);
                        platforms.splice(i, 1);
                        playSfx('crumble');
                        kickCamera(0.1, 2);
                    } else if (plat.type === 'ice') {
                        velocityY = jumpForce * 0.95;
                        slideVX = (effDir || (Math.random() < 0.5 ? -1 : 1)) * 5.5;
                        spawnBurst(plat.mesh.position, 0x7dd3fc, 8);
                        playSfx('bounce');
                        feedEl.textContent = 'ICE DECK! Sliding…';
                    } else if (plat.type === 'checkpoint') {
                        velocityY = jumpForce * 1.15;
                        spinTimer = 0.7;
                        if (!plat.used) {
                            plat.used = true;
                            medals += 5 + Math.min(10, Math.floor(bounceCombo / 2));
                            spawnBurst(plat.mesh.position, 0xfbbf24, 16);
                            playSfx('checkpoint');
                            kickCamera(0.18, 6);
                            feedEl.textContent = 'CHECKPOINT! +medals & beacon lit!';
                        } else {
                            playSfx('bounce');
                        }
                    } else if (plat.type === 'moving') {
                        velocityY = jumpForce;
                        slideVX = plat.vx * 0.55;
                        playSfx('bounce');
                        spawnBurst(plat.mesh.position, 0x22d3ee, 6);
                    } else {
                        velocityY = jumpForce;
                        playSfx('bounce');
                    }
                    if (bounceCombo >= 8 && bounceCombo % 4 === 0) {
                        medals += 1;
                        feedEl.textContent = 'COMBO x' + bounceCombo + '! Bonus medal!';
                    }
                    break;
                }
            }
        }

        squashY += (1 - squashY) * 0.2;
        if (spinTimer > 0) {
            spinTimer -= dt;
            player.rotation.y += dt * 12;
        } else {
            player.rotation.y *= 0.85;
        }
        player.scale.set(1 / Math.sqrt(squashY), squashY, 1 / Math.sqrt(squashY));
        player.position.set(playerX, playerY, 0);
        player.rotation.z = -effDir * 0.18 - slideVX * 0.03;

        // Collectibles (Medals & Rocket Jetpacks)
        for (let i = items.length - 1; i >= 0; i--) {
            const it = items[i];
            it.mesh.rotation.y += dt * 2.6;
            if (it.kind === 'jetpack' && it.mesh.userData && it.mesh.userData.flame) {
                it.mesh.userData.flame.scale.y = 0.8 + Math.sin(worldTime * 14) * 0.35;
            }
            if (Math.abs(it.mesh.position.x - playerX) < 1.0 && Math.abs(it.mesh.position.y - (playerY + 0.5)) < 1.0) {
                if (it.kind === 'jetpack') {
                    jetpackTimer = 2.2;
                    spinTimer = 0.8;
                    playSfx('jetpack');
                    spawnBurst(it.mesh.position, 0xf97316, 14);
                    kickCamera(0.15, 5);
                    feedEl.textContent = 'ROCKET JETPACK! Blasting upward!';
                } else {
                    medalStreak++;
                    const bonus = medalStreak >= 3 ? 2 : 1;
                    const comboBonus = bounceCombo >= 6 ? 1 : 0;
                    medals += bonus + comboBonus;
                    playSfx('medal');
                    spawnBurst(it.mesh.position, 0xfacc15, 8);
                    feedEl.textContent = comboBonus
                        ? ('MEDAL STREAK! +' + (bonus + comboBonus) + ' (combo bonus)')
                        : (medalStreak >= 3 ? 'MEDAL STREAK! +2' : 'Medal secured!');
                }
                scene.remove(it.mesh);
                items.splice(i, 1);
            }
        }

        // Bug drones
        for (let i = drones.length - 1; i >= 0; i--) {
            const d = drones[i];
            d.mesh.position.x += d.vx * dt;
            d.mesh.rotation.y += dt * 3;
            if (d.mesh.userData && d.mesh.userData.shell) d.mesh.userData.shell.rotation.x += dt * 2;
            if (d.mesh.userData && d.mesh.userData.ring) d.mesh.userData.ring.rotation.z += dt * 4;
            if (d.mesh.position.x > 4.6 || d.mesh.position.x < -4.6) d.vx *= -1;
            const dx = Math.abs(d.mesh.position.x - playerX);
            const dy = (playerY + 0.5) - d.mesh.position.y;
            if (dx < 0.92 && Math.abs(dy) < 0.88) {
                if (velocityY < 0 || jetpackTimer > 0) {
                    velocityY = jumpForce * 1.45;
                    medals += 3 + (bounceCombo >= 5 ? 1 : 0);
                    bounceCombo += 2;
                    spinTimer = 0.45;
                    spawnBurst(d.mesh.position, 0xe879f9, 16);
                    scene.remove(d.mesh);
                    drones.splice(i, 1);
                    playSfx('spring');
                    kickCamera(0.22, 7);
                    feedEl.textContent = 'BUG STOMPED! +medals & Mega Bounce!';
                } else {
                    spawnBurst(player.position, 0xef4444, 14);
                    endGame('Crashed into a Bug Drone!');
                    return;
                }
            } else if (dx < 1.4 && Math.abs(dy) < 1.4 && velocityY < 0) {
                // near-miss telegraph
                if (Math.random() < 0.02) feedEl.textContent = 'Drone close — stomp from above!';
            }
        }

        // Generate ahead & CULL below camera
        const highestPlatform = platforms[platforms.length - 1];
        if (highestPlatform && highestPlatform.mesh.position.y - playerY < 28) {
            generatePlatforms(highestPlatform.mesh.position.y, 16);
        }
        const cullY = camera.position.y - 12;
        for (let i = platforms.length - 1; i >= 0; i--) {
            if (platforms[i].mesh.position.y < cullY) { scene.remove(platforms[i].mesh); platforms.splice(i, 1); }
        }
        for (let i = items.length - 1; i >= 0; i--) {
            if (items[i].mesh.position.y < cullY) { scene.remove(items[i].mesh); items.splice(i, 1); }
        }
        for (let i = drones.length - 1; i >= 0; i--) {
            if (drones[i].mesh.position.y < cullY) { scene.remove(drones[i].mesh); drones.splice(i, 1); }
        }

        if (playerY > altitude) {
            altitude = playerY;
            saveBest();
        }

        // Smooth camera follow & biome sky transition
        const targetCamY = Math.max(camera.position.y, playerY + 2.2);
        camera.position.y += (targetCamY - camera.position.y) * 0.14;
        camera.position.x += (playerX * 0.12 - camera.position.x) * 0.08;
        if (starPoints) starPoints.position.y = camera.position.y;

        const biome = getBiomeInfo(altitude);
        const targetBg = new THREE.Color(biome.bg);
        scene.background.lerp(targetBg, 0.04);
        scene.fog.color.copy(scene.background);
        if (biome.fog != null && scene.fog.isFogExp2) {
            scene.fog.density += (biome.fog - scene.fog.density) * 0.04;
        }
        if (biome.name !== lastBiomeName) {
            lastBiomeName = biome.name;
            if (pipelineAtm && window.PMGraphics && PMGraphics.applyBiome) {
                PMGraphics.applyBiome(scene, pipelineAtm, biome);
            }
            feedEl.textContent = 'Entering ' + biome.name + '…';
            kickCamera(0.08, 3);
        }

        if (playerY < camera.position.y - 8.5) {
            bounceCombo = 0;
            endGame('Fell below the pipeline deck!');
            return;
        }
        updateHUD();
    }

    for (let i = particles.length - 1; i >= 0; i--) {
        const sp = particles[i];
        sp.life -= dt;
        sp.mesh.position.x += sp.vx * dt;
        sp.mesh.position.y += sp.vy * dt;
        sp.mesh.position.z += sp.vz * dt;
        sp.mesh.material.opacity = Math.max(0, sp.life / 0.42);
        if (sp.life <= 0) {
            scene.remove(sp.mesh);
            sp.mesh.material.dispose();
            particles.splice(i, 1);
        }
    }

    // Camera juice
    const baseFov = 58;
    if (fovKick > 0) {
        fovKick = Math.max(0, fovKick - dt * 18);
        camera.fov = baseFov + fovKick;
        camera.updateProjectionMatrix();
    } else if (Math.abs(camera.fov - baseFov) > 0.05) {
        camera.fov += (baseFov - camera.fov) * 0.15;
        camera.updateProjectionMatrix();
    }
    if (shakeTime > 0) {
        shakeTime = Math.max(0, shakeTime - dt);
        const mag = shakeTime * 0.35;
        camera.position.x += (Math.random() - 0.5) * mag;
        camera.position.y += (Math.random() - 0.5) * mag * 0.5;
    }

    if (pipelineAtm && window.PMGraphics && PMGraphics.tickAtmosphere) {
        PMGraphics.tickAtmosphere(pipelineAtm, worldTime, camera.position.y, getBiomeInfo(altitude));
    }

    renderer.render(scene, camera);
}

function installSessionControls() {
    const wrap = document.createElement('div');
    wrap.className = 'pm-session-controls';
    wrap.setAttribute('data-madi-managed', '1');
    Object.assign(wrap.style, {
        position: 'absolute', right: '12px', bottom: '12px', zIndex: '20',
        display: 'flex', gap: '8px', alignItems: 'center'
    });
    const muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.className = 'pm-session-btn pm-mute-btn';
    muteBtn.textContent = '🔊';
    muteBtn.title = 'Toggle sound';
    muteBtn.setAttribute('aria-label', 'Toggle sound');
    Object.assign(muteBtn.style, {
        minHeight: '40px', minWidth: '40px', padding: '7px 10px', border: '1px solid #64748b',
        borderRadius: '8px', color: '#f8fafc', background: '#0f172ae8', font: '600 14px system-ui', cursor: 'pointer'
    });
    muteBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        isMuted = !isMuted;
        muteBtn.textContent = isMuted ? '🔇' : '🔊';
    });

    const pause = document.createElement('button');
    pause.type = 'button';
    pause.className = 'pm-session-btn pm-pause-btn';
    pause.innerHTML = 'Ⅱ<span class="pm-btn-label"> Pause</span>';
    pause.setAttribute('aria-label', 'Pause game');
    Object.assign(pause.style, {
        minHeight: '40px', padding: '7px 12px', border: '1px solid #64748b',
        borderRadius: '8px', color: '#f8fafc', background: '#0f172ae8', font: '600 13px system-ui', cursor: 'pointer'
    });
    pause.addEventListener('click', function (e) {
        e.stopPropagation();
        if (gameActive) { pauseGame(); resumeBtn.focus({ preventScroll: true }); }
    });
    wrap.appendChild(muteBtn);
    wrap.appendChild(pause);
    renderer.domElement.parentElement.appendChild(wrap);

    function refresh() { pause.style.display = gameActive ? 'inline-block' : 'none'; }
    const observer = new MutationObserver(refresh);
    for (const scr of [startScreen, pauseScreen, gameOverScreen]) {
        observer.observe(scr, { attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
    }
    refresh();
}

(function () {
    function suspend() {
        moveDirection = 0; window.moveDirection = 0;
        if (gameActive) { pauseGame(); resumeBtn.focus({ preventScroll: true }); }
    }
    window.addEventListener('blur', suspend);
    window.addEventListener('pagehide', suspend);
    document.addEventListener('visibilitychange', function () { if (document.hidden) suspend(); });
})();

if (window.frameElement?.id === "game-frame" && new URLSearchParams(location.search).get("ggTester") === "1") {
  window.parent.GGGTestCheats?.register(window, {
    jetpack: ["Activate jetpack for 5 seconds", () => {
      if (!(gameActive)) throw new Error("Start a run first.");
      jetpackTimer = 5;
    }],
  }, () => {
    if (gameActive) jetpackTimer = Math.max(jetpackTimer, 0.25);
  });
}
