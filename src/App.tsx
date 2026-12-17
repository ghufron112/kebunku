import { lazy, Suspense, useState } from 'react';
import { Menu, Moon, Sun } from 'lucide-react';
import { PageRoute } from './types/irrigation';
import { useKebunkuSystem } from './hooks/useKebunkuSystem';
import { Sidebar } from './components/layout/Sidebar';
import { KebunkuLogo } from './components/common/KebunkuLogo';
import { LoadingCard } from './components/common/StateFeedback';
import { Dashboard } from './pages/Dashboard';

const Control = lazy(() => import('./pages/Control').then((m) => ({ default: m.Control })));
const History = lazy(() => import('./pages/History').then((m) => ({ default: m.History })));
const Settings = lazy(() => import('./pages/Settings').then((m) => ({ default: m.Settings })));

export function App() {
  const [activePage, setActivePage] = useState<PageRoute>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const system = useKebunkuSystem();
  const isDark = system.settings.theme === 'dark';

  const toggleTheme = () => {
    void system.updateSettings({ theme: isDark ? 'light' : 'dark' });
  };

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-[#F3FAF5] via-[#F7F9FC] to-[#EEF6FF] dark:from-[#09130F] dark:via-[#0B1118] dark:to-[#0A1422] text-slate-900 dark:text-slate-100 transition-colors duration-200">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        demoMode={system.settings.demoMode}
        esp32Connection={system.esp32Connection}
        theme={system.settings.theme}
        onToggleTheme={toggleTheme}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="lg:hidden bg-white/95 dark:bg-slate-900/95 border-b border-slate-100 dark:border-slate-800 px-4 py-3 flex items-center justify-between sticky top-0 z-30 backdrop-blur-sm">
          <div className="flex items-center gap-2.5">
            <KebunkuLogo className="w-8 h-8" />
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-none">
                Kebunku
              </div>
              <div className="text-[11px] text-emerald-600/80 dark:text-emerald-400/80 mt-0.5">
                Smart Irrigation
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto">
          {activePage === 'dashboard' && (
            <Dashboard
              settings={system.settings}
              sensor={system.sensor}
              sensorLoading={system.sensorLoading}
              sensorError={system.sensorError}
              weather={system.weather}
              esp32Connection={system.esp32Connection}
              chartData={system.chartData}
              chartRange={system.chartRange}
              autoPostponed={system.autoPostponed}
              actionMessage={system.actionMessage}
              commandBusy={system.commandBusy}
              onDismissMessage={() => system.setActionMessage(null)}
              onChartRangeChange={system.setChartRange}
              onModeChange={system.changeMode}
              onStartPump={system.startPump}
              onStopPump={system.stopPump}
              onRefreshEsp32={() => void system.refreshEsp32(true)}
              onRefreshWeather={() => void system.refreshWeather()}
              onToggleTheme={toggleTheme}
              onNavigate={setActivePage}
            />
          )}

          <Suspense fallback={<LoadingCard label="Memuat halaman..." />}>
            {activePage === 'control' && (
              <Control
                settings={system.settings}
                sensor={system.sensor}
                sensorLoading={system.sensorLoading}
                sensorError={system.sensorError}
                weather={system.weather}
                effectiveRainChance={system.effectiveRainChance}
                esp32Connection={system.esp32Connection}
                autoPostponed={system.autoPostponed}
                actionMessage={system.actionMessage}
                commandBusy={system.commandBusy}
                onDismissMessage={() => system.setActionMessage(null)}
                onModeChange={system.changeMode}
                onStartPump={system.startPump}
                onStopPump={system.stopPump}
                onRefreshEsp32={() => void system.refreshEsp32(true)}
                onNavigate={setActivePage}
              />
            )}

            {activePage === 'history' && (
              <History records={system.history} onClear={system.clearHistory} />
            )}

            {activePage === 'settings' && (
              <Settings
                settings={system.settings}
                esp32Connection={system.esp32Connection}
                onUpdateSettings={system.updateSettings}
                onModeChange={system.changeMode}
                onTestConnection={system.testEsp32Connection}
                onRefreshWeather={() => void system.refreshWeather()}
              />
            )}
          </Suspense>
        </main>
      </div>
    </div>
  );
}

export default App;
