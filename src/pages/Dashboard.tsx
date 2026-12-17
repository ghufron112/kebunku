import React from 'react';
import { CheckCircle2, Info, Moon, Sun } from 'lucide-react';
import {
  ChartPoint,
  ChartRange,
  Esp32ConnectionState,
  IrrigationMode,
  PageRoute,
  SensorSnapshot,
  SystemSettings,
  WeatherState,
} from '../types/irrigation';
import { HeroCard } from '../components/dashboard/HeroCard';
import { WeatherCard } from '../components/dashboard/WeatherCard';
import { SoilMoistureCard } from '../components/dashboard/SoilMoistureCard';
import { IrrigationDurationCard } from '../components/dashboard/IrrigationDurationCard';
import { PumpStatusCard } from '../components/dashboard/PumpStatusCard';
import { GardenChartCard } from '../components/dashboard/GardenChartCard';
import { QuickControlCard } from '../components/dashboard/QuickControlCard';
import {
  AutoPostponedBanner,
  Esp32OfflineBanner,
  LoadingCard,
} from '../components/common/StateFeedback';

interface DashboardProps {
  settings: SystemSettings;
  sensor: SensorSnapshot | null;
  sensorLoading: boolean;
  sensorError: string | null;
  weather: WeatherState;
  esp32Connection: Esp32ConnectionState;
  chartData: ChartPoint[];
  chartRange: ChartRange;
  autoPostponed: boolean;
  actionMessage: string | null;
  commandBusy: boolean;
  onDismissMessage: () => void;
  onChartRangeChange: (range: ChartRange) => void;
  onModeChange: (mode: IrrigationMode) => void;
  onStartPump: (seconds: number) => void;
  onStopPump: () => void;
  onRefreshEsp32: () => void;
  onRefreshWeather: () => void;
  onToggleTheme: () => void;
  onNavigate: (page: PageRoute) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  settings,
  sensor,
  sensorLoading,
  sensorError,
  weather,
  esp32Connection,
  chartData,
  chartRange,
  autoPostponed,
  actionMessage,
  commandBusy,
  onDismissMessage,
  onChartRangeChange,
  onModeChange,
  onStartPump,
  onStopPump,
  onRefreshEsp32,
  onRefreshWeather,
  onToggleTheme,
  onNavigate,
}) => {
  const isHardwareOffline = !settings.demoMode && !esp32Connection.connected;
  const isDark = settings.theme === 'dark';

  return (
    <div className="space-y-5">
      {/* Top Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Selamat Pagi, Petani Muda 👋
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Pantau kondisi kebun dan penyiraman dengan mudah.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {settings.demoMode && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/60 text-xs font-semibold text-amber-800 dark:text-amber-300">
              Demo Mode
            </span>
          )}
          <button
            type="button"
            onClick={() => onModeChange(settings.mode === 'auto' ? 'manual' : 'auto')}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-leaf-500/50 transition-colors"
            title="Klik untuk beralih Mode Auto / Manual"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                settings.mode === 'auto' ? 'bg-leaf-500' : 'bg-sky-500'
              }`}
            />
            <span>Mode: {settings.mode === 'auto' ? 'Auto' : 'Manual'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            title={isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>Terang</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-indigo-500" />
                <span>Gelap</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Status & Feedback Banners */}
      {isHardwareOffline && !sensorLoading && (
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

      {!isHardwareOffline && autoPostponed && (
        <AutoPostponedBanner
          reason={
            weather.error
              ? 'Data cuaca Open-Meteo tidak tersedia saat mode Auto aktif.'
              : 'Data sensor atau cuaca tidak valid.'
          }
        />
      )}

      {actionMessage && (
        <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-emerald-900 dark:text-emerald-200 font-medium">
            {actionMessage.includes('otomatis OFF') ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            )}
            <span>{actionMessage}</span>
          </div>
          <button
            type="button"
            onClick={onDismissMessage}
            className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:text-emerald-900 dark:hover:text-emerald-100"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Row 1: Hero Card + Weather Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <HeroCard
            onViewDetail={() => onNavigate('control')}
            isOffline={isHardwareOffline}
            autoPostponed={!isHardwareOffline && autoPostponed}
          />
        </div>
        <div className="lg:col-span-4">
          <WeatherCard weather={weather} onRefresh={onRefreshWeather} />
        </div>
      </div>

      {/* Row 2: 3 Primary Metric Cards */}
      {sensorLoading && !sensor ? (
        <LoadingCard label="Menghubungkan ke sensor ESP32..." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <SoilMoistureCard moisture={isHardwareOffline ? null : (sensor?.soilMoisture ?? null)} />
          <IrrigationDurationCard
            fuzzyDuration={isHardwareOffline ? null : (sensor?.fuzzyDuration ?? null)}
            autoPostponed={autoPostponed}
          />
          <PumpStatusCard
            status={sensor?.pumpStatus ?? null}
            remainingSeconds={sensor?.pumpRemainingSeconds ?? 0}
            isOffline={isHardwareOffline}
          />
        </div>
      )}

      {/* Row 3: Chart + Quick Control */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <GardenChartCard
            data={chartData}
            range={chartRange}
            isDark={isDark}
            onRangeChange={onChartRangeChange}
          />
        </div>
        <div className="lg:col-span-4">
          <QuickControlCard
            mode={settings.mode}
            pumpStatus={sensor?.pumpStatus ?? null}
            fuzzyDuration={sensor?.fuzzyDuration ?? 0}
            maxDuration={settings.maxDuration}
            autoPostponed={autoPostponed}
            disabled={isHardwareOffline}
            busy={commandBusy}
            onModeChange={onModeChange}
            onStartPump={onStartPump}
            onStopPump={onStopPump}
          />
        </div>
      </div>
    </div>
  );
};
