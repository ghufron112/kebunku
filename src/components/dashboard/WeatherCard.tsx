import React from 'react';
import { Cloud, CloudRain, CloudSun, Droplets, Loader2, RefreshCw, Sun } from 'lucide-react';
import { WeatherState } from '../../types/irrigation';
import { getRainCategory } from '../../utils/formatters';

interface WeatherCardProps {
  weather: WeatherState;
  onRefresh: () => void;
}

function WeatherIcon({ code }: { code: number }) {
  if (code === 0) return <Sun className="w-12 h-12 text-amber-400 drop-shadow-sm" />;
  if (code === 1 || code === 2)
    return <CloudSun className="w-12 h-12 text-amber-400 drop-shadow-sm" />;
  if (code >= 51) return <CloudRain className="w-12 h-12 text-sky-500 drop-shadow-sm" />;
  return <Cloud className="w-12 h-12 text-sky-400 drop-shadow-sm" />;
}

export const WeatherCard: React.FC<WeatherCardProps> = ({ weather, onRefresh }) => {
  const { data, loading, error } = weather;

  if (loading && !data) {
    return (
      <div className="rounded-2xl bg-gradient-to-br from-[#EBF5FF] via-[#E1F1FE] to-[#D9ECFF] dark:from-[#0F243B] dark:via-[#122B46] dark:to-[#132F4C] border border-sky-200/70 dark:border-sky-800/50 shadow-card p-5 flex flex-col items-center justify-center min-h-[178px] gap-2.5">
        <Loader2 className="w-6 h-6 animate-spin text-sky-500 dark:text-sky-400" />
        <p className="text-xs font-medium text-sky-800 dark:text-sky-200">
          Memuat data cuaca Open-Meteo...
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl bg-gradient-to-br from-[#F8FAFC] to-[#EFF6FF] dark:from-slate-900 dark:to-[#102338] border border-sky-200/70 dark:border-sky-900/60 shadow-card p-5 flex flex-col justify-between min-h-[178px]">
        <div>
          <span className="text-xs font-semibold text-sky-700 dark:text-sky-400 uppercase tracking-wider">
            Cuaca Open-Meteo
          </span>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mt-2">
            {error ?? 'Data cuaca tidak tersedia'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Periksa koneksi internet untuk memuat prakiraan hujan.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="self-start mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-sky-200 dark:border-sky-800 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-slate-700 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Muat Ulang
        </button>
      </div>
    );
  }

  const rainCategory = getRainCategory(data.rainChance);
  const rainBadgeClass =
    rainCategory === 'Rendah'
      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
      : rainCategory === 'Sedang'
        ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300'
        : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300';

  return (
    <div className="rounded-2xl bg-gradient-to-br from-[#ECF5FF] via-[#E1F1FE] to-[#D8EBFF] dark:from-[#0F243B] dark:via-[#122B46] dark:to-[#132F4C] border border-sky-200/70 dark:border-sky-800/50 shadow-card hover:shadow-card-hover transition-all p-5 flex flex-col justify-between min-h-[178px]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="p-2 rounded-2xl bg-white/60 dark:bg-slate-900/55 backdrop-blur-sm shadow-sm">
            <WeatherIcon code={data.weatherCode} />
          </div>
          <div>
            <div className="text-3xl font-bold text-slate-900 dark:text-white leading-none tracking-tight">
              {data.temperature}°C
            </div>
            <div className="text-sm font-medium text-sky-900/80 dark:text-sky-200/90 mt-1">
              {data.conditionLabel}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          title="Perbarui cuaca"
          className="p-1.5 rounded-lg text-sky-600/80 dark:text-sky-300/80 hover:text-sky-800 dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-800/70 transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-white/75 dark:bg-slate-900/60 backdrop-blur-sm border border-white/80 dark:border-sky-700/40 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Droplets className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-none">
              Peluang Hujan
            </div>
            <div className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
              {data.rainChance}%
            </div>
          </div>
        </div>
        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${rainBadgeClass}`}>
          {rainCategory}
        </span>
      </div>
    </div>
  );
};
