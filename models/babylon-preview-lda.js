/**
 * Babylon → Three preview bridge for Last Days: Apocalypse (uses LDA Babylon 9.37 bundle).
 * Mirrors models/babylon-preview.js but imports Engine/Scene from the LDA vendor.
 */

import { Engine, Scene } from '../games/last-days-apocalypse/vendor/babylon-lda.js';

function convertMeshes(THREE, meshes, includeDisabled = false) {
  const group = new THREE.Group();
  const geometries = new Map();
  const materials = new Map();
  const textures = new Map();
  const mirror = new THREE.Matrix4().makeScale(1, 1, -1);
  const matrix = new THREE.Matrix4();
  const color = (rgb, fallback) => (rgb ? new THREE.Color(rgb.r, rgb.g, rgb.b) : new THREE.Color(fallback));

  for (const mesh of meshes) {
    if (!mesh.isVisible || (!includeDisabled && !mesh.isEnabled()) || mesh.visibility <= 0) continue;
    const source = mesh.sourceMesh || mesh;
    const key = source.geometry;
    if (!key) continue;
    if (!geometries.has(key)) {
      const geometry = new THREE.BufferGeometry();
      for (const [kind, attribute, size] of [['position', 'position', 3], ['normal', 'normal', 3], ['uv', 'uv', 2]]) {
        const data = source.getVerticesData(kind);
        if (!data) continue;
        const values = Float32Array.from(data);
        if (size === 3) {
          for (let i = 2; i < values.length; i += 3) values[i] *= -1;
        }
        geometry.setAttribute(attribute, new THREE.BufferAttribute(values, size));
      }
      const indices = source.getIndices();
      if (indices?.length) geometry.setIndex(Array.from(indices));
      if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();
      geometries.set(key, geometry);
    }

    const material = mesh.material || source.material;
    if (!materials.has(material)) {
      const texture = material?.diffuseTexture || material?.albedoTexture || material?.emissiveTexture;
      if (texture?.getContext && !textures.has(texture)) {
        const input = texture.getContext().canvas;
        const canvas = document.createElement('canvas');
        canvas.width = input.width;
        canvas.height = input.height;
        canvas.getContext('2d').drawImage(input, 0, 0);
        const map = new THREE.CanvasTexture(canvas);
        map.encoding = THREE.sRGBEncoding;
        textures.set(texture, map);
      }
      const opacity = material?.alpha ?? 1;
      const map = textures.get(texture);
      const emissive = color(material?.emissiveColor, 0x000000);
      const Material = material?.disableLighting ? THREE.MeshBasicMaterial : THREE.MeshStandardMaterial;
      const properties = {
        color: Material === THREE.MeshBasicMaterial && !map && emissive.getHex()
          ? emissive
          : color(material?.diffuseColor || material?.albedoColor, 0xb0b0b0),
        side: material?.backFaceCulling === false ? THREE.DoubleSide : THREE.FrontSide,
        opacity,
        transparent: opacity < 1 || Boolean(map && texture.hasAlpha),
        map: map || null,
      };
      if (Material === THREE.MeshStandardMaterial) {
        properties.emissive = emissive;
        properties.roughness = material?.roughness ?? 0.65;
        properties.metalness = material?.metallic ?? (material?.specularColor?.r > 0.2 ? 0.35 : 0.05);
        if (map && texture === material?.emissiveTexture) properties.emissiveMap = map;
      }
      materials.set(material, new Material(properties));
    }

    const geometry = geometries.get(key);
    const paint = materials.get(material);
    const world = mesh.computeWorldMatrix(true).toArray();
    const instances = source.thinInstanceCount > 0 ? source.thinInstanceGetWorldMatrices() : [];
    const object = instances.length
      ? new THREE.InstancedMesh(geometry, paint, instances.length)
      : new THREE.Mesh(geometry, paint);
    object.name = mesh.name;
    object.matrixAutoUpdate = false;
    object.matrix.fromArray(world).premultiply(mirror).multiply(mirror);
    object.matrixWorldNeedsUpdate = true;

    if (instances.length) {
      const bounds = new THREE.Box3();
      const instanceBounds = new THREE.Box3();
      geometry.computeBoundingBox();
      instances.forEach((instance, index) => {
        matrix.fromArray(instance.toArray()).premultiply(mirror).multiply(mirror);
        object.setMatrixAt(index, matrix);
        bounds.union(instanceBounds.copy(geometry.boundingBox).applyMatrix4(matrix));
      });
      object.geometry = geometry.clone();
      object.geometry.boundingBox = bounds;
      object.frustumCulled = false;
    }
    group.add(object);
  }
  return group;
}

let engine;
export async function buildPreviewLda(THREE, build, includeDisabled) {
  engine ||= new Engine(document.createElement('canvas'), false);
  const scene = new Scene(engine);
  try {
    const selection = await build(scene);
    const group = convertMeshes(THREE, selection || scene.meshes, includeDisabled);
    if (!group.children.length) throw new Error('LDA builder produced no visible meshes.');
    return group;
  } finally {
    scene.dispose();
  }
}
