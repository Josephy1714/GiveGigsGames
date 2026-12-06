// GraveGain MoonRock wildlife, monsters, and living foes (20) — Three.js + kit animators.
// Loaded by /models/ and GraveGain 3dE. Necromancy stays rare; most entries are living creatures.
(function () {
  'use strict';

  const K = window.GGG_GRAVEGAIN_KIT;
  if (!K) return;

  function mat(THREE, color, emissive, opts) {
    return K.mat(THREE, Object.assign({
      color, emissive: emissive || color, emissiveIntensity: emissive ? 0.85 : 0,
      roughness: 0.55, metalness: 0.2
    }, opts || {}));
  }

  function finish(root, parts, opts) {
    root.userData.animations = K.ENEMY_ANIMATIONS;
    root.userData.animate = K.createEnemyAnimator(parts, opts || { archetype: 'humanoid' });
    root.userData.loadout = root.userData.loadout || null;
    return root;
  }

  function makeQuad(THREE, cfg) {
    const root = new THREE.Group();
    const rig = K.joint(THREE, root, 0, 0, 0);
    const fur = mat(THREE, cfg.fur, null, { texKind: 'leather', roughness: 0.78 });
    const dark = mat(THREE, cfg.dark || 0x1c1917, null, { roughness: 0.9 });
    const glow = mat(THREE, cfg.glow || 0xf97316, cfg.glow || 0xf97316);
    const body = K.joint(THREE, rig, 0, cfg.y || 0.52, 0);
    K.add(THREE, body, new THREE.SphereGeometry(cfg.body || 0.3, 12, 10), fur, [0, 0, 0], [0, 0, 0], cfg.scale || [1.4, 0.85, 1]);
    if (cfg.hump) K.add(THREE, body, new THREE.SphereGeometry(0.16, 10, 8), fur, [0, 0.18, -0.04], [0, 0, 0], [1.15, 0.75, 0.9]);
    const neck = K.joint(THREE, body, 0, 0.1, cfg.neck || 0.26);
    const head = K.joint(THREE, neck, 0, cfg.headY || 0.06, 0.14);
    K.add(THREE, head, new THREE.SphereGeometry(cfg.head || 0.15, 10, 8), fur);
    K.add(THREE, head, new THREE.BoxGeometry(0.11, 0.07, cfg.snout || 0.16), fur, [0, -0.02, (cfg.snout || 0.16) * 0.5]);
    [-1, 1].forEach(s => K.add(THREE, head, new THREE.SphereGeometry(0.028, 6, 6), glow, [s * 0.06, 0.04, 0.11]));
    const ears = [];
    if (cfg.ears !== false) {
      [-1, 1].forEach(s => {
        const ear = K.joint(THREE, head, s * 0.09, 0.09, -0.02);
        K.add(THREE, ear, new THREE.ConeGeometry(cfg.earR || 0.045, cfg.earH || 0.11, 5), fur, [0, 0.05, 0], [0, 0, -s * 0.35]);
        ears.push(ear);
      });
    }
    if (cfg.antlers) {
      [-1, 1].forEach(s => head.add(K.tube(THREE, [[s * 0.05, 0.08, -0.02], [s * 0.14, 0.24, -0.05], [s * 0.08, 0.36, 0.04]], 0.018, 8, 5, dark)));
    }
    if (cfg.tusks) {
      [-1, 1].forEach(s => head.add(K.tube(THREE, [[s * 0.05, -0.04, 0.1], [s * 0.1, -0.12, 0.18], [s * 0.07, -0.02, 0.2]], 0.02, 8, 5, dark)));
    }
    if (cfg.horns) {
      [-1, 1].forEach(s => head.add(K.tube(THREE, [[s * 0.08, 0.06, 0], [s * 0.16, 0.16, 0.04], [s * 0.12, 0.26, 0.02]], 0.022, 8, 5, dark)));
    }
    const tail = K.joint(THREE, body, 0, 0.04, cfg.tailZ || -0.36);
    K.add(THREE, tail, new THREE.ConeGeometry(0.055, cfg.tailLen || 0.34, 6), fur, [0, 0, -0.12], [Math.PI / 2, 0, 0]);
    function limb(x, z) {
      const upper = K.joint(THREE, body, x, -0.05, z);
      K.add(THREE, upper, new THREE.CylinderGeometry(0.048, 0.038, 0.26, 7), fur, [0, -0.12, 0]);
      const shin = K.joint(THREE, upper, 0, -0.25, 0);
      K.add(THREE, shin, new THREE.CylinderGeometry(0.036, 0.026, 0.22, 7), dark, [0, -0.1, 0]);
      K.add(THREE, shin, new THREE.SphereGeometry(0.045, 6, 5), dark, [0, -0.2, 0.02]);
      return { upper, shin };
    }
    const fl = limb(-0.15, 0.16);
    const fr = limb(0.15, 0.16);
    const bl = limb(-0.13, -0.18);
    const br = limb(0.13, -0.18);
    return finish(root, {
      rig, torso: body, neck, head,
      leftArm: fl.upper, rightArm: fr.upper, leftLeg: bl.upper, rightLeg: br.upper,
      leftShin: fl.shin, rightShin: fr.shin
    }, { archetype: 'quadruped', tail, ears: ears.length ? ears : null });
  }

  function makeHumanoid(THREE, cfg) {
    const root = new THREE.Group();
    const rig = K.joint(THREE, root, 0, 0, 0);
    const skin = mat(THREE, cfg.skin, null, { texKind: 'skin', roughness: 0.65 });
    const cloth = mat(THREE, cfg.cloth, null, { texKind: 'leather', roughness: 0.7 });
    const metal = mat(THREE, cfg.metal || 0x64748b, cfg.glow || 0x38bdf8, { metalness: 0.65, roughness: 0.4 });
    const glow = mat(THREE, cfg.glow || 0x38bdf8, cfg.glow || 0x38bdf8);
    const leftLeg = K.joint(THREE, rig, -0.12, 0.78, 0);
    const rightLeg = K.joint(THREE, rig, 0.12, 0.78, 0);
    [leftLeg, rightLeg].forEach(leg => {
      K.add(THREE, leg, new THREE.CylinderGeometry(0.07, 0.06, 0.34, 8), cloth, [0, -0.16, 0]);
      const shin = K.joint(THREE, leg, 0, -0.34, 0);
      K.add(THREE, shin, new THREE.CylinderGeometry(0.06, 0.05, 0.32, 8), skin, [0, -0.14, 0]);
      shin.add(K.makeBoot(THREE, cloth, metal, metal, cfg.boot || 0.95)).position.set(0, -0.3, 0);
      leg.userData.shin = shin;
    });
    const pelvis = K.joint(THREE, rig, 0, 0.86, 0);
    K.add(THREE, pelvis, new THREE.CylinderGeometry(0.18, 0.16, 0.14, 8), cloth);
    const torso = K.joint(THREE, pelvis, 0, 0.12, 0);
    K.add(THREE, torso, new THREE.CylinderGeometry(0.22, 0.17, 0.42, 9), cfg.armor ? metal : cloth);
    if (cfg.badge) K.add(THREE, torso, new THREE.OctahedronGeometry(0.06, 0), glow, [0, 0.05, 0.2]);
    const neck = K.joint(THREE, torso, 0, 0.26, 0);
    K.add(THREE, neck, new THREE.CylinderGeometry(0.06, 0.07, 0.08, 7), skin);
    const head = K.joint(THREE, neck, 0, 0.14, 0.02);
    K.add(THREE, head, new THREE.SphereGeometry(cfg.head || 0.14, 12, 10), skin);
    [-1, 1].forEach(s => K.add(THREE, head, new THREE.SphereGeometry(0.025, 6, 6), glow, [s * 0.05, 0.02, 0.12]));
    if (cfg.ears === 'point') {
      [-1, 1].forEach(s => K.add(THREE, head, new THREE.ConeGeometry(0.035, 0.14, 5), skin, [s * 0.14, 0.04, 0], [0, 0, -s * 1.1]));
    }
    if (cfg.tusks) {
      [-1, 1].forEach(s => head.add(K.tube(THREE, [[s * 0.04, -0.06, 0.1], [s * 0.06, 0.02, 0.14]], 0.018, 6, 5, mat(THREE, 0xfef3c7))));
    }
    if (cfg.beard) K.add(THREE, head, new THREE.ConeGeometry(0.08, 0.16, 6), mat(THREE, 0xd6d3d1), [0, -0.12, 0.04]);
    if (cfg.helm) K.add(THREE, head, new THREE.CylinderGeometry(0.15, 0.16, 0.12, 8), metal, [0, 0.1, 0]);
    const left = K.joint(THREE, torso, -0.28, 0.14, 0);
    const right = K.joint(THREE, torso, 0.28, 0.14, 0);
    [left, right].forEach((arm, idx) => {
      const side = idx === 0 ? -1 : 1;
      arm.add(K.makePauldron(THREE, metal, glow, { side, scale: cfg.pauldron || 0.95, spikes: !!cfg.spikes }));
      K.add(THREE, arm, new THREE.CylinderGeometry(0.055, 0.05, 0.28, 7), skin, [0, -0.16, 0]);
      const fore = K.joint(THREE, arm, 0, -0.3, 0);
      K.add(THREE, fore, new THREE.CylinderGeometry(0.05, 0.045, 0.26, 7), cloth, [0, -0.12, 0]);
      fore.add(K.makeHand(THREE, skin, metal, side, { scale: 0.95, claws: !!cfg.claws })).position.set(0, -0.26, 0);
      arm.userData.fore = fore;
    });
    const weapon = K.joint(THREE, right.userData.fore, 0, -0.28, 0.06);
    weapon.rotation.x = Math.PI / 2.2;
    if (cfg.weapon === 'bow') {
      K.add(THREE, weapon, new THREE.TorusGeometry(0.22, 0.02, 6, 16, Math.PI * 1.2), metal, [0, 0.1, 0], [0, 0, Math.PI / 2]);
      K.add(THREE, weapon, new THREE.CylinderGeometry(0.015, 0.015, 0.4, 6), darkMat(), [0, 0.1, 0]);
    } else if (cfg.weapon === 'staff') {
      K.add(THREE, weapon, new THREE.CylinderGeometry(0.025, 0.03, 1.1, 7), cloth, [0, 0.35, 0]);
      K.add(THREE, weapon, new THREE.OctahedronGeometry(0.08, 0), glow, [0, 0.95, 0]);
    } else if (cfg.weapon === 'hammer') {
      K.add(THREE, weapon, new THREE.CylinderGeometry(0.03, 0.034, 0.7, 7), darkMat(), [0, 0.2, 0]);
      K.add(THREE, weapon, new THREE.BoxGeometry(0.22, 0.18, 0.28), metal, [0, 0.55, 0]);
    } else {
      const blade = K.extrude(THREE, [[-0.05, 0.15], [0.06, 0.15], [0.08, 0.7], [0, 0.9], [-0.06, 0.7]], 0.03, 0.008, metal);
      weapon.add(blade);
      K.add(THREE, weapon, new THREE.CylinderGeometry(0.025, 0.028, 0.35, 6), cloth, [0, 0, 0]);
    }
    function darkMat() { return mat(THREE, 0x1e293b, null, { metalness: 0.4 }); }
    root.userData.loadout = {
      right: right.userData.fore.children.find(() => true) && right.userData.fore,
      left: left.userData.fore,
      chest: torso, head, pelvis, original: [weapon]
    };
    return finish(root, {
      rig, torso, neck, head,
      leftArm: left, rightArm: right,
      leftForearm: left.userData.fore, rightForearm: right.userData.fore,
      leftLeg, rightLeg,
      leftShin: leftLeg.userData.shin, rightShin: rightLeg.userData.shin
    }, { archetype: 'humanoid' });
  }

  function makeFloater(THREE, cfg) {
    const root = new THREE.Group();
    const rig = K.joint(THREE, root, 0, cfg.y || 0.9, 0);
    const shell = mat(THREE, cfg.shell, cfg.glow, { metalness: 0.35, roughness: 0.45 });
    const glow = mat(THREE, cfg.glow, cfg.glow, { emissiveIntensity: 1.1 });
    K.add(THREE, rig, new THREE.SphereGeometry(cfg.size || 0.22, 12, 10), shell);
    const head = K.joint(THREE, rig, 0, 0.05, 0.1);
    if (cfg.eyes !== false) {
      [-1, 1].forEach(s => K.add(THREE, head, new THREE.SphereGeometry(0.04, 7, 6), glow, [s * 0.08, 0.02, 0.16]));
    }
    const wings = [];
    if (cfg.wings) {
      [-1, 1].forEach(s => {
        const wing = K.joint(THREE, rig, s * 0.08, 0.04, -0.04);
        const membrane = K.extrude(THREE, [[0, 0], [0.2, 0.1], [0.55, 0.05], [0.5, -0.15], [0.1, -0.08]], 0.02, 0.004, shell);
        membrane.position.set(s * 0.05, 0, 0);
        membrane.rotation.z = -s * 0.3;
        wing.add(membrane);
        wings.push(wing);
      });
    }
    const jaw = cfg.jaw ? K.joint(THREE, head, 0, -0.06, 0.08) : null;
    if (jaw) K.add(THREE, jaw, new THREE.BoxGeometry(0.12, 0.04, 0.1), shell, [0, 0, 0.04]);
    const rotor = cfg.rotor ? K.joint(THREE, rig, 0, 0.2, 0) : null;
    if (rotor) {
      K.add(THREE, rotor, new THREE.BoxGeometry(0.5, 0.03, 0.06), glow);
      K.add(THREE, rotor, new THREE.BoxGeometry(0.06, 0.03, 0.5), glow);
    }
    const orbs = [];
    if (cfg.orbs) {
      for (let i = 0; i < cfg.orbs; i++) {
        const orb = K.add(THREE, rig, new THREE.OctahedronGeometry(0.05, 0), glow, [0.3, 0, 0]);
        orb.userData._defPos = orb.position.clone();
        orbs.push(orb);
      }
    }
    return finish(root, { rig, head, torso: rig }, {
      archetype: 'floating',
      wings: wings.length ? wings : null,
      jaw, rotor, orbs: orbs.length ? orbs : null
    });
  }

  function makeCrawler(THREE, cfg) {
    const root = new THREE.Group();
    const rig = K.joint(THREE, root, 0, cfg.y || 0.35, 0);
    const shell = mat(THREE, cfg.shell, null, { texKind: 'armor', metalness: 0.4, roughness: 0.5 });
    const glow = mat(THREE, cfg.glow, cfg.glow);
    K.add(THREE, rig, new THREE.SphereGeometry(cfg.body || 0.24, 12, 10), shell, [0, 0, 0.08], [0, 0, 0], [1.1, 0.75, 1.2]);
    if (cfg.shellDome) K.add(THREE, rig, new THREE.SphereGeometry(0.28, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), shell, [0, 0.08, -0.05]);
    [[-0.08, 0.06, 0.28], [0.08, 0.06, 0.28], [-0.14, 0.02, 0.24], [0.14, 0.02, 0.24]].forEach(([x, y, z]) => {
      K.add(THREE, rig, new THREE.SphereGeometry(0.03, 6, 5), glow, [x, y, z]);
    });
    const legs = [];
    const count = cfg.legs || 6;
    for (let side of [-1, 1]) {
      for (let i = 0; i < count / 2; i++) {
        const leg = K.joint(THREE, rig, side * 0.18, -0.02, 0.16 - i * 0.14);
        leg.rotation.y = side * (0.4 - i * 0.28);
        K.add(THREE, leg, new THREE.CylinderGeometry(0.03, 0.02, 0.36, 5), shell, [side * 0.14, 0.08, 0], [0, 0, -side * 0.7]);
        K.add(THREE, leg, new THREE.CylinderGeometry(0.025, 0.015, 0.4, 5), shell, [side * 0.32, -0.1, 0], [0, 0, side * 0.35]);
        legs.push(leg);
      }
    }
    return finish(root, { rig }, { archetype: 'spider', legs });
  }

  function makeSerpent(THREE, cfg) {
    const root = new THREE.Group();
    const rig = K.joint(THREE, root, 0, 0.2, 0);
    const scale = mat(THREE, cfg.scale, null, { texKind: 'leather', roughness: 0.55 });
    const glow = mat(THREE, cfg.glow, cfg.glow);
    const segments = [];
    let parent = rig;
    for (let i = 0; i < 8; i++) {
      const seg = K.joint(THREE, parent, 0, 0, i === 0 ? 0 : -0.22);
      K.add(THREE, seg, new THREE.SphereGeometry(0.12 - i * 0.008, 10, 8), scale);
      if (i < 3) K.add(THREE, seg, new THREE.BoxGeometry(0.04, 0.03, 0.04), glow, [0, 0.08, 0]);
      segments.push(seg);
      parent = seg;
    }
    const head = segments[0];
    [-1, 1].forEach(s => K.add(THREE, head, new THREE.SphereGeometry(0.03, 6, 5), glow, [s * 0.06, 0.04, 0.1]));
    const jaw = K.joint(THREE, head, 0, -0.04, 0.08);
    K.add(THREE, jaw, new THREE.BoxGeometry(0.1, 0.03, 0.12), scale, [0, 0, 0.04]);
    const extras = segments.slice(1);
    return finish(root, { rig, head, torso: head }, {
      archetype: 'floating',
      jaw,
      extras,
      tail: segments[segments.length - 1]
    });
  }

  window.GGG_MODEL_CATALOG = window.GGG_MODEL_CATALOG || [];
  window.GGG_MODEL_CATALOG.push(
    {
      id: 'gg-enemy-ash-boar', name: 'Ash Boar', game: 'GraveGain 3dE', category: 'Enemies',
      tags: ['boar', 'wildlife', 'moonrock', 'quadruped', 'animated'],
      description: 'Tusked ashland boar with bristled hide, ember eyes, and a heavy charging gait (6 animations).',
      build: (THREE) => makeQuad(THREE, { fur: 0x44403c, dark: 0x1c1917, glow: 0xf97316, body: 0.34, hump: true, tusks: true, ears: true, y: 0.48, scale: [1.5, 0.9, 1.05] })
    },
    {
      id: 'gg-enemy-grave-wolf', name: 'Grave Wolf', game: 'GraveGain 3dE', category: 'Enemies',
      tags: ['wolf', 'wildlife', 'moonrock', 'quadruped', 'animated'],
      description: 'Lean moonlit wolf with torn ears, glowing amber stare, and a loping attack spring (6 animations).',
      build: (THREE) => makeQuad(THREE, { fur: 0x57534e, dark: 0x0c0a09, glow: 0xfbbf24, snout: 0.2, earH: 0.16, tailLen: 0.42, y: 0.5, scale: [1.25, 0.8, 1.15] })
    },
    {
      id: 'gg-enemy-moon-stag', name: 'Moon Stag', game: 'GraveGain 3dE', category: 'Enemies',
      tags: ['stag', 'wildlife', 'moonrock', 'quadruped', 'animated'],
      description: 'Pale grove stag with branching antlers and a luminous chest brand (6 animations).',
      build: (THREE) => makeQuad(THREE, { fur: 0xd6d3d1, dark: 0x57534e, glow: 0xa78bfa, antlers: true, neck: 0.32, headY: 0.14, y: 0.58, scale: [1.2, 0.95, 1.1] })
    },
    {
      id: 'gg-enemy-highland-ram', name: 'Highland Ram', game: 'GraveGain 3dE', category: 'Enemies',
      tags: ['ram', 'wildlife', 'highlands', 'quadruped', 'animated'],
      description: 'Thick-coated highland ram with curled horns and a battering charge (6 animations).',
      build: (THREE) => makeQuad(THREE, { fur: 0xa8a29e, dark: 0x44403c, glow: 0xf59e0b, horns: true, hump: true, y: 0.5, scale: [1.35, 0.95, 1] })
    },
    {
      id: 'gg-enemy-waste-hyena', name: 'Waste Hyena', game: 'GraveGain 3dE', category: 'Enemies',
      tags: ['hyena', 'wildlife', 'wastes', 'quadruped', 'animated'],
      description: 'Spotted southern wastes scavenger with a sloping back and snapping bite (6 animations).',
      build: (THREE) => makeQuad(THREE, { fur: 0xa16207, dark: 0x44403c, glow: 0xef4444, snout: 0.18, y: 0.46, scale: [1.3, 0.78, 1.05], hump: true })
    },
    {
      id: 'gg-enemy-spore-bat', name: 'Spore Bat', game: 'GraveGain 3dE', category: 'Enemies',
      tags: ['bat', 'wildlife', 'flying', 'moonrock', 'animated'],
      description: 'Membrane-winged cave bat dusted in glowcap spores (6 animations).',
      build: (THREE) => makeFloater(THREE, { shell: 0x3f3f46, glow: 0x4ade80, wings: true, jaw: true, size: 0.18, y: 1.1 })
    },
    {
      id: 'gg-enemy-crystal-moth', name: 'Crystal Moth', game: 'GraveGain 3dE', category: 'Enemies',
      tags: ['moth', 'wildlife', 'flying', 'moonstone', 'animated'],
      description: 'Translucent moonstone moth with orbiting dust motes (6 animations).',
      build: (THREE) => makeFloater(THREE, { shell: 0xc4b5fd, glow: 0xa78bfa, wings: true, orbs: 3, size: 0.16, y: 1.05, eyes: false })
    },
    {
      id: 'gg-enemy-ash-raven', name: 'Ash Raven', game: 'GraveGain 3dE', category: 'Enemies',
      tags: ['raven', 'wildlife', 'flying', 'animated'],
      description: 'Soot-black raven with ember wingtips and a piercing dive (6 animations).',
      build: (THREE) => makeFloater(THREE, { shell: 0x18181b, glow: 0xf97316, wings: true, jaw: true, size: 0.17, y: 1.15 })
    },
    {
      id: 'gg-enemy-briar-sprite', name: 'Briar Sprite', game: 'GraveGain 3dE', category: 'Enemies',
      tags: ['sprite', 'monster', 'grove', 'floating', 'animated'],
      description: 'Thorn-wreathed grove sprite that orbits glowing seed-orbs (6 animations).',
      build: (THREE) => makeFloater(THREE, { shell: 0x166534, glow: 0x86efac, orbs: 4, wings: true, size: 0.14, y: 1.0 })
    },
    {
      id: 'gg-enemy-mire-toad', name: 'Mire Toad', game: 'GraveGain 3dE', category: 'Enemies',
      tags: ['toad', 'wildlife', 'mire', 'animated'],
      description: 'Bloated spore-mire toad with toxin sacs and a lunging tongue pose (6 animations).',
      build: function (THREE) {
        const root = new THREE.Group();
        const rig = K.joint(THREE, root, 0, 0, 0);
        const hide = mat(THREE, 0x3f6212, 0x65a30d, { texKind: 'leather' });
        const glow = mat(THREE, 0xa3e635, 0xa3e635);
        const body = K.joint(THREE, rig, 0, 0.35, 0);
        K.add(THREE, body, new THREE.SphereGeometry(0.36, 12, 10), hide, [0, 0, 0], [0, 0, 0], [1.2, 0.85, 1]);
        K.add(THREE, body, new THREE.SphereGeometry(0.1, 8, 6), glow, [0, 0.12, 0.28]);
        const head = K.joint(THREE, body, 0, 0.16, 0.28);
        K.add(THREE, head, new THREE.SphereGeometry(0.2, 10, 8), hide);
        [-1, 1].forEach(s => K.add(THREE, head, new THREE.SphereGeometry(0.05, 6, 5), glow, [s * 0.1, 0.06, 0.14]));
        const jaw = K.joint(THREE, head, 0, -0.06, 0.08);
        K.add(THREE, jaw, new THREE.BoxGeometry(0.16, 0.04, 0.14), hide, [0, 0, 0.05]);
        const leftArm = K.joint(THREE, body, -0.28, -0.05, 0.12);
        const rightArm = K.joint(THREE, body, 0.28, -0.05, 0.12);
        const leftLeg = K.joint(THREE, body, -0.18, -0.08, -0.16);
        const rightLeg = K.joint(THREE, body, 0.18, -0.08, -0.16);
        [leftArm, rightArm, leftLeg, rightLeg].forEach(leg => {
          K.add(THREE, leg, new THREE.CylinderGeometry(0.07, 0.05, 0.28, 7), hide, [0, -0.12, 0]);
          K.add(THREE, leg, new THREE.SphereGeometry(0.08, 7, 5), hide, [0, -0.28, 0.04]);
        });
        return finish(root, { rig, torso: body, head, leftArm, rightArm, leftLeg, rightLeg }, { archetype: 'quadruped', jaw });
      }
    },
    {
      id: 'gg-enemy-iron-beetle', name: 'Iron Beetle', game: 'GraveGain 3dE', category: 'Enemies',
      tags: ['beetle', 'monster', 'highlands', 'crawler', 'animated'],
      description: 'Iron-plated highland beetle with six driving legs and a glowing thorax seam (6 animations).',
      build: (THREE) => makeCrawler(THREE, { shell: 0x334155, glow: 0xfbbf24, legs: 6, shellDome: true, y: 0.32 })
    },
    {
      id: 'gg-enemy-grotto-crab', name: 'Grotto Crab', game: 'GraveGain 3dE', category: 'Enemies',
      tags: ['crab', 'wildlife', 'crawler', 'animated'],
      description: 'Wide-shelled grotto crab with scuttling legs and vent-glow eyes (6 animations).',
      build: (THREE) => makeCrawler(THREE, { shell: 0x9a3412, glow: 0xfb923c, legs: 8, shellDome: true, body: 0.28, y: 0.28 })
    },
    {
      id: 'gg-enemy-foxglove-serpent', name: 'Foxglove Serpent', game: 'GraveGain 3dE', category: 'Enemies',
      tags: ['serpent', 'wildlife', 'grove', 'animated'],
      description: 'Segmented grove serpent with foxglove markings and a coiling strike (6 animations).',
      build: (THREE) => makeSerpent(THREE, { scale: 0x4a044e, glow: 0xe879f9 })
    },
    {
      id: 'gg-enemy-root-wurm', name: 'Root Wurm', game: 'GraveGain 3dE', category: 'Enemies',
      tags: ['wurm', 'monster', 'roots', 'animated'],
      description: 'Bark-plated root wurm that rears and snaps from the soil (6 animations).',
      build: (THREE) => makeSerpent(THREE, { scale: 0x3f2e1e, glow: 0x84cc16 })
    },
    {
      id: 'gg-enemy-ember-drake', name: 'Ember Drake Whelp', game: 'GraveGain 3dE', category: 'Enemies',
      tags: ['drake', 'monster', 'flying', 'ember', 'animated'],
      description: 'Juvenile ember drake with membrane wings, horned snout, and furnace belly (6 animations).',
      build: function (THREE) {
        const root = new THREE.Group();
        const rig = K.joint(THREE, root, 0, 0.55, 0);
        const hide = mat(THREE, 0x7c2d12, null, { texKind: 'leather' });
        const glow = mat(THREE, 0xf97316, 0xf97316);
        const body = K.joint(THREE, rig, 0, 0, 0);
        K.add(THREE, body, new THREE.SphereGeometry(0.28, 12, 10), hide, [0, 0, 0], [0, 0, 0], [1.3, 0.85, 1]);
        K.add(THREE, body, new THREE.SphereGeometry(0.1, 8, 6), glow, [0, -0.02, 0.18]);
        const neck = K.joint(THREE, body, 0, 0.1, 0.28);
        const head = K.joint(THREE, neck, 0, 0.06, 0.14);
        K.add(THREE, head, new THREE.SphereGeometry(0.14, 10, 8), hide);
        K.add(THREE, head, new THREE.ConeGeometry(0.08, 0.2, 6), hide, [0, -0.02, 0.16], [Math.PI / 2, 0, 0]);
        [-1, 1].forEach(s => {
          K.add(THREE, head, new THREE.SphereGeometry(0.03, 6, 5), glow, [s * 0.06, 0.04, 0.1]);
          head.add(K.tube(THREE, [[s * 0.06, 0.08, -0.02], [s * 0.1, 0.18, 0]], 0.02, 6, 5, hide));
        });
        const jaw = K.joint(THREE, head, 0, -0.05, 0.08);
        K.add(THREE, jaw, new THREE.BoxGeometry(0.12, 0.04, 0.14), hide, [0, 0, 0.05]);
        const wings = [];
        [-1, 1].forEach(s => {
          const wing = K.joint(THREE, body, s * 0.12, 0.08, -0.04);
          const sail = K.extrude(THREE, [[0, 0], [0.25, 0.15], [0.7, 0.05], [0.55, -0.2], [0.1, -0.1]], 0.025, 0.005, hide);
          sail.position.set(s * 0.05, 0, 0);
          wing.add(sail);
          wings.push(wing);
        });
        const leftArm = K.joint(THREE, body, -0.16, -0.08, 0.1);
        const rightArm = K.joint(THREE, body, 0.16, -0.08, 0.1);
        const leftLeg = K.joint(THREE, body, -0.12, -0.1, -0.16);
        const rightLeg = K.joint(THREE, body, 0.12, -0.1, -0.16);
        [leftArm, rightArm, leftLeg, rightLeg].forEach(leg => {
          K.add(THREE, leg, new THREE.CylinderGeometry(0.045, 0.03, 0.28, 6), hide, [0, -0.12, 0]);
          K.add(THREE, leg, new THREE.ConeGeometry(0.03, 0.1, 5), glow, [0, -0.28, 0.02]);
        });
        const flame = K.makeFlameCluster(THREE, glow, { scale: 0.55 });
        flame.position.set(0, 0.05, -0.32);
        body.add(flame);
        return finish(root, { rig, torso: body, neck, head, leftArm, rightArm, leftLeg, rightLeg }, {
          archetype: 'winged_boss', wings, jaw, flame
        });
      }
    },
    {
      id: 'gg-enemy-scrap-scavenger', name: 'Scrap Scavenger', game: 'GraveGain 3dE', category: 'Enemies',
      tags: ['scavenger', 'humanoid', 'living', 'moonrock', 'animated'],
      description: 'Living scrap-road scavenger in patched leathers with a notched blade (6 animations).',
      build: (THREE) => makeHumanoid(THREE, { skin: 0x854d0e, cloth: 0x44403c, metal: 0x78716c, glow: 0xfbbf24, weapon: 'blade', claws: true })
    },
    {
      id: 'gg-enemy-orc-skirmisher', name: 'Orc Skirmisher', game: 'GraveGain 3dE', category: 'Enemies',
      tags: ['orc', 'humanoid', 'raider', 'animated'],
      description: 'Living southern wastes orc skirmisher with tusks, spiked pauldrons, and a cleaver (6 animations).',
      build: (THREE) => makeHumanoid(THREE, { skin: 0x3f6212, cloth: 0x78350f, metal: 0x57534e, glow: 0xef4444, tusks: true, spikes: true, claws: true, pauldron: 1.15, weapon: 'blade' })
    },
    {
      id: 'gg-enemy-elf-ranger', name: 'Elf Ranger', game: 'GraveGain 3dE', category: 'Enemies',
      tags: ['elf', 'humanoid', 'ranger', 'grove', 'animated'],
      description: 'Living grove ranger in leaf-leather with a moonwood bow (6 animations).',
      build: (THREE) => makeHumanoid(THREE, { skin: 0xf5d0c5, cloth: 0x166534, metal: 0xa7f3d0, glow: 0x6ee7b7, ears: 'point', weapon: 'bow', badge: true })
    },
    {
      id: 'gg-enemy-dwarf-prospector', name: 'Dwarf Prospector', game: 'GraveGain 3dE', category: 'Enemies',
      tags: ['dwarf', 'humanoid', 'highlands', 'animated'],
      description: 'Living highland prospector in soot plate with a sparkite hammer (6 animations).',
      build: (THREE) => makeHumanoid(THREE, { skin: 0xe7c6a5, cloth: 0x44403c, metal: 0xf59e0b, glow: 0xfbbf24, beard: true, helm: true, armor: true, weapon: 'hammer', boot: 1.05, pauldron: 1.2 })
    },
    {
      id: 'gg-enemy-void-shade', name: 'Void Shade', game: 'GraveGain 3dE', category: 'Enemies',
      tags: ['shade', 'necro', 'rare', 'floating', 'animated'],
      description: 'Rare necromantic void shade — a thin occult remnant with orbiting ash orbs (6 animations).',
      build: (THREE) => makeFloater(THREE, { shell: 0x1e1b4b, glow: 0xc084fc, orbs: 5, wings: false, jaw: true, size: 0.24, y: 1.05 })
    }
  );
})();
