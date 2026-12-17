import React from 'react';
import { Power } from 'lucide-react';
import { PumpStatus } from '../../types/irrigation';

interface PumpStatusCardProps {
  status: PumpStatus | null;
  remainingSeconds: number;
  isOffline?: boolean;
}

export const PumpStatusCard: React.FC<PumpStatusCardProps> = ({
  status,
  remainingSeconds,
  isOffline = false,
}) => {
  const effectiveStatus = isOffline || !status ? 'off' : status;

  const statusConfig = {
    ready: {
      cardBg:
        'bg-gradient-to-br from-white via-white to-teal-50/45 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/35 border-teal-100/80 dark:border-teal-900/50',
      iconBg:
        'bg-gradient-to-br from-emerald-50 to-teal-100/70 dark:from-emerald-950/80 dark:to-teal-900/60 text-emerald-600 dark:text-emerald-400 ring-emerald-200/60 dark:ring-emerald-800/50',
      dot: 'bg-emerald-500 ring-4 ring-emerald-100 dark:ring-emerald-950',
      label: 'Siap',
      textColor: 'text-slate-900 dark:text-white',
      subtext: 'Pompa dalam kondisi standby',
    },
    watering: {
      cardBg:
        'bg-gradient-to-br from-white via-sky-50/40 to-cyan-50/70 dark:from-slate-900 dark:via-sky-950/40 dark:to-cyan-950/50 border-sky-200 dark:border-sky-700/60',
      iconBg:
        'bg-gradient-to-br from-sky-100 to-cyan-100 dark:from-sky-900/70 dark:to-cyan-900/60 text-sky-600 dark:text-sky-300 ring-sky-200/80 dark:ring-sky-700/60',
      dot: 'bg-sky-500 ring-4 ring-sky-100 dark:ring-sky-950 animate-pulse',
      label: 'Menyiram',
      textColor: 'text-sky-700 dark:text-sky-300',
      subtext:
        remainingSeconds > 0
          ? `${remainingSeconds} detik tersisa`
          : 'Menyiram bebas (Mode Manual)',
    },
    off: {
      cardBg: 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800',
      iconBg:
        'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 ring-slate-200/70 dark:ring-slate-700',
      dot: 'bg-slate-400 dark:bg-slate-600 ring-4 ring-slate-100 dark:ring-slate-800',
      label: 'Mati',
      textColor: 'text-slate-600 dark:text-slate-300',
      subtext: isOffline ? 'Menunggu koneksi ESP32' : 'Pompa dinonaktifkan',
    },
  }[effectiveStatus];

  return (
    <div
      className={`rounded-2xl border shadow-card hover:shadow-card-hover transition-all p-5 flex flex-col justify-between ${statusConfig.cardBg}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center ring-1 ${statusConfig.iconBg}`}
          >
            <Power className="w-[18px] h-[18px]" />
          </div>
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Status Pompa
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${statusConfig.dot}`} />
        <span className={`text-2xl font-bold tracking-tight ${statusConfig.textColor}`}>
          {statusConfig.label}
        </span>
      </div>

      <div className="mt-4">
        {effectiveStatus === 'watering' ? (
          <div className="px-3 py-1.5 rounded-xl bg-sky-100/80 dark:bg-sky-950/70 border border-sky-200 dark:border-sky-800 text-xs font-semibold text-sky-800 dark:text-sky-200 inline-flex items-center gap-1.5">
            {statusConfig.subtext}
          </div>
        ) : (
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {statusConfig.subtext}
          </p>
        )}
      </div>
    </div>
  );
};
