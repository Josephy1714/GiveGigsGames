import { strict as assert } from 'node:assert';
import {
  FIXED_DT,
  ITEM_IDS,
  MODE_IDS,
  createVehicleInput,
  createVehicleState,
} from '../../games/santa-race-war/src/contracts.js';
import { EVENT_TYPES, EventBus } from '../../games/santa-race-war/src/core/events.js';
import {
  CombatManager,
  HOLDABLE_ITEM_IDS,
  ITEM_DEFS,
  ROULETTE_DURATION_SEC,
  hasRearThreat,
  rollBattleItem,
  rollRaceItem,
} from '../../games/santa-race-war/src/combat/items.js';
import {
  ProjectileManager,
  computeHomingVelocity,
} from '../../games/santa-race-war/src/combat/projectiles.js';
import {
  HazardManager,
  stepDroppedPickups,
} from '../../games/santa-race-war/src/combat/hazards.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`PASS: ${name}`);
}

function approx(actual, expected, eps = 1e-4, msg = '') {
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `${msg ? msg + ': ' : ''}expected ${expected} +/- ${eps}, got ${actual}`
  );
}

function makeRng(seed = 123456) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeRacer(id, opts = {}) {
  const s = createVehicleState(id, Boolean(opts.isPlayer));
  s.driverId = opts.driverId || 'nick-prime';
  s.mass = opts.mass ?? 650;
  s.position = { x: opts.x ?? 0, y: opts.y ?? 0, z: opts.z ?? 0 };
  s.velocity = { x: opts.vx ?? 0, y: opts.vy ?? 0, z: opts.vz ?? 0 };
  s.forward = opts.forward ? { ...opts.forward } : { x: 0, y: 0, z: 1 };
  s.right = opts.right ? { ...opts.right } : { x: 1, y: 0, z: 0 };
  s.up = { x: 0, y: 1, z: 0 };
  s.grounded = opts.grounded !== undefined ? opts.grounded : true;
  s.rank = opts.rank ?? 1;
  s.ornaments = opts.ornaments ?? 3;
  s.hasCrown = Boolean(opts.hasCrown);
  return s;
}

// 1. All 12 ITEM_IDS exist in ITEM_DEFS with complete metadata
test('all 12 ITEM_IDS exist in ITEM_DEFS with metadata', () => {
  const ids = Object.values(ITEM_IDS);
  assert.equal(ids.length, 12);
  assert.equal(Object.keys(ITEM_DEFS).length, 12);

  for (const id of ids) {
    const def = ITEM_DEFS[id];
    assert.ok(def, `Missing ITEM_DEFS entry for ${id}`);
    assert.equal(def.id, id);
    assert.ok(typeof def.name === 'string' && def.name.length > 0);
    assert.ok(typeof def.icon === 'string' && def.icon.length > 0);
    assert.ok(typeof def.category === 'string' && def.category.length > 0);
    assert.ok(typeof def.hint === 'string' && def.hint.length > 0);
    assert.ok(typeof def.duration === 'number' && def.duration > 0);
    assert.ok(typeof def.description === 'string' && def.description.length > 0);
  }
});

// 2. Place-based race roll table & battle roll table
test('rollRaceItem enforces 1st-place safety and trailing catch-up items', () => {
  const rng = makeRng(99);
  const validSet = new Set(Object.values(ITEM_IDS));
  const forbiddenForFirst = new Set([
    ITEM_IDS.HYPER_SHUNT,
    ITEM_IDS.EMP_AURORA,
    ITEM_IDS.NORTH_STAR_RUSH,
  ]);

  for (let i = 0; i < 400; i++) {
    const item = rollRaceItem(1, 8, rng);
    assert.ok(validSet.has(item));
    assert.ok(!forbiddenForFirst.has(item), `1st place rolled forbidden item ${item}`);
  }

  const trailingCounts = new Map();
  for (let i = 0; i < 400; i++) {
    const item = rollRaceItem(8, 8, rng);
    assert.ok(validSet.has(item));
    trailingCounts.set(item, (trailingCounts.get(item) || 0) + 1);
  }
  const catchUpTotal =
    (trailingCounts.get(ITEM_IDS.HYPER_SHUNT) || 0) +
    (trailingCounts.get(ITEM_IDS.NORTH_STAR_RUSH) || 0) +
    (trailingCounts.get(ITEM_IDS.EMP_AURORA) || 0);
  assert.ok(catchUpTotal > 180, `Expected strong catch-up items in 8th place, got ${catchUpTotal}/400`);
});

test('rollBattleItem returns valid battle items across crown/low-ornament/brawler states', () => {
  const rng = makeRng(777);
  const validSet = new Set(Object.values(ITEM_IDS));
  for (let i = 0; i < 150; i++) {
    assert.ok(validSet.has(rollBattleItem({ hasCrown: true }, rng)));
    assert.ok(validSet.has(rollBattleItem({ ornaments: 1, rank: 7, totalRacers: 8 }, rng)));
    assert.ok(validSet.has(rollBattleItem({ ornaments: 3, rank: 3, totalRacers: 8 }, rng)));
  }
});

// 3. Item pickup roulette 1.1s spin
test('CombatManager pickupItemBox runs 1.1s roulette spin before awarding heldItem', () => {
  const bus = new EventBus();
  let pickedPayload = null;
  bus.on(EVENT_TYPES.ITEM_PICKUP, (p) => {
    pickedPayload = p;
  });

  const combat = new CombatManager(null, { events: bus, rng: makeRng(42) });
  const r1 = makeRacer('r1', { rank: 4 });
  const rolled = combat.pickupItemBox(r1, { totalRacers: 8 });
  assert.ok(ITEM_DEFS[rolled]);
  approx(r1.rouletteTimer, ROULETTE_DURATION_SEC, 1e-6);
  assert.equal(r1.heldItem, null);

  // Step 0.5s: still spinning
  for (let i = 0; i < 10; i++) combat.step(0.05, [r1]);
  assert.ok(r1.rouletteTimer > 0.5);
  assert.equal(r1.heldItem, null);

  // Step remaining 0.65s: roulette finishes
  for (let i = 0; i < 13; i++) combat.step(0.05, [r1]);
  assert.equal(r1.rouletteTimer, 0);
  assert.equal(r1.heldItem, rolled);
  assert.equal(pickedPayload?.itemId, rolled);
});

// 4. Bumper-hold trailing absorbs 1 incoming hit
test('bumper-hold trailing absorbs 1 incoming hit for holdable items', () => {
  const bus = new EventBus();
  const hits = [];
  bus.on(EVENT_TYPES.VEHICLE_HIT, (p) => hits.push(p));

  const combat = new CombatManager(null, { events: bus });
  const defender = makeRacer('def', { x: 0, y: 0, z: 50 });
  const attacker = makeRacer('atk', { x: 0, y: 0, z: 0 });

  for (const holdable of HOLDABLE_ITEM_IDS) {
    combat.giveItem(defender, holdable);
    // Hold item behind bumper
    combat.step(FIXED_DT, [defender, attacker], {
      def: { ...createVehicleInput(), itemHold: true },
    });
    assert.equal(defender.trailingItem, holdable);

    // Fire Freeze Ray into defender's bumper
    combat.giveItem(attacker, ITEM_IDS.FREEZE_RAY);
    combat.useItem(attacker, { itemPress: true }, [defender, attacker]);

    // Step until missile reaches defender
    for (let i = 0; i < 45; i++) {
      combat.step(FIXED_DT, [defender, attacker], {
        def: { ...createVehicleInput(), itemHold: true },
      });
    }

    assert.equal(defender.frozenTimer, 0, `${holdable} trailing should absorb freeze ray`);
    assert.equal(defender.trailingItem, null, 'trailing item consumed after absorbing 1 hit');
    assert.equal(defender.heldItem, null, 'heldItem cleared after absorbing 1 hit');
    assert.ok(hits.some((h) => h.targetId === 'def' && h.absorbed === true && h.absorbedBy === holdable));
  }
});

// 5. Rear-aim Q+E fires rearward
test('rearView + itemPress (Q+E) fires Candy Missile & Eggnog Slick rearward', () => {
  const combat = new CombatManager(null);
  const player = makeRacer('p1', { x: 0, y: 0, z: 20, forward: { x: 0, y: 0, z: 1 } });
  const chaser = makeRacer('chaser', { x: 0, y: 0, z: 10, forward: { x: 0, y: 0, z: 1 } });

  // Candy Missile rearward
  combat.giveItem(player, ITEM_IDS.CANDY_CANE_MISSILE);
  combat.step(FIXED_DT, [player, chaser], {
    p1: { ...createVehicleInput(), rearView: true, itemPress: true },
  });
  assert.equal(combat.projectiles.active.length, 1);
  const missile = combat.projectiles.active[0];
  assert.ok(missile.velocity.z < 0, `Expected negative Z velocity on rear fire, got ${missile.velocity.z}`);

  // Step until it hits chaser behind
  for (let i = 0; i < 20; i++) combat.step(FIXED_DT, [player, chaser]);
  assert.ok(chaser.spinOutTimer > 0, 'Rear-fired missile should spin out chaser behind');

  // Eggnog Slick rearward drops immediately behind bumper
  combat.giveItem(player, ITEM_IDS.EGGNOG_SLICK);
  combat.step(FIXED_DT, [player], {
    p1: { ...createVehicleInput(), rearView: true, itemPress: true },
  });
  assert.equal(combat.hazards.slicks.length, 1);
  assert.ok(combat.hazards.slicks[0].position.z < player.position.z);
  assert.equal(combat.hazards.slicks[0].settled, true);
});

// 6. computeHomingVelocity tracks targets in 3D
test('computeHomingVelocity steers toward offset target and converges', () => {
  let pos = { x: 0, y: 0, z: 0 };
  let vel = { x: 0, y: 0, z: 50 };
  const targetPos = { x: 24, y: 4, z: 60 };
  const targetVel = { x: 4, y: 0, z: 10 };

  const firstVel = computeHomingVelocity(pos, vel, targetPos, targetVel, {
    speed: 55,
    dt: FIXED_DT,
    maxTurnRate: 5.0,
  });
  assert.ok(firstVel.x > 0, 'Homing velocity must steer toward +X target');
  assert.ok(firstVel.y > 0, 'Homing velocity must steer toward +Y target');
  approx(Math.hypot(firstVel.x, firstVel.y, firstVel.z), 55, 1e-3);

  // Simulate convergence
  let minDist = Infinity;
  let tPos = { ...targetPos };
  for (let i = 0; i < 120; i++) {
    vel = computeHomingVelocity(pos, vel, tPos, targetVel, { speed: 58, dt: FIXED_DT, maxTurnRate: 6.0 });
    pos = {
      x: pos.x + vel.x * FIXED_DT,
      y: pos.y + vel.y * FIXED_DT,
      z: pos.z + vel.z * FIXED_DT,
    };
    tPos = {
      x: tPos.x + targetVel.x * FIXED_DT,
      y: tPos.y + targetVel.y * FIXED_DT,
      z: tPos.z + targetVel.z * FIXED_DT,
    };
    const d = Math.hypot(tPos.x - pos.x, tPos.y - pos.y, tPos.z - pos.z);
    if (d < minDist) minDist = d;
    if (d < 1.5) break;
  }
  assert.ok(minDist < 2.0, `Expected homing projectile to converge within 2m, got ${minDist}`);
});

// 7. Snowball Quake launches grounded targets within 18m by +9 m/s
test('Snowball Quake launches grounded targets within 18m (+9 m/s) and ignores airborne/far', () => {
  const combat = new CombatManager(null);
  const caster = makeRacer('caster', { x: 0, y: 0, z: 0, grounded: true });
  const nearGrounded = makeRacer('nearG', { x: 12, y: 0, z: 0, grounded: true });
  const nearAirborne = makeRacer('nearAir', { x: 0, y: 1.0, z: 10, grounded: false });
  const farGrounded = makeRacer('farG', { x: 24, y: 0, z: 0, grounded: true });

  combat.giveItem(caster, ITEM_IDS.SNOWBALL_QUAKE);
  combat.step(FIXED_DT, [caster, nearGrounded, nearAirborne, farGrounded], {
    caster: { ...createVehicleInput(), itemPress: true },
  });

  for (let i = 0; i < 40; i++) {
    combat.step(FIXED_DT, [caster, nearGrounded, nearAirborne, farGrounded]);
  }

  approx(nearGrounded.velocity.y, 9.0, 1e-4, 'grounded rival within 18m upward launch');
  assert.equal(nearAirborne.velocity.y, 0, 'airborne rival must not be launched by ground quake');
  assert.equal(farGrounded.velocity.y, 0, 'rival outside 18m radius must not be launched');
});

// 8. Freeze Ray respects Nutcracker -25% duration & Ornament Shield (+1s Bruiser)
test('Freeze Ray lasts 1.6s standard, 1.2s (-25%) for Nutcracker, and Ornament Shield scales +1s for Bruiser', () => {
  const combat = new CombatManager(null);
  const attacker = makeRacer('atk', { x: 0, y: 0, z: 0 });
  const normalVictim = makeRacer('norm', { driverId: 'nick-prime', x: 0, y: 0, z: 12 });
  const nutVictim = makeRacer('nut', { driverId: 'captain-walnut', x: 0, y: 0, z: 12 });

  combat.giveItem(attacker, ITEM_IDS.FREEZE_RAY);
  combat.useItem(attacker, { itemPress: true }, [attacker, normalVictim]);
  for (let i = 0; i < 20; i++) combat.step(FIXED_DT, [attacker, normalVictim]);
  approx(normalVictim.frozenTimer, 1.6, 1e-5, 'standard freeze duration');

  combat.giveItem(attacker, ITEM_IDS.FREEZE_RAY);
  combat.useItem(attacker, { itemPress: true }, [attacker, nutVictim]);
  for (let i = 0; i < 20; i++) combat.step(FIXED_DT, [attacker, nutVictim]);
  approx(nutVictim.frozenTimer, 1.2, 1e-5, 'Nutcracker -25% freeze duration');

  // Bruiser Ornament Shield (+1s -> 9s) vs Striker (8s)
  const striker = makeRacer('striker', { driverId: 'nick-prime' });
  const bruiser = makeRacer('bruiser', { driverId: 'boulder-frost' });
  combat.giveItem(striker, ITEM_IDS.ORNAMENT_SHIELD);
  combat.useItem(striker, { itemPress: true }, [striker]);
  approx(striker.shieldTimer, 8.0, 1e-5);

  combat.giveItem(bruiser, ITEM_IDS.ORNAMENT_SHIELD);
  combat.useItem(bruiser, { itemPress: true }, [bruiser]);
  approx(bruiser.shieldTimer, 9.0, 1e-5);
});

// 9. Eggnog Slick triggers spin-out within 4.5m radius
test('Eggnog Slick 4.5m persistent hazard triggers spin-out and damps speed', () => {
  const hazards = new HazardManager(null);
  const owner = makeRacer('owner', { x: 0, y: 0, z: 0 });
  const victim = makeRacer('vic', { x: 0, y: 0, z: -2.8, vz: 30 });

  hazards.spawnSlick({
    ownerId: 'owner',
    position: { x: 0, y: 0, z: 0 },
    forward: { x: 0, y: 0, z: 1 },
    throwAhead: false,
    radius: 4.5,
  });

  // Step past armedDelay
  for (let i = 0; i < 15; i++) {
    hazards.step(FIXED_DT, [owner, victim]);
  }
  assert.ok(victim.spinOutTimer > 1.0, 'Eggnog slick must trigger spin-out');
  assert.ok(victim.velocity.z < 30, 'Eggnog slick must damp victim speed');
  assert.equal(hazards.slicks.length, 1, 'Eggnog slick persists on track after triggering');
});

// 10. EMP Aurora 1.4s telegraph -> 3.5s slow to unshielded rivals
test('EMP Aurora telegraphs 1.4s then slows unshielded rivals for 3.5s', () => {
  const combat = new CombatManager(null);
  const caster = makeRacer('caster');
  const unshielded = makeRacer('unshielded', { x: 50, z: 50 });
  const shielded = makeRacer('shielded', { x: -50, z: 50 });
  shielded.shieldTimer = 5.0;

  combat.giveItem(caster, ITEM_IDS.EMP_AURORA);
  combat.useItem(caster, { itemPress: true }, [caster, unshielded, shielded]);

  // During 1.4s telegraph (10 * 0.05 = 0.50s)
  for (let i = 0; i < 10; i++) {
    combat.step(0.05, [caster, unshielded, shielded]);
  }
  assert.ok(unshielded.empWarningTimer > 0, 'rivals receive EMP telegraph warning');
  assert.equal(unshielded.empTimer, 0, 'EMP must not apply before 1.4s telegraph expires');

  // Past 1.4s telegraph (another 20 * 0.05 = 1.00s -> total 1.50s)
  for (let i = 0; i < 20; i++) {
    combat.step(0.05, [caster, unshielded, shielded]);
  }
  approx(unshielded.empTimer, 3.5, 1e-4, 'unshielded rival slowed for 3.5s');
  assert.equal(shielded.empTimer, 0, 'shielded rival blocks EMP');
  assert.equal(shielded.shieldTimer, 0, 'shield consumed blocking EMP');
});

// 11. Reindeer Dash 3 charges, Zipper Rocket +35%, North Star Rush, Blizzard Twister, Sleigh Magnet, Rear Threat
test('Reindeer Dash 3 charges, Sleigh Magnet 22m pull, Blizzard Twister lift, and hasRearThreat', () => {
  const combat = new CombatManager(null);
  const p1 = makeRacer('p1', { x: 0, y: 0, z: 0, vz: 10 });
  const chaser = makeRacer('chaser', { x: 0, y: 0, z: -12, vz: 25 });

  assert.equal(hasRearThreat(p1, [p1, chaser]), true);
  assert.equal(hasRearThreat(chaser, [p1, chaser]), false);

  // Reindeer Dash: 3 manual charges
  combat.giveItem(p1, ITEM_IDS.REINDEER_DASH);
  assert.equal(p1.dashCharges, 3);
  combat.useItem(p1, { itemPress: true, steer: 1 }, [p1]);
  assert.equal(p1.dashCharges, 2);
  assert.equal(p1.heldItem, ITEM_IDS.REINDEER_DASH);
  assert.ok(p1.velocity.x > 0 && p1.velocity.z > 10);
  combat.useItem(p1, { itemPress: true, steer: 0 }, [p1]);
  combat.useItem(p1, { itemPress: true, steer: 0 }, [p1]);
  assert.equal(p1.dashCharges, 0);
  assert.equal(p1.heldItem, null);

  // Zipper Rocket 2.0s +35%
  combat.giveItem(p1, ITEM_IDS.ZIPPER_ROCKET);
  combat.useItem(p1, { itemPress: true }, [p1]);
  approx(p1.rocketTimer, 2.0, 1e-4);
  approx(p1.boostMult, 1.35, 1e-4);

  // Sleigh Magnet pulls drops within 22m
  const magnetOwner = makeRacer('mag', { x: 0, y: 0, z: 0 });
  magnetOwner.magnetTimer = 9.0;
  const drops = [
    {
      id: 'd1',
      kind: 'gift',
      position: { x: 0, y: 1, z: 16 },
      velocity: { x: 0, y: 0, z: 0 },
      radius: 0.5,
      pickupRadius: 2.5,
      graceTimer: 0,
    },
  ];
  for (let i = 0; i < 45; i++) {
    stepDroppedPickups(drops, FIXED_DT, { vehicles: [magnetOwner] });
  }
  assert.equal(drops.length, 0, 'Sleigh Magnet should pull & collect gift within 22m');

  // Blizzard Twister 10m vortex lifts rival
  const twisterCaster = makeRacer('tw', { x: 0, y: 0, z: 0 });
  const twisterVictim = makeRacer('twv', { x: 0, y: 0, z: 8 });
  combat.giveItem(twisterCaster, ITEM_IDS.BLIZZARD_TWISTER);
  combat.useItem(twisterCaster, { itemPress: true }, [twisterCaster, twisterVictim]);
  combat.step(FIXED_DT, [twisterCaster, twisterVictim]);
  assert.ok(twisterVictim.velocity.y > 5, 'Blizzard Twister should lift nearby car');
});

// 12. Hyper Shunt 4s & North Star Rush 6s battle KO + falling icicles & bouncing snowballs
test('Hyper Shunt tracks battle rival, North Star Rush KOs, and environmental hazards function', () => {
  const bus = new EventBus();
  const kos = [];
  bus.on(EVENT_TYPES.KO, (p) => kos.push(p));

  const combat = new CombatManager(null, { events: bus, modeId: MODE_IDS.ORNAMENT_WAR });
  const juggernaut = makeRacer('jug', { x: 0, y: 0, z: 0, vz: 20 });
  const rival = makeRacer('riv', { x: 0, y: 0, z: 2.5, ornaments: 2 });

  combat.giveItem(juggernaut, ITEM_IDS.HYPER_SHUNT);
  combat.useItem(juggernaut, { itemPress: true }, [juggernaut, rival]);
  approx(juggernaut.hyperShuntTimer, 4.0, 1e-4);
  approx(juggernaut.invulnTimer, 4.0, 1e-4);
  combat.step(FIXED_DT, [juggernaut, rival]);
  assert.equal(rival.ornaments, 1, 'Hyper Shunt should drop an ornament on ram');

  // North Star Rush instant KO in Ornament War
  const star = makeRacer('star', { x: 10, y: 0, z: 10, isPlayer: true });
  const victim = makeRacer('vic2', { x: 11, y: 0, z: 10, ornaments: 3 });
  combat.giveItem(star, ITEM_IDS.NORTH_STAR_RUSH);
  combat.useItem(star, { itemPress: true }, [star, victim]);
  approx(star.northStarTimer, 6.0, 1e-4);
  combat.step(FIXED_DT, [star, victim]);
  assert.equal(victim.eliminated, true, 'North Star Rush delivers instant ram KO in battle mode');
  assert.equal(kos.length, 1);

  // Environmental hazards: falling icicle & bouncing snowball
  const envTarget = makeRacer('env', { x: 30, y: 0, z: 30 });
  combat.hazards.spawnFallingIcicle({
    position: { x: 30, y: 0, z: 30 },
    warningTime: 0.2,
    dropHeight: 5,
    fallSpeed: 30,
  });
  for (let i = 0; i < 30; i++) combat.hazards.step(FIXED_DT, [envTarget]);
  assert.ok(envTarget.spinOutTimer > 0, 'Falling icicle should stun vehicle on impact');

  const snowTarget = makeRacer('snowT', { x: 40, y: 1, z: 40 });
  combat.hazards.spawnBouncingSnowball({
    position: { x: 40, y: 1, z: 38.5 },
    velocity: { x: 0, y: 2, z: 15 },
  });
  for (let i = 0; i < 10; i++) combat.hazards.step(FIXED_DT, [snowTarget]);
  assert.ok(snowTarget.spinOutTimer > 0, 'Bouncing snowball should spin out hit vehicle');
});

console.log(`\nAll ${passed} combat unit tests passed.`);
