import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { ChartPoint, ChartRange } from '../../types/irrigation';

interface GardenChartCardProps {
  data: ChartPoint[];
  range: ChartRange;
  isDark?: boolean;
  onRangeChange: (range: ChartRange) => void;
}

const RANGE_OPTIONS: { id: ChartRange; label: string }[] = [
  { id: 'today', label: 'Hari Ini' },
  { id: '7d', label: '7 Hari' },
  { id: '30d', label: '30 Hari' },
];

export const GardenChartCard: React.FC<GardenChartCardProps> = ({
  data,
  range,
  isDark = false,
  onRangeChange,
}) => {
  return (
    <div className="bg-white/95 dark:bg-slate-900/90 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-card p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <BarChart3 className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Grafik Kondisi Kebun
            </h3>
          </div>
          <div className="flex items-center gap-3 mt-2 text-xs font-medium text-slate-600 dark:text-slate-300 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Kelembapan Tanah
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300">
              <span className="w-2 h-2 rounded-full bg-sky-500" />
              Peluang Hujan
            </span>
          </div>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/90 self-start sm:self-auto">
          {RANGE_OPTIONS.map((opt) => {
            const active = range === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onRangeChange(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  active
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-56 w-full">
        {data.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-700/80 text-slate-400 dark:text-slate-500 px-4">
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              Belum ada data grafik terekam
            </p>
            <p className="text-xs mt-1">
              Data sensor akan otomatis tersimpan saat perangkat ESP32 terhubung.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="soilGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={isDark ? 0.35 : 0.28} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="rainGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0EA5E9" stopOpacity={isDark ? 0.32 : 0.24} />
                  <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={isDark ? '#1E293B' : '#E2E8F0'}
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 12 }}
                dy={6}
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 50, 100]}
                axisLine={false}
                tickLine={false}
                tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 12 }}
                tickFormatter={(v) => `${v}%`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                  borderRadius: '14px',
                  border: `1px solid ${isDark ? '#1E293B' : '#E2E8F0'}`,
                  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.16)',
                  color: isDark ? '#F1F5F9' : '#1E293B',
                  fontSize: '12px',
                }}
                formatter={(value: number, name: string) => [
                  `${value}%`,
                  name === 'soilMoisture' ? 'Kelembapan Tanah' : 'Peluang Hujan',
                ]}
              />
              <Area
                type="monotone"
                dataKey="soilMoisture"
                stroke="#10B981"
                strokeWidth={2.5}
                fill="url(#soilGradient)"
                activeDot={{
                  r: 5,
                  fill: '#10B981',
                  stroke: isDark ? '#0F172A' : '#fff',
                  strokeWidth: 2,
                }}
              />
              <Area
                type="monotone"
                dataKey="rainChance"
                stroke="#0EA5E9"
                strokeWidth={2.5}
                fill="url(#rainGradient)"
                activeDot={{
                  r: 5,
                  fill: '#0EA5E9',
                  stroke: isDark ? '#0F172A' : '#fff',
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};
