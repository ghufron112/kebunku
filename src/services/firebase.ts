import { IrrigationMode, PumpStatus, SensorSnapshot } from '../types/irrigation';
import { clampIrrigationDuration, MAX_PUMP_SECONDS } from '../utils/formatters';

/**
 * Default Firebase Realtime Database URL (can be set via VITE_FIREBASE_DB_URL or Settings page).
 * Example: https://kebunku-iot-default-rtdb.asia-southeast1.firebasedatabase.app
 */
export const DEFAULT_FIREBASE_DB_URL: string =
  import.meta.env.VITE_FIREBASE_DB_URL ||
  'https://smartgarden-b3cf0-default-rtdb.asia-southeast1.firebasedatabase.app';

const REQUEST_TIMEOUT_MS = 6000;

export function normalizeFirebaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '').replace(/\.json$/i, '');
}

interface RawCloudStatus {
  soilMoisture?: number;
  temperature?: number;
  airHumidity?: number;
  rainChance?: number;
  fuzzyDuration?: number;
  pumpStatus?: string;
  pumpRemainingSeconds?: number;
  mode?: string;
  maxDuration?: number;
  isValidData?: boolean;
  heartbeat?: number;
}

export interface CloudStatusResult {
  snapshot: SensorSnapshot;
  heartbeat: number;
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

export const firebaseService = {
  /**
   * Reads ESP32 telemetry & state from Firebase Realtime Database (/kebunku/status.json).
   */
  async getStatus(dbUrl: string): Promise<CloudStatusResult> {
    const cleanUrl = normalizeFirebaseUrl(dbUrl);
    if (!cleanUrl) {
      throw new Error('URL Firebase belum diisi di Pengaturan');
    }

    const response = await fetchWithTimeout(`${cleanUrl}/kebunku/status.json`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`Firebase merespons HTTP ${response.status}`);
    }

    const data = (await response.json()) as RawCloudStatus | null;
    if (!data || typeof data !== 'object') {
      throw new Error('Belum ada data dari ESP32 di Firebase');
    }

    const soilMoisture = data.soilMoisture ?? NaN;
    const temperature = data.temperature ?? NaN;
    const airHumidity = data.airHumidity ?? NaN;
    const rainChance = data.rainChance ?? NaN;
    const maxDuration = clampIrrigationDuration(
      data.maxDuration ?? MAX_PUMP_SECONDS,
      MAX_PUMP_SECONDS
    );
    const fuzzyDuration = clampIrrigationDuration(data.fuzzyDuration ?? 0, maxDuration);
    const pumpRemainingSeconds = clampIrrigationDuration(
      data.pumpRemainingSeconds ?? 0,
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
      heartbeat: typeof data.heartbeat === 'number' ? data.heartbeat : 0,
      snapshot: {
        soilMoisture: Number.isFinite(soilMoisture) ? Math.round(soilMoisture) : 0,
        temperature: Number.isFinite(temperature) ? Math.round(temperature * 10) / 10 : 0,
        airHumidity: Number.isFinite(airHumidity) ? Math.round(airHumidity) : 0,
        rainChance: Number.isFinite(rainChance) ? Math.round(rainChance) : 0,
        fuzzyDuration,
        pumpStatus: parsePumpStatus(data.pumpStatus),
        pumpRemainingSeconds,
        mode: parseMode(data.mode),
        maxDuration,
        isValidData: (data.isValidData ?? true) && hasValidNumbers,
        lastUpdated: new Date().toISOString(),
      },
    };
  },

  /**
   * Sends mode change command to Firebase (/kebunku/command.json) for ESP32 to pick up.
   */
  async setMode(mode: IrrigationMode, dbUrl: string): Promise<void> {
    const cleanUrl = normalizeFirebaseUrl(dbUrl);
    if (!cleanUrl) throw new Error('URL Firebase belum diisi');

    const response = await fetchWithTimeout(`${cleanUrl}/kebunku/command.json`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode,
        modeUpdatedAt: Date.now(),
      }),
    });

    if (!response.ok) {
      throw new Error(`Gagal mengirim mode ke Firebase (HTTP ${response.status})`);
    }
  },

  /**
   * Sends manual pump ON/OFF command to Firebase (/kebunku/command.json) with 60s safety cap.
   */
  async controlPump(
    action: 'on' | 'off',
    durationSeconds: number,
    maxDuration: number,
    dbUrl: string
  ): Promise<void> {
    const cleanUrl = normalizeFirebaseUrl(dbUrl);
    if (!cleanUrl) throw new Error('URL Firebase belum diisi');

    // durationSeconds = 0 saat action='on' berarti mode Manual bebas (tanpa batas waktu)
    const safeDuration =
      action === 'on' && durationSeconds > 0
        ? clampIrrigationDuration(durationSeconds, maxDuration)
        : 0;

    const response = await fetchWithTimeout(`${cleanUrl}/kebunku/command.json`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action,
        durationSeconds: safeDuration,
        commandId: Date.now(),
      }),
    });

    if (!response.ok) {
      throw new Error(`Gagal mengirim perintah pompa ke Firebase (HTTP ${response.status})`);
    }
  },

  /**
   * Updates max safety irrigation duration via Firebase (/kebunku/command.json).
   */
  async updateMaxDuration(maxDuration: number, dbUrl: string): Promise<void> {
    const cleanUrl = normalizeFirebaseUrl(dbUrl);
    if (!cleanUrl) return;

    const safeMax = clampIrrigationDuration(maxDuration, MAX_PUMP_SECONDS);
    const response = await fetchWithTimeout(`${cleanUrl}/kebunku/command.json`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        maxDuration: safeMax,
        settingsUpdatedAt: Date.now(),
      }),
    });

    if (!response.ok) {
      throw new Error(`Gagal menyimpan batas durasi ke Firebase (HTTP ${response.status})`);
    }
  },
};
