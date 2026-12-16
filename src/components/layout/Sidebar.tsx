import React from 'react';
import {
  History,
  LayoutDashboard,
  Moon,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { Esp32ConnectionState, PageRoute, ThemeMode } from '../../types/irrigation';
import { KebunkuLogo } from '../common/KebunkuLogo';

interface SidebarProps {
  activePage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  demoMode: boolean;
  esp32Connection: Esp32ConnectionState;
  theme: ThemeMode;
  onToggleTheme: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const MENU_ITEMS: {
  id: PageRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'control', label: 'Kontrol', icon: SlidersHorizontal },
  { id: 'history', label: 'Riwayat', icon: History },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onNavigate,
  demoMode,
  esp32Connection,
  theme,
  onToggleTheme,
  mobileOpen,
  onCloseMobile,
}) => {
  const handleSelect = (page: PageRoute) => {
    onNavigate(page);
    onCloseMobile();
  };

  const isHardwareOnline = !demoMode && esp32Connection.connected;
  const isDark = theme === 'dark';

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-r border-emerald-100/80 dark:border-slate-800/90 w-60 select-none transition-colors">
      {/* Brand Header */}
      <div className="px-5 pt-6 pb-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <KebunkuLogo className="w-10 h-10 shrink-0 shadow-sm rounded-xl" />
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-none">
              Kebunku
            </h1>
            <p className="text-xs font-medium text-emerald-600/80 dark:text-emerald-400/90 mt-1">
              Smart Irrigation
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Tutup menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-2 space-y-1.5">
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all relative ${
                isActive
                  ? 'bg-gradient-to-r from-emerald-50 to-teal-50/70 dark:from-emerald-950/70 dark:to-teal-950/40 text-emerald-700 dark:text-emerald-300 font-semibold shadow-sm shadow-emerald-900/5'
                  : 'text-slate-500 dark:text-slate-400 font-medium hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {isActive && (
                <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-emerald-500 to-teal-500" />
              )}
              <Icon
                className={`w-[18px] h-[18px] ${
                  isActive
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Theme, Promo & Connection Status */}
      <div className="px-4 py-4 space-y-3">
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50/60 to-sky-50/60 dark:from-emerald-950/50 dark:via-slate-900 dark:to-sky-950/40 border border-emerald-100/80 dark:border-emerald-900/50">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Irigasi Semangka</span>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
            Fuzzy Mamdani aktif menjaga kelembapan ideal kebun Anda.
          </p>
        </div>

        {/* Theme Switcher */}
        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-700/80 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
        >
          <span className="flex items-center gap-2">
            {isDark ? (
              <Moon className="w-3.5 h-3.5 text-indigo-400" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-amber-500" />
            )}
            <span>{isDark ? 'Mode Gelap' : 'Mode Terang'}</span>
          </span>
          <span className="text-[11px] font-medium text-slate-400 dark:text-slate-400">
            Ubah
          </span>
        </button>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
          {demoMode && (
            <div className="px-3 py-1.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                Demo Mode
              </span>
              <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                Simulasi
              </span>
            </div>
          )}

          <div className="flex items-center justify-between px-1.5 py-1">
            {demoMode ? (
              <>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-100 dark:ring-emerald-950" />
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Online (Demo)
                  </span>
                </div>
                <Wifi className="w-4 h-4 text-emerald-500" />
              </>
            ) : isHardwareOnline ? (
              <>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-100 dark:ring-emerald-950" />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Online
                  </span>
                </div>
                <Wifi className="w-4 h-4 text-emerald-500" />
              </>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 ring-4 ring-rose-100 dark:ring-rose-950" />
                  <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                    ESP32 Offline
                  </span>
                </div>
                <WifiOff className="w-4 h-4 text-rose-500" />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full shadow-xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
