import { Color3, DynamicTexture, MeshBuilder, StandardMaterial } from '../gravegain3dC/vendor/babylon-arena.js';
import { heightAt } from './simulation.js';
import { chapters } from './campaign.js';
import { towns } from './loot.js';
import { PLACES, placeById } from './world.js';
import { npcs } from './chronicle.js';
import { buildRoads, roadFactor } from './world-roads.js';
import { buildTowns } from './world-towns.js';
import { buildLandmarksAndShrines } from './world-landmarks.js';
import { buildEcology } from './world-ecology.js';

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
  const { CreateGround, CreateSphere } = MeshBuilder;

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

  // ---- Sky Atmosphere: Star dome & Giantess ----
  const starCanvas = new DynamicTexture('Night stars', { width: 512, height: 256 }, scene, true);
  {
    const sctx = starCanvas.getContext();
    sctx.fillStyle = '#000';
    sctx.fillRect(0, 0, 512, 256);
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 360; i++) {
      const brightness = 120 + Math.floor(rand() * 135);
      sctx.fillStyle = 'rgb(' + brightness + ',' + brightness + ',' + Math.min(255, brightness + 20) + ')';
      const size = rand() < .14 ? 2 : 1;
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
  const dome = place(CreateSphere('Star dome', { diameter: 2400, segments: 18 }, scene), starsMat, 0, 0, 0);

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

  const amberBase = palette.amber.emissiveColor.clone();
  const sporeBase = palette.spore.emissiveColor.clone();
  const crystalBase = palette.crystal.emissiveColor.clone();
  const flameBase = palette.emberGlow.emissiveColor.clone();
  const waterBase = palette.mireWater.emissiveColor.clone();
  const litBase = palette.litBeacon.emissiveColor.clone();
  const wardBase = palette.boundary.emissiveColor.clone();
  let starAlpha = 0;

  return function updateSites(time, chapter, skyPhase = 0) {
    updateLandmarks(time, chapter);

    const starTarget = [0.22, 1, 0][skyPhase] ?? 0;
    starAlpha += (starTarget - starAlpha) * .04;
    starsMat.alpha = starAlpha;
    dome.rotation.y = time * .004;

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
  };
}
