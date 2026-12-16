import React from 'react';
import { AlertTriangle, Loader2, RefreshCw, WifiOff } from 'lucide-react';

interface LoadingCardProps {
  label?: string;
}

export const LoadingCard: React.FC<LoadingCardProps> = ({
  label = 'Memuat data kebun...',
}) => (
  <div className="bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-card p-6 flex items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
    <Loader2 className="w-5 h-5 animate-spin text-leaf-600 dark:text-emerald-400" />
    <span className="text-sm font-medium">{label}</span>
  </div>
);

interface OfflineBannerProps {
  esp32Url: string;
  errorMessage?: string | null;
  onRetry?: () => void;
  onOpenSettings?: () => void;
}

export const Esp32OfflineBanner: React.FC<OfflineBannerProps> = ({
  esp32Url,
  errorMessage,
  onRetry,
  onOpenSettings,
}) => (
  <div className="bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/70 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
    <div className="flex items-start gap-3.5">
      <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
        <WifiOff className="w-5 h-5" />
      </div>
      <div>
        <div className="flex items-center gap-2">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-rose-500" />
          <h3 className="text-sm font-semibold text-rose-900 dark:text-rose-200">
            ESP32 Offline
          </h3>
        </div>
        <p className="text-xs sm:text-sm text-rose-700 dark:text-rose-300/90 mt-0.5">
          Tidak dapat terhubung ke perangkat di <code className="font-mono">{esp32Url}</code>.
          {errorMessage ? ` (${errorMessage})` : ''}
        </p>
      </div>
    </div>
    <div className="flex items-center gap-2 shrink-0">
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100/60 dark:hover:bg-rose-900/40 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Coba Lagi
        </button>
      )}
      {onOpenSettings && (
        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex items-center px-3.5 py-2 rounded-xl bg-rose-600 text-xs font-semibold text-white hover:bg-rose-700 transition-colors"
        >
          Pengaturan
        </button>
      )}
    </div>
  </div>
);

interface AutoPostponedBannerProps {
  reason?: string;
}

export const AutoPostponedBanner: React.FC<AutoPostponedBannerProps> = ({ reason }) => (
  <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-4 flex items-center gap-3">
    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
    <div className="text-sm text-amber-900 dark:text-amber-200">
      <span className="font-semibold">Penyiraman otomatis ditunda.</span>{' '}
      <span className="text-amber-700 dark:text-amber-300/90">
        {reason ?? 'Data sensor tanah atau cuaca belum valid.'}
      </span>
    </div>
  </div>
);
