// GraveGain3dD: exterior detail kits for ground/flying cars (additive pass).
//
// buildVehicleMesh covers the big masses; this module grafts the small parts
// that sell realism up close: grille, bumpers, side mirrors, door handles,
// exhausts, stock spoilers (sporty shells), roof rails (tall shells) and
// rear mudflaps. All parts reuse the caller's shared materials (zero new
// StandardMaterials), are frozen/pick-disabled statics parented to the
// vehicle root, and follow spec dimensions so every car gets its own fit.
//
// Micros (bikes/boards/hover) are open rides with their own kits and return
// null from exteriorDetailLayoutFor.

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Body-class routing shared by layout + builder.
export function detailClassOf(spec) {
  if (!spec || spec.isMicro) return null;
  if (spec.canFly) return 'flyer';
  if (spec.id === 'van') return 'van';
  if (spec.id === 'suv') return 'suv';
  return 'car';
}

function cabOf(spec) {
  const l = spec.l || 4.8;
  const cabLen = spec.id === 'van' ? l * 0.82 : l * 0.52;
  const cabZ = spec.id === 'van' ? -0.15 : -0.22;
  return { cabLen, cabZ };
}

// Pure layout: ordered part descriptors { part, size:[w,h,d]|[d,h], pos:[x,y,z], opts }.
export function exteriorDetailLayoutFor(spec) {
  const cls = detailClassOf(spec);
  if (!cls) return null;
  const w = spec.w || 2.3;
  const h = spec.h || 1.2;
  const l = spec.l || 4.8;
  const { cabLen, cabZ } = cabOf(spec);
  const parts = [];
  const box = (part, size, pos, opts = {}) => parts.push({ part, kind: 'box', size, pos, opts });
  const cyl = (part, size, pos, opts = {}) => parts.push({ part, kind: 'cyl', size, pos, opts });

  // Grille: dark inset block on the nose with 3 chrome slats.
  box('grille', [w * 0.46, 0.16, 0.07], [0, h * 0.40, l * 0.5 - 0.01], { mat: 'dark' });
  for (let s = -1; s <= 1; s++) {
    box('grille-slat', [w * 0.44, 0.025, 0.02], [0, h * 0.40 + s * 0.05, l * 0.5 + 0.035], { mat: 'trim' });
  }
  // Bumpers: body-color bars wrapping the lower nose and tail.
  box('bumper-f', [w * 0.98, 0.17, 0.20], [0, 0.24, l * 0.5 + 0.02], { mat: 'body' });
  box('bumper-r', [w * 0.98, 0.17, 0.20], [0, 0.24, -l * 0.5 - 0.02], { mat: 'body' });
  // Side mirrors on short stalks, both front doors.
  for (const sx of [-1, 1]) {
    box('mirror-stalk', [0.05, 0.05, 0.14], [sx * (w * 0.5 + 0.03), h * 0.92, cabZ + cabLen * 0.30], { mat: 'dark' });
    box('mirror', [0.10, 0.14, 0.20], [sx * (w * 0.5 + 0.13), h * 0.95, cabZ + cabLen * 0.30], { mat: 'dark' });
    box('mirror-glass', [0.02, 0.10, 0.16], [sx * (w * 0.5 + 0.075), h * 0.95, cabZ + cabLen * 0.30], { mat: 'glass' });
  }
  // Flush door handles (4).
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      box('handle', [0.03, 0.05, 0.28], [sx * (w * 0.5 + 0.005), h * 0.60, cabZ + sz * cabLen * 0.18], { mat: 'dark' });
    }
  }
  // Exhausts: twin downturned pipes under the tail.
  for (const sx of [-1, 1]) {
    cyl('exhaust', [0.11, 0.30], [sx * w * 0.22, 0.20, -l * 0.5 - 0.08], { mat: 'dark', axis: 'z' });
    cyl('exhaust-tip', [0.13, 0.06], [sx * w * 0.22, 0.20, -l * 0.5 - 0.20], { mat: 'trim', axis: 'z' });
  }
  // Stock spoiler for sporty shells (custom kits stack on top via mods).
  if (!spec.canFly && (spec.id === 'sports' || spec.id === 'muscle' || spec.isPolice)) {
    for (const sx of [-1, 1]) {
      box('spoiler-stand', [0.08, 0.22, 0.30], [sx * w * 0.30, h * 1.10, -l * 0.40], { mat: 'body' });
    }
    box('spoiler-blade', [w * 0.78, 0.06, 0.34], [0, h * 1.22, -l * 0.40], { mat: 'body' });
    box('spoiler-lip', [w * 0.78, 0.09, 0.04], [0, h * 1.22, -l * 0.40 + 0.17], { mat: 'trim' });
  }
  // Roof rails for tall shells.
  if (cls === 'van' || cls === 'suv') {
    for (const sx of [-1, 1]) {
      box('roof-rail', [0.07, 0.07, cabLen * 0.8], [sx * w * 0.30, h * 1.12 + 0.10, cabZ], { mat: 'dark' });
    }
  }
  // Rear mudflaps behind the driven wheels.
  for (const sx of [-1, 1]) {
    box('mudflap', [0.30, 0.28, 0.05], [sx * w * 0.48, 0.22, -l * 0.31 - 0.38], { mat: 'dark' });
  }
  return { cls, parts };
}

// Build + parent the kit. mats: { body, trim, dark, glass } shared materials.
// Returns the number of meshes added (0 when the class has no kit).
export function addExteriorDetailKit(B, scene, root, spec, mats) {
  const layout = exteriorDetailLayoutFor(spec);
  if (!layout || !B || !root || !mats) return 0;
  let n = 0;
  for (const p of layout.parts) {
    const mat = mats[p.opts.mat] || mats.body;
    if (!mat) continue;
    let mesh = null;
    if (p.kind === 'cyl') {
      const tess = p.opts.axis === 'z' ? 10 : 8;
      mesh = B.MeshBuilder.CreateCylinder('dk-' + p.part, { diameter: p.size[0], height: p.size[1], tessellation: tess }, scene);
      if (p.opts.axis === 'z') mesh.rotation.x = Math.PI / 2;
    } else {
      mesh = B.MeshBuilder.CreateBox('dk-' + p.part, { width: p.size[0], height: p.size[1], depth: p.size[2] }, scene);
    }
    mesh.parent = root;
    mesh.material = mat;
    mesh.position.set(p.pos[0], p.pos[1], p.pos[2]);
    mesh.isPickable = false;
    if (mesh.freezeNormals) mesh.freezeNormals();
    if (mesh.doNotSyncBoundingInfo !== undefined) mesh.doNotSyncBoundingInfo = true;
    n++;
  }
  return n;
}
