// Full architectural settlements for all 7 warded MoonRock towns:
// Three Roads (capital), Iron Hearth, Grovewatch, Ember Post, Mire Hollow, Northgate, Southridge.
// Every building and prop stays clear of town centers (waystone landings) and all 17 NPC coordinates.

export function buildTowns(scene, palette, helpers) {
  const { CreateBox, CreateCylinder, CreateSphere, CreateTorus } = helpers.MeshBuilder;
  const { place, heightAt, towns, npcs } = helpers;
  const {
    road, slate, leaves, bark, amber, crystal, spore, bone, mireWater,
    emberGlow, darkHollow, boundary, boundaryPost
  } = palette;

  // Instanced ward boundary rings around every town's exact safety radius.
  const wardPostProto = place(CreateCylinder('Ward post proto', { height: .9, diameter: .24, tessellation: 6 }, scene), boundaryPost, 0, -120, 0);
  const wardLightProto = place(CreateSphere('Ward light proto', { diameter: .28, segments: 6 }, scene), boundary, 0, -120, 0);
  const crateProto = place(CreateBox('Town crate proto', { width: .85, height: .85, depth: .85 }, scene), bark, 0, -120, 0);
  const barrelProto = place(CreateCylinder('Town barrel proto', { diameter: .65, height: .95, tessellation: 8 }, scene), road, 0, -120, 0);

  for (const town of towns) {
    const count = Math.max(16, Math.ceil((Math.PI * 2 * town.radius) / 4.5));
    for (let i = 0; i < count; i++) {
      const angle = i * Math.PI * 2 / count;
      const x = town.x + town.radius * Math.sin(angle);
      const z = town.z + town.radius * Math.cos(angle);
      const y = heightAt(x, z);
      place(wardPostProto.createInstance('Ward post'), boundaryPost, x, y + .45, z);
      place(wardLightProto.createInstance('Ward light'), boundary, x, y + .96, z);
    }
  }

  function clearForStruct(x, z, clearance = 3.2) {
    for (const town of towns) {
      if (Math.hypot(x - town.x, z - town.z) < clearance) return false;
    }
    for (const npc of npcs) {
      if (Math.hypot(x - npc.x, z - npc.z) < clearance) return false;
    }
    return true;
  }

  function placeLodge(name, x, z, radius, wallH, wallMat, roofMat, facingYaw = 0, glowMat = amber) {
    if (!clearForStruct(x, z, radius * .65 + 2.2)) return;
    const y = heightAt(x, z);
    place(CreateCylinder(name + ' base', { diameter: radius * 2.1, height: .35, tessellation: 8 }, scene), road, x, y + .17, z);
    place(CreateCylinder(name + ' wall', { diameter: radius * 1.9, height: wallH, tessellation: 8 }, scene), wallMat, x, y + .35 + wallH / 2, z);
    place(CreateCylinder(name + ' roof', { diameterBottom: radius * 2.25, diameterTop: .35, height: wallH * .68, tessellation: 8 }, scene), roofMat, x, y + .35 + wallH + wallH * .34, z);
    const doorX = x + Math.sin(facingYaw) * (radius * .92);
    const doorZ = z + Math.cos(facingYaw) * (radius * .92);
    const door = place(CreateBox(name + ' door', { width: 1.15, height: 1.95, depth: .22 }, scene), darkHollow, doorX, y + 1.1, doorZ);
    door.rotation.y = facingYaw;
    const lantern = place(CreateSphere(name + ' lantern', { diameter: .32, segments: 6 }, scene), glowMat,
      x + Math.sin(facingYaw) * (radius * 1.04), y + 2.25, z + Math.cos(facingYaw) * (radius * 1.04));
    void lantern;
  }

  function placeGate(name, x, z, yaw, span, height, pillarMat, lintelMat, glowMat) {
    const y = heightAt(x, z);
    const nx = Math.cos(yaw);
    const nz = -Math.sin(yaw);
    for (const side of [-1, 1]) {
      const px = x + nx * (span * .5) * side;
      const pz = z + nz * (span * .5) * side;
      place(CreateBox(name + ' pier', { width: 1.2, height, depth: 1.2 }, scene), pillarMat, px, y + height * .5, pz).rotation.y = yaw;
      place(CreateSphere(name + ' torch', { diameter: .4, segments: 6 }, scene), glowMat, px, y + height + .35, pz);
    }
    const lintel = place(CreateBox(name + ' lintel', { width: span + 2.2, height: .85, depth: 1.35 }, scene), lintelMat, x, y + height + .15, z);
    lintel.rotation.y = yaw;
  }

  function placeWaystone(name, x, z) {
    const y = heightAt(x, z);
    place(CreateCylinder(name + ' plinth', { diameter: 1.9, height: .25, tessellation: 6 }, scene), slate, x, y + .12, z);
    place(CreateCylinder(name + ' waystone', { diameterTop: .22, diameterBottom: .7, height: 2.3, tessellation: 5 }, scene), crystal, x, y + 1.35, z);
  }

  function placeStall(name, x, z, yaw = 0, awningMat = amber) {
    if (!clearForStruct(x, z, 2.2)) return;
    const y = heightAt(x, z);
    const table = place(CreateBox(name + ' table', { width: 2.1, height: .85, depth: 1.1 }, scene), road, x, y + .42, z);
    table.rotation.y = yaw;
    const roof = place(CreateBox(name + ' awning', { width: 2.35, height: .14, depth: 1.35 }, scene), awningMat, x, y + 2.05, z);
    roof.rotation.y = yaw;
    for (const s of [-.95, .95]) {
      const px = x + Math.cos(yaw) * s;
      const pz = z - Math.sin(yaw) * s;
      place(CreateCylinder(name + ' pole', { diameter: .12, height: 2, tessellation: 6 }, scene), bark, px, y + 1, pz);
    }
  }

  // ---- 1. THREE ROADS (Capital Hub: 0, -2, r=40) ----
  {
    const hub = towns[0];
    const cy = heightAt(hub.x, hub.z);
    // Central cobblestone plaza ring (keep center 0,-2 completely walkable!)
    place(CreateCylinder('Three Roads plaza', { diameter: 22, height: .14, tessellation: 24 }, scene), road, hub.x, cy + .04, hub.z);
    place(CreateTorus('Three Roads inner ring', { diameter: 12, thickness: .24, tessellation: 32 }, scene), slate, hub.x, cy + .12, hub.z).rotation.x = Math.PI / 2;
    placeWaystone('Three Roads', 4.6, 2.6);

    // 8 Perimeter Lodges forming an outer boulevard ring inside the 40m ward.
    const lodges = [
      [-18, 22, 2.9, 3.2, slate, bark, Math.PI * .78],
      [18, 22, 2.9, 3.2, slate, bark, -Math.PI * .78],
      [-27, 8, 2.7, 3.0, bark, leaves, Math.PI * .52],
      [27, 8, 2.7, 3.0, slate, bark, -Math.PI * .52],
      [-28, -14, 2.8, 3.1, slate, bark, Math.PI * .38],
      [28, -14, 2.8, 3.1, bark, leaves, -Math.PI * .38],
      [-16, -29, 2.8, 3.1, slate, bark, Math.PI * .15],
      [16, -29, 2.8, 3.1, slate, bark, -Math.PI * .15]
    ];
    lodges.forEach(([lx, lz, r, h, w, rf, yaw], idx) => placeLodge('Three Roads lodge ' + idx, lx, lz, r, h, w, rf, yaw));

    // Bram's Open-Air Forge Pavilion (near Bram at 14, 12 -> place forge at 19, 13)
    {
      const fx = 19.5;
      const fz = 13.5;
      const fy = heightAt(fx, fz);
      place(CreateCylinder('Bram forge pad', { diameter: 5.2, height: .2, tessellation: 8 }, scene), slate, fx, fy + .1, fz);
      place(CreateCylinder('Bram hearth', { diameterTop: .9, diameterBottom: 1.5, height: 2.2, tessellation: 6 }, scene), slate, fx + 1.1, fy + 1.1, fz + 1.1);
      place(CreateSphere('Bram embers', { diameter: .9, segments: 6 }, scene), emberGlow, fx + 1.1, fy + 1.4, fz + .6);
      place(CreateBox('Bram anvil', { width: .9, height: .65, depth: .48 }, scene), darkHollow, fx - .8, fy + .42, fz - .3);
    }

    // Grak's Mount Corral (near Grak at -10, -24 -> corral at -16, -20)
    {
      const cx = -18;
      const cz = -19;
      const cyCorral = heightAt(cx, cz);
      for (const [dx, dz, len, rot] of [[0, -3.5, 7, 0], [0, 3.5, 7, 0], [-3.5, 0, 7, Math.PI / 2], [3.5, 1.8, 3.4, Math.PI / 2]]) {
        place(CreateBox('Corral fence', { width: len, height: .9, depth: .18 }, scene), bark, cx + dx, cyCorral + .5, cz + dz).rotation.y = rot;
      }
      place(CreateBox('Water trough', { width: 1.9, height: .55, depth: .75 }, scene), mireWater, cx - 1.4, cyCorral + .32, cz + 1.4);
    }

    // Market Stalls & Supply Crates (clear of Yarrow -18,10 / Nix 12,-22 / Fen -24,-6 / Hob 24,-6)
    const stalls = [
      [-10, 14, .4, amber], [-11, 6, .2, spore], [9, 6, -.3, amber],
      [9, -12, -.5, crystal], [-9, -12, .5, amber], [11, 20, -.2, spore]
    ];
    stalls.forEach(([sx, sz, yaw, aw], idx) => {
      placeStall('Market stall ' + idx, sx, sz, yaw, aw);
      if (clearForStruct(sx + 1.6, sz + .6, 1.5)) {
        const y = heightAt(sx + 1.6, sz + .6);
        place(crateProto.createInstance('Crate'), bark, sx + 1.6, y + .42, sz + .6).rotation.y = idx * .5;
        place(barrelProto.createInstance('Barrel'), road, sx + 1.7, y + .47, sz - .5);
      }
    });

    // 4 Cardinal Ward Gates opening onto the 4 Great Roads
    placeGate('North gate', 0, 36.5, 0, 8.5, 5.2, slate, bark, amber);
    placeGate('South gate', 0, -40, 0, 8.5, 5.0, slate, bark, bone);
    placeGate('West gate', -38.5, -2, Math.PI / 2, 7.5, 4.8, slate, bark, amber);
    placeGate('East gate', 38.5, -2, Math.PI / 2, 7.5, 4.8, bark, bark, spore);
  }

  // ---- 2. IRON HEARTH (Dwarven Bastion: -330, -160, r=25) ----
  {
    const ih = towns[1];
    const y = heightAt(ih.x, ih.z);
    place(CreateCylinder('Iron Hearth plaza', { diameter: 20, height: .16, tessellation: 12 }, scene), slate, ih.x, y + .06, ih.z);
    placeWaystone('Iron Hearth', ih.x + 4.5, ih.z + 4.5);
    // Domed forge hall north-west of plaza (clear of Dora -330,-152 & Korv -322,-158)
    placeLodge('Iron Hearth Great Forge', ih.x - 11, ih.z + 9, 3.6, 3.8, slate, amber, -.6, emberGlow);
    placeLodge('Iron Hearth barracks', ih.x - 12, ih.z - 10, 3.0, 3.2, slate, bark, .8, amber);
    placeLodge('Iron Hearth vault', ih.x + 11, ih.z - 11, 3.0, 3.2, slate, road, 2.3, amber);
    placeLodge('Iron Hearth hall', ih.x + 12, ih.z + 10, 2.8, 3.0, slate, amber, -2.4, amber);
    // Anvil & smelter chimney
    place(CreateCylinder('Forge chimney', { diameterTop: 1.0, diameterBottom: 2.1, height: 6.2, tessellation: 6 }, scene), slate, ih.x - 14.5, y + 3.1, ih.z + 11.5);
    place(CreateSphere('Smelter glow', { diameter: 1.1, segments: 6 }, scene), emberGlow, ih.x - 14.5, y + 6.3, ih.z + 11.5);
    placeGate('Iron Hearth East Gate', ih.x + 22, ih.z, Math.PI / 2, 7, 4.8, slate, slate, amber);
    placeStall('Iron Hearth armory', ih.x - 6, ih.z - 12, .2, amber);
  }

  // ---- 3. GROVEWATCH (Elven Sanctuary: 330, -160, r=25) ----
  {
    const gw = towns[2];
    const y = heightAt(gw.x, gw.z);
    place(CreateCylinder('Grovewatch plaza', { diameter: 20, height: .14, tessellation: 16 }, scene), road, gw.x, y + .05, gw.z);
    placeWaystone('Grovewatch', gw.x - 4.5, gw.z + 4.5);
    // Canopy pavilions around perimeter (clear of Lira 330,-152 & Sable 338,-158)
    placeLodge('Grovewatch bowyer', gw.x - 12, gw.z + 10, 2.9, 3.4, bark, leaves, -.7, spore);
    placeLodge('Grovewatch sanctuary', gw.x - 12, gw.z - 10, 3.1, 3.6, bark, leaves, .7, spore);
    placeLodge('Grovewatch moon-hall', gw.x + 12, gw.z - 11, 3.0, 3.5, bark, crystal, 2.4, spore);
    placeLodge('Grovewatch watch-bough', gw.x + 13, gw.z + 10, 2.8, 3.3, bark, leaves, -2.3, spore);
    placeGate('Grovewatch West Gate', gw.x - 22, gw.z, Math.PI / 2, 7, 5.0, bark, leaves, spore);
    placeStall('Grovewatch herbalist', gw.x, gw.z - 11, 0, spore);
  }

  // ---- 4. EMBER POST (West Halfway: -200, -20, r=20) ----
  {
    const ep = towns[3];
    const y = heightAt(ep.x, ep.z);
    place(CreateCylinder('Ember Post yard', { diameter: 15, height: .14, tessellation: 10 }, scene), slate, ep.x, y + .05, ep.z);
    placeWaystone('Ember Post', ep.x + 4.2, ep.z - 4.2);
    // Watchtower & bunkhouse clear of Sella (-202,-24) and Tam (-198,-16)
    placeLodge('Ember Post watchtower', ep.x - 9, ep.z + 8, 2.7, 4.4, slate, amber, -.8, emberGlow);
    placeLodge('Ember Post bunkhouse', ep.x + 9, ep.z + 7, 2.6, 2.9, slate, bark, .8, amber);
    placeStall('Ember Post rations', ep.x - 8, ep.z - 9, .5, amber);
    place(CreateCylinder('Ember firepit', { diameter: 2.2, height: .35, tessellation: 8 }, scene), slate, ep.x + 6, y + .18, ep.z - 8);
    place(CreateSphere('Ember coals', { diameter: .95, segments: 6 }, scene), emberGlow, ep.x + 6, y + .55, ep.z - 8);
  }

  // ---- 5. MIRE HOLLOW (East Halfway on Stilts: 200, -20, r=20) ----
  {
    const mh = towns[4];
    const y = heightAt(mh.x, mh.z);
    // Shallow marsh pool beneath elevated stilt timber deck!
    place(CreateCylinder('Mire Hollow basin', { diameter: 22, height: .08, tessellation: 20 }, scene), mireWater, mh.x, y + .02, mh.z);
    place(CreateBox('Mire Hollow main deck', { width: 14, height: .24, depth: 14 }, scene), bark, mh.x, y + .42, mh.z);
    for (const dx of [-6, 0, 6]) {
      for (const dz of [-6, 0, 6]) {
        place(CreateCylinder('Stilt piling', { diameter: .32, height: .9, tessellation: 6 }, scene), bark, mh.x + dx, y + .2, mh.z + dz);
      }
    }
    placeWaystone('Mire Hollow', mh.x - 4.5, mh.z - 4.5);
    placeLodge('Mire Hollow stilt-hall', mh.x + 9, mh.z + 8, 2.7, 3.1, bark, leaves, 2.3, spore);
    placeLodge('Mire Hollow hut', mh.x - 9, mh.z + 8, 2.6, 2.9, bark, leaves, -2.3, spore);
    placeStall('Mire Hollow tackle', mh.x + 7.5, mh.z - 8, -.4, spore);
  }

  // ---- 6. NORTHGATE (Granite Watchpost: -70, 330, r=22) ----
  {
    const ng = towns[5];
    const y = heightAt(ng.x, ng.z);
    place(CreateCylinder('Northgate courtyard', { diameter: 16, height: .14, tessellation: 10 }, scene), road, ng.x, y + .05, ng.z);
    placeWaystone('Northgate', ng.x + 4.5, ng.z + 4.5);
    // Clear of Seth Granite (-72, 326)
    placeLodge('Northgate keep', ng.x - 10, ng.z + 9, 3.0, 3.8, slate, road, -.7, amber);
    placeLodge('Northgate barracks', ng.x + 10, ng.z - 8, 2.8, 3.1, slate, bark, 2.4, amber);
    placeGate('Northgate Arch', ng.x, ng.z + 18, 0, 7.2, 5.2, slate, road, amber);
    placeStall('Northgate quartermaster', ng.x - 9, ng.z - 9, .6, amber);
  }

  // ---- 7. SOUTHRIDGE (Wastes Bone-Pale Outpost: 80, -340, r=22) ----
  {
    const sr = towns[6];
    const y = heightAt(sr.x, sr.z);
    place(CreateCylinder('Southridge terrace', { diameter: 16, height: .14, tessellation: 10 }, scene), slate, sr.x, y + .05, sr.z);
    placeWaystone('Southridge', sr.x - 4.5, sr.z - 4.5);
    // Clear of Wren Hollow (82, -336)
    placeLodge('Southridge bone-hold', sr.x + 10, sr.z + 9, 3.0, 3.5, bone, slate, 2.4, crystal);
    placeLodge('Southridge watch', sr.x - 10, sr.z + 9, 2.8, 3.2, slate, bone, -2.4, crystal);
    placeGate('Southridge Rib-Gate', sr.x, sr.z + 18, 0, 7.2, 4.9, bone, slate, crystal);
    placeStall('Southridge supply', sr.x - 9, sr.z - 9, .4, crystal);
    // Bone-pale palisade spikes along southern perimeter
    for (let i = -3; i <= 3; i++) {
      const sx = sr.x + i * 3.2;
      const sz = sr.z - 18.5;
      const spike = place(CreateCylinder('Southridge bone-spike', { diameterTop: .08, diameterBottom: .55, height: 2.8, tessellation: 5 }, scene), bone, sx, heightAt(sx, sz) + 1.35, sz);
      spike.rotation.x = -.15;
    }
  }
}
