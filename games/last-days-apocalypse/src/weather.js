/**
 * 4-season climate + daily weather — GDD §7.2
 */

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];

export function seasonForDay(day) {
  // 15-day micro-seasons for browser pacing (full GDD uses longer)
  const idx = Math.floor(((day - 1) % 60) / 15);
  return SEASONS[idx];
}

export function weatherFor(day, minutes, season) {
  const hour = Math.floor(minutes / 60);
  const seed = Math.abs(Math.sin(day * 17.3 + hour * 0.4));
  let condition = 'clear';

  // Opening day stays clear so new players can see the world.
  if (day <= 1) {
    return finishWeather(day, minutes, season, 'clear', seed);
  }

  if (seed > 0.82) condition = 'rain';
  if (seed > 0.93) condition = 'storm';
  if (season === 'winter' && seed > 0.7) condition = 'snow';
  // Morning haze is uncommon and never overrides storms already rolled.
  if (
    hour >= 5
    && hour <= 7
    && seed > 0.78
    && season !== 'winter'
    && condition === 'clear'
  ) {
    condition = 'fog';
  }

  return finishWeather(day, minutes, season, condition, seed);
}

function finishWeather(day, minutes, season, condition, seed) {
  const hour = Math.floor(minutes / 60);

  const baseTemp = {
    spring: 14,
    summer: 26,
    autumn: 12,
    winter: -2,
  }[season];

  const diurnal = Math.sin(((hour - 6) / 24) * Math.PI * 2) * (season === 'winter' ? 4 : 7);
  let ambientC = baseTemp + diurnal;
  if (condition === 'rain' || condition === 'storm') ambientC -= 2;
  if (condition === 'snow') ambientC -= 4;

  // Zombie vision range (meters). Render fog is handled separately and stays much longer.
  const fogVisionM = condition === 'fog' || condition === 'snow'
    ? 10
    : condition === 'storm'
      ? 14
      : 22;

  return {
    season,
    condition,
    ambientC,
    fogVisionM,
    footstepMaskDb: condition === 'storm' ? 18 : condition === 'rain' ? 8 : 0,
    raining: condition === 'rain' || condition === 'storm',
    lightning: condition === 'storm' && seed > 0.96,
  };
}
