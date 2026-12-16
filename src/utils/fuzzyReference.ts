import { FuzzyRule, RainCategory, SoilCategory } from '../types/irrigation';
import { getRainCategory, getSoilCategory } from './formatters';

/**
 * Reference table of the 9 Mamdani Fuzzy Rules executed on the ESP32 microcontroller.
 * Note: Actual Fuzzification -> Rule Evaluation -> Aggregation -> Centroid Defuzzification
 * runs on ESP32, not in React.
 */
export const FUZZY_MAMDANI_RULES: FuzzyRule[] = [
  { id: 1, soil: 'Kering', rain: 'Rendah', output: 'Lama' },
  { id: 2, soil: 'Kering', rain: 'Sedang', output: 'Sedang' },
  { id: 3, soil: 'Kering', rain: 'Tinggi', output: 'Singkat' },
  { id: 4, soil: 'Sedang', rain: 'Rendah', output: 'Sedang' },
  { id: 5, soil: 'Sedang', rain: 'Sedang', output: 'Singkat' },
  { id: 6, soil: 'Sedang', rain: 'Tinggi', output: 'Tidak Menyiram' },
  { id: 7, soil: 'Lembap', rain: 'Rendah', output: 'Singkat' },
  { id: 8, soil: 'Lembap', rain: 'Sedang', output: 'Tidak Menyiram' },
  { id: 9, soil: 'Lembap', rain: 'Tinggi', output: 'Tidak Menyiram' },
];

export function findMatchingFuzzyRule(soilMoisture: number, rainChance: number): FuzzyRule {
  const soil: SoilCategory = getSoilCategory(soilMoisture);
  const rain: RainCategory = getRainCategory(rainChance);
  return (
    FUZZY_MAMDANI_RULES.find((rule) => rule.soil === soil && rule.rain === rain) ??
    FUZZY_MAMDANI_RULES[0]
  );
}
