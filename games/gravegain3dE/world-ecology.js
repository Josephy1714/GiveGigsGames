import { roadFactor } from './world-roads.js';

// Full 1 km² biome ecology scatter using Babylon instanced meshes for minimal draw calls.
export function buildEcology(scene, palette, helpers) {
  const { CreateCylinder, CreateSphere } = helpers.MeshBuilder;
  const { place, heightAt, towns, chapters, places } = helpers;
  const { bark, leaves, slate, crystal, spore, bone, amber } = palette;

  const trunk = place(CreateCylinder('Eco trunk proto', { diameterTop: .18, diameterBottom: .62, height: 3.6, tessellation: 6 }, scene), bark, 0, -120, 0);
  const canopy = place(CreateSphere('Eco canopy proto', { diameter: 3.4, segments: 5 }, scene), leaves, 0, -120, 0);
  const bush = place(CreateSphere('Eco shrub proto', { diameter: 1.5, segments: 5 }, scene), leaves, 0, -120, 0);
  const rock = place(CreateSphere('Eco rock proto', { diameter: 2.8, segments: 4 }, scene), slate, 0, -120, 0);
  const spire = place(CreateCylinder('Eco spire proto', { diameterTop: .2, diameterBottom: 1.4, height: 4.5, tessellation: 5 }, scene), slate, 0, -120, 0);
  const shard = place(CreateCylinder('Eco moonstone proto', { diameterTop: 0, diameterBottom: .72, height: 2.0, tessellation: 5 }, scene), crystal, 0, -120, 0);
  const flower = place(CreateSphere('Eco glowcap proto', { diameter: .52, segments: 5 }, scene), spore, 0, -120, 0);
  const stem = place(CreateCylinder('Eco mushroom stem proto', { diameter: .22, height: 1.3, tessellation: 5 }, scene), bone, 0, -120, 0);
  const boneSpire = place(CreateCylinder('Eco bone proto', { diameterTop: .08, diameterBottom: .55, height: 3.2, tessellation: 5 }, scene), bone, 0, -120, 0);
  const sparkVein = place(CreateCylinder('Eco sparkite proto', { diameterTop: .05, diameterBottom: .58, height: 1.6, tessellation: 5 }, scene), amber, 0, -120, 0);

  let seed = 1337;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function isClear(x, z) {
    if (roadFactor(x, z) > 0.22) return false;
    for (const town of towns) {
      const r = town.radius + 7;
      if ((x - town.x) ** 2 + (z - town.z) ** 2 < r * r) return false;
    }
    for (const site of chapters) {
      if ((x - site.x) ** 2 + (z - site.z) ** 2 < 18 * 18) return false;
    }
    for (const p of places) {
      if (p.kind !== 'town' && (x - p.x) ** 2 + (z - p.z) ** 2 < 14 * 14) return false;
    }
    return true;
  }

  function treeAt(x, z) {
    const s = .85 + rand() * 1.15;
    const g = heightAt(x, z);
    place(trunk.createInstance('Eco trunk'), bark, x, g + 1.8 * s, z).scaling.setAll(s);
    place(canopy.createInstance('Eco crown'), leaves, x, g + 4.1 * s, z).scaling.set(s * 1.05, s * 1.25, s * 1.05);
    if (rand() < .45) {
      const b = place(bush.createInstance('Eco shrub'), leaves, x + (rand() - .5) * 2.2, g + .45 * s, z + (rand() - .5) * 2.2);
      b.scaling.set(s * .8, s * .55, s * .8);
    }
  }

  function rockAt(x, z, tall = false) {
    const s = .75 + rand() * 1.35;
    const g = heightAt(x, z);
    const b = place(rock.createInstance('Eco boulder'), slate, x, g + .28 * s, z);
    b.scaling.set(s * 1.35, s * .72, s);
    b.rotation.y = rand() * Math.PI;
    if (tall) {
      const sp = place(spire.createInstance('Eco spire'), slate, x + (rand() - .5) * 1.4, g + 1.8 * s, z + (rand() - .5) * 1.4);
      sp.scaling.set(s * .85, s * (0.9 + rand() * .6), s * .85);
      sp.rotation.z = (rand() - .5) * .25;
    }
  }

  function crystalAt(x, z, isAmber = false) {
    const s = .7 + rand() * 1.1;
    const g = heightAt(x, z);
    const m = place((isAmber ? sparkVein : shard).createInstance(isAmber ? 'Spark vein' : 'Moon shard'), isAmber ? amber : crystal, x, g + .75 * s, z);
    m.rotation.z = (rand() - .5) * .65;
    m.rotation.y = rand() * Math.PI;
    m.scaling.setAll(s);
  }

  function glowAt(x, z, giant = false) {
    const s = (.6 + rand() * .85) * (giant ? 1.8 : 1);
    const g = heightAt(x, z);
    if (giant) {
      place(stem.createInstance('Eco stem'), bone, x, g + .6 * s, z).scaling.setAll(s);
      place(flower.createInstance('Eco cap'), spore, x, g + 1.28 * s, z).scaling.set(s * 1.6, s * .65, s * 1.6);
    } else {
      place(flower.createInstance('Eco glowcap'), spore, x, g + .14 * s, z).scaling.set(s, s * .5, s);
    }
  }

  function boneAt(x, z) {
    const s = .75 + rand() * 1.1;
    const g = heightAt(x, z);
    const b = place(boneSpire.createInstance('Waste bone'), bone, x, g + 1.35 * s, z);
    b.rotation.z = (rand() - .5) * .45;
    b.rotation.x = (rand() - .5) * .3;
    b.scaling.setAll(s);
  }

  function scatterRegion(target, predicate, placeFn) {
    let placed = 0;
    for (let i = 0; i < target * 40 && placed < target; i++) {
      const x = (rand() * 2 - 1) * 468;
      const z = (rand() * 2 - 1) * 468;
      if (!predicate(x, z) || !isClear(x, z)) continue;
      placeFn(x, z);
      placed++;
    }
  }

  // 1. Grove Reaches (east): lush forests, undergrowth, glowcaps
  scatterRegion(360, (x, z) => x > 105 && z > -240, (x, z) => {
    treeAt(x, z);
    if (rand() < .35) glowAt(x + 1.5, z - 1.2, false);
  });

  // 2. Ember Highlands (west): craggy slate boulders, basalt spires, sparkite & moonstone veins, hardy pines
  scatterRegion(260, (x, z) => x < -105 && z > -230, (x, z) => {
    rockAt(x, z, rand() < .32);
    if (rand() < .3) crystalAt(x + 1.2, z + .5, rand() < .45);
  });
  scatterRegion(90, (x, z) => x < -120 && z > -180, treeAt);

  // 3. Three Roads Vale (central & northern upland): scattered meadow trees, boulders, roadside glowcaps
  scatterRegion(170, (x, z) => Math.abs(x) <= 115 && z > -150 && z < 410, (x, z) => {
    if (rand() < .72) treeAt(x, z);
    else rockAt(x, z, false);
    if (rand() < .4) glowAt(x - 1.2, z + .9, false);
  });

  // 4. Southern Wastes: rugged crags & weathered bone spires
  scatterRegion(190, (x, z) => z <= -150 && Math.abs(x) <= 185, (x, z) => {
    if (rand() < .55) rockAt(x, z, rand() < .35);
    else boneAt(x, z);
  });

  // 5. Moonstone Flats (south-east): abundant moonstone shards & crater rocks
  scatterRegion(110, (x, z) => x > 120 && z <= -210, (x, z) => {
    crystalAt(x, z, false);
    if (rand() < .4) rockAt(x + 1.8, z - 1.4, false);
  });

  // 6. Spore Mire (south-west): giant glowcaps, twisted snags, glowing marsh flora
  scatterRegion(140, (x, z) => x < -120 && z <= -210, (x, z) => {
    glowAt(x, z, rand() < .35);
    if (rand() < .25) rockAt(x + 1.5, z + 1.1, false);
  });

  // 7. Outer Perimeter Mountain Ring Crags (472..495) framing the 1 km² boundary
  for (let i = 0; i < 180; i++) {
    const side = i % 4;
    const t = -485 + (i / 180) * 970 + (rand() - .5) * 18;
    const d = 474 + rand() * 20;
    const x = side === 0 ? d : side === 1 ? -d : t;
    const z = side === 2 ? d : side === 3 ? -d : t;
    rockAt(x, z, true);
  }
}
