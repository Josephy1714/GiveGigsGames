import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { chapters } from '../../games/gravegain3dE/campaign.js';
import { enemyKinds, enemyModelId } from '../../games/gravegain3dE/enemies.js';

const root = new URL('../../', import.meta.url);
const kitSource = readFileSync(new URL('games/_shared/gravegain-kit.js', root), 'utf8');
const baseSource = readFileSync(new URL('games/_shared/gravegain-enemies.js', root), 'utf8');
const moonSource = readFileSync(new URL('games/_shared/gravegain-enemies-moonrock.js', root), 'utf8');

function vec(x = 0, y = 0, z = 0) {
  return {
    x, y, z,
    set(a = 0, b = 0, c = 0) { this.x = a; this.y = b; this.z = c; return this; },
    copy(v) { return this.set(v.x, v.y, v.z); },
    clone() { return vec(this.x, this.y, this.z); },
    add() { return this; }, multiplyScalar() { return this; }, lerp() { return this; }
  };
}
function quat() {
  return { x: 0, y: 0, z: 0, w: 1, set() { return this; }, copy() { return this; }, clone() { return quat(); }, slerp() { return this; } };
}
class Object3D {
  constructor() {
    this.children = [];
    this.position = vec();
    this.rotation = vec();
    this.scale = Object.assign(vec(1, 1, 1), { setScalar(v) { return this.set(v, v, v); } });
    this.quaternion = quat();
    this.userData = {};
    this.visible = true;
    this.parent = null;
  }
  add(...nodes) {
    for (const node of nodes) {
      node.parent = this;
      this.children.push(node);
    }
    return this;
  }
  remove(...nodes) {
    for (const node of nodes) {
      this.children = this.children.filter(child => child !== node);
      node.parent = null;
    }
    return this;
  }
  traverse(fn) { fn(this); this.children.forEach(child => child.traverse?.(fn)); }
}
class Mesh extends Object3D {
  constructor(geometry, material) {
    super();
    this.isMesh = true;
    this.geometry = geometry || {};
    this.material = material || {};
  }
}
class Geo {
  constructor() { this.parameters = {}; }
  translate() { return this; }
  rotateX() { return this; }
  rotateY() { return this; }
  rotateZ() { return this; }
  scale() { return this; }
  center() { return this; }
}
class Mat { constructor(params) { Object.assign(this, params || {}); } }

const THREE = new Proxy({
  Group: class extends Object3D {},
  Object3D,
  Mesh,
  MeshStandardMaterial: Mat, MeshBasicMaterial: Mat, MeshPhongMaterial: Mat, DoubleSide: 2,
  Vector2: class { constructor(x = 0, y = 0) { this.x = x; this.y = y; } },
  Vector3: class {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    clone() { return new THREE.Vector3(this.x, this.y, this.z); }
  },
  Quaternion: class { constructor() { Object.assign(this, quat()); } },
  CatmullRomCurve3: class { constructor() {} getPoints(n) { return Array.from({ length: n || 8 }, () => new THREE.Vector3()); } },
  Shape: class {
    constructor() { this.curves = []; this.holes = []; }
    moveTo() { return this; }
    lineTo() { return this; }
    quadraticCurveTo() { return this; }
    absarc() { return this; }
    closePath() { return this; }
  },
  Path: class { moveTo() { return this; } lineTo() { return this; } },
  Color: class { constructor() {} set() { return this; } }
}, {
  get(target, prop) {
    if (prop in target) return target[prop];
    if (String(prop).endsWith('Geometry')) return Geo;
    if (String(prop).endsWith('Material')) return Mat;
    return Geo;
  }
});

const sandbox = {
  window: { THREE },
  console, Math, Object, Array, Number, String, Boolean, JSON, parseInt, parseFloat, Infinity, undefined
};
sandbox.window.GGG_MODEL_CATALOG = [];
sandbox.self = sandbox.window;
sandbox.globalThis = sandbox.window;
vm.createContext(sandbox);
vm.runInContext(kitSource + '\n' + baseSource + '\n' + moonSource, sandbox);

const catalog = sandbox.window.GGG_MODEL_CATALOG.filter(entry => (entry.id || '').startsWith('gg-enemy-'));
const ids = catalog.map(entry => entry.id);
assert.equal(new Set(ids).size, ids.length, 'enemy catalog ids must be unique');
assert.equal(ids.length, 30, 'expected 30 enemy models in GGG_MODEL_CATALOG, got ' + ids.length + ': ' + ids.join(', '));

for (const entry of catalog) {
  assert.equal(typeof entry.build, 'function', entry.id + ' needs build()');
  assert(Array.isArray(entry.tags) && entry.tags.includes('animated'), entry.id + ' should be tagged animated');
  const built = entry.build(THREE);
  assert(built, entry.id + ' build returned empty');
  assert.equal(typeof built.userData?.animate, 'function', entry.id + ' must expose userData.animate');
  assert.deepEqual(built.userData.animations, sandbox.window.GGG_GRAVEGAIN_KIT.ENEMY_ANIMATIONS);
  for (const clip of built.userData.animations) built.userData.animate(0.35, clip);
}

const campaignIds = chapters.flatMap(site => site.enemies.map(enemy => enemy.id));
for (const id of campaignIds) {
  assert(enemyKinds[id], 'campaign enemy missing kind: ' + id);
  assert(ids.includes(enemyModelId(id)), 'campaign enemy model not in catalog: ' + id + ' -> ' + enemyModelId(id));
}

const necroTags = catalog.filter(entry => (entry.tags || []).some(tag => /necro|undead|skeleton|boss/.test(tag) && tag !== 'animated'));
assert(necroTags.length < catalog.length / 2, 'most enemies should be living wildlife/monsters, not necro-dominant');

console.log('Registered ' + ids.length + ' Three.js enemy models with kit animations for /models/.');
