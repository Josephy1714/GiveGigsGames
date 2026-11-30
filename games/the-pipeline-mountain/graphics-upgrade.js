// The Pipeline Mountain — procedural pipeline atmosphere, materials & meshes.
// Loads BEFORE game.js. Exposes window.PMGraphics.
(function () {
  'use strict';
  if (window.PMGraphics) return;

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
      metal: canvasTex(128, function (ctx, s) {
        var img = ctx.createImageData(s, s);
        var d = img.data;
        for (var y = 0; y < s; y++) {
          for (var x = 0; x < s; x++) {
            var n = fbm(x * 0.05, y * 0.12, 4);
            var grille = ((x % 16) < 2 || (y % 16) < 2) ? 28 : 0;
            var v = 72 + n * 88 - grille;
            var i = (y * s + x) * 4;
            d[i] = clamp(v * 0.55, 0, 255) | 0;
            d[i + 1] = clamp(v * 0.72, 0, 255) | 0;
            d[i + 2] = clamp(v + 18, 0, 255) | 0;
            d[i + 3] = 255;
          }
        }
        ctx.putImageData(img, 0, 0);
      }, { repeatX: 2, repeatY: 1 }),
      rust: canvasTex(128, function (ctx, s) {
        var img = ctx.createImageData(s, s);
        var d = img.data;
        for (var y = 0; y < s; y++) {
          for (var x = 0; x < s; x++) {
            var n = fbm(x * 0.04, y * 0.04, 5);
            var stain = Math.pow(fbm(x * 0.09, y * 0.07, 3), 2);
            var i = (y * s + x) * 4;
            d[i] = clamp(90 + n * 70 + stain * 60, 0, 255) | 0;
            d[i + 1] = clamp(48 + n * 35 + stain * 20, 0, 255) | 0;
            d[i + 2] = clamp(28 + n * 20, 0, 255) | 0;
            d[i + 3] = 255;
          }
        }
        ctx.putImageData(img, 0, 0);
      }, { repeatX: 2, repeatY: 3 }),
      spring: canvasTex(64, function (ctx, s) {
        var g = ctx.createLinearGradient(0, 0, s, s);
        g.addColorStop(0, '#6ee7b7');
        g.addColorStop(0.45, '#10b981');
        g.addColorStop(1, '#064e3b');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = 'rgba(236,253,245,0.55)';
        ctx.lineWidth = 3;
        for (var i = 0; i < 6; i++) {
          ctx.beginPath();
          ctx.arc(s * 0.5, s * 0.5, 8 + i * 5, 0, Math.PI * 2);
          ctx.stroke();
        }
      }),
      fragile: canvasTex(128, function (ctx, s) {
        var img = ctx.createImageData(s, s);
        var d = img.data;
        for (var y = 0; y < s; y++) {
          for (var x = 0; x < s; x++) {
            var n = fbm(x * 0.06, y * 0.06, 4);
            var i = (y * s + x) * 4;
            d[i] = clamp(180 + n * 40, 0, 255) | 0;
            d[i + 1] = clamp(50 + n * 25, 0, 255) | 0;
            d[i + 2] = clamp(45 + n * 20, 0, 255) | 0;
            d[i + 3] = 255;
          }
        }
        ctx.putImageData(img, 0, 0);
        ctx.strokeStyle = 'rgba(15,10,10,0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(10, 20); ctx.lineTo(50, 70); ctx.lineTo(90, 40); ctx.lineTo(118, 110);
        ctx.moveTo(30, 10); ctx.lineTo(70, 90); ctx.lineTo(110, 60);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        for (var c = 0; c < 18; c++) {
          ctx.fillRect(8 + (c % 6) * 18, 8 + Math.floor(c / 6) * 36, 14, 10);
        }
      }),
      ice: canvasTex(128, function (ctx, s) {
        var g = ctx.createLinearGradient(0, 0, s, s);
        g.addColorStop(0, '#e0f2fe');
        g.addColorStop(0.4, '#7dd3fc');
        g.addColorStop(0.75, '#0284c7');
        g.addColorStop(1, '#0c4a6e');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1.5;
        for (var i = 0; i < 10; i++) {
          ctx.beginPath();
          ctx.moveTo(Math.random() * s, Math.random() * s);
          ctx.lineTo(Math.random() * s, Math.random() * s);
          ctx.stroke();
        }
      }),
      gold: canvasTex(64, function (ctx, s) {
        var g = ctx.createRadialGradient(s * 0.35, s * 0.3, 2, s * 0.5, s * 0.5, s * 0.55);
        g.addColorStop(0, '#fff7c2');
        g.addColorStop(0.4, '#facc15');
        g.addColorStop(1, '#854d0e');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
      }),
      neon: canvasTex(64, function (ctx, s) {
        var g = ctx.createLinearGradient(0, 0, 0, s);
        g.addColorStop(0, '#67e8f9');
        g.addColorStop(0.5, '#22d3ee');
        g.addColorStop(1, '#0e7490');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(0, s * 0.4, s, 4);
      })
    };
    return _tex;
  }

  function matPhong(opts) {
    return new THREE.MeshPhongMaterial(opts);
  }

  function biomeCatalog() {
    return {
      Basecamp: { bg: 0x040814, fog: 0.016, accent: 0x38bdf8, hemi: 0x1e3a5f, dust: 0xb8e0ff },
      'Cloud Deck': { bg: 0x0b1f3a, fog: 0.014, accent: 0x7dd3fc, hemi: 0x334155, dust: 0xe0f2fe },
      Stratosphere: { bg: 0x16092e, fog: 0.012, accent: 0xa78bfa, hemi: 0x4c1d95, dust: 0xddd6fe },
      'Aurora Ridge': { bg: 0x0a1628, fog: 0.011, accent: 0x34d399, hemi: 0x064e3b, dust: 0xa7f3d0 },
      'Orbit Peak': { bg: 0x090518, fog: 0.009, accent: 0xf472b6, hemi: 0x701a75, dust: 0xfce7f3 },
      'Void Apex': { bg: 0x02010a, fog: 0.007, accent: 0xfbbf24, hemi: 0x422006, dust: 0xfef3c7 }
    };
  }

  function getBiomeInfo(alt) {
    if (alt >= 450) return Object.assign({ name: 'Void Apex' }, biomeCatalog()['Void Apex']);
    if (alt >= 280) return Object.assign({ name: 'Orbit Peak' }, biomeCatalog()['Orbit Peak']);
    if (alt >= 180) return Object.assign({ name: 'Aurora Ridge' }, biomeCatalog()['Aurora Ridge']);
    if (alt >= 120) return Object.assign({ name: 'Stratosphere' }, biomeCatalog().Stratosphere);
    if (alt >= 50) return Object.assign({ name: 'Cloud Deck' }, biomeCatalog()['Cloud Deck']);
    return Object.assign({ name: 'Basecamp' }, biomeCatalog().Basecamp);
  }

  function buildAtmosphere(scene) {
    var root = new THREE.Group();
    root.name = 'pm-pipeline';
    var tex = textures();
    var pipes = [];
    var lights = [];
    var clouds = [];
    var aurora = null;
    var planet = null;

    var hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.55);
    root.add(hemi);

    var rim = new THREE.PointLight(0x38bdf8, 0.85, 28, 1.6);
    rim.position.set(-3.5, 6, 4);
    root.add(rim);
    lights.push(rim);

    var warm = new THREE.PointLight(0xf97316, 0.45, 22, 1.8);
    warm.position.set(4, 2, 3);
    root.add(warm);
    lights.push(warm);

    // Side pipeline towers (parallax columns)
    var pipeMat = matPhong({ map: tex.rust, color: 0x94a3b8, emissive: 0x1e293b, shininess: 40, flatShading: true });
    var braceMat = matPhong({ map: tex.metal, color: 0x64748b, emissive: 0x0f172a, shininess: 55 });
    for (var side = -1; side <= 1; side += 2) {
      for (var col = 0; col < 3; col++) {
        var tower = new THREE.Group();
        var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28 + col * 0.06, 0.34 + col * 0.05, 48, 10), pipeMat);
        shaft.position.y = 12;
        tower.add(shaft);
        for (var band = 0; band < 10; band++) {
          var flange = new THREE.Mesh(new THREE.TorusGeometry(0.38 + col * 0.05, 0.06, 6, 12), braceMat);
          flange.rotation.x = Math.PI / 2;
          flange.position.y = band * 4.6 - 4;
          tower.add(flange);
        }
        for (var cross = 0; cross < 8; cross++) {
          var beam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.4), braceMat);
          beam.position.set(side * 0.55, cross * 5.2, 0);
          beam.rotation.y = (cross % 2) * 0.4;
          tower.add(beam);
        }
        tower.position.set(side * (6.4 + col * 0.85), 0, -2.2 - col * 1.4);
        root.add(tower);
        pipes.push(tower);
      }
    }

    // Background scaffold lattice
    var latticeMat = matPhong({ map: tex.metal, color: 0x334155, emissive: 0x020617, shininess: 20, transparent: true, opacity: 0.85 });
    for (var lx = -2; lx <= 2; lx++) {
      var post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 40, 0.08), latticeMat);
      post.position.set(lx * 2.4, 8, -5.5);
      root.add(post);
    }
    for (var ly = 0; ly < 12; ly++) {
      var rail = new THREE.Mesh(new THREE.BoxGeometry(12, 0.06, 0.06), latticeMat);
      rail.position.set(0, ly * 3.2 - 2, -5.5);
      root.add(rail);
    }

    // Soft cloud cards
    var cloudMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.14, depth: THREE.DoubleSide });
    for (var ci = 0; ci < 10; ci++) {
      var card = new THREE.Mesh(new THREE.PlaneGeometry(3.2 + Math.random() * 2.4, 0.9 + Math.random() * 0.6), cloudMat.clone());
      card.position.set((Math.random() - 0.5) * 14, Math.random() * 30, -4.2 - Math.random() * 2);
      card.rotation.y = (Math.random() - 0.5) * 0.4;
      root.add(card);
      clouds.push(card);
    }

    // Aurora ribbon (enabled in high biomes)
    var auroraGeo = new THREE.PlaneGeometry(18, 6, 24, 4);
    aurora = new THREE.Mesh(auroraGeo, new THREE.MeshBasicMaterial({
      color: 0x34d399, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    aurora.position.set(0, 20, -6.5);
    root.add(aurora);

    // Distant planet rim for orbit
    planet = new THREE.Mesh(
      new THREE.SphereGeometry(3.6, 24, 24),
      matPhong({ color: 0x6366f1, emissive: 0x312e81, shininess: 8 })
    );
    planet.position.set(7.5, 40, -14);
    planet.visible = false;
    root.add(planet);

    // Embers / dust
    var dustCount = 180;
    var dustGeo = new THREE.BufferGeometry();
    var positions = new Float32Array(dustCount * 3);
    var speeds = new Float32Array(dustCount);
    for (var d = 0; d < dustCount; d++) {
      positions[d * 3] = (Math.random() - 0.5) * 16;
      positions[d * 3 + 1] = (Math.random() - 0.5) * 28;
      positions[d * 3 + 2] = -1 - Math.random() * 8;
      speeds[d] = 0.4 + Math.random() * 1.2;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    var dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
      color: 0xb8e0ff, size: 0.08, transparent: true, opacity: 0.65, depth: THREE.AdditiveBlending, depthWrite: false
    }));
    root.add(dust);

    // Near sparkle stars (layered)
    var starCount = 320;
    var starPos = new Float32Array(starCount * 3);
    for (var s = 0; s < starCount; s++) {
      starPos[s * 3] = (Math.random() - 0.5) * 28;
      starPos[s * 3 + 1] = (Math.random() - 0.5) * 40;
      starPos[s * 3 + 2] = -6 - Math.random() * 16;
    }
    var starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    var stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
      color: 0xe0f2fe, size: 0.09, transparent: true, opacity: 0.8, depth: THREE.AdditiveBlending, depthWrite: false
    }));
    root.add(stars);

    scene.add(root);
    return {
      root: root,
      hemi: hemi,
      lights: lights,
      pipes: pipes,
      clouds: clouds,
      aurora: aurora,
      planet: planet,
      dust: dust,
      dustSpeeds: speeds,
      stars: stars,
      lastBiome: ''
    };
  }

  function applyBiome(scene, atm, info) {
    if (!atm || !info) return;
    if (scene && scene.fog && scene.fog.isFogExp2) scene.fog.density = info.fog;
    if (atm.hemi) {
      atm.hemi.color.setHex(info.hemi);
      atm.hemi.groundColor.setHex(0x020617);
    }
    if (atm.lights && atm.lights[0]) atm.lights[0].color.setHex(info.accent);
    if (atm.dust && atm.dust.material) atm.dust.material.color.setHex(info.dust);
    var high = /Aurora|Orbit|Void|Stratosphere/.test(info.name);
    if (atm.aurora) {
      atm.aurora.material.color.setHex(info.accent);
      atm.aurora.material.opacity = high ? 0.22 : 0.02;
    }
    if (atm.planet) atm.planet.visible = /Orbit|Void/.test(info.name);
    atm.lastBiome = info.name;
  }

  function tickAtmosphere(atm, t, camY, biomeInfo) {
    if (!atm) return;
    if (atm.root) atm.root.position.y = camY || 0;
    if (biomeInfo && biomeInfo.name !== atm.lastBiome) applyBiome(null, atm, biomeInfo);

    if (atm.dust) {
      var arr = atm.dust.geometry.attributes.position.array;
      for (var i = 0, p = 0; i < arr.length; i += 3, p++) {
        arr[i + 1] += (atm.dustSpeeds[p] || 1) * 0.012;
        arr[i] += Math.sin(t * 0.6 + p) * 0.003;
        if (arr[i + 1] > 16) arr[i + 1] = -16;
      }
      atm.dust.geometry.attributes.position.needsUpdate = true;
    }

    if (atm.clouds) {
      for (var c = 0; c < atm.clouds.length; c++) {
        var cloud = atm.clouds[c];
        cloud.position.x += Math.sin(t * 0.15 + c) * 0.004;
        cloud.material.opacity = 0.1 + Math.sin(t * 0.4 + c) * 0.05;
      }
    }

    if (atm.aurora && atm.aurora.material.opacity > 0.05) {
      atm.aurora.rotation.z = Math.sin(t * 0.2) * 0.08;
      atm.aurora.material.opacity = 0.16 + Math.sin(t * 0.9) * 0.08;
    }

    if (atm.planet && atm.planet.visible) {
      atm.planet.rotation.y += 0.004;
      atm.planet.position.y = 28 + Math.sin(t * 0.15) * 1.5;
    }

    if (atm.lights) {
      for (var li = 0; li < atm.lights.length; li++) {
        atm.lights[li].intensity = 0.55 + Math.sin(t * 2.1 + li) * 0.18;
      }
    }

    if (atm.stars) {
      atm.stars.rotation.z = t * 0.01;
      atm.stars.material.opacity = 0.55 + Math.sin(t * 1.4) * 0.2;
    }
  }

  function makePlatformGroup(type) {
    var tex = textures();
    var group = new THREE.Group();
    var deck, accent;

    if (type === 'spring') {
      deck = new THREE.Mesh(
        new THREE.CylinderGeometry(1.35, 1.45, 0.38, 16),
        matPhong({ map: tex.spring, color: 0x34d399, emissive: 0x065f46, shininess: 70 })
      );
      accent = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.1, 8, 16),
        matPhong({ color: 0xa7f3d0, emissive: 0x10b981, shininess: 100 })
      );
      accent.rotation.x = Math.PI / 2;
      accent.position.y = 0.28;
      group.add(accent);
      var coil = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.28, 0.55, 8),
        matPhong({ color: 0x6ee7b7, emissive: 0x047857, shininess: 80 })
      );
      coil.position.y = -0.35;
      group.add(coil);
    } else if (type === 'moving') {
      deck = new THREE.Mesh(
        new THREE.BoxGeometry(2.9, 0.28, 1.55),
        matPhong({ map: tex.neon, color: 0x22d3ee, emissive: 0x0e7490, shininess: 90 })
      );
      for (var r = -1; r <= 1; r += 2) {
        var rail = new THREE.Mesh(
          new THREE.BoxGeometry(3.2, 0.06, 0.08),
          matPhong({ map: tex.metal, color: 0xe0f2fe, emissive: 0x155e75, shininess: 100 })
        );
        rail.position.set(0, 0.2, r * 0.72);
        group.add(rail);
      }
      var glow = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.06, 1.2),
        new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.35 })
      );
      glow.position.y = 0.18;
      group.add(glow);
    } else if (type === 'fragile') {
      deck = new THREE.Mesh(
        new THREE.BoxGeometry(2.7, 0.32, 1.65),
        matPhong({ map: tex.fragile, color: 0xf87171, emissive: 0x7f1d1d, shininess: 35, flatShading: true })
      );
      var crack = new THREE.Mesh(
        new THREE.BoxGeometry(2.5, 0.04, 0.08),
        new THREE.MeshBasicMaterial({ color: 0x450a0a })
      );
      crack.position.y = 0.18;
      crack.rotation.y = 0.3;
      group.add(crack);
    } else if (type === 'ice') {
      deck = new THREE.Mesh(
        new THREE.BoxGeometry(2.85, 0.3, 1.7),
        matPhong({ map: tex.ice, color: 0xbae6fd, emissive: 0x0c4a6e, shininess: 120, transparent: true, opacity: 0.92 })
      );
      var sheen = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.05, 1.2),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28 })
      );
      sheen.position.y = 0.16;
      group.add(sheen);
    } else if (type === 'checkpoint') {
      deck = new THREE.Mesh(
        new THREE.CylinderGeometry(1.5, 1.55, 0.36, 6),
        matPhong({ map: tex.gold, color: 0xfbbf24, emissive: 0xb45309, shininess: 95 })
      );
      var beacon = new THREE.Mesh(
        new THREE.ConeGeometry(0.2, 0.55, 6),
        new THREE.MeshBasicMaterial({ color: 0xfde68a })
      );
      beacon.position.y = 0.55;
      group.add(beacon);
      var ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.05, 0.05, 6, 20),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.7 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.25;
      group.add(ring);
    } else {
      // system / default
      deck = new THREE.Mesh(
        new THREE.BoxGeometry(2.85, 0.38, 1.75),
        matPhong({ map: tex.metal, color: 0x38bdf8, emissive: 0x0c4a6e, shininess: 65 })
      );
      var lip = new THREE.Mesh(
        new THREE.BoxGeometry(2.95, 0.08, 1.85),
        matPhong({ map: tex.metal, color: 0x7dd3fc, emissive: 0x155e75, shininess: 80 })
      );
      lip.position.y = 0.2;
      group.add(lip);
      var boltL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 6), braceBolt());
      boltL.rotation.x = Math.PI / 2;
      boltL.position.set(-1.1, 0.05, 0.7);
      group.add(boltL);
      var boltR = boltL.clone();
      boltR.position.x = 1.1;
      group.add(boltR);
    }

    group.add(deck);
    group.userData.deck = deck;
    return group;

    function braceBolt() {
      return matPhong({ map: tex.metal, color: 0xcbd5e1, emissive: 0x1e293b, shininess: 90 });
    }
  }

  function buildPlayerRig() {
    var group = new THREE.Group();
    var suit = matPhong({ color: 0x3b82f6, emissive: 0x1e3a8a, shininess: 95 });
    var accent = matPhong({ color: 0x38bdf8, emissive: 0x0ea5e9, shininess: 110 });
    var dark = matPhong({ color: 0x0f172a, emissive: 0x020617, shininess: 40 });

    var torso = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.72, 0.62), suit);
    torso.position.y = 0.55;
    group.add(torso);

    var pack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.48, 0.22), dark);
    pack.position.set(0, 0.55, -0.4);
    group.add(pack);

    var nozzleL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.22, 8), accent);
    nozzleL.position.set(-0.16, 0.35, -0.52);
    nozzleL.rotation.x = Math.PI / 2;
    group.add(nozzleL);
    var nozzleR = nozzleL.clone();
    nozzleR.position.x = 0.16;
    group.add(nozzleR);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 16), suit);
    head.position.set(0, 1.12, 0);
    group.add(head);

    var visor = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85 })
    );
    visor.position.set(0, 1.1, 0.12);
    group.add(visor);

    var earL = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 5), accent);
    earL.position.set(-0.26, 1.42, 0);
    group.add(earL);
    var earR = earL.clone();
    earR.position.x = 0.26;
    group.add(earR);

    var bootL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.38), dark);
    bootL.position.set(-0.22, 0.12, 0.05);
    group.add(bootL);
    var bootR = bootL.clone();
    bootR.position.x = 0.22;
    group.add(bootR);

    var trail = new THREE.Points(
      new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(24), 3)),
      new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.12, transparent: true, opacity: 0.0, depth: THREE.AdditiveBlending, depthWrite: false })
    );
    trail.position.set(0, 0.2, -0.55);
    group.add(trail);
    group.userData.trail = trail;
    group.userData.nozzles = [nozzleL, nozzleR];

    return group;
  }

  function makePickupMesh(kind) {
    var tex = textures();
    if (kind === 'jetpack') {
      var g = new THREE.Group();
      var body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.34, 0.7, 8),
        matPhong({ color: 0xf97316, emissive: 0x9a3412, shininess: 110 })
      );
      g.add(body);
      var cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.28, 0.4, 8),
        matPhong({ color: 0xfdba74, emissive: 0xc2410c, shininess: 100 })
      );
      cone.position.y = -0.5;
      cone.rotation.x = Math.PI;
      g.add(cone);
      var flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.35, 6),
        new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.85 })
      );
      flame.position.y = -0.85;
      flame.rotation.x = Math.PI;
      g.add(flame);
      g.userData.flame = flame;
      return g;
    }
    var medal = new THREE.Group();
    var ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.1, 10, 20),
      matPhong({ map: tex.gold, color: 0xfacc15, emissive: 0x854d0e, shininess: 120 })
    );
    medal.add(ring);
    var gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    medal.add(gem);
    return medal;
  }

  function makeDroneMesh() {
    var g = new THREE.Group();
    var core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      matPhong({ color: 0xe879f9, emissive: 0x86198f, shininess: 110 })
    );
    g.add(core);
    var shell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.55, 0),
      matPhong({ color: 0xa21caf, emissive: 0x4a044e, shininess: 40, wireframe: true })
    );
    g.add(shell);
    var eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xfda4af })
    );
    eye.position.z = 0.38;
    g.add(eye);
    var ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.04, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0xf0abfc, transparent: true, opacity: 0.7 })
    );
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    g.userData.shell = shell;
    g.userData.ring = ring;
    return g;
  }

  function pulsePlatform(mesh, t) {
    if (!mesh || !mesh.userData) return;
    var type = mesh.userData.pmType;
    if (type === 'spring' && mesh.children) {
      for (var i = 0; i < mesh.children.length; i++) {
        var ch = mesh.children[i];
        if (ch.geometry && ch.geometry.type === 'TorusGeometry') {
          ch.scale.setScalar(1 + Math.sin(t * 6) * 0.08);
        }
      }
    } else if (type === 'moving') {
      mesh.rotation.y = Math.sin(t * 2) * 0.04;
    } else if (type === 'checkpoint') {
      mesh.rotation.y += 0.02;
    }
  }

  window.PMGraphics = {
    version: 1,
    textures: textures,
    getBiomeInfo: getBiomeInfo,
    biomeCatalog: biomeCatalog,
    buildAtmosphere: buildAtmosphere,
    applyBiome: applyBiome,
    tickAtmosphere: tickAtmosphere,
    makePlatformGroup: makePlatformGroup,
    buildPlayerRig: buildPlayerRig,
    makePickupMesh: makePickupMesh,
    makeDroneMesh: makeDroneMesh,
    pulsePlatform: pulsePlatform
  };
})();
