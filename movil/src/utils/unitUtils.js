export function convertTemp(celsius, toUnits) {
  if (celsius == null) return '--';
  if (toUnits === 'imperial') return Math.round(celsius * 9 / 5 + 32);
  return Math.round(celsius);
}

export function convertWind(ms, toUnits) {
  if (ms == null) return '--';
  if (toUnits === 'imperial') return (ms * 2.237).toFixed(1);
  return (ms * 3.6).toFixed(1);
}

export function convertRain(mm, toUnits) {
  if (mm == null) return '--';
  if (toUnits === 'imperial') return (mm / 25.4).toFixed(2);
  return mm.toFixed(1);
}

export function tempLabel(toUnits) {
  return toUnits === 'imperial' ? '°F' : '°C';
}

export function windLabel(toUnits) {
  return toUnits === 'imperial' ? ' mph' : ' km/h';
}

export function rainLabel(toUnits) {
  return toUnits === 'imperial' ? ' in' : ' mm';
}
