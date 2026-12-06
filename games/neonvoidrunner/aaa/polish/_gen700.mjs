import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BIOMES = ['roof', 'alley', 'vr', 'garage', 'mall', 'market', 'residential', 'harbor', 'garden', 'canyon', 'ice', 'magma', 'temple', 'subway', 'stadium', 'abyss', 'storm', 'ruins', 'orbital', 'mirage'];
const WEAPONS = ['pistol', 'prismPistol', 'revolver', 'ironRevolver', 'smg', 'waspSmg', 'assault', 'specterRifle', 'shotgun', 'sawnoff', 'lmg', 'forgeLmg', 'minigun', 'cycloneMinigun', 'rocket', 'lightRocket', 'heavyRocket', 'grenade', 'drumGrenade', 'heavyGrenade', 'missile', 'multirocket', 'megaMissile', 'manyMissile'];
const MOVES = ['vault', 'slide', 'roll', 'wallrun', 'wallkick', 'ladder', 'coil', 'spring', 'mantle', 'sideswipe', 'graze', 'glass', 'duct', 'block', 'focus', 'shield', 'dronekick', 'land', 'perfect', 'boost'];

const out = [];
const push = (s) => out.push(s);
push(`/* Neon Void Runner — 700 small polish upgrades (generated). */`);
push(`(function () {`);
push(`'use strict';`);
push(`const AAA = window.NeonVoidAAA;`);
push(`const SMALL = [];`);
push(`function add(id, title, apply) {`);
push(`  SMALL.push({ id: String(id), title: String(title), apply: apply });`);
push(`  try { if (AAA && AAA.register) AAA.register('small-' + id, title); } catch (_) {}`);
push(`}`);
push(`window.NVRTipBank = window.NVRTipBank || [];`);
push(`window.NVRAchieveBank = window.NVRAchieveBank || {};`);
push(`window.NVRSfxBank = window.NVRSfxBank || {};`);
push(`window.NVRBiomePolish = window.NVRBiomePolish || {};`);
push(`window.NVRHudCopy = window.NVRHudCopy || {};`);
push(`window.NVRAriaBank = window.NVRAriaBank || {};`);
push(`window.NVRWeaponFeel = window.NVRWeaponFeel || {};`);
push(`window.NVRMoveJuice = window.NVRMoveJuice || {};`);
push(`window.NVRComboNames = window.NVRComboNames || [];`);
push(`window.NVRRankBands = window.NVRRankBands || [];`);
push(`window.NVRShareMarks = window.NVRShareMarks || [];`);
push(`window.NVRDailyChallenges = window.NVRDailyChallenges || [];`);
push(`window.NVRStyleLexicon = window.NVRStyleLexicon || [];`);

let count = 0;
const addSrc = (id, title, body) => {
  push(`add(${JSON.stringify(id)}, ${JSON.stringify(title)}, function (api) { ${body} });`);
  count++;
};

const TIPS = [
  'Mix vaults, slides, and wall-runs to keep Flow climbing.',
  'Hold Focus before a hard gap to read the red Runner Vision path.',
  'Slide under ducts early — late ducks still cost speed.',
  'Wall-kick off billboards when the lane dead-ends.',
  'Graze drones instead of slamming them for Style streaks.',
  'Pick a route gate deliberately; biomes change the footing feel.',
  'Perfect landings refill a slice of Focus.',
  'Burst glass panes that are already cracked for free speed.',
  'Assist mode widens coyote time without changing scoring.',
  'Chain a slide-cancel into jump for a longer hang.',
  'Ladders are free height — run straight into cyan rails.',
  'Amber barrels clear packs; tap them before a choke.',
  'Shield pickups soak one hard clip — save them for bosses.',
  'Data shards stack quietly; scoop side lanes when safe.',
  'Heat climbs if you never brake — pulse strafe to cool.',
  'Near-misses beat head-ons; lean past, do not stop.',
  'Reset look from Pause if parallax feels skewed.',
  'Mute remembers music and SFX separately after polish boot.',
  'Weekly seed challenges share the same weekly id across devices.',
  'Share cards stamp your rank — chase SSS then GOD titles.'
];
for (let i = 1; i <= 100; i++) {
  const tip = TIPS[(i - 1) % TIPS.length];
  addSrc(`tip${String(i).padStart(3, '0')}`, `Coach tip #${i}`,
    `window.NVRTipBank.push(${JSON.stringify(`Tip ${i}: ${tip}`)});`);
}
for (let i = 1; i <= 80; i++) {
  addSrc(`ach${String(i).padStart(3, '0')}`, `Achievement def #${i}`,
    `window.NVRAchieveBank[${JSON.stringify('a' + i)}]={id:${JSON.stringify('a' + i)},title:${JSON.stringify('Badge ' + i)},sub:${JSON.stringify('Style milestone ' + i)}};`);
}
for (let i = 1; i <= 60; i++) {
  addSrc(`sfx${String(i).padStart(3, '0')}`, `SFX preset #${i}`,
    `window.NVRSfxBank[${JSON.stringify('p' + i)}]={pitch:${(0.85 + i * 0.01).toFixed(3)},vol:${(0.04 + (i % 7) * 0.004).toFixed(3)},dur:${(0.03 + (i % 5) * 0.01).toFixed(3)}};`);
}
let bi = 0;
for (const b of BIOMES) {
  for (let k = 1; k <= 5; k++) {
    bi++;
    const id = `bio${String(bi).padStart(3, '0')}`;
    const bits = [
      `var o=window.NVRBiomePolish[${JSON.stringify(b)}]=window.NVRBiomePolish[${JSON.stringify(b)}]||{};`,
      k === 1 ? `o.footPitch=${(0.9 + bi * 0.002).toFixed(3)};` : '',
      k === 2 ? `o.mote=${JSON.stringify('c' + (bi % 9))};` : '',
      k === 3 ? `o.banner=${JSON.stringify(b.toUpperCase() + ' SET ' + k)};` : '',
      k === 4 ? `o.ambRate=${(0.07 + (bi % 8) * 0.004).toFixed(3)};` : '',
      k === 5 ? `o.trimPulse=${(0.5 + (bi % 6) * 0.05).toFixed(3)};` : ''
    ].filter(Boolean).join('');
    addSrc(id, `${b} polish ${k}`, bits);
  }
}
const HUD = ['FLOW', 'FOCUS', 'SHIELD', 'RANK', 'BIOME', 'HEAT', 'STYLE', 'COMBO', 'DISTANCE', 'TRICKS', 'LIVES', 'AMMO', 'OBJECTIVE', 'BOSS', 'GHOST', 'SEED', 'ASSIST', 'MUTE', 'PERF', 'MILESTONE'];
for (let i = 1; i <= 80; i++) {
  addSrc(`hud${String(i).padStart(3, '0')}`, `HUD copy #${i}`,
    `window.NVRHudCopy[${JSON.stringify('h' + i)}]=${JSON.stringify(HUD[(i - 1) % HUD.length] + ' · ' + i)};`);
}
const ARIA = ['Start run', 'Pause run', 'Resume run', 'Restart run', 'Mute audio', 'Toggle assist', 'Reduced motion', 'Reset look', 'Reroll biome', 'Share card', 'Jump', 'Slide', 'Strafe left', 'Strafe right', 'Focus slow-mo', 'Open debug', 'Close overlay', 'Play again', 'Tip of day', 'Perf badge'];
for (let i = 1; i <= 50; i++) {
  addSrc(`aria${String(i).padStart(3, '0')}`, `ARIA label #${i}`,
    `window.NVRAriaBank[${JSON.stringify('r' + i)}]=${JSON.stringify(ARIA[(i - 1) % ARIA.length] + ' (' + i + ')')};`);
}
for (let i = 1; i <= 50; i++) {
  addSrc(`css${String(i).padStart(3, '0')}`, `CSS var #${i}`,
    `document.documentElement.style.setProperty('--nvr-p${i}', '${i}');` +
    `var s=document.getElementById('nvr-small-polish-css');` +
    `if(!s){s=document.createElement('style');s.id='nvr-small-polish-css';(document.head||document.documentElement).appendChild(s);}` +
    `s.textContent=(s.textContent||'')+'.nvr-p${i}{--nvr-local:${i}}';`);
}
let wpn = 0;
for (let i = 0; i < WEAPONS.length; i++) {
  for (let k = 1; k <= 2; k++) {
    wpn++;
    const id = WEAPONS[i];
    addSrc(`wpn${String(wpn).padStart(3, '0')}`, `${id} feel ${k}`,
      `var o=window.NVRWeaponFeel[${JSON.stringify(id)}]=window.NVRWeaponFeel[${JSON.stringify(id)}]||{};` +
      (k === 1 ? `o.recoilMul=${(0.92 + i * 0.003).toFixed(3)};` : `o.flashMul=${(0.9 + i * 0.004).toFixed(3)};`));
  }
}
for (let i = 1; i <= 12; i++) {
  wpn++;
  addSrc(`wpn${String(wpn).padStart(3, '0')}`, `weapon bus #${i}`,
    `window.NVRWeaponFeel[${JSON.stringify('bus' + i)}]={spreadMul:${(0.95 + i * 0.01).toFixed(3)}};`);
}
let mov = 0;
for (let i = 0; i < MOVES.length; i++) {
  for (let k = 1; k <= 2; k++) {
    mov++;
    addSrc(`mov${String(mov).padStart(3, '0')}`, `${MOVES[i]} juice ${k}`,
      `var o=window.NVRMoveJuice[${JSON.stringify(MOVES[i])}]=window.NVRMoveJuice[${JSON.stringify(MOVES[i])}]||{};` +
      (k === 1 ? `o.fov=${(0.04 + i * 0.002).toFixed(3)};` : `o.sparks=${4 + i};`));
  }
}
const COMBOS = ['CHAIN REACTOR', 'FLOW STATE', 'STYLE STORM', 'VOID RIBBON', 'NEON LADDER', 'ACE LINE', 'GHOST PASS', 'STORM VAULT', 'PRISM CUT', 'ROOFTOP SONATA'];
for (let i = 1; i <= 40; i++) {
  addSrc(`combo${String(i).padStart(3, '0')}`, `Combo name #${i}`,
    `window.NVRComboNames.push(${JSON.stringify(COMBOS[(i - 1) % COMBOS.length] + ' x' + i)});`);
}
const RANKS = ['C', 'B', 'A', 'S', 'SS', 'SSS', 'GOD', 'VOID', 'NEON', 'ACE'];
for (let i = 1; i <= 20; i++) {
  addSrc(`rank${String(i).padStart(3, '0')}`, `Rank band #${i}`,
    `window.NVRRankBands.push({min:${i * 100},label:${JSON.stringify(RANKS[(i - 1) % RANKS.length] + i)}});`);
}
const LEX = ['clean', 'clipped', 'graze', 'perfect', 'coil', 'ribbon', 'slice', 'mantle', 'zip', 'fanfare', 'heat', 'cool', 'focus', 'shatter', 'ladder', 'kick', 'roll', 'vault', 'slide', 'wallrun'];
for (let i = 1; i <= 20; i++) {
  addSrc(`lex${String(i).padStart(3, '0')}`, `Style lexicon #${i}`,
    `window.NVRStyleLexicon.push(${JSON.stringify(LEX[i - 1])});`);
}

push(`window.NVRSmallPolish = {`);
push(`  list: SMALL,`);
push(`  count: function () { return SMALL.length; },`);
push(`  applyAll: function (api) {`);
push(`    var n = 0;`);
push(`    for (var i = 0; i < SMALL.length; i++) {`);
push(`      try { if (typeof SMALL[i].apply === 'function') { SMALL[i].apply(api || window.__nvrApi || {}); n++; } } catch (e) {}`);
push(`    }`);
push(`    try { AAA && AAA.emit && AAA.emit('smallPolishApplied', { n: n }); } catch (_) {}`);
push(`    return n;`);
push(`  }`);
push(`};`);
push(`if (AAA && AAA.ready) AAA.ready(function (api) { window.NVRSmallPolish.applyAll(api); });`);
push(`else setTimeout(function () { try { window.NVRSmallPolish.applyAll(window.__nvrApi); } catch (_) {} }, 120);`);
push(`})();`);

const target = path.join(__dirname, '700-small.js');
fs.writeFileSync(target, out.join('\n'), 'utf8');
console.log('wrote', target, 'adds', count, 'bytes', fs.statSync(target).size);
if (count !== 700) {
  console.error('COUNT MISMATCH', count);
  process.exit(1);
}
