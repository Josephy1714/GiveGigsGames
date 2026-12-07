import { FACTION_IDS as faction, ROLE_IDS as role } from '../contracts.js';

// These drivers use the standard perk system, with names that carry over from Santa Survivors.
const roster = [
  ['santa', 'Santa Claus', faction.SANTAS, role.BRUISER, '#c41e3a', '#f5f0e6', 1,
    'Present Barrage', 'Stays in the pack long enough to make every delivery.'],
  ['elf', 'Elf', faction.ELVES, role.STRIKER, '#1f8a4c', '#f0d060', .9,
    'Workshop Hustle', 'Takes the inside line and charges drift boosts early.'],
  ['reindeer', 'Reindeer', faction.SANTAS, role.TINKERER, '#8b4513', '#e8b86d', 1.05,
    'Sleigh Momentum', 'Makes every boost last a little longer.'],
  ['snowman', 'Snowman', faction.YETIS, role.BRUISER, '#e8f4ff', '#3a7bd5', 1.15,
    'Deep Freeze', 'Holds ground during pileups and sends rivals sliding.'],
  ['gingerbread', 'Gingerbread Man', faction.ELVES, role.SCOUT, '#c47a3a', '#fff6e8', .95,
    'Crumb Trail', 'Sweeps up pickups while carving fast, tight lines.'],
  ['candycane', 'Candy-Cane Stickman', faction.NUTCRACKERS, role.STRIKER, '#e63946', '#ffffff', 1,
    'Peppermint Crack', 'Jumps off the line with a sharp launch and quick recovery.'],
  ['carol', 'Carol Claus', faction.SANTAS, role.SCOUT, '#ff4d6d', '#ffe08a', 1,
    'Holiday Charm', 'Drafts in traffic and reaches pickups from farther out.'],
  ['nutcracker', 'Nutcracker', faction.NUTCRACKERS, role.BRUISER, '#a8243f', '#f3c75f', 1.05,
    'Honor Guard', 'Keeps moving through hits and starts battles with a longer shield.'],
];

export const SURVIVOR_DRIVERS = Object.freeze(roster.map(
  ([survivorId, name, faction, role, suitColor, trimColor, modelScale, signature, bio]) => Object.freeze({
    id: `survivors-${survivorId}`,
    survivorId,
    name,
    faction,
    role,
    suitColor,
    trimColor,
    modelScale,
    signature,
    bio,
    unlockCost: 0,
  }),
));
