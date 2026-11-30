import { Color3, DynamicTexture, MeshBuilder, StandardMaterial, TransformNode } from '../gravegain3dC/vendor/babylon-arena.js';
import { applyOutfit, outfitStamp } from './outfit.js';

export function createModelLibrary(scene) {
  const materials = new Map();
  const textures = new Map();

  function paint(source) {
    if (materials.has(source)) return materials.get(source);
    const material = new StandardMaterial(source.name || 'GraveGain model material', scene);
    material.diffuseColor = new Color3(source.color.r, source.color.g, source.color.b);
    if (source.emissive) {
      const { r, g, b } = source.emissive;
      material.emissiveColor = new Color3(r, g, b).scale(source.emissiveIntensity);
    }
    material.specularColor = new Color3(.25, .25, .25);
    material.alpha = source.opacity;
    material.backFaceCulling = false;
    const image = source.map?.image;
    if (image && !textures.has(image)) {
      const texture = new DynamicTexture('GraveGain model texture', image, scene, true);
      texture.update(source.map.flipY);
      textures.set(image, texture);
    }
    if (image) material.diffuseTexture = textures.get(image);
    materials.set(source, material);
    return material;
  }

  function mirror(part, parent, parts) {
    const mesh = part.isMesh;
    const node = mesh ? MeshBuilder.CreateBox('GraveGain part', {}, scene) : new TransformNode('GraveGain joint', scene);
    if (mesh) {
      const geometry = part.geometry;
      for (const attribute of ['position', 'normal', 'uv']) {
        const data = geometry.getAttribute(attribute);
        if (data) node.setVerticesData(attribute, data.array);
      }
      node.setIndices(geometry.index?.array || Array.from({ length: geometry.attributes.position.count }, (_, i) => i));
      node.material = paint(part.material);
      node.isPickable = false;
    }
    node.parent = parent;
    parts.push([part, node]);
    for (const child of part.children) mirror(child, node, parts);
    return node;
  }

  function sync(parts) {
    for (const [part, node] of parts) {
      node.position.copyFromFloats(part.position.x, part.position.y, part.position.z);
      node.scaling.copyFromFloats(part.scale.x, part.scale.y, part.scale.z);
      node.rotationQuaternion ||= node.rotation.toQuaternion();
      node.rotationQuaternion.copyFromFloats(part.quaternion.x, part.quaternion.y, part.quaternion.z, part.quaternion.w);
      if (node.isVisible !== undefined) node.isVisible = part.visible !== false;
    }
  }

  return function build(id) {
    const definition = window.GGG_MODEL_CATALOG.find(entry => entry.id === id);
    const source = definition.build(window.THREE);
    const root = new TransformNode(id, scene);
    const parts = [];
    mirror(source, root, parts);
    let gearParts = [];
    let gearStamp = '';

    function findBabylon(threeNode) {
      for (const [part, node] of parts) if (part === threeNode) return node;
      for (const [part, node] of gearParts) if (part === threeNode) return node;
      return null;
    }

    function refreshGear(gear) {
      const stamp = outfitStamp(gear);
      if (stamp === gearStamp) return;
      for (const [, node] of gearParts) node.dispose();
      gearParts = [];
      applyOutfit(source, gear);
      for (const piece of source.userData.moonrockGear || []) {
        mirror(piece, findBabylon(piece.parent) || root, gearParts);
      }
      gearStamp = stamp;
      sync(gearParts);
    }

    return {
      root,
      source,
      setGear(gear) {
        refreshGear(gear);
      },
      animate(time, animation, state) {
        source.userData.animate(time, animation, state);
        sync(parts);
        sync(gearParts);
      }
    };
  };
}
