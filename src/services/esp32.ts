import { IrrigationMode, PumpStatus, SensorSnapshot } from '../types/irrigation';
import { clampIrrigationDuration, MAX_PUMP_SECONDS } from '../utils/formatters';

/**
 * Single centralized ESP32 Base URL configuration.
 * Can be overridden via VITE_ESP32_BASE_URL or Settings page (localStorage).
 */
export const DEFAULT_ESP32_BASE_URL: string =
  import.meta.env.VITE_ESP32_BASE_URL || 'http://192.168.43.225';

const SETTINGS_STORAGE_KEY = 'kebunku_settings_v1';
const REQUEST_TIMEOUT_MS = 4000;

export function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function getStoredEsp32BaseUrl(): string {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { esp32BaseUrl?: string };
      if (parsed.esp32BaseUrl && parsed.esp32BaseUrl.trim()) {
        return normalizeBaseUrl(parsed.esp32BaseUrl);
      }
    }
  } catch {
    // ignore storage errors
  }
  return normalizeBaseUrl(DEFAULT_ESP32_BASE_URL);
}

interface RawEsp32StatusResponse {
  soilMoisture?: number;
  soil_moisture?: number;
  temperature?: number;
  airHumidity?: number;
  air_humidity?: number;
  rainChance?: number;
  rain_chance?: number;
  fuzzyDuration?: number;
  fuzzy_duration?: number;
  pumpStatus?: string;
  pump_status?: string;
  pumpRemainingSeconds?: number;
  pump_remaining_seconds?: number;
  mode?: string;
  maxDuration?: number;
  max_duration?: number;
  isValidData?: boolean;
  is_valid_data?: boolean;
}

function parsePumpStatus(raw?: string): PumpStatus {
  const normalized = (raw ?? '').toLowerCase();
  if (normalized === 'watering' || normalized === 'on' || normalized === 'menyiram') {
    return 'watering';
  }
  if (normalized === 'off' || normalized === 'mati') {
    return 'off';
  }
  return 'ready';
}

function parseMode(raw?: string): IrrigationMode {
  return (raw ?? '').toLowerCase() === 'manual' ? 'manual' : 'auto';
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = REQUEST_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export const esp32Service = {
  /**
   * Fetches live sensor, Fuzzy Mamdani output, and pump state from ESP32.
   */
  async getStatus(baseUrl: string = getStoredEsp32BaseUrl()): Promise<SensorSnapshot> {
    const cleanUrl = normalizeBaseUrl(baseUrl);
    const response = await fetchWithTimeout(`${cleanUrl}/api/status`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`ESP32 merespons HTTP ${response.status}`);
    }

    const data = (await response.json()) as RawEsp32StatusResponse;

    const soilMoisture = data.soilMoisture ?? data.soil_moisture ?? NaN;
    const temperature = data.temperature ?? NaN;
    const airHumidity = data.airHumidity ?? data.air_humidity ?? NaN;
    const rainChance = data.rainChance ?? data.rain_chance ?? NaN;
    const rawFuzzyDuration = data.fuzzyDuration ?? data.fuzzy_duration ?? 0;
    const maxDuration = clampIrrigationDuration(
      data.maxDuration ?? data.max_duration ?? MAX_PUMP_SECONDS,
      MAX_PUMP_SECONDS
    );
    const fuzzyDuration = clampIrrigationDuration(rawFuzzyDuration, maxDuration);
    const pumpRemainingSeconds = clampIrrigationDuration(
      data.pumpRemainingSeconds ?? data.pump_remaining_seconds ?? 0,
      maxDuration
    );

    const hasValidNumbers =
      Number.isFinite(soilMoisture) &&
      soilMoisture >= 0 &&
      soilMoisture <= 100 &&
      Number.isFinite(rainChance) &&
      rainChance >= 0 &&
      rainChance <= 100;

    return {
      soilMoisture: Number.isFinite(soilMoisture) ? Math.round(soilMoisture) : 0,
      temperature: Number.isFinite(temperature) ? Math.round(temperature * 10) / 10 : 0,
      airHumidity: Number.isFinite(airHumidity) ? Math.round(airHumidity) : 0,
      rainChance: Number.isFinite(rainChance) ? Math.round(rainChance) : 0,
      fuzzyDuration,
      pumpStatus: parsePumpStatus(data.pumpStatus ?? data.pump_status),
      pumpRemainingSeconds,
      mode: parseMode(data.mode),
      maxDuration,
      isValidData: (data.isValidData ?? data.is_valid_data ?? true) && hasValidNumbers,
      lastUpdated: new Date().toISOString(),
    };
  },

  /**
   * Tests connectivity to ESP32 ("Coba Hubungkan").
   */
  async testConnection(baseUrl: string = getStoredEsp32BaseUrl()): Promise<SensorSnapshot> {
    return this.getStatus(baseUrl);
  },

  /**
   * Switches ESP32 operating mode between Auto and Manual.
   */
  async setMode(mode: IrrigationMode, baseUrl: string = getStoredEsp32BaseUrl()): Promise<void> {
    const cleanUrl = normalizeBaseUrl(baseUrl);
    const response = await fetchWithTimeout(`${cleanUrl}/api/mode`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode }),
    });
    if (!response.ok) {
      throw new Error(`Gagal mengubah mode di ESP32 (HTTP ${response.status})`);
    }
  },

  /**
   * Sends manual pump ON/OFF command to ESP32 with strict 60-second safety cap.
   */
  async controlPump(
    action: 'on' | 'off',
    durationSeconds: number = 0,
    maxDuration: number = MAX_PUMP_SECONDS,
    baseUrl: string = getStoredEsp32BaseUrl()
  ): Promise<void> {
    const cleanUrl = normalizeBaseUrl(baseUrl);
    // durationSeconds = 0 saat action='on' berarti mode Manual bebas (tanpa batas waktu)
    const safeDuration =
      action === 'on' && durationSeconds > 0
        ? clampIrrigationDuration(durationSeconds, maxDuration)
        : 0;

    const response = await fetchWithTimeout(`${cleanUrl}/api/pump`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action,
        durationSeconds: safeDuration,
      }),
    });

    if (!response.ok) {
      throw new Error(`Gagal mengontrol pompa ESP32 (HTTP ${response.status})`);
    }
  },

  /**
   * Updates max safety irrigation duration on ESP32 (capped at 60 seconds).
   */
  async updateMaxDuration(
    maxDuration: number,
    baseUrl: string = getStoredEsp32BaseUrl()
  ): Promise<void> {
    const cleanUrl = normalizeBaseUrl(baseUrl);
    const safeMax = clampIrrigationDuration(maxDuration, MAX_PUMP_SECONDS);

    const response = await fetchWithTimeout(`${cleanUrl}/api/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ maxDuration: safeMax }),
    });

    if (!response.ok) {
      throw new Error(`Gagal menyimpan batas durasi di ESP32 (HTTP ${response.status})`);
    }
  },
};
