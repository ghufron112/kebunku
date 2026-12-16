import { ChartPoint, ChartRange } from '../types/irrigation';

export interface TelemetrySample {
  timestamp: number; // epoch ms
  soilMoisture: number;
  rainChance: number;
}

const CHART_STORAGE_KEY = 'kebunku_chart_samples_v1';
const MAX_SAMPLES = 600;
const MIN_SAMPLE_INTERVAL_MS = 60 * 1000; // record at most once per minute unless value changes meaningfully

const DAY_NAMES_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export function loadTelemetrySamples(): TelemetrySample[] {
  try {
    const raw = localStorage.getItem(CHART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TelemetrySample[]) : [];
  } catch {
    return [];
  }
}

export function appendTelemetrySample(
  soilMoisture: number,
  rainChance: number,
  nowMs: number = Date.now()
): TelemetrySample[] {
  const existing = loadTelemetrySamples();
  const last = existing[existing.length - 1];

  const isTooSoon = last && nowMs - last.timestamp < MIN_SAMPLE_INTERVAL_MS;
  const hasMeaningfulDelta =
    !last ||
    Math.abs(last.soilMoisture - soilMoisture) >= 2 ||
    Math.abs(last.rainChance - rainChance) >= 2;

  if (isTooSoon && !hasMeaningfulDelta) {
    return existing;
  }

  const thirtyDaysAgo = nowMs - 30 * 24 * 60 * 60 * 1000;
  const next: TelemetrySample[] = [
    ...existing.filter((s) => s.timestamp >= thirtyDaysAgo),
    {
      timestamp: nowMs,
      soilMoisture: Math.min(100, Math.max(0, Math.round(soilMoisture))),
      rainChance: Math.min(100, Math.max(0, Math.round(rainChance))),
    },
  ].slice(-MAX_SAMPLES);

  try {
    localStorage.setItem(CHART_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }

  return next;
}

export function clearTelemetrySamples(): void {
  try {
    localStorage.removeItem(CHART_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

/**
 * Aggregates stored telemetry samples into chart points for 'today', '7d', or '30d'.
 */
export function buildChartPointsFromSamples(
  samples: TelemetrySample[],
  range: ChartRange,
  nowMs: number = Date.now()
): ChartPoint[] {
  if (samples.length === 0) return [];

  if (range === 'today') {
    const startOfDay = new Date(nowMs);
    startOfDay.setHours(0, 0, 0, 0);
    const todaySamples = samples.filter((s) => s.timestamp >= startOfDay.getTime());
    const slice = todaySamples.slice(-12);

    return slice.map((s) => {
      const d = new Date(s.timestamp);
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      return {
        label: `${hh}.${mm}`,
        soilMoisture: s.soilMoisture,
        rainChance: s.rainChance,
      };
    });
  }

  if (range === '7d') {
    const sevenDaysAgo = nowMs - 7 * 24 * 60 * 60 * 1000;
    const recent = samples.filter((s) => s.timestamp >= sevenDaysAgo);
    const buckets = new Map<string, { label: string; soilSum: number; rainSum: number; count: number }>();

    for (const s of recent) {
      const d = new Date(s.timestamp);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const label = DAY_NAMES_ID[d.getDay()];
      const prev = buckets.get(key) ?? { label, soilSum: 0, rainSum: 0, count: 0 };
      prev.soilSum += s.soilMoisture;
      prev.rainSum += s.rainChance;
      prev.count += 1;
      buckets.set(key, prev);
    }

    return Array.from(buckets.values()).map((b) => ({
      label: b.label,
      soilMoisture: Math.round(b.soilSum / b.count),
      rainChance: Math.round(b.rainSum / b.count),
    }));
  }

  // 30d: group into 4 weekly buckets
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const start30d = nowMs - 28 * 24 * 60 * 60 * 1000;
  const weekly = [0, 1, 2, 3].map((idx) => ({
    label: `Mg ${idx + 1}`,
    soilSum: 0,
    rainSum: 0,
    count: 0,
  }));

  for (const s of samples) {
    if (s.timestamp < start30d) continue;
    const bucketIdx = Math.min(3, Math.max(0, Math.floor((s.timestamp - start30d) / weekMs)));
    weekly[bucketIdx].soilSum += s.soilMoisture;
    weekly[bucketIdx].rainSum += s.rainChance;
    weekly[bucketIdx].count += 1;
  }

  return weekly
    .filter((b) => b.count > 0)
    .map((b) => ({
      label: b.label,
      soilMoisture: Math.round(b.soilSum / b.count),
      rainChance: Math.round(b.rainSum / b.count),
    }));
}
