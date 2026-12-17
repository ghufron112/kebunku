import React from 'react';
import { ArrowRight, Loader2, Play, Sliders, Square } from 'lucide-react';
import { IrrigationMode, PumpStatus } from '../../types/irrigation';

interface QuickControlCardProps {
  mode: IrrigationMode;
  pumpStatus: PumpStatus | null;
  fuzzyDuration: number;
  autoPostponed: boolean;
  disabled?: boolean;
  busy?: boolean;
  onModeChange: (mode: IrrigationMode) => void;
  onStartPump: (seconds?: number) => void;
  onStopPump: () => void;
}

export const QuickControlCard: React.FC<QuickControlCardProps> = ({
  mode,
  pumpStatus,
  fuzzyDuration,
  autoPostponed,
  disabled = false,
  busy = false,
  onModeChange,
  onStartPump,
  onStopPump,
}) => {
  const isWatering = pumpStatus === 'watering';

  return (
    <div className="bg-white/95 dark:bg-slate-900/90 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-card p-5 sm:p-6 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Sliders className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Kontrol Pompa</h3>
          </div>

          <div className="inline-flex p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onModeChange('auto')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                mode === 'auto'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Auto
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onModeChange('manual')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                mode === 'manual'
                  ? 'bg-gradient-to-r from-sky-500 to-blue-500 text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Manual
            </button>
          </div>
        </div>

        {mode === 'auto' ? (
          <div className="mt-4 space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              ESP32 menentukan durasi penyiraman otomatis dari kelembapan tanah dan peluang hujan.
            </p>
            <div className="p-3.5 rounded-xl bg-gradient-to-br from-emerald-50/70 via-slate-50 to-orange-50/60 dark:from-emerald-950/40 dark:via-slate-800/70 dark:to-orange-950/30 border border-emerald-100/70 dark:border-slate-700/70 space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300 font-medium">
                <span>Tanah + Peluang Hujan</span>
                <ArrowRight className="w-3.5 h-3.5 text-emerald-500" />
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-orange-600 dark:text-orange-400">
                  Fuzzy Mamdani (ESP32)
                </span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {fuzzyDuration > 0 ? `${fuzzyDuration} detik` : 'Tidak Perlu Menyiram'}
                </span>
              </div>
            </div>
            {autoPostponed && (
              <p className="text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 rounded-xl px-3 py-2">
                Penyiraman otomatis ditunda.
              </p>
            )}
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Kontrol pompa secara manual sesuai kebutuhan. Pompa akan tetap menyala hingga Anda
              menekan tombol <strong>Matikan Pompa</strong>.
            </p>
          </div>
        )}
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2.5">
        {mode === 'manual' ? (
          <>
            <button
              type="button"
              disabled={disabled || busy || isWatering}
              onClick={() => onStartPump()}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {busy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
              {busy ? 'Mengirim...' : 'Nyalakan Pompa'}
            </button>
            <button
              type="button"
              disabled={disabled || busy || !isWatering}
              onClick={onStopPump}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60 text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Matikan Pompa
            </button>
          </>
        ) : (
          <div className="w-full flex items-center justify-between gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Mode saat ini:
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60">
              Otomatis
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
