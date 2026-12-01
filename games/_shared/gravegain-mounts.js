// GraveGain rideable mounts (tiger, bear, horse) — Three.js + kit animators.
// Loaded by GraveGain 3dE after the kit. Self-contained quadruped builder;
// rider visibility is handled by the game (the rider sits above the rig).
(function () {
  'use strict';

  const K = window.GGG_GRAVEGAIN_KIT;
  if (!K) return;

  function mat(THREE, color, emissive, opts) {
    return K.mat(THREE, Object.assign({
      color, emissive: emissive || color, emissiveIntensity: emissive ? 0.85 : 0,
      roughness: 0.6, metalness: 0.15
    }, opts || {}));
  }

  function finish(root, parts) {
    root.userData.animations = K.ENEMY_ANIMATIONS;
    root.userData.animate = K.createEnemyAnimator(parts, { archetype: 'quadruped' });
    root.userData.loadout = root.userData.loadout || null;
    return root;
  }

  function makeMount(THREE, cfg) {
    const root = new THREE.Group();
    const rig = K.joint(THREE, root, 0, 0, 0);
    const fur = mat(THREE, cfg.fur, null, { texKind: 'leather', roughness: 0.8 });
    const dark = mat(THREE, cfg.dark || 0x1c1917, null, { roughness: 0.9 });
    const glow = mat(THREE, cfg.glow || 0xfbbf24, cfg.glow || 0xfbbf24);
    const belly = mat(THREE, cfg.belly || cfg.fur, null, { roughness: 0.85 });
    const body = K.joint(THREE, rig, 0, cfg.y || 0.55, 0);
    K.add(THREE, body, new THREE.SphereGeometry(cfg.body || 0.32, 12, 10), fur, [0, 0, 0], [0, 0, 0], cfg.scale || [1.5, 0.9, 1.05]);
    K.add(THREE, body, new THREE.SphereGeometry((cfg.body || 0.32) * 0.82, 10, 8), belly, [0, -0.1, 0.02], [0, 0, 0], cfg.scale || [1.5, 0.9, 1.05]);
    if (cfg.hump) K.add(THREE, body, new THREE.SphereGeometry(0.18, 10, 8), fur, [0, 0.2, -0.1], [0, 0, 0], [1.1, 0.7, 0.9]);
    if (cfg.mane) {
      for (let i = 0; i < 4; i++) {
        K.add(THREE, body, new THREE.BoxGeometry(0.1, 0.14, 0.12), dark, [0, 0.22 - i * 0.02, 0.18 - i * 0.14]);
      }
    }
    const neck = K.joint(THREE, body, 0, 0.12, cfg.neck || 0.28);
    const head = K.joint(THREE, neck, 0, cfg.headY || 0.06, 0.14);
    K.add(THREE, head, new THREE.SphereGeometry(cfg.head || 0.16, 10, 8), fur);
    K.add(THREE, head, new THREE.BoxGeometry(0.12, 0.08, cfg.snout || 0.17), fur, [0, -0.02, (cfg.snout || 0.17) * 0.5]);
    [-1, 1].forEach(s => K.add(THREE, head, new THREE.SphereGeometry(0.03, 6, 6), glow, [s * 0.065, 0.045, 0.12]));
    const ears = [];
    (cfg.earPairs || [[0.09, 0.1, -0.02]]).forEach(([ex, ey, ez]) => {
      [-1, 1].forEach(s => {
        const ear = K.joint(THREE, head, s * ex, ey, ez);
        K.add(THREE, ear, new THREE.ConeGeometry(cfg.earR || 0.05, cfg.earH || 0.12, 5), fur, [0, 0.05, 0], [0, 0, -s * 0.3]);
        ears.push(ear);
      });
    });
    const tail = K.joint(THREE, body, 0, 0.06, cfg.tailZ || -0.4);
    K.add(THREE, tail, new THREE.CylinderGeometry(0.035, 0.02, cfg.tailLen || 0.4, 6), fur, [0, -0.02, -0.14], [Math.PI / 2.4, 0, 0]);
    function limb(x, z, len) {
      const upper = K.joint(THREE, body, x, -0.06, z);
      K.add(THREE, upper, new THREE.CylinderGeometry(0.055, 0.042, len, 7), fur, [0, -len * 0.45, 0]);
      const shin = K.joint(THREE, upper, 0, -len * 0.9, 0);
      K.add(THREE, shin, new THREE.CylinderGeometry(0.04, 0.028, len * 0.8, 7), dark, [0, -len * 0.35, 0]);
      K.add(THREE, shin, new THREE.SphereGeometry(0.05, 6, 5), dark, [0, -len * 0.72, 0.02]);
      return { upper, shin };
    }
    const lx = cfg.legX || 0.16;
    const lz = cfg.legZ || 0.2;
    const ll = cfg.legLen || 0.3;
    const fl = limb(-lx, lz, ll);
    const fr = limb(lx, lz, ll);
    const bl = limb(-lx * 0.9, -lz, ll);
    const br = limb(lx * 0.9, -lz, ll);
    return finish(root, {
      rig, torso: body, neck, head,
      leftArm: fl.upper, rightArm: fr.upper, leftLeg: bl.upper, rightLeg: br.upper,
      leftShin: fl.shin, rightShin: fr.shin, tail, ears: ears.length ? ears : null
    });
  }

  window.GGG_MODEL_CATALOG = window.GGG_MODEL_CATALOG || [];
  window.GGG_MODEL_CATALOG.push(
    {
      id: 'gg-mount-tiger', name: 'Grave Tiger', game: 'GraveGain 3dE', category: 'Mounts',
      tags: ['tiger', 'mount', 'moonrock', 'quadruped', 'animated'],
      description: 'Long amber tiger with a sweeping tail and ember eyes. The fastest ride on MoonRock.',
      build: (THREE) => makeMount(THREE, { fur: 0xb45309, dark: 0x1c1917, belly: 0xe7c795, glow: 0xfbbf24, body: 0.34, y: 0.52, scale: [1.5, 0.9, 1.05], snout: 0.18, tailLen: 0.52, legLen: 0.32 })
    },
    {
      id: 'gg-mount-bear', name: 'Ember Bear', game: 'GraveGain 3dE', category: 'Mounts',
      tags: ['bear', 'mount', 'moonrock', 'quadruped', 'animated'],
      description: 'Broad ember bear with a heavy hump. Slow, but carries its rider like a ward.',
      build: (THREE) => makeMount(THREE, { fur: 0x4a3428, dark: 0x241a14, belly: 0x6b4f3a, glow: 0xfb923c, body: 0.42, y: 0.58, scale: [1.25, 1, 1.1], hump: true, snout: 0.2, head: 0.18, earH: 0.09, tailLen: 0.22, legX: 0.19, legZ: 0.2, legLen: 0.3 })
    },
    {
      id: 'gg-mount-horse', name: 'Moonsteed', game: 'GraveGain 3dE', category: 'Mounts',
      tags: ['horse', 'mount', 'moonrock', 'quadruped', 'animated'],
      description: 'Tall moonlit steed with a dark mane. The balanced road-eater.',
      build: (THREE) => makeMount(THREE, { fur: 0x3b3b4a, dark: 0x17171d, belly: 0x55556a, glow: 0x9ee3fc, body: 0.3, y: 0.64, scale: [1.7, 0.8, 0.95], mane: true, neck: 0.34, snout: 0.2, earH: 0.14, tailLen: 0.5, legX: 0.14, legZ: 0.22, legLen: 0.38 })
    }
  );
})();
