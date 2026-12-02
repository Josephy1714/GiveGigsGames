// GraveGain vrA arsenal: any weapon in any hand.
// Guns differ by magazine, fire interval, reload time, and damage.
// Shields differ by deflect ellipse size and return-shot damage.
export const GUNS = {
  pistol: {
    id: "pistol", kind: "gun", name: "Pistol",
    mag: 11, interval: .14, reload: .5, dmg: 1, overdrive: 2,
    sound: [158, 42],
    detail: "Fast fire · 11 rounds · quick reload · light damage",
  },
  revolver: {
    id: "revolver", kind: "gun", name: "Revolver",
    mag: 6, interval: .26, reload: 1.2, dmg: 2, overdrive: 4,
    sound: [110, 30],
    detail: "Hard hit · 6 rounds · slow reload · heavy damage",
  },
};
export const SHIELDS = {
  buckler: {
    id: "buckler", kind: "shield", name: "Buckler",
    w: .30, h: .36, returnDmg: 4,
    detail: "Small · hard to land, returns hit harder",
  },
  kite: {
    id: "kite", kind: "shield", name: "Kite Shield",
    w: .54, h: .60, returnDmg: 2,
    detail: "Large · easy blocks · softer returns",
  },
};
export const WEAPONS = { ...GUNS, ...SHIELDS };
export const HANDS = ["right", "left"];

export function defaultLoadout() {
  return { right: "pistol", left: "kite" };
}
export function isGun(id) {
  return Object.hasOwn(GUNS, id);
}
export function isShield(id) {
  return Object.hasOwn(SHIELDS, id);
}
export function loadoutValid(loadout) {
  return !!loadout && HANDS.every(hand => Object.hasOwn(WEAPONS, loadout[hand]));
}
export function sanitizeLoadout(saved) {
  const fallback = defaultLoadout();
  if (!saved || typeof saved !== "object") return fallback;
  const clean = { ...fallback };
  for (const hand of HANDS) {
    if (Object.hasOwn(WEAPONS, saved[hand])) clean[hand] = saved[hand];
  }
  return clean;
}
