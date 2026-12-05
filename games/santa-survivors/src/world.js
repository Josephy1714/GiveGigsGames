import {
  MeshBuilder,
  StandardMaterial,
  Color3,
  Color4,
  Vector3,
  HemisphericLight,
  DirectionalLight,
  GlowLayer,
  TransformNode,
  DynamicTexture,
  SpotLight,
} from '../vendor/babylon.js';

function mat(scene, name, hex, emissive = null, opts = {}) {
  const m = new StandardMaterial(name, scene);
  m.diffuseColor = Color3.FromHexString(hex);
  m.specularColor = opts.specular || new Color3(0.12, 0.12, 0.12);
  m.specularPower = opts.power || 32;
  if (emissive) m.emissiveColor = Color3.FromHexString(emissive).scale(opts.emissiveScale ?? 0.45);
  if (opts.alpha != null) m.alpha = opts.alpha;
  return m;
}

function snowTexture(scene) {
  const tex = new DynamicTexture('snowTex', { width: 512, height: 512 }, scene, false);
  const ctx = tex.getContext();
  ctx.fillStyle = '#d5e4f2';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1100; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1 + Math.random() * 3.5;
    ctx.fillStyle = Math.random() > 0.5 ? '#eef6ff' : '#b7cce0';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  tex.update();
  return tex;
}

function rockTexture(scene) {
  const tex = new DynamicTexture('rockTex', { width: 256, height: 256 }, scene, false);
  const ctx = tex.getContext();
  ctx.fillStyle = '#5a6470';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? '#6a7480' : '#4a5460';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 18, 3 + Math.random() * 14);
  }
  tex.update();
  return tex;
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Megabonk-style Christmas arena: sculpted heightfield + connected
 * walkways, ramps, bridges, and ridge climbs (not floating props on a flat plane).
 */
export function createWorld(scene) {
  const MAP = 180;
  const HALF = MAP / 2;

  const clear = Color3.FromHexString('#050d16');
  scene.clearColor = new Color4(clear.r, clear.g, clear.b, 1);
  scene.fogMode = 2;
  scene.fogColor = Color3.FromHexString('#0e2236');
  scene.fogDensity = 0.007;
  scene.ambientColor = Color3.FromHexString('#182838');

  const hemi = new HemisphericLight('hemi', new Vector3(0.2, 1, 0.15), scene);
  hemi.intensity = 0.55;
  hemi.diffuse = Color3.FromHexString('#cfe0f5');
  hemi.groundColor = Color3.FromHexString('#152838');

  const moon = new DirectionalLight('moon', new Vector3(0.4, -0.9, -0.35), scene);
  moon.position = new Vector3(-60, 90, 50);
  moon.intensity = 1.25;
  moon.diffuse = Color3.FromHexString('#dce9ff');

  const rim = new DirectionalLight('rim', new Vector3(-0.55, -0.25, 0.55), scene);
  rim.intensity = 0.4;
  rim.diffuse = Color3.FromHexString('#e63946');

  const warmFill = new DirectionalLight('warm', new Vector3(0.25, -0.45, 0.65), scene);
  warmFill.intensity = 0.32;
  warmFill.diffuse = Color3.FromHexString('#f0d060');

  const glow = new GlowLayer('glow', scene, { mainTextureRatio: 0.45, blurKernelSize: 28 });
  glow.intensity = 0.8;

  const decks = [];

  function addDeck(x, z, width, depth, y, yaw = 0, slope = 0) {
    decks.push({ x, z, width, depth, y, sin: Math.sin(yaw), cos: Math.cos(yaw), slope });
  }

  function deckHeight(x, z, fromY) {
    let best = -Infinity;
    for (const d of decks) {
      const dx = x - d.x;
      const dz = z - d.z;
      const across = dx * d.cos - dz * d.sin;
      const along = dx * d.sin + dz * d.cos;
      if (Math.abs(across) > d.width / 2 || Math.abs(along) > d.depth / 2) continue;
      if (d.radius && dx * dx + dz * dz > d.radius * d.radius) continue;
      const y = d.y + d.slope * along;
      if (fromY + 0.4 >= y && y > best) best = y;
    }
    return best;
  }

  /**
   * Coherent North Pole arena heightfield.
   * Spawn sits in a shallow bowl; four biomes rise around it with climbable slopes.
   */
  function terrainProfile(x, z) {
    const r = Math.hypot(x, z);

    // Rolling alpine base — strong enough to read as hills from spawn
    let h =
      3.5 +
      Math.sin(x * 0.06) * Math.cos(z * 0.055) * 5.5 +
      Math.sin(x * 0.13 + 1.1) * Math.cos(z * 0.11) * 3.4 +
      Math.sin((x + z) * 0.045) * 2.8 +
      Math.sin(x * 0.3) * Math.sin(z * 0.26) * 1.4;

    // Central plaza bowl — small flat pad, rises quickly outside ~10m
    const plaza = smoothstep(18, 5, r);
    h = h * (1 - plaza * 0.78) + 1.6 * plaza;
    h += Math.sin(x * 0.4) * Math.cos(z * 0.4) * 0.45 * plaza;
    // Near-spawn ramps so the first camera shot shows elevation
    h += smoothstep(8, 20, r) * smoothstep(36, 20, r) * 3.2;

    // NE ridge — long climbable spine toward alpine peak
    const neRidge = Math.exp(-(((x - 38) / 28) ** 2) - (((z - 34) / 22) ** 2));
    h += neRidge * 16;
    // ridge crest line
    const crest = Math.exp(-((x - z - 4) ** 2) / 180) * smoothstep(12, 55, (x + z) * 0.5);
    h += crest * 7;

    // SW mesa — stepped shelf you can slide up from the south
    const sw = Math.hypot(x + 42, z + 28);
    if (sw < 36) {
      const shelf = 14 * smoothstep(36, 10, sw);
      const step = Math.floor(clamp((14 - sw) / 5, 0, 3)) * 2.8;
      h = Math.max(h, 3 + shelf * 0.55 + step);
    }

    // NW gorge — deep cut with sloped walls (slide routes)
    const gx = x + 18;
    const gz = z - 40;
    const gorgeAlong = Math.abs(gx * 0.55 + gz * 0.45);
    const gorgeAcross = Math.abs(-gx * 0.45 + gz * 0.55);
    if (gorgeAlong < 40 && gorgeAcross < 16) {
      const depth = (16 - gorgeAcross) * 0.85 * smoothstep(40, 8, gorgeAlong);
      h -= depth;
    }

    // SE workshop terraces — stepped plateaus rising southeast
    if (x > 8 && z < -5 && x < 75 && z > -75) {
      const u = (x - 8) / 14;
      const terrace = Math.floor(clamp(u, 0, 5));
      const local = 3.5 + terrace * 3.6 + Math.sin(z * 0.15) * 0.7;
      const edge = smoothstep(0, 1.2, u - terrace);
      h = Math.max(h, local + edge * 1.5);
    }

    // North spiral hill (supports spiral climb)
    const northHill = Math.hypot(x + 4, z - 26);
    h += Math.max(0, 12 - northHill * 0.7) * 0.85;

    // Outer mountain ring / arena wall (capped so the silhouette stays readable)
    if (r > 58) h += smoothstep(58, 78, r) * 14;
    if (r > 72) h += smoothstep(72, 88, r) * 10;

    // Landmark peaks
    h += Math.max(0, 11 - Math.hypot(x - 52, z + 48)) * 1.35;
    h += Math.max(0, 9 - Math.hypot(x + 58, z - 12)) * 1.15;
    h += Math.max(0, 10 - Math.hypot(x - 8, z + 58)) * 1.2;

    return clamp(h, 0.15, 42);
  }

  function heightAt(x, z, fromY = 999) {
    const ground = terrainHeight(x, z);
    const deck = deckHeight(x, z, fromY);
    return Math.max(ground, deck === -Infinity ? ground : deck);
  }

  // ---- Displaced snow ground (must be updatable or verts won't stick) ----
  const SUBS = 144;
  function terrainHeight(x, z) {
    return ground.getHeightAtCoordinates(x, z);
  }

  const ground = MeshBuilder.CreateGround(
    'snow',
    { width: MAP, height: MAP, subdivisions: SUBS, updatable: true },
    scene,
  );
  const gMat = new StandardMaterial('snowMat', scene);
  gMat.diffuseTexture = snowTexture(scene);
  gMat.diffuseTexture.uScale = 14;
  gMat.diffuseTexture.vScale = 14;
  gMat.diffuseColor = Color3.FromHexString('#e2eef8');
  gMat.specularColor = new Color3(0.45, 0.5, 0.6);
  gMat.specularPower = 64;
  gMat.emissiveColor = new Color3(0.03, 0.05, 0.08);
  ground.material = gMat;
  ground.isPickable = false;
  ground.receiveShadows = true;
  ground.alwaysSelectAsActiveMesh = true;

  {
    const kind = 'position';
    let pos = ground.getVerticesData(kind);
    if (!pos) pos = ground.getVerticesData('positions');
    if (pos && pos.length >= 9) {
      let minY = Infinity;
      let maxY = -Infinity;
      for (let i = 0; i < pos.length; i += 3) {
        const y = terrainProfile(pos[i], pos[i + 2]);
        pos[i + 1] = y;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
      // Prefer setVerticesData so the GPU buffer is fully replaced
      if (typeof ground.setVerticesData === 'function') {
        ground.setVerticesData(kind, pos, true);
      } else {
        ground.updateVerticesData(kind, pos, true);
      }
      ground.createNormals(true);
      ground.refreshBoundingInfo();
      ground.computeWorldMatrix(true);
      ground.updateCoordinateHeights();
      // Expose for diagnostics
      ground.metadata = { terrainMinY: minY, terrainMaxY: maxY, vertCount: pos.length / 3 };
    }
  }

  const props = new TransformNode('props', scene);
  const rockMat = new StandardMaterial('rockMat', scene);
  rockMat.diffuseTexture = rockTexture(scene);
  rockMat.diffuseColor = Color3.FromHexString('#6a7380');
  rockMat.specularColor = new Color3(0.15, 0.15, 0.18);
  const iceMat = mat(scene, 'ice', '#9fd0ef', '#c5e8ff', {
    specular: new Color3(0.85, 0.95, 1),
    power: 140,
    emissiveScale: 0.3,
  });
  const woodMat = mat(scene, 'wood', '#6b3f22');
  const treeTrunk = mat(scene, 'trunk', '#4a3018');
  const treeLeafA = mat(scene, 'leafA', '#1a5c32', '#246b3c');
  const treeLeafB = mat(scene, 'leafB', '#0f4a28', '#1f6b3a');
  const presentMats = [
    mat(scene, 'presR', '#c41e3a', '#e63946'),
    mat(scene, 'presG', '#1f6b3a', '#2a8f4e'),
    mat(scene, 'presB', '#2a5a9e', '#3a7bd5'),
  ];
  const ribbonMat = mat(scene, 'ribbon', '#f0d060', '#ffe08a', { emissiveScale: 0.55 });
  const lampMat = mat(scene, 'lamp', '#f0d060', '#ffe8a0', { emissiveScale: 0.9 });
  const twinkles = [];

  function tree(x, z, scale = 1) {
    const y = terrainHeight(x, z);
    const root = new TransformNode('tree', scene);
    root.parent = props;
    root.position = new Vector3(x, y, z);
    root.scaling.setAll(scale);
    const trunk = MeshBuilder.CreateCylinder('t', { height: 1.35, diameter: 0.38, tessellation: 6 }, scene);
    trunk.position.y = 0.65;
    trunk.material = treeTrunk;
    trunk.parent = root;
    trunk.isPickable = false;
    for (let i = 0; i < 4; i++) {
      const cone = MeshBuilder.CreateCylinder(`c${i}`, {
        diameterTop: 0.04,
        diameterBottom: 1.85 - i * 0.32,
        height: 1.05,
        tessellation: 8,
      }, scene);
      cone.position.y = 1.15 + i * 0.62;
      cone.material = i % 2 === 0 ? treeLeafA : treeLeafB;
      cone.parent = root;
      cone.isPickable = false;
    }
    const star = MeshBuilder.CreateSphere('star', { diameter: 0.26, segments: 5 }, scene);
    star.position.y = 3.55;
    star.material = ribbonMat;
    star.parent = root;
    star.isPickable = false;
    twinkles.push(star);
  }

  function present(x, z) {
    const y = terrainHeight(x, z);
    const box = MeshBuilder.CreateBox('p', { width: 0.7, height: 0.55, depth: 0.7 }, scene);
    box.position = new Vector3(x, y + 0.28, z);
    box.rotation.y = Math.random() * Math.PI;
    box.material = presentMats[Math.floor(Math.random() * presentMats.length)];
    box.parent = props;
    box.isPickable = false;
  }

  /** Walkable snow deck flush with (or slightly above) a target height */
  function platform(cx, cz, w, d, topY, opts = {}) {
    const thick = opts.thick || 0.65;
    const mesh = MeshBuilder.CreateBox('plat', { width: w, height: thick, depth: d }, scene);
    mesh.position = new Vector3(cx, topY - thick / 2, cz);
    mesh.rotation.y = opts.yaw ?? 0;
    mesh.material = opts.rock ? rockMat : woodMat;
    mesh.parent = props;
    mesh.isPickable = false;
    const snow = MeshBuilder.CreateBox('psnow', { width: w * 0.97, height: 0.14, depth: d * 0.97 }, scene);
    snow.position = new Vector3(cx, topY + 0.04, cz);
    snow.rotation.y = mesh.rotation.y;
    snow.material = gMat;
    snow.parent = props;
    snow.isPickable = false;
    if (!opts.noLights) {
      for (const corner of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
        const bulb = MeshBuilder.CreateSphere('pb', { diameter: 0.2, segments: 5 }, scene);
        bulb.position = new Vector3(
          cx + corner[0] * (w / 2 - 0.25),
          topY + 0.22,
          cz + corner[1] * (d / 2 - 0.25),
        );
        bulb.material = ribbonMat;
        bulb.parent = props;
        bulb.isPickable = false;
        twinkles.push(bulb);
      }
    }
    addDeck(cx, cz, w, d, topY, mesh.rotation.y);
    addDeck(cx, cz, w * 0.97, d * 0.97, topY + 0.11, mesh.rotation.y);
    return topY + 0.11;
  }

  /** Rock mesa sitting on terrain — height is absolute top Y */
  function mesa(cx, cz, w, d, topY) {
    topY = Math.max(topY, terrainHeight(cx, cz) + 0.65);
    const groundY = Math.min(topY - 1.2, ...[-1, 0, 1].flatMap(ix =>
      [-1, 0, 1].map(iz => terrainHeight(cx + ix * w / 2, cz + iz * d / 2)))) - 0.5;
    const h = topY - groundY;
    const mesh = MeshBuilder.CreateBox('mesa', { width: w, height: h, depth: d }, scene);
    mesh.position = new Vector3(cx, groundY + h / 2, cz);
    mesh.material = rockMat;
    mesh.parent = props;
    mesh.isPickable = false;
    const cap = MeshBuilder.CreateBox('mcap', { width: w * 0.98, height: 0.28, depth: d * 0.98 }, scene);
    cap.position = new Vector3(cx, topY + 0.05, cz);
    cap.material = gMat;
    cap.parent = props;
    cap.isPickable = false;
    addDeck(cx, cz, w, d, topY);
    addDeck(cx, cz, w * 0.98, d * 0.98, topY + 0.19);
    return topY + 0.19;
  }

  /** Stepped ramp aligned along the route between its landings. */
  function ramp(x0, z0, x1, z1, y0, y1, width = 4.2, steps = 8) {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const yaw = Math.atan2(dx, dz);
    const span = Math.hypot(dx, dz) / steps + 0.2;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      platform(x0 + dx * t, z0 + dz * t, width, span, y0 + (y1 - y0) * t, {
        noLights: true, rock: true, thick: 0.5, yaw,
      });
    }
  }

  /** Bridge joining both landing heights with one continuous walkable surface. */
  function bridge(x0, z0, x1, z1, width = 3.4) {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const sin = dx / len;
    const cos = dz / len;
    const yaw = Math.atan2(dx, dz);
    const y0 = heightAt(x0, z0) + 0.04;
    const y1 = heightAt(x1, z1) + 0.04;
    const my = (y0 + y1) / 2;
    const slope = (y1 - y0) / len;
    const pitch = Math.atan(slope);
    const mesh = MeshBuilder.CreateBox('bridge', { width, height: 0.4, depth: Math.hypot(len, y1 - y0) }, scene);
    const mx = (x0 + x1) / 2;
    const mz = (z0 + z1) / 2;
    mesh.position.set(mx + sin * Math.sin(pitch) * 0.2, my - Math.cos(pitch) * 0.2, mz + cos * Math.sin(pitch) * 0.2);
    mesh.rotation.set(-pitch, yaw, 0);
    mesh.material = woodMat;
    mesh.parent = props;
    mesh.isPickable = false;
    addDeck(mx, mz, width, len, my, yaw, slope);

    for (let i = 0; i <= 5; i++) {
      const t = 0.03 + 0.94 * i / 5;
      for (const side of [-1, 1]) {
        const post = MeshBuilder.CreateCylinder('post', { height: 1.05, diameter: 0.12, tessellation: 5 }, scene);
        post.position.set(
          x0 + dx * t + cos * side * width * 0.42,
          y0 + (y1 - y0) * t + 0.5,
          z0 + dz * t - sin * side * width * 0.42,
        );
        post.material = woodMat;
        post.parent = props;
        post.isPickable = false;
      }
    }
  }

  function lampPost(x, z) {
    const y = terrainHeight(x, z);
    const pole = MeshBuilder.CreateCylinder('lp', { height: 3.2, diameter: 0.12, tessellation: 6 }, scene);
    pole.position = new Vector3(x, y + 1.6, z);
    pole.material = mat(scene, `lpole${x}${z}`, '#2a211c');
    pole.parent = props;
    pole.isPickable = false;
    const bulb = MeshBuilder.CreateSphere('bulb', { diameter: 0.42, segments: 7 }, scene);
    bulb.position = new Vector3(x, y + 3.3, z);
    bulb.material = lampMat;
    bulb.parent = props;
    bulb.isPickable = false;
    twinkles.push(bulb);
    const spot = new SpotLight(`lamp${x}_${z}`, new Vector3(x, y + 3.2, z), new Vector3(0, -1, 0), Math.PI / 2.5, 8, scene);
    spot.diffuse = Color3.FromHexString('#ffe0a0');
    spot.intensity = 0.5;
    spot.range = 16;
  }

  // ========== LEVEL LAYOUT (connected routes) ==========

  // Spawn plaza pad + candy cane monument
  const plazaTop = 2.1;
  mesa(0, 0, 14, 14, plazaTop);
  const monument = new TransformNode('monument', scene);
  monument.position.y = plazaTop + 0.25;
  for (let i = 0; i < 14; i++) {
    const seg = MeshBuilder.CreateCylinder(`ms${i}`, { height: 0.55, diameter: 0.75, tessellation: 12 }, scene);
    seg.position.y = 0.3 + i * 0.52;
    seg.material = i % 2 === 0
      ? mat(scene, `msR${i}`, '#e63946', '#ff5566', { emissiveScale: 0.5 })
      : mat(scene, `msW${i}`, '#f7f4ef', '#ffffff', { emissiveScale: 0.25 });
    seg.parent = monument;
    seg.isPickable = false;
  }
  const hook = MeshBuilder.CreateTorus('mhook', { diameter: 2.3, thickness: 0.55, tessellation: 20 }, scene);
  hook.position.set(0.75, 7.4, 0);
  hook.rotation.z = Math.PI / 2;
  hook.material = mat(scene, 'mhook', '#e63946', '#ff5566', { emissiveScale: 0.55 });
  hook.parent = monument;
  const baseRing = MeshBuilder.CreateTorus('bring', { diameter: 7, thickness: 0.18, tessellation: 32 }, scene);
  baseRing.position.y = plazaTop + 0.4;
  baseRing.rotation.x = Math.PI / 2;
  baseRing.material = ribbonMat;

  // Plaza lookout towers — ramps from plaza, not floating orphans
  const towerA = mesa(0, 16, 8, 8, 8.5);
  ramp(0, 8, 0, 13.5, plazaTop, towerA - 0.2, 3.6, 7);
  platform(0, 16, 6, 6, towerA + 0.15);

  const towerB = mesa(16, 0, 7, 7, 10.5);
  ramp(8, 0, 13.5, 0, plazaTop, towerB - 0.2, 3.6, 8);
  platform(16, 0, 5, 5, towerB + 0.15);

  const towerC = mesa(-14, -10, 7, 7, 6.8);
  ramp(-7, -5, -11.5, -8, plazaTop, towerC - 0.2, 3.4, 6);
  platform(-14, -10, 5, 5, towerC + 0.15);

  // Jump-chain across plaza (low, reachable from plaza pad)
  platform(7, 7, 3.8, 3.8, 4.2);
  platform(-7, 5, 3.5, 3.5, 5.4);
  platform(6, -9, 3.8, 3.5, 4.8);
  platform(-5, -15, 3.6, 3.6, 5.8);
  ramp(0, -8, 0, -14, plazaTop, 5.2, 3.2, 5);

  // NE ridge climb — platforms follow rising terrain + bridges
  {
    const chain = [
      [18, 16],
      [26, 22],
      [34, 30],
      [42, 38],
      [50, 44],
      [44, 52],
    ];
    let prev = null;
    for (let i = 0; i < chain.length; i++) {
      const [cx, cz] = chain[i];
      const th = terrainHeight(cx, cz);
      const top = th + 1.1 + i * 0.35;
      platform(cx, cz, 5.2 - i * 0.15, 4.8, top, { rock: i % 2 === 0 });
      if (prev) {
        bridge(prev[0], prev[1], cx, cz, 2.8);
        // ground ramp assist under the first two hops
        if (i <= 2) ramp(prev[0], prev[1], cx, cz, prev[2], top, 3.2, 5);
      }
      prev = [cx, cz, top];
    }
  }

  // SW mesa complex — climbable shelves
  {
    const m1 = mesa(-40, -26, 16, 14, 11);
    ramp(-28, -18, -34, -22, terrainHeight(-28, -18) + 0.2, m1, 4.5, 8);
    platform(-40, -26, 9, 8, m1 + 0.2);
    const m2 = mesa(-52, -18, 11, 10, 16.5);
    ramp(-44, -24, -49, -20, m1, m2, 3.8, 7);
    platform(-52, -18, 6, 6, m2 + 0.2);
  }

  // NW gorge — bridges across the cut + ledge decks on walls
  {
    const left = [-32, 36];
    const right = [-8, 48];
    const yL = terrainHeight(left[0], left[1]) + 0.6;
    const yR = terrainHeight(right[0], right[1]) + 0.6;
    platform(left[0], left[1], 5, 5, yL + 1.2, { rock: true });
    platform(right[0], right[1], 5, 5, yR + 1.2, { rock: true });
    bridge(left[0], left[1], right[0], right[1], 3.5);
    bridge(-38, 46, -16, 56, 3);
    // Slide shelf into gorge floor
    ramp(-22, 32, -20, 42, terrainHeight(-22, 32), Math.max(0.6, terrainHeight(-20, 42) + 0.3), 4, 7);
  }

  // Ice lake on gorge floor
  {
    const lx = -18;
    const lz = 42;
    const ly = terrainHeight(lx, lz) + 0.12;
    const lake = MeshBuilder.CreateCylinder('lake', { diameter: 18, height: 0.18, tessellation: 24 }, scene);
    lake.position = new Vector3(lx, ly, lz);
    lake.material = iceMat;
    lake.parent = props;
    lake.isPickable = false;
    addDeck(lx, lz, 18, 18, ly + 0.09);
    decks.at(-1).radius = 9 * Math.cos(Math.PI / 24);
  }

  // SE factory terraces — mesas + connecting ramps along the stepped land
  {
    const t1 = mesa(26, -26, 12, 11, 9.5);
    ramp(16, -18, 22, -23, terrainHeight(16, -18) + 0.2, t1, 4.2, 7);
    platform(26, -26, 8, 7, t1 + 0.15);
    const t2 = mesa(40, -36, 11, 10, 13.8);
    ramp(30, -30, 36, -34, t1, t2, 4, 7);
    platform(40, -36, 7, 6, t2 + 0.15);
    const t3 = mesa(54, -46, 10, 10, 18);
    ramp(44, -40, 50, -44, t2, t3, 3.8, 7);
    platform(54, -46, 6, 6, t3 + 0.15);
  }

  // North spiral climb — steps rise with the hill
  for (let i = 0; i < 9; i++) {
    const a = i * 0.85;
    const rr = 5.2;
    const cx = Math.cos(a) * rr - 4;
    const cz = Math.sin(a) * rr + 26;
    const top = terrainHeight(cx, cz) + 1.2 + i * 1.15;
    platform(cx, cz, 3.4, 3.4, top, { noLights: i > 0 && i < 8 });
    if (i > 0) {
      const pa = (i - 1) * 0.85;
      const px = Math.cos(pa) * rr - 4;
      const pz = Math.sin(pa) * rr + 26;
      const py = terrainHeight(px, pz) + 1.2 + (i - 1) * 1.15;
      ramp(px, pz, cx, cz, py, top, 2.6, 3);
    }
  }

  // Forest / presents / lamps on walkable slopes
  for (let i = 0; i < 100; i++) {
    const a = Math.random() * Math.PI * 2;
    const rr = 10 + Math.random() * 68;
    const x = Math.cos(a) * rr;
    const z = Math.sin(a) * rr;
    if (Math.hypot(x, z) < 12) continue;
    const h0 = terrainHeight(x, z);
    const h1 = terrainHeight(x + 1.4, z);
    if (Math.abs(h1 - h0) > 2.4) continue;
    tree(x, z, 0.65 + Math.random() * 0.75);
  }
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * Math.PI * 2;
    const rr = 8 + Math.random() * 55;
    const x = Math.cos(a) * rr;
    const z = Math.sin(a) * rr;
    if (Math.hypot(x, z) < 9) continue;
    present(x, z);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    lampPost(Math.cos(a) * 16, Math.sin(a) * 16);
  }
  // Path lanterns toward major biomes
  for (const [x, z] of [[22, 18], [34, 30], [46, 40], [-30, -20], [-42, -26], [28, -24], [42, -36], [-24, 34], [-4, 26]]) {
    lampPost(x, z);
  }
  // Extra gifts on climb routes
  for (const [x, z] of [[20, 16], [28, 24], [36, 32], [48, 42], [-36, -22], [-48, -16], [30, -28], [48, -42]]) {
    present(x, z);
    present(x + 1.5, z - 1.2);
  }

  // North Star + aurora
  const northStar = MeshBuilder.CreateSphere('northStar', { diameter: 1.5, segments: 8 }, scene);
  northStar.position = new Vector3(0, 52, -50);
  northStar.material = mat(scene, 'northStar', '#fff6d0', '#ffe08a', { emissiveScale: 1 });
  twinkles.push(northStar);

  const auroras = [];
  for (let i = 0; i < 3; i++) {
    const ribbon = MeshBuilder.CreateBox(`aurora${i}`, { width: 90, height: 0.18, depth: 10 }, scene);
    ribbon.position = new Vector3((i - 1) * 22, 32 + i * 4, -12 + i * 10);
    ribbon.material = mat(scene, `auroraM${i}`, i === 1 ? '#3ecf7a' : '#6ecbff', i === 1 ? '#5cf2a0' : '#9fd3ff', {
      alpha: 0.2,
      emissiveScale: 0.8,
    });
    ribbon.isPickable = false;
    auroras.push({ mesh: ribbon, phase: i * 2 });
  }

  const flake = MeshBuilder.CreateBox('flake', { size: 0.1 }, scene);
  flake.material = mat(scene, 'flake', '#ffffff', '#ffffff', { emissiveScale: 0.6 });
  flake.isVisible = false;
  const flakes = [];
  for (let i = 0; i < 260; i++) {
    const f = flake.createInstance(`fl${i}`);
    f.position = new Vector3((Math.random() - 0.5) * MAP, 10 + Math.random() * 36, (Math.random() - 0.5) * MAP);
    f.scaling.setAll(0.5 + Math.random());
    flakes.push({ mesh: f, vy: 1.2 + Math.random() * 2.8, drift: Math.random() * Math.PI * 2, spin: Math.random() });
  }

  let t = 0;
  function updateSnow(dt, focus) {
    t += dt;
    for (const f of flakes) {
      f.drift += dt;
      f.mesh.position.y -= f.vy * dt;
      f.mesh.position.x += Math.sin(f.drift) * 0.85 * dt;
      f.mesh.rotation.y += dt * (1 + f.spin);
      const floor = heightAt(f.mesh.position.x, f.mesh.position.z, f.mesh.position.y);
      if (f.mesh.position.y < floor + 0.15) {
        f.mesh.position.x = focus.x + (Math.random() - 0.5) * 55;
        f.mesh.position.z = focus.z + (Math.random() - 0.5) * 55;
        f.mesh.position.y = focus.y + 16 + Math.random() * 14;
      }
    }
    baseRing.rotation.y += dt * 0.35;
    monument.rotation.y += dt * 0.04;
    for (const a of auroras) {
      a.mesh.position.y = 32 + Math.sin(t * 0.4 + a.phase) * 2;
      a.mesh.material.alpha = 0.12 + Math.sin(t * 0.7 + a.phase) * 0.08;
    }
    for (let i = 0; i < twinkles.length; i++) {
      const pulse = 0.7 + Math.sin(t * 3 + i) * 0.3;
      twinkles[i].scaling.setAll(0.92 + pulse * 0.12);
    }
  }

  function sampleHeight(x, z, fromY = 40) {
    return heightAt(
      clamp(x, -HALF + 1, HALF - 1),
      clamp(z, -HALF + 1, HALF - 1),
      fromY,
    );
  }

  return {
    heightAt: sampleHeight,
    updateSnow,
    ground,
    bound: HALF - 4,
    mapSize: MAP,
  };
}
