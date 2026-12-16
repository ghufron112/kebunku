import React from 'react';
import { CalendarClock, CloudRain, Droplets, History as HistoryIcon, Trash2 } from 'lucide-react';
import { HistoryRecord } from '../types/irrigation';

interface HistoryProps {
  records: HistoryRecord[];
  onClear: () => void;
}

export const History: React.FC<HistoryProps> = ({ records, onClear }) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Riwayat Penyiraman
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Catatan aktivitas penyiraman yang tersimpan di penyimpanan lokal browser.
          </p>
        </div>

        {records.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/70 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors self-start"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Hapus Riwayat
          </button>
        )}
      </div>

      {records.length === 0 ? (
        <div className="bg-white/95 dark:bg-slate-900/90 rounded-2xl border border-emerald-100/70 dark:border-slate-800 shadow-card p-12 text-center flex flex-col items-center justify-center">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-50 to-sky-50 dark:from-emerald-950/70 dark:to-sky-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3 ring-1 ring-emerald-100 dark:ring-emerald-900/60">
            <HistoryIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
            Belum Ada Riwayat
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
            Riwayat akan tercatat otomatis setiap kali penyiraman pompa selesai atau dihentikan.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          {records.map((item) => {
            const statusClass =
              item.status === 'Selesai'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60'
                : item.status === 'Dihentikan'
                  ? 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60'
                  : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';

            return (
              <div
                key={item.id}
                className="bg-white/95 dark:bg-slate-900/90 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-card hover:shadow-card-hover transition-all p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-100/70 dark:from-emerald-950/80 dark:to-teal-900/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 ring-1 ring-emerald-200/60 dark:ring-emerald-800/50">
                    <CalendarClock className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {item.dateLabel}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Mode:{' '}
                      <span
                        className={`font-semibold ${
                          item.mode === 'auto'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-sky-700 dark:text-sky-400'
                        }`}
                      >
                        {item.mode === 'auto' ? 'Auto' : 'Manual'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 lg:gap-8 items-center">
                  <div>
                    <div className="text-[11px] font-medium text-slate-400 dark:text-slate-500 flex items-center gap-1">
                      <Droplets className="w-3 h-3 text-emerald-500" />
                      Kelembapan
                    </div>
                    <div className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                      {item.soilMoisture}%
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-medium text-slate-400 dark:text-slate-500 flex items-center gap-1">
                      <CloudRain className="w-3 h-3 text-sky-500" />
                      Peluang Hujan
                    </div>
                    <div className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                      {item.rainChance}%
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                      Durasi
                    </div>
                    <div className="text-sm font-bold text-orange-600 dark:text-orange-400 mt-0.5">
                      {item.durationSeconds} detik
                    </div>
                  </div>

                  <div className="flex sm:justify-end">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusClass}`}
                    >
                      {item.status}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
