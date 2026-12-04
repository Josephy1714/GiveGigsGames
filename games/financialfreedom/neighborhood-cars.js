var FFCars = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // games/financialfreedom/neighborhood-cars.entry.js
  var neighborhood_cars_entry_exports = {};
  __export(neighborhood_cars_entry_exports, {
    makeCar: () => makeCar
  });

  // games/gravegain3dD/vehicle-detail.js
  function detailClassOf(spec) {
    if (!spec || spec.isMicro) return null;
    if (spec.canFly) return "flyer";
    if (spec.id === "van") return "van";
    if (spec.id === "suv") return "suv";
    return "car";
  }
  function cabOf(spec) {
    const l = spec.l || 4.8;
    const cabLen = spec.id === "van" ? l * 0.82 : l * 0.52;
    const cabZ = spec.id === "van" ? -0.15 : -0.22;
    return { cabLen, cabZ };
  }
  function exteriorDetailLayoutFor(spec) {
    const cls = detailClassOf(spec);
    if (!cls) return null;
    const w = spec.w || 2.3;
    const h = spec.h || 1.2;
    const l = spec.l || 4.8;
    const { cabLen, cabZ } = cabOf(spec);
    const parts = [];
    const box = (part, size, pos, opts = {}) => parts.push({ part, kind: "box", size, pos, opts });
    const cyl = (part, size, pos, opts = {}) => parts.push({ part, kind: "cyl", size, pos, opts });
    box("grille", [w * 0.46, 0.16, 0.07], [0, h * 0.4, l * 0.5 - 0.01], { mat: "dark" });
    for (let s = -1; s <= 1; s++) {
      box("grille-slat", [w * 0.44, 0.025, 0.02], [0, h * 0.4 + s * 0.05, l * 0.5 + 0.035], { mat: "trim" });
    }
    box("bumper-f", [w * 0.98, 0.17, 0.2], [0, 0.24, l * 0.5 + 0.02], { mat: "body" });
    box("bumper-r", [w * 0.98, 0.17, 0.2], [0, 0.24, -l * 0.5 - 0.02], { mat: "body" });
    for (const sx of [-1, 1]) {
      box("mirror-stalk", [0.05, 0.05, 0.14], [sx * (w * 0.5 + 0.03), h * 0.92, cabZ + cabLen * 0.3], { mat: "dark" });
      box("mirror", [0.1, 0.14, 0.2], [sx * (w * 0.5 + 0.13), h * 0.95, cabZ + cabLen * 0.3], { mat: "dark" });
      box("mirror-glass", [0.02, 0.1, 0.16], [sx * (w * 0.5 + 0.075), h * 0.95, cabZ + cabLen * 0.3], { mat: "glass" });
    }
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        box("handle", [0.03, 0.05, 0.28], [sx * (w * 0.5 + 5e-3), h * 0.6, cabZ + sz * cabLen * 0.18], { mat: "dark" });
      }
    }
    for (const sx of [-1, 1]) {
      cyl("exhaust", [0.11, 0.3], [sx * w * 0.22, 0.2, -l * 0.5 - 0.08], { mat: "dark", axis: "z" });
      cyl("exhaust-tip", [0.13, 0.06], [sx * w * 0.22, 0.2, -l * 0.5 - 0.2], { mat: "trim", axis: "z" });
    }
    if (!spec.canFly && (spec.id === "sports" || spec.id === "muscle" || spec.isPolice)) {
      for (const sx of [-1, 1]) {
        box("spoiler-stand", [0.08, 0.22, 0.3], [sx * w * 0.3, h * 1.1, -l * 0.4], { mat: "body" });
      }
      box("spoiler-blade", [w * 0.78, 0.06, 0.34], [0, h * 1.22, -l * 0.4], { mat: "body" });
      box("spoiler-lip", [w * 0.78, 0.09, 0.04], [0, h * 1.22, -l * 0.4 + 0.17], { mat: "trim" });
    }
    if (cls === "van" || cls === "suv") {
      for (const sx of [-1, 1]) {
        box("roof-rail", [0.07, 0.07, cabLen * 0.8], [sx * w * 0.3, h * 1.12 + 0.1, cabZ], { mat: "dark" });
      }
    }
    for (const sx of [-1, 1]) {
      box("mudflap", [0.3, 0.28, 0.05], [sx * w * 0.48, 0.22, -l * 0.31 - 0.38], { mat: "dark" });
    }
    return { cls, parts };
  }
  function addExteriorDetailKit(B, scene, root, spec, mats) {
    const layout = exteriorDetailLayoutFor(spec);
    if (!layout || !B || !root || !mats) return 0;
    let n = 0;
    for (const p of layout.parts) {
      const mat = mats[p.opts.mat] || mats.body;
      if (!mat) continue;
      let mesh = null;
      if (p.kind === "cyl") {
        const tess = p.opts.axis === "z" ? 10 : 8;
        mesh = B.MeshBuilder.CreateCylinder("dk-" + p.part, { diameter: p.size[0], height: p.size[1], tessellation: tess }, scene);
        if (p.opts.axis === "z") mesh.rotation.x = Math.PI / 2;
      } else {
        mesh = B.MeshBuilder.CreateBox("dk-" + p.part, { width: p.size[0], height: p.size[1], depth: p.size[2] }, scene);
      }
      mesh.parent = root;
      mesh.material = mat;
      mesh.position.set(p.pos[0], p.pos[1], p.pos[2]);
      mesh.isPickable = false;
      if (mesh.freezeNormals) mesh.freezeNormals();
      if (mesh.doNotSyncBoundingInfo !== void 0) mesh.doNotSyncBoundingInfo = true;
      n++;
    }
    return n;
  }

  // games/financialfreedom/neighborhood-cars.entry.js
  var groundCars = {
    coupe: { id: "coupe", name: "Potomac GT-99", w: 2.3, h: 1.15, l: 4.9, color: [0.1, 0.72, 0.96], glow: [0.06, 0.55, 0.9] },
    sedan: { id: "sedan", name: "Capitol Mag-Sedan", w: 2.25, h: 1.3, l: 4.8, color: [0.82, 0.85, 0.9], glow: [0.15, 0.75, 1] },
    suv: { id: "suv", name: "K-Street Exec SUV", w: 2.55, h: 1.65, l: 5.3, color: [0.14, 0.16, 0.21], glow: [0.7, 0.35, 1] }
  };
  function makeCar(B, scene, vehicleId, { name, venue, scale = 0.43 } = {}) {
    const spec = Object.hasOwn(groundCars, vehicleId) ? groundCars[vehicleId] : groundCars.sedan;
    const { w, h, l } = spec;
    const root = new B.TransformNode(name || spec.name, scene);
    root.metadata = { vehicleId: spec.id, model: spec.name };
    root.scaling.setAll(scale);
    function stockMaterial(suffix, color, glow = [0, 0, 0]) {
      const material = new B.StandardMaterial(root.name + " " + suffix, scene);
      material.diffuseColor = new B.Color3(...color);
      material.emissiveColor = new B.Color3(...glow);
      material.specularColor = new B.Color3(0.45, 0.5, 0.55);
      material.specularPower = 64;
      return material;
    }
    const body = stockMaterial("paint", spec.color, [0.04, 0.05, 0.07]);
    const trim = stockMaterial("trim", spec.glow, spec.glow.map((value) => value * 0.52));
    const glass = stockMaterial("cabin", [0.05, 0.12, 0.2], [0.04, 0.18, 0.3]);
    const dark = stockMaterial("wheels", [0.07, 0.08, 0.1], [0.02, 0.02, 0.03]);
    const head = stockMaterial("headlight", [1, 0.98, 0.85], [0.65, 0.65, 0.55]);
    const tail = stockMaterial("taillight", [0.75, 0.1, 0.08], [0.45, 0.06, 0.05]);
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
    function bodyPart(name2, width, height, depth, material, x, y, z) {
      return part(B.MeshBuilder.CreateBox(name2, { width, height, depth }, scene), material, x, y, z);
    }
    bodyPart("chassis", w, h * 0.52, l, body, 0, h * 0.42, 0);
    bodyPart("cabin", w * 0.84, h * 0.46, cabLength, glass, 0, h * 0.86, cabZ);
    bodyPart("roof", w * 0.8, 0.12, cabLength * 0.85, body, 0, h * 1.12, cabZ);
    bodyPart("trim", w + 0.08, 0.12, l * 0.92, trim, 0, 0.32, 0);
    bodyPart("canopy", w * 0.7, h * 0.1, cabLength * 0.6, glass, 0, h * 1.17, cabZ);
    bodyPart("lbar-f", w * 0.72, 0.12, 0.1, head, 0, h * 0.46, l * 0.505);
    bodyPart("lbar-r", w * 0.72, 0.12, 0.1, tail, 0, h * 0.48, -l * 0.505);
    for (const side of [-1, 1]) {
      bodyPart("hl", 0.48, 0.18, 0.1, head, side * w * 0.34, h * 0.46, l * 0.505);
      bodyPart("tl", 0.52, 0.18, 0.1, tail, side * w * 0.34, h * 0.48, -l * 0.505);
      const doorX = side * (w * 0.5 - 0.02);
      const doorY = h * 0.62;
      const doorZ = cabZ + cabLength * 0.12 + 0.02;
      bodyPart("door", 0.08, h * 0.52, Math.min(1.35, cabLength * 0.55), body, doorX + side * 0.04, doorY, doorZ);
      bodyPart("door-glass", 0.04, h * 0.28, Math.min(1.05, cabLength * 0.42), glass, doorX + side * 0.06, doorY + h * 0.18, doorZ);
      for (const axle of [-1, 1]) {
        const wheel = B.MeshBuilder.CreateCylinder("wh", { diameter: 0.72, height: 0.36, tessellation: 10 }, scene);
        part(wheel, dark, side * w * 0.48, 0.36, axle * l * 0.31).rotation.z = Math.PI / 2;
      }
    }
    addExteriorDetailKit(B, scene, root, spec, { body, trim, dark, glass });
    return root;
  }
  return __toCommonJS(neighborhood_cars_entry_exports);
})();
