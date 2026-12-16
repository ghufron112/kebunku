import { RainCategory, SoilCategory } from '../types/irrigation';

export const MAX_PUMP_SECONDS = 60;

const MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

/**
 * Formats a Date into Indonesian compact display: "12 Des 2026 — 10:24"
 */
export function formatDateTimeId(date: Date = new Date()): string {
  const day = date.getDate();
  const month = MONTHS_ID[date.getMonth()];
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year} — ${hours}:${minutes}`;
}

export function getSoilCategory(moisture: number): SoilCategory {
  if (moisture < 40) return 'Kering';
  if (moisture <= 70) return 'Sedang';
  return 'Lembap';
}

export function getRainCategory(rainChance: number): RainCategory {
  if (rainChance < 30) return 'Rendah';
  if (rainChance <= 65) return 'Sedang';
  return 'Tinggi';
}

/**
 * Enforces hardware safety limit: irrigation duration can never exceed 60 seconds.
 */
export function clampIrrigationDuration(seconds: number, maxLimit: number = MAX_PUMP_SECONDS): number {
  if (!Number.isFinite(seconds) || seconds <= 0) return 0;
  const safeMax = Math.min(Math.max(1, Math.round(maxLimit)), MAX_PUMP_SECONDS);
  return Math.min(Math.round(seconds), safeMax);
}

/**
 * Validates that soil moisture and rain chance are within valid 0-100% bounds.
 */
export function isValidIrrigationInputs(
  soilMoisture: number | null | undefined,
  rainChance: number | null | undefined
): boolean {
  if (typeof soilMoisture !== 'number' || !Number.isFinite(soilMoisture)) return false;
  if (typeof rainChance !== 'number' || !Number.isFinite(rainChance)) return false;
  return soilMoisture >= 0 && soilMoisture <= 100 && rainChance >= 0 && rainChance <= 100;
}
