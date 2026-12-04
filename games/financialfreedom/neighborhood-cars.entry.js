/* Ground-car visual adapter for Financial Freedom. The stock models and
   shell proportions below come from GraveGain 3dD's vehicles.js. Its original
   exterior-detail kit is imported directly. */
import { addExteriorDetailKit } from '../gravegain3dD/vehicle-detail.js';

const groundCars = {
    coupe: { id: 'coupe', name: 'Potomac GT-99', w: 2.3, h: 1.15, l: 4.9, color: [0.10, 0.72, 0.96], glow: [0.06, 0.55, 0.9] },
    sedan: { id: 'sedan', name: 'Capitol Mag-Sedan', w: 2.25, h: 1.3, l: 4.8, color: [0.82, 0.85, 0.90], glow: [0.15, 0.75, 1.0] },
    suv: { id: 'suv', name: 'K-Street Exec SUV', w: 2.55, h: 1.65, l: 5.3, color: [0.14, 0.16, 0.21], glow: [0.7, 0.35, 1.0] }
};

export function makeCar(B, scene, vehicleId, { name, venue, scale = 0.43 } = {}) {
    const spec = Object.hasOwn(groundCars, vehicleId) ? groundCars[vehicleId] : groundCars.sedan;
    const { w, h, l } = spec;
    const root = new B.TransformNode(name || spec.name, scene);
    root.metadata = { vehicleId: spec.id, model: spec.name };
    root.scaling.setAll(scale);

    function stockMaterial(suffix, color, glow = [0, 0, 0]) {
        const material = new B.StandardMaterial(root.name + ' ' + suffix, scene);
        material.diffuseColor = new B.Color3(...color);
        material.emissiveColor = new B.Color3(...glow);
        material.specularColor = new B.Color3(0.45, 0.50, 0.55);
        material.specularPower = 64;
        return material;
    }
    const body = stockMaterial('paint', spec.color, [0.04, 0.05, 0.07]);
    // Keep the trim legible in the neighborhood's daylight.
    const trim = stockMaterial('trim', spec.glow, spec.glow.map(value => value * 0.52));
    const glass = stockMaterial('cabin', [0.05, 0.12, 0.20], [0.04, 0.18, 0.30]);
    const dark = stockMaterial('wheels', [0.07, 0.08, 0.10], [0.02, 0.02, 0.03]);
    const head = stockMaterial('headlight', [1, 0.98, 0.85], [0.65, 0.65, 0.55]);
    const tail = stockMaterial('taillight', [0.75, 0.10, 0.08], [0.45, 0.06, 0.05]);
    const cabLength = l * 0.52;
    const cabZ = -0.22;

    function part(mesh, material, x, y, z) {
        mesh.parent = root;
        mesh.material = material;
        mesh.position.set(x, y, z);
        mesh.isPickable = Boolean(venue);
        if (venue) mesh.metadata = { venue };
        return mesh;
    }
    function bodyPart(name, width, height, depth, material, x, y, z) {
        return part(B.MeshBuilder.CreateBox(name, { width, height, depth }, scene), material, x, y, z);
    }
    bodyPart('chassis', w, h * 0.52, l, body, 0, h * 0.42, 0);
    bodyPart('cabin', w * 0.84, h * 0.46, cabLength, glass, 0, h * 0.86, cabZ);
    bodyPart('roof', w * 0.8, 0.12, cabLength * 0.85, body, 0, h * 1.12, cabZ);
    bodyPart('trim', w + 0.08, 0.12, l * 0.92, trim, 0, 0.32, 0);
    bodyPart('canopy', w * 0.7, h * 0.1, cabLength * 0.6, glass, 0, h * 1.17, cabZ);
    bodyPart('lbar-f', w * 0.72, 0.12, 0.1, head, 0, h * 0.46, l * 0.505);
    bodyPart('lbar-r', w * 0.72, 0.12, 0.1, tail, 0, h * 0.48, -l * 0.505);

    for (const side of [-1, 1]) {
        bodyPart('hl', 0.48, 0.18, 0.1, head, side * w * 0.34, h * 0.46, l * 0.505);
        bodyPart('tl', 0.52, 0.18, 0.1, tail, side * w * 0.34, h * 0.48, -l * 0.505);
        const doorX = side * (w * 0.5 - 0.02);
        const doorY = h * 0.62;
        const doorZ = cabZ + cabLength * 0.12 + 0.02;
        bodyPart('door', 0.08, h * 0.52, Math.min(1.35, cabLength * 0.55), body, doorX + side * 0.04, doorY, doorZ);
        bodyPart('door-glass', 0.04, h * 0.28, Math.min(1.05, cabLength * 0.42), glass, doorX + side * 0.06, doorY + h * 0.18, doorZ);
        for (const axle of [-1, 1]) {
            const wheel = B.MeshBuilder.CreateCylinder('wh', { diameter: 0.72, height: 0.36, tessellation: 10 }, scene);
            part(wheel, dark, side * w * 0.48, 0.36, axle * l * 0.31).rotation.z = Math.PI / 2;
        }
    }
    addExteriorDetailKit(B, scene, root, spec, { body, trim, dark, glass });
    return root;
}
