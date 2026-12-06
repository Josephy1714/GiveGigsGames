/** Interconnected physiology — GDD §2–3 (1 in-game minute ticks). */

import { BODY_ZONES } from './schemas.js';

const BMR_PER_DAY = 1800;
const MINUTES_PER_DAY = 24 * 60;

const ACTIVITY = {
  sleep: 0.85,
  sit: 1.0,
  walk: 1.6,
  sprint: 4.2,
  labor: 3.5,
  combat: 4.2,
};

export function circadianAlertness(phaseRad) {
  // Dips ~02:00–05:00 and ~14:00–15:30
  const hour = ((phaseRad / (Math.PI * 2)) * 24 + 24) % 24;
  let alert = 1;
  if (hour >= 2 && hour < 5) alert = 0.55;
  if (hour >= 14 && hour < 15.5) alert = 0.75;
  return { hour, alert };
}

export function fatigueTier(sleepPressureS) {
  if (sleepPressureS >= 90) return 3;
  if (sleepPressureS >= 75) return 2;
  if (sleepPressureS >= 60) return 1;
  return 0;
}

export function bloodClass(bloodVolumeMl) {
  const loss = (5000 - bloodVolumeMl) / 5000;
  if (loss > 0.4) return 4;
  if (loss > 0.3) return 3;
  if (loss > 0.15) return 2;
  if (loss > 0) return 1;
  return 0;
}

/**
 * Advance physiology by `minutes` of in-game time.
 * activity: key of ACTIVITY
 */
export function tickPhysiology(phys, {
  minutes = 1,
  activity = 'walk',
  ambientC = 18,
  clothingClo = 0.6,
  encumbranceMult = 1,
  surfaceMod = 1,
  noiseMod = 1,
  sleeping = false,
  trait = {},
} = {}) {
  const dayFrac = minutes / MINUTES_PER_DAY;
  const actMult = ACTIVITY[activity] ?? 1.0;
  const thermalMult = phys.coreTempC < 35.5 ? 1.4 : phys.coreTempC > 38.5 ? 1.25 : 1;
  const clo = clothingClo + (trait.clothingCloBonus || 0);
  const calorieBurnMult = trait.calorieBurnMult || 1;
  const thirstMult = trait.thirstMult || 1;
  const sleepRecoveryMult = trait.sleepRecoveryMult || 1;
  const nightSleepMult = trait.nightSleepPressureMult || 1;
  const bacterialMult = trait.bacterialMult || 1;
  const staminaDrainMult = trait.staminaDrainMult || 1;

  // Calories
  const burn = BMR_PER_DAY * actMult * thermalMult * encumbranceMult * calorieBurnMult * dayFrac;
  phys.caloriesBalanceKcal -= burn;
  phys.gastricFullnessPct = Math.max(0, phys.gastricFullnessPct - minutes * 0.35);

  if (phys.caloriesBalanceKcal < -3500) {
    phys.bodyFatKg = Math.max(0, phys.bodyFatKg - 0.002 * minutes);
    if (phys.bodyFatKg < 2) {
      // muscle catabolism placeholder — strength handled by character skills later
      phys.caloriesBalanceKcal = Math.max(phys.caloriesBalanceKcal, -5000);
    }
  }

  // Hydration / electrolytes
  let waterMlPerHour = 85;
  if (activity === 'sprint' || activity === 'combat' || activity === 'labor') waterMlPerHour = 280;
  if (phys.coreTempC > 38.5) waterMlPerHour = Math.max(waterMlPerHour, 350);
  const waterLossPct = ((waterMlPerHour * (minutes / 60)) / 35) * thirstMult;
  phys.hydrationPct = Math.max(0, phys.hydrationPct - waterLossPct);
  if (activity === 'sprint' || phys.coreTempC > 38) {
    phys.electrolytesPct = Math.max(0, phys.electrolytesPct - minutes * 0.08);
  }

  // Stamina regen
  const carbPenalty = phys.carbsPct < 30 ? 0.65 : 1;
  const fatigueCap = phys.sleepPressureS > 75 ? 0.65 : 1;
  const hydraCap = phys.hydrationPct < 30 ? 0.5 : 1;
  if (activity === 'sit' || activity === 'sleep' || activity === 'walk') {
    const regen = (activity === 'sit' ? 12 : activity === 'sleep' ? 4 : 3) * carbPenalty * fatigueCap * hydraCap;
    phys.staminaPct = Math.min(100 * fatigueCap * hydraCap * (phys.coreTempC > 38.5 ? 0.4 : 1), phys.staminaPct + regen * (minutes / 1));
  } else if (activity === 'sprint' || activity === 'combat') {
    phys.staminaPct = Math.max(0, phys.staminaPct - minutes * 8 * staminaDrainMult);
  }

  // Sleep pressure & circadian
  phys.circadianPhaseRad = (phys.circadianPhaseRad + (minutes / MINUTES_PER_DAY) * Math.PI * 2) % (Math.PI * 2);
  if (sleeping) {
    const aligned = circadianAlertness(phys.circadianPhaseRad).alert > 0.7 ? 0.7 : 1;
    const noiseFactor = trait.sleepNoiseIgnore ? Math.max(noiseMod, 0.85) : noiseMod;
    const recovery = 6.5 * surfaceMod * noiseFactor * aligned * (phys.stressPct > 70 ? 0.7 : 1) * sleepRecoveryMult;
    phys.sleepPressureS = Math.max(0, phys.sleepPressureS - recovery * minutes);
    phys.staminaPct = Math.min(100, phys.staminaPct + 2 * minutes);
  } else {
    const hour = circadianAlertness(phys.circadianPhaseRad).hour;
    const night = hour >= 20 || hour < 6;
    let rate = (activity === 'combat' ? 7.5 : 4.2) / 60;
    if (night) rate *= nightSleepMult;
    phys.sleepPressureS = Math.min(100, phys.sleepPressureS + rate * minutes);
  }

  // Thermoregulation (simplified)
  const comfort = 22 + clo * 8;
  const delta = (ambientC + clo * 4 - phys.coreTempC) * 0.02 * minutes;
  phys.coreTempC = Math.max(30, Math.min(42, phys.coreTempC + delta * 0.15 + (ambientC - comfort) * 0.005 * minutes));

  // Bleeding / tourniquet ischemia
  let bleedTotal = 0;
  for (const z of BODY_ZONES) {
    const zone = phys.zones[z];
    if (zone.tourniquetActiveMins > 0) {
      zone.tourniquetActiveMins += minutes;
      zone.bleedRateMlPerMin = 0;
      if (zone.tourniquetActiveMins > 120) {
        zone.boneIntegrity = Math.max(0, zone.boneIntegrity - 0.05 * minutes);
        phys.painScore = Math.min(100, phys.painScore + 0.1 * minutes);
      }
      if (zone.tourniquetActiveMins > 240) {
        zone.bacterialLoad = Math.min(100, zone.bacterialLoad + 0.2 * minutes);
      }
    } else if (zone.bleedRateMlPerMin > 0) {
      bleedTotal += zone.bleedRateMlPerMin;
      if (zone.bandageQuality > 0) {
        zone.bandageQuality = Math.max(0, zone.bandageQuality - minutes * 0.5);
        zone.bleedRateMlPerMin *= 0.98;
      }
      if (zone.bacterialLoad < 100 && zone.bandageQuality < 40) {
        zone.bacterialLoad = Math.min(100, zone.bacterialLoad + minutes * 0.15 * bacterialMult);
      }
    }
    if (zone.bacterialLoad > 65) {
      phys.coreTempC = Math.min(41, phys.coreTempC + 0.01 * minutes);
      phys.painScore = Math.min(100, phys.painScore + 0.05 * minutes);
    }
  }
  phys.bloodVolumeMl = Math.max(0, phys.bloodVolumeMl - bleedTotal * minutes);

  // Ash-Strain progression (hours → stages)
  if (phys.ashStrainInfection.infected) {
    const tick = optsTick(phys);
    if (tick > (phys.ashStrainInfection.suppressedUntilTick || 0)) {
      // stage advances roughly every 16–24 in-game hours — handled by caller with day clock
    }
  }

  // Stress decay / panic decay
  phys.panicPct = Math.max(0, phys.panicPct - minutes * 0.4);
  phys.stressPct = Math.max(0, phys.stressPct - minutes * 0.05);

  // Hyponatremia-ish
  if (phys.hydrationPct > 90 && phys.electrolytesPct < 25) {
    phys.staminaPct = Math.min(phys.staminaPct, 55);
    phys.painScore = Math.min(100, phys.painScore + 0.2 * minutes);
  }

  return phys;
}

function optsTick() {
  return Date.now(); // placeholder; world tick supplied by game loop for Ash-Strain
}

export function applyWound(phys, zoneId, {
  kind = 'scratch',
  ashRisk = 0,
  trait = {},
} = {}) {
  const zone = phys.zones[zoneId];
  if (!zone) return;
  const table = {
    scratch: { bleed: 3, skin: 8, pain: 8, bact: 5 },
    laceration: { bleed: 25, skin: 25, pain: 22, bact: 15 },
    puncture: { bleed: 70, skin: 35, pain: 40, bact: 20 },
    arterial: { bleed: 220, skin: 40, pain: 55, bact: 10 },
    fracture: { bleed: 10, skin: 5, pain: 45, bact: 5, bone: 70 },
    burn: { bleed: 5, skin: 30, pain: 50, bact: 25 },
  };
  const t = table[kind] || table.scratch;
  const bleedMult = trait.bleedMult || 1;
  const bacterialMult = trait.bacterialMult || 1;
  const woundPanicMult = trait.woundPanicMult ?? 1;
  const gorePanicMult = trait.gorePanicMult ?? 1;
  zone.bleedRateMlPerMin = Math.max(zone.bleedRateMlPerMin, t.bleed * bleedMult);
  zone.skinIntegrity = Math.max(0, zone.skinIntegrity - t.skin);
  if (t.bone) zone.boneIntegrity = Math.max(0, zone.boneIntegrity - t.bone);
  zone.bacterialLoad = Math.min(100, zone.bacterialLoad + t.bact * bacterialMult);
  phys.painScore = Math.min(100, phys.painScore + t.pain);
  phys.panicPct = Math.min(100, phys.panicPct + 12 * woundPanicMult * gorePanicMult);
  phys.stressPct = Math.min(100, phys.stressPct + 6);

  if (ashRisk > 0 && Math.random() < ashRisk) {
    phys.ashStrainInfection.infected = true;
    phys.ashStrainInfection.stage = 0;
  }
}

export function ingest(phys, traits, foodCalorieMult = 1) {
  const kcal = (traits.kcal || 0) * foodCalorieMult;
  phys.caloriesBalanceKcal += kcal;
  phys.gastricFullnessPct = Math.min(100, phys.gastricFullnessPct + Math.min(40, kcal / 20));
  if (traits.protein) phys.proteinPct = Math.min(100, phys.proteinPct + traits.protein * 0.4);
  if (traits.carbs) phys.carbsPct = Math.min(100, phys.carbsPct + traits.carbs * 0.4);
  if (traits.lipids) phys.lipidsPct = Math.min(100, phys.lipidsPct + traits.lipids * 0.4);
}

export function drink(phys, { clean = true, ml = 250, electrolytes = false } = {}) {
  phys.hydrationPct = Math.min(100, phys.hydrationPct + ml / 40);
  if (electrolytes) phys.electrolytesPct = Math.min(100, phys.electrolytesPct + 15);
  return { illnessRisk: clean ? 0 : 0.35 };
}
