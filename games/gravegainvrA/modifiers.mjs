export const modifiers = [
  { id: "god", name: "God Mode", detail: "Immune to enemy damage", multiplier: .25, conflicts: "fragile" },
  { id: "infinite", name: "Infinite Ammo", detail: "Never reload", multiplier: .8 },
  { id: "fragile", name: "One-Hit Death", detail: "An unblocked hit ends the run", multiplier: 1.5, conflicts: "god" },
  { id: "lethal", name: "One-Hit Kill", detail: "Any hit defeats its target", multiplier: .55 },
  { id: "precision", name: "Tight Timing", detail: "Narrower on-beat shot window", multiplier: 1.25 },
  { id: "noOverdrive", name: "No Overdrive", detail: "Disable bonus pistol damage", multiplier: 1.2 }
];

export const magazineSize = 8;
export const reloadDuration = .72;

export function runRules(selected) {
  const enabled = modifiers.filter(modifier =>
    selected.has(modifier.id) && !(modifier.id==="fragile" && selected.has("god")));
  return {
    selected: new Set(enabled.map(modifier => modifier.id)),
    multiplier: enabled.reduce((total, modifier) => total * modifier.multiplier, 1),
    recordKey: ["gravegain-vra-best-five-chamber", ...enabled.map(modifier => modifier.id)].join(":")
  };
}
