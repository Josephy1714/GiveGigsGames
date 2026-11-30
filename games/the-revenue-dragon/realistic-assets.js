// Procedural cinematic textures + material factory for The Revenue Dragon.
// Loads BEFORE game.js. Exposes window.RDReal.
(function () {
  'use strict';
  if (window.RDReal) return;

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
    var v = 0, a = 0.5, f = 1;
    for (var i = 0; i < (oct || 5); i++) {
      v += a * noise(x * f, y * f);
      a *= 0.5; f *= 2.03;
    }
    return v;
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
    return { texture: tex, canvas: c, ctx: ctx, size: size };
  }

  function makeRock() {
    return canvasTex(512, function (ctx, s) {
      var img = ctx.createImageData(s, s);
      var d = img.data;
      for (var y = 0; y < s; y++) {
        for (var x = 0; x < s; x++) {
          var n = fbm(x * 0.018, y * 0.018, 6);
          var crack = Math.pow(Math.abs(fbm(x * 0.05, y * 0.05, 3) - 0.5) * 2, 4);
          var basalt = 28 + n * 70;
          var r = basalt + crack * 18;
          var g = basalt * 0.55 + crack * 8;
          var b = basalt * 0.42;
          // Scoria flecks
          if (hash(x * 0.3, y * 0.3) > 0.97) { r += 40; g += 12; }
          var i = (y * s + x) * 4;
          d[i] = clamp(r, 0, 255) | 0;
          d[i + 1] = clamp(g, 0, 255) | 0;
          d[i + 2] = clamp(b, 0, 255) | 0;
          d[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    }, { repeatX: 4, repeatY: 4 });
  }

  function makeLava() {
    return canvasTex(512, function (ctx, s) {
      var img = ctx.createImageData(s, s);
      var d = img.data;
      for (var y = 0; y < s; y++) {
        for (var x = 0; x < s; x++) {
          var n = fbm(x * 0.022, y * 0.022, 5);
          var flow = fbm(x * 0.01 + n, y * 0.04, 4);
          var crust = Math.pow(1 - flow, 2.2);
          var hot = Math.pow(flow, 1.4);
          var r = 40 + crust * 35 + hot * 210;
          var g = 18 + crust * 12 + hot * 90;
          var b = 8 + hot * 18;
          var i = (y * s + x) * 4;
          d[i] = clamp(r, 0, 255) | 0;
          d[i + 1] = clamp(g, 0, 255) | 0;
          d[i + 2] = clamp(b, 0, 255) | 0;
          d[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    }, { repeatX: 2, repeatY: 3 });
  }

  function makeLavaEmissive() {
    return canvasTex(256, function (ctx, s) {
      var img = ctx.createImageData(s, s);
      var d = img.data;
      for (var y = 0; y < s; y++) {
        for (var x = 0; x < s; x++) {
          var flow = fbm(x * 0.04, y * 0.05, 4);
          var hot = Math.pow(flow, 1.6);
          var i = (y * s + x) * 4;
          d[i] = clamp(hot * 255, 0, 255) | 0;
          d[i + 1] = clamp(hot * 90, 0, 255) | 0;
          d[i + 2] = clamp(hot * 20, 0, 255) | 0;
          d[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    }, { repeatX: 2, repeatY: 3 });
  }

  function makeAshSky() {
    return canvasTex(512, function (ctx, s) {
      var g = ctx.createRadialGradient(s * 0.5, s * 0.72, s * 0.05, s * 0.5, s * 0.55, s * 0.7);
      g.addColorStop(0, '#ff6a1a');
      g.addColorStop(0.18, '#c2410c');
      g.addColorStop(0.4, '#4a1510');
      g.addColorStop(0.7, '#1a080c');
      g.addColorStop(1, '#070304');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
      // Ash particles
      for (var i = 0; i < 900; i++) {
        var x = Math.random() * s, y = Math.random() * s;
        var a = 0.04 + Math.random() * 0.12;
        ctx.fillStyle = 'rgba(180,160,140,' + a + ')';
        ctx.fillRect(x, y, 1 + Math.random() * 2, 1 + Math.random() * 2);
      }
      // Distant smoke bands
      for (var b = 0; b < 6; b++) {
        ctx.fillStyle = 'rgba(40,30,30,' + (0.08 + b * 0.02) + ')';
        ctx.beginPath();
        ctx.ellipse(s * (0.3 + b * 0.08), s * (0.35 + b * 0.04), s * 0.25, s * 0.04, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  function makeMetal() {
    return canvasTex(256, function (ctx, s) {
      var img = ctx.createImageData(s, s);
      var d = img.data;
      for (var y = 0; y < s; y++) {
        for (var x = 0; x < s; x++) {
          var n = fbm(x * 0.08, y * 0.08, 4);
          var brush = 140 + n * 70 + Math.sin(y * 0.4) * 8;
          var i = (y * s + x) * 4;
          d[i] = clamp(brush, 0, 255) | 0;
          d[i + 1] = clamp(brush * 0.92, 0, 255) | 0;
          d[i + 2] = clamp(brush * 0.95, 0, 255) | 0;
          d[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    }, { repeatX: 2, repeatY: 2 });
  }

  function makeScale() {
    return canvasTex(256, function (ctx, s) {
      var img = ctx.createImageData(s, s);
      var d = img.data;
      for (var y = 0; y < s; y++) {
        for (var x = 0; x < s; x++) {
          var sx = x / 14, sy = y / 10;
          var cell = (Math.sin(sx * Math.PI * 2) * Math.sin((sy + (Math.floor(sx) % 2) * 0.5) * Math.PI * 2));
          var n = fbm(x * 0.05, y * 0.05, 3);
          var v = 60 + n * 50 + Math.max(0, cell) * 40;
          var i = (y * s + x) * 4;
          d[i] = clamp(v * 1.1, 0, 255) | 0;
          d[i + 1] = clamp(v * 0.35, 0, 255) | 0;
          d[i + 2] = clamp(v * 0.25, 0, 255) | 0;
          d[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    }, { repeatX: 3, repeatY: 3 });
  }

  function makeGround() {
    return canvasTex(512, function (ctx, s) {
      var img = ctx.createImageData(s, s);
      var d = img.data;
      for (var y = 0; y < s; y++) {
        for (var x = 0; x < s; x++) {
          var n = fbm(x * 0.03, y * 0.03, 5);
          var grit = hash(x, y);
          var v = 22 + n * 48 + grit * 18;
          var i = (y * s + x) * 4;
          d[i] = clamp(v + 8, 0, 255) | 0;
          d[i + 1] = clamp(v * 0.5, 0, 255) | 0;
          d[i + 2] = clamp(v * 0.35, 0, 255) | 0;
          d[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    }, { repeatX: 6, repeatY: 10 });
  }

  var cache = null;
  function ensure() {
    if (cache || typeof THREE === 'undefined') return cache;
    cache = {
      rock: makeRock(),
      lava: makeLava(),
      lavaEmit: makeLavaEmissive(),
      sky: makeAshSky(),
      metal: makeMetal(),
      scale: makeScale(),
      ground: makeGround()
    };
    return cache;
  }

  var animated = [];

  window.RDReal = {
    ready: function () { return !!ensure(); },
    tex: function () { return ensure(); },
    rockMat: function (opts) {
      var t = ensure();
      opts = opts || {};
      return new THREE.MeshPhongMaterial({
        map: t.rock.texture,
        color: opts.color || 0xffffff,
        emissive: opts.emissive || 0x1a0806,
        emissiveIntensity: opts.ei || 0.35,
        shininess: opts.shininess || 12,
        bumpMap: t.rock.texture,
        bumpScale: opts.bump || 0.35,
        specular: 0x221110
      });
    },
    lavaMat: function (emissiveBoost) {
      var t = ensure();
      var m = new THREE.MeshPhongMaterial({
        map: t.lava.texture,
        emissiveMap: t.lavaEmit.texture,
        emissive: 0xff4500,
        emissiveIntensity: emissiveBoost || 1.4,
        shininess: 80,
        specular: 0xffaa66
      });
      animated.push({ map: t.lava.texture, emit: t.lavaEmit.texture, speed: 0.08 });
      return m;
    },
    groundMat: function () {
      var t = ensure();
      return new THREE.MeshPhongMaterial({
        map: t.ground.texture,
        emissive: 0x2a0c08,
        emissiveIntensity: 0.25,
        shininess: 8,
        bumpMap: t.ground.texture,
        bumpScale: 0.25,
        specular: 0x110808
      });
    },
    metalMat: function (color, emissive) {
      var t = ensure();
      return new THREE.MeshPhongMaterial({
        map: t.metal.texture,
        color: color || 0xe8eef5,
        emissive: emissive || 0x1e293b,
        emissiveIntensity: 0.45,
        shininess: 120,
        specular: 0xaaccff,
        bumpMap: t.metal.texture,
        bumpScale: 0.08
      });
    },
    scaleMat: function (color, emissive) {
      var t = ensure();
      return new THREE.MeshPhongMaterial({
        map: t.scale.texture,
        color: color || 0xffffff,
        emissive: emissive || 0x3b0a0a,
        emissiveIntensity: 0.55,
        shininess: 70,
        specular: 0x664422,
        bumpMap: t.scale.texture,
        bumpScale: 0.4
      });
    },
    skyMat: function () {
      var t = ensure();
      return new THREE.MeshBasicMaterial({ map: t.sky.texture, side: THREE.BackSide });
    },
    displaceSphere: function (radius, detail, rough) {
      var geo = new THREE.SphereGeometry(radius, detail || 28, detail || 20);
      var pos = geo.attributes.position;
      for (var i = 0; i < pos.count; i++) {
        var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        var n = fbm(x * 2.2 + 3, y * 2.2, 4);
        var s = 1 + (n - 0.5) * (rough || 0.22);
        pos.setXYZ(i, x * s, y * s, z * s);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      return geo;
    },
    jaggedRock: function (w, h, d, segs) {
      var geo = new THREE.BoxGeometry(w, h, d, segs || 3, segs || 4, segs || 3);
      var pos = geo.attributes.position;
      for (var i = 0; i < pos.count; i++) {
        var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        var n = fbm(x * 1.4 + y * 0.7, z * 1.4, 3);
        pos.setXYZ(
          i,
          x + (n - 0.5) * w * 0.12,
          y + (hash(i, 2) - 0.5) * h * 0.04,
          z + (n - 0.45) * d * 0.12
        );
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      return geo;
    },
    tick: function (dt) {
      for (var i = 0; i < animated.length; i++) {
        var a = animated[i];
        if (a.map) a.map.offset.y = (a.map.offset.y + dt * a.speed) % 1;
        if (a.emit) a.emit.offset.y = (a.emit.offset.y + dt * a.speed * 1.15) % 1;
      }
    }
  };
})();
