// GraveGain 3dD — Hyper-Density World Pass
// Instanced street furniture, avenue canopy, facade micro-detail, district micro-POIs.
// Designed for Babylon.js instancing + spatial chunk registration (no new materials).

export function applyHyperDensity(api) {
  const {
    scene, BABYLON, M, addBox, addCyl, addSphere, addSurfaceBox, addAABBCollider,
    ROADS, CIRCLES, DISTRICTS, BUILDING_ZONES, LANDMARKS,
    getPotomacCenterZ, getPotomacHalfWidth, getDistrictAt,
    rand, isWaterAt, isPointInAnyCircle, registerChunkMesh,
    towers = [], animated = []
  } = api;

  function collideBox(x, y, z, w, h, d, meta = {}) {
    if (addAABBCollider) addAABBCollider(x, y, z, w, h, d, meta);
  }

  const stats = {
    streetProps: 0, trees: 0, facades: 0, microPois: 0, alleys: 0, waterfront: 0
  };

  function onRoad(px, pz, margin) {
    for (const r of ROADS) {
      const dx = r.x2 - r.x1;
      const dz = r.z2 - r.z1;
      const len2 = dx * dx + dz * dz;
      if (len2 < 1) continue;
      const t = Math.max(0, Math.min(1, ((px - r.x1) * dx + (pz - r.z1) * dz) / len2));
      const dist = Math.hypot(px - (r.x1 + dx * t), pz - (r.z1 + dz * t));
      if (dist <= r.width * 0.5 + margin) return true;
    }
    return false;
  }

  function clearSpot(x, z, pad = 2.5) {
    if (isPointInAnyCircle(x, z, pad + 2)) return false;
    const water = isWaterAt(x, z);
    if (water && water.inWater) return false;
    const potZ = getPotomacCenterZ(x);
    const potHW = getPotomacHalfWidth(x);
    if (Math.abs(z - potZ) < potHW + 4) return false;
    return true;
  }

  // Shared instanced sources (one mesh per prop family × material)
  const src = {};
  function boxSrc(name, mat) {
    if (src[name]) return src[name];
    const m = BABYLON.MeshBuilder.CreateBox('hd-' + name, { size: 1 }, scene);
    m.material = mat;
    m.isVisible = false;
    m.isPickable = false;
    m.freezeWorldMatrix();
    src[name] = m;
    return m;
  }
  function cylSrc(name, mat, tess = 8) {
    if (src[name]) return src[name];
    const m = BABYLON.MeshBuilder.CreateCylinder('hd-' + name, {
      diameter: 1, height: 1, tessellation: tess
    }, scene);
    m.material = mat;
    m.isVisible = false;
    m.isPickable = false;
    m.freezeWorldMatrix();
    src[name] = m;
    return m;
  }
  function sphSrc(name, mat) {
    if (src[name]) return src[name];
    const m = BABYLON.MeshBuilder.CreateSphere('hd-' + name, { diameter: 1, segments: 6 }, scene);
    m.material = mat;
    m.isVisible = false;
    m.isPickable = false;
    m.freezeWorldMatrix();
    src[name] = m;
    return m;
  }

  function inst(source, x, y, z, sx, sy, sz, rotY = 0) {
    const m = source.createInstance(source.name + '-i' + stats.streetProps);
    m.position.set(x, y, z);
    m.scaling.set(sx, sy, sz);
    if (rotY) m.rotation.y = rotY;
    m.isPickable = false;
    m.freezeWorldMatrix();
    registerChunkMesh?.(m, x, z);
    stats.streetProps++;
    return m;
  }

  const hydrant = cylSrc('hydrant', M.neonOrange, 8);
  const hydrantCap = boxSrc('hydrant-cap', M.steel);
  const trash = boxSrc('trash', M.steel);
  const trashLid = boxSrc('trash-lid', M.neonCyan);
  const mailbox = boxSrc('mailbox', M.neonCyan);
  const utility = boxSrc('utility', M.concrete);
  const meter = cylSrc('meter', M.steel, 6);
  const meterHead = boxSrc('meter-head', M.neonGold);
  const bikeRack = boxSrc('bike', M.steel);
  const planterBox = boxSrc('planter', M.marbleDark);
  const planterLeaf = sphSrc('planter-leaf', M.foliage);
  const newsstand = boxSrc('news', M.glassDark);
  const newsGlow = boxSrc('news-glow', M.holoBlue);
  const metroTotem = boxSrc('metro', M.steel);
  const metroGlow = boxSrc('metro-glow', M.neonCyan);
  const vendorCart = boxSrc('vendor', M.marble);
  const vendorAwning = boxSrc('vendor-awn', M.neonPink);
  const bollard = cylSrc('bollard', M.steel, 6);
  const bollardLite = boxSrc('bollard-lite', M.neonCyan);
  const wayfind = boxSrc('wayfind', M.holoBlue);
  const wayfindPole = cylSrc('wayfind-pole', M.steel, 6);
  const graffiti = boxSrc('graffiti', M.neonPurple);
  const fireEsc = boxSrc('fireesc', M.steel);
  const balcony = boxSrc('balcony', M.concrete);
  const door = boxSrc('door', M.glassDark);
  const doorFrame = boxSrc('doorframe', M.neonGold);
  const wallAc = boxSrc('wallac', M.steel);
  const shopSign = boxSrc('shopsign', M.holoBlue);
  const shopSignNeon = boxSrc('shopsign-n', M.neonPink);
  const hedge = boxSrc('hedge', M.foliage);
  const trunk = cylSrc('trunk', M.trunk, 6);
  const canopy = sphSrc('canopy', M.foliage);
  const blossomCanopy = sphSrc('blossom', M.blossom);
  const crate = boxSrc('crate', M.concrete);
  const cone = cylSrc('cone', M.neonOrange, 6);
  const scaffold = boxSrc('scaffold', M.steel);
  const buoy = sphSrc('buoy', M.neonOrange);
  const reed = boxSrc('reed', M.foliage);
  const fence = boxSrc('fence', M.steel);

  // ---- 1. Street furniture densified along every road curb ----
  const neonAccents = [M.neonCyan, M.neonGold, M.neonPink, M.neonPurple, M.neonOrange, M.neonGreen];
  for (const r of ROADS) {
    const dx = r.x2 - r.x1;
    const dz = r.z2 - r.z1;
    const len = Math.hypot(dx, dz);
    if (len < 20) continue;
    const ux = dx / len;
    const uz = dz / len;
    const px = uz;
    const pz = -ux;
    const rotY = Math.atan2(dx, dz);
    const curb = r.width * 0.5 + 2.1;
    const step = r.type === 'avenue' ? 11 : r.type === 'diagonal' ? 13 : 12;
    const count = Math.floor(len / step);

    for (let i = 1; i < count; i++) {
      const t = i / count;
      const cx = r.x1 + dx * t;
      const cz = r.z1 + dz * t;
      if (isPointInAnyCircle(cx, cz, 8)) continue;
      const side = (i % 2 === 0) ? 1 : -1;
      const sx = cx + px * side * curb;
      const sz = cz + pz * side * curb;
      if (!clearSpot(sx, sz, 1.6)) continue;

      const roll = rand();
      const district = getDistrictAt(sx, sz);
      const biome = district?.biome || '';

      if (roll < 0.14) {
        // Fire hydrant
        inst(hydrant, sx, 0.45, sz, 0.38, 0.9, 0.38);
        inst(hydrantCap, sx, 0.95, sz, 0.48, 0.18, 0.28, rotY);
        collideBox(sx, 0.45, sz, 0.38, 0.9, 0.38, { kind: 'hydrant', vaultable: true });
      } else if (roll < 0.28) {
        // Trash / recycling
        inst(trash, sx, 0.55, sz, 0.7, 1.1, 0.7, rotY);
        inst(trashLid, sx, 1.12, sz, 0.78, 0.08, 0.78, rotY);
        collideBox(sx, 0.55, sz, 0.7, 1.1, 0.7, { kind: 'trash', vaultable: true });
      } else if (roll < 0.38) {
        // Mail / parcel locker
        inst(mailbox, sx, 0.7, sz, 0.55, 1.35, 0.45, rotY);
        collideBox(sx, 0.7, sz, 0.55, 1.35, 0.45, { kind: 'mailbox', vaultable: true });
      } else if (roll < 0.48) {
        // Utility / signal box
        inst(utility, sx, 0.65, sz, 0.9, 1.3, 0.55, rotY);
        collideBox(sx, 0.65, sz, 0.9, 1.3, 0.55, { kind: 'utility', vaultable: true });
      } else if (roll < 0.58) {
        // Parking meter / charge post
        inst(meter, sx, 0.55, sz, 0.18, 1.1, 0.18);
        inst(meterHead, sx, 1.15, sz, 0.32, 0.28, 0.22, rotY);
        collideBox(sx, 0.55, sz, 0.28, 1.1, 0.28, { kind: 'meter', vaultable: true });
      } else if (roll < 0.68) {
        // Bike rack
        for (let b = -1; b <= 1; b++) {
          const bx = sx + ux * b * 0.55;
          const bz = sz + uz * b * 0.55;
          inst(bikeRack, bx, 0.45, bz, 0.12, 0.9, 0.55, rotY);
        }
        collideBox(sx, 0.45, sz, 1.4, 0.9, 0.55, { kind: 'bikerack', vaultable: true });
      } else if (roll < 0.80) {
        // Planter
        inst(planterBox, sx, 0.4, sz, 1.6, 0.8, 1.0, rotY);
        inst(planterLeaf, sx, 1.05, sz, 1.4, 0.9, 0.9);
        collideBox(sx, 0.4, sz, 1.6, 0.8, 1.0, { kind: 'planter', vaultable: true });
      } else if (roll < 0.88) {
        // News / ad kiosk
        inst(newsstand, sx, 1.1, sz, 1.4, 2.0, 0.55, rotY);
        inst(newsGlow, sx, 1.35, sz + pz * side * 0.32, 1.2, 1.4, 0.08, rotY);
        collideBox(sx, 1.1, sz, 1.4, 2.0, 0.55, { kind: 'newsstand', vaultable: true });
      } else if (roll < 0.94 && (biome === 'neon_arcology' || biome === 'magrail_hub')) {
        // Metro wayfinding totem
        inst(metroTotem, sx, 1.6, sz, 0.45, 3.2, 0.45, rotY);
        inst(metroGlow, sx, 3.3, sz, 0.7, 0.35, 0.7);
        collideBox(sx, 1.6, sz, 0.45, 3.2, 0.45, { kind: 'metro_totem', vaultable: false });
      } else {
        // Wayfinding holo plaque
        inst(wayfindPole, sx, 1.1, sz, 0.14, 2.2, 0.14);
        inst(wayfind, sx, 2.35, sz, 1.1, 0.85, 0.08, rotY);
      }

      // Occasional hedge strip along arcology / canal sidewalks
      if (i % 5 === 0 && (biome === 'neon_arcology' || biome === 'canal_quarter' || biome === 'eco_mall')) {
        const hx = sx + px * side * 1.4;
        const hz = sz + pz * side * 1.4;
        if (clearSpot(hx, hz, 1.2)) {
          inst(hedge, hx, 0.55, hz, 2.4, 1.1, 0.55, rotY);
        }
      }
    }
  }

  // ---- 2. Avenue tree canopy (L'Enfant boulevards) ----
  for (const r of ROADS) {
    if (r.type !== 'avenue' && r.id !== 'm_st' && r.id !== 'const_ave' && r.id !== 'indep_ave') continue;
    const dx = r.x2 - r.x1;
    const dz = r.z2 - r.z1;
    const len = Math.hypot(dx, dz);
    const ux = dx / len;
    const uz = dz / len;
    const px = uz;
    const pz = -ux;
    const treeStep = 28;
    const count = Math.floor(len / treeStep);
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const cx = r.x1 + dx * t;
      const cz = r.z1 + dz * t;
      if (isPointInAnyCircle(cx, cz, 10)) continue;
      for (const side of [-1, 1]) {
        if ((i + (side > 0 ? 0 : 1)) % 2 !== 0) continue;
        const tx = cx + px * side * (r.width * 0.5 + 3.4);
        const tz = cz + pz * side * (r.width * 0.5 + 3.4);
        if (!clearSpot(tx, tz, 2.5)) continue;
        if (onRoad(tx, tz, 1.5)) continue;
        const district = getDistrictAt(tx, tz);
        const blossom = district?.biome === 'blossom_biodome' || district?.biome === 'canal_quarter' || rand() < 0.18;
        inst(trunk, tx, 2.1, tz, 0.48, 4.2, 0.48);
        collideBox(tx, 2.1, tz, 0.55, 4.2, 0.55, { kind: 'tree', vaultable: false });
        const leaf = blossom ? blossomCanopy : canopy;
        inst(leaf, tx, 5.3, tz, 4.6 + rand() * 1.2, 3.6 + rand(), 4.6 + rand() * 1.2);
        stats.trees++;
      }
    }
  }

  // Mall & circle lawn hedges / benches densification
  for (const c of CIRCLES) {
    if (c.id === 'lincoln_circle') continue;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const bx = c.x + Math.cos(a) * (c.innerR + 3.5);
      const bz = c.z + Math.sin(a) * (c.innerR + 3.5);
      addBox(M.steel, bx, 0.4, bz, 2.4, 0.8, 0.7, -a, true, { kind: 'bench', vaultable: true });
      inst(bollard, c.x + Math.cos(a) * (c.outerR - 1.2), 0.5, c.z + Math.sin(a) * (c.outerR - 1.2), 0.3, 1.0, 0.3);
      inst(bollardLite, c.x + Math.cos(a) * (c.outerR - 1.2), 1.05, c.z + Math.sin(a) * (c.outerR - 1.2), 0.24, 0.12, 0.24);
    }
  }

  // ---- 3. Facade micro-detail on procedural towers ----
  for (const tw of towers) {
    const cosY = Math.cos(tw.rotY || 0);
    const sinY = Math.sin(tw.rotY || 0);
    const toW = (lx, lz) => [tw.bx + lx * cosY + lz * sinY, tw.bz - lx * sinY + lz * cosY];

    // Ground-floor doorway + neon sign
    {
      const [dx, dz] = toW(0, tw.bd * 0.5 + 0.2);
      inst(doorFrame, dx, 1.5, dz, Math.min(2.4, tw.bw * 0.35), 3.0, 0.18, tw.rotY);
      inst(door, dx, 1.45, dz, Math.min(2.0, tw.bw * 0.28), 2.7, 0.12, tw.rotY);
      const accent = neonAccents[Math.floor(rand() * neonAccents.length)];
      const signSrc = accent === M.neonPink ? shopSignNeon : shopSign;
      const [sx, sz] = toW(0, tw.bd * 0.5 + 0.35);
      inst(signSrc, sx, 3.8, sz, Math.min(4.5, tw.bw * 0.55), 0.7, 0.1, tw.rotY);
      stats.facades++;
    }

    // Balconies / fire escapes on mid floors
    const floors = Math.max(1, Math.floor((tw.bh - 8) / 7));
    for (let f = 1; f <= Math.min(floors, 5); f++) {
      if (rand() > 0.55) continue;
      const fy = 5 + f * 6.5;
      const side = rand() > 0.5 ? 1 : -1;
      if (tw.style === 'georgetown' || tw.style === 'federal') {
        const [bx, bz] = toW(side * (tw.bw * 0.25), tw.bd * 0.5 + 0.55);
        inst(balcony, bx, fy, bz, 2.2, 0.18, 1.1, tw.rotY);
        inst(fence, bx, fy + 0.55, bz, 2.2, 0.9, 0.1, tw.rotY);
      } else {
        const [fx, fz] = toW(tw.bw * 0.5 + 0.35, side * tw.bd * 0.2);
        inst(fireEsc, fx, fy, fz, 0.9, 0.12, 1.6, tw.rotY + Math.PI * 0.5);
        inst(wallAc, fx, fy + 1.2, fz, 0.7, 0.55, 0.55, tw.rotY);
      }
      stats.facades++;
    }

    // Wall graffiti / holo sticker near ground (urban districts)
    if ((tw.style === 'skyscraper' || tw.style === 'tech' || tw.style === 'industrial') && rand() < 0.4) {
      const [gx, gz] = toW((rand() - 0.5) * tw.bw * 0.6, tw.bd * 0.5 + 0.12);
      inst(graffiti, gx, 1.8 + rand(), gz, 1.6 + rand(), 1.0 + rand() * 0.6, 0.06, tw.rotY);
    }
  }

  // ---- 4. District micro-POIs (food carts, construction, metro plazas) ----
  const poiSeeds = [];
  for (const zone of BUILDING_ZONES) {
    const cx = (zone.x0 + zone.x1) * 0.5;
    const cz = (zone.z0 + zone.z1) * 0.5;
    poiSeeds.push({ x: zone.x0 + 6, z: zone.z0 + 6, kind: 'cart' });
    poiSeeds.push({ x: zone.x1 - 6, z: zone.z1 - 6, kind: 'metro' });
    if (zone.style === 'industrial' || zone.biome === 'orbital_industrial') {
      poiSeeds.push({ x: cx, z: cz + (zone.z1 - zone.z0) * 0.35, kind: 'construction' });
    }
    if (zone.style === 'georgetown' || zone.style === 'federal') {
      poiSeeds.push({ x: cx, z: zone.z0 + 4, kind: 'plaza' });
    }
  }
  // Landmark plaza rings
  for (const lm of LANDMARKS) {
    poiSeeds.push({ x: lm.x + 18, z: lm.z + 12, kind: 'cart' });
    poiSeeds.push({ x: lm.x - 16, z: lm.z - 10, kind: 'wayfind' });
  }

  for (const poi of poiSeeds) {
    if (!clearSpot(poi.x, poi.z, 3) || onRoad(poi.x, poi.z, 4)) continue;
    if (poi.kind === 'cart') {
      inst(vendorCart, poi.x, 0.7, poi.z, 2.2, 1.4, 1.4);
      inst(vendorAwning, poi.x, 1.7, poi.z, 2.6, 0.15, 1.6);
      collideBox(poi.x, 0.7, poi.z, 2.2, 1.4, 1.4, { kind: 'vendor', vaultable: true });
      stats.microPois++;
    } else if (poi.kind === 'metro') {
      addBox(M.steel, poi.x, 0.15, poi.z, 6.5, 0.3, 4.5, 0, false);
      addSurfaceBox(poi.x, 0.15, poi.z, 6.5, 0.3, 4.5, 0, { kind: 'metro_plaza' });
      inst(metroTotem, poi.x - 2.2, 1.5, poi.z, 0.5, 3.0, 0.5);
      inst(metroGlow, poi.x - 2.2, 3.1, poi.z, 0.8, 0.3, 0.8);
      addBox(M.neonCyan, poi.x + 1.5, 0.05, poi.z, 2.2, 0.08, 1.6);
      stats.microPois++;
    } else if (poi.kind === 'construction') {
      for (let c = 0; c < 3; c++) {
        const ox = poi.x + (c - 1) * 2.2;
        inst(crate, ox, 0.7, poi.z, 1.6, 1.4, 1.6);
        collideBox(ox, 0.7, poi.z, 1.6, 1.4, 1.6, { kind: 'crate', vaultable: true });
      }
      for (let c = 0; c < 4; c++) {
        const a = (c / 4) * Math.PI * 2;
        inst(cone, poi.x + Math.cos(a) * 5, 0.45, poi.z + Math.sin(a) * 5, 0.4, 0.9, 0.4);
      }
      inst(scaffold, poi.x, 3.5, poi.z + 4, 8, 7, 0.4);
      stats.microPois++;
    } else if (poi.kind === 'plaza') {
      addBox(M.marbleDark, poi.x, 0.08, poi.z, 10, 0.16, 8);
      addSurfaceBox(poi.x, 0.08, poi.z, 10, 0.16, 8, 0, { kind: 'pocket_plaza' });
      for (const o of [-2.5, 2.5]) {
        inst(bikeRack, poi.x + o, 0.4, poi.z + 2.5, 2.2, 0.8, 0.65);
        collideBox(poi.x + o, 0.4, poi.z + 2.5, 2.2, 0.8, 0.65, { kind: 'bench', vaultable: true });
      }
      inst(planterBox, poi.x, 0.4, poi.z - 2.2, 2.0, 0.8, 1.2);
      inst(planterLeaf, poi.x, 1.05, poi.z - 2.2, 1.6, 1.0, 1.0);
      collideBox(poi.x, 0.4, poi.z - 2.2, 2.0, 0.8, 1.2, { kind: 'planter', vaultable: true });
      stats.microPois++;
    } else if (poi.kind === 'wayfind') {
      inst(wayfindPole, poi.x, 1.2, poi.z, 0.16, 2.4, 0.16);
      inst(wayfind, poi.x, 2.5, poi.z, 1.4, 1.0, 0.1);
      stats.microPois++;
    }
  }

  // ---- 5. Alley / courtyard clutter between zone towers ----
  for (const zone of BUILDING_ZONES) {
    const zW = zone.x1 - zone.x0;
    const zD = zone.z1 - zone.z0;
    for (let k = 0; k < 3; k++) {
      const ax = zone.x0 + zW * (0.2 + rand() * 0.6);
      const az = zone.z0 + zD * (0.2 + rand() * 0.6);
      if (!clearSpot(ax, az, 2) || onRoad(ax, az, 5)) continue;
      const roll = rand();
      if (roll < 0.4) {
        inst(crate, ax, 0.55, az, 1.2, 1.1, 1.2, rand() * Math.PI);
        collideBox(ax, 0.55, az, 1.2, 1.1, 1.2, { kind: 'crate', vaultable: true });
      } else if (roll < 0.7) {
        inst(trash, ax, 0.5, az, 0.65, 1.0, 0.65);
        collideBox(ax, 0.5, az, 0.65, 1.0, 0.65, { kind: 'trash', vaultable: true });
      } else {
        inst(utility, ax, 0.6, az, 0.8, 1.2, 0.5);
        collideBox(ax, 0.6, az, 0.8, 1.2, 0.5, { kind: 'utility', vaultable: true });
      }
      stats.alleys++;
    }
  }

  // ---- 6. Waterfront densification (reeds, buoys, extra piers, railings) ----
  for (let x = -880; x <= 880; x += 48) {
    const cz = getPotomacCenterZ(x);
    const hw = getPotomacHalfWidth(x);
    // North bank reeds / benches
    const nz = cz + hw + 3.5;
    if (!onRoad(x, nz, 4) && !isPointInAnyCircle(x, nz, 6)) {
      if (rand() < 0.55) {
        inst(reed, x, 0.7, nz, 0.35, 1.4, 0.35);
        inst(reed, x + 1.2, 0.55, nz + 0.6, 0.3, 1.1, 0.3);
      }
      if (rand() < 0.25) {
        inst(bikeRack, x, 0.4, nz + 1.5, 2.4, 0.8, 0.65);
        collideBox(x, 0.4, nz + 1.5, 2.4, 0.8, 0.65, { kind: 'bench', vaultable: true });
      }
      stats.waterfront++;
    }
    // Mid-river buoys
    if (rand() < 0.35) {
      const bz = cz + (rand() - 0.5) * hw * 0.6;
      inst(buoy, x, 0.55, bz, 0.9, 0.9, 0.9);
      stats.waterfront++;
    }
  }

  // Extra Georgetown canal planters & lamps
  for (let x = -880; x <= -520; x += 22) {
    for (const side of [-1, 1]) {
      const z = 264 + side * 14;
      if (onRoad(x, z, 3)) continue;
      if (rand() < 0.5) {
        inst(planterBox, x, 0.4, z, 1.8, 0.8, 1.0);
        inst(planterLeaf, x, 1.0, z, 1.5, 0.9, 0.9);
        collideBox(x, 0.4, z, 1.8, 0.8, 1.0, { kind: 'planter', vaultable: true });
      } else {
        inst(bollard, x, 0.5, z, 0.28, 1.0, 0.28);
        inst(bollardLite, x, 1.05, z, 0.22, 0.12, 0.22);
      }
      stats.waterfront++;
    }
  }

  // Tidal basin petal rings (static pink spheres as grounded blossom drifts)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = 40 + (i % 5) * 8;
    const tx = -184 + Math.cos(a) * r;
    const tz = -312 + Math.sin(a) * r;
    if (onRoad(tx, tz, 3)) continue;
    inst(blossomCanopy, tx, 0.35 + (i % 3) * 0.08, tz, 1.2, 0.35, 1.2);
  }

  // Reflecting pool edge lanterns densified
  for (let x = -420; x <= -120; x += 28) {
    for (const z of [-28, 28]) {
      inst(wayfindPole, x, 1.4, z, 0.12, 2.8, 0.12);
      inst(bollardLite, x, 2.85, z, 0.35, 0.2, 0.35);
    }
  }

  // District accent strips on empty ground near district centers (visual identity)
  for (const d of DISTRICTS) {
    if (d.id === 'potomac') continue;
    const cx = (d.x0 + d.x1) * 0.5;
    const cz = (d.z0 + d.z1) * 0.5;
    if (!clearSpot(cx, cz, 8) || onRoad(cx, cz, 10)) continue;
    // Skip if a landmark already owns the center
    let nearLandmark = false;
    for (const lm of LANDMARKS) {
      if (Math.hypot(lm.x - cx, lm.z - cz) < 40) { nearLandmark = true; break; }
    }
    if (nearLandmark) continue;
    addBox(M.concrete, cx, 0.06, cz, 14, 0.12, 14);
    addSurfaceBox(cx, 0.06, cz, 14, 0.12, 14, 0, { kind: 'district_plaza' });
    const accent = neonAccents[Math.abs(d.id.length) % neonAccents.length];
    addBox(accent, cx, 0.2, cz, 12, 0.08, 0.4);
    addBox(accent, cx, 0.2, cz, 0.4, 0.08, 12);
    inst(wayfindPole, cx + 5, 1.3, cz + 5, 0.16, 2.6, 0.16);
    inst(wayfind, cx + 5, 2.7, cz + 5, 1.3, 0.9, 0.1);
    stats.microPois++;
  }

  // Ambient drifting blossom / pollen wisps near tidal & mall (lightweight animated)
  const wisps = [];
  for (let i = 0; i < 18; i++) {
    const m = blossomCanopy.createInstance('hd-wisp-' + i);
    m.isPickable = false;
    const base = i < 10
      ? { x: -184 + (rand() - 0.5) * 120, z: -312 + (rand() - 0.5) * 80 }
      : { x: (rand() - 0.5) * 200, z: (rand() - 0.5) * 80 };
    m.position.set(base.x, 2 + rand() * 6, base.z);
    m.scaling.set(0.6, 0.35, 0.6);
    wisps.push({ mesh: m, base, phase: rand() * 10, amp: 4 + rand() * 8 });
  }
  animated.push((t) => {
    for (const w of wisps) {
      w.mesh.position.x = w.base.x + Math.sin(t * 0.35 + w.phase) * w.amp;
      w.mesh.position.z = w.base.z + Math.cos(t * 0.28 + w.phase * 0.7) * w.amp * 0.6;
      w.mesh.position.y = 2.2 + Math.sin(t * 0.9 + w.phase) * 1.4;
    }
  });

  const densDev = (typeof window !== 'undefined' && window.location &&
    /localhost|127\.0\.0\.1/.test(window.location.hostname || ''));
  if (densDev) {
    console.log('[hyper-density]', stats);
  }

  return stats;
}
