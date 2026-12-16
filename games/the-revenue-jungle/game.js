(function () {
    'use strict';

    const SAVE_KEY = 'the-revenue-jungle:best';
    const MUTE_KEY = 'the-revenue-jungle:muted';

    const ZONES = [
        { name: 'Emerald Canopy', minScore: 0, sky: 0x143d28, fog: 0x0e2a1c, glow: 0x4ade80, sun: 0xfff3c4, ambient: 0xcffae0 },
        { name: 'Golden Ruins', minScore: 450, sky: 0x3a3014, fog: 0x241c0c, glow: 0xfacc15, sun: 0xffe0a3, ambient: 0xf8ecbe },
        { name: 'Twilight Shrine', minScore: 1100, sky: 0x1e1838, fog: 0x141028, glow: 0xc084fc, sun: 0xe9d5ff, ambient: 0xd8c8ff },
        { name: 'Neon Apex', minScore: 2000, sky: 0x0a3440, fog: 0x072430, glow: 0x22d3ee, sun: 0xb8f4fc, ambient: 0xb0f7e8 }
    ];

    const PLAYER_X = -3.8;
    const INTRO_DURATION = 1.15;
    const BASE_SPEED = 0.195;
    const MAX_SPEED = 0.45;
    const GRAVITY = -0.0154;
    const JUMP_VY = 0.292;
    const DOUBLE_JUMP_VY = 0.258;
    const COYOTE_MS = 140;
    const JUMP_BUFFER_MS = 160;
    const VAR_JUMP_CUT = 0.42;

    let scene, camera, renderer, canvas;
    let ambientLight, hemiLight, dirLight, rimLight, fillLight, mushLight;
    let playerGroup, catPair = [], shieldBubble, shieldGlow;
    let floorSegments = [];
    let obstacles = [];
    let collectibles = [];
    let particles = [];
    let atmospherics = [];
    let lightShafts = [];
    let fxGroup = null;

    let isPlaying = false;
    let isPaused = false;
    let rafId = null;
    let lastTime = 0;
    let worldTime = 0;

    let score = 0;
    let revenue = 0;
    let bestData = { score: 0, revenue: 0 };
    let distanceMeters = 0;
    let speed = BASE_SPEED;
    let combo = 1;
    let comboTimer = 0;
    let shields = 0;
    let invulnTimer = 0;
    let shakeTimer = 0;
    let zoneIndex = 0;
    let zoneBlend = 0;
    let nearMissCooldown = 0;

    let playerY = 0;
    let playerVy = 0;
    let jumpsLeft = 2;
    let isDucking = false;
    let duckHold = false;
    let duckTimer = 0;
    let flipAngle = 0;
    let runCycle = 0;
    let coyoteTimer = 0;
    let jumpBufferTimer = 0;
    let jumpHeld = false;
    let landSquash = 0;
    let wasAirborne = false;
    let introActive = false;
    let introTime = 0;
    let introStartX = -9.5;
    let currentPlayerX = PLAYER_X;
    let introGoTimer = 0;
    let introDustTimer = 0;

    let spawnTimer = 0;
    let coinTimer = 0;
    let muted = false;
    let audioCtx = null;

    let shared = null;

    let elScore, elRev, elCombo, elShield, elBest, elStatus, elMute;
    let elStart, elPause, elOver, elFinalScore, elFinalRev, elRaceBanner, elMobileControls;

    function loadSaved() {
        try {
            const raw = localStorage.getItem(SAVE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                bestData.score = Math.max(0, Number(parsed.score) || 0);
                bestData.revenue = Math.max(0, Number(parsed.revenue) || 0);
            }
            muted = localStorage.getItem(MUTE_KEY) === '1';
        } catch (_err) {
            bestData = { score: 0, revenue: 0 };
        }
    }

    function saveBest() {
        let updated = false;
        const roundedScore = Math.floor(score);
        if (roundedScore > bestData.score) {
            bestData.score = roundedScore;
            updated = true;
        }
        if (revenue > bestData.revenue) {
            bestData.revenue = revenue;
            updated = true;
        }
        if (updated) {
            try {
                localStorage.setItem(SAVE_KEY, JSON.stringify(bestData));
            } catch (_err) { /* ignore storage quota */ }
        }
        if (elBest) elBest.textContent = String(bestData.score);
    }

    function ensureAudio() {
        if (muted) return null;
        if (!audioCtx && typeof window !== 'undefined') {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) {
                try {
                    audioCtx = new Ctx();
                } catch (_err) {
                    return null;
                }
            }
        }
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    }

    function playTone(freq, freqEnd, dur, type, gainVal) {
        if (muted) return;
        const ctx = ensureAudio();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type || 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        if (freqEnd && freqEnd !== freq) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
        }
        gain.gain.setValueAtTime(gainVal || 0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur);
    }

    function sfxJump(isDouble) {
        if (isDouble) playTone(420, 760, 0.14, 'sine', 0.08);
        else playTone(280, 520, 0.12, 'triangle', 0.08);
    }

    function sfxSlide() {
        playTone(260, 140, 0.1, 'sawtooth', 0.045);
    }

    function sfxCoin(mult) {
        const base = 520 + (mult - 1) * 95;
        playTone(base, base * 1.45, 0.11, 'sine', 0.075);
    }

    function sfxShieldUp() {
        playTone(390, 780, 0.2, 'sine', 0.09);
    }

    function sfxShieldBreak() {
        playTone(340, 110, 0.24, 'sawtooth', 0.1);
    }

    function sfxCrash() {
        playTone(190, 55, 0.34, 'sawtooth', 0.12);
    }

    function sfxNearMiss() {
        playTone(660, 980, 0.08, 'sine', 0.05);
    }

    function sfxLand() {
        playTone(160, 90, 0.06, 'triangle', 0.04);
    }

    function makeNoiseTexture(w, h, paintFn) {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        paintFn(ctx, w, h);
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.magFilter = THREE.LinearFilter;
        tex.minFilter = THREE.LinearMipMapLinearFilter;
        if (renderer && renderer.capabilities && renderer.capabilities.getMaxAnisotropy) {
            tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
        }
        return tex;
    }

    function buildSharedResources() {
        if (shared) return shared;

        const barkTex = makeNoiseTexture(128, 256, function (ctx, w, h) {
            ctx.fillStyle = '#3a2412';
            ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 90; i++) {
                ctx.strokeStyle = i % 2 ? 'rgba(70,45,22,0.7)' : 'rgba(28,16,8,0.65)';
                ctx.lineWidth = 1 + (i % 3);
                const x = (i * 17) % w;
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.bezierCurveTo(x + 4, h * 0.3, x - 5, h * 0.6, x + 2, h);
                ctx.stroke();
            }
            for (let i = 0; i < 40; i++) {
                ctx.fillStyle = 'rgba(20,10,4,0.35)';
                ctx.fillRect((i * 29) % w, (i * 47) % h, 3, 8 + (i % 10));
            }
        });
        barkTex.repeat.set(1, 2);

        const dirtTex = makeNoiseTexture(256, 128, function (ctx, w, h) {
            ctx.fillStyle = '#5a3a22';
            ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 700; i++) {
                const n = Math.random();
                ctx.fillStyle = n > 0.55
                    ? 'rgba(90,62,34,0.55)'
                    : (n > 0.25 ? 'rgba(42,26,14,0.45)' : 'rgba(120,88,48,0.35)');
                ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2);
            }
            for (let i = 0; i < 30; i++) {
                ctx.fillStyle = 'rgba(34,120,58,0.22)';
                ctx.beginPath();
                ctx.ellipse(Math.random() * w, Math.random() * h, 4 + Math.random() * 10, 2 + Math.random() * 4, Math.random(), 0, Math.PI * 2);
                ctx.fill();
            }
        });
        dirtTex.repeat.set(4, 1);

        const mossTex = makeNoiseTexture(128, 128, function (ctx, w, h) {
            ctx.fillStyle = '#146334';
            ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 500; i++) {
                ctx.fillStyle = Math.random() > 0.5 ? 'rgba(52,211,153,0.35)' : 'rgba(20,83,45,0.5)';
                ctx.beginPath();
                ctx.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        mossTex.repeat.set(6, 1);

        const leafTex = makeNoiseTexture(128, 128, function (ctx, w, h) {
            ctx.fillStyle = '#0f7a38';
            ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 80; i++) {
                ctx.fillStyle = i % 3 === 0 ? 'rgba(74,222,128,0.55)' : (i % 3 === 1 ? 'rgba(21,128,61,0.6)' : 'rgba(101,163,13,0.45)');
                ctx.beginPath();
                const x = Math.random() * w;
                const y = Math.random() * h;
                ctx.ellipse(x, y, 6 + Math.random() * 10, 3 + Math.random() * 5, Math.random() * Math.PI, 0, Math.PI * 2);
                ctx.fill();
            }
        });

        shared = {
            textures: { barkTex: barkTex, dirtTex: dirtTex, mossTex: mossTex, leafTex: leafTex },
            groundGeo: new THREE.BoxGeometry(40, 20, 5.6),
            groundMat: new THREE.MeshStandardMaterial({ color: 0x2a1a10, map: dirtTex, roughness: 0.96, metalness: 0.02 }),
            strataGeo: new THREE.BoxGeometry(40, 0.9, 0.14),
            strataMat: new THREE.MeshStandardMaterial({ color: 0x1b1008, roughness: 0.98 }),
            pathGeo: new THREE.BoxGeometry(40, 0.14, 2.35),
            pathMat: new THREE.MeshStandardMaterial({ color: 0x8b5e3c, map: dirtTex, roughness: 0.88, metalness: 0.03 }),
            pathEdgeGeo: new THREE.BoxGeometry(40, 0.1, 0.35),
            pathEdgeMat: new THREE.MeshStandardMaterial({ color: 0x3f2a18, roughness: 0.92 }),
            mossGeo: new THREE.BoxGeometry(40, 0.1, 1.15),
            mossMat: new THREE.MeshStandardMaterial({ color: 0x2f9e57, map: mossTex, roughness: 0.8, emissive: 0x0d4a24, emissiveIntensity: 0.24 }),
            curbGeo: new THREE.BoxGeometry(40, 0.38, 0.42),
            curbMat: new THREE.MeshStandardMaterial({ color: 0x1f6b3a, map: mossTex, roughness: 0.75, emissive: 0x0f3d24, emissiveIntensity: 0.16 }),
            stripeGeo: new THREE.BoxGeometry(1.35, 0.04, 0.18),
            stripeMat: new THREE.MeshStandardMaterial({ color: 0xd6b089, emissive: 0x8a6340, emissiveIntensity: 0.2, roughness: 0.7 }),
            trunkGeo: new THREE.CylinderGeometry(0.22, 0.48, 5.2, 8),
            trunkMat: new THREE.MeshStandardMaterial({ color: 0x6b4423, map: barkTex, roughness: 0.9 }),
            trunkAltMat: new THREE.MeshStandardMaterial({ color: 0x7a5230, map: barkTex, roughness: 0.88 }),
            rootGeo: new THREE.ConeGeometry(0.55, 0.7, 5),
            canopyGeo: new THREE.SphereGeometry(1.55, 10, 8),
            canopyHiGeo: new THREE.SphereGeometry(1.1, 9, 7),
            canopyMat: new THREE.MeshStandardMaterial({ color: 0x2fbf5e, map: leafTex, roughness: 0.68, emissive: 0x0a6b30, emissiveIntensity: 0.2 }),
            canopyAltMat: new THREE.MeshStandardMaterial({ color: 0x1a9a48, map: leafTex, roughness: 0.74, emissive: 0x065c28, emissiveIntensity: 0.18 }),
            canopyLiteMat: new THREE.MeshStandardMaterial({ color: 0x4ade80, map: leafTex, roughness: 0.65, emissive: 0x149444, emissiveIntensity: 0.24 }),
            canopyGoldMat: new THREE.MeshStandardMaterial({ color: 0x84cc16, map: leafTex, roughness: 0.7, emissive: 0x3f6212, emissiveIntensity: 0.22 }),
            fernGeo: new THREE.ConeGeometry(0.55, 1.1, 5),
            fernMat: new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.8, emissive: 0x0a3d1f, emissiveIntensity: 0.15 }),
            vineHangGeo: new THREE.CylinderGeometry(0.04, 0.06, 2.8, 5),
            vineHangMat: new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.85, emissive: 0x1a3a0a, emissiveIntensity: 0.2 }),
            leafGeo: new THREE.PlaneGeometry(0.35, 0.18),
            leafMat: new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.7, side: THREE.DoubleSide, emissive: 0x166534, emissiveIntensity: 0.15 }),
            leafAltMat: new THREE.MeshStandardMaterial({ color: 0xa3e635, roughness: 0.7, side: THREE.DoubleSide, emissive: 0x3f6212, emissiveIntensity: 0.12 }),
            mushStemGeo: new THREE.CylinderGeometry(0.05, 0.07, 0.28, 6),
            mushCapGeo: new THREE.SphereGeometry(0.16, 8, 6),
            mushStemMat: new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.7 }),
            mushCapMat: new THREE.MeshStandardMaterial({ color: 0x166534, emissive: 0x14532d, emissiveIntensity: 0.25, roughness: 0.7 }),
            mushCapAltMat: new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.75, roughness: 0.4 }),
            rockGeo: new THREE.DodecahedronGeometry(0.35, 0),
            rockMat: new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.95 }),
            farTreeGeo: new THREE.ConeGeometry(2.2, 6.5, 6),
            farTreeMat: new THREE.MeshStandardMaterial({ color: 0x0a2e1a, roughness: 1, emissive: 0x04150c, emissiveIntensity: 0.05 }),
            // Obstacles
            vinePostGeo: new THREE.CylinderGeometry(0.14, 0.2, 1.45, 8),
            vineCrossGeo: new THREE.CylinderGeometry(0.09, 0.11, 2.05, 8),
            vineMat: new THREE.MeshStandardMaterial({ color: 0x7c2d12, emissive: 0x451a03, emissiveIntensity: 0.4, roughness: 0.75 }),
            vineLeafGeo: new THREE.SphereGeometry(0.22, 7, 5),
            vineLeafMat: new THREE.MeshStandardMaterial({ color: 0x15803d, emissive: 0x14532d, emissiveIntensity: 0.25, roughness: 0.7 }),
            thornGeo: new THREE.OctahedronGeometry(0.14, 0),
            thornMat: new THREE.MeshStandardMaterial({ color: 0xff3355, emissive: 0xff1744, emissiveIntensity: 1.15 }),
            sandBaseGeo: new THREE.CylinderGeometry(0.98, 1.12, 0.16, 20),
            sandMat: new THREE.MeshStandardMaterial({ color: 0xb45309, emissive: 0x78350f, emissiveIntensity: 0.45, roughness: 0.9 }),
            sandInnerGeo: new THREE.CylinderGeometry(0.62, 0.72, 0.08, 16),
            sandInnerMat: new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.55, roughness: 0.6 }),
            sandRimGeo: new THREE.TorusGeometry(0.98, 0.09, 8, 24),
            sandRimMat: new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.55 }),
            bubbleGeo: new THREE.SphereGeometry(0.08, 6, 6),
            bubbleMat: new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xfbbf24, emissiveIntensity: 0.8, transparent: true, opacity: 0.7 }),
            droneCoreGeo: new THREE.IcosahedronGeometry(0.4, 0),
            droneRingGeo: new THREE.TorusGeometry(0.68, 0.06, 8, 22),
            droneCloudGeo: new THREE.SphereGeometry(0.55, 10, 8),
            droneCoreMat: new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x7e22ce, emissiveIntensity: 0.95, roughness: 0.25 }),
            droneRingMat: new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.85 }),
            droneCloudMat: new THREE.MeshStandardMaterial({ color: 0xc4b5fd, emissive: 0x8b5cf6, emissiveIntensity: 0.35, transparent: true, opacity: 0.35, roughness: 0.4 }),
            // Collectibles
            coinGeo: new THREE.CylinderGeometry(0.38, 0.38, 0.1, 20),
            coinMat: new THREE.MeshStandardMaterial({ color: 0xfff176, emissive: 0xffd54f, emissiveIntensity: 1.15, metalness: 0.85, roughness: 0.16 }),
            coinRingGeo: new THREE.TorusGeometry(0.48, 0.04, 8, 20),
            coinRingMat: new THREE.MeshBasicMaterial({ color: 0xfff59d, transparent: true, opacity: 0.85 }),
            orbGeo: new THREE.OctahedronGeometry(0.4, 1),
            orbHaloGeo: new THREE.TorusGeometry(0.58, 0.05, 8, 22),
            orbMat: new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 1.05, roughness: 0.18, metalness: 0.35 }),
            orbCoreGeo: new THREE.SphereGeometry(0.16, 10, 8),
            orbCoreMat: new THREE.MeshBasicMaterial({ color: 0xa7f3d0 }),
            particleGeo: new THREE.SphereGeometry(0.1, 6, 5),
            sparkGeo: new THREE.SphereGeometry(0.06, 5, 4),
            fireflyGeo: new THREE.SphereGeometry(0.06, 6, 5),
            fireflyMat: new THREE.MeshBasicMaterial({ color: 0xbbf7d0 }),
            fireflyAltMat: new THREE.MeshBasicMaterial({ color: 0xfde68a }),
            shaftGeo: new THREE.ConeGeometry(0.85, 8.2, 8, 1, true),
            shaftMat: new THREE.MeshBasicMaterial({ color: 0xe8ffb0, transparent: true, opacity: 0.11, side: THREE.DoubleSide, depthWrite: false }),
            mistGeo: new THREE.PlaneGeometry(18, 3.5),
            mistMat: new THREE.MeshBasicMaterial({ color: 0xbaf7d8, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide }),
            canopyClusterGeo: new THREE.IcosahedronGeometry(0.55, 0)
        };
        return shared;
    }

    function createCatMesh(furColor, accentColor, zOffset, stripeColor) {
        const g = new THREE.Group();
        const furMat = new THREE.MeshStandardMaterial({ color: furColor, roughness: 0.5, metalness: 0.05 });
        const accMat = new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 0.28, roughness: 0.4 });
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
        const stripeMat = new THREE.MeshStandardMaterial({ color: stripeColor || 0x78350f, roughness: 0.55 });
        const visorMat = new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x0891b2, emissiveIntensity: 0.85, metalness: 0.4, roughness: 0.2 });
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        const noseMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.4 });

        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.56, 0.5), accMat);
        torso.position.set(0, 0.64, 0);
        torso.castShadow = true;
        g.add(torso);

        const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), furMat);
        belly.position.set(0.08, 0.58, 0);
        belly.scale.set(1.1, 0.85, 0.9);
        g.add(belly);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), furMat);
        head.position.set(0.2, 1.14, 0);
        head.castShadow = true;
        g.add(head);

        const snout = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), furMat);
        snout.position.set(0.4, 1.05, 0);
        snout.scale.set(1.1, 0.8, 0.95);
        g.add(snout);

        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), noseMat);
        nose.position.set(0.5, 1.06, 0);
        g.add(nose);

        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.42), visorMat);
        visor.position.set(0.42, 1.18, 0);
        g.add(visor);

        const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), eyeMat);
        eyeL.position.set(0.38, 1.2, -0.12);
        const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), eyeMat);
        eyeR.position.set(0.38, 1.2, 0.12);
        g.add(eyeL, eyeR);

        const earGeo = new THREE.ConeGeometry(0.11, 0.26, 5);
        const earL = new THREE.Mesh(earGeo, furMat);
        earL.position.set(0.1, 1.48, -0.14);
        earL.rotation.z = -0.15;
        const earR = new THREE.Mesh(earGeo, furMat);
        earR.position.set(0.1, 1.48, 0.14);
        earR.rotation.z = -0.15;
        g.add(earL, earR);

        const innerEarL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 4), noseMat);
        innerEarL.position.set(0.12, 1.44, -0.14);
        const innerEarR = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 4), noseMat);
        innerEarR.position.set(0.12, 1.44, 0.14);
        g.add(innerEarL, innerEarR);

        for (let s = 0; s < 3; s++) {
            const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.5), stripeMat);
            stripe.position.set(-0.08 - s * 0.12, 0.7, 0);
            stripe.rotation.z = 0.2;
            g.add(stripe);
        }

        const tail = new THREE.Group();
        const tailBase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.55, 6), furMat);
        tailBase.rotation.z = Math.PI / 2;
        tailBase.position.set(-0.28, 0, 0);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), stripeMat);
        tip.position.set(-0.58, 0.05, 0);
        tail.add(tailBase, tip);
        tail.position.set(-0.42, 0.75, 0);
        g.add(tail);

        const legGeo = new THREE.CylinderGeometry(0.07, 0.09, 0.4, 6);
        const pawGeo = new THREE.SphereGeometry(0.09, 6, 5);
        const legs = [];
        const offsets = [
            [0.22, -0.14], [0.22, 0.14], [-0.2, -0.14], [-0.2, 0.14]
        ];
        for (let i = 0; i < 4; i++) {
            const leg = new THREE.Group();
            const bone = new THREE.Mesh(legGeo, darkMat);
            bone.position.y = -0.1;
            const paw = new THREE.Mesh(pawGeo, darkMat);
            paw.position.y = -0.28;
            leg.add(bone, paw);
            leg.position.set(offsets[i][0], 0.32, offsets[i][1]);
            g.add(leg);
            legs.push(leg);
        }

        g.position.z = zOffset;
        return { root: g, tail: tail, legs: legs, head: head };
    }

    function addTree(parent, localX, depthZ, scale, res) {
        const tree = new THREE.Group();
        const trunkMat = Math.random() > 0.5 ? res.trunkMat : res.trunkAltMat;
        const trunk = new THREE.Mesh(res.trunkGeo, trunkMat);
        trunk.position.y = 2.4;
        trunk.castShadow = true;
        trunk.receiveShadow = true;
        tree.add(trunk);

        const root = new THREE.Mesh(res.rootGeo, trunkMat);
        root.position.y = 0.2;
        root.rotation.x = Math.PI;
        tree.add(root);

        const mats = [res.canopyMat, res.canopyAltMat, res.canopyLiteMat, res.canopyGoldMat];
        const canopyMat = mats[Math.floor(Math.random() * mats.length)];
        const c1 = new THREE.Mesh(res.canopyGeo, canopyMat);
        c1.position.set(0.1, 5.1, 0);
        c1.scale.set(1.25, 0.9, 1.2);
        c1.castShadow = true;
        const c2 = new THREE.Mesh(res.canopyHiGeo, res.canopyAltMat);
        c2.position.set(-0.65, 5.7, 0.35);
        c2.scale.setScalar(1.05);
        const c3 = new THREE.Mesh(res.canopyHiGeo, res.canopyLiteMat);
        c3.position.set(0.65, 5.55, -0.3);
        c3.scale.setScalar(0.95);
        const c4 = new THREE.Mesh(res.canopyClusterGeo, res.canopyGoldMat);
        c4.position.set(0.15, 6.15, 0.1);
        c4.scale.setScalar(1.35);
        tree.add(c1, c2, c3, c4);

        for (let v = 0; v < 2; v++) {
            if (Math.random() > 0.4) {
                const vine = new THREE.Mesh(res.vineHangGeo, res.vineHangMat);
                vine.position.set(0.55 + v * 0.35, 3.4 + Math.random() * 0.5, (v - 0.5) * 0.4);
                vine.rotation.z = 0.2 + Math.random() * 0.35;
                vine.scale.y = 0.7 + Math.random() * 0.5;
                tree.add(vine);
            }
        }

        tree.position.set(localX, 0, depthZ);
        tree.scale.setScalar(scale);
        tree.rotation.y = Math.random() * Math.PI * 2;
        parent.add(tree);
        return tree;
    }

    function createJungleFloor(xOffset) {
        const res = buildSharedResources();
        const floor = new THREE.Group();

        const ground = new THREE.Mesh(res.groundGeo, res.groundMat);
        ground.position.y = -10.005;
        ground.receiveShadow = true;
        floor.add(ground);

        const path = new THREE.Mesh(res.pathGeo, res.pathMat);
        path.position.y = 0.03;
        path.receiveShadow = true;
        floor.add(path);

        const edgeL = new THREE.Mesh(res.pathEdgeGeo, res.pathEdgeMat);
        edgeL.position.set(0, 0.05, -1.25);
        const edgeR = new THREE.Mesh(res.pathEdgeGeo, res.pathEdgeMat);
        edgeR.position.set(0, 0.05, 1.25);
        floor.add(edgeL, edgeR);

        const mossBack = new THREE.Mesh(res.mossGeo, res.mossMat);
        mossBack.position.set(0, 0.05, -1.75);
        const mossFront = new THREE.Mesh(res.mossGeo, res.mossMat);
        mossFront.position.set(0, 0.05, 1.75);
        floor.add(mossBack, mossFront);

        const backCurb = new THREE.Mesh(res.curbGeo, res.curbMat);
        backCurb.position.set(0, 0.14, -2.55);
        const frontCurb = new THREE.Mesh(res.curbGeo, res.curbMat);
        frontCurb.position.set(0, 0.14, 2.55);
        floor.add(backCurb, frontCurb);

        for (let s = -16; s <= 16; s += 7.2) {
            const stripe = new THREE.Mesh(res.stripeGeo, res.stripeMat);
            stripe.position.set(s, 0.1, 0);
            floor.add(stripe);
        }

        // Dense mid-depth canopy wall
        for (let j = 0; j < 12; j++) {
            const localX = -18 + j * 3.4 + (Math.random() * 1.2 - 0.6);
            const depthZ = -3.9 - Math.random() * 6.2;
            const treeScale = 0.8 + Math.random() * 0.7;
            addTree(floor, localX, depthZ, treeScale, res);
        }

        // Near-path ferns / rocks / mushrooms (keep lane clear)
        for (let k = 0; k < 8; k++) {
            const side = k % 2 === 0 ? -1 : 1;
            const fx = -17 + k * 4.8 + Math.random();
            const fz = side * (1.85 + Math.random() * 0.45);

            if (Math.random() > 0.4) {
                const fern = new THREE.Mesh(res.fernGeo, res.fernMat);
                fern.position.set(fx, 0.45, fz);
                fern.scale.set(0.7 + Math.random() * 0.5, 0.8 + Math.random() * 0.5, 0.7);
                fern.rotation.y = Math.random() * Math.PI;
                floor.add(fern);
            } else {
                const rock = new THREE.Mesh(res.rockGeo, res.rockMat);
                rock.position.set(fx, 0.18, fz);
                rock.scale.setScalar(0.6 + Math.random() * 0.7);
                rock.rotation.set(Math.random(), Math.random(), Math.random());
                rock.castShadow = true;
                floor.add(rock);
            }

            if (Math.random() > 0.45) {
                const mush = new THREE.Group();
                const stem = new THREE.Mesh(res.mushStemGeo, res.mushStemMat);
                stem.position.y = 0.14;
                const cap = new THREE.Mesh(res.mushCapGeo, Math.random() > 0.5 ? res.mushCapMat : res.mushCapAltMat);
                cap.position.y = 0.3;
                cap.scale.set(1.2, 0.7, 1.2);
                mush.add(stem, cap);
                mush.position.set(fx + side * 0.35, 0, fz + side * 0.15);
                mush.scale.setScalar(0.9 + Math.random() * 0.8);
                floor.add(mush);
            }
        }

        // Far silhouette canopy + upper/cliff vertical depth for tall viewports
        for (let f = 0; f < 5; f++) {
            const far = new THREE.Mesh(res.farTreeGeo, res.farTreeMat);
            far.position.set(-15 + f * 8 + Math.random() * 2, 3.8 + Math.random() * 1.6, -10.5 - Math.random() * 2.5);
            far.scale.set(1.35 + Math.random() * 0.8, 1.35 + Math.random() * 0.75, 1);
            floor.add(far);
        }

        // Layered dark-earth cliff strata bands for tall portrait depth
        const strataUpper = new THREE.Mesh(res.strataGeo, res.strataMat);
        strataUpper.position.set(0, -2.2, 2.81);
        const strataLower = new THREE.Mesh(res.strataGeo, res.strataMat);
        strataLower.position.set(0, -5.4, 2.81);
        strataLower.scale.y = 1.45;
        floor.add(strataUpper, strataLower);

        // Rooted moss/vine clusters anchored directly under the front curb + embedded cliff rocks/mushrooms
        for (let c = 0; c < 8; c++) {
            const cx = -17 + c * 4.8 + (Math.random() - 0.5) * 1.4;
            const sy = 0.25 + Math.random() * 0.3;
            const cliffVine = new THREE.Mesh(res.vineHangGeo, res.vineHangMat);
            cliffVine.position.set(cx, -0.08 - 1.4 * sy, 2.83);
            cliffVine.scale.set(1.25, sy, 1.1);
            cliffVine.rotation.z = (Math.random() - 0.5) * 0.14;
            floor.add(cliffVine);

            if (c % 2 === 0) {
                const cliffRock = new THREE.Mesh(res.rockGeo, res.rockMat);
                cliffRock.position.set(cx + 1.1, -0.85 - Math.random() * 0.9, 2.84);
                cliffRock.scale.set(0.85 + Math.random() * 0.5, 0.55 + Math.random() * 0.35, 0.55);
                cliffRock.rotation.set(Math.random(), Math.random(), Math.random());
                floor.add(cliffRock);
            } else {
                const cliffMush = new THREE.Group();
                const stem = new THREE.Mesh(res.mushStemGeo, res.mushStemMat);
                stem.position.y = 0.14;
                const cap = new THREE.Mesh(res.mushCapGeo, c % 4 === 1 ? res.mushCapMat : res.mushCapAltMat);
                cap.position.y = 0.3;
                cap.scale.set(1.2, 0.7, 1.2);
                cliffMush.add(stem, cap);
                cliffMush.position.set(cx + 0.7, -0.8 - Math.random() * 0.85, 2.84);
                cliffMush.rotation.x = 0.28;
                cliffMush.scale.setScalar(0.85 + Math.random() * 0.4);
                floor.add(cliffMush);
            }
        }

        // Scattered ground leaves
        for (let L = 0; L < 14; L++) {
            const leaf = new THREE.Mesh(res.leafGeo, L % 2 ? res.leafMat : res.leafAltMat);
            leaf.position.set(-18 + Math.random() * 36, 0.1, (Math.random() - 0.5) * 3.6);
            leaf.rotation.set(-Math.PI / 2, 0, Math.random() * Math.PI);
            leaf.scale.setScalar(0.8 + Math.random());
            floor.add(leaf);
        }

        floor.position.x = xOffset;
        scene.add(floor);
        floorSegments.push(floor);
        return floor;
    }

    function createAtmosphere() {
        const res = buildSharedResources();
        fxGroup = new THREE.Group();
        scene.add(fxGroup);

        for (let i = 0; i < 40; i++) {
            const mat = i % 3 === 0 ? res.fireflyAltMat : res.fireflyMat;
            const bug = new THREE.Mesh(res.fireflyGeo, mat);
            bug.position.set(
                -8 + Math.random() * 28,
                0.6 + Math.random() * 4.8,
                -2.2 + Math.random() * 4.4
            );
            fxGroup.add(bug);
            atmospherics.push({
                mesh: bug,
                kind: 'firefly',
                phase: Math.random() * Math.PI * 2,
                speed: 0.4 + Math.random() * 0.8,
                amp: 0.15 + Math.random() * 0.35,
                baseY: bug.position.y
            });
        }

        for (let i = 0; i < 24; i++) {
            const leaf = new THREE.Mesh(res.leafGeo, i % 2 ? res.leafMat : res.leafAltMat);
            leaf.position.set(
                -6 + Math.random() * 26,
                1.5 + Math.random() * 4,
                -1.5 + Math.random() * 3
            );
            leaf.rotation.set(Math.random(), Math.random(), Math.random());
            fxGroup.add(leaf);
            atmospherics.push({
                mesh: leaf,
                kind: 'leaf',
                phase: Math.random() * Math.PI * 2,
                speed: 0.3 + Math.random() * 0.5,
                spin: 0.02 + Math.random() * 0.04,
                drift: 0.01 + Math.random() * 0.02
            });
        }

        for (let i = 0; i < 7; i++) {
            const shaft = new THREE.Mesh(res.shaftGeo, res.shaftMat.clone());
            shaft.position.set(-4 + i * 3.8, 4.4, -2.8 - (i % 2) * 1.1);
            shaft.rotation.x = Math.PI;
            shaft.rotation.z = (Math.random() - 0.5) * 0.3;
            shaft.scale.set(0.8 + Math.random() * 0.6, 1, 0.8 + Math.random() * 0.5);
            fxGroup.add(shaft);
            lightShafts.push(shaft);
        }

        for (let i = 0; i < 3; i++) {
            const mist = new THREE.Mesh(res.mistGeo, res.mistMat.clone());
            mist.position.set(4 + i * 6, 1.2 + i * 0.4, -2.8);
            mist.rotation.y = 0.15;
            fxGroup.add(mist);
            atmospherics.push({
                mesh: mist,
                kind: 'mist',
                phase: i * 1.7,
                speed: 0.15,
                baseX: mist.position.x
            });
        }
    }

    function getCameraFraming(aspect) {
        const safeAspect = Math.max(0.38, aspect || 1.77);
        if (safeAspect >= 1.25) {
            return { fov: 54, camX: 1.35, camY: 3.85, camZ: 11.2, lookX: 1.7, lookY: 1.35 };
        }
        const t = Math.max(0, Math.min(1, (1.25 - safeAspect) / 0.8));
        const fov = 54 + 6 * t;
        const halfW = 5.6 + 2.0 * (1 - t);
        const camX = 1.35 + (-0.95 - 1.35) * t;
        const lookX = 1.7 + (-0.85 - 1.7) * t;
        const halfFovRad = (fov * Math.PI) / 360;
        const rawZ = halfW / (Math.tan(halfFovRad) * safeAspect);
        const camZ = Math.max(11.2, Math.min(23.5, rawZ));
        const camY = 3.85 + 0.65 * t;
        const lookY = 1.35 - 0.2 * t;
        return { fov: fov, camX: camX, camY: camY, camZ: camZ, lookX: lookX, lookY: lookY };
    }

    function applyCameraFraming(immediate) {
        if (!camera) return;
        const framing = getCameraFraming(camera.aspect);
        if (camera.fov !== framing.fov) {
            camera.fov = framing.fov;
            camera.updateProjectionMatrix();
        }
        if (scene && scene.fog) {
            scene.fog.density = 0.022 * (11.2 / framing.camZ);
        }
        if (immediate) {
            camera.position.set(framing.camX, framing.camY, framing.camZ);
            camera.lookAt(framing.lookX, framing.lookY, 0);
        }
    }

    function getLeftVisibleX() {
        const aspect = camera ? camera.aspect : 1.77;
        const framing = getCameraFraming(aspect);
        const fov = camera ? camera.fov : framing.fov;
        const halfFovRad = (fov * Math.PI) / 360;
        return framing.lookX - framing.camZ * Math.tan(halfFovRad) * Math.max(0.38, aspect);
    }

    function initScene() {
        canvas = document.getElementById('TEMPLATE-4weird-gameCanvas');
        const frame = canvas.parentElement;
        const w = frame.clientWidth || 960;
        const h = frame.clientHeight || 540;

        scene = new THREE.Scene();
        scene.background = new THREE.Color(ZONES[0].sky);
        scene.fog = new THREE.FogExp2(ZONES[0].fog, 0.022);

        camera = new THREE.PerspectiveCamera(54, w / h, 0.1, 120);
        applyCameraFraming(true);

        const isMobile = window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 640;
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !isMobile, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 2));
        renderer.setSize(w, h, false);
        renderer.shadowMap.enabled = !isMobile;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        if (renderer.outputEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;

        ambientLight = new THREE.AmbientLight(ZONES[0].ambient, 0.52);
        scene.add(ambientLight);

        hemiLight = new THREE.HemisphereLight(0xb6f5c8, 0x2a1a0c, 0.88);
        scene.add(hemiLight);

        dirLight = new THREE.DirectionalLight(ZONES[0].sun, 1.35);
        dirLight.position.set(6, 16, 8);
        dirLight.castShadow = renderer.shadowMap.enabled;
        dirLight.shadow.mapSize.width = 512;
        dirLight.shadow.mapSize.height = 512;
        dirLight.shadow.camera.near = 1;
        dirLight.shadow.camera.far = 55;
        dirLight.shadow.camera.left = -16;
        dirLight.shadow.camera.right = 16;
        dirLight.shadow.camera.top = 16;
        dirLight.shadow.camera.bottom = -10;
        dirLight.shadow.bias = -0.0009;
        scene.add(dirLight);

        fillLight = new THREE.DirectionalLight(0x67e8f9, 0.22);
        fillLight.position.set(-10, 5, 4);
        scene.add(fillLight);

        rimLight = new THREE.PointLight(ZONES[0].glow, 1.55, 28, 1.4);
        rimLight.position.set(-3.5, 3.2, -1.5);
        scene.add(rimLight);

        mushLight = new THREE.PointLight(0x34d399, 0.85, 14, 2);
        mushLight.position.set(2, 1.1, 1.6);
        scene.add(mushLight);

        playerGroup = new THREE.Group();
        playerGroup.position.set(PLAYER_X, 0, 0);

        const catA = createCatMesh(0xfbbf24, 0x059669, -0.38, 0x92400e);
        const catB = createCatMesh(0xe2e8f0, 0x1d4ed8, 0.38, 0x1e3a8a);
        catPair = [catA, catB];
        playerGroup.add(catA.root, catB.root);

        shieldBubble = new THREE.Mesh(
            new THREE.SphereGeometry(1.22, 22, 16),
            new THREE.MeshStandardMaterial({
                color: 0x34d399,
                emissive: 0x10b981,
                emissiveIntensity: 0.35,
                transparent: true,
                opacity: 0.22,
                roughness: 0.15,
                metalness: 0.1,
                wireframe: false
            })
        );
        shieldBubble.position.set(0.05, 0.78, 0);
        shieldBubble.visible = false;
        playerGroup.add(shieldBubble);

        shieldGlow = new THREE.Mesh(
            new THREE.SphereGeometry(1.28, 16, 12),
            new THREE.MeshBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.12, wireframe: true })
        );
        shieldGlow.position.copy(shieldBubble.position);
        shieldGlow.visible = false;
        playerGroup.add(shieldGlow);

        scene.add(playerGroup);

        for (let i = 0; i < 3; i++) {
            createJungleFloor(i * 40 - 16);
        }
        createAtmosphere();
    }

    function onWindowResize() {
        if (!canvas || !renderer || !camera) return;
        const frame = canvas.parentElement;
        const w = frame.clientWidth || 960;
        const h = frame.clientHeight || 540;
        const ratio = renderer.getPixelRatio();
        if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio)) {
            renderer.setSize(w, h, false);
        }
        const aspect = w / h;
        const framing = getCameraFraming(aspect);
        if (camera.aspect !== aspect || camera.fov !== framing.fov) {
            camera.aspect = aspect;
            camera.fov = framing.fov;
            camera.updateProjectionMatrix();
        }
        if (scene && scene.fog) {
            scene.fog.density = 0.022 * (11.2 / framing.camZ);
        }
        if (!isPlaying || isPaused) {
            camera.position.set(framing.camX, framing.camY, framing.camZ);
            camera.lookAt(framing.lookX, framing.lookY, 0);
        }
    }

    const particleMats = {};

    function spawnParticles(x, y, z, colorHex, count, opts) {
        const res = buildSharedResources();
        if (!particleMats[colorHex]) {
            particleMats[colorHex] = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 });
        }
        const mat = particleMats[colorHex];
        const geo = (opts && opts.spark) ? res.sparkGeo : res.particleGeo;
        const spread = (opts && opts.spread) || 0.6;
        for (let i = 0; i < count; i++) {
            const mesh = new THREE.Mesh(geo, mat.clone ? mat : mat);
            mesh.position.set(x, y, z + (Math.random() - 0.5) * spread);
            scene.add(mesh);
            particles.push({
                mesh: mesh,
                mat: mat,
                vx: (Math.random() - 0.5) * ((opts && opts.vx) || 0.28),
                vy: 0.06 + Math.random() * ((opts && opts.vy) || 0.22),
                vz: (Math.random() - 0.5) * 0.18,
                life: 22 + Math.floor(Math.random() * 16),
                fade: true
            });
        }
    }

    function spawnObstacle() {
        const res = buildSharedResources();
        const roll = Math.random();
        const group = new THREE.Group();
        let kind = 'vine';

        if (roll < 0.36) {
            kind = 'vine';
            const leftP = new THREE.Mesh(res.vinePostGeo, res.vineMat);
            leftP.position.set(0, 0.72, -0.82);
            leftP.castShadow = true;
            const rightP = new THREE.Mesh(res.vinePostGeo, res.vineMat);
            rightP.position.set(0, 0.72, 0.82);
            rightP.castShadow = true;
            const bar = new THREE.Mesh(res.vineCrossGeo, res.vineMat);
            bar.rotation.x = Math.PI / 2;
            bar.position.set(0, 1.05, 0);
            bar.castShadow = true;
            group.add(leftP, rightP, bar);

            for (let t = -0.7; t <= 0.7; t += 0.35) {
                const th = new THREE.Mesh(res.thornGeo, res.thornMat);
                th.position.set(0.14, 1.18, t);
                group.add(th);
                if (Math.random() > 0.4) {
                    const leaf = new THREE.Mesh(res.vineLeafGeo, res.vineLeafMat);
                    leaf.position.set(-0.15, 0.9 + Math.random() * 0.3, t * 0.9);
                    leaf.scale.setScalar(0.55 + Math.random() * 0.35);
                    group.add(leaf);
                }
            }
            // Hanging vine tendril for silhouette readability
            const hang = new THREE.Mesh(res.vineHangGeo, res.vineHangMat);
            hang.position.set(0.05, 1.9, 0);
            hang.scale.set(0.7, 0.55, 0.7);
            group.add(hang);

            group.position.set(25, 0, 0);
            group.userData = { kind: kind, minY: 0, maxY: 1.28, halfX: 0.5 };
        } else if (roll < 0.70) {
            kind = 'quicksand';
            const pool = new THREE.Mesh(res.sandBaseGeo, res.sandMat);
            pool.position.y = 0.05;
            pool.receiveShadow = true;
            const inner = new THREE.Mesh(res.sandInnerGeo, res.sandInnerMat);
            inner.position.y = 0.1;
            const rim = new THREE.Mesh(res.sandRimGeo, res.sandRimMat);
            rim.rotation.x = Math.PI / 2;
            rim.position.y = 0.11;
            group.add(pool, inner, rim);

            const bubbles = [];
            for (let b = 0; b < 4; b++) {
                const bub = new THREE.Mesh(res.bubbleGeo, res.bubbleMat);
                bub.position.set((Math.random() - 0.5) * 0.8, 0.18, (Math.random() - 0.5) * 0.8);
                group.add(bub);
                bubbles.push(bub);
            }
            group.position.set(25, 0, 0);
            group.userData = { kind: kind, minY: 0, maxY: 0.48, halfX: 0.88, spinner: rim, bubbles: bubbles };
        } else {
            kind = 'fogDrone';
            const cloud = new THREE.Mesh(res.droneCloudGeo, res.droneCloudMat);
            cloud.scale.set(1.4, 0.85, 1.2);
            const core = new THREE.Mesh(res.droneCoreGeo, res.droneCoreMat);
            core.castShadow = true;
            const ring = new THREE.Mesh(res.droneRingGeo, res.droneRingMat);
            ring.rotation.x = Math.PI / 2.4;
            group.add(cloud, core, ring);
            group.position.set(25, 1.78, 0);
            group.userData = { kind: kind, minY: 1.12, maxY: 2.35, halfX: 0.58, spinner: ring, bob: true };
        }

        scene.add(group);
        obstacles.push(group);
    }

    function spawnCollectible(forceShield) {
        const res = buildSharedResources();
        const isShield = forceShield || (shields < 2 && Math.random() < 0.14);
        const group = new THREE.Group();
        const laneY = Math.random() < 0.45 ? 2.2 : 0.78;

        if (isShield) {
            const orb = new THREE.Mesh(res.orbGeo, res.orbMat);
            const halo = new THREE.Mesh(res.orbHaloGeo, res.orbMat);
            const core = new THREE.Mesh(res.orbCoreGeo, res.orbCoreMat);
            group.add(orb, halo, core);
            group.position.set(26, Math.max(1.25, laneY), 0);
            group.userData = { type: 'emerald', spinY: 0.09 };
        } else {
            const coin = new THREE.Mesh(res.coinGeo, res.coinMat);
            coin.rotation.x = Math.PI / 2;
            coin.castShadow = true;
            const ring = new THREE.Mesh(res.coinRingGeo, res.coinRingMat);
            ring.rotation.x = Math.PI / 2;
            group.add(coin, ring);
            group.position.set(26, laneY, 0);
            group.userData = { type: 'coin', spinY: 0.1 };
        }

        scene.add(group);
        collectibles.push(group);
    }

    function setFeed(text) {
        if (elStatus) elStatus.textContent = text;
    }

    function showRaceBanner(text) {
        if (!elRaceBanner) return;
        elRaceBanner.textContent = text;
        elRaceBanner.classList.remove('hidden');
        // Restart pop animation cleanly on text change (GET READY! -> GO!)
        elRaceBanner.style.animation = 'none';
        void elRaceBanner.offsetWidth;
        elRaceBanner.style.animation = '';
    }

    function hideRaceBanner() {
        if (elRaceBanner) elRaceBanner.classList.add('hidden');
    }

    function setMobileControlsVisible(show) {
        if (elMobileControls) elMobileControls.classList.toggle('hidden', !show);
    }

    let previousScore, previousRevenue, previousCombo, previousShields, previousBest;
    function updateHud() {
        const displayScore = Math.floor(score);
        const displayBest = Math.max(bestData.score, displayScore);
        if (elScore && previousScore !== displayScore) elScore.textContent = String(displayScore);
        if (elRev && previousRevenue !== revenue) elRev.textContent = '$' + revenue.toLocaleString();
        if (elCombo && previousCombo !== combo) elCombo.textContent = 'x' + combo;
        if (elShield && previousShields !== shields) elShield.textContent = String(shields);
        if (elBest && previousBest !== displayBest) elBest.textContent = String(displayBest);
        previousScore = displayScore;
        previousRevenue = revenue;
        previousCombo = combo;
        previousShields = shields;
        previousBest = displayBest;
        if (typeof window !== 'undefined') window.__revenueJungleScore = displayScore;
    }

    function doJump(isDouble) {
        if (isDouble) {
            playerVy = DOUBLE_JUMP_VY;
            jumpsLeft = 0;
            flipAngle = Math.PI * 2;
            sfxJump(true);
            spawnParticles(PLAYER_X, playerY + 0.35, 0, 0x67e8f9, 10, { spark: true });
        } else {
            playerVy = JUMP_VY;
            jumpsLeft = 1;
            coyoteTimer = 0;
            sfxJump(false);
            spawnParticles(PLAYER_X, 0.12, 0, 0x86efac, 8, { vy: 0.18 });
        }
        jumpBufferTimer = 0;
        jumpHeld = true;
        landSquash = 0;
    }

    function tryJump() {
        if (!isPlaying || isPaused) return;
        if (introActive) {
            if (introTime >= INTRO_DURATION * 0.78) {
                jumpBufferTimer = JUMP_BUFFER_MS;
            }
            return;
        }
        ensureAudio();
        duckHold = false;
        isDucking = false;
        duckTimer = 0;

        const grounded = playerY <= 0.04 || coyoteTimer > 0;
        if (grounded && (jumpsLeft >= 1 || playerY <= 0.04)) {
            doJump(false);
        } else if (jumpsLeft > 0 && playerY > 0.04) {
            doJump(true);
        } else {
            jumpBufferTimer = JUMP_BUFFER_MS;
        }
    }

    function jump() {
        tryJump();
    }

    function setDuck(active) {
        if (introActive) {
            duckHold = false;
            return;
        }
        duckHold = Boolean(active);
        if (!isPlaying || isPaused) return;
        if (active) {
            ensureAudio();
            jumpHeld = false;
            if (playerY > 0.05) {
                playerVy = Math.min(playerVy, -0.32);
            }
            if (!isDucking) sfxSlide();
            isDucking = true;
            duckTimer = 0.58;
        }
    }

    function clearEntities() {
        for (let i = 0; i < obstacles.length; i++) scene.remove(obstacles[i]);
        obstacles = [];
        for (let i = 0; i < collectibles.length; i++) scene.remove(collectibles[i]);
        collectibles = [];
        for (let i = 0; i < particles.length; i++) {
            scene.remove(particles[i].mesh);
        }
        particles = [];
    }

    function resetRunState() {
        clearEntities();
        score = 0;
        revenue = 0;
        distanceMeters = 0;
        speed = BASE_SPEED;
        combo = 1;
        comboTimer = 0;
        shields = 0;
        invulnTimer = 0;
        shakeTimer = 0;
        zoneIndex = 0;
        zoneBlend = 0;
        nearMissCooldown = 0;

        playerY = 0;
        playerVy = 0;
        jumpsLeft = 2;
        isDucking = false;
        duckHold = false;
        duckTimer = 0;
        flipAngle = 0;
        runCycle = 0;
        coyoteTimer = 0;
        jumpBufferTimer = 0;
        jumpHeld = false;
        landSquash = 0;
        wasAirborne = false;

        introStartX = Math.min(PLAYER_X - 4.8, getLeftVisibleX() - 1.6);
        introActive = true;
        introTime = 0;
        introGoTimer = 0;
        introDustTimer = 0;
        currentPlayerX = introStartX;

        spawnTimer = 1.35;
        coinTimer = 0.45;

        playerGroup.position.set(currentPlayerX, 0, 0);
        playerGroup.scale.set(1, 1, 1);
        playerGroup.rotation.set(0, 0, 0);
        shieldBubble.visible = false;
        shieldGlow.visible = false;

        applyZoneColors(ZONES[0], 1);
        setFeed('Twin explorers sprinting onto the trail...');
        updateHud();
    }

    function applyZoneColors(z, t) {
        const blend = Math.max(0, Math.min(1, t));
        if (blend >= 0.99) {
            scene.background.setHex(z.sky);
            scene.fog.color.setHex(z.fog);
            rimLight.color.setHex(z.glow);
            ambientLight.color.setHex(z.ambient);
            dirLight.color.setHex(z.sun);
        } else {
            scene.background.lerp(new THREE.Color(z.sky), blend);
            scene.fog.color.lerp(new THREE.Color(z.fog), blend);
            rimLight.color.lerp(new THREE.Color(z.glow), blend);
            ambientLight.color.lerp(new THREE.Color(z.ambient), blend);
            dirLight.color.lerp(new THREE.Color(z.sun), blend);
        }
        hemiLight.color.setHex(z.glow);
    }

    function startGame() {
        ensureAudio();
        resetRunState();
        isPlaying = true;
        isPaused = false;
        if (elStart) elStart.classList.add('hidden');
        if (elPause) elPause.classList.add('hidden');
        if (elOver) elOver.classList.add('hidden');
        setMobileControlsVisible(true);
        showRaceBanner('GET READY!');
        lastTime = performance.now();
    }

    function pauseGame() {
        if (!isPlaying || isPaused) return;
        isPaused = true;
        setMobileControlsVisible(false);
        if (elPause) elPause.classList.remove('hidden');
    }

    function resumeGame() {
        if (!isPlaying || !isPaused) return;
        ensureAudio();
        isPaused = false;
        if (elPause) elPause.classList.add('hidden');
        setMobileControlsVisible(true);
        lastTime = performance.now();
    }

    function restartGame() {
        startGame();
    }

    function endGame() {
        isPlaying = false;
        isPaused = false;
        introActive = false;
        hideRaceBanner();
        setMobileControlsVisible(false);
        sfxCrash();
        saveBest();
        if (elFinalScore) elFinalScore.textContent = String(Math.floor(score));
        if (elFinalRev) elFinalRev.textContent = '$' + revenue.toLocaleString();
        if (elOver) elOver.classList.remove('hidden');
        setFeed('Expedition Ended · Best Score: ' + bestData.score);
    }

    function updateZone(dtSec) {
        let nextIdx = 0;
        for (let i = ZONES.length - 1; i >= 0; i--) {
            if (score >= ZONES[i].minScore) {
                nextIdx = i;
                break;
            }
        }
        if (nextIdx !== zoneIndex) {
            zoneIndex = nextIdx;
            zoneBlend = 0;
            setFeed('Entered ' + ZONES[zoneIndex].name + '! Pace Rising');
            spawnParticles(PLAYER_X + 2, 1.5, 0, ZONES[zoneIndex].glow, 16, { spread: 1.4, vy: 0.3 });
        }
        if (zoneBlend < 1) {
            zoneBlend = Math.min(1, zoneBlend + dtSec * 0.55);
            applyZoneColors(ZONES[zoneIndex], 0.12 + zoneBlend * 0.88);
        }
    }

    function updateAtmosphere(scale, dtSec) {
        worldTime += dtSec;
        for (let i = 0; i < atmospherics.length; i++) {
            const a = atmospherics[i];
            const m = a.mesh;
            if (a.kind === 'firefly') {
                m.position.y = a.baseY + Math.sin(worldTime * a.speed + a.phase) * a.amp;
                m.position.x += Math.sin(worldTime * 0.3 + a.phase) * 0.004 * scale;
                const pulse = 0.55 + 0.45 * Math.sin(worldTime * 3 + a.phase);
                m.scale.setScalar(0.7 + pulse * 0.6);
                if (m.position.x < -12) m.position.x += 30;
            } else if (a.kind === 'leaf') {
                m.position.y -= a.drift * scale;
                m.position.x -= a.drift * 1.4 * scale;
                m.rotation.x += a.spin * scale;
                m.rotation.z += a.spin * 0.7 * scale;
                if (m.position.y < 0.2 || m.position.x < -12) {
                    m.position.set(12 + Math.random() * 10, 2 + Math.random() * 3.5, -1.5 + Math.random() * 3);
                }
            } else if (a.kind === 'mist') {
                m.position.x = a.baseX + Math.sin(worldTime * a.speed + a.phase) * 1.2;
                if (m.material && m.material.opacity !== undefined) {
                    m.material.opacity = 0.04 + 0.03 * Math.sin(worldTime * 0.4 + a.phase);
                }
            }
        }
        for (let s = 0; s < lightShafts.length; s++) {
            const shaft = lightShafts[s];
            if (shaft.material) {
                shaft.material.opacity = 0.045 + 0.035 * Math.sin(worldTime * 0.7 + s);
            }
        }
        if (mushLight) {
            mushLight.intensity = 0.65 + 0.35 * Math.sin(worldTime * 2.2);
        }
        if (rimLight) {
            rimLight.intensity = 1.35 + 0.35 * Math.sin(worldTime * 1.1);
        }
    }

    function updateCameraRig(framing, speedPull, yOffset, shakeX, shakeY, lookLead) {
        const camTargetY = framing.camY + yOffset * 0.22;
        const camTargetZ = framing.camZ - speedPull;
        camera.position.x = framing.camX + shakeX;
        camera.position.y += (camTargetY + shakeY - camera.position.y) * 0.12;
        camera.position.z += (camTargetZ - camera.position.z) * 0.08;
        camera.lookAt(framing.lookX + lookLead, framing.lookY + yOffset * 0.15, 0);
    }

    function stepSimulation(dt) {
        const scale = Math.min(dt / 16.6667, 2.5);
        const dtSec = dt / 1000;
        const framing = getCameraFraming(camera.aspect);

        if (introActive) {
            introTime += dtSec;
            const p = Math.min(1, introTime / INTRO_DURATION);
            const ease = 1 - Math.pow(1 - p, 2.5);
            currentPlayerX = introStartX + (PLAYER_X - introStartX) * ease;
            const hopY = (p > 0.42 && p < 0.84) ? Math.sin(((p - 0.42) / 0.42) * Math.PI) * 0.42 : 0;

            updateAtmosphere(scale, dtSec);
            const idleStep = BASE_SPEED * 0.18 * scale;
            for (let i = 0; i < floorSegments.length; i++) {
                const seg = floorSegments[i];
                seg.position.x -= idleStep;
                if (seg.position.x < -56) seg.position.x += 120;
            }

            runCycle += dtSec * 15;
            for (let c = 0; c < catPair.length; c++) {
                const cat = catPair[c];
                const phase = runCycle + c * 1.45;
                cat.tail.rotation.z = 0.45 + Math.sin(phase * 1.2) * 0.35;
                cat.tail.rotation.y = Math.sin(phase * 0.8) * 0.2;
                if (cat.head) cat.head.rotation.z = Math.sin(phase * 0.6) * 0.05;
                if (hopY > 0.08) {
                    for (let l = 0; l < 4; l++) cat.legs[l].rotation.z = 0.45;
                } else {
                    cat.legs[0].rotation.z = Math.sin(phase) * 0.8;
                    cat.legs[1].rotation.z = -Math.sin(phase) * 0.8;
                    cat.legs[2].rotation.z = -Math.sin(phase) * 0.8;
                    cat.legs[3].rotation.z = Math.sin(phase) * 0.8;
                }
            }

            playerGroup.position.set(currentPlayerX, hopY, 0);
            playerGroup.scale.set(1, 1, 1);
            playerGroup.rotation.set(0, 0, -0.07 * (1 - p));

            introDustTimer -= dtSec;
            if (introDustTimer <= 0 && hopY < 0.08) {
                spawnParticles(currentPlayerX - 0.45, 0.1, 0, 0xa3e635, 3, { vy: 0.14, spark: true });
                introDustTimer = 0.09;
            }

            for (let i = particles.length - 1; i >= 0; i--) {
                const pt = particles[i];
                pt.mesh.position.x += pt.vx * scale;
                pt.mesh.position.y += pt.vy * scale;
                pt.mesh.position.z += pt.vz * scale;
                pt.vy -= 0.009 * scale;
                pt.life -= scale;
                if (pt.fade && pt.mesh.material && pt.mesh.material.opacity !== undefined) {
                    pt.mesh.material.opacity = Math.max(0, pt.life / 30);
                }
                pt.mesh.scale.setScalar(Math.max(0.15, pt.life / 28));
                if (pt.life <= 0) {
                    scene.remove(pt.mesh);
                    particles.splice(i, 1);
                }
            }

            updateCameraRig(framing, 0, hopY, 0, 0, 0);
            updateHud();

            if (p >= 1) {
                introActive = false;
                currentPlayerX = PLAYER_X;
                playerGroup.position.set(PLAYER_X, 0, 0);
                playerGroup.rotation.set(0, 0, 0);
                playTone(440, 660, 0.12, 'triangle', 0.08);
                playTone(660, 880, 0.16, 'sine', 0.08);
                spawnParticles(PLAYER_X - 0.35, 0.35, 0, 0x4ade80, 14, { spread: 0.9, vy: 0.22, spark: true });
                showRaceBanner('GO!');
                introGoTimer = 0.65;
                spawnTimer = 0.95;
                coinTimer = 0.3;
                setFeed(ZONES[0].name + ' · GO! Double-Jump & Slide');
                if (jumpBufferTimer > 0) {
                    doJump(false);
                }
            }
            return;
        }

        if (introGoTimer > 0) {
            introGoTimer = Math.max(0, introGoTimer - dtSec);
            if (introGoTimer <= 0) hideRaceBanner();
        }

        playerGroup.position.x = PLAYER_X;
        speed = Math.min(MAX_SPEED, BASE_SPEED + distanceMeters * 0.000185);
        const moveStep = speed * scale;

        distanceMeters += moveStep * 1.4;
        score += moveStep * 1.65;

        if (comboTimer > 0) {
            comboTimer -= dtSec;
            if (comboTimer <= 0 && combo > 1) combo = 1;
        }
        if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dtSec);
        if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dtSec);
        if (nearMissCooldown > 0) nearMissCooldown = Math.max(0, nearMissCooldown - dtSec);
        if (coyoteTimer > 0) coyoteTimer = Math.max(0, coyoteTimer - dt);
        if (jumpBufferTimer > 0) jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);
        if (landSquash > 0) landSquash = Math.max(0, landSquash - dtSec * 3.2);

        updateZone(dtSec);
        updateAtmosphere(scale, dtSec);

        for (let i = 0; i < floorSegments.length; i++) {
            const seg = floorSegments[i];
            seg.position.x -= moveStep;
            if (seg.position.x < -56) {
                seg.position.x += 120;
            }
        }

        // Variable jump cut
        if (!jumpHeld && playerVy > 0) {
            playerVy *= Math.pow(VAR_JUMP_CUT, scale * 0.35);
        }

        const wasGrounded = playerY <= 0.02;
        playerVy += GRAVITY * scale;
        playerY += playerVy * scale;

        if (playerY <= 0) {
            if (wasAirborne && playerVy < -0.05) {
                landSquash = 1;
                sfxLand();
                spawnParticles(PLAYER_X, 0.08, 0, 0xa3e635, 5, { vy: 0.12, spark: true });
            }
            playerY = 0;
            playerVy = 0;
            jumpsLeft = 2;
            coyoteTimer = COYOTE_MS;
            wasAirborne = false;
            if (jumpBufferTimer > 0) {
                doJump(false);
            }
        } else {
            if (wasGrounded) coyoteTimer = COYOTE_MS;
            wasAirborne = true;
        }

        if (duckTimer > 0) duckTimer -= dtSec;
        isDucking = (duckHold || duckTimer > 0) && playerY <= 0.12;

        const squashY = 1 - landSquash * 0.22;
        const squashX = 1 + landSquash * 0.18;
        const targetScaleY = (isDucking ? 0.5 : 1.0) * squashY;
        const targetScaleX = (isDucking ? 1.2 : 1.0) * squashX;
        const targetScaleZ = (isDucking ? 1.05 : 1.0) * squashX;
        const lerpK = Math.min(1, 0.38 * scale);
        playerGroup.scale.y += (targetScaleY - playerGroup.scale.y) * lerpK;
        playerGroup.scale.x += (targetScaleX - playerGroup.scale.x) * lerpK;
        playerGroup.scale.z += (targetScaleZ - playerGroup.scale.z) * lerpK;
        playerGroup.position.y = playerY;

        if (flipAngle > 0) {
            const deltaFlip = Math.min(flipAngle, 0.26 * scale);
            flipAngle -= deltaFlip;
            playerGroup.rotation.z = -flipAngle;
        } else {
            playerGroup.rotation.z = isDucking ? -0.16 : (playerVy > 0.05 ? 0.12 : (playerVy < -0.08 ? -0.08 : 0));
        }

        runCycle += moveStep * 2.05;
        for (let c = 0; c < catPair.length; c++) {
            const cat = catPair[c];
            const phase = runCycle + c * 1.45;
            cat.tail.rotation.z = 0.35 + Math.sin(phase * 1.1) * 0.35;
            cat.tail.rotation.y = Math.sin(phase * 0.7) * 0.2;
            if (cat.head) {
                cat.head.rotation.z = Math.sin(phase * 0.5) * 0.04;
            }
            if (playerY <= 0.05 && !isDucking) {
                cat.legs[0].rotation.z = Math.sin(phase) * 0.7;
                cat.legs[1].rotation.z = -Math.sin(phase) * 0.7;
                cat.legs[2].rotation.z = -Math.sin(phase) * 0.7;
                cat.legs[3].rotation.z = Math.sin(phase) * 0.7;
            } else if (isDucking) {
                for (let l = 0; l < 4; l++) cat.legs[l].rotation.z = 0.55;
            } else {
                for (let l = 0; l < 4; l++) cat.legs[l].rotation.z = 0.4;
            }
        }

        const showShield = shields > 0;
        shieldBubble.visible = showShield;
        shieldGlow.visible = showShield;
        if (showShield) {
            shieldBubble.rotation.y += 0.045 * scale;
            shieldGlow.rotation.y -= 0.03 * scale;
            shieldBubble.scale.setScalar(1 + 0.04 * Math.sin(worldTime * 4));
        }
        playerGroup.visible = invulnTimer <= 0 || Math.floor(invulnTimer * 18) % 2 === 0;

        spawnTimer -= dtSec;
        if (spawnTimer <= 0) {
            spawnObstacle();
            const minGap = Math.max(0.78, 1.65 - distanceMeters * 0.00048);
            spawnTimer = minGap + Math.random() * 0.75;
        }

        coinTimer -= dtSec;
        if (coinTimer <= 0) {
            spawnCollectible(false);
            coinTimer = 0.5 + Math.random() * 0.7;
        }

        const pMinX = PLAYER_X - 0.36;
        const pMaxX = PLAYER_X + 0.36;
        const pMinY = playerY + 0.05;
        const pMaxY = playerY + (isDucking ? 0.72 : 1.48);

        for (let i = obstacles.length - 1; i >= 0; i--) {
            const obs = obstacles[i];
            obs.position.x -= moveStep;
            const ud = obs.userData;
            if (ud.spinner) ud.spinner.rotation.z += 0.09 * scale;
            if (ud.bob) {
                obs.position.y = 1.78 + Math.sin(worldTime * 2.4 + obs.position.x * 0.1) * 0.12;
            }
            if (ud.bubbles) {
                for (let b = 0; b < ud.bubbles.length; b++) {
                    const bub = ud.bubbles[b];
                    bub.position.y = 0.16 + Math.abs(Math.sin(worldTime * 2.5 + b)) * 0.35;
                    bub.scale.setScalar(0.6 + 0.5 * Math.abs(Math.sin(worldTime * 3 + b)));
                }
            }

            // Telegraph: slight pulse when approaching
            const approach = obs.position.x - PLAYER_X;
            if (approach > 0 && approach < 6) {
                const pulse = 1 + 0.04 * Math.sin(worldTime * 10);
                obs.scale.setScalar(pulse);
            } else {
                obs.scale.setScalar(1);
            }

            const oMinX = obs.position.x - ud.halfX;
            const oMaxX = obs.position.x + ud.halfX;

            // Near-miss juice
            if (nearMissCooldown <= 0 && approach > -0.2 && approach < 0.9) {
                const cleared =
                    (ud.kind === 'fogDrone' && isDucking) ||
                    (ud.kind !== 'fogDrone' && pMinY > ud.maxY - 0.05);
                if (cleared) {
                    nearMissCooldown = 0.55;
                    score += 35;
                    combo = Math.min(5, combo + (comboTimer > 0 ? 1 : 0));
                    comboTimer = Math.max(comboTimer, 1.8);
                    sfxNearMiss();
                    spawnParticles(obs.position.x, playerY + 0.9, 0, 0xf0fdf4, 6, { spark: true });
                    setFeed('Clean Clear! +35 · Combo x' + combo);
                }
            }

            if (pMaxX > oMinX && pMinX < oMaxX && pMaxY > ud.minY && pMinY < ud.maxY) {
                if (invulnTimer > 0) {
                    // Immune
                } else if (shields > 0) {
                    shields -= 1;
                    invulnTimer = 1.2;
                    shakeTimer = 0.28;
                    sfxShieldBreak();
                    spawnParticles(obs.position.x, obs.position.y + 0.7, 0, 0x34d399, 16);
                    scene.remove(obs);
                    obstacles.splice(i, 1);
                    setFeed('Emerald Shield Absorbed Hazard!');
                    break;
                } else {
                    shakeTimer = 0.4;
                    spawnParticles(PLAYER_X, playerY + 0.8, 0, 0xef4444, 20);
                    endGame();
                    break;
                }
            }

            if (obs.position.x < -22) {
                scene.remove(obs);
                obstacles.splice(i, 1);
            }
        }

        for (let i = collectibles.length - 1; i >= 0; i--) {
            const item = collectibles[i];
            item.position.x -= moveStep;
            item.rotation.y += (item.userData.spinY || 0.08) * scale;
            item.position.y += Math.sin(worldTime * 3 + item.position.x) * 0.004 * scale;

            // Soft magnet when close
            const dxRaw = item.position.x - PLAYER_X;
            const targetY = playerY + (isDucking ? 0.45 : 0.9);
            if (Math.abs(dxRaw) < 1.6) {
                item.position.y += (targetY - item.position.y) * 0.08 * scale;
                if (Math.abs(dxRaw) < 1.1) {
                    item.position.x -= Math.sign(dxRaw) * 0.04 * scale;
                }
            }

            const dx = Math.abs(item.position.x - PLAYER_X);
            const dy = Math.abs(item.position.y - targetY);
            if (dx < 0.95 && dy < 1.0) {
                if (item.userData.type === 'emerald') {
                    shields = Math.min(2, shields + 1);
                    score += 150;
                    sfxShieldUp();
                    spawnParticles(item.position.x, item.position.y, 0, 0x34d399, 14);
                    setFeed('Emerald Shield Online! (' + shields + '/2)');
                } else {
                    combo = Math.min(5, combo + (comboTimer > 0 ? 1 : 0));
                    comboTimer = 2.8;
                    const gained = 100 * combo;
                    revenue += gained;
                    score += 25 * combo;
                    sfxCoin(combo);
                    spawnParticles(item.position.x, item.position.y, 0, 0xfacc15, 10, { spark: true });
                    setFeed('+$' + gained + ' Revenue · Combo x' + combo);
                }
                scene.remove(item);
                collectibles.splice(i, 1);
                continue;
            }

            if (item.position.x < -22) {
                scene.remove(item);
                collectibles.splice(i, 1);
            }
        }

        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.mesh.position.x += p.vx * scale;
            p.mesh.position.y += p.vy * scale;
            p.mesh.position.z += p.vz * scale;
            p.vy -= 0.009 * scale;
            p.life -= scale;
            if (p.fade && p.mesh.material && p.mesh.material.opacity !== undefined) {
                p.mesh.material.opacity = Math.max(0, p.life / 30);
            }
            p.mesh.scale.setScalar(Math.max(0.15, p.life / 28));
            if (p.life <= 0) {
                scene.remove(p.mesh);
                particles.splice(i, 1);
            }
        }

        const shakeX = shakeTimer > 0 ? (Math.random() - 0.5) * 0.32 : 0;
        const shakeY = shakeTimer > 0 ? (Math.random() - 0.5) * 0.24 : 0;
        updateCameraRig(framing, Math.min(0.8, speed * 1.2), playerY, shakeX, shakeY, speed * 0.5);

        updateHud();
    }

    function animate(now) {
        rafId = requestAnimationFrame(animate);
        const dt = lastTime ? Math.min(50, now - lastTime) : 16.67;
        lastTime = now;

        if (isPlaying && !isPaused) {
            stepSimulation(dt);
        } else {
            const t = now * 0.001;
            if (playerGroup) {
                playerGroup.position.y = Math.sin(t * 2.2) * 0.1;
                playerGroup.rotation.y = Math.sin(t * 0.7) * 0.08;
            }
            updateAtmosphere(1, dt / 1000);
            if (renderer && scene && camera) {
                const framing = getCameraFraming(camera.aspect);
                camera.position.x += (framing.camX - camera.position.x) * 0.12;
                camera.position.y += (framing.camY - camera.position.y) * 0.12;
                camera.position.z += (framing.camZ - camera.position.z) * 0.12;
                camera.lookAt(framing.lookX, framing.lookY, 0);
            }
        }

        if (renderer && scene && camera) {
            renderer.render(scene, camera);
        }
    }

    function updateMuteLabel() {
        if (elMute) elMute.textContent = muted ? 'Muted' : 'SFX';
    }

    function bindEvents() {
        const btnStart = document.getElementById('TEMPLATE-4weird-start-btn');
        const btnResume = document.getElementById('TEMPLATE-4weird-resume-btn');
        const btnRestart = document.getElementById('TEMPLATE-4weird-restart-btn');
        const btnAgain = document.getElementById('TEMPLATE-4weird-play-again-btn');
        const btnJump = document.getElementById('btn-jump');
        const btnDuck = document.getElementById('btn-duck');

        if (btnStart) btnStart.addEventListener('click', startGame);
        if (btnResume) btnResume.addEventListener('click', resumeGame);
        if (btnRestart) btnRestart.addEventListener('click', restartGame);
        if (btnAgain) btnAgain.addEventListener('click', restartGame);

        if (elMute) {
            elMute.addEventListener('click', function () {
                muted = !muted;
                try {
                    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
                } catch (_err) { /* ignore */ }
                updateMuteLabel();
                if (!muted) ensureAudio();
            });
        }

        if (btnJump) {
            btnJump.addEventListener('pointerdown', function (e) {
                e.preventDefault();
                jumpHeld = true;
                jump();
            });
            btnJump.addEventListener('pointerup', function () { jumpHeld = false; });
            btnJump.addEventListener('pointercancel', function () { jumpHeld = false; });
            btnJump.addEventListener('pointerleave', function () { jumpHeld = false; });
        }
        if (btnDuck) {
            btnDuck.addEventListener('pointerdown', function (e) {
                e.preventDefault();
                setDuck(true);
            });
            btnDuck.addEventListener('pointerup', function () { setDuck(false); });
            btnDuck.addEventListener('pointercancel', function () { setDuck(false); });
            btnDuck.addEventListener('pointerleave', function () { setDuck(false); });
        }

        let canvasPointerId = null;
        let canvasStartY = 0;
        let canvasSwipeDone = false;
        canvas.addEventListener('pointerdown', function (e) {
            if (!isPlaying || isPaused) return;
            if (e.pointerType === 'mouse') {
                jumpHeld = true;
                jump();
                return;
            }
            canvasPointerId = e.pointerId;
            canvasStartY = e.clientY;
            canvasSwipeDone = false;
        });
        canvas.addEventListener('pointermove', function (e) {
            if (!isPlaying || isPaused) return;
            if (e.pointerId !== canvasPointerId || canvasSwipeDone) return;
            if (e.clientY - canvasStartY >= 28) {
                canvasSwipeDone = true;
                jumpHeld = false;
                setDuck(true);
            }
        });
        function finishCanvasPointer(e) {
            if (e.pointerId !== canvasPointerId) return;
            if (e.type === "pointerup" && !canvasSwipeDone && isPlaying && !isPaused) {
                jump();
            } else if (canvasSwipeDone) {
                setDuck(false);
            }
            canvasPointerId = null;
            canvasSwipeDone = false;
        }
        canvas.addEventListener('pointerup', finishCanvasPointer);
        canvas.addEventListener('pointercancel', finishCanvasPointer);

        window.addEventListener('keydown', function (e) {
            const key = e.code || e.key;
            if (key === 'Space' || key === 'ArrowUp' || key === 'KeyW') {
                if (isPlaying && !isPaused) {
                    e.preventDefault();
                    jumpHeld = true;
                    jump();
                } else if (elStart && !elStart.classList.contains('hidden')) {
                    e.preventDefault();
                    startGame();
                } else if (elOver && !elOver.classList.contains('hidden')) {
                    e.preventDefault();
                    restartGame();
                }
            } else if (key === 'ArrowDown' || key === 'KeyS') {
                if (isPlaying && !isPaused) {
                    e.preventDefault();
                    setDuck(true);
                }
            } else if (key === 'KeyP' || key === 'Escape') {
                if (isPlaying) {
                    if (isPaused) resumeGame();
                    else pauseGame();
                }
            }
        });

        window.addEventListener('keyup', function (e) {
            const key = e.code || e.key;
            if (key === 'ArrowDown' || key === 'KeyS') {
                setDuck(false);
            }
            if (key === 'Space' || key === 'ArrowUp' || key === 'KeyW') {
                jumpHeld = false;
            }
        });

        window.addEventListener('pointerup', function () {
            jumpHeld = false;
        });

        window.addEventListener('resize', onWindowResize);
        window.addEventListener('orientationchange', function () {
            setTimeout(onWindowResize, 80);
        });
        if (typeof ResizeObserver === 'function' && canvas && canvas.parentElement) {
            try {
                const ro = new ResizeObserver(onWindowResize);
                ro.observe(canvas.parentElement);
            } catch (_err) { /* ignore */ }
        }
    }

    function init() {
        elScore = document.getElementById('game-score');
        elRev = document.getElementById('game-revenue');
        elCombo = document.getElementById('game-combo');
        elShield = document.getElementById('game-shield');
        elBest = document.getElementById('game-best');
        elStatus = document.getElementById('jungle-status');
        elMute = document.getElementById('mute-btn');
        elStart = document.getElementById('TEMPLATE-4weird-start-screen');
        elPause = document.getElementById('TEMPLATE-4weird-pause-screen');
        elOver = document.getElementById('TEMPLATE-4weird-game-over-screen');
        elFinalScore = document.getElementById('final-score-val');
        elFinalRev = document.getElementById('final-rev-val');
        elRaceBanner = document.getElementById('jungle-race-banner');
        elMobileControls = document.getElementById('mobile-controls');

        loadSaved();
        updateMuteLabel();
        if (elBest) elBest.textContent = String(bestData.score);

        initScene();
        bindEvents();
        animate(performance.now());
    }

    window.jump = jump;
    window.duck = setDuck;
    window.onWindowResize = onWindowResize;
    window.gameState = {
        title: 'the-revenue-jungle',
        get active() { return isPlaying && !isPaused; }
    };
    window.game = {
        start: startGame,
        pause: pauseGame,
        resume: resumeGame,
        restart: restartGame,
        jump: jump,
        duck: setDuck
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    if (window.frameElement?.id === "game-frame" && new URLSearchParams(location.search).get("ggTester") === "1") {
      window.parent.GGGTestCheats?.register(window, {
        shield: ["Give two shields", () => {
          if (!(isPlaying)) throw new Error("Start a run first.");
          shields = 2;
        }],
        revenue: ["Add 500 revenue", () => {
          if (!(isPlaying)) throw new Error("Start a run first.");
          revenue += 500;
        }],
      }, () => {
        if (isPlaying) shields = 2;
      });
    }

})();
