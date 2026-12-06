// GraveGain vrA combat contract tests (Node, no browser).
// Loads the real games/gravegainvrA/combat.mjs and proves shield blocks only
// register on true plane crossings inside the shield ellipse, and reflected
// shots bend toward guards within the assist cone while far targets are ignored.
// Run: node tests/gravegainvrA/combat.unit.mjs
import { strict as assert } from 'node:assert';
import * as combat from '../../games/gravegainvrA/combat.mjs';

const center = { x: 0, y: 1.4, z: 1 };
const normal = { x: 0, y: 0, z: 1 };
const right = { x: 1, y: 0, z: 0 };
const up = { x: 0, y: 1, z: 0 };
// Incoming bolt: guard at z=10 fires toward the player through z=1.
const incoming = (x = 0, y = 1.4) => [
  { x, y, z: 2 },
  { x, y, z: 0 },
];

// A high-speed bolt can cross both shield and body during a single frame.
{
  const [from,to] = incoming();
  const front = combat.shieldContact(from,to,center,normal,right,up,.43,.49);
  const body = combat.sphereEntryFraction(from,to,{x:0,y:1.4,z:.55},.35);
  const behind = combat.shieldContact(from,to,{x:0,y:1.4,z:.5},normal,right,up,.43,.49);
  assert.ok(front.fraction<body && body<behind.fraction);
  const [wideFrom,wideTo] = incoming(.36);
  assert.equal(combat.sphereEntryFraction(wideFrom,wideTo,{x:0,y:1.4,z:.55},.35),null);
  assert.equal(combat.sphereEntryFraction(to,from,{x:0,y:1.4,z:0},.35),0);
}

{
  const point = z=>({x:0,y:0,z});
  assert.equal(combat.sphereEntryFraction(point(0),point(4),point(5),.75),null);
  assert.equal(combat.sphereEntryFraction(point(4),point(6),point(5),.75),.125);
  assert.equal(combat.sphereEntryFraction(point(6),point(8),point(5),.75),null);
}

// --- shieldContact: true crossings inside the ellipse register ---
{
  const [from, to] = incoming();
  const hit = combat.shieldContact(from, to, center, normal, right, up, .43, .49);
  assert.ok(hit, 'center crossing registers');
  assert.equal(hit.fraction, 0.5, 'crossing fraction is the plane midpoint');
  assert.deepEqual(hit.point, { x: 0, y: 1.4, z: 1 }, 'impact point sits on the shield plane');
}

// --- shieldContact: rim counts, outside does not ---
{
  const [rimFrom, rimTo] = incoming(.43, 1.4);
  assert.ok(combat.shieldContact(rimFrom, rimTo, center, normal, right, up, .43, .49), 'rim hit (x == width) counts');
  const [outFrom, outTo] = incoming(.45, 1.4);
  assert.equal(combat.shieldContact(outFrom, outTo, center, normal, right, up, .43, .49), null, 'shot past the rim misses');
  const [highFrom, highTo] = incoming(0, 1.4 + .5);
  assert.equal(combat.shieldContact(highFrom, highTo, center, normal, right, up, .43, .49), null, 'shot above the shield misses');
}

// --- shieldContact: wrong-side and parallel travel never register ---
{
  const [from, to] = incoming();
  assert.equal(combat.shieldContact(to, from, center, normal, right, up, .43, .49), null, 'player-side travel is ignored');
  assert.equal(combat.shieldContact(from, { x: 0, y: 1.4, z: 3 }, center, normal, right, up, .43, .49), null, 'shot flying away from the shield misses');
  assert.equal(combat.shieldContact({ x: 5, y: 1.4, z: 2 }, { x: 5, y: 1.4, z: 0 }, center, normal, right, up, .43, .49), null, 'distant parallel shot misses');
}

// --- reflectShot: bends toward a guard inside the assist cone ---
{
  const dir = { x: 0, y: 0, z: -1 };
  const impact = { x: 0, y: 1.4, z: 1 };
  const reflected = combat.reflectShot(dir, normal, impact, [{ x: 0, y: 1.3, z: 10 }]);
  const size = Math.hypot(reflected.x, reflected.y, reflected.z);
  assert.ok(Math.abs(size - 1) < 1e-6, 'reflected direction stays unit length');
  assert.ok(reflected.z > 0.99, 'reflection returns toward the guards');
  const pure = combat.reflectShot(dir, normal, impact, []);
  const bend = Math.acos(Math.min(1, reflected.x * pure.x + reflected.y * pure.y + reflected.z * pure.z));
  assert.ok(bend <= (2 * Math.PI) / 180 + 1e-6, 'assist only bends within its two-degree budget');
}

// --- reflectShot: far-off-axis targets are ignored ---
{
  const dir = { x: 0, y: 0, z: -1 };
  const impact = { x: 0, y: 1.4, z: 1 };
  const bent = combat.reflectShot(dir, normal, impact, [{ x: 10, y: 1.4, z: 1 }]);
  assert.deepEqual(bent, { x: 0, y: 0, z: 1 }, 'side target outside five degrees keeps the pure reflection');
}

console.log('GraveGain vrA combat.unit.mjs PASSED.');
