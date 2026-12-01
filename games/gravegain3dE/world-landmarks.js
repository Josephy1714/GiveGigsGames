// Monumental 3D builds for all 4 MoonRock campaign shrines and all 16 wild landmarks.

export function buildLandmarksAndShrines(scene, palette, helpers) {
  const { CreateBox, CreateCylinder, CreateSphere, CreateTorus } = helpers.MeshBuilder;
  const { place, paint, heightAt, chapters, placeById } = helpers;
  const {
    road, slate, leaves, bark, amber, crystal, spore, bone, mireWater,
    emberGlow, darkHollow, coldBeacon, litBeacon
  } = palette;

  const at = id => placeById(id);

  // ---- 4 MONUMENTAL SHRINES ----
  const beacon = chapters[0];
  const beaconY = heightAt(beacon.x, beacon.z);
  place(CreateCylinder('Beacon outer dais', { diameter: 9.5, height: .35, tessellation: 12 }, scene), slate, beacon.x, beaconY + .15, beacon.z);
  place(CreateCylinder('Beacon dais', { diameter: 5.4, height: .35, tessellation: 10 }, scene), road, beacon.x, beaconY + .35, beacon.z);
  for (let i = 0; i < 4; i++) {
    const angle = Math.PI * .25 + i * Math.PI * .5;
    const px = beacon.x + Math.sin(angle) * 4.2;
    const pz = beacon.z + Math.cos(angle) * 4.2;
    place(CreateCylinder('Beacon obelisk', { diameterTop: .25, diameterBottom: .95, height: 3.6, tessellation: 6 }, scene), slate, px, beaconY + 1.8, pz);
    place(CreateSphere('Beacon obelisk lamp', { diameter: .42, segments: 6 }, scene), amber, px, beaconY + 3.8, pz);
  }
  place(CreateCylinder('Beacon plinth', { diameterTop: .85, diameterBottom: 1.65, height: 1.8, tessellation: 6 }, scene), slate, beacon.x, beaconY + 1.1, beacon.z);
  const focus = place(CreateCylinder('Beacon crystal', { diameterTop: 0, diameterBottom: 1.1, height: 1.8, tessellation: 6 }, scene), coldBeacon, beacon.x, beaconY + 3.1, beacon.z);
  const ring = place(CreateTorus('Beacon halo', { diameter: 2.35, thickness: .06, tessellation: 32 }, scene), coldBeacon, beacon.x, beaconY + 2.75, beacon.z);

  const beamMat = paint('Beacon beam', '#7fffe0', 1);
  beamMat.alpha = .07;
  beamMat.disableLighting = true;
  beamMat.fogEnabled = false;
  beamMat.backFaceCulling = false;
  const beamMesh = place(CreateCylinder('Beacon beam', { diameterTop: 3.4, diameterBottom: 7.2, height: 165, tessellation: 14 }, scene),
    beamMat, beacon.x, beaconY + 82.5, beacon.z);

  const shrineColors = ['#72f9b4', '#ff974a', '#c290ff'];
  const shrines = chapters.slice(1).map((site, index) => {
    const base = heightAt(site.x, site.z);
    const glow = paint(site.location + ' ward', shrineColors[index], .85);
    place(CreateCylinder(site.location + ' outer ring', { height: .26, diameter: 11, tessellation: 12 }, scene), slate, site.x, base + .12, site.z);
    place(CreateCylinder(site.location + ' dais', { height: .36, diameter: 6.8, tessellation: 8 }, scene), road, site.x, base + .28, site.z);
    for (let i = 0; i < 6; i++) {
      const angle = Math.PI * i * 2 / 6;
      const px = site.x + Math.sin(angle) * 4.2;
      const pz = site.z + Math.cos(angle) * 4.2;
      const pillar = place(CreateBox(site.location + ' standing stone', { width: .95, height: 3.8 + index * .7, depth: .85 }, scene),
        index === 0 ? bark : index === 2 ? bone : slate, px, base + 1.9 + index * .35, pz);
      pillar.rotation.y = angle;
      if (index === 0) {
        place(CreateSphere(site.location + ' root crown', { diameter: 1.5, segments: 5 }, scene), leaves, px, base + 4.1, pz);
      } else {
        place(CreateSphere(site.location + ' stone light', { diameter: .4, segments: 6 }, scene), glow, px, base + 3.9 + index * .7, pz);
      }
    }
    const core = place(CreateCylinder(site.name, { diameterTop: 0, diameterBottom: 1.65, height: 2.4, tessellation: 5 }, scene),
      glow, site.x, base + 2.25, site.z);
    return { core, base, glow };
  });

  // ---- 16 WILD LANDMARKS ----
  const sharedShard = place(CreateCylinder('Landmark shard proto', { diameterTop: 0, diameterBottom: .72, height: 2.1, tessellation: 5 }, scene), crystal, 0, -120, 0);
  const sharedBoulder = place(CreateSphere('Landmark rock proto', { diameter: 2.4, segments: 5 }, scene), slate, 0, -120, 0);
  const sharedCap = place(CreateSphere('Landmark glowcap proto', { diameter: .95, segments: 6 }, scene), spore, 0, -120, 0);

  // 1. Warden's Cross (0, 80)
  {
    const cross = at('wardens-cross');
    const y = heightAt(cross.x, cross.z);
    place(CreateCylinder('Cross stone base', { diameter: 4.4, height: .35, tessellation: 8 }, scene), road, cross.x, y + .17, cross.z);
    place(CreateBox("Warden's cross post", { width: .48, height: 3.6, depth: .48 }, scene), slate, cross.x, y + 1.8, cross.z);
    const beam = place(CreateBox("Warden's cross beam", { width: 2.4, height: .36, depth: .36 }, scene), slate, cross.x, y + 2.65, cross.z);
    beam.rotation.y = .35;
    place(CreateSphere('Cross lantern', { diameter: .48, segments: 6 }, scene), amber, cross.x, y + 3.8, cross.z);
    place(CreateBox('Warden bench', { width: 1.9, height: .48, depth: .6 }, scene), bark, cross.x + 1.6, y + .28, cross.z + .9).rotation.y = -.6;
  }

  // 2. Drowned Bell (-120, 280)
  {
    const bell = at('drowned-bell');
    const y = heightAt(bell.x, bell.z);
    place(CreateCylinder('Drowned bell tarn', { diameter: 13, height: .12, tessellation: 24 }, scene), mireWater, bell.x, y + .04, bell.z);
    place(CreateCylinder('Drowned bell tower', { diameter: 3.6, height: 6.4, tessellation: 8 }, scene), slate, bell.x, y + 3.2, bell.z);
    place(CreateBox('Bell opening', { width: 1.5, height: 2.2, depth: .26 }, scene), darkHollow, bell.x, y + 4.3, bell.z + 1.75);
    const beam = place(CreateBox('Bell beam', { width: 4.2, height: .38, depth: .38 }, scene), bark, bell.x, y + 6.55, bell.z);
    beam.rotation.y = .3;
    place(CreateCylinder('Drowned bell', { diameterTop: .7, diameterBottom: 1.4, height: 1.35, tessellation: 8 }, scene), amber, bell.x, y + 5.4, bell.z);
    const fallen = place(CreateBox('Fallen tower beam', { width: .45, height: .45, depth: 5.2 }, scene), bark, bell.x + 3.5, y + .35, bell.z + 1.8);
    fallen.rotation.y = .85;
    fallen.rotation.x = .08;
  }

  // 3. Hollow Oak (140, 280)
  {
    const oak = at('hollow-oak');
    const y = heightAt(oak.x, oak.z);
    place(CreateCylinder('Hollow oak trunk', { diameterTop: 2.2, diameterBottom: 3.8, height: 8.5, tessellation: 9 }, scene), bark, oak.x, y + 4.2, oak.z);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      const root = place(CreateBox('Hollow oak root', { width: .85, height: 1.6, depth: 3.2 }, scene), bark,
        oak.x + Math.sin(a) * 2.1, y + .7, oak.z + Math.cos(a) * 2.1);
      root.rotation.y = a;
      root.rotation.x = .32;
    }
    place(CreateBox('Hollow oak doorway', { width: 1.3, height: 2.5, depth: .35 }, scene), darkHollow, oak.x, y + 1.25, oak.z + 1.72);
    place(CreateSphere('Hollow shrine glow', { diameter: .48, segments: 6 }, scene), spore, oak.x, y + 1.4, oak.z + 1.85);
    for (const [dx, dz, s] of [[0, 0, 3.6], [3.0, 1.0, 2.4], [-2.8, -.9, 2.5], [.4, -2.5, 2.2]]) {
      const crown = place(CreateSphere('Hollow oak crown', { diameter: 3.4, segments: 7 }, scene), leaves, oak.x + dx, y + 9.2, oak.z + dz);
      crown.scaling.set(s, s * .78, s);
    }
  }

  // 4. Giant's Overlook (0, 380)
  let overlookFlame;
  {
    const over = at('overlook');
    const y = heightAt(over.x, over.z);
    place(CreateCylinder('Overlook platform', { diameter: 14.5, height: .32, tessellation: 24 }, scene), road, over.x, y + .14, over.z);
    place(CreateTorus('Overlook ring', { diameter: 11.5, thickness: .45, tessellation: 40 }, scene), slate, over.x, y + .36, over.z).rotation.x = Math.PI / 2;
    for (let i = 0; i < 7; i++) {
      const angle = Math.PI * i * 2 / 7;
      const px = over.x + Math.sin(angle) * 5.4;
      const pz = over.z + Math.cos(angle) * 5.4;
      place(CreateBox('Overlook pillar', { width: .85, height: 3.1, depth: .85 }, scene), slate, px, y + 1.55, pz).rotation.y = angle;
      place(CreateSphere('Overlook beacon tip', { diameter: .36, segments: 6 }, scene), amber, px, y + 3.25, pz);
    }
    place(CreateCylinder('Overlook brazier', { diameterTop: 1.6, diameterBottom: .9, height: 1.2, tessellation: 8 }, scene), bone, over.x, y + .65, over.z);
    overlookFlame = place(CreateSphere('Overlook flame', { diameter: .9, segments: 8 }, scene), emberGlow, over.x, y + 1.55, over.z);
  }

  // 5. Moonstone Flats (240, -320)
  {
    const flats = at('moonstone-flats');
    const y = heightAt(flats.x, flats.z);
    place(CreateCylinder('Flats crater floor', { diameter: 18, height: .18, tessellation: 28 }, scene), slate, flats.x, y + .06, flats.z);
    for (let i = 0; i < 16; i++) {
      const angle = Math.PI * i * 2 / 16 + .25;
      const radius = 2.6 + (i % 4) * 2.1;
      const sx = flats.x + Math.sin(angle) * radius;
      const sz = flats.z + Math.cos(angle) * radius;
      const s = place(sharedShard.createInstance('Flats shard'), crystal, sx, heightAt(sx, sz) + 1.1, sz);
      s.rotation.z = (i % 2 ? -1 : 1) * .35;
      s.rotation.y = angle;
      s.scaling.setAll(1.1 + (i % 4) * .45);
    }
  }

  // 6. Spore Mire (-240, -320)
  {
    const mire = at('spore-mire');
    const y = heightAt(mire.x, mire.z);
    place(CreateCylinder('Mire water lagoon', { diameter: 18, height: .14, tessellation: 28 }, scene), mireWater, mire.x, y + .05, mire.z);
    for (let i = 0; i < 14; i++) {
      const angle = Math.PI * i * 2 / 14 + .15;
      const r = 2.8 + (i % 4) * 2.2;
      const cx = mire.x + Math.sin(angle) * r;
      const cz = mire.z + Math.cos(angle) * r;
      const cy = heightAt(cx, cz);
      if (i % 3 === 0) {
        place(CreateCylinder('Giant mire stem', { diameter: .42, height: 2.1, tessellation: 6 }, scene), bone, cx, cy + 1.0, cz);
        const cap = place(sharedCap.createInstance('Giant glowcap'), spore, cx, cy + 2.2, cz);
        cap.scaling.set(2.2, .85, 2.2);
      } else {
        const cap = place(sharedCap.createInstance('Mire glowcap'), spore, cx, cy + .18, cz);
        cap.scaling.set(1.1, .55, 1.1);
      }
    }
    for (let i = 0; i < 9; i++) {
      const px = mire.x - 6 + i * 1.5;
      place(CreateBox('Mire boardwalk', { width: 1.35, height: .14, depth: 1.2 }, scene), bark, px, heightAt(px, mire.z + 5.8) + .32, mire.z + 5.8);
    }
  }

  // 7. Ashen Quarry (-360, 40)
  {
    const quarry = at('ashen-quarry');
    const y = heightAt(quarry.x, quarry.z);
    place(CreateCylinder('Quarry pit terrace', { diameter: 16, height: .2, tessellation: 16 }, scene), slate, quarry.x, y + .08, quarry.z);
    // Timber derrick crane & stacked slate blocks
    place(CreateCylinder('Quarry crane mast', { diameter: .55, height: 6.5, tessellation: 6 }, scene), bark, quarry.x - 3, y + 3.2, quarry.z - 2);
    const jib = place(CreateBox('Quarry crane jib', { width: .35, height: .35, depth: 5.5 }, scene), bark, quarry.x - 1.2, y + 5.8, quarry.z - 1.2);
    jib.rotation.y = .7;
    jib.rotation.x = -.32;
    for (const [dx, dz, ry] of [[1.4, .5, .2], [2.8, 1.2, .9], [1.8, 2.1, -.4], [-1.5, 2.2, 1.2], [3.6, -1.6, .5]]) {
      const crate = place(CreateBox('Quarry crate', { width: 1.15, height: 1.15, depth: 1.15 }, scene), road, quarry.x + dx, heightAt(quarry.x + dx, quarry.z + dz) + .58, quarry.z + dz);
      crate.rotation.y = ry;
    }
    for (const [dx, dz, s] of [[5.5, -2.5, 1.6], [-5.2, 3.4, 1.4], [-5.8, -3.2, 1.8]]) {
      const boulder = place(sharedBoulder.createInstance('Quarry boulder'), slate, quarry.x + dx, heightAt(quarry.x + dx, quarry.z + dz) + .4, quarry.z + dz);
      boulder.scaling.set(s * 1.35, s * .8, s);
    }
  }

  // 8. Foxglove Terrace (360, 40)
  {
    const terrace = at('foxglove-terrace');
    const ty = heightAt(terrace.x, terrace.z);
    place(CreateBox('Terrace stone tier 1', { width: 11, height: .4, depth: 9 }, scene), road, terrace.x, ty + .2, terrace.z);
    place(CreateBox('Terrace stone tier 2', { width: 7.5, height: .4, depth: 6 }, scene), slate, terrace.x + 1, ty + .6, terrace.z + 1);
    for (const [dx, dz] of [[-2.5, -1.8], [2.4, -1.6], [-2.2, 2.2], [2.2, 2.4]]) {
      const px = terrace.x + dx;
      const pz = terrace.z + dz;
      const py = heightAt(px, pz);
      place(CreateBox('Terrace planter', { width: 2.2, height: .75, depth: 1.3 }, scene), bark, px, py + .6, pz);
      place(CreateCylinder('Terrace sapling', { diameterTop: .12, diameterBottom: .28, height: 1.8, tessellation: 6 }, scene), bark, px, py + 1.5, pz);
      place(CreateSphere('Terrace crown', { diameter: 1.6, segments: 6 }, scene), leaves, px, py + 2.6, pz);
      place(CreateSphere('Foxglove bloom', { diameter: .45, segments: 6 }, scene), crystal, px + .5, py + 1.15, pz + .3);
    }
  }

  // 9. Northroad Arch (0, 280)
  {
    const arch = at('north-arch');
    const y = heightAt(arch.x, arch.z);
    for (const side of [-1, 1]) {
      place(CreateBox('North arch base', { width: 2.2, height: 1.2, depth: 2.2 }, scene), road, arch.x + side * 4.8, y + .6, arch.z);
      place(CreateCylinder('North arch pier', { diameter: 1.45, height: 7.5, tessellation: 8 }, scene), slate, arch.x + side * 4.8, y + 4.3, arch.z);
    }
    place(CreateBox('North arch lintel', { width: 12.2, height: 1.25, depth: 1.8 }, scene), slate, arch.x, y + 8.3, arch.z);
    place(CreateBox('North arch crest', { width: 6.4, height: .9, depth: 1.4 }, scene), road, arch.x, y + 9.2, arch.z);
    place(CreateSphere('North arch lantern', { diameter: .75, segments: 8 }, scene), amber, arch.x, y + 7.2, arch.z);
  }

  // 10. Sunken Chapel (-160, 120)
  {
    const chapel = at('sunken-chapel');
    const y = heightAt(chapel.x, chapel.z);
    const nave = place(CreateBox('Chapel nave', { width: 6.8, height: 3.4, depth: 8.2 }, scene), slate, chapel.x, y + 1.0, chapel.z);
    nave.rotation.z = .08;
    const spire = place(CreateCylinder('Chapel spire', { diameterTop: .25, diameterBottom: 1.8, height: 7.5, tessellation: 6 }, scene), bark, chapel.x - 1.8, y + 3.2, chapel.z + 1.5);
    spire.rotation.z = .18;
    place(CreateBox('Chapel doorway', { width: 1.5, height: 2.4, depth: .3 }, scene), darkHollow, chapel.x + 1.0, y + 1.1, chapel.z + 4.05);
    place(CreateSphere('Chapel rose-crystal', { diameter: .9, segments: 6 }, scene), crystal, chapel.x + 1.0, y + 2.9, chapel.z + 4.1);
  }

  // 11. Murmuring Stones (160, 140)
  const hummingCaps = [];
  {
    const hum = at('murmuring-stones');
    const y = heightAt(hum.x, hum.z);
    place(CreateCylinder('Murmuring ring', { diameter: 11, height: .14, tessellation: 18 }, scene), road, hum.x, y + .05, hum.z);
    for (let i = 0; i < 8; i++) {
      const angle = Math.PI * i * 2 / 8 + .2;
      const r = 3.2 + (i % 2) * 1.4;
      const sx = hum.x + Math.sin(angle) * r;
      const sz = hum.z + Math.cos(angle) * r;
      const h = 2.4 + (i % 3) * .85;
      const sy = heightAt(sx, sz);
      place(CreateBox('Humming pillar', { width: .85, height: h, depth: .75 }, scene), slate, sx, sy + h * .5, sz).rotation.y = angle;
      const cap = place(CreateCylinder('Humming capstone', { diameterTop: 0, diameterBottom: .72, height: 1.0, tessellation: 5 }, scene),
        crystal, sx, sy + h + .85, sz);
      hummingCaps.push({ mesh: cap, baseY: sy + h + .85, phase: i * .9 });
    }
  }

  // 12. Bleached Ribs (-90, -180)
  {
    const ribs = at('bleached-ribs');
    const y = heightAt(ribs.x, ribs.z);
    for (let i = -3; i <= 3; i++) {
      const rib = place(CreateTorus('Leviathan rib', { diameter: 7.4 - Math.abs(i) * .85, thickness: .36, tessellation: 24 }, scene),
        bone, ribs.x + i * 2.1, y + 1.6, ribs.z);
      rib.rotation.y = Math.PI / 2;
      rib.rotation.x = .12 * i;
    }
    place(CreateSphere('Leviathan skull', { diameter: 2.6, segments: 8 }, scene), bone, ribs.x - 8.2, y + .95, ribs.z + .4).scaling.set(1.4, .85, 1.0);
    place(CreateBox('Skull crest', { width: 1.6, height: .8, depth: 1.4 }, scene), bone, ribs.x - 8.6, y + 1.5, ribs.z + .4);
  }

  // 13. Cinder Field (150, -150)
  const vents = [];
  {
    const cinder = at('cinder-field');
    const y = heightAt(cinder.x, cinder.z);
    place(CreateCylinder('Cinder scorch', { diameter: 14, height: .16, tessellation: 24 }, scene), darkHollow, cinder.x, y + .05, cinder.z);
    for (let i = 0; i < 7; i++) {
      const angle = i * 1.9;
      const r = 1.4 + (i % 3) * 1.9;
      const vx = cinder.x + Math.sin(angle) * r;
      const vz = cinder.z + Math.cos(angle) * r;
      const vy = heightAt(vx, vz);
      place(CreateCylinder('Cinder cone', { diameterTop: .65, diameterBottom: 1.7, height: 1.2 + (i % 2) * .6, tessellation: 6 }, scene), slate, vx, vy + .55, vz);
      const glow = place(CreateSphere('Ember vent', { diameter: .72, segments: 8 }, scene), emberGlow, vx, vy + 1.25 + (i % 2) * .55, vz);
      vents.push({ mesh: glow, phase: i * 1.1 });
    }
  }

  // 14. Mirror Pool (-60, -240)
  {
    const pool = at('mirror-pool');
    const y = heightAt(pool.x, pool.z);
    place(CreateCylinder('Mirror pool water', { diameter: 15.5, height: .14, tessellation: 28 }, scene), mireWater, pool.x, y + .05, pool.z);
    place(CreateTorus('Mirror rim', { diameter: 16, thickness: .32, tessellation: 32 }, scene), road, pool.x, y + .18, pool.z).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const angle = Math.PI * i * 2 / 6 + .5;
      const sx = pool.x + Math.sin(angle) * 8.1;
      const sz = pool.z + Math.cos(angle) * 8.1;
      place(CreateBox('Pool monolith', { width: .95, height: 1.6, depth: .95 }, scene), slate, sx, y + .8, sz).rotation.y = angle;
      place(CreateSphere('Mirror light', { diameter: .32, segments: 6 }, scene), spore, sx, y + 1.7, sz);
    }
  }

  // 15. Foxhollow (-300, 60)
  {
    const fox = at('foxhollow');
    const y = heightAt(fox.x, fox.z);
    for (const [dx, dz, s] of [[0, 0, 1.8], [4.4, 1.5, 1.3], [-4.2, 2.0, 1.4]]) {
      const mx = fox.x + dx;
      const mz = fox.z + dz;
      const my = heightAt(mx, mz);
      const mound = place(CreateSphere('Den mound', { diameter: 3.2, segments: 7 }, scene), bark, mx, my + .3, mz);
      mound.scaling.set(s, s * .55, s);
      place(CreateBox('Den timber frame', { width: 1.45, height: 1.5, depth: .4 }, scene), road, mx, my + .75, mz + 1.45 * s);
      place(CreateBox('Den mouth', { width: 1.05, height: 1.25, depth: .35 }, scene), darkHollow, mx, my + .68, mz + 1.5 * s);
    }
    place(CreateSphere('Foxhollow lantern', { diameter: .38, segments: 6 }, scene), amber, fox.x, y + 1.9, fox.z + 2.8);
  }

  // 16. Thorngate (300, 60)
  {
    const gate = at('thorngate');
    const y = heightAt(gate.x, gate.z);
    for (const side of [-1, 1]) {
      place(CreateCylinder('Thorngate post', { diameter: 1.15, height: 6.2, tessellation: 7 }, scene), bark, gate.x + side * 3.2, y + 3.1, gate.z);
      const crown = place(CreateSphere('Thorn crown', { diameter: 3.2, segments: 6 }, scene), leaves, gate.x + side * 3.2, y + 6.4, gate.z);
      crown.scaling.set(1.1, .85, 1.1);
    }
    const lintel = place(CreateBox('Thorngate lintel', { width: 8.6, height: .9, depth: 1.1 }, scene), bark, gate.x, y + 5.8, gate.z);
    lintel.rotation.y = -.06;
    place(CreateSphere('Thorngate bud', { diameter: .55, segments: 6 }, scene), spore, gate.x, y + 5.1, gate.z);
  }

  // Drifting spore motes across Beacon road, Roots Shrine, and Spore Mire
  const motes = [];
  const moteAnchor = [
    [beacon.x, beacon.z], [beacon.x, beacon.z], [280, 210], [-240, -320]
  ];
  for (let i = 0; i < 28; i++) {
    const anchor = moteAnchor[i % moteAnchor.length];
    const bx = anchor[0] + (i % 2 ? 1 : -1) * (10 + (i * 37 % 45));
    const bz = anchor[1] - 35 + (i * 53 % 70);
    motes.push({
      mesh: place(sharedCap.createInstance('Drift mote'), spore, bx, heightAt(bx, bz) + 1.2, bz),
      bx, bz, by: heightAt(bx, bz) + 1.0 + (i % 5) * .45, sp: .4 + (i % 7) * .12, ph: i * 1.7
    });
    motes[motes.length - 1].mesh.scaling.setAll(.38);
  }

  return function updateLandmarks(time, chapter) {
    focus.rotation.y = time * .52;
    focus.position.y = beaconY + 3.1 + Math.sin(time * 2) * .18;
    focus.material = ring.material = chapter > 0 ? litBeacon : coldBeacon;
    ring.rotation.z = Math.sin(time) * .17;

    shrines.forEach(({ core, base, glow }, index) => {
      const active = chapter === index + 1;
      core.rotation.y = time * .8;
      core.position.y = base + 2.25 + Math.sin(time * 2 + index) * (active ? .36 : .14);
      core.material = chapter > index + 1 ? litBeacon : glow;
    });

    beamMesh.rotation.y = time * .3;
    beamMat.alpha = (chapter > 0 ? .32 : .07) + Math.sin(time * 2.2) * .04;

    const flameScale = 1 + Math.sin(time * 11) * .16 + Math.sin(time * 23.7) * .09;
    overlookFlame.scaling.setAll(flameScale);

    for (const h of hummingCaps) {
      h.mesh.rotation.y = time * .9 + h.phase;
      h.mesh.position.y = h.baseY + Math.sin(time * 2.1 + h.phase) * .22;
    }
    for (const v of vents) {
      v.mesh.scaling.setAll(.85 + Math.sin(time * 8 + v.phase) * .2);
    }
    for (const mote of motes) {
      mote.mesh.position.set(
        mote.bx + Math.sin(time * mote.sp + mote.ph) * 1.6,
        mote.by + Math.sin(time * mote.sp * 1.3 + mote.ph) * .65,
        mote.bz + Math.cos(time * mote.sp * .8 + mote.ph) * 1.6
      );
    }
  };
}
