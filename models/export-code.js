export function formatModelCode(THREE, model, root) {
  const geometries = new Map();
  const originals = [];
  const hasAnimation = typeof root.userData.animate === 'function';

  try {
    root.traverse(object => {
      originals.push({ object, geometry: object.geometry, userData: object.userData });
      // Live animation callbacks and their rig references aren't part of the mesh data.
      object.userData = {};
      const geometry = object.geometry;
      // Primitive constructors serialize their parameters instead of their edited vertices.
      if (geometry?.parameters) {
        if (!geometries.has(geometry)) {
          geometries.set(geometry, new THREE.BufferGeometry().copy(geometry));
        }
        object.geometry = geometries.get(geometry);
      }
    });

    const data = root.toJSON();
    const lines = Object.entries(data).map(([key, value]) =>
      `  ${JSON.stringify(key)}: ${JSON.stringify(value)}`
    );
    return [
      `// ${model.name} (${model.game})`,
      '// Usage: scene.add(createModel(THREE));',
      ...(hasAnimation ? ['// Exports the model in its default pose.'] : []),
      'function createModel(THREE) {',
      '  const data = {',
      lines.join(',\n'),
      '  };',
      '  return new THREE.ObjectLoader().parse(data);',
      '}'
    ].join('\n');
  } finally {
    for (const { object, geometry, userData } of originals) {
      if (geometry) object.geometry = geometry;
      object.userData = userData;
    }
  }
}
