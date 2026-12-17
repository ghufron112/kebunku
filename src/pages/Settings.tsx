import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Cpu,
  Globe,
  Loader2,
  Moon,
  Save,
  ShieldCheck,
  Sun,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  ConnectionMode,
  Esp32ConnectionState,
  IrrigationMode,
  SystemSettings,
} from '../types/irrigation';
import { clampIrrigationDuration, MAX_PUMP_SECONDS } from '../utils/formatters';

interface SettingsProps {
  settings: SystemSettings;
  esp32Connection: Esp32ConnectionState;
  onUpdateSettings: (partial: Partial<SystemSettings>) => Promise<void>;
  onModeChange: (mode: IrrigationMode) => Promise<void>;
  onTestConnection: (override?: {
    mode?: ConnectionMode;
    esp32Url?: string;
    firebaseUrl?: string;
  }) => Promise<boolean>;
  onRefreshWeather: () => void;
}

export const Settings: React.FC<SettingsProps> = ({
  settings,
  esp32Connection,
  onUpdateSettings,
  onModeChange,
  onTestConnection,
  onRefreshWeather,
}) => {
  const [connMode, setConnMode] = useState<ConnectionMode>(settings.connectionMode);
  const [firebaseInput, setFirebaseInput] = useState(settings.firebaseDbUrl);
  const [urlInput, setUrlInput] = useState(settings.esp32BaseUrl);
  const [maxDurationInput, setMaxDurationInput] = useState(settings.maxDuration);
  const [latInput, setLatInput] = useState(String(settings.latitude));
  const [lonInput, setLonInput] = useState(String(settings.longitude));
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<'idle' | 'success' | 'failed'>('idle');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedLat = Number(latInput);
    const parsedLon = Number(lonInput);
    await onUpdateSettings({
      connectionMode: connMode,
      firebaseDbUrl: firebaseInput,
      esp32BaseUrl: urlInput,
      maxDuration: clampIrrigationDuration(maxDurationInput, MAX_PUMP_SECONDS),
      latitude: Number.isFinite(parsedLat) ? parsedLat : settings.latitude,
      longitude: Number.isFinite(parsedLon) ? parsedLon : settings.longitude,
    });
    setSavedFeedback('Pengaturan berhasil disimpan.');
    window.setTimeout(() => setSavedFeedback(null), 3000);
  };

  const handleTryConnect = async () => {
    setTestResult('idle');
    await onUpdateSettings({
      connectionMode: connMode,
      firebaseDbUrl: firebaseInput,
      esp32BaseUrl: urlInput,
    });
    const ok = await onTestConnection({
      mode: connMode,
      esp32Url: urlInput,
      firebaseUrl: firebaseInput,
    });
    setTestResult(ok ? 'success' : 'failed');
    if (ok && settings.demoMode) {
      await onUpdateSettings({
        connectionMode: connMode,
        firebaseDbUrl: firebaseInput,
        esp32BaseUrl: urlInput,
        demoMode: false,
      });
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Pengaturan Sistem
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Konfigurasi koneksi ESP32 (Cloud Firebase untuk HP/Vercel atau HTTP Lokal), keamanan
          pompa, dan tema tampilan.
        </p>
      </div>

      {/* ESP32 Connection Status Card */}
      <div className="bg-gradient-to-br from-white via-white to-emerald-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/30 rounded-2xl border border-emerald-100/80 dark:border-emerald-900/50 shadow-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                settings.demoMode
                  ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 ring-1 ring-amber-200/70 dark:ring-amber-800/60'
                  : esp32Connection.connected
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-200/70 dark:ring-emerald-800/60'
                    : 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 ring-1 ring-rose-200/70 dark:ring-rose-800/60'
              }`}
            >
              {settings.demoMode ? (
                <Cpu className="w-5 h-5" />
              ) : esp32Connection.connected ? (
                connMode === 'cloud' ? (
                  <Cloud className="w-5 h-5" />
                ) : (
                  <Wifi className="w-5 h-5" />
                )
              ) : (
                <WifiOff className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Status Koneksi ESP32 ({connMode === 'cloud' ? 'Cloud Firebase' : 'HTTP Lokal'})
              </div>
              <div className="flex items-center gap-2 mt-1">
                {settings.demoMode ? (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 ring-4 ring-amber-100 dark:ring-amber-950" />
                    <span className="text-base font-bold text-slate-900 dark:text-white">
                      Demo Mode Aktif (Simulasi)
                    </span>
                  </>
                ) : esp32Connection.connected ? (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-100 dark:ring-emerald-950" />
                    <span className="text-base font-bold text-emerald-700 dark:text-emerald-400">
                      Online
                    </span>
                  </>
                ) : (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 ring-4 ring-rose-100 dark:ring-rose-950" />
                    <span className="text-base font-bold text-rose-600 dark:text-rose-400">
                      ESP32 Offline
                    </span>
                  </>
                )}
              </div>
              {testResult === 'success' && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-1">
                  Berhasil terhubung ke ESP32. Mode Live aktif.
                </p>
              )}
              {testResult === 'failed' && (
                <p className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-1">
                  {esp32Connection.error ||
                    `Tidak merespons di ${connMode === 'cloud' ? firebaseInput || '(URL Firebase kosong)' : urlInput}.`}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={esp32Connection.checking}
            onClick={handleTryConnect}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-sm font-semibold shadow-sm transition-all disabled:opacity-60 self-start sm:self-auto"
          >
            {esp32Connection.checking ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : connMode === 'cloud' ? (
              <Cloud className="w-4 h-4" />
            ) : (
              <Wifi className="w-4 h-4" />
            )}
            <span>Coba Hubungkan</span>
          </button>
        </div>
      </div>

      {/* Main Settings Form */}
      <form
        onSubmit={handleSave}
        className="bg-white/95 dark:bg-slate-900/90 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-card p-6 space-y-6"
      >
        {/* Connection Mode Selector (Cloud Firebase vs Local HTTP) */}
        <div className="space-y-3 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Jalur Koneksi ESP32
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Pilih <strong>Cloud Firebase</strong> agar bisa dibuka dan dikontrol dari HP via
              Vercel (HTTPS) dari mana saja, atau <strong>HTTP Lokal</strong> saat pakai localhost.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setConnMode('cloud')}
              className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                connMode === 'cloud'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Cloud className="w-4 h-4" />
              Cloud Firebase (Vercel & HP)
            </button>
            <button
              type="button"
              onClick={() => setConnMode('local')}
              className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                connMode === 'local'
                  ? 'bg-gradient-to-r from-sky-500 to-blue-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Wifi className="w-4 h-4" />
              HTTP Lokal (Wi-Fi)
            </button>
          </div>

          {connMode === 'cloud' ? (
            <div className="space-y-2 pt-2">
              <label
                htmlFor="firebase-url"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                URL Firebase Realtime Database
              </label>
              <input
                id="firebase-url"
                type="url"
                value={firebaseInput}
                onChange={(e) => setFirebaseInput(e.target.value)}
                placeholder="https://kebunku-iot-default-rtdb.asia-southeast1.firebasedatabase.app"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
              />
              <p className="text-xs text-slate-400 dark:text-slate-500">
                Salin URL Realtime Database dari Firebase Console (pastikan sama dengan{' '}
                <code className="font-mono">FIREBASE_DB_URL</code> di kode ESP32).
              </p>
            </div>
          ) : (
            <div className="space-y-2 pt-2">
              <label
                htmlFor="esp32-url"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                URL ESP32 (
                <code className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  ESP32_BASE_URL
                </code>
                )
              </label>
              <input
                id="esp32-url"
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="http://192.168.43.225"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
              />
              <p className="text-xs text-slate-400 dark:text-slate-500">
                Alamat HTTP lokal ESP32 pada jaringan Wi-Fi yang sama.
              </p>
            </div>
          )}
        </div>

        {/* Theme Appearance Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Tema Tampilan</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Pilih tampilan Terang atau Mode Gelap yang nyaman di mata.
            </p>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 self-start">
            <button
              type="button"
              onClick={() => void onUpdateSettings({ theme: 'light' })}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                settings.theme === 'light'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Sun className="w-3.5 h-3.5 text-amber-500" />
              Terang
            </button>
            <button
              type="button"
              onClick={() => void onUpdateSettings({ theme: 'dark' })}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                settings.theme === 'dark'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Moon className="w-3.5 h-3.5 text-indigo-400" />
              Gelap
            </button>
          </div>
        </div>

        {/* Demo Mode Switch */}
        <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Demo Mode</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Gunakan data simulasi saat hardware ESP32 belum terhubung. Matikan untuk membaca data
              ESP32 asli.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.demoMode}
            onClick={() => void onUpdateSettings({ demoMode: !settings.demoMode })}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
              settings.demoMode ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                settings.demoMode ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Mode & Max Duration */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
              Mode Operasi
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => void onModeChange('auto')}
                className={`py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                  settings.mode === 'auto'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Auto
              </button>
              <button
                type="button"
                onClick={() => void onModeChange('manual')}
                className={`py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                  settings.mode === 'manual'
                    ? 'bg-gradient-to-r from-sky-500 to-blue-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Manual
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="max-duration"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Durasi Maksimum Penyiraman (detik)
            </label>
            <div className="flex items-center gap-3">
              <input
                id="max-duration"
                type="number"
                min={5}
                max={MAX_PUMP_SECONDS}
                value={maxDurationInput}
                onChange={(e) =>
                  setMaxDurationInput(
                    clampIrrigationDuration(Number(e.target.value), MAX_PUMP_SECONDS)
                  )
                }
                className="w-28 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
              />
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Maks. 60 detik
              </span>
            </div>
          </div>
        </div>

        {/* Open-Meteo Weather Configuration */}
        <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-sky-50 dark:bg-sky-950/70 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Cuaca Live Open-Meteo saat Demo Mode
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Saat aktif (atau saat Demo Mode OFF), suhu dan peluang hujan diambil langsung dari
                  API Open-Meteo.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.useLiveWeatherInDemo}
              onClick={() =>
                void onUpdateSettings({
                  useLiveWeatherInDemo: !settings.useLiveWeatherInDemo,
                })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                settings.useLiveWeatherInDemo ? 'bg-sky-500' : 'bg-slate-200 dark:bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                  settings.useLiveWeatherInDemo ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="lat"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                Latitude (Open-Meteo)
              </label>
              <input
                id="lat"
                type="text"
                value={latInput}
                onChange={(e) => setLatInput(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-500"
              />
            </div>
            <div>
              <label
                htmlFor="lon"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                Longitude (Open-Meteo)
              </label>
              <input
                id="lon"
                type="text"
                value={lonInput}
                onChange={(e) => setLonInput(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-500"
              />
            </div>
          </div>
        </div>

        {/* Save Actions */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {savedFeedback && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                {savedFeedback}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onRefreshWeather}
              className="px-4 py-2.5 rounded-xl border border-sky-200 dark:border-sky-800/70 bg-sky-50/60 dark:bg-sky-950/50 text-xs sm:text-sm font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-100/70 dark:hover:bg-sky-900/50 transition-colors"
            >
              Uji Open-Meteo
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all"
            >
              <Save className="w-4 h-4" />
              Simpan Pengaturan
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
