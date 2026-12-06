/* Three.js fighter portraits composited into the 2D match and lobby canvases. */
(() => {
  'use strict';

  const SIZE = 256;
  const WIDTH = 3.45;
  const HEIGHT = 3.55;
  const PIXELS_PER_UNIT = 31;
  const CAMERA_Y = 1.08;
  const motion = new WeakMap();
  const afterimages = new WeakMap();
  let view;
  let unavailable = false;

  function createView() {
    const THREE = window.THREE;
    if (!THREE || !window.GGG_GRAVEGAIN_FIGHTERS) return null;

    const canvas = document.createElement('canvas');
    const settings = { alpha: true, antialias: true, premultipliedAlpha: true };
    const context = canvas.getContext('webgl2', settings) || canvas.getContext('webgl', settings);
    if (!context) return null;
    const renderer = new THREE.WebGLRenderer({ canvas, context, ...settings });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(SIZE, SIZE, false);
    renderer.setClearColor(0x000000, 0);
    renderer.outputEncoding = THREE.sRGBEncoding;
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-WIDTH / 2, WIDTH / 2, HEIGHT / 2, -HEIGHT / 2, 0.1, 30);
    camera.position.set(0.15, CAMERA_Y, 9);
    scene.add(new THREE.HemisphereLight(0xe8f4ff, 0x4a3f5c, 1.35));
    const key = new THREE.DirectionalLight(0xfff0e0, 1.35);
    key.position.set(3.2, 6.5, 5.5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x9ecbff, 0.55);
    fill.position.set(-2.5, 2.5, 3);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xa8c8ff, 1.05);
    rim.position.set(-3.2, 3.2, -4.5);
    scene.add(rim);
    canvas.addEventListener('webglcontextlost', event => event.preventDefault());
    return { THREE, renderer, scene, camera, canvas, models: new Map() };
  }

  function attackPose(f) {
    if (f.specialPose) return f.specialPose;
    const hit = f.activeHitbox;
    if (hit?.oy < -39) return 'attack_up';
    if (hit?.oy > -17) return 'attack_down';
    if (hit?.ox * f.face < -10) return 'attack_back';
    return hit?.smash ? 'attack_heavy' : 'attack_melee';
  }

  function animation(f) {
    if (f.ultTimer > 0) return ['ultimate', 1 - f.ultTimer / 0.6];
    if (f.hitstun > 0 || f.dizzyTimer > 0) return ['hurt'];
    if (f.dodgeTimer > 0) return ['dodge'];
    if (f.chargeTime > 0) return ['charge'];
    if (f.shielding) return ['block'];
    if (f.attackTimer > 0 && f.attackDur > 0) return [attackPose(f), 1 - f.attackTimer / f.attackDur];
    if (f.onLedge) return ['ledge'];
    if (!f.onGround) {
      if (f.vy < -80) return ['jump', Math.min(1, Math.abs(f.vy) / 700)];
      return ['fall'];
    }
    if (f.landTimer > 0) return ['land', 1 - f.landTimer / 0.15];
    if (f.crouching) return ['crouch'];
    const speed = Math.abs(f.vx);
    return [speed > 145 ? 'run' : speed > 28 ? 'walk' : 'idle'];
  }

  function blendDuration(fromName, toName, hasPhase) {
    if (hasPhase) return 0.055;
    if (fromName === 'idle' && (toName === 'walk' || toName === 'run')) return 0.12;
    if ((fromName === 'walk' || fromName === 'run') && toName === 'idle') return 0.14;
    if (toName === 'hurt' || toName === 'dodge') return 0.04;
    if (fromName === 'fall' && toName === 'land') return 0.03;
    if (toName === 'jump' || fromName === 'jump') return 0.06;
    return 0.11;
  }

  function draw(ctx, fighter, time) {
    if (unavailable) return false;
    if (!view) {
      try {
        view = createView();
      } catch (error) {
        console.warn('GraveGain fighter renderer could not start.', error);
      }
      if (!view) {
        unavailable = true;
        return false;
      }
    }
    const { THREE, renderer, scene, camera, canvas, models } = view;
    if (renderer.getContext().isContextLost()) return false;

    const { id, cls, race } = fighter.def;
    if (!models.has(id)) {
      const entry = window.GGG_GRAVEGAIN_FIGHTERS[id];
      if (!entry) return false;
      const model = entry.build(THREE);
      model.userData.animate(0, 'idle', { cls, race });
      const bounds = new THREE.Box3().setFromObject(model);
      model.position.y = -bounds.min.y;
      model.rotation.y = Math.PI * 0.31;
      models.set(id, model);
    }

    const model = models.get(id);
    const [name, phase] = animation(fighter);
    const state = {
      phase,
      cls,
      race,
      direction: fighter.chargeDir,
      speed: Math.abs(fighter.vx || 0)
    };
    const previous = motion.get(fighter);
    let from = previous?.from;
    if (previous && previous.name !== name) {
      const duration = blendDuration(previous.name, name, phase !== undefined);
      from = {
        name: previous.name, state: previous.state, time: previous.time,
        start: time, duration
      };
    }
    if (from && time >= from.start && time - from.start < from.duration) {
      const u = (time - from.start) / from.duration;
      const weight = 1 - (u * u * (3 - 2 * u));
      model.userData.animate(time, name, { ...state, blend: { ...from, weight } });
    } else {
      from = null;
      model.userData.animate(time, name, state);
    }
    motion.set(fighter, { name, time, state, from });

    // Velocity squash for jumps / landings / dashes
    const squashY = fighter.landTimer > 0 ? 0.9
      : (!fighter.onGround && fighter.vy < -100) ? 1.08
      : (Math.abs(fighter.vx) > 400) ? 0.96 : 1;
    const squashX = 2 - squashY;
    model.scale.set(squashX, squashY, 1);

    scene.add(model);
    renderer.render(scene, camera);
    scene.remove(model);
    model.scale.set(1, 1, 1);

    const dw = WIDTH * PIXELS_PER_UNIT;
    const dh = HEIGHT * PIXELS_PER_UNIT;
    const dx = -dw / 2;
    const dy = -(CAMERA_Y + HEIGHT / 2) * PIXELS_PER_UNIT;

    // Motion afterimages on dashes / teleports / high-speed movement
    const trailWorthy = fighter.dashAttackTimer > 0 || fighter.dodgeTimer > 0 ||
      Math.abs(fighter.vx) > 480 || fighter.specialPose === 'special_dash';
    let ghosts = afterimages.get(fighter) || [];
    if (trailWorthy) {
      ghosts.push({ canvas: null, alpha: 0.45, x: 0 });
      // Snapshot via drawImage of current frame after we draw once below — queue store transform offsets
      if (ghosts.length > 4) ghosts.shift();
    } else {
      ghosts = ghosts.map(g => ({ ...g, alpha: g.alpha * 0.82 })).filter(g => g.alpha > 0.05);
    }
    afterimages.set(fighter, ghosts);

    // Soft contact shadow
    ctx.save();
    ctx.globalAlpha = fighter.onGround ? 0.28 : 0.12;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(0, 2, 16 * squashX, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (trailWorthy) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.drawImage(canvas, dx - fighter.face * 10, dy, dw, dh);
      ctx.globalAlpha = 0.12;
      ctx.drawImage(canvas, dx - fighter.face * 20, dy, dw, dh);
      ctx.restore();
    }

    ctx.drawImage(canvas, dx, dy, dw, dh);
    return true;
  }

  window.GG2DE_FIGHTER_MODELS = { draw };
})();
