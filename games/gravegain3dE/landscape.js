import { Color3, DynamicTexture, GlowLayer, MeshBuilder, ShadowGenerator, StandardMaterial } from '../gravegain3dC/vendor/babylon-arena.js';
import { heightAt } from './simulation.js';
import { chapters } from './campaign.js';
import { towns } from './loot.js';
import { PLACES, placeById } from './world.js';
import { npcs } from './chronicle.js';
import { buildRoads, roadFactor } from './world-roads.js';
import { buildTowns } from './world-towns.js';
import { buildLandmarksAndShrines } from './world-landmarks.js';
import { buildEcology } from './world-ecology.js';
import { buildWorldDetail } from './world-detail.js';
import { buildResourceNodes } from './world-nodes.js';

const smooth = (edge0, edge1, x) => {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

function biomeColor(x, z, road) {
  // Base Vale mossy heath
  let r = 0.16, g = 0.31, b = 0.28;

  // Ember Highlands (west)
  const wHigh = smooth(-80, -240, x);
  r = r * (1 - wHigh) + 0.21 * wHigh;
  g = g * (1 - wHigh) + 0.19 * wHigh;
  b = b * (1 - wHigh) + 0.25 * wHigh;

  // Grove Reaches (east)
  const wGrove = smooth(80, 240, x);
  r = r * (1 - wGrove) + 0.13 * wGrove;
  g = g * (1 - wGrove) + 0.34 * wGrove;
  b = b * (1 - wGrove) + 0.24 * wGrove;

  // Southern Wastes
  const wWaste = smooth(-100, -260, z);
  r = r * (1 - wWaste) + 0.27 * wWaste;
  g = g * (1 - wWaste) + 0.21 * wWaste;
  b = b * (1 - wWaste) + 0.29 * wWaste;

  // Spore Mire (-240, -320)
  const dMire = Math.hypot(x + 240, z + 320);
  const wMire = 1 - smooth(24, 95, dMire);
  r = r * (1 - wMire) + 0.10 * wMire;
  g = g * (1 - wMire) + 0.25 * wMire;
  b = b * (1 - wMire) + 0.23 * wMire;

  // Moonstone Flats (240, -320)
  const dFlats = Math.hypot(x - 240, z + 320);
  const wFlats = 1 - smooth(24, 95, dFlats);
  r = r * (1 - wFlats) + 0.31 * wFlats;
  g = g * (1 - wFlats) + 0.29 * wFlats;
  b = b * (1 - wFlats) + 0.43 * wFlats;

  // Stone roads & trails
  if (road > 0) {
    const k = road * 0.86;
    r = r * (1 - k) + 0.39 * k;
    g = g * (1 - k) + 0.35 * k;
    b = b * (1 - k) + 0.33 * k;
  }

  // Border mountain crags outside +/-462
  const edge = Math.max(Math.abs(x), Math.abs(z));
  if (edge > 460) {
    const c = smooth(460, 495, edge);
    r = r * (1 - c) + 0.16 * c;
    g = g * (1 - c) + 0.15 * c;
    b = b * (1 - c) + 0.21 * c;
  }

  const variation = 0.88 + 0.08 * Math.sin(x * 0.07 + z * 0.06) + 0.06 * Math.cos(z * 0.11);
  return [r * variation, g * variation, b * variation, 1];
}

export function buildLandscape(scene) {
  const { CreateBox, CreateGround, CreateSphere } = MeshBuilder;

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

  const palette = {
    soil: paint('Heath', '#ffffff'),
    road: paint('Trail stone', '#82767d'),
    slate: paint('Highlands slate', '#424056'),
    leaves: paint('Grove foliage', '#237e70', .25),
    bark: paint('Grove bark', '#473d55'),
    amber: paint('Sparkite lantern', '#f3ad55', .9),
    crystal: paint('Moonstone', '#8f70ec', .48),
    spore: paint('Grove spores', '#70e6c9', .72),
    coldBeacon: paint('Dormant beacon', '#436776', .15),
    litBeacon: paint('Restored beacon', '#7fffe0', 1),
    bone: paint('Bone pale', '#e8e0d0', .12),
    mireWater: paint('Mire water', '#1d4a4a', .2),
    emberGlow: paint('Ember glow', '#ff7a3c', .85),
    darkHollow: paint('Hollow dark', '#14101c'),
    boundary: paint('City ward markers', '#78d6fa', .75),
    boundaryPost: paint('City ward posts', '#393747')
  };

  // Full 1000m x 1000m (1 km²) terrain with 220 subdivisions (~4.5m vertex spacing).
  const terrain = place(
    CreateGround('MoonRock heath', { width: 1000, height: 1000, subdivisions: 220, updatable: true }, scene),
    palette.soil, 0, 0, 0
  );
  terrain.isPickable = true;
  const positions = terrain.getVerticesData('position');
  const normals = terrain.getVerticesData('normal');
  const colors = [];
  for (let index = 0; index < positions.length; index += 3) {
    const x = positions[index];
    const z = positions[index + 2];
    positions[index + 1] = heightAt(x, z);
    const dx = (heightAt(x + .25, z) - heightAt(x - .25, z)) * 2;
    const dz = (heightAt(x, z + .25) - heightAt(x, z - .25)) * 2;
    const length = Math.hypot(dx, 1, dz);
    normals.set([-dx / length, 1 / length, -dz / length], index);
    const [r, g, b, a] = biomeColor(x, z, roadFactor(x, z));
    colors.push(r, g, b, a);
  }
  terrain.updateVerticesData('position', positions, true);
  terrain.updateVerticesData('normal', normals);
  terrain.setVerticesData('color', colors);

  const helpers = {
    MeshBuilder, place, paint, heightAt, towns, chapters, places: PLACES, placeById, npcs
  };

  buildTowns(scene, palette, helpers);
  buildRoads(scene, palette, helpers);
  const updateLandmarks = buildLandmarksAndShrines(scene, palette, helpers);
  buildEcology(scene, palette, helpers);
  const updateDetail = buildWorldDetail(scene, palette, helpers);
  const updateNodes = buildResourceNodes(scene, palette, helpers);

  // ---- Sky Atmosphere: Giantess (stars are baked into the sky gradient) ----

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
  place(CreateSphere('Giantess', { diameter: 280, segments: 32 }, scene), planet, 180, 250, 1080).rotation.z = -.28;

  // ---- Cinematic light: follow shadows, bloom, sky, sun, grade ----
  const sunLight = scene.lights.find(l => l.getClassName && l.getClassName() === 'DirectionalLight') || null;
  if (sunLight && sunLight.autoCalcShadowZBounds !== undefined) sunLight.autoCalcShadowZBounds = true;
  const shadowGen = sunLight ? new ShadowGenerator(2048, sunLight) : null;
  if (shadowGen) {
    shadowGen.usePercentageCloserFiltering = true;
    shadowGen.setDarkness(0.32);
    shadowGen.bias = 0.002;
  }
  terrain.receiveShadows = true;
  for (const mesh of scene.meshes) {
    try {
      const name = mesh.name || '';
      if (/heath|dome|giantess|beam|water|pool|pond|mire/i.test(name)) continue;
      if (typeof mesh.getBoundingInfo !== 'function') continue;
      const e = mesh.getBoundingInfo().boundingBox.extendSize;
      const s = Math.max(e.x, e.y, e.z);
      if (s > 1 && s < 60 && shadowGen) shadowGen.addShadowCaster(mesh);
    } catch {}
  }
  const glow = new GlowLayer('Moon glow', scene, { mainTextureRatio: 0.5, blurKernelSize: 64 });
  glow.intensity = 0.55;
  try {
    const grade = scene.imageProcessingConfiguration;
    grade.toneMappingEnabled = true;
    grade.toneMappingType = 2;
    grade.contrast = 1.08;
  } catch {}
  palette.mireWater.specularColor = new Color3(1, 1, 1);
  palette.mireWater.specularPower = 128;
  palette.crystal.specularColor = new Color3(1, 1, 1);
  palette.crystal.specularPower = 96;

  // Gradient sky dome, repainted when the hour turns.
  const skyCanvas = new DynamicTexture('Sky gradient', { width: 256, height: 256 }, scene, true);
  const skyMat = paint('Sky dome', '#000000');
  skyMat.emissiveColor = new Color3(1, 1, 1);
  skyMat.emissiveTexture = skyCanvas;
  skyMat.disableLighting = true;
  skyMat.backFaceCulling = false;
  place(CreateSphere('Sky dome', { diameter: 2800, segments: 18 }, scene), skyMat, 0, 0, 0);
  const SKY_STOPS = [
    ['#241a3e', '#7a4a72', '#c9768f', '#e8a06a'],
    ['#02040a', '#0a1428', '#1a2c52', '#060a14'],
    ['#3f7fb8', '#9cc4de', '#e8ddb0', '#6a7a88']
  ];
  let skyPainted = -1;
  function paintSky(phase) {
    skyPainted = phase;
    const ctx = skyCanvas.getContext();
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    const stops = SKY_STOPS[phase] || SKY_STOPS[0];
    g.addColorStop(0, stops[0]);
    g.addColorStop(0.46, stops[1]);
    g.addColorStop(0.56, stops[2]);
    g.addColorStop(0.66, stops[3]);
    g.addColorStop(1, stops[3]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    if (phase === 1) {
      let seed = 1234567;
      const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 220; i++) {
        const y = Math.floor(rand() * 150);
        const brightness = 130 + Math.floor(rand() * 125);
        ctx.fillStyle = 'rgb(' + brightness + ',' + brightness + ',' + Math.min(255, brightness + 25) + ')';
        ctx.fillRect(Math.floor(rand() * 256), y, rand() < .15 ? 2 : 1, 1);
      }
    }
    skyCanvas.update();
  }
  paintSky(0);

  // The visible sun, riding the sky ahead of the hero.
  const sunMat = paint('Sun disc', '#fff2cc', 1);
  sunMat.disableLighting = true;
  const sunBase = sunMat.emissiveColor.clone();
  const sunDisc = place(CreateSphere('Sun disc', { diameter: 70, segments: 12 }, scene), sunMat, 500, 380, 700);
  const SUN_TINTS = [new Color3(1, .62, .38), new Color3(.35, .5, .8), new Color3(1, .93, .75)];

  // Rising embers over the hot places of the world.
  const emberProto = place(CreateSphere('Ember proto', { diameter: .24, segments: 5 }, scene), palette.emberGlow, 0, -140, 0);
  const emberSources = [
    [chapters[0].x, chapters[0].z, 8, 10],
    [placeById('overlook').x, placeById('overlook').z, 6, 5],
    [150, -150, 8, 6],
    [chapters[2].x, chapters[2].z, 8, 7]
  ];
  const embers = [];
  emberSources.forEach(([ex, ez, count, range], si) => {
    for (let i = 0; i < count; i++) {
      const ember = place(emberProto.createInstance('Rising ember'), palette.emberGlow, ex, 1, ez);
      embers.push({ mesh: ember, bx: ex, bz: ez, by: heightAt(ex, ez) + 1, speed: .14 + ((si * 7 + i * 13) % 10) / 60, phase: (si * 3 + i) * 1.31, range, drift: 1 + (i % 3) * .5 });
    }
  });

  // Fireflies own the night in the green places.
  const fireflyMat = paint('Firefly', '#d8f0b0', 1);
  const fireflyProto = place(CreateSphere('Firefly proto', { diameter: .16, segments: 5 }, scene), fireflyMat, 0, -140, 0);
  const fireflies = [];
  for (const [cx, cz, spread] of [[200, 120, 70], [-40, 40, 50], [-240, -300, 60]]) {
    for (let i = 0; i < 8; i++) {
      const fly = place(fireflyProto.createInstance('Firefly'), fireflyMat, cx, 2, cz);
      fireflies.push({ mesh: fly, cx, cz, spread: spread * (.5 + ((i * 37) % 50) / 100), speed: .4 + ((i * 29) % 30) / 60, phase: i * 2.4 });
    }
  }

  // 3D spore-rain: streaks falling in a box that travels with the hero.
  const rainMat = paint('Rain streak', '#9fc8dd', .55);
  const rainProto = place(CreateBox('Rain streak proto', { width: .1, height: 1.9, depth: .1 }, scene), rainMat, 0, -140, 0);
  const rainOffsets = [];
  for (let i = 0; i < 60; i++) {
    rainOffsets.push({ dx: ((i * 173) % 72) - 36, dz: ((i * 311) % 72) - 36, off: (i * 17) % 32 });
    place(rainProto.createInstance('Rain streak'), rainMat, 0, -140, 0);
  }
  const rainMeshes = scene.meshes.filter(m => m.name === 'Rain streak');

  const amberBase = palette.amber.emissiveColor.clone();
  const sporeBase = palette.spore.emissiveColor.clone();
  const crystalBase = palette.crystal.emissiveColor.clone();
  const flameBase = palette.emberGlow.emissiveColor.clone();
  const waterBase = palette.mireWater.emissiveColor.clone();
  const litBase = palette.litBeacon.emissiveColor.clone();
  const wardBase = palette.boundary.emissiveColor.clone();

  const siteFx = {
    setHigh(on) {
      scene.shadowsEnabled = on;
      glow.intensity = on ? 0.55 : 0;
    },
    addCaster(mesh) {
      if (shadowGen && mesh) shadowGen.addShadowCaster(mesh);
    }
  };

  function updateSites(time, chapter, skyPhase = 0, world = null) {
    updateLandmarks(time, chapter);
    updateDetail(time);
    updateNodes(time, world);
    const focus = world?.player ?? { x: 0, z: 0 };
    const raining = !!world?.chronicle?.rain;

    if (skyPainted !== skyPhase) paintSky(skyPhase);
    if (sunLight) sunLight.position.set(focus.x + 60, 90, focus.z - 40);
    sunDisc.position.set(focus.x + 520, 360, focus.z + 720);
    sunDisc.setEnabled(skyPhase !== 1);
    const tint = SUN_TINTS[skyPhase] || SUN_TINTS[0];
    sunMat.emissiveColor.set(tint[0], tint[1], tint[2]);
    for (const ember of embers) {
      const t = (time * ember.speed + ember.phase) % 1;
      ember.mesh.position.set(
        ember.bx + Math.sin(time * 1.7 + ember.phase) * ember.drift,
        ember.by + t * ember.range,
        ember.bz + Math.cos(time * 1.3 + ember.phase) * ember.drift
      );
      ember.mesh.scaling.setAll(.5 + .9 * (1 - t));
    }
    for (const fly of fireflies) {
      fly.mesh.setEnabled(skyPhase === 1);
      if (skyPhase !== 1) continue;
      const a = time * fly.speed + fly.phase;
      const bx = fly.cx + Math.cos(a) * fly.spread;
      const bz = fly.cz + Math.sin(a * 1.2) * fly.spread;
      fly.mesh.position.set(bx, heightAt(bx, bz) + 1.6 + Math.sin(time * 2.4 + fly.phase) * .6, bz);
    }
    const groundY = heightAt(focus.x, focus.z);
    for (let i = 0; i < rainMeshes.length; i++) {
      const mesh = rainMeshes[i];
      mesh.setEnabled(raining);
      if (!raining) continue;
      const o = rainOffsets[i];
      mesh.position.set(focus.x + o.dx, groundY + 26 - ((time * 42 + o.off) % 30), focus.z + o.dz);
      mesh.rotation.z = .16;
    }

    const flick = 1 + Math.sin(time * 7.3) * .06 + Math.sin(time * 13.7) * .04;
    palette.amber.emissiveColor.set(amberBase.r * flick, amberBase.g * flick, amberBase.b * flick);
    const wardGlow = 1 + Math.sin(time * 2.1) * .18 + Math.sin(time * 5.4) * .08;
    palette.boundary.emissiveColor.set(wardBase.r * wardGlow, wardBase.g * wardGlow, wardBase.b * wardGlow);
    const breathe = 1 + Math.sin(time * 1.8) * .12;
    palette.spore.emissiveColor.set(sporeBase.r * breathe, sporeBase.g * breathe, sporeBase.b * breathe);
    const pulse = 1 + Math.sin(time * 2.4 + 1) * .15;
    palette.crystal.emissiveColor.set(crystalBase.r * pulse, crystalBase.g * pulse, crystalBase.b * pulse);
    const dance = 1 + Math.sin(time * 11) * .16 + Math.sin(time * 23.7) * .09;
    palette.emberGlow.emissiveColor.set(flameBase.r * dance, flameBase.g * dance, flameBase.b * dance);
    const giant = 1 + Math.sin(time * .5) * .07;
    planet.emissiveColor.set(planetBase.r * giant, planetBase.g * giant, planetBase.b * giant);
    const shimmer = 1 + Math.sin(time * 3.1) * .18;
    palette.mireWater.emissiveColor.set(waterBase.r * shimmer, waterBase.g * shimmer, waterBase.b * shimmer);
    palette.litBeacon.emissiveColor.set(litBase.r * pulse, litBase.g * pulse, litBase.b * pulse);
  }
  updateSites.fx = siteFx;
  return updateSites;
}
