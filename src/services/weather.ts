import { WeatherData } from '../types/irrigation';

const OPEN_METEO_ENDPOINT = 'https://api.open-meteo.com/v1/forecast';

interface OpenMeteoResponse {
  current?: {
    temperature_2m?: number;
    weather_code?: number;
    time?: string;
  };
  hourly?: {
    time?: string[];
    precipitation_probability?: number[];
  };
}

/**
 * Maps WMO Weather interpretation codes (Open-Meteo) to concise Indonesian labels.
 */
export function mapWmoCodeToIndonesian(code: number): string {
  if (code === 0) return 'Cerah';
  if (code === 1 || code === 2) return 'Cerah Berawan';
  if (code === 3) return 'Berawan';
  if (code === 45 || code === 48) return 'Berkabut';
  if (code >= 51 && code <= 57) return 'Gerimis';
  if (code >= 61 && code <= 67) return 'Hujan';
  if (code >= 71 && code <= 77) return 'Hujan Es';
  if (code >= 80 && code <= 82) return 'Hujan Lebat';
  if (code >= 95 && code <= 99) return 'Badai Petir';
  return 'Cerah Berawan';
}

/**
 * Fetches live weather data from Open-Meteo.
 * Never returns fake fallback data on failure: throws a user-facing error message instead.
 */
export async function fetchOpenMeteoWeather(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<WeatherData> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,weather_code',
    hourly: 'precipitation_probability',
    forecast_days: '1',
    timezone: 'auto',
  });

  const response = await fetch(`${OPEN_METEO_ENDPOINT}?${params.toString()}`, {
    method: 'GET',
    signal,
  });

  if (!response.ok) {
    throw new Error('Data cuaca tidak tersedia');
  }

  const payload = (await response.json()) as OpenMeteoResponse;
  const temperature = payload.current?.temperature_2m;
  const weatherCode = payload.current?.weather_code;

  if (typeof temperature !== 'number' || !Number.isFinite(temperature)) {
    throw new Error('Data cuaca tidak tersedia');
  }

  // Prioritize hourly precipitation_probability matching current hour
  const hourlyTimes = payload.hourly?.time ?? [];
  const hourlyProbs = payload.hourly?.precipitation_probability ?? [];
  const currentTime = payload.current?.time;

  let rainChance: number | undefined;
  if (currentTime && hourlyTimes.length > 0 && hourlyProbs.length === hourlyTimes.length) {
    const currentHourPrefix = currentTime.slice(0, 13); // YYYY-MM-DDTHH
    const idx = hourlyTimes.findIndex((t) => t.startsWith(currentHourPrefix));
    if (idx >= 0 && typeof hourlyProbs[idx] === 'number') {
      rainChance = hourlyProbs[idx];
    }
  }

  if (typeof rainChance !== 'number' && hourlyProbs.length > 0) {
    const nowHour = new Date().getHours();
    const candidate = hourlyProbs[nowHour] ?? hourlyProbs[0];
    if (typeof candidate === 'number') {
      rainChance = candidate;
    }
  }

  if (typeof rainChance !== 'number' || !Number.isFinite(rainChance)) {
    throw new Error('Data cuaca tidak tersedia');
  }

  const normalizedCode = typeof weatherCode === 'number' ? weatherCode : 1;

  return {
    temperature: Math.round(temperature),
    weatherCode: normalizedCode,
    conditionLabel: mapWmoCodeToIndonesian(normalizedCode),
    rainChance: Math.min(100, Math.max(0, Math.round(rainChance))),
    fetchedAt: new Date().toISOString(),
    source: 'open-meteo',
  };
}
