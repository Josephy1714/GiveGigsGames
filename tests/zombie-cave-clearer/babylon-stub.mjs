// Headless Babylon stub for the Zombie Cave Clearer logic simulator.
// Implements just enough of the engine surface for run.js + view.js to execute
// real game logic in Node: combat, AI, physics integration, offers, pickups.
class V3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  setAll(s) { this.x = s; this.y = s; this.z = s; return this; }
  copyFrom(o) { this.x = o.x; this.y = o.y; this.z = o.z; return this; }
  clone() { return new V3(this.x, this.y, this.z); }
  scale(f) { return new V3(this.x * f, this.y * f, this.z * f); }
  length() { return Math.hypot(this.x, this.y, this.z); }
  lengthSquared() { return this.x * this.x + this.y * this.y + this.z * this.z; }
  normalize() { const l = this.length() || 1; this.x /= l; this.y /= l; this.z /= l; return this; }
}

class C3 {
  constructor(r = 0, g = 0, b = 0) { this.r = r; this.g = g; this.b = b; }
  set(r, g, b) { this.r = r; this.g = g; this.b = b; return this; }
  clone() { return new C3(this.r, this.g, this.b); }
  scale(f) { return new C3(this.r * f, this.g * f, this.b * f); }
  toString() { return `C3(${this.r},${this.g},${this.b})`; }
}

class C4 {
  constructor(r = 0, g = 0, b = 0, a = 1) { this.r = r; this.g = g; this.b = b; this.a = a; }
}

let _nextId = 1;
class Node3D {
  constructor(name, scene) {
    this.name = name;
    this.id = _nextId++;
    this.position = new V3();
    this.rotation = new V3();
    this.scaling = new V3(1, 1, 1);
    this.rotationQuaternion = null;
    this._parent = null;
    this.children = [];
    Object.defineProperty(this, "parent", {
      get: () => this._parent,
      set: (p) => {
        if (this._parent && this._parent.children) {
          const i = this._parent.children.indexOf(this);
          if (i >= 0) this._parent.children.splice(i, 1);
        }
        this._parent = p;
        if (p && Array.isArray(p.children) && !p.children.includes(this)) p.children.push(this);
      },
      configurable: true,
    });
    this.material = null;
    this.isPickable = true;
    this.visibility = 1;
    this.layerMask = 0xffffffff;
    this.isEnabledFlag = true;
    this._disposed = false;
    this._scene = scene;
    if (scene && typeof scene.__register === "function") scene.__register(this);
  }
  getChildMeshes() { return this.children.filter((c) => c instanceof Mesh); }
  lookAt(target) {
    const dx = (target.x ?? 0) - this.position.x;
    const dz = (target.z ?? 0) - this.position.z;
    if (Math.abs(dx) + Math.abs(dz) > 1e-6) this.rotation.y = Math.atan2(dx, dz);
  }
  setEnabled(v) { this.isEnabledFlag = !!v; }
  isEnabled() { return this.isEnabledFlag; }
  isDisposed() { return this._disposed; }
  dispose() {
    this._disposed = true;
    for (const c of [...this.children]) c.dispose();
    if (this.parent && this.parent.children) {
      const i = this.parent.children.indexOf(this);
      if (i >= 0) this.parent.children.splice(i, 1);
    }
    if (this._scene && typeof this._scene.__unregister === "function") this._scene.__unregister(this);
  }
}

class Mesh extends Node3D {
  constructor(name, scene) {
    super(name, scene);
    this.subMeshes = [{ constructor: FakeSubMesh }];
    this._vertices = {};
    this._indices = [];
  }
  setVerticesData(kind, data) { this._vertices[kind] = data; }
  setIndices(indices) { this._indices = indices; }
  refreshBoundingInfo() {}
  lookAt() {}
}

class FakeSubMesh {
  constructor() {}
}

class TransformNode extends Node3D {}

const meshBuilder = {
  CreateBox: (name, _opts, scene) => new Mesh(name || "box", scene),
  CreateSphere: (name, _opts, scene) => new Mesh(name || "sphere", scene),
  CreateCylinder: (name, _opts, scene) => new Mesh(name || "cylinder", scene),
  CreatePolyhedron: (name, _opts, scene) => new Mesh(name || "poly", scene),
  CreateTorus: (name, _opts, scene) => new Mesh(name || "torus", scene),
  CreatePlane: (name, _opts, scene) => new Mesh(name || "plane", scene),
  CreateCapsule: (name, _opts, scene) => new Mesh(name || "capsule", scene),
  CreateGround: (name, _opts, scene) => new Mesh(name || "ground", scene),
};

class StandardMaterial {
  constructor(name, scene) {
    this.name = name;
    this.diffuseColor = new C3(1, 1, 1);
    this.emissiveColor = new C3(0, 0, 0);
    this.specularColor = new C3(0.1, 0.1, 0.1);
    this.diffuseTexture = null;
    this.emissiveTexture = null;
    this.disableLighting = false;
    this.alpha = 1;
    this.backFaceCulling = true;
    this._scene = scene;
  }
  clone(name) {
    const c = new StandardMaterial(name || `${this.name}-clone`, this._scene);
    c.diffuseColor = this.diffuseColor.clone();
    c.emissiveColor = this.emissiveColor.clone();
    c.specularColor = this.specularColor.clone();
    c.alpha = this.alpha;
    c.backFaceCulling = this.backFaceCulling;
    c.disableLighting = this.disableLighting;
    c.diffuseTexture = this.diffuseTexture;
    c.emissiveTexture = this.emissiveTexture;
    return c;
  }
  dispose() {}
}

class FakeContext2D {
  constructor() {
    this.fillStyle = "#000";
    this.strokeStyle = "#000";
    this.globalAlpha = 1;
    this.font = "10px sans-serif";
    this.textAlign = "left";
    this.textBaseline = "alphabetic";
    this.lineWidth = 1;
  }
  fillRect() {}
  clearRect() {}
  fillText() {}
  strokeText() {}
  beginPath() {}
  closePath() {}
  moveTo() {}
  lineTo() {}
  arc() {}
  fill() {}
  stroke() {}
  measureText() { return { width: 10 }; }
  createLinearGradient() { return { addColorStop() {} }; }
}

class DynamicTexture {
  constructor(name, size, scene, _genMipmaps) {
    this.name = name;
    this._w = size.width; this._h = size.height;
    this._ctx = new FakeContext2D();
    this.hasAlpha = true;
    this._scene = scene;
  }
  getContext() { return this._ctx; }
  getSize() { return { width: this._w, height: this._h }; }
  update() {}
  dispose() {}
}

class GlowLayer {
  constructor(_name, _scene, _opts) { this.intensity = 1; }
  addExcludedMesh() {}
  dispose() {}
}

class ShadowGenerator {
  constructor(_size, _light) { this._maps = { renderList: [] }; this.bias = 0; this.normalBias = 0; this.blurKernel = 0; this.useBlurExponentialShadowMap = false; }
  getShadowMap() { return this._maps; }
  addShadowCaster(m) { const l = this._maps.renderList; if (l.indexOf(m) < 0) l.push(m); }
  setTransparencyShadow() {}
  dispose() { this._maps.renderList.length = 0; }
}

class Scene {
  constructor(engine) {
    this._engine = engine || null;
    this._all = new Set();
    this.fogMode = 0;
    this.fogDensity = 0;
    this.fogColor = null;
    this.clearColor = null;
    this.physicsEnabled = false;
    this._disposed = false;
  }
  __register(m) { this._all.add(m); }
  __unregister(m) { this._all.delete(m); }
  __allMeshes() { return [...this._all]; }
  getEngine() { return this._engine; }
  render() {}
  dispose() {
    for (const m of [...this._all]) { try { m.dispose(); } catch { /* teardown */ } }
    this._all.clear();
    this._disposed = true;
  }
  isDisposed() { return !!this._disposed; }
}

class Engine {
  constructor(canvas, _antialias, _options) {
    this._canvas = canvas || null;
    this._disposed = false;
  }
  getRenderingCanvas() { return this._canvas; }
  getDeltaTime() { return 16.67; }
  resize() {}
  setHardwareScalingLevel() {}
  dispose() { this._disposed = true; }
  isDisposed() { return !!this._disposed; }
}

class UniversalCamera {
  constructor(name, position, scene) {
    this.name = name || "camera";
    this.position = position instanceof V3 ? position : new V3();
    this.rotation = new V3();
    this.fov = 0.8;
    this.inertia = 0;
    this.inputs = { clear() {}, add() {}, remove() {}, attachElement() {}, detachElement() {} };
    this.minZ = 0.1;
    this.maxZ = 1000;
    this._scene = scene || null;
  }
  setTarget() {}
  attachControl() {}
  detachControl() {}
  getDirectionToRef(_axis, out) {
    const cp = Math.cos(this.rotation.x), sp = Math.sin(this.rotation.x);
    const cy = Math.cos(this.rotation.y), sy = Math.sin(this.rotation.y);
    out.set(sy * cp, sp, cy * cp);
    return out;
  }
  getDirectionTo(_axis) {
    return this.getDirectionToRef(null, new V3());
  }
  dispose() {}
}

class HemisphericLight {
  constructor(name, direction, scene) {
    this.name = name || "hemi";
    this.direction = direction instanceof V3 ? direction : new V3(0, 1, 0);
    this.intensity = 1;
    this.diffuse = new C3(1, 1, 1);
    this.groundColor = new C3(0.2, 0.2, 0.2);
    this._scene = scene || null;
  }
  dispose() {}
}

class SpotLight {
  constructor(name, position, direction, angle, exponent, scene) {
    this.name = name || "spot";
    this.position = position instanceof V3 ? position : new V3();
    this.direction = direction instanceof V3 ? direction : new V3(0, -1, 0);
    this.angle = angle || 0.5;
    this.exponent = exponent || 1;
    this.intensity = 1;
    this.diffuse = new C3(1, 1, 1);
    this.range = 0;
    this.parent = null;
    this._scene = scene || null;
  }
  dispose() {}
}

function makeScene() {
  return new Scene(null);
}

// Minimal Havok stand-in: bodies carry velocity; the harness integrates motion.
const __bodies = [];
function __resetBodies() { __bodies.length = 0; }
function __bodiesList() { return __bodies; }

class FakeBody {
  constructor(mesh) {
    this._vel = new V3();
    this.disablePreStep = false;
    this._mesh = mesh;
    this._disposed = false;
  }
  getLinearVelocity() { return this._vel; }
  setLinearVelocity(v) { this._vel.set(v.x, v.y, v.z); return this; }
  setAngularVelocity() {}
  dispose() {
    this._disposed = true;
    const i = __bodies.findIndex((b) => b.body === this);
    if (i >= 0) __bodies.splice(i, 1);
  }
}

class PhysicsAggregate {
  constructor(mesh, _shape, opts, _scene) {
    this.body = new FakeBody(mesh);
    this._arm = 0;
    this.mesh = mesh;
    this.transformNode = mesh;
    this._mass = opts?.mass ?? 1;
    __bodies.push(this);
  }
  dispose() { if (this.body) this.body.dispose(); }
}

const PhysicsShapeType = { CAPSULE: 0, BOX: 1, MESH: 2, SPHERE: 3, CONTAINER: 4 };
const PhysicsMotionType = { STATIC: 0, ANIMATED: 1, DYNAMIC: 2 };

export {
  V3 as Vector3,
  C3 as Color3,
  C4 as Color4,
  Scene,
  Engine,
  UniversalCamera,
  HemisphericLight,
  SpotLight,
  Mesh,
  TransformNode,
  meshBuilder as MeshBuilder,
  StandardMaterial,
  DynamicTexture,
  GlowLayer,
  ShadowGenerator,
  PhysicsAggregate,
  PhysicsShapeType,
  PhysicsMotionType,
  FakeSubMesh as SubMesh,
  makeScene,
  __resetBodies,
  __bodiesList,
};
