// Treasure Hunters — procedural vault atmosphere, materials, claw & loot meshes.
// Loads BEFORE game.js. Exposes window.THGraphics.
(function () {
  'use strict';
  if (window.THGraphics) return;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hash(x, y) {
    var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }
  function noise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y);
    var xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf);
    var v = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
  }
  function fbm(x, y, oct) {
    var val = 0, amp = 0.5, freq = 1;
    for (var i = 0; i < (oct || 5); i++) {
      val += amp * noise(x * freq, y * freq);
      amp *= 0.5; freq *= 2.03;
    }
    return val;
  }

  function canvasTex(size, paint, opts) {
    opts = opts || {};
    var c = document.createElement('canvas');
    c.width = c.height = size;
    var ctx = c.getContext('2d');
    paint(ctx, size);
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(opts.repeatX || 1, opts.repeatY || 1);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  var _tex = null;
  function textures() {
    if (_tex) return _tex;
    _tex = {
      rock: canvasTex(256, function (ctx, s) {
        var img = ctx.createImageData(s, s);
        var d = img.data;
        for (var y = 0; y < s; y++) {
          for (var x = 0; x < s; x++) {
            var n = fbm(x * 0.03, y * 0.03, 5);
            var vein = Math.pow(Math.abs(fbm(x * 0.08, y * 0.02, 3) - 0.5) * 2, 3);
            var basalt = 32 + n * 78;
            var i = (y * s + x) * 4;
            d[i] = clamp(basalt + vein * 90, 0, 255) | 0;
            d[i + 1] = clamp(basalt * 0.72 + vein * 55, 0, 255) | 0;
            d[i + 2] = clamp(basalt * 0.48 + vein * 12, 0, 255) | 0;
            d[i + 3] = 255;
          }
        }
        ctx.putImageData(img, 0, 0);
      }, { repeatX: 3, repeatY: 2 }),
      gold: canvasTex(128, function (ctx, s) {
        var g = ctx.createRadialGradient(s * 0.35, s * 0.3, 4, s * 0.5, s * 0.5, s * 0.55);
        g.addColorStop(0, '#fff6c2');
        g.addColorStop(0.35, '#facc15');
        g.addColorStop(0.75, '#ca8a04');
        g.addColorStop(1, '#854d0e');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        for (var i = 0; i < 40; i++) {
          ctx.fillStyle = 'rgba(255,255,220,' + (0.08 + Math.random() * 0.2) + ')';
          ctx.beginPath();
          ctx.arc(Math.random() * s, Math.random() * s, 1 + Math.random() * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }),
      metal: canvasTex(128, function (ctx, s) {
        var img = ctx.createImageData(s, s);
        var d = img.data;
        for (var y = 0; y < s; y++) {
          for (var x = 0; x < s; x++) {
            var n = fbm(x * 0.05, y * 0.12, 4);
            var v = 90 + n * 90;
            var i = (y * s + x) * 4;
            d[i] = d[i + 1] = d[i + 2] = clamp(v, 0, 255) | 0;
            d[i + 3] = 255;
          }
        }
        ctx.putImageData(img, 0, 0);
      }),
      wood: canvasTex(128, function (ctx, s) {
        var img = ctx.createImageData(s, s);
        var d = img.data;
        for (var y = 0; y < s; y++) {
          for (var x = 0; x < s; x++) {
            var grain = fbm(x * 0.02, y * 0.14, 4);
            var band = Math.sin(y * 0.35 + grain * 4) * 18;
            var i = (y * s + x) * 4;
            d[i] = clamp(110 + grain * 50 + band, 0, 255) | 0;
            d[i + 1] = clamp(72 + grain * 30 + band * 0.5, 0, 255) | 0;
            d[i + 2] = clamp(38 + grain * 18, 0, 255) | 0;
            d[i + 3] = 255;
          }
        }
        ctx.putImageData(img, 0, 0);
        ctx.strokeStyle = 'rgba(40,20,8,0.55)';
        ctx.lineWidth = 4;
        ctx.strokeRect(10, 10, s - 20, s - 20);
        ctx.strokeRect(28, 28, s - 56, s - 56);
      }),
      diamond: canvasTex(64, function (ctx, s) {
        var g = ctx.createLinearGradient(0, 0, s, s);
        g.addColorStop(0, '#e0f2fe');
        g.addColorStop(0.4, '#38bdf8');
        g.addColorStop(0.7, '#0ea5e9');
        g.addColorStop(1, '#082f49');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.moveTo(s * 0.2, s * 0.45);
        ctx.lineTo(s * 0.5, s * 0.1);
        ctx.lineTo(s * 0.55, s * 0.5);
        ctx.fill();
      })
    };
    return _tex;
  }

  function matPhong(opts) {
    return new THREE.MeshPhongMaterial(opts);
  }

  function buildAtmosphere(scene) {
    var root = new THREE.Group();
    root.name = 'th-vault';
    var tex = textures();
    var crystals = [];

    scene.background = new THREE.Color(0x060308);
    scene.fog = new THREE.FogExp2(0x140810, 0.034);

    // Deep parallax back wall (displaced rocky face)
    var wallGeo = new THREE.PlaneGeometry(24, 15, 48, 28);
    var wPos = wallGeo.attributes.position;
    for (var wi = 0; wi < wPos.count; wi++) {
      var wx = wPos.getX(wi), wy = wPos.getY(wi);
      var bump = fbm(wx * 0.35 + 2.1, wy * 0.4 + 1.4, 4) * 0.85;
      wPos.setZ(wi, bump);
    }
    wallGeo.computeVertexNormals();
    var back = new THREE.Mesh(wallGeo, matPhong({
      map: tex.rock, color: 0x9a7352, emissive: 0x1c0e08, shininess: 14, flatShading: true
    }));
    back.position.set(0, -0.2, -3.8);
    root.add(back);

    // Mid rock shelves for depth
    for (var sh = 0; sh < 6; sh++) {
      var shelf = new THREE.Mesh(
        new THREE.BoxGeometry(1.4 + Math.random(), 0.35, 0.9),
        matPhong({ map: tex.rock, color: 0x6e5240, emissive: 0x100804, shininess: 8, flatShading: true })
      );
      shelf.position.set(-5 + sh * 2.1 + Math.random() * 0.4, -3.2 + Math.random() * 4.5, -2.6 - Math.random());
      shelf.rotation.z = (Math.random() - 0.5) * 0.25;
      root.add(shelf);
    }

    // Floor with rubble and rail
    var floor = new THREE.Mesh(
      new THREE.BoxGeometry(19, 0.7, 5.5),
      matPhong({ map: tex.rock, color: 0x5a4333, emissive: 0x0d0806, shininess: 8 })
    );
    floor.position.set(0, -4.65, -0.2);
    root.add(floor);

    // Crane rail beam across the top
    var beam = new THREE.Mesh(
      new THREE.BoxGeometry(12.5, 0.18, 0.28),
      matPhong({ map: tex.metal, color: 0x475569, emissive: 0x0f172a, shininess: 55 })
    );
    beam.position.set(0, 3.95, 0.15);
    root.add(beam);
    var railMat = matPhong({ map: tex.metal, color: 0x94a3b8, emissive: 0x111827, shininess: 80 });
    for (var r = -1; r <= 1; r += 2) {
      var rail = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.05, 0.08), railMat);
      rail.position.set(0, 3.88, 0.15 + r * 0.12);
      root.add(rail);
    }
    for (var tie = -5; tie <= 5; tie++) {
      var tmesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.12, 0.55),
        matPhong({ map: tex.wood, color: 0x8b5a2b, emissive: 0x1a0f08, shininess: 20 })
      );
      tmesh.position.set(tie * 1.1, 3.82, 0.15);
      root.add(tmesh);
    }

    // Floor rubble piles
    var rubbleMat = matPhong({ map: tex.rock, color: 0x7a6350, emissive: 0x120a06, shininess: 6, flatShading: true });
    for (var rb = 0; rb < 14; rb++) {
      var rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + Math.random() * 0.28, 0), rubbleMat);
      rock.position.set((Math.random() - 0.5) * 12, -4.15 + Math.random() * 0.2, -0.8 + Math.random() * 1.6);
      rock.rotation.set(Math.random(), Math.random(), Math.random());
      root.add(rock);
    }

    // Side cavern pillars with buttresses
    for (var side = -1; side <= 1; side += 2) {
      var pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.95, 11, 10),
        matPhong({ map: tex.rock, color: 0x5c4636, emissive: 0x100804, shininess: 6, flatShading: true })
      );
      pillar.position.set(side * 6.6, -0.1, -1.4);
      root.add(pillar);
      var butt = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 2.4, 0.7),
        matPhong({ map: tex.rock, color: 0x4a372c, emissive: 0x0c0704, shininess: 5 })
      );
      butt.position.set(side * 5.7, -3.2, -0.9);
      root.add(butt);
    }

    // Ceiling stalactites + dripping moss tips
    var tipMat = matPhong({ color: 0x4a3728, emissive: 0x0a0604, shininess: 4, flatShading: true });
    for (var i = 0; i < 16; i++) {
      var tip = new THREE.Mesh(
        new THREE.ConeGeometry(0.12 + Math.random() * 0.28, 0.55 + Math.random() * 1.4, 7),
        tipMat
      );
      tip.position.set(-6.2 + i * 0.82 + (Math.random() - 0.5) * 0.25, 4.25, -1.6 - Math.random() * 1.6);
      tip.rotation.x = Math.PI;
      root.add(tip);
    }

    // Embedded wall crystals (ambient sparkle)
    var crystalColors = [0x38bdf8, 0xfacc15, 0x34d399, 0xf472b6];
    for (var c = 0; c < 18; c++) {
      var cm = matPhong({
        color: crystalColors[c % crystalColors.length],
        emissive: crystalColors[c % crystalColors.length],
        shininess: 120,
        transparent: true,
        opacity: 0.92
      });
      var crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.12 + Math.random() * 0.16, 0), cm);
      crystal.position.set(
        (Math.random() - 0.5) * 11,
        -2.5 + Math.random() * 5.5,
        -3.2 - Math.random() * 0.5
      );
      crystal.rotation.set(Math.random(), Math.random(), Math.random());
      root.add(crystal);
      crystals.push(crystal);
    }

    // Organic gold veins (tube-like jagged strips)
    var veinMat = matPhong({ color: 0xfbbf24, emissive: 0x854d0e, shininess: 95 });
    for (var v = 0; v < 8; v++) {
      var vein = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.07, 1.4 + Math.random() * 2.2, 6),
        veinMat
      );
      vein.position.set(-5 + v * 1.35 + Math.random(), -0.5 + Math.random() * 2.5, -3.35);
      vein.rotation.z = (Math.random() - 0.5) * 1.2;
      vein.rotation.x = 0.4 + Math.random() * 0.5;
      root.add(vein);
    }

    // Warm lanterns with cages
    var lanternGroup = new THREE.Group();
    [[-4.4, 2.7, -1.0], [4.4, 2.7, -1.0], [0, 3.35, -2.1], [-2.2, 1.2, -2.6], [2.4, 0.6, -2.5]].forEach(function (p, idx) {
      var cage = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 0.28, 8, 1, true),
        matPhong({ map: tex.metal, color: 0x78716c, emissive: 0x1c1917, shininess: 40, side: THREE.DoubleSide })
      );
      cage.position.set(p[0], p[1], p[2]);
      lanternGroup.add(cage);
      var glow = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 10, 10),
        new THREE.MeshBasicMaterial({ color: idx % 2 ? 0xffb347 : 0xfde68a })
      );
      glow.position.copy(cage.position);
      lanternGroup.add(glow);
      var pl = new THREE.PointLight(0xffb347, 0.7 + (idx < 3 ? 0.25 : 0), 8.5, 1.5);
      pl.position.copy(glow.position);
      lanternGroup.add(pl);
    });
    root.add(lanternGroup);

    // Dust + ember motes
    var dustCount = 140;
    var dustGeo = new THREE.BufferGeometry();
    var positions = new Float32Array(dustCount * 3);
    for (var d = 0; d < dustCount; d++) {
      positions[d * 3] = (Math.random() - 0.5) * 14;
      positions[d * 3 + 1] = (Math.random() - 0.5) * 9;
      positions[d * 3 + 2] = -2.2 + Math.random() * 4;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    var dust = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({ color: 0xfde68a, size: 0.045, transparent: true, opacity: 0.5, sizeAttenuation: true })
    );
    root.add(dust);

    scene.add(root);
    return { root: root, dust: dust, lanterns: lanternGroup, crystals: crystals };
  }

  function buildClaw(anchorY) {
    var tex = textures();
    var group = new THREE.Group();

    var crane = new THREE.Group();
    var boom = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.38, 0.55),
      matPhong({ map: tex.metal, color: 0x334155, emissive: 0x0f172a, shininess: 50 })
    );
    crane.add(boom);
    var winch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.5, 12),
      matPhong({ map: tex.metal, color: 0xfacc15, emissive: 0x4a3a00, shininess: 70 })
    );
    winch.rotation.z = Math.PI / 2;
    winch.position.set(0, -0.05, 0.28);
    crane.add(winch);
    var lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    lamp.position.set(0, -0.28, 0.1);
    crane.add(lamp);
    crane.position.set(0, anchorY + 0.28, 0);

    var cableGeo = new THREE.CylinderGeometry(0.04, 0.035, 1, 8);
    cableGeo.translate(0, -0.5, 0);
    var cable = new THREE.Mesh(
      cableGeo,
      matPhong({ color: 0xcbd5e1, emissive: 0x1e293b, shininess: 90 })
    );
    cable.position.set(0, anchorY, 0);

    var guideGeo = new THREE.CylinderGeometry(0.012, 0.012, 8.5, 6);
    guideGeo.translate(0, -4.25, 0);
    var laserGuide = new THREE.Mesh(
      guideGeo,
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.32 })
    );
    laserGuide.position.set(0, anchorY, 0);

    var clawGroup = new THREE.Group();
    var hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.24, 0.28, 10),
      matPhong({ map: tex.metal, color: 0xfacc15, emissive: 0x5b4300, shininess: 85 })
    );
    clawGroup.add(hub);
    var ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.035, 8, 16),
      matPhong({ color: 0x38bdf8, emissive: 0x0e7490, shininess: 70 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.08;
    clawGroup.add(ring);

    var jawGeo = new THREE.BoxGeometry(0.1, 0.48, 0.14);
    jawGeo.translate(0, -0.2, 0);
    var jawMat = matPhong({ map: tex.metal, color: 0x7dd3fc, emissive: 0x0e7490, shininess: 80 });
    var jawLeft = new THREE.Mesh(jawGeo, jawMat);
    jawLeft.position.set(-0.2, -0.02, 0);
    var jawRight = new THREE.Mesh(jawGeo, jawMat.clone());
    jawRight.position.set(0.2, -0.02, 0);
    // Tip hooks
    [[jawLeft, -1], [jawRight, 1]].forEach(function (pair) {
      var hook = new THREE.Mesh(
        new THREE.ConeGeometry(0.06, 0.16, 5),
        matPhong({ color: 0xe2e8f0, emissive: 0x334155, shininess: 90 })
      );
      hook.position.set(pair[1] * 0.02, -0.42, 0);
      hook.rotation.z = pair[1] * 0.5;
      pair[0].add(hook);
    });
    clawGroup.add(jawLeft);
    clawGroup.add(jawRight);

    return {
      crane: crane,
      cable: cable,
      laserGuide: laserGuide,
      clawGroup: clawGroup,
      jawLeft: jawLeft,
      jawRight: jawRight
    };
  }

  function makeLootMesh(type, geos) {
    var tex = textures();
    var mesh;
    if (type === 'gold') {
      // Nugget cluster instead of a plain sphere
      mesh = new THREE.Group();
      var gMat = matPhong({ map: tex.gold, color: 0xffe082, emissive: 0x6b4a00, shininess: 110 });
      var core = new THREE.Mesh(geos.gold, gMat);
      core.scale.set(0.78, 0.7, 0.82);
      mesh.add(core);
      for (var g = 0; g < 4; g++) {
        var bit = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), gMat.clone());
        var ga = (g / 4) * Math.PI * 2;
        bit.position.set(Math.cos(ga) * 0.28, Math.sin(ga * 1.3) * 0.18, Math.sin(ga) * 0.22);
        bit.scale.setScalar(0.7 + Math.random() * 0.45);
        mesh.add(bit);
      }
    } else if (type === 'diamond') {
      mesh = new THREE.Group();
      var dMat = matPhong({ map: tex.diamond, color: 0xbae6fd, emissive: 0x0369a1, shininess: 140, specular: 0xffffff });
      var gem = new THREE.Mesh(geos.diamond, dMat);
      mesh.add(gem);
      var halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.38, 0.03, 6, 18),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.55 })
      );
      halo.rotation.x = Math.PI / 2;
      mesh.add(halo);
    } else if (type === 'lead') {
      mesh = new THREE.Mesh(
        geos.lead,
        matPhong({ color: 0x34d399, emissive: 0x065f46, shininess: 100 })
      );
      var eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xa7f3d0 })
      );
      eye.position.set(0.22, 0.1, 0.2);
      mesh.add(eye);
    } else if (type === 'crate') {
      mesh = new THREE.Mesh(
        geos.crate,
        matPhong({ map: tex.wood, color: 0xd4a574, emissive: 0x2a1548, shininess: 35 })
      );
      var band = new THREE.Mesh(
        new THREE.BoxGeometry(0.66, 0.08, 0.66),
        matPhong({ map: tex.metal, color: 0xc084fc, emissive: 0x5b21b6, shininess: 60 })
      );
      band.position.y = 0.05;
      mesh.add(band);
      var lid = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 0.08, 0.58),
        matPhong({ map: tex.wood, color: 0xb8956a, emissive: 0x1e1035, shininess: 25 })
      );
      lid.position.y = 0.34;
      mesh.add(lid);
    } else if (type === 'mine') {
      mesh = new THREE.Mesh(
        geos.mine,
        matPhong({ color: 0xef4444, emissive: 0x7f1d1d, shininess: 70 })
      );
      for (var s = 0; s < 8; s++) {
        var spike = new THREE.Mesh(
          new THREE.ConeGeometry(0.06, 0.3, 5),
          matPhong({ color: 0xfca5a5, emissive: 0x7f1d1d, shininess: 40 })
        );
        var a = (s / 8) * Math.PI * 2;
        spike.position.set(Math.cos(a) * 0.34, Math.sin(a) * 0.34, (s % 2) * 0.08);
        spike.rotation.z = a - Math.PI / 2;
        mesh.add(spike);
      }
      var fuse = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xfde68a })
      );
      fuse.position.y = 0.38;
      mesh.add(fuse);
    } else if (type === 'rock') {
      mesh = new THREE.Mesh(
        geos.rock,
        matPhong({ map: tex.rock, color: 0x94a3b8, emissive: 0x1e293b, shininess: 18, flatShading: true })
      );
      mesh.scale.set(1.05, 0.9 + Math.random() * 0.25, 1.0);
    } else if (type === 'sparkite') {
      mesh = new THREE.Group();
      var sMat = matPhong({ color: 0xf0abfc, emissive: 0xa21caf, shininess: 130 });
      var coreS = new THREE.Mesh(geos.diamond, sMat);
      coreS.scale.set(1.15, 1.15, 1.15);
      mesh.add(coreS);
      var ringS = new THREE.Mesh(
        new THREE.TorusGeometry(0.48, 0.04, 6, 20),
        new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.7 })
      );
      ringS.rotation.x = Math.PI / 3;
      mesh.add(ringS);
    } else {
      mesh = new THREE.Mesh(
        geos.gold,
        matPhong({ map: tex.gold, color: 0xfacc15, emissive: 0x5c3c00, shininess: 95 })
      );
    }
    // Groups need a synthetic position/rotation interface used by game loop —
    // THREE.Group already has position/rotation; ensure material for sonar pulses.
    if (!mesh.material && mesh.children && mesh.children[0] && mesh.children[0].material) {
      mesh.material = mesh.children[0].material;
    }
    return mesh;
  }

  function setLaserColor(laserGuide, hex, opacity) {
    if (!laserGuide || !laserGuide.material) return;
    laserGuide.material.color.setHex(hex);
    if (opacity != null) laserGuide.material.opacity = opacity;
  }

  function tickAtmosphere(atm, t) {
    if (!atm || !atm.dust) return;
    var pos = atm.dust.geometry.attributes.position;
    var arr = pos.array;
    for (var i = 0; i < arr.length; i += 3) {
      arr[i + 1] += Math.sin(t * 0.4 + i) * 0.002;
      arr[i] += Math.cos(t * 0.25 + i * 0.01) * 0.0015;
    }
    pos.needsUpdate = true;
    if (atm.lanterns) {
      atm.lanterns.children.forEach(function (c, idx) {
        if (c.isPointLight) c.intensity = 0.65 + Math.sin(t * 2.2 + idx) * 0.22;
      });
    }
    if (atm.crystals) {
      for (var ci = 0; ci < atm.crystals.length; ci++) {
        var cr = atm.crystals[ci];
        cr.rotation.y += 0.01;
        cr.rotation.x += 0.004;
        var pulse = 0.55 + Math.sin(t * 3 + ci) * 0.35;
        if (cr.material && cr.material.opacity != null) cr.material.opacity = 0.7 + pulse * 0.25;
      }
    }
  }

  window.THGraphics = {
    version: 2,
    textures: textures,
    buildAtmosphere: buildAtmosphere,
    buildClaw: buildClaw,
    makeLootMesh: makeLootMesh,
    setLaserColor: setLaserColor,
    tickAtmosphere: tickAtmosphere
  };
})();
