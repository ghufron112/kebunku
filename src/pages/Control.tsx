import React, { useState } from 'react';
import {
  ArrowRight,
  CloudRain,
  Cpu,
  Droplets,
  Loader2,
  Play,
  Power,
  ShieldCheck,
  Sprout,
  Square,
  Thermometer,
  Timer,
  Wind,
} from 'lucide-react';
import {
  Esp32ConnectionState,
  IrrigationMode,
  PageRoute,
  SensorSnapshot,
  SystemSettings,
  WeatherState,
} from '../types/irrigation';
import {
  clampIrrigationDuration,
  getRainCategory,
  getSoilCategory,
} from '../utils/formatters';
import { findMatchingFuzzyRule, FUZZY_MAMDANI_RULES } from '../utils/fuzzyReference';
import {
  AutoPostponedBanner,
  Esp32OfflineBanner,
  LoadingCard,
} from '../components/common/StateFeedback';

interface ControlProps {
  settings: SystemSettings;
  sensor: SensorSnapshot | null;
  sensorLoading: boolean;
  sensorError: string | null;
  weather: WeatherState;
  effectiveRainChance: number | null;
  esp32Connection: Esp32ConnectionState;
  autoPostponed: boolean;
  actionMessage: string | null;
  commandBusy: boolean;
  onDismissMessage: () => void;
  onModeChange: (mode: IrrigationMode) => void;
  onStartPump: (seconds: number) => void;
  onStopPump: () => void;
  onRefreshEsp32: () => void;
  onNavigate: (page: PageRoute) => void;
}

const MANUAL_DURATIONS = [10, 20, 30, 60];

export const Control: React.FC<ControlProps> = ({
  settings,
  sensor,
  sensorLoading,
  sensorError,
  weather,
  effectiveRainChance,
  esp32Connection,
  autoPostponed,
  actionMessage,
  commandBusy,
  onDismissMessage,
  onModeChange,
  onStartPump,
  onStopPump,
  onRefreshEsp32,
  onNavigate,
}) => {
  const [selectedDuration, setSelectedDuration] = useState<number>(20);
  const isOffline = !settings.demoMode && !esp32Connection.connected;
  const isWatering = sensor?.pumpStatus === 'watering';

  const rainChanceValue = effectiveRainChance ?? sensor?.rainChance ?? null;
  const soilValue = !isOffline && sensor ? sensor.soilMoisture : null;
  const activeRule =
    soilValue !== null && rainChanceValue !== null
      ? findMatchingFuzzyRule(soilValue, rainChanceValue)
      : null;

  const safeManualDuration = clampIrrigationDuration(selectedDuration, settings.maxDuration);

  const pumpLabel = isOffline
    ? 'Mati'
    : sensor?.pumpStatus === 'watering'
      ? 'Menyiram'
      : sensor?.pumpStatus === 'off'
        ? 'Mati'
        : 'Siap';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Kontrol & Monitoring Sistem
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Detail sensor, keputusan Fuzzy Mamdani ESP32, dan kontrol pompa air.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm self-start">
          <button
            type="button"
            disabled={isOffline}
            onClick={() => onModeChange('auto')}
            className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              settings.mode === 'auto'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Auto
          </button>
          <button
            type="button"
            disabled={isOffline}
            onClick={() => onModeChange('manual')}
            className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              settings.mode === 'manual'
                ? 'bg-gradient-to-r from-sky-500 to-blue-500 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Manual
          </button>
        </div>
      </div>

      {isOffline && !sensorLoading && (
        <Esp32OfflineBanner
          esp32Url={
            settings.connectionMode === 'cloud'
              ? settings.firebaseDbUrl || 'Cloud Firebase (belum diisi)'
              : settings.esp32BaseUrl
          }
          errorMessage={sensorError}
          onRetry={onRefreshEsp32}
          onOpenSettings={() => onNavigate('settings')}
        />
      )}

      {!isOffline && autoPostponed && (
        <AutoPostponedBanner
          reason={
            weather.error
              ? 'Data cuaca Open-Meteo tidak tersedia.'
              : 'Sensor tanah atau peluang hujan tidak valid.'
          }
        />
      )}

      {actionMessage && (
        <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
          <span className="text-sm text-emerald-900 dark:text-emerald-200 font-medium">
            {actionMessage}
          </span>
          <button
            type="button"
            onClick={onDismissMessage}
            className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:text-emerald-900 dark:hover:text-emerald-100"
          >
            Tutup
          </button>
        </div>
      )}

      {sensorLoading && !sensor ? (
        <LoadingCard label="Mengambil status lengkap dari ESP32..." />
      ) : (
        <>
          {/* 6 Sensor & Output Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-gradient-to-br from-white to-emerald-50/50 dark:from-slate-900 dark:to-emerald-950/35 rounded-2xl border border-emerald-100/80 dark:border-emerald-900/50 shadow-card p-5">
              <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-200 text-xs font-semibold">
                <div className="w-7 h-7 rounded-lg bg-emerald-100/70 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Sprout className="w-4 h-4" />
                </div>
                <span>Kelembapan Tanah</span>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-slate-900 dark:text-white">
                  {soilValue !== null ? `${soilValue}%` : '—'}
                </span>
                {soilValue !== null && (
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100/80 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300">
                    {getSoilCategory(soilValue)}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">
                Input utama Fuzzy (0–100%)
              </p>
            </div>

            <div className="bg-gradient-to-br from-white to-amber-50/45 dark:from-slate-900 dark:to-amber-950/30 rounded-2xl border border-amber-100/80 dark:border-amber-900/45 shadow-card p-5">
              <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-200 text-xs font-semibold">
                <div className="w-7 h-7 rounded-lg bg-amber-100/70 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Thermometer className="w-4 h-4" />
                </div>
                <span>Suhu Udara (DHT22)</span>
              </div>
              <div className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
                {!isOffline && sensor ? `${sensor.temperature}°C` : '—'}
              </div>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">
                Monitoring lingkungan kebun
              </p>
            </div>

            <div className="bg-gradient-to-br from-white to-cyan-50/50 dark:from-slate-900 dark:to-cyan-950/35 rounded-2xl border border-cyan-100/80 dark:border-cyan-900/50 shadow-card p-5">
              <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-200 text-xs font-semibold">
                <div className="w-7 h-7 rounded-lg bg-cyan-100/70 dark:bg-cyan-950/80 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                  <Wind className="w-4 h-4" />
                </div>
                <span>Kelembapan Udara (DHT22)</span>
              </div>
              <div className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
                {!isOffline && sensor ? `${sensor.airHumidity}%` : '—'}
              </div>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">
                Hanya monitoring, bukan input Fuzzy
              </p>
            </div>

            <div className="bg-gradient-to-br from-white to-sky-50/60 dark:from-slate-900 dark:to-sky-950/35 rounded-2xl border border-sky-100/80 dark:border-sky-900/50 shadow-card p-5">
              <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-200 text-xs font-semibold">
                <div className="w-7 h-7 rounded-lg bg-sky-100/80 dark:bg-sky-950/80 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                  <CloudRain className="w-4 h-4" />
                </div>
                <span>Peluang Hujan</span>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-slate-900 dark:text-white">
                  {rainChanceValue !== null ? `${rainChanceValue}%` : '—'}
                </span>
                {rainChanceValue !== null && (
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300">
                    {getRainCategory(rainChanceValue)}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">
                {weather.error ? weather.error : 'Prioritas dari Open-Meteo'}
              </p>
            </div>

            <div className="bg-gradient-to-br from-white to-orange-50/55 dark:from-slate-900 dark:to-orange-950/30 rounded-2xl border border-orange-100/80 dark:border-orange-900/45 shadow-card p-5">
              <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-200 text-xs font-semibold">
                <div className="w-7 h-7 rounded-lg bg-orange-100/70 dark:bg-orange-950/80 text-orange-600 dark:text-orange-400 flex items-center justify-center">
                  <Timer className="w-4 h-4" />
                </div>
                <span>Hasil Fuzzy & Durasi</span>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-bold text-slate-900 dark:text-white">
                  {isOffline || !sensor
                    ? '—'
                    : sensor.fuzzyDuration === 0
                      ? '0 Detik'
                      : `${sensor.fuzzyDuration} Detik`}
                </span>
                {activeRule && (
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950/70 text-orange-700 dark:text-orange-300">
                    {activeRule.output}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">
                {!isOffline && sensor?.fuzzyDuration === 0
                  ? 'Tidak Perlu Menyiram'
                  : 'Centroid Defuzzification (ESP32)'}
              </p>
            </div>

            <div className="bg-gradient-to-br from-white to-teal-50/50 dark:from-slate-900 dark:to-teal-950/35 rounded-2xl border border-teal-100/80 dark:border-teal-900/50 shadow-card p-5">
              <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-200 text-xs font-semibold">
                <div className="w-7 h-7 rounded-lg bg-teal-100/70 dark:bg-teal-950/80 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                  <Power className="w-4 h-4" />
                </div>
                <span>Status Pompa</span>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      isWatering
                        ? 'bg-sky-500 ring-4 ring-sky-100 dark:ring-sky-950 animate-pulse'
                        : pumpLabel === 'Siap'
                          ? 'bg-emerald-500 ring-4 ring-emerald-100 dark:ring-emerald-950'
                          : 'bg-slate-400 dark:bg-slate-600 ring-4 ring-slate-100 dark:ring-slate-800'
                    }`}
                  />
                  <span className="text-2xl font-bold text-slate-900 dark:text-white">
                    {pumpLabel}
                  </span>
                </div>
                {isWatering && sensor && (
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-200">
                    {sensor.pumpRemainingSeconds} detik tersisa
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">
                Mode aktif: {settings.mode === 'auto' ? 'Auto' : 'Manual'}
              </p>
            </div>
          </div>

          {/* Control Panel + Fuzzy Mamdani Pipeline */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Pump Action Card */}
            <div className="lg:col-span-5 bg-white/95 dark:bg-slate-900/90 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-card p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {settings.mode === 'auto' ? 'Kontrol Mode Auto' : 'Kontrol Pompa Manual'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {settings.mode === 'auto'
                    ? 'ESP32 memproses Kelembapan Tanah + Peluang Hujan dengan Fuzzy Mamdani secara otomatis.'
                    : 'Pilih durasi penyiraman manual. Pompa akan otomatis OFF saat timer berakhir.'}
                </p>

                {settings.mode === 'auto' ? (
                  <div className="mt-5 p-4 rounded-xl bg-gradient-to-br from-emerald-50/70 via-slate-50 to-orange-50/60 dark:from-emerald-950/40 dark:via-slate-800/70 dark:to-orange-950/30 border border-emerald-100/80 dark:border-slate-700/70 space-y-3">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                      <span>Kelembapan Tanah + Peluang Hujan</span>
                      <ArrowRight className="w-4 h-4 text-emerald-500" />
                    </div>
                    <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1.5 text-orange-600 dark:text-orange-400 font-semibold">
                        <Cpu className="w-3.5 h-3.5" />
                        Fuzzy Mamdani di ESP32
                      </span>
                      <ArrowRight className="w-4 h-4 text-orange-400" />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 dark:text-slate-300 font-medium">
                        Relay → Pompa Air 12V
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {sensor && sensor.fuzzyDuration > 0
                          ? `${sensor.fuzzyDuration} detik`
                          : 'Tidak Perlu Menyiram'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 space-y-3">
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Pilihan Durasi Penyiraman
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {MANUAL_DURATIONS.map((sec) => {
                        const overLimit = sec > settings.maxDuration;
                        const active = selectedDuration === sec;
                        return (
                          <button
                            key={sec}
                            type="button"
                            disabled={isOffline || isWatering || overLimit}
                            onClick={() => setSelectedDuration(sec)}
                            className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all ${
                              active
                                ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-500 text-emerald-700 dark:text-emerald-300 shadow-sm'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-300 dark:hover:border-emerald-700'
                            } disabled:opacity-40 disabled:cursor-not-allowed`}
                          >
                            {sec} detik
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6 space-y-3">
                {settings.mode === 'manual' ? (
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      disabled={isOffline || commandBusy || isWatering || safeManualDuration <= 0}
                      onClick={() => onStartPump(safeManualDuration)}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-sm font-semibold shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {commandBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Play className="w-4 h-4 fill-current" />
                      )}
                      {commandBusy ? 'Mengirim...' : 'Nyalakan Pompa'}
                    </button>
                    <button
                      type="button"
                      disabled={isOffline || commandBusy || !isWatering}
                      onClick={onStopPump}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60 text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Square className="w-4 h-4 fill-current" />
                      Matikan Pompa
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      disabled={
                        isOffline ||
                        isWatering ||
                        autoPostponed ||
                        !sensor ||
                        sensor.fuzzyDuration <= 0
                      }
                      onClick={() => onStartPump(sensor?.fuzzyDuration ?? 0)}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-sm font-semibold shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Droplets className="w-4 h-4" />
                      Jalankan Siklus Fuzzy ({sensor?.fuzzyDuration ?? 0}s)
                    </button>
                    {isWatering && (
                      <button
                        type="button"
                        onClick={onStopPump}
                        className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-sm font-semibold transition-colors"
                      >
                        <Square className="w-4 h-4 fill-current" />
                        Hentikan
                      </button>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>
                    Batas keamanan: Maks. {settings.maxDuration} detik (maksimal 60 detik), pompa
                    otomatis OFF.
                  </span>
                </div>
              </div>
            </div>

            {/* 9 Fuzzy Mamdani Rules Reference */}
            <div className="lg:col-span-7 bg-white/95 dark:bg-slate-900/90 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-card p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    9 Aturan Fuzzy Mamdani (ESP32)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Fuzzification → Rule Evaluation → Aggregation → Defuzzification (Centroid)
                  </p>
                </div>
                <span className="self-start sm:self-auto px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 border border-orange-200/70 dark:border-orange-800/60">
                  Output 0–60 detik
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 dark:text-slate-500 text-xs">
                      <th className="py-2 pr-3 font-semibold">#</th>
                      <th className="py-2 pr-3 font-semibold">Kelembapan Tanah</th>
                      <th className="py-2 pr-3 font-semibold">Peluang Hujan</th>
                      <th className="py-2 font-semibold">Durasi Penyiraman</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-slate-800/60">
                    {FUZZY_MAMDANI_RULES.map((rule) => {
                      const isMatch = activeRule?.id === rule.id;
                      return (
                        <tr
                          key={rule.id}
                          className={
                            isMatch
                              ? 'bg-gradient-to-r from-emerald-50 to-teal-50/60 dark:from-emerald-950/60 dark:to-teal-950/40 font-semibold text-emerald-900 dark:text-emerald-200'
                              : 'text-slate-600 dark:text-slate-300'
                          }
                        >
                          <td className="py-2.5 pr-3 text-xs text-slate-400 dark:text-slate-500">
                            {rule.id}
                          </td>
                          <td className="py-2.5 pr-3">{rule.soil}</td>
                          <td className="py-2.5 pr-3">{rule.rain}</td>
                          <td className="py-2.5">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                rule.output === 'Lama'
                                  ? 'bg-orange-100/80 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300'
                                  : rule.output === 'Sedang'
                                    ? 'bg-amber-100/80 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300'
                                    : rule.output === 'Singkat'
                                      ? 'bg-sky-100/80 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300'
                                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              }`}
                            >
                              {rule.output}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
