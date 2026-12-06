/**
 * Treatment pipelines for 12-zone trauma — GDD §3
 */

import { ingest, drink } from './physiology.js';
import { defOf } from './materials.js';
import { gainSkillXp, traitMods } from './character.js';

export function applyBandage(phys, zoneId, { sterile = false, quality = 60, bandageMult = 1 } = {}) {
  const zone = phys.zones[zoneId];
  if (!zone) return { ok: false, message: 'Invalid zone.' };
  if (zone.bleedRateMlPerMin <= 0 && zone.skinIntegrity > 90) {
    return { ok: false, message: 'Nothing to bandage there.' };
  }
  const q = quality * bandageMult;
  zone.bandageQuality = Math.max(zone.bandageQuality, sterile ? q : q * 0.6);
  const residual = Math.min(0.9, (sterile ? 0.25 : 0.45) / Math.max(0.55, bandageMult));
  zone.bleedRateMlPerMin = Math.max(0, zone.bleedRateMlPerMin * residual);
  if (!sterile) zone.bacterialLoad = Math.min(100, zone.bacterialLoad + 8);
  else zone.bacterialLoad = Math.max(0, zone.bacterialLoad - 10 * bandageMult);
  phys.painScore = Math.max(0, phys.painScore - 5);
  return { ok: true, message: `Bandaged ${zoneId}${sterile ? ' (sterile)' : ' (improvised — infection risk)'}.` };
}

export function applyAntiseptic(phys, zoneId) {
  const zone = phys.zones[zoneId];
  if (!zone) return { ok: false, message: 'Invalid zone.' };
  zone.bacterialLoad = Math.max(0, zone.bacterialLoad - 25);
  phys.painScore = Math.min(100, phys.painScore + 4);
  return { ok: true, message: `Cleaned ${zoneId} with antiseptic.` };
}

export function applyTourniquet(phys, zoneId) {
  const limb = ['lArm', 'rArm', 'lForearm', 'rForearm', 'lThigh', 'rThigh', 'lLeg', 'rLeg'];
  if (!limb.includes(zoneId)) {
    return { ok: false, message: 'Tourniquets only work on limbs.' };
  }
  const zone = phys.zones[zoneId];
  zone.tourniquetActiveMins = Math.max(1, zone.tourniquetActiveMins);
  zone.bleedRateMlPerMin = 0;
  phys.painScore = Math.min(100, phys.painScore + 15);
  return { ok: true, message: `Tourniquet on ${zoneId}. Remove before 120 min or ischemia sets in.` };
}

export function removeTourniquet(phys, zoneId) {
  const zone = phys.zones[zoneId];
  if (!zone || zone.tourniquetActiveMins <= 0) return { ok: false, message: 'No tourniquet there.' };
  const mins = zone.tourniquetActiveMins;
  zone.tourniquetActiveMins = 0;
  if (mins > 120) {
    zone.bacterialLoad = Math.min(100, zone.bacterialLoad + 20);
    return { ok: true, message: `Tourniquet removed after ${mins.toFixed(0)} min — tissue damaged.` };
  }
  return { ok: true, message: 'Tourniquet released.' };
}

export function applySplint(phys, zoneId) {
  const zone = phys.zones[zoneId];
  if (!zone || zone.boneIntegrity >= 50) return { ok: false, message: 'No fracture to splint.' };
  zone.splinted = true;
  phys.painScore = Math.max(0, phys.painScore - 10);
  return { ok: true, message: `Splinted ${zoneId}.` };
}

export function takePainkillers(phys) {
  phys.painScore = Math.max(0, phys.painScore - 35);
  phys.staminaPct = Math.min(100, phys.staminaPct + 5);
  return { ok: true, message: 'Pain dulls. Do not mix with alcohol or sleeping pills.' };
}

export function useMedicalItem(phys, character, item, zoneId = 'lForearm') {
  const def = defOf(item.defId);
  if (!def) return { ok: false, message: 'Unknown item.' };
  const tags = def.tags || [];
  const mods = traitMods(character);
  let result;

  if (tags.includes('bandage') || item.defId === 'rag_bandage' || item.defId === 'bandage_sterile' || item.defId === 'clean_cloth' || item.defId === 'rag') {
    const sterile = def.traits?.sterile || item.defId === 'bandage_sterile' || tags.includes('antiseptic');
    result = applyBandage(phys, zoneId, {
      sterile,
      quality: sterile ? 85 : 45,
      bandageMult: mods.bandageMult,
    });
  } else if (tags.includes('antiseptic') || item.defId === 'alcohol') {
    result = applyAntiseptic(phys, zoneId);
  } else if (tags.includes('analgesic') || item.defId === 'painkillers') {
    result = takePainkillers(phys);
  } else if (tags.includes('food')) {
    ingest(phys, def.traits || {}, mods.foodCalorieMult);
    result = { ok: true, message: `Ate ${def.name}.`, consume: true };
    const forage = tags.includes('forage');
    const risk = (forage ? 0.12 + mods.forageIllnessBonus : 0) * mods.illnessRiskMult;
    if (risk > 0 && Math.random() < risk) {
      phys.stressPct = Math.min(100, phys.stressPct + 12);
      phys.hydrationPct = Math.max(0, phys.hydrationPct - 8);
      result.message += ' Upset stomach.';
    }
  } else if (tags.includes('water') || item.defId === 'water_bottle_dirty') {
    const clean = def.traits?.clean !== false && !tags.includes('dirty');
    const illness = drink(phys, { clean, ml: def.traits?.volumeMl || 250 });
    const risk = (illness.illnessRisk || 0) * mods.illnessRiskMult;
    result = {
      ok: true,
      message: clean ? 'Drank clean water.' : 'Drank questionable water…',
      consume: true,
      illnessRisk: risk,
    };
    if (!clean && Math.random() < risk) {
      phys.hydrationPct = Math.max(0, phys.hydrationPct - 15);
      phys.electrolytesPct = Math.max(0, phys.electrolytesPct - 20);
      phys.stressPct = Math.min(100, phys.stressPct + 10);
      result.message += ' GI distress begins.';
    }
  } else {
    return { ok: false, message: `${def.name} is not a usable medical/consumable here.` };
  }

  if (result.ok) gainSkillXp(character, 'firstAid', tags.includes('food') || tags.includes('water') ? 2 : 10);
  const shouldConsume = result.consume === true
    || (result.consume !== false && (tags.includes('bandage') || tags.includes('food') || tags.includes('water') || tags.includes('analgesic') || item.defId === 'rag' || item.defId === 'clean_cloth' || item.defId === 'alcohol'));
  return { ...result, consume: shouldConsume };
}

/** Ash-Strain progression — call once per in-game hour when infected. */
export function tickAshStrain(phys, characterMinutes) {
  const ash = phys.ashStrainInfection;
  if (!ash.infected) return null;
  if (characterMinutes < (ash.suppressedUntilTick || 0)) return null;

  // Incubation tracked in stage 0 for 48–96 hours → use hidden incubHours
  ash.incubHours = (ash.incubHours || (48 + Math.floor(Math.random() * 48))) - 1;
  if (ash.stage === 0 && ash.incubHours <= 0) {
    ash.stage = 1;
    phys.coreTempC = Math.min(41, phys.coreTempC + 0.8);
    phys.stressPct = Math.min(100, phys.stressPct + 20);
    return 'Ash-Strain fever begins. You need a suppressant — there is no cure.';
  }
  if (ash.stage === 1) {
    ash.stageHours = (ash.stageHours || 24) - 1;
    phys.coreTempC = Math.min(41.5, phys.coreTempC + 0.05);
    phys.panicPct = Math.min(100, phys.panicPct + 1);
    if (ash.stageHours <= 0) {
      ash.stage = 2;
      return 'Nausea and hemorrhaging — Ash-Strain advancing.';
    }
  }
  if (ash.stage === 2) {
    ash.stageHours = (ash.stageHours || 18) - 1;
    phys.bloodVolumeMl = Math.max(0, phys.bloodVolumeMl - 8);
    phys.painScore = Math.min(100, phys.painScore + 2);
    if (ash.stageHours <= 0) {
      ash.stage = 3;
      return 'Terminal Turn — the Ash-Strain owns you now.';
    }
  }
  return null;
}

export function applySuppressant(phys, hours = 36) {
  if (!phys.ashStrainInfection.infected) return { ok: false, message: 'Not infected.' };
  phys.ashStrainInfection.suppressedUntilTick =
    (phys.ashStrainInfection.suppressedUntilTick || 0) + hours * 60;
  phys.painScore = Math.min(100, phys.painScore + 10);
  phys.stressPct = Math.min(100, phys.stressPct + 25);
  // Kidney toxicity / hallucinations
  phys.hydrationPct = Math.max(0, phys.hydrationPct - 10);
  return {
    ok: true,
    message: `Z-Suppressant bought ${hours}h. Vision blurs. Kidneys ache. The clock still ticks.`,
  };
}
