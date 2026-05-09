export type TempUnit = 'C' | 'F' | 'K';

/** Convert Kelvin to the selected unit */
export function convertTemp(kelvin: number, unit: TempUnit): number {
  switch (unit) {
    case 'C': return kelvin - 273.15;
    case 'F': return (kelvin - 273.15) * 9 / 5 + 32;
    case 'K': return kelvin;
  }
}

/** Format a Kelvin value as a rounded string with unit symbol */
export function formatTemp(kelvin: number, unit: TempUnit): string {
  const val = Math.round(convertTemp(kelvin, unit));
  switch (unit) {
    case 'C': return `${val}°C`;
    case 'F': return `${val}°F`;
    case 'K': return `${val} K`;
  }
}

/** Convert m/s wind speed to display string based on unit */
export function formatWind(ms: number, unit: TempUnit): string {
  if (unit === 'F') return `${Math.round(ms * 2.237)} mph`;
  return `${ms.toFixed(1)} m/s`;
}

/** Convert meters visibility to display string */
export function formatVisibility(meters: number, unit: TempUnit): string {
  if (unit === 'F') return `${(meters / 1609).toFixed(1)} mi`;
  return `${(meters / 1000).toFixed(1)} km`;
}
