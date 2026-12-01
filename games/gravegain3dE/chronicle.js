import { chapters, questPointTotal, questPoints } from './campaign.js';
import { SKILLS_RS, levelForXp } from './professions.js';
import { WORLD_BOSSES } from './wilderness.js';
import { distance } from './geometry.js';
import { enemyLabel } from './enemies.js';
import { gearDamage, gearHaste, isSafe, items, pileValue, sellItem, townAt, towns } from './loot.js';
import { STOCK } from './items.js';
import { PLACES, REGIONS, REGION_TUNES, TRAVEL_ROUTES, placeById, regionOf } from './world.js';
import { FIREWOOD_ORDER, RAW_FISH, SKILL_IDS, SKILL_NAMES, SMITH_ORDER, SPOTS, addXp, nearestFire, nearestSpot, skillLevel, tryCook, tryGather } from './skilling.js';
import { advanceEnemies, applyDamage, maxHealth, races, respawn } from './simulation.js';

// Single-player life around the shrine campaign. The realm never runs this,
// and world.hunt stays reserved for repeatable shrine encounters.
export const mounts = {
  boar: { name: 'Ash boar', cost: 18, speed: 1.38, vitality: 0, model: 'gg-enemy-ash-boar' },
  wolf: { name: 'Grave wolf', cost: 26, speed: 1.42, vitality: 0, model: 'gg-enemy-grave-wolf' },
  stag: { name: 'Moon stag', cost: 34, speed: 1.45, vitality: 0, model: 'gg-enemy-moon-stag' },
  horse: { name: 'Moonsteed', cost: 40, speed: 1.45, vitality: 8, model: 'gg-mount-horse' },
  bear: { name: 'Ember bear', cost: 44, speed: 1.3, vitality: 25, model: 'gg-mount-bear' },
  tiger: { name: 'Grave tiger', cost: 55, speed: 1.55, vitality: 0, model: 'gg-mount-tiger' }
};

export const npcs = [
  { id: 'vessa', name: 'Vessa Roadwarden', race: 'elf', town: 'Three Roads', x: 0, z: 20 },
  { id: 'bram', name: 'Bram Forkbeard', race: 'dwarf', town: 'Three Roads', x: 14, z: 12 },
  { id: 'yarrow', name: 'Yarrow', race: 'elf', town: 'Three Roads', x: -18, z: 10 },
  { id: 'nix', name: 'Nix', race: 'orc', town: 'Three Roads', x: 12, z: -22 },
  { id: 'grak', name: 'Grak Ashhide', race: 'orc', town: 'Three Roads', x: -10, z: -24 },
  { id: 'fen', name: 'Fen Quickfoot', race: 'elf', town: 'Three Roads', x: -24, z: -6 },
  { id: 'hob', name: 'Old Hob', race: 'dwarf', town: 'Three Roads', x: 24, z: -6 },
  { id: 'dora', name: 'Dora Embernail', race: 'dwarf', town: 'Iron Hearth', x: -330, z: -152 },
  { id: 'korv', name: 'Korv Anvil', race: 'dwarf', town: 'Iron Hearth', x: -322, z: -158 },
  { id: 'lira', name: 'Lira Moss', race: 'elf', town: 'Grovewatch', x: 330, z: -152 },
  { id: 'sable', name: 'Sable Thorn', race: 'elf', town: 'Grovewatch', x: 338, z: -158 },
  { id: 'sella', name: 'Sella Cinder', race: 'dwarf', town: 'Ember Post', x: -202, z: -24 },
  { id: 'tam', name: 'Odd Tam', race: 'orc', town: 'Ember Post', x: -198, z: -16 },
  { id: 'pell', name: 'Pell Underbough', race: 'elf', town: 'Mire Hollow', x: 202, z: -24 },
  { id: 'mossok', name: 'Mossok', race: 'orc', town: 'Mire Hollow', x: 198, z: -16 },
  { id: 'seth', name: 'Seth Granite', race: 'dwarf', town: 'Northgate', x: -72, z: 326 },
  { id: 'wren', name: 'Wren Hollow', race: 'elf', town: 'Southridge', x: 82, z: -336 }
];

const wardens = ['vessa', 'dora', 'lira'];
const levelFor = xp => Math.min(12, 1 + Math.floor(xp / 40));
const homeOf = npc => towns.find(town => town.name === npc.town);

export function attachChronicle(world, saved = {}) {
  const quests = saved?.quests ?? {};
  world.chronicle = {
    xp: Number.isFinite(saved?.xp) && saved.xp > 0 ? Math.min(2000, saved.xp) : 0,
    level: 1,
    meal: Number.isFinite(saved?.meal) && saved.meal > 0 ? Math.min(60, saved.meal) : 0,
    mount: Object.hasOwn(mounts, saved?.mount) ? saved.mount : null,
    mark: reviveMark(saved?.mark),
    bounties: Number.isInteger(saved?.bounties) && saved.bounties > 0 ? Math.min(240, saved.bounties) : 0,
    quests: {
      fang: quests.fang === 'done' ? 'done' : 'open',
      grove: quests.grove === 'done' ? 'done' : 'open',
      oath: quests.oath === 'done' ? 'done' : 'open',
      pilgrimage: quests.pilgrimage === 'done' ? 'done' : 'open',
      ember: quests.ember === 'done' ? 'done' : 'open',
      flats: quests.flats === 'done' ? 'done' : 'open',
      mire: quests.mire === 'done' ? 'done' : 'open',
      overlook: quests.overlook === 'done' ? 'done' : 'open',
      bells: quests.bells === 'done' ? 'done' : 'open',
      kin: quests.kin === 'done' ? 'done' : 'open',
      stores: quests.stores === 'done' ? 'done' : 'open',
      catch: quests.catch === 'done' ? 'done' : 'open'
    },
    sights: Array.isArray(saved?.sights)
      ? saved.sights.filter(id => PLACES.some(place => place.id === id)).slice(0, 32)
      : [],
    talked: Array.isArray(saved?.talked) ? saved.talked.filter(id => npcs.some(npc => npc.id === id)) : [],
    seenTowns: Array.isArray(saved?.seenTowns) && saved.seenTowns.length
      ? saved.seenTowns.filter(name => towns.some(town => town.name === name))
      : ['Three Roads'],
    seenRegions: Array.isArray(saved?.seenRegions)
      ? saved.seenRegions.filter(id => REGIONS.some(region => region.id === id)).slice(0, 8)
      : [],
    tunes: Array.isArray(saved?.tunes)
      ? saved.tunes.filter(id => Object.values(REGION_TUNES).some(tune => tune.id === id)).slice(0, 8)
      : [],
    skills: Object.fromEntries(SKILL_IDS.map(id => [id, Math.max(0, saved?.skills?.[id] | 0)])),
    shrines: [0, 1, 2, 3].map(index => saved?.shrines?.[index] ? 1 : 0),
    groveSeen: Boolean(saved?.groveSeen),
    kills: Array.isArray(saved?.kills) ? saved.kills.filter(id => typeof id === 'string').slice(0, 16) : [],
    speaker: '',
    line: '',
    coach: Number.isInteger(saved?.coach) ? Math.max(0, Math.min(4, saved.coach)) : (world.chapter > 0 ? 4 : 0),
    phase: Number.isInteger(saved?.phase) ? ((saved.phase % 3) + 3) % 3 : 0,
    rain: Boolean(saved?.rain),
    events: [],
    revision: 1
  };
  sync(world);
  return world.chronicle;
}

export function chronicleSave(world) {
  if (!world.chronicle) return undefined;
  const { events, ...rest } = world.chronicle;
  return rest;
}

export function chronicleBefore(world) {
  return {
    chapter: world.chapter,
    hunt: world.hunt,
    player: world.player,
    attack: world.player.attack,
    hp: world.enemies.map(enemy => enemy.hp),
    ids: world.enemies.map(enemy => enemy.id)
  };
}

export function chronicleInput(world, input) {
  if (!world.chronicle || !input.interact) return input;
  const player = world.player;
  if (world.piles.some(pile => distance(pile, player) <= 3)) return input;
  const site = chapters[world.chapter] ?? (world.complete ? chapters.find(shrine => distance(player, shrine) <= 4) : null);
  if (site && !isSafe(player) && distance(player, site) <= 4) return input;
  const npc = npcs.find(candidate => distance(candidate, player) <= 2.5 && isSafe(player));
  if (npc) {
    talk(world, npc);
    return { ...input, interact: false };
  }
  if (tryGather(world) || tryCook(world)) return { ...input, interact: false };
  return input;
}

export function chronicleAfter(world, before, dt, input = {}) {
  const chronicle = world.chronicle;
  if (!chronicle) return;
  let noted = false;
  const say = text => {
    world.notice = text;
    noted = true;
    chronicle.revision++;
  };
  if (chronicle.meal > 0) {
    chronicle.meal = Math.max(0, chronicle.meal - dt);
    if (!chronicle.meal) say('The hearth meal fades.');
  }

  const died = world.player !== before.player;
  if (!died && world.chapter !== before.chapter) {
    before.ids.forEach((id, index) => { if (before.hp[index] > 0) noteKill(world, id); });
  } else if (!died && before.hunt !== null && world.hunt === null) {
    before.ids.forEach((id, index) => { if (before.hp[index] > 0) noteKill(world, id); });
  } else if (!died) {
    world.enemies.forEach((enemy, index) => {
      if (before.hp[index] > 0 && enemy.hp <= 0) noteKill(world, enemy.id);
    });
  }

  const mark = chronicle.mark;
  if (mark?.hp > 0 && !world.active && !died) {
    const swung = world.player.attack > before.attack;
    const kit = races[world.race];
    const range = kit.range + (world.player.casting ? 2 : 0);
    if (swung && (!input.aimedEnemy || input.aimedEnemy === mark || world.player.casting) && !isSafe(world.player) && distance(world.player, mark) <= range) {
      const damage = (world.player.casting ? kit.special : kit.attack) + 5 * world.chapter + gearDamage(world.carried, world.gear);
      if (input.aimedEnemy === mark) world.player.yaw = Math.atan2(mark.x - world.player.x, mark.z - world.player.z);
      applyDamage(mark, damage, world.onDamage);
      mark.hurt = .2;
    }
    if (mark.hp <= 0) {
      chronicle.mark = null;
      const payout = 18 + 6 * Math.min(12, Math.max(0, mark.tier | 0));
      world.carried.moonstone += payout;
      chronicle.bounties = Math.min(240, (chronicle.bounties | 0) + 1);
      noteKill(world, 'tomb-spider');
      chronicle.events.push('quest');
      say('The marked spider falls. +' + payout + ' moonstone.');
    } else {
      advanceEnemies([mark], [world.player], dt, false, world.onDamage);
      if (!world.player.hp) respawn(world);
    }
  }

  const town = townAt(world.player);
  if (town && !chronicle.seenTowns.includes(town.name)) {
    chronicle.seenTowns.push(town.name);
    chronicle.xp += 12;
    chronicle.events.push('town');
    chronicle.revision++;
    if (!noted) say(town.name + ' takes you in. Your pack is safe inside the ward.');
  }

  for (const place of PLACES) {
    if (place.kind !== 'landmark') continue;
    if (chronicle.sights.includes(place.id)) continue;
    if (distance(world.player, place) > 10) continue;
    chronicle.sights.push(place.id);
    chronicle.xp += 6;
    chronicle.events.push('travel');
    chronicle.revision++;
    if (!noted) say(place.name + ' mapped. ' + place.blurb);
  }

  const region = regionOf(world.player.x, world.player.z);
  if (region && !chronicle.seenRegions.includes(region.id)) {
    chronicle.seenRegions.push(region.id);
    chronicle.xp += 10;
    chronicle.events.push('travel');
    chronicle.revision++;
    if (!noted) say('You enter the ' + region.name + '. ' + region.blurb);
    const tune = REGION_TUNES[region.id];
    if (tune && !chronicle.tunes.includes(tune.id)) {
      chronicle.tunes.push(tune.id);
      chronicle.events.push('tune');
      chronicle.revision++;
      const fanfare = ' Music unlocked: ' + tune.title + ' (' + chronicle.tunes.length + '/' + REGIONS.length + ').';
      say(world.notice + fanfare);
    }
  }

  const at = id => {
    const place = placeById(id);
    return place && distance(world.player, place) <= 10;
  };
  const grant = (quest, moonstone, xp, text) => {
    if (chronicle.quests[quest] === 'done') return;
    chronicle.quests[quest] = 'done';
    world.carried.moonstone += moonstone;
    chronicle.xp += xp;
    chronicle.events.push('quest');
    say(text + ' +' + moonstone + ' moonstone.');
  };
  if (world.chapter >= 2 && at('moonstone-flats')) grant('flats', 16, 18, 'You walked the Moonstone Flats and read the sky-fall.');
  if (chronicle.rain && at('spore-mire')) grant('mire', 16, 18, 'You walked the Spore Mire in spore-rain.');
  if (world.complete && at('overlook')) grant('overlook', 20, 20, 'Giantess watched you close the overlook circuit.');
  if (chronicle.sights.includes('drowned-bell') && chronicle.sights.includes('hollow-oak')) {
    grant('bells', 14, 16, 'Both northern landmarks are mapped: bell and oak.');
  }

  if (world.chapter >= 1 && distance(world.player, chapters[1]) <= 6) chronicle.groveSeen = true;
  if (world.complete) {
    chapters.forEach((site, index) => {
      if (distance(world.player, site) <= 5) chronicle.shrines[index] = 1;
    });
    if (chronicle.quests.pilgrimage !== 'done' && chronicle.shrines.every(Boolean)) {
      chronicle.quests.pilgrimage = 'done';
      world.carried.moonstone += 30;
      chronicle.xp += 24;
      chronicle.events.push('quest');
      say('You closed the circuit of shrines. +30 moonstone.');
    }
  }

  if (chronicle.coach === 0 && (input.x || input.z)) chronicle.coach = 1;
  else if (chronicle.coach === 1 && (input.attack || input.dodge || input.special)) chronicle.coach = 2;
  else if (chronicle.coach === 2 && world.player.attack > before.attack) chronicle.coach = 3;
  else if (chronicle.coach === 3 && (input.bank || input.craft || chronicle.seenTowns.length > 1)) chronicle.coach = 4;
  stepTravelers(world, dt);

  if (chronicle.speaker) {
    const speaker = npcs.find(npc => npc.id === chronicle.speaker);
    if (!speaker || distance(world.player, speaker) > 4.5) {
      chronicle.speaker = '';
      chronicle.line = '';
    }
  }

  const previous = chronicle.level;
  sync(world);
  if (world.player !== before.player) world.player.hp = maxHealth(world);
  if (chronicle.level > previous) {
    chronicle.events.push('level');
    chronicle.revision++;
    if (!noted) world.notice = 'Renown ' + chronicle.level + '. The road knows your name.';
  }
}

export function takeEvents(world) {
  const events = world.chronicle?.events ?? [];
  if (world.chronicle) world.chronicle.events = [];
  return events;
}

export function useService(world, id) {
  const chronicle = world.chronicle;
  if (!chronicle) return false;
  if (!isSafe(world.player)) {
    world.notice = 'Town services answer inside a ward.';
    return false;
  }
  const pay = cost => {
    if (world.carried.moonstone < cost) {
      world.notice = 'That costs ' + cost + ' carried moonstone.';
      return false;
    }
    world.carried.moonstone -= cost;
    return true;
  };
  if (id.startsWith('buy-')) {
    const itemId = id.slice(4);
    const offer = items[itemId];
    if (!offer?.cost) return false;
    if (!pay(offer.cost)) return false;
    world.carried[itemId] = (world.carried[itemId] || 0) + 1;
    world.notice = 'Bought ' + offer.name + '. Equip it from Hero.';
    chronicle.events.push('quest');
    chronicle.revision = (chronicle.revision || 0) + 1;
    return true;
  }
  if (id === 'rest') {
    world.player.hp = maxHealth(world);
    world.notice = 'The cot is free. You are whole.';
  } else if (id === 'meal') {
    if (!pay(4)) return false;
    chronicle.meal = 40;
    world.player.hp = Math.min(maxHealth(world), world.player.hp + 28);
    world.notice = 'Yarrow’s meal quickens your feet.';
    chronicle.events.push('quest');
  } else if (id.startsWith('mount-')) {
    const mount = id.slice(6);
    const offer = mounts[mount];
    if (!offer) return false;
    if (chronicle.mount === mount) {
      world.notice = 'The ' + offer.name.toLowerCase() + ' is already yours.';
      return false;
    }
    if (!pay(offer.cost)) return false;
    chronicle.mount = mount;
    world.notice = 'Grak leads out a ' + offer.name.toLowerCase() + '.';
    chronicle.events.push('travel');
  } else if (id === 'dismiss') {
    if (!chronicle.mount) {
      world.notice = 'You are already on foot.';
      return false;
    }
    chronicle.mount = null;
    world.notice = 'The mount waits in the pen.';
  } else if (id === 'bounty') {
    if (chronicle.mark?.hp > 0) {
      world.notice = 'A spider is already marked ' + (chronicle.mark.where || 'north of the beacon') + '.';
      return false;
    }
    const spot = bountySpot(chronicle);
    const tier = bountyLevel(chronicle);
    chronicle.mark = reviveMark({ x: spot.x, z: spot.z, hp: bountyHp(chronicle), tier, where: spot.where });
    world.notice = 'Nix marks a tomb spider ' + spot.where + '. +' + bountyReward(chronicle) + ' moonstone if you put it down.';
    chronicle.events.push('quest');
  } else return false;
  sync(world);
  chronicle.revision++;
  return true;
}

// Eat a field tonic from the pack, anywhere. Heals up to max health.
export function useItem(world, id) {
  const item = items[id];
  if (!item?.heal || !world.carried[id]) return false;
  if (world.player.hp >= maxHealth(world)) {
    world.notice = 'Already whole. Save the ' + item.name.toLowerCase() + ' for the road.';
    return false;
  }
  world.carried[id]--;
  world.player.hp = Math.min(maxHealth(world), world.player.hp + item.heal);
  world.notice = 'Ate ' + item.name + ' (+' + item.heal + ' health).';
  return true;
}

export function destinations(world) {
  const chronicle = world.chronicle;
  if (!chronicle) return [];
  const here = townAt(world.player)?.name;
  const list = towns.filter(town => chronicle.seenTowns.includes(town.name) && town.name !== here).map(town => ({
    id: 'town:' + town.name, label: town.name, x: town.x, z: town.z
  }));
  chapters.forEach((site, index) => {
    if (world.chapter > index) list.push({ id: 'shrine:' + index, label: site.location + ' shrine', x: site.x, z: site.z });
  });
  return list;
}

export function travelTo(world, id) {
  if (!world.chronicle) return false;
  if (world.active) {
    world.notice = 'Finish the fight before you take a waystone.';
    return false;
  }
  if (!isSafe(world.player)) {
    world.notice = 'Waystones answer inside a town.';
    return false;
  }
  const destination = destinations(world).find(entry => entry.id === id);
  if (!destination) {
    world.notice = 'That waystone is not awake yet.';
    return false;
  }
  world.player.x = destination.x;
  world.player.z = destination.z;
  world.notice = 'The waystone sets you down at ' + destination.label + '.';
  world.chronicle.events.push('travel');
  world.chronicle.revision++;
  return true;
}

export function journalEntries(world) {
  const qp = questPoints(world);
  const rows = [{
    title: 'Quest points',
    detail: `${qp} of ${questPointTotal()} — shrines award points when their stories fall.`,
    state: qp > 0 ? 'done' : 'open'
  }];
  const reqText = site => (site.req || []).map(r => {
    const lvl = levelForXp(world.professions?.xp?.[r.skill] || 0);
    const name = r.skill[0].toUpperCase() + r.skill.slice(1);
    return `${name} ${lvl}/${r.level}`;
  }).join(' & ');
  for (const [index, site] of chapters.entries()) {
    const reqs = reqText(site);
    const qpText = `+${site.qp || 0} QP`;
    const base = world.hunt === index ? 'A repeatable hunt is awake here.' : index < world.chapter ? site.clear : index === world.chapter ? site.hint : 'Still ahead on the road.';
    rows.push({
      title: site.name,
      detail: index < world.chapter ? `${base} (${qpText} earned)` : reqs ? `${base} Requires ${reqs}. (${qpText})` : `${base} (${qpText})`,
      state: world.hunt === index || index === world.chapter ? 'now' : index < world.chapter ? 'done' : 'later'
    });
  }
  const chronicle = world.chronicle;
  if (!chronicle) return rows;
  rows.push(
    { title: 'Dora’s fang', detail: chronicle.quests.fang === 'done' ? 'Iron Hearth has its fang.' : 'Bring Dora Embernail one tomb fang.', state: chronicle.quests.fang },
    { title: 'Lira’s walk', detail: chronicle.quests.grove === 'done' ? 'The grove shrine has been walked.' : world.chapter < 1 ? 'Light the beacon before Lira’s errand.' : chronicle.groveSeen ? 'Return to Lira at Grovewatch.' : 'Walk the green grove shrine, then return to Lira.', state: chronicle.quests.grove === 'done' ? 'done' : world.chapter < 1 ? 'later' : 'open' },
    { title: 'Three wards', detail: chronicle.quests.oath === 'done' ? 'Vessa, Dora, and Lira know your name.' : 'Speak with Vessa at Three Roads, Dora at Iron Hearth, and Lira at Grovewatch.', state: chronicle.quests.oath },
    { title: 'Shrine circuit', detail: chronicle.quests.pilgrimage === 'done' ? 'The four shrines have been walked again.' : 'After the Bone Crown, visit every shrine.', state: world.complete ? chronicle.quests.pilgrimage : 'later' },
    { title: 'Nix’s mark', detail: chronicle.mark?.hp > 0 ? 'A tomb spider is marked ' + (chronicle.mark.where || 'north of the beacon') + '.' : (chronicle.bounties | 0) > 0 ? 'Nix’s marks grow meaner and richer. Ask for the next one (' + bountyReward(chronicle) + ' moonstone).' : 'Nix will mark another spider whenever you ask.', state: chronicle.mark?.hp > 0 ? 'now' : 'open' },
    { title: 'Halfway words', detail: chronicle.quests.ember === 'done' ? 'Ember Post and Mire Hollow trade words again.' : 'Speak with Sella Cinder at Ember Post and Pell Underbough at Mire Hollow.', state: chronicle.quests.ember },
    { title: 'Sky-fall reading', detail: chronicle.quests.flats === 'done' ? 'The Moonstone Flats have been read.' : world.chapter < 2 ? 'A crashed sky-field waits south-east. The forge road leads there.' : 'Walk the Moonstone Flats south-east of Grovewatch.', state: world.chapter < 2 ? 'later' : chronicle.quests.flats },
    { title: 'Mire lights', detail: chronicle.quests.mire === 'done' ? 'The Spore Mire was walked in spore-rain.' : 'Call spore-rain with K, then walk the Spore Mire south-west of Iron Hearth.', state: chronicle.quests.mire },
    { title: 'Overlook circuit', detail: chronicle.quests.overlook === 'done' ? 'Giantess saw you at the overlook.' : 'After the Bone Crown, stand in the stone ring at the north edge.', state: world.complete ? chronicle.quests.overlook : 'later' },
    { title: 'Bell and oak', detail: chronicle.quests.bells === 'done' ? 'The Drowned Bell and the Hollow Oak are both mapped.' : 'Map the Drowned Bell north-west and the Hollow Oak north-east.', state: chronicle.quests.bells },
    { title: 'Quarry kin', detail: chronicle.quests.kin === 'done' ? 'Korv and Sable compared stone and seed.' : 'Speak with Korv Anvil at Iron Hearth and Sable Thorn at Grovewatch.', state: chronicle.quests.kin },
    { title: 'Vessa’s stores', detail: chronicle.quests.stores === 'done' ? 'The palisade stands stocked.' : 'Bring Vessa Roadwarden three grove oak logs.', state: chronicle.quests.stores },
    { title: 'Pell’s catch', detail: chronicle.quests.catch === 'done' ? 'The smokehouse smells of trout.' : 'Bring Pell Underbough two mire trout.', state: chronicle.quests.catch }
  );
  const slain = world.wilderness?.bossSlain || {};
  const bossBits = WORLD_BOSSES.map(b => `${b.name} ${slain[b.id] ? '✓' : '·'}`);
  bossBits.push(world.complete ? 'Bone Goliath ✓' : 'Bone Goliath ·');
  const bossesDone = WORLD_BOSSES.filter(b => slain[b.id]).length + (world.complete ? 1 : 0);
  const capes = SKILLS_RS.filter(s => (world.professions?.bag?.['cape_' + s.id] || 0) > 0).map(s => s.name);
  const tunes = chronicle.tunes || [];
  const clues = world.activities?.cluesSolved || 0;
  const dungeons = world.activities?.dungeonClears || 0;
  const slayerDone = world.wilderness?.slayerCompleted || 0;
  const slayerStreak = world.wilderness?.slayerStreak || 0;
  const complete = bossesDone === 4 && capes.length === 8 && tunes.length === 6;
  rows.push(
    { title: 'Collection log', detail: `${bossesDone}/4 bosses · ${capes.length}/8 capes · ${tunes.length}/6 tunes`, state: complete ? 'done' : 'open' },
    { title: 'Bosses', detail: bossBits.join(' · '), state: bossesDone === 4 ? 'done' : 'open' },
    { title: 'Master capes', detail: capes.length ? capes.join(', ') : 'No 99s yet — the capes wait.', state: capes.length ? 'done' : 'open' },
    { title: 'Melodies', detail: tunes.length ? `${tunes.length}/6 unlocked` : 'Walk each land to learn its song.', state: tunes.length === 6 ? 'done' : 'open' },
    { title: 'Treasure trails', detail: `${clues} casket${clues === 1 ? '' : 's'} unearthed.`, state: clues > 0 ? 'done' : 'open' },
    { title: 'Slayer record', detail: `${slayerDone} tasks done · streak ${slayerStreak}.`, state: slayerDone > 0 ? 'done' : 'open' },
    { title: 'Dungeons', detail: `${dungeons} wave dungeon${dungeons === 1 ? '' : 's'} cleared.`, state: dungeons > 0 ? 'done' : 'open' }
  );
  return rows;
}

export function serviceList(world = null) {
  // Each ward stocks its own shelves; without a town we fall back to everything.
  const shelf = world ? STOCK[townAt(world.player)?.name] : null;
  const stock = Array.isArray(shelf)
    ? shelf.filter(id => items[id]?.cost)
    : Object.keys(items).filter(id => items[id].cost);
  const shop = stock.map(id => ({
    id: 'buy-' + id,
    label: 'Buy ' + items[id].name + ' · ' + items[id].cost
  }));
  const stable = Object.entries(mounts).map(([id, offer]) => ({
    id: 'mount-' + id,
    label: 'Hire ' + offer.name.toLowerCase() + ' · ' + offer.cost + ' (×' + offer.speed + ')'
  }));
  return [
    { id: 'rest', label: 'Rest on the cot' },
    { id: 'meal', label: 'Hearth meal · 4 moonstone' },
    ...stable,
    { id: 'dismiss', label: 'Send the mount to the pen' },
    { id: 'bounty', label: 'Take Nix’s spider mark' },
    ...shop
  ];
}

export function heroLines(world) {
  const kit = races[world.race];
  const chronicle = world.chronicle;
  const mount = chronicle?.mount ? mounts[chronicle.mount].name : 'On foot';
  const gear = world.gear || {};
  return [
    world.race[0].toUpperCase() + world.race.slice(1) + ' · ' + kit.ability,
    'Health ' + Math.ceil(world.player.hp) + ' / ' + maxHealth(world),
    chronicle ? 'Renown ' + chronicle.level + ' · ' + chronicle.xp + ' experience' : 'Renown is kept in the single-player chronicle.',
    mount,
    'Weapon ' + (gear.weapon ? items[gear.weapon].name : 'unarmed pack bonus +' + gearDamage(world.carried, gear)),
    'Armor ' + (gear.armor ? items[gear.armor].name : 'none') + ' · Jewelry ' + (gear.jewelry ? items[gear.jewelry].name : 'none'),
    chronicle?.meal > 0 ? 'Hearth meal · ' + Math.ceil(chronicle.meal) + 's' : 'No meal burning'
  ];
}

export function codexEntries(world) {
  const chapter = world.chapter;
  const killed = world.chronicle?.kills ?? [];
  const known = id => killed.includes(id) || (chapter >= 1 && id === 'tomb-spider');
  const seenSight = id => (world.chronicle?.sights ?? []).includes(id);
  const seenTown = name => (world.chronicle?.seenTowns ?? []).includes(name);
  const entries = [
    ['Three Roads', 'The first ward on the north road. Deposit with B, withdraw with R, forge with C. Hero equips armor, weapons, and jewelry.', true],
    ['Iron Hearth', 'A dwarven ward east of the highlands. Dora Embernail works the door.', true],
    ['Grovewatch', 'An elven ward west of the groves. Lira Moss keeps the watch.', true],
    ['Ember Post', 'A cinder halfway post between Three Roads and Iron Hearth. Sella Cinder and Odd Tam keep it.', true],
    ['Mire Hollow', 'A stilt halfway post between Three Roads and Grovewatch. Pell Underbough and Mossok keep it.', true],
    ['Northgate', 'A granite halfway post on the last north mile. Seth Granite keeps it.', seenTown('Northgate')],
    ['Southridge', 'A bone-pale halfway post above the southern wastes. Wren Hollow keeps it.', seenTown('Southridge')],
    ['Halfway words', 'Sella Cinder and Pell Underbough trade news across the vale. Hear both.', world.chronicle?.quests?.ember === 'done'],
    ['Quarry kin', 'Korv Anvil measures stone at Iron Hearth. Sable Thorn keeps seed at Grovewatch.', world.chronicle?.quests?.kin === 'done'],
    ['Moonstone Flats', 'A crashed sky-field south-east of Grovewatch. Walk it after the forge wakes.', seenSight('moonstone-flats')],
    ['Spore Mire', 'A glowcap swamp south-west of Iron Hearth. Walk it under spore-rain.', seenSight('spore-mire')],
    ['Drowned Bell', 'A ruined bell tower in the north-west. Map it with the Hollow Oak.', seenSight('drowned-bell')],
    ['Hollow Oak', 'A vast hollow tree in the north-east. Map it with the Drowned Bell.', seenSight('hollow-oak')],
    ['Giant’s Overlook', 'A stone ring at the north edge. Stand in it after the Bone Crown falls.', seenSight('overlook')],
    ['Ashen Quarry', 'A played-out slate quarry west of the forge road.', seenSight('ashen-quarry')],
    ['Foxglove Terrace', 'Terraced planting beds east of the grove road.', seenSight('foxglove-terrace')],
    ['Warden’s Cross', 'A roadside cross north of Three Roads where wardens trade news.', seenSight('wardens-cross')],
    ['Northroad Arch', 'A monumental granite way-arch spanning the last north mile.', seenSight('north-arch')],
    ['Sunken Chapel', 'A drowned stone chapel slowly sinking into the highland turf.', seenSight('sunken-chapel')],
    ['Murmuring Stones', 'A humming spiral of floating moonstone pillars in the eastern reaches.', seenSight('murmuring-stones')],
    ['Bleached Ribs', 'Colossal leviathan ribs arching above the southern wastes trail.', seenSight('bleached-ribs')],
    ['Cinder Field', 'Warm basalt vents cracking open through cold eastern soil.', seenSight('cinder-field')],
    ['Mirror Pool', 'Still black water in the wastes that mirrors Giantess by day.', seenSight('mirror-pool')],
    ['Foxhollow', 'Timber-framed den hollows carved into the western highland ridges.', seenSight('foxhollow')],
    ['Thorngate', 'A thorn-choked timber gate standing over the eastern grove trail.', seenSight('thorngate')],
    ['Waystones', 'M opens waystones to towns you have entered and shrines you have cleared: ' + destinations(world).map(place => place.label).join(', ') + '.', true],
    ['Full loot', 'Inside a ward your pack is safe and your health knits. Outside, a fall leaves everything you carried on the ground. Equipped gear stays on your body.', true],
    ['Sparkite blade', 'Ten moonstone, one tomb fang, and one warden relic. Equip it for +8 damage. A Bone Crown is +15 when equipped.', chapter >= 2 || world.carried.blade > 0 || world.bank.blade > 0 || world.gear?.weapon],
    ['Outfit stalls', 'Town services sell hide, ward plate, Sparkite mail, rings, amulets, and charms. Equip them from Hero.', true],
    ['The beacon', chapters[0].clear, chapter >= 1],
    ['The grove', chapters[1].clear, chapter >= 2],
    ['The forge', chapters[2].clear, chapter >= 3],
    ['The Bone Crown', chapters[3].clear, world.complete],
    ['Tomb spider', 'Fast wildlife. They leave tomb fangs. Nix marks them for coin.', known('tomb-spider') || chapter >= 1],
    ['Mire beast', 'A sludge-born monster from the wet lowlands. Tough hide, short reach.', known('mire-beast') || chapter >= 1],
    ['Ash boar', 'Charges down the beacon road. Sidestep the charge, then punish.', known('ash-boar')],
    ['Mire toad', 'Laps at the roadside pools. Wide tongue, short temper.', known('mire-toad')],
    ['Grave wolf', 'Hunts the grove in packs of hunger. Keep moving.', known('grave-wolf')],
    ['Highland ram', 'Butts first, asks never. Its charge telegraphs long.', known('highland-ram')],
    ['Iron beetle', 'A forge pest in plate it did not earn. Short reach, stubborn hide.', known('iron-beetle')],
    ['Waste hyena', 'Laughs at the standing stones. Quick lunges, thin hide.', known('waste-hyena')],
    ['Ember drake', 'A whelp of the wastes with a hot temper. Give the flame room.', known('ember-drake')],
    ['Elf scout', 'Living grove wardens who will fight trespassers. Not every pointed ear serves the dead.', known('elf-scout') || chapter >= 2],
    ['Elf ranger', 'A grove ranger with a long bow-line. Close the gap or eat arrows.', known('elf-ranger')],
    ['Orc raider', 'Southern wastes fighters who raid the roads for moonstone and scrap.', known('orc-raider') || chapter >= 3],
    ['Orc skirmisher', 'Fast raiders of the forge road. They flank — mind the second one.', known('orc-skirmisher')],
    ['Orc berserker', 'A wastes champion. Heavy swings — the red ring is your whole warning.', known('orc-berserker')],
    ['Foxglove serpent', 'Nests in the terrace petals. Venom loves a standing target — dodge.', known('foxglove-serpent')],
    ['Dwarven thane', 'The forge’s oath-breaker in heavy plate. Watch the hammer wind-up — heavy, and slow enough to dodge.', known('dwarven-thane') || chapter >= 3],
    ['Elven necromancer', 'Rare occultists. Most grove dangers are living scouts and spiders; necromancy is the exception.', known('elven-necromancer') || chapter >= 2],
    ['Bone goliath', 'The crown at the standing stones. Clear the spider, then take the giant.', world.complete]
  ];
  const norm = s => s.replaceAll('’', "'");
  for (const place of PLACES) {
    if (place.kind !== 'landmark' || entries.some(entry => norm(entry[0]) === norm(place.name))) continue;
    entries.push([place.name, place.blurb + ' Map it on foot for 6 experience.', seenSight(place.id)]);
  }
  return entries.map(([title, detail, unlocked]) => ({ title, detail: unlocked ? detail : 'Still unwritten.', unlocked }));
}

export const helpLines = [
  'WASD or arrows move. Drag the world to look.',
  'Shift dodges a windup. The red ring is the strike.',
  'Space attacks. Q is your racial special. E loots, talks, or starts a shrine.',
  'Town wards protect your pack. B deposits, R withdraws, C forges a blade. I opens Hero to equip armor, weapons, and jewelry.',
  'G opens town services: rest, a meal, mounts, and Nix’s mark. M opens waystones.',
  'J journal, I hero, N codex, H help, L changes the hour, K calls spore-rain, Esc opens the menu.',
  'After the four shrines, interact at any shrine for a repeatable hunt worth half the original moonstone.',
  'Iron Hearth stands east. Grovewatch stands west. Both are warded towns.'
];

export function promptFor(world) {
  const player = world.player;
  const loot = world.piles.find(pile => distance(pile, player) <= 3);
  if (loot) return 'E  Loot ' + loot.label;
  const site = chapters[world.hunt ?? world.chapter];
  if (site && !world.active && !isSafe(player) && distance(player, site) <= 4) return 'E  ' + (world.complete ? 'Start a hunt' : site.interaction);
  if (world.chronicle) {
    const npc = npcs.find(candidate => distance(candidate, player) <= 2.5 && isSafe(player));
    if (npc) return 'E  Talk to ' + npc.name;
    const spot = nearestSpot(world);
    if (spot) return 'E  ' + spot.verb + ' ' + spot.label;
    if (nearestFire(world) && RAW_FISH.some(entry => (world.carried[entry.raw] || 0) > 0)) return 'E  Cook fish';
  }
  if (isSafe(player)) return 'G  Town services · B deposit · C forge';
  return '';
}

export function sideGoal(world) {
  const chronicle = world.chronicle;
  if (!chronicle) return '';
  if (chronicle.mark?.hp > 0) return 'Marked spider ' + (chronicle.mark.where || 'north of the beacon');
  if (chronicle.quests.fang !== 'done') return 'Dora at Iron Hearth wants a tomb fang';
  if (chronicle.quests.grove !== 'done' && world.chapter >= 1) return chronicle.groveSeen ? 'Return to Lira at Grovewatch' : 'Walk the grove shrine for Lira';
  if (chronicle.quests.oath !== 'done') return 'Speak with Vessa, Dora, and Lira';
  if (chronicle.quests.stores !== 'done') return 'Vessa at Three Roads wants three oak logs';
  if (chronicle.quests.catch !== 'done') return 'Pell at Mire Hollow wants two mire trout';
  if (chronicle.quests.ember !== 'done') {
    if (chronicle.talked.includes('sella')) return 'Carry Sella’s words to Pell at Mire Hollow';
    if (chronicle.talked.includes('pell')) return 'Carry Pell’s words to Sella at Ember Post';
    return 'Halfway posts want words: Ember Post and Mire Hollow';
  }
  if (chronicle.quests.kin !== 'done' && (chronicle.talked.includes('korv') || chronicle.talked.includes('sable'))) {
    return chronicle.talked.includes('korv') ? 'Take Korv’s measure to Sable at Grovewatch' : 'Take Sable’s seed-note to Korv at Iron Hearth';
  }
  if (chronicle.quests.bells !== 'done' && (chronicle.sights.includes('drowned-bell') || chronicle.sights.includes('hollow-oak'))) {
    return chronicle.sights.includes('drowned-bell') ? 'Map the Hollow Oak north-east' : 'Map the Drowned Bell north-west';
  }
  if (world.complete && chronicle.quests.pilgrimage !== 'done') return 'Walk all four shrines once more';
  return chronicle.mount ? 'Mounted · ' + mounts[chronicle.mount].name : '';
}

// Road travelers: walkers pacing TRAVEL_ROUTES back and forth. Runtime state
// lives on the world (never saved); main.js renders each entry every frame.
export function stepTravelers(world, dt) {
  if (!world.travelers) {
    world.travelers = TRAVEL_ROUTES.map(route => ({
      id: route.id, race: route.race, speed: route.speed,
      x: route.path[0][0], z: route.path[0][1], leg: 0, dir: 1, yaw: 0
    }));
  }
  for (const t of world.travelers) {
    const route = TRAVEL_ROUTES.find(r => r.id === t.id);
    if (!route || route.path.length < 2) continue;
    let target = t.leg + t.dir;
    if (target < 0 || target >= route.path.length) {
      t.dir *= -1;
      target = t.leg + t.dir;
      if (target < 0 || target >= route.path.length) continue;
    }
    const dx = route.path[target][0] - t.x;
    const dz = route.path[target][1] - t.z;
    const d = Math.hypot(dx, dz);
    const step = t.speed * Math.max(0, dt);
    if (d <= step) {
      t.x = route.path[target][0];
      t.z = route.path[target][1];
      t.leg = target;
    } else {
      t.x += dx / d * step;
      t.z += dz / d * step;
      t.yaw = Math.atan2(dx, dz);
    }
  }
  return world.travelers;
}

// Right-click examine: one line about whatever is under the cursor.
export function describeTarget(kind, ref) {
  if (!ref) return '';
  if (kind === 'enemy') {
    const hp = Number.isFinite(ref.hp) ? (Number.isFinite(ref.maxHp) ? ` — ${Math.ceil(ref.hp)}/${ref.maxHp} HP` : ` — ${Math.ceil(ref.hp)} HP`) : '';
    const dmg = Number.isFinite(ref.damage) ? `, strikes for ${ref.damage}` : '';
    return `${ref.boss ? 'Boss — ' : ''}${enemyLabel(ref.id)}${hp}${dmg}.`;
  }
  if (kind === 'npc') {
    return `${ref.name} — ${ref.race} of ${ref.town}.`;
  }
  if (kind === 'loot') {
    return `${ref.label || 'Loot pile'} — worth ${pileValue(ref)} moonstone.`;
  }
  return '';
}

export function coachLine(world) {
  return [
    'The atlas sits at the right. WASD moves, and dragging the ground looks around.',
    'Shift dodges. Attack after the red ring, not during it.',
    'Space strikes. Q spends your racial special.',
    'Wards keep your pack. B deposits, R withdraws, and C forges inside town.',
    ''
  ][world.chronicle?.coach ?? 4] ?? '';
}

export function facing(npc) {
  const home = homeOf(npc);
  return Math.atan2(home.x - npc.x, home.z - npc.z);
}

// Nix's bounty escalates: each completed mark raises the next spider's
// toughness and payout, and moves its hunting ground around the wilds.
// Tier 0 matches the original single mark exactly (70 hp, +18 moonstone).
export const BOUNTY_MARKS = [
  { x: 140, z: 300, where: 'north of the beacon' },
  { x: 200, z: 240, where: 'on the grove road' },
  { x: -200, z: 180, where: 'on the forge road' },
  { x: 80, z: -220, where: 'above the southern wastes' }
];

export const bountyLevel = chronicle => Math.min(12, Math.max(0, chronicle?.bounties | 0));
export const bountySpot = chronicle => BOUNTY_MARKS[bountyLevel(chronicle) % BOUNTY_MARKS.length];
export const bountyHp = chronicle => 70 + 20 * bountyLevel(chronicle);
export const bountyReward = chronicle => 18 + 6 * bountyLevel(chronicle);

function reviveMark(data) {
  if (!data || !(data.hp > 0)) return null;
  return {
    id: 'tomb-spider',
    x: Number.isFinite(data.x) ? data.x : 140,
    z: Number.isFinite(data.z) ? data.z : 300,
    hp: Math.min(310, data.hp),
    maxHp: Math.max(Math.min(310, data.hp), 70 + 20 * Math.min(12, Math.max(0, data.tier | 0))),
    tier: Math.max(0, data.tier | 0),
    where: typeof data.where === 'string' ? data.where : 'north of the beacon',
    speed: 4.2, damage: 8, reach: 1.7,
    yaw: 0, cooldown: 0, windup: 0, hurt: 0, deadFor: 0, moving: false
  };
}

function noteKill(world, id) {
  world.chronicle.xp += 8;
  if (!world.chronicle.kills.includes(id)) world.chronicle.kills.push(id);
}

function sync(world) {
  const chronicle = world.chronicle;
  chronicle.level = levelFor(chronicle.xp);
  world.vitality = (chronicle.level - 1) * 8;
  world.mount = chronicle.mount || null;
  const stable = chronicle.mount ? mounts[chronicle.mount] : null;
  world.mountSpeed = stable?.speed ?? 1;
  world.mountVitality = stable?.vitality ?? 0;
  world.haste = Math.max(chronicle.meal > 0 ? 1.16 : 1, gearHaste(world.gear));
}

function talk(world, npc) {
  const chronicle = world.chronicle;
  chronicle.speaker = npc.id;
  if (!chronicle.talked.includes(npc.id)) chronicle.talked.push(npc.id);
  chronicle.line = lineFor(world, npc);
  if (npc.id === 'korv' && (world.carried[SMITH_ORDER.need] || 0) >= SMITH_ORDER.count) {
    world.carried[SMITH_ORDER.need] -= SMITH_ORDER.count;
    world.carried.moonstone += SMITH_ORDER.moonstone;
    const up = addXp(chronicle, 'smith', SMITH_ORDER.xp);
    chronicle.xp += 10;
    chronicle.line = 'Korv hefts the sparkite ore. Smithing stock for the forge. +' + SMITH_ORDER.moonstone + ' moonstone.' + up;
    world.notice = chronicle.line;
    chronicle.events.push('quest');
  }
  if (npc.id === 'yarrow' && (world.carried[FIREWOOD_ORDER.need] || 0) >= FIREWOOD_ORDER.count) {
    world.carried[FIREWOOD_ORDER.need] -= FIREWOOD_ORDER.count;
    world.carried.moonstone += FIREWOOD_ORDER.moonstone;
    const up = addXp(chronicle, 'cook', FIREWOOD_ORDER.xp);
    chronicle.xp += 10;
    chronicle.line = 'Yarrow stacks the oak by the kitchen. +' + FIREWOOD_ORDER.moonstone + ' moonstone.' + up;
    world.notice = chronicle.line;
    chronicle.events.push('quest');
  }
  if (npc.id === 'vessa' && chronicle.quests.stores !== 'done' && (world.carried.log_oak || 0) >= 3) {
    world.carried.log_oak -= 3;
    world.carried.moonstone += 18;
    chronicle.quests.stores = 'done';
    const up = addXp(chronicle, 'woodcut', 30);
    chronicle.xp += 12;
    chronicle.line = 'Vessa stacks the oak for the palisade. +18 moonstone.' + up;
    world.notice = chronicle.line;
    chronicle.events.push('quest');
  }
  if (npc.id === 'pell' && chronicle.quests.catch !== 'done' && (world.carried.raw_trout || 0) >= 2) {
    world.carried.raw_trout -= 2;
    world.carried.moonstone += 20;
    chronicle.quests.catch = 'done';
    const up = addXp(chronicle, 'fish', 25);
    chronicle.xp += 12;
    chronicle.line = 'Pell guts the trout for the smokehouse. +20 moonstone.' + up;
    world.notice = chronicle.line;
    chronicle.events.push('quest');
  }
  if (npc.id === 'dora' && chronicle.quests.fang !== 'done' && world.carried.fang > 0) {
    world.carried.fang--;
    world.carried.moonstone += 14;
    chronicle.quests.fang = 'done';
    chronicle.xp += 20;
    chronicle.line = 'The fang takes the heat. Fourteen moonstone, and Iron Hearth remembers.';
    world.notice = chronicle.line;
    chronicle.events.push('quest');
  }
  if (npc.id === 'lira' && chronicle.quests.grove !== 'done' && world.chapter >= 1 && chronicle.groveSeen) {
    chronicle.quests.grove = 'done';
    world.carried.moonstone += 16;
    chronicle.xp += 20;
    chronicle.line = 'The roots heard you walk. Sixteen moonstone for the trip back.';
    world.notice = chronicle.line;
    chronicle.events.push('quest');
  }
  if (chronicle.quests.oath !== 'done' && wardens.every(id => chronicle.talked.includes(id))) {
    chronicle.quests.oath = 'done';
    world.carried.moonstone += 10;
    chronicle.xp += 16;
    world.notice = 'The three wards recognize you. +10 moonstone.';
    chronicle.events.push('quest');
  }
  if (chronicle.quests.ember !== 'done' && chronicle.talked.includes('sella') && chronicle.talked.includes('pell')) {
    chronicle.quests.ember = 'done';
    world.carried.moonstone += 12;
    chronicle.xp += 16;
    world.notice = 'Halfway words carried both ways. +12 moonstone.';
    chronicle.events.push('quest');
  }
  if (chronicle.quests.kin !== 'done' && chronicle.talked.includes('korv') && chronicle.talked.includes('sable')) {
    chronicle.quests.kin = 'done';
    world.carried.moonstone += 10;
    chronicle.xp += 14;
    world.notice = 'Stone and seed compared. +10 moonstone.';
    chronicle.events.push('quest');
  }
  sync(world);
  chronicle.revision++;
}

function lineFor(world, npc) {
  const chronicle = world.chronicle;
  if (npc.id === 'dora' && chronicle.quests.fang !== 'done') {
    return world.carried.fang > 0
      ? 'That fang will do. Hand it over.'
      : 'Bring me a tomb fang from the spiders. The north road is full of them.';
  }
  if (npc.id === 'lira') {
    if (chronicle.quests.grove === 'done') return 'Grovewatch keeps its lantern lit. The west shrine can be walked again whenever you hunt.';
    if (world.chapter < 1) return 'The beacon is still dark. Light it, then walk the green shrine and come back.';
    if (!chronicle.groveSeen) return 'Walk the green shrine west of the road, then come back to me.';
  }
  if (npc.id === 'sella' && chronicle.quests.ember !== 'done') {
    return chronicle.talked.includes('pell')
      ? 'Pell’s words made it here. The halfway road holds.'
      : 'Carry my words to Pell Underbough at Mire Hollow, east past Three Roads.';
  }
  if (npc.id === 'pell' && chronicle.quests.ember !== 'done') {
    return chronicle.talked.includes('sella')
      ? 'Sella’s words made it here. The halfway road holds.'
      : 'Carry my words to Sella Cinder at Ember Post, west past Three Roads.';
  }
  if (npc.id === 'korv' && chronicle.quests.kin !== 'done' && !chronicle.talked.includes('sable')) {
    return 'Take my stone measure to Sable Thorn at Grovewatch. She owes me a seed-note.';
  }
  if (npc.id === 'sable' && chronicle.quests.kin !== 'done' && !chronicle.talked.includes('korv')) {
    return 'Take my seed-note to Korv Anvil at Iron Hearth. He owes me a stone measure.';
  }
  if (npc.id === 'vessa' && chronicle.quests.stores !== 'done') {
    return (world.carried.log_oak || 0) > 0
      ? 'Oak for the palisade — three logs, if you are cutting.'
      : 'The palisade eats timber. Bring me three grove oak logs.';
  }
  if (npc.id === 'pell' && chronicle.quests.catch !== 'done') {
    return (world.carried.raw_trout || 0) > 0
      ? 'Trout for the smokehouse — two, still flopping.'
      : 'The smokehouse stands empty. Two mire trout, if you are fishing.';
  }
  if (npc.id === 'nix') {
    if (chronicle.mark?.hp > 0) return 'The mark waits ' + (chronicle.mark.where || 'north of the beacon') + '. Go on.';
    const next = bountySpot(chronicle);
    return (chronicle.bounties | 0) > 0
      ? 'The last one fell. The next prowls ' + next.where + ', worth ' + bountyReward(chronicle) + ' moonstone.'
      : 'I mark tomb spiders north of the beacon. Eighteen moonstone if you walk back afterward.';
  }
  const lines = {
    vessa: [
      'The beacon is north, between the amber lanterns. Interact when you reach the dais.',
      'Three Roads, Iron Hearth, and Grovewatch keep wards. Step outside and a fall leaves your pack on the ground.',
      'Bank before a shrine. B deposits the whole pack. R draws it back. The hero sheet can move one item at a time.'
    ],
    bram: [
      'Sparkite wants ten moonstone, a tomb fang, and a warden relic. Press C inside any ward.',
      'Equip a Sparkite blade for +8 damage, or a Bone Crown for +15. Armor and jewelry buy from Town.',
      'I do not sell what a ward already gives you: time, a cot, and a locked chest.'
    ],
    grak: [
      'Boar, wolf, stag, steed, bear, or tiger. Open town services with G. They make the road shorter, not the fight kinder.',
      'Send the beast back to the pen whenever you like. It will be there.',
      'Iron Hearth sits east. Grovewatch sits west. Both will stable what I hire you.',
      'Ember Post and Mire Hollow hold the halfway roads. Five wards, one chronicle.'
    ],
    yarrow: [
      'A meal is four moonstone. It quickens your feet and closes some of the cuts.',
      'The cot is free. Lie down and you are whole.',
      'L changes the hour under Giantess. K calls spore-rain. Neither one moves the wards.'
    ],
    nix: [
      'I mark tomb spiders. Each one I name is meaner than the last, and the price climbs with the teeth.',
      'One mark at a time. Town ground will not swing for you, so take the fight outside.',
      'Ask again from town services whenever the last spider is done.'
    ],
    dora: [
      'The hearth stays hot whether or not the highland forge does.',
      'Leave your crown in the bank if you mean to hunt. The ground outside keeps what you carry.',
      'Iron Hearth faces the east road. You already did the hard part by finding the door.'
    ],
    lira: [
      'Giantess watches the groves the way a gardener watches weather.',
      'Hunts pay half. The story paid the rest the first time.',
      'Waystones know every town you have entered and every shrine you have cleared.'
    ],
    fen: [
      'I run the lantern road at dusk. Nothing on it runs faster than gossip.',
      'Ember Post west, Mire Hollow east. Both will stable a hire from Grak.',
      'The overlook ring is at the very north edge. Go after the crown, not before.'
    ],
    hob: [
      'Five wards now, and I remember when there was one fire and a promise.',
      'Bank before a shrine. The ground outside keeps what you carry.',
      'Quarry stone, terrace seed. Korv and Sable argue it better than I tell it.'
    ],
    korv: [
      'The quarry west of here is played out, but the measure holds.',
      'Sable’s seed-note against my stone measure. Carry one and we are kin.',
      'The forge shrine sits north-west. Mind the thane’s reach.'
    ],
    sable: [
      'The terrace east of here grows moonlit foxglove. Mind the petals.',
      'Korv’s stone measure against my seed-note. Carry one and we are kin.',
      'The grove shrine sits north-east. Living scouts and spiders hold the road; a rare necromancer may wait deeper.'
    ],
    sella: [
      'Ember Post holds the west halfway. The cinder never quite cools.',
      'Pell at Mire Hollow owes me news. Carry words and the road pays.',
      'Spore Mire lies south-west. Take rain with you, called with K.'
    ],
    tam: [
      'Odd by name, even by temper. The post suits me.',
      'Six beasts in the pen now: boar, wolf, stag, steed, bear, tiger. Grak hires them, I only admire them.',
      'Ashen Quarry is west. Mind the loose slate.'
    ],
    pell: [
      'Mire Hollow holds the east halfway, on stilts above the damp.',
      'Sella at Ember Post owes me news. Carry words and the road pays.',
      'Moonstone Flats lie south-east. Walk them after the forge wakes.'
    ],
    mossok: [
      'The mire glows when the rain comes. I do not question it.',
      'Bell north-west, oak north-east. Map them both and brag.',
      'Hearth meals quicken feet. Yarrow’s recipe, Grak’s appetite.'
    ],
    seth: [
      'Northgate holds the last mile. The overlook ring stands north-east, under Giantess.',
      'Five wards became seven while nobody was looking. The road keeps growing.',
      'Bank before you walk. The north mile is long and the ground keeps what it catches.'
    ],
    wren: [
      'Southridge watches the wastes. The stones are north of here — you will hear them first.',
      'Walk the Mire lights and the Flats reading before you come south. The wastes respect preparation.',
      'Waystones know every town you have entered. Earn them and the kilometre shrinks.'
    ]
  };
  const set = lines[npc.id];
  const index = chronicle.talked.filter(id => id === npc.id).length + chronicle.revision;
  return set[index % set.length];
}
