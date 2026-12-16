import React from 'react';
import { Sprout } from 'lucide-react';
import { getSoilCategory } from '../../utils/formatters';

interface SoilMoistureCardProps {
  moisture: number | null;
}

export const SoilMoistureCard: React.FC<SoilMoistureCardProps> = ({ moisture }) => {
  const hasValue = typeof moisture === 'number' && Number.isFinite(moisture);
  const clamped = hasValue ? Math.min(100, Math.max(0, Math.round(moisture))) : 0;
  const status = hasValue ? getSoilCategory(clamped) : null;

  const badgeStyle =
    status === 'Kering'
      ? 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60'
      : status === 'Sedang'
        ? 'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/60'
        : 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60';

  const barGradient =
    status === 'Kering'
      ? 'from-amber-400 via-emerald-500 to-teal-500'
      : status === 'Sedang'
        ? 'from-emerald-400 to-teal-500'
        : 'from-emerald-500 to-cyan-500';

  return (
    <div className="bg-gradient-to-br from-white via-white to-emerald-50/45 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/35 rounded-2xl border border-emerald-100/80 dark:border-emerald-900/50 shadow-card hover:shadow-card-hover transition-all p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-100/70 dark:from-emerald-950/80 dark:to-teal-900/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center ring-1 ring-emerald-200/60 dark:ring-emerald-800/50">
            <Sprout className="w-[18px] h-[18px]" />
          </div>
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Kelembapan Tanah
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <span className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          {hasValue ? `${clamped}%` : '—'}
        </span>
        {status && (
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badgeStyle}`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
            {status}
          </span>
        )}
      </div>

      <div className="mt-4">
        <div className="h-2.5 w-full rounded-full bg-emerald-950/5 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 bg-gradient-to-r ${barGradient}`}
            style={{ width: `${clamped}%` }}
          />
        </div>
        <div className="flex justify-between text-[11px] text-slate-400 dark:text-slate-500 mt-1.5 font-medium">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      </div>
    </div>
  );
};
