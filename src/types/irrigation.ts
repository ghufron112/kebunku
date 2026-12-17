export type PageRoute = 'dashboard' | 'control' | 'history' | 'settings';

export type ThemeMode = 'light' | 'dark';

export type ConnectionMode = 'cloud' | 'local';

export type IrrigationMode = 'auto' | 'manual';

export type PumpStatus = 'ready' | 'watering' | 'off';

export type ChartRange = 'today' | '7d' | '30d';

export type SoilCategory = 'Kering' | 'Sedang' | 'Lembap';

export type RainCategory = 'Rendah' | 'Sedang' | 'Tinggi';

export type FuzzyOutputCategory = 'Tidak Menyiram' | 'Singkat' | 'Sedang' | 'Lama';

export interface SensorSnapshot {
  soilMoisture: number; // 0-100 (%)
  temperature: number; // °C (DHT22)
  airHumidity: number; // 0-100 (%) (DHT22 - monitoring only)
  rainChance: number; // 0-100 (%)
  fuzzyDuration: number; // 0-60 seconds (computed by ESP32 Fuzzy Mamdani)
  pumpStatus: PumpStatus;
  pumpRemainingSeconds: number; // 0-60 seconds
  mode: IrrigationMode;
  maxDuration: number; // max 60 seconds
  isValidData: boolean;
  lastUpdated: string;
}

export interface WeatherData {
  temperature: number;
  weatherCode: number;
  conditionLabel: string;
  rainChance: number;
  fetchedAt: string;
  source: 'open-meteo' | 'demo';
}

export interface WeatherState {
  data: WeatherData | null;
  loading: boolean;
  error: string | null;
}

export interface HistoryRecord {
  id: string;
  timestamp: string; // ISO string
  dateLabel: string; // e.g., "12 Des 2026 — 10:24"
  soilMoisture: number;
  rainChance: number;
  durationSeconds: number;
  mode: IrrigationMode;
  status: 'Selesai' | 'Dihentikan' | 'Ditunda';
}

export interface ChartPoint {
  label: string;
  soilMoisture: number;
  rainChance: number;
}

export interface SystemSettings {
  connectionMode: ConnectionMode;
  firebaseDbUrl: string;
  esp32BaseUrl: string;
  mode: IrrigationMode;
  maxDuration: number; // capped at 60
  demoMode: boolean;
  useLiveWeatherInDemo: boolean;
  latitude: number;
  longitude: number;
  locationName: string;
  theme: ThemeMode;
}

export interface Esp32ConnectionState {
  connected: boolean;
  checking: boolean;
  error: string | null;
  lastChecked: string | null;
}

export interface FuzzyRule {
  id: number;
  soil: SoilCategory;
  rain: RainCategory;
  output: FuzzyOutputCategory;
}
