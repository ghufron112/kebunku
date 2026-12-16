import React from 'react';
import { Timer } from 'lucide-react';

interface IrrigationDurationCardProps {
  fuzzyDuration: number | null;
  autoPostponed?: boolean;
}

export const IrrigationDurationCard: React.FC<IrrigationDurationCardProps> = ({
  fuzzyDuration,
  autoPostponed = false,
}) => {
  const hasValue = typeof fuzzyDuration === 'number' && Number.isFinite(fuzzyDuration);
  const seconds = hasValue ? Math.max(0, Math.round(fuzzyDuration)) : 0;

  return (
    <div className="bg-gradient-to-br from-white via-white to-orange-50/55 dark:from-slate-900 dark:via-slate-900 dark:to-orange-950/30 rounded-2xl border border-orange-100/80 dark:border-orange-900/45 shadow-card hover:shadow-card-hover transition-all p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-50 to-amber-100/70 dark:from-orange-950/80 dark:to-amber-900/50 text-orange-500 dark:text-orange-400 flex items-center justify-center ring-1 ring-orange-200/60 dark:ring-orange-800/50">
            <Timer className="w-[18px] h-[18px]" />
          </div>
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Durasi Penyiraman
          </span>
        </div>
      </div>

      <div className="mt-4">
        {!hasValue ? (
          <div className="text-2xl font-bold text-slate-400 dark:text-slate-600">—</div>
        ) : autoPostponed ? (
          <div className="text-base font-bold text-amber-700 dark:text-amber-300 leading-snug">
            Penyiraman otomatis ditunda
          </div>
        ) : seconds === 0 ? (
          <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400 leading-snug">
            Tidak Perlu Menyiram
          </div>
        ) : (
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              {seconds}
            </span>
            <span className="text-lg font-semibold text-orange-600 dark:text-orange-400">
              Detik
            </span>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-950/70 dark:to-amber-950/60 text-orange-700 dark:text-orange-300 border border-orange-200/70 dark:border-orange-800/60">
          <span className="w-1.5 h-1.5 rounded-full bg-orange-500 dark:bg-orange-400" />
          Fuzzy Mamdani
        </span>
        <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
          Maks. 60 detik
        </span>
      </div>
    </div>
  );
};
