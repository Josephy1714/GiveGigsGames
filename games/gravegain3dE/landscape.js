import { Color3, DynamicTexture, MeshBuilder, StandardMaterial } from '../gravegain3dC/vendor/babylon-arena.js';
import { heightAt } from './simulation.js';
import { chapters } from './campaign.js';
import { towns } from './loot.js';
import { placeById } from './world.js';

export function buildLandscape(scene) {
  const { CreateBox, CreateCylinder, CreateGround, CreateSphere, CreateTorus } = MeshBuilder;
  function paint(name, hex, glow = 0) {
    const material = new StandardMaterial(name, scene);
    material.diffuseColor = Color3.FromHexString(hex);
    material.emissiveColor = material.diffuseColor.scale(glow);
    material.specularColor = Color3.Black();
    return material;
  }

  function place(mesh, material, x, y, z) {
    if (!mesh.sourceMesh) mesh.material = material;
    mesh.position.set(x, y, z);
    mesh.isPickable = false;
    return mesh;
  }

  const boundary = paint('City ward markers', '#78d6fa', .75);
  const boundaryPost = paint('City ward posts', '#393747');
  for (const town of towns) {
    const count = Math.ceil(town.radius * 2.15);
    for (let i = 0; i < count; i++) {
      const angle = i * Math.PI * 2 / count;
      const x = town.x + town.radius * Math.sin(angle);
      const z = town.z + town.radius * Math.cos(angle);
      const y = heightAt(x, z);
      place(CreateCylinder('City ward post', { height: .75, diameter: .22, tessellation: 6 }, scene), boundaryPost, x, y + .38, z);
      place(CreateSphere('City ward light', { diameter: .23, segments: 6 }, scene), boundary, x, y + .82, z);
    }
  }

  const soil = paint('Heath', '#405b56');
  const road = paint('Trail stone', '#82767d');
  const slate = paint('Highlands slate', '#424056');
  const leaves = paint('Grove foliage', '#237e70', .25);
  const bark = paint('Grove bark', '#473d55');
  const amber = paint('Sparkite lantern', '#f3ad55', .9);
  const crystal = paint('Moonstone', '#8f70ec', .48);
  const spore = paint('Grove spores', '#70e6c9', .72);
  const coldBeacon = paint('Dormant beacon', '#436776', .15);
  const litBeacon = paint('Restored beacon', '#7fffe0', 1);

  const terrain = place(CreateGround('MoonRock heath', { width: 100, height: 100, subdivisions: 100, updatable: true }, scene), soil, 0, 0, 0);
  const positions = terrain.getVerticesData('position');
  const normals = terrain.getVerticesData('normal');
  const colors = [];
  for (let index = 0; index < positions.length; index += 3) {
    const x = positions[index];
    const z = positions[index + 2];
    positions[index + 1] = heightAt(x, z);
    const dx = (heightAt(x + .1, z) - heightAt(x - .1, z)) * 5;
    const dz = (heightAt(x, z + .1) - heightAt(x, z - .1)) * 5;
    const length = Math.hypot(dx, 1, dz);
    normals.set([-dx / length, 1 / length, -dz / length], index);
    const trail = Math.exp(-((x / 3.3) ** 2)) * (z < 30 ? 1 : .15);
    const variation = .85 + .11 * Math.sin(x * 1.2 + z) + .09 * Math.cos(z * 1.8);
    colors.push((.58 + trail * .42) * variation, (.84 - trail * .15) * variation, (.82 - trail * .1) * variation, 1);
  }
  terrain.updateVerticesData('position', positions, true);
  terrain.updateVerticesData('normal', normals);
  terrain.setVerticesData('color', colors);

  towns.slice(1).forEach((town, index) => {
    const y = heightAt(town.x, town.z);
    const wall = index === 0 ? slate : bark;
    const roof = index === 0 ? amber : leaves;
    place(CreateCylinder(town.name + ' lodge', { diameter: 4.8, height: 2.8, tessellation: 8 }, scene), wall, town.x, y + 1.4, town.z);
    place(CreateCylinder(town.name + ' roof', { diameterBottom: 5.5, diameterTop: .5, height: 2, tessellation: 8 }, scene), roof, town.x, y + 3.8, town.z);
    place(CreateSphere(town.name + ' ward', { diameter: .65, segments: 8 }, scene), index === 0 ? amber : spore, town.x, y + 5, town.z);
    const stoneX = town.x + 2.5;
    const stoneZ = town.z + 2.4;
    place(CreateCylinder(town.name + ' waystone', { diameterTop: .2, diameterBottom: .55, height: 1.7, tessellation: 5 }, scene), crystal, stoneX, heightAt(stoneX, stoneZ) + .9, stoneZ);
  });
  for (const x of [-8, 8]) {
    for (const z of [-4, 2]) {
      const y = heightAt(x, z);
      place(CreateCylinder('Three Roads lodge', { diameter: 4.7, height: 2.7, tessellation: 8 }, scene), slate, x, y + 1.22, z);
      place(CreateCylinder('Lodge roof', { diameterBottom: 5.15, diameterTop: .45, height: 1.8, tessellation: 8 }, scene), bark, x, y + 3.2, z);
      place(CreateBox('Lodge doorway', { width: .9, height: 1.6, depth: .12 }, scene), road, x - Math.sign(x) * 2.12, y + .78, z).rotation.y = Math.PI / 2;
    }
  }
  for (const [x, z] of [[5.2, 7.6], [-6.2, 7.2], [4.8, -9]]) {
    const stall = heightAt(x, z);
    place(CreateBox('Market stall', { width: 1.5, height: .72, depth: .85 }, scene), road, x, stall + .46, z);
    place(CreateBox('Stall awning', { width: 1.7, height: .08, depth: 1.05 }, scene), amber, x, stall + .92, z);
  }
  place(CreateCylinder('Three Roads waystone', { diameterTop: .18, diameterBottom: .5, height: 1.8, tessellation: 5 }, scene), crystal, 0, heightAt(0, 0) + .95, 0);

  for (let z = 3; z <= 19; z += 4) {
    for (const x of [-2.6, 2.6]) {
      const y = heightAt(x, z);
      place(CreateCylinder('Trail post', { diameter: .17, height: 1.4, tessellation: 6 }, scene), slate, x, y + .7, z);
      place(CreateSphere('Trail lantern', { diameter: .33, segments: 6 }, scene), amber, x, y + 1.43, z);
    }
  }

  const beacon = chapters[0];
  const y = heightAt(beacon.x, beacon.z);
  place(CreateCylinder('Beacon dais', { diameter: 4.6, height: .22, tessellation: 10 }, scene), road, 0, y + .06, beacon.z);
  place(CreateCylinder('Beacon plinth', { diameterTop: .65, diameterBottom: 1.25, height: 1.32, tessellation: 6 }, scene), slate, 0, y + .66, beacon.z);
  const focus = place(CreateCylinder('Beacon crystal', { diameterTop: 0, diameterBottom: .8, height: 1.25, tessellation: 6 }, scene), coldBeacon, 0, y + 2.2, beacon.z);
  const ring = place(CreateTorus('Beacon halo', { diameter: 1.65, thickness: .035, tessellation: 32 }, scene), coldBeacon, 0, y + 1.9, beacon.z);

  const trunk = place(CreateCylinder('Grove tree trunk', { diameterTop: .13, diameterBottom: .5, height: 3, tessellation: 6 }, scene), bark, 0, -30, 0);
  const canopy = place(CreateSphere('Grove tree crown', { diameter: 3, segments: 5 }, scene), leaves, 0, -30, 0);
  const rock = place(CreateSphere('Highlands boulder', { diameter: 2.4, segments: 4 }, scene), slate, 0, -30, 0);
  const shard = place(CreateCylinder('Exposed moonstone', { diameterTop: 0, diameterBottom: .64, height: 1.8, tessellation: 5 }, scene), crystal, 0, -30, 0);
  const flower = place(CreateSphere('Glowcap', { diameter: .44, segments: 5 }, scene), spore, 0, -30, 0);
  for (let i = 0; i < 90; i++) {
    const x = (i % 2 ? 1 : -1) * (11 + (i * 73 % 34));
    const z = -45 + (i * 47 % 91);
    const scale = .65 + (i % 7) * .12;
    const ground = heightAt(x, z);
    if (x > 0 || i % 3 === 0) {
      place(trunk.createInstance('Trunk'), bark, x, ground + 1.5 * scale, z).scaling.setAll(scale);
      place(canopy.createInstance('Crown'), leaves, x, ground + 3.4 * scale, z).scaling.set(scale, scale * 1.28, scale);
    } else {
      place(rock.createInstance('Boulder'), slate, x, ground + .2, z).scaling.set(scale * 1.25, scale * .74, scale);
      place(shard.createInstance('Moonstone'), crystal, x + 1, ground + .6, z + .4).rotation.z = -.32;
    }
    const vergeX = (i % 2 ? 1 : -1) * (3.9 + (i * 39 % 57) / 10);
    const vergeZ = 5 + (i * 47 % 263) / 10;
    const cap = place(flower.createInstance('Glowcap'), spore, vergeX, heightAt(vergeX, vergeZ) + .12, vergeZ);
    cap.scaling.set(scale, .5 * scale, scale);
  }

  // ---- Expanded world landmarks (see world.js) ----
  const bone = paint('Bone pale', '#e8e0d0', .12);
  const mireWater = paint('Mire water', '#1d4a4a', .2);
  const emberGlow = paint('Ember glow', '#ff7a3c', .85);
  const darkHollow = paint('Hollow dark', '#14101c');
  const at = id => placeById(id);

  // Warden's Cross: crossed beams and a lantern where wardens trade news.
  {
    const cross = at('wardens-cross');
    const y = heightAt(cross.x, cross.z);
    place(CreateBox("Warden's cross post", { width: .35, height: 2.2, depth: .35 }, scene), slate, cross.x, y + 1.1, cross.z);
    const beam = place(CreateBox("Warden's cross beam", { width: 1.4, height: .28, depth: .28 }, scene), slate, cross.x, y + 1.7, cross.z);
    beam.rotation.y = .4;
    place(CreateSphere('Cross lantern', { diameter: .34, segments: 6 }, scene), amber, cross.x, y + 2.45, cross.z);
    place(CreateCylinder('Cross base', { diameter: 1.2, height: .25, tessellation: 8 }, scene), road, cross.x, y + .12, cross.z);
  }

  // Drowned Bell: ruined tower, hanging bell and a fallen beam.
  {
    const bell = at('drowned-bell');
    const y = heightAt(bell.x, bell.z);
    place(CreateCylinder('Drowned bell tower', { diameter: 2.2, height: 4, tessellation: 8 }, scene), slate, bell.x, y + 2, bell.z);
    place(CreateBox('Bell opening', { width: 1.1, height: 1.4, depth: .2 }, scene), darkHollow, bell.x, y + 2.6, bell.z + 1.05);
    const beam = place(CreateBox('Bell beam', { width: 2.6, height: .25, depth: .25 }, scene), bark, bell.x, y + 4.1, bell.z);
    beam.rotation.y = .3;
    place(CreateCylinder('Drowned bell', { diameterTop: .5, diameterBottom: .95, height: .9, tessellation: 8 }, scene), amber, bell.x, y + 3.5, bell.z);
    const fallen = place(CreateBox('Fallen tower beam', { width: .3, height: .3, depth: 3.2 }, scene), bark, bell.x + 2.2, y + .3, bell.z + 1);
    fallen.rotation.y = .9;
  }

  // Hollow Oak: a vast hollow tree with a dark doorway.
  {
    const oak = at('hollow-oak');
    const y = heightAt(oak.x, oak.z);
    place(CreateCylinder('Hollow oak trunk', { diameterTop: 1, diameterBottom: 1.5, height: 5, tessellation: 8 }, scene), bark, oak.x, y + 2.5, oak.z);
    place(CreateBox('Hollow oak doorway', { width: .9, height: 1.8, depth: .2 }, scene), darkHollow, oak.x, y + .9, oak.z + .72);
    for (const [dx, dz, s] of [[0, 0, 2.2], [1.8, .6, 1.4], [-1.7, -.5, 1.5]]) {
      const crown = place(CreateSphere('Hollow oak crown', { diameter: 3, segments: 6 }, scene), leaves, oak.x + dx, y + 5.4, oak.z + dz);
      crown.scaling.set(s, s * .8, s);
    }
  }

  // Giant's Overlook: a stone ring with a central brazier at the north edge.
  {
    const over = at('overlook');
    const y = heightAt(over.x, over.z);
    place(CreateTorus("Overlook ring", { diameter: 6, thickness: .3, tessellation: 40 }, scene), slate, over.x, y + .2, over.z).rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) {
      const angle = Math.PI * i * 2 / 5;
      place(CreateBox('Overlook pillar', { width: .5, height: 1.4, depth: .5 }, scene), slate,
        over.x + Math.sin(angle) * 2.7, y + .7, over.z + Math.cos(angle) * 2.7).rotation.y = angle;
    }
    place(CreateCylinder('Overlook brazier', { diameterTop: .9, diameterBottom: .5, height: .8, tessellation: 8 }, scene), bone, over.x, y + .4, over.z);
    var overlookFlame = place(CreateSphere('Overlook flame', { diameter: .5, segments: 8 }, scene), emberGlow, over.x, y + 1.05, over.z);
  }

  // Moonstone Flats: a crater disc ringed with sky-fall shards.
  {
    const flats = at('moonstone-flats');
    const y = heightAt(flats.x, flats.z);
    place(CreateCylinder('Flats crater', { diameter: 10, height: .15, tessellation: 24 }, scene), slate, flats.x, y + .05, flats.z);
    for (let i = 0; i < 9; i++) {
      const angle = Math.PI * i * 2 / 9 + .3;
      const radius = 1.6 + (i % 3) * 1.3;
      const sx = flats.x + Math.sin(angle) * radius;
      const sz = flats.z + Math.cos(angle) * radius;
      const s = place(shard.createInstance('Flats shard'), crystal, sx, heightAt(sx, sz) + .7, sz);
      s.rotation.z = (i % 2 ? -1 : 1) * .3;
      s.scaling.setAll(.8 + (i % 4) * .3);
    }
  }

  // Spore Mire: dark water, glowcaps and a plank boardwalk.
  {
    const mire = at('spore-mire');
    const y = heightAt(mire.x, mire.z);
    place(CreateCylinder('Mire water', { diameter: 9, height: .12, tessellation: 24 }, scene), mireWater, mire.x, y + .04, mire.z);
    for (let i = 0; i < 8; i++) {
      const angle = Math.PI * i * 2 / 8 + .15;
      const cx = mire.x + Math.sin(angle) * (2 + (i % 3));
      const cz = mire.z + Math.cos(angle) * (2 + ((i + 1) % 3));
      const cap = place(flower.createInstance('Mire glowcap'), spore, cx, heightAt(cx, cz) + .12, cz);
      cap.scaling.set(1.2, .7, 1.2);
    }
    for (let i = 0; i < 5; i++) {
      const px = mire.x - 3 + i * 1.5;
      place(CreateBox('Mire boardwalk', { width: 1.3, height: .1, depth: .8 }, scene), bark, px, heightAt(px, mire.z + 3.4) + .22, mire.z + 3.4);
    }
  }

  // Ashen Quarry: crates and boulders west of the forge road.
  {
    const quarry = at('ashen-quarry');
    const y = heightAt(quarry.x, quarry.z);
    for (const [dx, dz, ry] of [[0, 0, .2], [1.2, .4, .9], [.4, 1.3, -.4], [-1, -.6, 1.2]]) {
      const crate = place(CreateBox('Quarry crate', { width: .9, height: .9, depth: .9 }, scene), road, quarry.x + dx, heightAt(quarry.x + dx, quarry.z + dz) + .45, quarry.z + dz);
      crate.rotation.y = ry;
    }
    void y;
    for (const [dx, dz, s] of [[2.6, -1.4, 1.1], [-2.4, 1.6, .9]]) {
      const boulder = place(rock.createInstance('Quarry boulder'), slate, quarry.x + dx, heightAt(quarry.x + dx, quarry.z + dz) + .2, quarry.z + dz);
      boulder.scaling.set(s * 1.25, s * .74, s);
    }
  }

  // Foxglove Terrace: planter beds and saplings east of the grove road.
  {
    const terrace = at('foxglove-terrace');
    for (const [dx, dz] of [[0, 0], [2, .8], [-.5, 2], [1.6, 2.6]]) {
      const px = terrace.x + dx;
      const pz = terrace.z + dz;
      const py = heightAt(px, pz);
      place(CreateBox('Terrace planter', { width: 1.6, height: .5, depth: 1 }, scene), bark, px, py + .25, pz);
      const sap = place(trunk.createInstance('Terrace sapling'), bark, px, py + 1, pz);
      sap.scaling.setAll(.3);
      const top = place(canopy.createInstance('Terrace crown'), leaves, px, py + 1.9, pz);
      top.scaling.set(.4, .5, .4);
    }
  }

  // ---- Atmosphere: beacon beam, star dome and drifting motes ----
  const beamY = heightAt(beacon.x, beacon.z);
  const beamMat = paint('Beacon beam', '#7fffe0', 1);
  beamMat.alpha = .06;
  beamMat.disableLighting = true;
  beamMat.fogEnabled = false;
  beamMat.backFaceCulling = false;
  const beamMesh = place(CreateCylinder('Beacon beam', { diameterTop: 1.1, diameterBottom: 2.4, height: 30, tessellation: 12 }, scene),
    beamMat, beacon.x, beamY + 15, beacon.z);

  const starCanvas = new DynamicTexture('Night stars', { width: 512, height: 256 }, scene, true);
  {
    const sctx = starCanvas.getContext();
    sctx.fillStyle = '#000';
    sctx.fillRect(0, 0, 512, 256);
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) {
      const brightness = 120 + Math.floor(rand() * 135);
      sctx.fillStyle = 'rgb(' + brightness + ',' + brightness + ',' + Math.min(255, brightness + 20) + ')';
      const size = rand() < .12 ? 2 : 1;
      sctx.fillRect(Math.floor(rand() * 512), Math.floor(rand() * 256), size, size);
    }
    starCanvas.update();
  }
  const starsMat = paint('Star dome', '#000000');
  starsMat.emissiveColor = new Color3(1, 1, 1);
  starsMat.emissiveTexture = starCanvas;
  starsMat.disableLighting = true;
  starsMat.fogEnabled = false;
  starsMat.backFaceCulling = false;
  starsMat.alpha = 0;
  const dome = place(CreateSphere('Star dome', { diameter: 300, segments: 16 }, scene), starsMat, 0, 0, 0);

  const motes = [];
  for (let i = 0; i < 22; i++) {
    const bx = (i % 2 ? 1 : -1) * (3 + (i * 37 % 60) / 10);
    const bz = 12 + (i * 53 % 140) / 10;
    motes.push({
      mesh: place(flower.createInstance('Drift mote'), spore, bx, heightAt(bx, bz) + 1, bz),
      bx, bz, by: heightAt(bx, bz) + .8 + (i % 5) * .35, sp: .4 + (i % 7) * .12, ph: i * 1.7
    });
  }

  const amberBase = amber.emissiveColor.clone();
  const sporeBase = spore.emissiveColor.clone();
  const crystalBase = crystal.emissiveColor.clone();
  const flameBase = emberGlow.emissiveColor.clone();
  const waterBase = mireWater.emissiveColor.clone();
  const litBase = litBeacon.emissiveColor.clone();
  const wardBase = boundary.emissiveColor.clone();
  let starAlpha = 0;

  const texture = new DynamicTexture('Giantess cloud bands', { width: 512, height: 256 }, scene, true);
  const context = texture.getContext();
  const gradient = context.createLinearGradient(0, 0, 0, 256);
  const bands = ['#482a62', '#9d6aab', '#ddad9a', '#876183', '#e4be9e', '#ac7498', '#53385f', '#ddab8d', '#8b629b', '#4b2a59'];
  bands.forEach((color, index) => gradient.addColorStop(index / (bands.length - 1), color));
  context.fillStyle = gradient;
  context.fillRect(0, 0, 512, 256);
  texture.update();
  const planet = paint('Giantess', '#ffffff', .34);
  planet.diffuseTexture = texture;
  planet.emissiveTexture = texture;
  planet.fogEnabled = false;
  const planetBase = planet.emissiveColor.clone();
  place(CreateSphere('Giantess', { diameter: 39, segments: 32 }, scene), planet, 26, 23, 116).rotation.z = -.28;

  const shrineColors = ['#72f9b4', '#ff974a', '#c290ff'];
  const shrines = chapters.slice(1).map((site, index) => {
    const base = heightAt(site.x, site.z);
    const glow = paint(site.location + ' ward', shrineColors[index], .8);
    place(CreateCylinder(site.location + ' dais', { height: .25, diameter: 6, tessellation: 8 }, scene), road, site.x, base + .1, site.z);
    for (let i = 0; i < 5; i++) {
      const angle = Math.PI * i * 2 / 5;
      const pillar = place(CreateBox(site.location + ' standing stone', { width: .8, height: 2.2 + index * .45, depth: .75 }, scene),
        index === 0 ? bark : slate, site.x + Math.sin(angle) * 2.7, base + 1.1 + index * .22, site.z + Math.cos(angle) * 2.7);
      pillar.rotation.y = angle;
    }
    const core = place(CreateCylinder(site.name, { diameterTop: 0, diameterBottom: 1.25, height: 1.7, tessellation: 5 }, scene),
      glow, site.x, base + 1.65, site.z);
    return { core, base, glow };
  });

  return function updateSites(time, chapter, skyPhase = 0) {
    focus.rotation.y = time * .52;
    focus.position.y = y + 2.2 + Math.sin(time * 2) * .13;
    focus.material = ring.material = chapter > 0 ? litBeacon : coldBeacon;
    ring.rotation.z = Math.sin(time) * .17;
    shrines.forEach(({ core, base, glow }, index) => {
      const active = chapter === index + 1;
      core.rotation.y = time * .8;
      core.position.y = base + 1.65 + Math.sin(time * 2 + index) * (active ? .32 : .12);
      core.material = chapter > index + 1 ? litBeacon : glow;
    });
    // Lit beacon throws a light pillar; dormant it barely breathes.
    beamMesh.rotation.y = time * .3;
    beamMat.alpha = (chapter > 0 ? .3 : .06) + Math.sin(time * 2.2) * .04;
    // Stars fade in after dusk and rule the night.
    const starTarget = [0.22, 1, 0][skyPhase] ?? 0;
    starAlpha += (starTarget - starAlpha) * .04;
    starsMat.alpha = starAlpha;
    dome.rotation.y = time * .004;
    // Lanterns flicker, spores breathe, crystals pulse.
    const flick = 1 + Math.sin(time * 7.3) * .06 + Math.sin(time * 13.7) * .04;
    amber.emissiveColor.set(amberBase.r * flick, amberBase.g * flick, amberBase.b * flick);
    const wardGlow = 1 + Math.sin(time * 2.1) * .18 + Math.sin(time * 5.4) * .08;
    boundary.emissiveColor.set(wardBase.r * wardGlow, wardBase.g * wardGlow, wardBase.b * wardGlow);
    const breathe = 1 + Math.sin(time * 1.8) * .12;
    spore.emissiveColor.set(sporeBase.r * breathe, sporeBase.g * breathe, sporeBase.b * breathe);
    const pulse = 1 + Math.sin(time * 2.4 + 1) * .15;
    crystal.emissiveColor.set(crystalBase.r * pulse, crystalBase.g * pulse, crystalBase.b * pulse);
    const dance = 1 + Math.sin(time * 11) * .16 + Math.sin(time * 23.7) * .09;
    emberGlow.emissiveColor.set(flameBase.r * dance, flameBase.g * dance, flameBase.b * dance);
    overlookFlame.scaling.setAll(dance);
    const giant = 1 + Math.sin(time * .5) * .07;
    planet.emissiveColor.set(planetBase.r * giant, planetBase.g * giant, planetBase.b * giant);
    const shimmer = 1 + Math.sin(time * 3.1) * .18;
    mireWater.emissiveColor.set(waterBase.r * shimmer, waterBase.g * shimmer, waterBase.b * shimmer);
    litBeacon.emissiveColor.set(litBase.r * pulse, litBase.g * pulse, litBase.b * pulse);
    for (const mote of motes) {
      mote.mesh.position.set(
        mote.bx + Math.sin(time * mote.sp + mote.ph) * 1.2,
        mote.by + Math.sin(time * mote.sp * 1.3 + mote.ph) * .5,
        mote.bz + Math.cos(time * mote.sp * .8 + mote.ph) * 1.2
      );
    }
  };
}


