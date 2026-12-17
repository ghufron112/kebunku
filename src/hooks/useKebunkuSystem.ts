import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChartPoint,
  ChartRange,
  ConnectionMode,
  Esp32ConnectionState,
  HistoryRecord,
  IrrigationMode,
  PumpStatus,
  SensorSnapshot,
  SystemSettings,
  WeatherState,
} from '../types/irrigation';
import { DEFAULT_ESP32_BASE_URL, esp32Service, normalizeBaseUrl } from '../services/esp32';
import {
  DEFAULT_FIREBASE_DB_URL,
  firebaseService,
  normalizeFirebaseUrl,
} from '../services/firebase';
import { fetchOpenMeteoWeather } from '../services/weather';
import {
  appendIrrigationHistory,
  clearIrrigationHistory,
  loadIrrigationHistory,
} from '../services/historyStorage';
import {
  appendTelemetrySample,
  buildChartPointsFromSamples,
  loadTelemetrySamples,
  TelemetrySample,
} from '../services/chartStorage';
import {
  clampIrrigationDuration,
  formatDateTimeId,
  isValidIrrigationInputs,
  MAX_PUMP_SECONDS,
} from '../utils/formatters';

const SETTINGS_STORAGE_KEY = 'kebunku_settings_v1';
const CLOUD_HEARTBEAT_TIMEOUT_MS = 22_000;

function detectDefaultConnectionMode(): ConnectionMode {
  if (typeof window !== 'undefined' && window.location.protocol === 'https:') {
    return 'cloud';
  }
  return 'local';
}

const DEFAULT_SETTINGS: SystemSettings = {
  connectionMode: detectDefaultConnectionMode(),
  firebaseDbUrl: DEFAULT_FIREBASE_DB_URL,
  esp32BaseUrl: DEFAULT_ESP32_BASE_URL,
  mode: 'auto',
  maxDuration: MAX_PUMP_SECONDS,
  demoMode: false,
  useLiveWeatherInDemo: false,
  latitude: -6.2088,
  longitude: 106.8456,
  locationName: 'Kebun Semangka',
  theme: 'light',
};

function createDemoSnapshot(mode: IrrigationMode, maxDuration: number): SensorSnapshot {
  return {
    soilMoisture: 35,
    temperature: 28,
    airHumidity: 72,
    rainChance: 20,
    fuzzyDuration: clampIrrigationDuration(42, maxDuration),
    pumpStatus: 'ready',
    pumpRemainingSeconds: 0,
    mode,
    maxDuration: clampIrrigationDuration(maxDuration, MAX_PUMP_SECONDS),
    isValidData: true,
    lastUpdated: new Date().toISOString(),
  };
}

function loadSettings(): SystemSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SystemSettings>;
    const storedUrl = normalizeBaseUrl(parsed.esp32BaseUrl || DEFAULT_SETTINGS.esp32BaseUrl);
    const migratedFromOldDefault = storedUrl === 'http://192.168.4.1';
    const storedFirebaseUrl = normalizeFirebaseUrl(parsed.firebaseDbUrl || '');
    const isHttpsOrigin =
      typeof window !== 'undefined' && window.location.protocol === 'https:';
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      connectionMode:
        isHttpsOrigin && !storedFirebaseUrl
          ? 'cloud'
          : (parsed.connectionMode ?? DEFAULT_SETTINGS.connectionMode),
      firebaseDbUrl: storedFirebaseUrl || DEFAULT_SETTINGS.firebaseDbUrl,
      esp32BaseUrl: migratedFromOldDefault ? DEFAULT_SETTINGS.esp32BaseUrl : storedUrl,
      demoMode: migratedFromOldDefault ? false : (parsed.demoMode ?? DEFAULT_SETTINGS.demoMode),
      maxDuration: clampIrrigationDuration(
        parsed.maxDuration ?? DEFAULT_SETTINGS.maxDuration,
        MAX_PUMP_SECONDS
      ),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

const DEMO_CHART_SERIES: Record<ChartRange, ChartPoint[]> = {
  today: [
    { label: '06.00', soilMoisture: 48, rainChance: 15 },
    { label: '09.00', soilMoisture: 44, rainChance: 18 },
    { label: '12.00', soilMoisture: 39, rainChance: 22 },
    { label: '15.00', soilMoisture: 37, rainChance: 25 },
    { label: '18.00', soilMoisture: 36, rainChance: 21 },
    { label: '21.00', soilMoisture: 35, rainChance: 20 },
  ],
  '7d': [
    { label: 'Sen', soilMoisture: 42, rainChance: 25 },
    { label: 'Sel', soilMoisture: 38, rainChance: 35 },
    { label: 'Rab', soilMoisture: 54, rainChance: 65 },
    { label: 'Kam', soilMoisture: 60, rainChance: 40 },
    { label: 'Jum', soilMoisture: 46, rainChance: 20 },
    { label: 'Sab', soilMoisture: 39, rainChance: 15 },
    { label: 'Min', soilMoisture: 35, rainChance: 20 },
  ],
  '30d': [
    { label: 'Mg 1', soilMoisture: 45, rainChance: 30 },
    { label: 'Mg 2', soilMoisture: 52, rainChance: 55 },
    { label: 'Mg 3', soilMoisture: 41, rainChance: 25 },
    { label: 'Mg 4', soilMoisture: 35, rainChance: 20 },
  ],
};

interface ActivePumpRun {
  plannedDuration: number;
  mode: IrrigationMode;
  soilMoisture: number;
  rainChance: number;
  startedAtMs: number;
}

export function useKebunkuSystem() {
  const [settings, setSettings] = useState<SystemSettings>(loadSettings);
  const [sensor, setSensor] = useState<SensorSnapshot | null>(() =>
    settings.demoMode ? createDemoSnapshot(settings.mode, settings.maxDuration) : null
  );
  const [sensorLoading, setSensorLoading] = useState<boolean>(!settings.demoMode);
  const [sensorError, setSensorError] = useState<string | null>(null);

  const [weather, setWeather] = useState<WeatherState>(() =>
    settings.demoMode && !settings.useLiveWeatherInDemo
      ? {
          data: {
            temperature: 28,
            weatherCode: 1,
            conditionLabel: 'Cerah Berawan',
            rainChance: 20,
            fetchedAt: new Date().toISOString(),
            source: 'demo',
          },
          loading: false,
          error: null,
        }
      : { data: null, loading: true, error: null }
  );

  const [esp32Connection, setEsp32Connection] = useState<Esp32ConnectionState>({
    connected: false,
    checking: false,
    error: null,
    lastChecked: null,
  });

  const [history, setHistory] = useState<HistoryRecord[]>(loadIrrigationHistory);
  const [telemetrySamples, setTelemetrySamples] = useState<TelemetrySample[]>(loadTelemetrySamples);
  const [chartRange, setChartRange] = useState<ChartRange>('today');
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [commandBusy, setCommandBusy] = useState<boolean>(false);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  const activeRunRef = useRef<ActivePumpRun | null>(null);
  const lastEsp32PumpStatusRef = useRef<PumpStatus | null>(null);
  const cloudHeartbeatRef = useRef<{ value: number; changedAtMs: number } | null>(null);
  const pendingOverrideRef = useRef<{
    expectedPumpStatus?: PumpStatus;
    expectedMode?: IrrigationMode;
    expiresAtMs: number;
  } | null>(null);

  const persistSettings = useCallback((next: SystemSettings) => {
    setSettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const recordHistoryEntry = useCallback(
    (
      durationSeconds: number,
      mode: IrrigationMode,
      soilMoisture: number,
      rainChance: number,
      status: HistoryRecord['status']
    ) => {
      const now = new Date();
      const entry: HistoryRecord = {
        id: `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: now.toISOString(),
        dateLabel: formatDateTimeId(now),
        soilMoisture: Math.round(soilMoisture),
        rainChance: Math.round(rainChance),
        durationSeconds: Math.max(0, Math.round(durationSeconds)),
        mode,
        status,
      };
      setHistory(appendIrrigationHistory(entry));
    },
    []
  );

  const refreshWeather = useCallback(async () => {
    if (settings.demoMode && !settings.useLiveWeatherInDemo) {
      setWeather({
        data: {
          temperature: 28,
          weatherCode: 1,
          conditionLabel: 'Cerah Berawan',
          rainChance: 20,
          fetchedAt: new Date().toISOString(),
          source: 'demo',
        },
        loading: false,
        error: null,
      });
      return;
    }

    setWeather((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await fetchOpenMeteoWeather(settings.latitude, settings.longitude);
      setWeather({ data, loading: false, error: null });
    } catch {
      setWeather({
        data: null,
        loading: false,
        error: 'Data cuaca tidak tersedia',
      });
    }
  }, [settings.demoMode, settings.useLiveWeatherInDemo, settings.latitude, settings.longitude]);

  useEffect(() => {
    void refreshWeather();
    if (!settings.demoMode || settings.useLiveWeatherInDemo) {
      const timer = window.setInterval(() => {
        void refreshWeather();
      }, 5 * 60 * 1000);
      return () => window.clearInterval(timer);
    }
    return undefined;
  }, [refreshWeather, settings.demoMode, settings.useLiveWeatherInDemo]);

  const applyEsp32Snapshot = useCallback(
    (snapshot: SensorSnapshot) => {
      const now = Date.now();
      const pending = pendingOverrideRef.current;
      let effectiveSnapshot = snapshot;

      if (pending) {
        const pumpMatched =
          !pending.expectedPumpStatus || snapshot.pumpStatus === pending.expectedPumpStatus;
        const modeMatched = !pending.expectedMode || snapshot.mode === pending.expectedMode;

        if ((pumpMatched && modeMatched) || now >= pending.expiresAtMs) {
          pendingOverrideRef.current = null;
        } else {
          // Preserve optimistic pump/mode state while ESP32 processes the Cloud command
          setSensor((prev) =>
            prev
              ? {
                  ...snapshot,
                  pumpStatus: pending.expectedPumpStatus ? prev.pumpStatus : snapshot.pumpStatus,
                  pumpRemainingSeconds: pending.expectedPumpStatus
                    ? prev.pumpRemainingSeconds
                    : snapshot.pumpRemainingSeconds,
                  mode: pending.expectedMode ? prev.mode : snapshot.mode,
                }
              : snapshot
          );
          setSensorError(null);
          if (snapshot.isValidData) {
            const rainForChart = weather.data?.rainChance ?? snapshot.rainChance;
            setTelemetrySamples(appendTelemetrySample(snapshot.soilMoisture, rainForChart));
          }
          return;
        }
      }

      setSensor(effectiveSnapshot);
      setSensorError(null);

      setSettings((prev) => {
        if (
          prev.mode === effectiveSnapshot.mode &&
          prev.maxDuration === effectiveSnapshot.maxDuration
        ) {
          return prev;
        }
        const synced: SystemSettings = {
          ...prev,
          mode: effectiveSnapshot.mode,
          maxDuration: effectiveSnapshot.maxDuration,
        };
        try {
          localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(synced));
        } catch {
          // ignore storage errors
        }
        return synced;
      });

      const prevStatus = lastEsp32PumpStatusRef.current;
      if (effectiveSnapshot.pumpStatus === 'watering' && !activeRunRef.current) {
        activeRunRef.current = {
          plannedDuration:
            effectiveSnapshot.pumpRemainingSeconds > 0
              ? effectiveSnapshot.pumpRemainingSeconds
              : effectiveSnapshot.fuzzyDuration,
          mode: effectiveSnapshot.mode,
          soilMoisture: effectiveSnapshot.soilMoisture,
          rainChance: effectiveSnapshot.rainChance,
          startedAtMs: Date.now(),
        };
      } else if (
        prevStatus === 'watering' &&
        effectiveSnapshot.pumpStatus !== 'watering' &&
        activeRunRef.current
      ) {
        const run = activeRunRef.current;
        const elapsedSeconds = Math.max(1, Math.round((Date.now() - run.startedAtMs) / 1000));
        const finalDuration =
          run.plannedDuration > 0
            ? Math.min(run.plannedDuration, Math.max(elapsedSeconds, run.plannedDuration))
            : elapsedSeconds;
        recordHistoryEntry(
          finalDuration,
          run.mode,
          run.soilMoisture,
          run.rainChance,
          effectiveSnapshot.pumpStatus === 'off' ? 'Dihentikan' : 'Selesai'
        );
        activeRunRef.current = null;
      }
      lastEsp32PumpStatusRef.current = effectiveSnapshot.pumpStatus;

      if (effectiveSnapshot.isValidData) {
        const rainForChart = weather.data?.rainChance ?? effectiveSnapshot.rainChance;
        setTelemetrySamples(appendTelemetrySample(effectiveSnapshot.soilMoisture, rainForChart));
      }
    },
    [recordHistoryEntry, weather.data?.rainChance]
  );

  const refreshEsp32 = useCallback(
    async (showLoader = false) => {
      if (settings.demoMode) {
        setSensor((prev) =>
          prev
            ? { ...prev, mode: settings.mode, maxDuration: settings.maxDuration }
            : createDemoSnapshot(settings.mode, settings.maxDuration)
        );
        setSensorLoading(false);
        setSensorError(null);
        return;
      }

      if (showLoader) setSensorLoading(true);
      setEsp32Connection((prev) => ({ ...prev, checking: true, error: null }));

      try {
        if (settings.connectionMode === 'cloud') {
          const { snapshot, heartbeat } = await firebaseService.getStatus(settings.firebaseDbUrl);
          const now = Date.now();
          const prevHb = cloudHeartbeatRef.current;
          if (!prevHb || prevHb.value !== heartbeat) {
            cloudHeartbeatRef.current = { value: heartbeat, changedAtMs: now };
          }
          const isStale =
            cloudHeartbeatRef.current !== null &&
            now - cloudHeartbeatRef.current.changedAtMs > CLOUD_HEARTBEAT_TIMEOUT_MS;

          if (isStale) {
            setSensorError('ESP32 tidak mengirim pembaruan terbaru ke Firebase');
            setEsp32Connection({
              connected: false,
              checking: false,
              error: 'ESP32 tidak mengirim pembaruan terbaru ke Firebase',
              lastChecked: new Date().toISOString(),
            });
          } else {
            applyEsp32Snapshot(snapshot);
            setEsp32Connection({
              connected: true,
              checking: false,
              error: null,
              lastChecked: new Date().toISOString(),
            });
          }
        } else {
          const snapshot = await esp32Service.getStatus(settings.esp32BaseUrl);
          applyEsp32Snapshot(snapshot);
          setEsp32Connection({
            connected: true,
            checking: false,
            error: null,
            lastChecked: new Date().toISOString(),
          });
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'ESP32 tidak dapat dijangkau';
        setSensorError(message);
        setEsp32Connection({
          connected: false,
          checking: false,
          error: message,
          lastChecked: new Date().toISOString(),
        });
      } finally {
        setSensorLoading(false);
      }
    },
    [
      applyEsp32Snapshot,
      settings.connectionMode,
      settings.demoMode,
      settings.esp32BaseUrl,
      settings.firebaseDbUrl,
      settings.maxDuration,
      settings.mode,
    ]
  );

  useEffect(() => {
    if (settings.demoMode) {
      lastEsp32PumpStatusRef.current = null;
      cloudHeartbeatRef.current = null;
      setSensor((prev) =>
        prev
          ? { ...prev, mode: settings.mode, maxDuration: settings.maxDuration }
          : createDemoSnapshot(settings.mode, settings.maxDuration)
      );
      setSensorLoading(false);
      setSensorError(null);
      setEsp32Connection((prev) => ({ ...prev, connected: false, checking: false, error: null }));
      return;
    }

    cloudHeartbeatRef.current = null;
    void refreshEsp32(true);
    const pollMs = settings.connectionMode === 'cloud' ? 2500 : 4000;
    const intervalId = window.setInterval(() => {
      void refreshEsp32(false);
    }, pollMs);
    return () => window.clearInterval(intervalId);
  }, [
    refreshEsp32,
    settings.connectionMode,
    settings.demoMode,
    settings.maxDuration,
    settings.mode,
  ]);

  // Safety 1-second pump countdown timer + auto shutoff at 0 (hanya jika ada durasi / mode Auto)
  useEffect(() => {
    if (!sensor || sensor.pumpStatus !== 'watering' || sensor.pumpRemainingSeconds <= 0) return;

    const timer = window.setInterval(() => {
      setSensor((prev) => {
        if (!prev || prev.pumpStatus !== 'watering' || prev.pumpRemainingSeconds <= 0) return prev;
        const nextRemaining = Math.max(0, prev.pumpRemainingSeconds - 1);

        if (nextRemaining === 0) {
          const run = activeRunRef.current;
          if (run) {
            recordHistoryEntry(
              run.plannedDuration,
              run.mode,
              run.soilMoisture,
              run.rainChance,
              'Selesai'
            );
            activeRunRef.current = null;
          }
          lastEsp32PumpStatusRef.current = 'ready';
          setActionMessage('Pompa otomatis OFF setelah durasi selesai.');
          return {
            ...prev,
            pumpStatus: 'ready',
            pumpRemainingSeconds: 0,
            lastUpdated: new Date().toISOString(),
          };
        }

        return {
          ...prev,
          pumpRemainingSeconds: nextRemaining,
        };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [sensor?.pumpStatus, recordHistoryEntry]);

  const effectiveRainChance = useMemo(() => {
    if (!settings.demoMode || settings.useLiveWeatherInDemo) {
      return weather.data ? weather.data.rainChance : null;
    }
    return sensor?.rainChance ?? weather.data?.rainChance ?? null;
  }, [settings.demoMode, settings.useLiveWeatherInDemo, weather.data, sensor?.rainChance]);

  const autoPostponed = useMemo(() => {
    if (settings.mode !== 'auto') return false;
    if (!settings.demoMode && !esp32Connection.connected) return true;
    if (!sensor || !sensor.isValidData) return true;
    if (!isValidIrrigationInputs(sensor.soilMoisture, effectiveRainChance)) return true;
    return false;
  }, [settings.mode, settings.demoMode, esp32Connection.connected, sensor, effectiveRainChance]);

  const changeMode = useCallback(
    async (nextMode: IrrigationMode) => {
      if (commandBusy) return;
      setActionMessage(null);
      setCommandBusy(true);
      pendingOverrideRef.current = {
        expectedMode: nextMode,
        expiresAtMs: Date.now() + 6000,
      };
      try {
        if (!settings.demoMode) {
          if (settings.connectionMode === 'cloud') {
            await firebaseService.setMode(nextMode, settings.firebaseDbUrl);
          } else {
            await esp32Service.setMode(nextMode, settings.esp32BaseUrl);
          }
        }
        const nextSettings: SystemSettings = { ...settings, mode: nextMode };
        persistSettings(nextSettings);
        setSensor((prev) => (prev ? { ...prev, mode: nextMode } : prev));
      } catch (err) {
        pendingOverrideRef.current = null;
        setActionMessage(
          err instanceof Error ? err.message : 'Gagal mengubah mode pada ESP32'
        );
      } finally {
        setCommandBusy(false);
      }
    },
    [commandBusy, persistSettings, settings]
  );

  const startPump = useCallback(
    async (requestedSeconds?: number) => {
      if (commandBusy) return;
      setActionMessage(null);

      const isManualUnlimited = settings.mode === 'manual';
      const safeDuration = isManualUnlimited
        ? 0
        : clampIrrigationDuration(requestedSeconds ?? 0, settings.maxDuration);

      if (!isManualUnlimited && safeDuration <= 0) {
        setActionMessage('Durasi penyiraman tidak valid.');
        return;
      }

      if (settings.mode === 'auto' && autoPostponed) {
        setActionMessage('Penyiraman otomatis ditunda karena data sensor atau cuaca tidak valid.');
        return;
      }

      setCommandBusy(true);
      pendingOverrideRef.current = {
        expectedPumpStatus: 'watering',
        expiresAtMs: Date.now() + 6500,
      };

      try {
        if (!settings.demoMode) {
          if (settings.connectionMode === 'cloud') {
            await firebaseService.controlPump(
              'on',
              safeDuration,
              settings.maxDuration,
              settings.firebaseDbUrl
            );
          } else {
            await esp32Service.controlPump(
              'on',
              safeDuration,
              settings.maxDuration,
              settings.esp32BaseUrl
            );
          }
        }

        const soil = sensor?.soilMoisture ?? 35;
        const rain = effectiveRainChance ?? 20;
        activeRunRef.current = {
          plannedDuration: safeDuration,
          mode: settings.mode,
          soilMoisture: soil,
          rainChance: rain,
          startedAtMs: Date.now(),
        };
        lastEsp32PumpStatusRef.current = 'watering';

        setSensor((prev) =>
          prev
            ? {
                ...prev,
                pumpStatus: 'watering',
                pumpRemainingSeconds: safeDuration,
                lastUpdated: new Date().toISOString(),
              }
            : prev
        );
        setActionMessage(
          isManualUnlimited
            ? 'Pompa dinyalakan (Mode Manual — tekan Matikan Pompa untuk berhenti).'
            : `Pompa menyiram selama ${safeDuration} detik (maks. 60 detik).`
        );
      } catch (err) {
        pendingOverrideRef.current = null;
        setActionMessage(
          err instanceof Error ? err.message : 'Gagal menyalakan pompa pada ESP32'
        );
      } finally {
        setCommandBusy(false);
      }
    },
    [autoPostponed, commandBusy, effectiveRainChance, sensor?.soilMoisture, settings]
  );

  const stopPump = useCallback(async () => {
    if (commandBusy) return;
    setActionMessage(null);
    setCommandBusy(true);
    pendingOverrideRef.current = {
      expectedPumpStatus: 'off',
      expiresAtMs: Date.now() + 6000,
    };

    try {
      if (!settings.demoMode) {
        if (settings.connectionMode === 'cloud') {
          await firebaseService.controlPump(
            'off',
            0,
            settings.maxDuration,
            settings.firebaseDbUrl
          );
        } else {
          await esp32Service.controlPump('off', 0, settings.maxDuration, settings.esp32BaseUrl);
        }
      }

      const run = activeRunRef.current;
      if (run && sensor && sensor.pumpStatus === 'watering') {
        const elapsed =
          run.plannedDuration > 0
            ? Math.max(1, run.plannedDuration - sensor.pumpRemainingSeconds)
            : Math.max(1, Math.round((Date.now() - run.startedAtMs) / 1000));
        recordHistoryEntry(
          elapsed,
          run.mode,
          run.soilMoisture,
          run.rainChance,
          run.plannedDuration === 0 ? 'Selesai' : 'Dihentikan'
        );
        activeRunRef.current = null;
      }
      lastEsp32PumpStatusRef.current = 'off';

      setSensor((prev) =>
        prev
          ? {
              ...prev,
              pumpStatus: 'off',
              pumpRemainingSeconds: 0,
              lastUpdated: new Date().toISOString(),
            }
          : prev
      );
      setActionMessage('Pompa dimatikan.');
    } catch (err) {
      pendingOverrideRef.current = null;
      setActionMessage(
        err instanceof Error ? err.message : 'Gagal mematikan pompa pada ESP32'
      );
    } finally {
      setCommandBusy(false);
    }
  }, [commandBusy, recordHistoryEntry, sensor, settings]);

  const updateSettings = useCallback(
    async (partial: Partial<SystemSettings>) => {
      const next: SystemSettings = {
        ...settings,
        ...partial,
        firebaseDbUrl: normalizeFirebaseUrl(partial.firebaseDbUrl ?? settings.firebaseDbUrl),
        esp32BaseUrl: normalizeBaseUrl(partial.esp32BaseUrl ?? settings.esp32BaseUrl),
        maxDuration: clampIrrigationDuration(
          partial.maxDuration ?? settings.maxDuration,
          MAX_PUMP_SECONDS
        ),
      };
      persistSettings(next);

      if (partial.demoMode === true) {
        setSensor(createDemoSnapshot(next.mode, next.maxDuration));
        setSensorError(null);
        setSensorLoading(false);
      } else if (partial.demoMode === false || partial.connectionMode !== undefined) {
        cloudHeartbeatRef.current = null;
        if (!next.demoMode) {
          setSensor(null);
          setSensorLoading(true);
        }
      }

      if (!next.demoMode && partial.maxDuration !== undefined) {
        try {
          if (next.connectionMode === 'cloud') {
            await firebaseService.updateMaxDuration(next.maxDuration, next.firebaseDbUrl);
          } else {
            await esp32Service.updateMaxDuration(next.maxDuration, next.esp32BaseUrl);
          }
        } catch {
          // non-blocking if ESP32 is currently offline
        }
      }
    },
    [persistSettings, settings]
  );

  const testEsp32Connection = useCallback(
    async (override?: { mode?: ConnectionMode; esp32Url?: string; firebaseUrl?: string }) => {
      const targetMode = override?.mode ?? settings.connectionMode;
      const targetEsp32Url = normalizeBaseUrl(override?.esp32Url ?? settings.esp32BaseUrl);
      const targetFirebaseUrl = normalizeFirebaseUrl(
        override?.firebaseUrl ?? settings.firebaseDbUrl
      );

      setEsp32Connection((prev) => ({ ...prev, checking: true, error: null }));
      try {
        if (targetMode === 'cloud') {
          const { snapshot, heartbeat } = await firebaseService.getStatus(targetFirebaseUrl);
          cloudHeartbeatRef.current = { value: heartbeat, changedAtMs: Date.now() };
          setEsp32Connection({
            connected: true,
            checking: false,
            error: null,
            lastChecked: new Date().toISOString(),
          });
          if (!settings.demoMode) {
            applyEsp32Snapshot(snapshot);
          }
          return true;
        }

        const snapshot = await esp32Service.testConnection(targetEsp32Url);
        setEsp32Connection({
          connected: true,
          checking: false,
          error: null,
          lastChecked: new Date().toISOString(),
        });
        if (!settings.demoMode) {
          applyEsp32Snapshot(snapshot);
        }
        return true;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'ESP32 tidak dapat dijangkau';
        setEsp32Connection({
          connected: false,
          checking: false,
          error: message,
          lastChecked: new Date().toISOString(),
        });
        return false;
      }
    },
    [
      applyEsp32Snapshot,
      settings.connectionMode,
      settings.demoMode,
      settings.esp32BaseUrl,
      settings.firebaseDbUrl,
    ]
  );

  const clearHistory = useCallback(() => {
    clearIrrigationHistory();
    setHistory([]);
  }, []);

  const chartData = useMemo<ChartPoint[]>(() => {
    if (!settings.demoMode) {
      const livePoints = buildChartPointsFromSamples(telemetrySamples, chartRange);
      if (livePoints.length > 0) {
        return livePoints;
      }
      if (sensor && sensor.isValidData) {
        const now = new Date();
        const label = `${String(now.getHours()).padStart(2, '0')}.${String(now.getMinutes()).padStart(2, '0')}`;
        return [
          {
            label,
            soilMoisture: sensor.soilMoisture,
            rainChance: effectiveRainChance ?? sensor.rainChance,
          },
        ];
      }
      return [];
    }

    const base = DEMO_CHART_SERIES[chartRange].map((pt) => ({ ...pt }));
    if (sensor && base.length > 0) {
      const last = base[base.length - 1];
      last.soilMoisture = sensor.soilMoisture;
      if (effectiveRainChance !== null) {
        last.rainChance = effectiveRainChance;
      }
    }
    return base;
  }, [chartRange, effectiveRainChance, sensor, settings.demoMode, telemetrySamples]);

  return {
    settings,
    sensor,
    sensorLoading,
    sensorError,
    weather,
    effectiveRainChance,
    esp32Connection,
    history,
    chartRange,
    setChartRange,
    chartData,
    autoPostponed,
    actionMessage,
    commandBusy,
    setActionMessage,
    changeMode,
    startPump,
    stopPump,
    updateSettings,
    testEsp32Connection,
    refreshEsp32,
    refreshWeather,
    clearHistory,
  };
}
