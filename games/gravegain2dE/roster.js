/* GraveGain2DE: Smash Slash Bash Mash — 16-Character Roster (4 Races x 4 Classes)
 * Grounded in MoonRock / GraveGain lore: Human, Elf, Dwarf, Orc x Warrior, Tank, Support, Mage.
 * Each race and class has distinct passives; every hero kit uses unique move kinds.
 */
(function () {
  'use strict';

  const RACES = {
    human: {
      id: 'human',
      name: 'Human',
      emoji: '👩‍🚀',
      trait: 'EVA Thrusters & Shield-Wall Core',
      lore: 'LuckyStarShip MoonRock colonists in sealed EVA suits with pulse tech.',
      ultimateName: 'Orbital SafeSpace Strike',
      ultimateDesc: 'Locks a targeting beacon and calls a devastating orbital laser beam across the arena.',
      color: '#38bdf8',
      base: { weight: 100, speed: 340, airSpeed: 280, jump: 620, fall: 1320, power: 1.0, reach: 1.0 },
      // Double-jump thruster boost + brief reflect when raising shield
      passive: { airAccel: 1.22, shieldReflect: 0.28, doubleJumpBoost: 90 }
    },
    elf: {
      id: 'elf',
      name: 'Elf',
      emoji: '🧝‍♀️',
      trait: 'BrightEyes Agility & Spirit Hover',
      lore: 'Bioluminescent Northern Grove defenders channeling the MoonRock magical field.',
      ultimateName: 'Mother Tree Tempest',
      ultimateDesc: 'Summons swirling Light Spirits and emerald ley-bolts that sweep enemies skyward.',
      color: '#34d399',
      base: { weight: 84, speed: 395, airSpeed: 330, jump: 675, fall: 1180, power: 0.96, reach: 1.06 },
      // Soft fall near apex + faster air drift
      passive: { spiritHover: true, hoverFall: 0.42, airAccel: 1.35, dodgeInvuln: 1.2 }
    },
    dwarf: {
      id: 'dwarf',
      name: 'Dwarf',
      emoji: '🧔🏻',
      trait: 'Sparkite Iron & Stone Form Poise',
      lore: 'Deep Forge subterranean smiths and brewers hardened by sparkite and ale.',
      ultimateName: 'Sparkite Magma Eruption',
      ultimateDesc: 'Slams the forge floor to erupt twin geysers of molten sparkite and shockwaves.',
      color: '#fbbf24',
      base: { weight: 124, speed: 290, airSpeed: 240, jump: 565, fall: 1480, power: 1.12, reach: 0.98 },
      // Reduced knockback under 70%, landing armor
      passive: { poiseUnder: 70, poiseKb: 0.72, landArmor: 0.35, shieldRegen: 1.35 }
    },
    orc: {
      id: 'orc',
      name: 'Orc',
      emoji: '👹',
      trait: 'Berserkonin Rage & Division Fury',
      lore: 'Southern Wastes warriors whose power surges as damage % climbs.',
      ultimateName: 'First Orc Cataclysm',
      ultimateDesc: 'Unleashes a crimson berserkonin meteor stomp and shockwave slam.',
      color: '#f87171',
      base: { weight: 114, speed: 325, airSpeed: 265, jump: 600, fall: 1400, power: 1.14, reach: 1.1 },
      // Rage scales harder; lifesteal on smash hits at high %
      passive: { rageCap: 0.4, rageDiv: 300, smashLifesteal: 4, smashLifestealAt: 80 }
    }
  };

  const CLASSES = {
    warrior: {
      id: 'warrior', name: 'Warrior', icon: '⚔️', role: 'Rushdown Striker',
      delta: { weight: 0, speed: 22, airSpeed: 18, jump: 16, power: 0.1, reach: 0.08 },
      // Dash specials hit harder / farther; short dash cancel after grounded attack
      passive: { dashPower: 1.18, dashSpeed: 1.12, attackDashCancel: 0.12 }
    },
    tank: {
      id: 'tank', name: 'Tank', icon: '🛡️', role: 'Heavy Anchor',
      delta: { weight: 18, speed: -26, airSpeed: -20, jump: -24, power: 0.12, reach: 0.05 },
      // Innate damage reduction while shielding; armored side-Bs; heavier launches on smash
      passive: { shieldDmgReduce: 0.45, armorOnDash: true, smashKb: 1.15 }
    },
    support: {
      id: 'support', name: 'Support', icon: '🌿', role: 'Sustain & Zoning',
      delta: { weight: -4, speed: 12, airSpeed: 14, jump: 18, power: -0.02, reach: 0.02 },
      // Stronger heals, team-wide pulse on heal, shorter heal CD
      passive: { healMult: 1.35, healCdMult: 0.82, teamHealPulse: 6 }
    },
    mage: {
      id: 'mage', name: 'Mage', icon: '🔮', role: 'Arcane Trickster',
      delta: { weight: -8, speed: 6, airSpeed: 20, jump: 12, power: 0.08, reach: 0.12 },
      // Projectiles pierce once / bounce; longer special range feel
      passive: { projPierce: 1, projSpeed: 1.12, specialReach: 1.15 }
    }
  };

  const CHARACTER_DEFS = [
    // --- HUMAN ---
    {
      id: 'human-warrior', race: 'human', cls: 'warrior', title: 'Soldier', emoji: '👩‍🚀',
      weapon: 'carbine',
      palette: { primary: '#1d4ed8', secondary: '#f8fafc', accent: '#f97316', skin: '#f1c27d', glow: '#38bdf8', weapon: '#64748b' },
      blurb: 'EVA vanguard: pulse burst-fire, thruster rush, and frag arcs — pure rushdown tech.',
      moves: {
        neutral: { name: 'Pulse Burst', kind: 'multishot', count: 3, spread: 14, projType: 'pulse', dmg: 4, kb: 120, kbg: 0.55, speed: 820, cd: 0.42, desc: 'Three-round plasma burst.' },
        side:    { name: 'Thruster Kick', kind: 'dash', dmg: 13, kb: 340, kbg: 1.08, dashVx: 720, dur: 0.22, desc: 'Jet-propelled flying side kick.' },
        up:      { name: 'EVA Jetpack', kind: 'recover', dmg: 8, kb: 260, kbg: 0.9, vy: -780, vxBoost: 260, desc: 'Dual-thruster vertical boost.' },
        down:    { name: 'Frag Grenade', kind: 'toss', projType: 'grenade', dmg: 16, kb: 400, kbg: 1.18, desc: 'Arcing timed explosive.' }
      }
    },
    {
      id: 'human-tank', race: 'human', cls: 'tank', title: 'Warden', emoji: '🛡️',
      weapon: 'riotshield',
      palette: { primary: '#0f766e', secondary: '#94a3b8', accent: '#22d3ee', skin: '#e0ac69', glow: '#67e8f9', weapon: '#0ea5e9' },
      blurb: 'Riot juggernaut who plants hex barriers and rams with armored super-armor.',
      moves: {
        neutral: { name: 'Shock Baton', kind: 'burst', dmg: 12, kb: 310, kbg: 1.02, range: 70, desc: 'Electrified forward riot slam.' },
        side:    { name: 'Shield Ram', kind: 'dash', dmg: 15, kb: 410, kbg: 1.16, dashVx: 560, dur: 0.3, armor: true, desc: 'Armored hex-shield bull rush.' },
        up:      { name: 'Booster Slam', kind: 'slam', dmg: 14, kb: 360, kbg: 1.1, vy: -640, slamDmg: 18, slamKb: 440, desc: 'Rocket rise then crushing slam.' },
        down:    { name: 'Hex Wall', kind: 'wall', dur: 3.2, hp: 28, dmg: 8, kb: 280, kbg: 0.9, cd: 4.2, desc: 'Deploys a reflecting hex barrier.' }
      }
    },
    {
      id: 'human-support', race: 'human', cls: 'support', title: 'Medic', emoji: '⚕️',
      weapon: 'medgun',
      palette: { primary: '#ecfdf5', secondary: '#86efac', accent: '#16a34a', skin: '#f5cfa0', glow: '#4ade80', weapon: '#22c55e' },
      blurb: 'Field medic who needles foes, lifts allies with drones, and drops nano pods.',
      moves: {
        neutral: { name: 'Bio-Dart', kind: 'proj', projType: 'needle', dmg: 5, kb: 140, kbg: 0.6, speed: 900, cd: 0.26, poison: 3, poisonTicks: 3, desc: 'Dart that ticks poison %.' },
        side:    { name: 'Defib Dash', kind: 'dash', dmg: 10, kb: 290, kbg: 0.98, dashVx: 680, dur: 0.2, healOnHit: 4, desc: 'Shock-paddle lunge that also heals you.' },
        up:      { name: 'Med-Drone Lift', kind: 'recover', dmg: 6, kb: 220, kbg: 0.8, vy: -820, vxBoost: 280, desc: 'High drone-assisted recovery.' },
        down:    { name: 'Nano Med-Pod', kind: 'heal', heal: 14, dmg: 7, kb: 260, kbg: 0.85, cd: 3.2, team: true, desc: 'Heals you (and teammates) then pulses.' }
      }
    },
    {
      id: 'human-mage', race: 'human', cls: 'mage', title: 'Engineer', emoji: '🔧',
      weapon: 'wrench',
      palette: { primary: '#854d0e', secondary: '#fde047', accent: '#facc15', skin: '#d99b66', glow: '#fbbf24', weapon: '#94a3b8' },
      blurb: 'Gadgeteer: arc bolts, magnet saws, and a deployed sentry that owns lanes.',
      moves: {
        neutral: { name: 'Arc Bolt', kind: 'proj', projType: 'arc', dmg: 8, kb: 210, kbg: 0.85, speed: 740, cd: 0.36, bounce: 1, desc: 'Spark that ricochets once.' },
        side:    { name: 'Magnet Saw', kind: 'proj', projType: 'saw', dmg: 11, kb: 270, kbg: 0.95, speed: 520, cd: 0.5, pierce: 1, desc: 'Piercing gyro disc.' },
        up:      { name: 'Repulsor Jet', kind: 'recover', dmg: 9, kb: 250, kbg: 0.88, vy: -790, vxBoost: 270, desc: 'Explosive downward blast boost.' },
        down:    { name: 'Sentry Turret', kind: 'turret', dmg: 5, kb: 150, kbg: 0.6, cd: 3.8, life: 11, desc: 'Auto-firing mini turret.' }
      }
    },

    // --- ELF ---
    {
      id: 'elf-warrior', race: 'elf', cls: 'warrior', title: 'Assassin', emoji: '🗡️',
      weapon: 'daggers',
      palette: { primary: '#064e3b', secondary: '#6ee7b7', accent: '#f43f5e', skin: '#e2e8f0', glow: '#34d399', weapon: '#5eead4' },
      blurb: 'Shadow blink assassin — teleports through foes and ripostes mist counters.',
      moves: {
        neutral: { name: 'Moon Kunai', kind: 'multishot', count: 2, spread: 10, projType: 'kunai', dmg: 4, kb: 110, kbg: 0.55, speed: 980, cd: 0.28, desc: 'Twin razor kunai.' },
        side:    { name: 'Shadow Blink', kind: 'teleport', dmg: 14, kb: 350, kbg: 1.1, dist: 210, dur: 0.16, desc: 'Phase through and slash.' },
        up:      { name: 'Crescent Spin', kind: 'recover', dmg: 10, kb: 280, kbg: 0.96, vy: -840, vxBoost: 300, desc: 'Spiral blade ascent.' },
        down:    { name: 'Mist Counter', kind: 'counter', dmg: 18, kb: 440, kbg: 1.25, dur: 0.4, desc: 'Lethal mist riposte.' }
      }
    },
    {
      id: 'elf-tank', race: 'elf', cls: 'tank', title: 'Paladin', emoji: '✨',
      weapon: 'lance',
      palette: { primary: '#1e3a8a', secondary: '#fde68a', accent: '#fbbf24', skin: '#f1f5f9', glow: '#fcd34d', weapon: '#fcd34d' },
      blurb: 'Radiant knight: spirit lances, armored charges, and aegis wards.',
      moves: {
        neutral: { name: 'Spirit Lance', kind: 'proj', projType: 'lance', dmg: 10, kb: 250, kbg: 0.92, speed: 780, cd: 0.4, pierce: 1, desc: 'Piercing golden light spear.' },
        side:    { name: 'Radiant Charge', kind: 'dash', dmg: 15, kb: 380, kbg: 1.12, dashVx: 600, dur: 0.26, armor: true, desc: 'Gleaming lance rush.' },
        up:      { name: 'Wings of Dawn', kind: 'recover', dmg: 9, kb: 270, kbg: 0.92, vy: -800, vxBoost: 250, desc: 'Luminous wing surge.' },
        down:    { name: 'Aegis Ward', kind: 'buff', buff: 'aegis', dur: 2.8, armor: 0.4, reflect: true, dmg: 10, kb: 300, kbg: 0.95, cd: 4.5, desc: 'Holy armor + brief reflect aura.' }
      }
    },
    {
      id: 'elf-support', race: 'elf', cls: 'support', title: 'Brewer', emoji: '🧪',
      weapon: 'flask',
      palette: { primary: '#7c3aed', secondary: '#ddd6fe', accent: '#c4b5fd', skin: '#e2e8f0', glow: '#a78bfa', weapon: '#c084fc' },
      blurb: 'Alchemist of volatile flasks, fizz jets, and restorative mead pools.',
      moves: {
        neutral: { name: 'Acid Flask', kind: 'toss', projType: 'flask', dmg: 11, kb: 250, kbg: 0.92, poison: 4, poisonTicks: 4, desc: 'Shattering acid splash.' },
        side:    { name: 'Fizz Jet', kind: 'dash', dmg: 11, kb: 300, kbg: 0.98, dashVx: 700, dur: 0.2, desc: 'Pressurized potion dash.' },
        up:      { name: 'Bubble Geyser', kind: 'recover', dmg: 8, kb: 260, kbg: 0.9, vy: -820, vxBoost: 260, desc: 'Erupting foam launch.' },
        down:    { name: 'Elven Mead', kind: 'heal', heal: 16, dmg: 6, kb: 230, kbg: 0.8, cd: 3.4, puddle: true, puddleHeal: 8, desc: 'Sip mead and leave a healing puddle.' }
      }
    },
    {
      id: 'elf-mage', race: 'elf', cls: 'mage', title: 'Tinkerer', emoji: '⚙️',
      weapon: 'staff',
      palette: { primary: '#0e7490', secondary: '#fef08a', accent: '#22d3ee', skin: '#f1f5f9', glow: '#67e8f9', weapon: '#38bdf8' },
      blurb: 'Orbiting Light Spirits, ley saws, and BrightEyes novas — pure zone control.',
      moves: {
        neutral: { name: 'Light Spirit', kind: 'orbit', count: 3, dmg: 6, kb: 180, kbg: 0.8, dur: 4.5, cd: 3.6, desc: 'Three orbiting spirit orbs.' },
        side:    { name: 'Ley Sawblade', kind: 'proj', projType: 'saw', dmg: 12, kb: 300, kbg: 1.02, speed: 640, cd: 0.48, pierce: 1, desc: 'Fast spinning mana disc.' },
        up:      { name: 'Spirit Warp', kind: 'teleport', dmg: 8, kb: 240, kbg: 0.88, dist: 0, vy: -200, up: true, desc: 'Instant spirit warp upward.' },
        down:    { name: 'BrightEyes Nova', kind: 'burst', dmg: 14, kb: 370, kbg: 1.1, range: 100, desc: '360° bioluminescent shockwave.' }
      }
    },

    // --- DWARF ---
    {
      id: 'dwarf-warrior', race: 'dwarf', cls: 'warrior', title: 'Slayer', emoji: '🪓',
      weapon: 'axes',
      palette: { primary: '#9a3412', secondary: '#fde68a', accent: '#ef4444', skin: '#f1c27d', glow: '#fbbf24', weapon: '#cbd5e1' },
      blurb: 'Axe whirlwind rushdown with hatchet volleys and stone-form counters.',
      moves: {
        neutral: { name: 'Forge Hatchet', kind: 'proj', projType: 'hatchet', dmg: 10, kb: 260, kbg: 0.95, speed: 640, cd: 0.4, desc: 'Spinning iron throwing axe.' },
        side:    { name: 'Whirlwind Axe', kind: 'dash', dmg: 16, kb: 390, kbg: 1.14, dashVx: 580, dur: 0.28, multiHit: 2, desc: 'Twin-axe tornado advance.' },
        up:      { name: 'Anvil Upper', kind: 'recover', dmg: 13, kb: 340, kbg: 1.06, vy: -720, vxBoost: 200, desc: 'Heavy rising axe slash.' },
        down:    { name: 'Stone Form', kind: 'buff', buff: 'stone', dur: 2.2, armor: 0.55, poise: true, dmg: 12, kb: 360, kbg: 1.1, cd: 4.0, desc: 'Iron-stone armor then retaliate pulse.' }
      }
    },
    {
      id: 'dwarf-tank', race: 'dwarf', cls: 'tank', title: 'Brute', emoji: '🔨',
      weapon: 'hammer',
      palette: { primary: '#44403c', secondary: '#a8a29e', accent: '#f97316', skin: '#eab38c', glow: '#fb923c', weapon: '#94a3b8' },
      blurb: 'Heaviest powerhouse — boulder tosses, quake slams, unstoppable tackles.',
      moves: {
        neutral: { name: 'Boulder Toss', kind: 'toss', projType: 'boulder', dmg: 16, kb: 380, kbg: 1.18, cd: 0.7, desc: 'Crushing heavy stone heave.' },
        side:    { name: 'Forge Tackle', kind: 'dash', dmg: 18, kb: 450, kbg: 1.24, dashVx: 500, dur: 0.32, armor: true, desc: 'Unstoppable armored shoulder.' },
        up:      { name: 'Cannon Vault', kind: 'slam', dmg: 12, kb: 320, kbg: 1.0, vy: -600, slamDmg: 20, slamKb: 480, desc: 'Sparkite leap into quake slam.' },
        down:    { name: 'Quake Slam', kind: 'burst', dmg: 17, kb: 430, kbg: 1.2, range: 115, groundOnly: true, desc: 'Ground-shattering hammer shockwave.' }
      }
    },
    {
      id: 'dwarf-support', race: 'dwarf', cls: 'support', title: 'Shaman', emoji: '🪨',
      weapon: 'totem',
      palette: { primary: '#155e75', secondary: '#a5f3fc', accent: '#22d3ee', skin: '#eab38c', glow: '#67e8f9', weapon: '#a8a29e' },
      blurb: 'Runic totems, crystal pillars, and hearth ale that anchors the forge line.',
      moves: {
        neutral: { name: 'Rune Spark', kind: 'proj', projType: 'arc', dmg: 8, kb: 220, kbg: 0.86, speed: 700, cd: 0.38, bounce: 1, desc: 'Charged sparkite rune bolt.' },
        side:    { name: 'Totem Plant', kind: 'trap', dmg: 11, kb: 300, kbg: 1.0, dur: 5.5, range: 70, cd: 3.8, healAura: 3, desc: 'Totem that zaps foes and soothes allies.' },
        up:      { name: 'Crystal Pillar', kind: 'recover', dmg: 10, kb: 290, kbg: 0.96, vy: -760, vxBoost: 210, desc: 'Rises atop a stone geyser.' },
        down:    { name: 'Hearth Ale', kind: 'heal', heal: 15, dmg: 9, kb: 290, kbg: 0.95, cd: 3.3, team: true, desc: 'Restores % and blasts nearby foes.' }
      }
    },
    {
      id: 'dwarf-mage', race: 'dwarf', cls: 'mage', title: 'Warlock', emoji: '🔥',
      weapon: 'orb',
      palette: { primary: '#7f1d1d', secondary: '#fecaca', accent: '#fb7185', skin: '#e0ac69', glow: '#f43f5e', weapon: '#ef4444' },
      blurb: 'Magma orbs, hellfire dashes, and cursed fire rain from the forge ceiling.',
      moves: {
        neutral: { name: 'Magma Orb', kind: 'proj', projType: 'fireball', dmg: 12, kb: 300, kbg: 1.05, speed: 540, cd: 0.48, explode: true, desc: 'Heavy explosive fireball.' },
        side:    { name: 'Hellfire Dash', kind: 'dash', dmg: 14, kb: 360, kbg: 1.1, dashVx: 640, dur: 0.22, trail: true, desc: 'Blazing ember charge that leaves fire.' },
        up:      { name: 'Ember Rocket', kind: 'recover', dmg: 11, kb: 300, kbg: 0.98, vy: -770, vxBoost: 230, desc: 'Fiery vertical eruption.' },
        down:    { name: 'Cursed Rain', kind: 'rain', count: 5, dmg: 7, kb: 220, kbg: 0.9, cd: 3.6, desc: 'Magma droplets fall across the lane.' }
      }
    },

    // --- ORC ---
    {
      id: 'orc-warrior', race: 'orc', cls: 'warrior', title: 'Berserker', emoji: '⚔️',
      weapon: 'cleaver',
      palette: { primary: '#14532d', secondary: '#fecaca', accent: '#ef4444', skin: '#4ade80', glow: '#f87171', weapon: '#94a3b8' },
      blurb: 'Rage-scaling cleaver waves and warcry stomps that snowball at high %.',
      moves: {
        neutral: { name: 'Cleaver Wave', kind: 'proj', projType: 'wave', dmg: 11, kb: 280, kbg: 1.0, speed: 680, cd: 0.42, pierce: 1, desc: 'Crescent crimson shockwave.' },
        side:    { name: 'Rage Lunge', kind: 'dash', dmg: 16, kb: 400, kbg: 1.18, dashVx: 700, dur: 0.22, desc: 'Savage forward cleaver lunge.' },
        up:      { name: 'Savage Leap', kind: 'recover', dmg: 12, kb: 330, kbg: 1.05, vy: -760, vxBoost: 250, desc: 'Spinning upward slash leap.' },
        down:    { name: 'Warcry Stomp', kind: 'burst', dmg: 15, kb: 410, kbg: 1.16, range: 105, fear: 0.45, desc: 'Stomp that also briefly slows foes.' }
      }
    },
    {
      id: 'orc-tank', race: 'orc', cls: 'tank', title: 'Guardian', emoji: '🛡️',
      weapon: 'towershield',
      palette: { primary: '#1c1917', secondary: '#d6d3d1', accent: '#f59e0b', skin: '#22c55e', glow: '#fbbf24', weapon: '#64748b' },
      blurb: 'Ironclad wall — pulls foes in, braces counters, and launches offstage.',
      moves: {
        neutral: { name: 'Iron Spike', kind: 'proj', projType: 'hatchet', dmg: 11, kb: 290, kbg: 1.0, speed: 580, cd: 0.46, desc: 'Heavy hurled scrap spike.' },
        side:    { name: 'Bull Rush', kind: 'dash', dmg: 17, kb: 430, kbg: 1.2, dashVx: 540, dur: 0.3, armor: true, desc: 'Armored unstoppable charge.' },
        up:      { name: 'Earth-Breaker', kind: 'slam', dmg: 13, kb: 340, kbg: 1.05, vy: -620, slamDmg: 19, slamKb: 460, desc: 'Skyward fist then earth slam.' },
        down:    { name: 'Gravity Snare', kind: 'pull', dmg: 12, kb: 360, kbg: 1.08, range: 150, pull: 420, dur: 0.5, desc: 'Yanks foes inward then slams.' }
      }
    },
    {
      id: 'orc-support', race: 'orc', cls: 'support', title: 'Druid', emoji: '🌿',
      weapon: 'hawkstaff',
      palette: { primary: '#3f6212', secondary: '#d9f99d', accent: '#84cc16', skin: '#4ade80', glow: '#a3e635', weapon: '#78350f' },
      blurb: 'Spirit hawks, vampire bat dashes, and spore blooms that drain the wastes.',
      moves: {
        neutral: { name: 'Spirit Hawk', kind: 'proj', projType: 'hawk', dmg: 8, kb: 210, kbg: 0.85, speed: 820, cd: 0.34, homing: true, desc: 'Diving spirit hawk that tracks.' },
        side:    { name: 'Bat Swarm', kind: 'dash', dmg: 11, kb: 300, kbg: 0.98, dashVx: 650, dur: 0.22, healOnHit: 6, desc: 'Vampire bat dash that steals %.' },
        up:      { name: 'Canopy Gust', kind: 'recover', dmg: 8, kb: 250, kbg: 0.88, vy: -810, vxBoost: 270, desc: 'Updraft wing launch.' },
        down:    { name: 'Spore Bloom', kind: 'trap', dmg: 9, kb: 260, kbg: 0.9, dur: 4.0, range: 80, cd: 3.5, healAura: 4, poison: 2, desc: 'Spore cloud — heals allies, ticks foes.' }
      }
    },
    {
      id: 'orc-mage', race: 'orc', cls: 'mage', title: 'Witch', emoji: '🔮',
      weapon: 'hexstaff',
      palette: { primary: '#581c87', secondary: '#e9d5ff', accent: '#c084fc', skin: '#4ade80', glow: '#e879f9', weapon: '#a855f7' },
      blurb: 'Hex skulls, soul tethers, and gravity wells that warp the battlefield.',
      moves: {
        neutral: { name: 'Hex Skull', kind: 'proj', projType: 'homing', dmg: 9, kb: 250, kbg: 0.95, speed: 540, cd: 0.42, homing: true, desc: 'Tracking violet spirit skull.' },
        side:    { name: 'Soul Tether', kind: 'tether', dmg: 12, kb: 340, kbg: 1.08, range: 200, healOnHit: 5, dur: 0.55, desc: 'Spectral leash that drains and yanks.' },
        up:      { name: 'Ghost Levitate', kind: 'recover', dmg: 8, kb: 250, kbg: 0.9, vy: -830, vxBoost: 280, hover: 0.55, desc: 'Eerie floating ascent with hover.' },
        down:    { name: 'Gravity Hex', kind: 'pull', dmg: 11, kb: 330, kbg: 1.05, range: 130, pull: 380, dur: 0.48, reflect: true, desc: 'Deflects shots and warps foes in.' }
      }
    }
  ];

  const ROSTER = CHARACTER_DEFS.map((c) => {
    const r = RACES[c.race];
    const cl = CLASSES[c.cls];
    return {
      ...c,
      raceName: r.name,
      className: cl.name,
      fullName: `${r.name} ${c.title}`,
      raceTrait: r.trait,
      role: cl.role,
      ultimateName: r.ultimateName,
      ultimateDesc: r.ultimateDesc,
      racePassive: r.passive,
      classPassive: cl.passive,
      stats: {
        weight: r.base.weight + cl.delta.weight,
        speed: r.base.speed + cl.delta.speed,
        airSpeed: r.base.airSpeed + cl.delta.airSpeed,
        jump: r.base.jump + cl.delta.jump,
        fall: r.base.fall,
        power: Number((r.base.power + cl.delta.power).toFixed(2)),
        reach: Number((r.base.reach + cl.delta.reach).toFixed(2))
      }
    };
  });

  const BY_ID = Object.fromEntries(ROSTER.map((c) => [c.id, c]));

  window.GG2DE_ROSTER = {
    RACES,
    CLASSES,
    ROSTER,
    get: (id) => BY_ID[id] || ROSTER[0]
  };
})();
