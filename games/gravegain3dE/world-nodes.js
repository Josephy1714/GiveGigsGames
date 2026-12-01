import { RESOURCE_NODES } from './professions.js';
import { DUNGEONS } from './activities.js';

// Builds 3D instanced resource nodes (mining, woodcutting, fishing, herbalism)
// and 3 Dungeon Portals across the 1 km² world.
export function buildResourceNodes(scene, palette, helpers) {
  const { CreateBox, CreateCylinder, CreateSphere, CreateTorus } = helpers.MeshBuilder;
  const { place, paint, heightAt } = helpers;
  const { slate, bark, amber, crystal, spore, leaves } = palette;

  const fishMat = paint('Fishing ripple', '#78d6fa', .85);
  const timberGlow = paint('Harvest timber', '#4fc9a7', .45);
  const portalMat = paint('Dungeon portal', '#b478ff', .95);
  const portalCoreMat = paint('Dungeon vortex', '#461b7e', .9);
  portalCoreMat.alpha = .65;
  portalCoreMat.backFaceCulling = false;

  // Instanced prototypes
  const rockBase = place(CreateSphere('Node rock proto', { diameter: 1.7, segments: 5 }, scene), slate, 0, -120, 0);
  const veinSpark = place(CreateCylinder('Node sparkite proto', { diameterTop: 0, diameterBottom: .55, height: 1.35, tessellation: 5 }, scene), amber, 0, -120, 0);
  const veinMoon = place(CreateCylinder('Node moon proto', { diameterTop: 0, diameterBottom: .55, height: 1.45, tessellation: 5 }, scene), crystal, 0, -120, 0);
  const logTrunk = place(CreateCylinder('Node log proto', { diameterTop: .35, diameterBottom: .7, height: 2.8, tessellation: 6 }, scene), bark, 0, -120, 0);
  const logCrown = place(CreateSphere('Node crown proto', { diameter: 2.3, segments: 5 }, scene), timberGlow, 0, -120, 0);
  const fishRing = place(CreateTorus('Node fish ring proto', { diameter: 2.2, thickness: .09, tessellation: 20 }, scene), fishMat, 0, -120, 0);
  const fishPost = place(CreateCylinder('Node fish post proto', { diameter: .14, height: 1.3, tessellation: 6 }, scene), bark, 0, -120, 0);
  const herbBulb = place(CreateSphere('Node herb proto', { diameter: .52, segments: 6 }, scene), spore, 0, -120, 0);
  const herbLeaf = place(CreateBox('Node leaf proto', { width: .5, height: .12, depth: .22 }, scene), leaves, 0, -120, 0);

  const nodeViews = [];
  for (const node of RESOURCE_NODES) {
    const y = heightAt(node.x, node.z);
    const meshes = [];
    if (node.skill === 'mining') {
      const base = place(rockBase.createInstance('Ore rock'), slate, node.x, y + .25, node.z);
      base.scaling.set(1.2, .75, 1.1);
      const proto = node.yieldId === 'moon_ore' ? veinMoon : veinSpark;
      const mat = node.yieldId === 'moon_ore' ? crystal : amber;
      const v1 = place(proto.createInstance('Ore vein'), mat, node.x + .25, y + .85, node.z);
      v1.rotation.z = -.32;
      const v2 = place(proto.createInstance('Ore vein 2'), mat, node.x - .25, y + .7, node.z + .25);
      v2.rotation.z = .35;
      meshes.push({ mesh: v1, baseY: y + .85, pulse: true }, { mesh: v2, baseY: y + .7, pulse: true }, { mesh: base, baseY: y + .25 });
    } else if (node.skill === 'woodcutting') {
      const tr = place(logTrunk.createInstance('Harvest trunk'), bark, node.x, y + 1.35, node.z);
      const cr = place(logCrown.createInstance('Harvest crown'), timberGlow, node.x, y + 3.0, node.z);
      cr.scaling.set(1.05, 1.15, 1.05);
      meshes.push({ mesh: cr, baseY: y + 3.0, pulse: true }, { mesh: tr, baseY: y + 1.35 });
    } else if (node.skill === 'fishing') {
      const ring = place(fishRing.createInstance('Fish ring'), fishMat, node.x, y + .16, node.z);
      const post = place(fishPost.createInstance('Fish post'), bark, node.x + 1.2, y + .65, node.z);
      post.rotation.z = -.25;
      meshes.push({ mesh: ring, baseY: y + .16, ring: true }, { mesh: post, baseY: y + .65 });
    } else {
      const b1 = place(herbBulb.createInstance('Herb bloom'), spore, node.x, y + .38, node.z);
      const l1 = place(herbLeaf.createInstance('Herb leaf'), leaves, node.x + .25, y + .18, node.z);
      l1.rotation.y = .6;
      const l2 = place(herbLeaf.createInstance('Herb leaf 2'), leaves, node.x - .25, y + .18, node.z + .15);
      l2.rotation.y = -1.1;
      meshes.push({ mesh: b1, baseY: y + .38, pulse: true }, { mesh: l1, baseY: y + .18 }, { mesh: l2, baseY: y + .18 });
    }
    nodeViews.push({ id: node.id, meshes });
  }

  // 3 Dungeon Portal Archways positioned beside their landmark anchors (within 12m enter range)
  const portals = [];
  for (const dg of DUNGEONS) {
    const px = dg.x + 8;
    const pz = dg.z + 5;
    const py = heightAt(px, pz);
    for (const side of [-1, 1]) {
      place(CreateBox(dg.name + ' pillar', { width: .85, height: 4.4, depth: .85 }, scene), slate, px + side * 2.1, py + 2.2, pz);
      place(CreateSphere(dg.name + ' orb', { diameter: .5, segments: 6 }, scene), portalMat, px + side * 2.1, py + 4.65, pz);
    }
    place(CreateBox(dg.name + ' arch', { width: 5.2, height: .65, depth: .9 }, scene), slate, px, py + 4.4, pz);
    const torus = place(CreateTorus(dg.name + ' portal', { diameter: 3.4, thickness: .24, tessellation: 24 }, scene), portalMat, px, py + 2.2, pz);
    const disc = place(CreateCylinder(dg.name + ' vortex', { diameter: 3.1, height: .08, tessellation: 20 }, scene), portalCoreMat, px, py + 2.2, pz);
    disc.rotation.x = Math.PI / 2;
    portals.push({ torus, disc, baseY: py + 2.2 });
  }

  return function updateNodes(time, world) {
    const cooldowns = world?.professions?.cooldowns;
    for (const nv of nodeViews) {
      const depleted = Boolean(cooldowns && (cooldowns[nv.id] || 0) > 0);
      for (const part of nv.meshes) {
        if (depleted) {
          part.mesh.position.y = part.baseY - 4;
        } else if (part.ring) {
          part.mesh.position.y = part.baseY + Math.sin(time * 2.5) * .04;
          const s = .92 + Math.sin(time * 3) * .12;
          part.mesh.scaling.set(s, 1, s);
        } else if (part.pulse) {
          part.mesh.position.y = part.baseY + Math.sin(time * 2 + part.baseY) * .06;
        } else {
          part.mesh.position.y = part.baseY;
        }
      }
    }
    for (let i = 0; i < portals.length; i++) {
      const p = portals[i];
      p.torus.rotation.z = time * .9 + i;
      p.torus.position.y = p.baseY + Math.sin(time * 2 + i) * .12;
      p.disc.position.y = p.torus.position.y;
      const s = .95 + Math.sin(time * 3.5 + i) * .06;
      p.disc.scaling.set(s, 1, s);
    }
  };
}
