import React from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import watermelonHero from '../../assets/watermelon-hero.jpg';

interface HeroCardProps {
  onViewDetail: () => void;
  isOffline?: boolean;
  autoPostponed?: boolean;
}

export const HeroCard: React.FC<HeroCardProps> = ({
  onViewDetail,
  isOffline = false,
  autoPostponed = false,
}) => {
  const headline = isOffline
    ? 'Perangkat ESP32 Sedang Offline'
    : autoPostponed
      ? 'Penyiraman Otomatis Ditunda'
      : 'Kebun Anda Dalam Kondisi Baik';

  const subtitle = isOffline
    ? 'Periksa koneksi ESP32 atau aktifkan Demo Mode untuk simulasi.'
    : 'Sistem penyiraman bekerja berdasarkan kondisi tanah dan cuaca.';

  return (
    <div className="relative overflow-hidden rounded-2xl shadow-card hover:shadow-card-hover transition-shadow border border-emerald-900/10 min-h-[178px] flex items-center">
      <img
        src={watermelonHero}
        alt="Tanaman semangka di kebun"
        className="absolute inset-0 w-full h-full object-cover object-center select-none"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/85 via-emerald-950/55 to-emerald-950/10 pointer-events-none" />
      <div className="relative z-10 p-6 sm:p-7 max-w-md">
        <div className="flex items-center gap-2 mb-1.5">
          <h2 className="text-xl sm:text-[22px] font-bold text-white leading-snug tracking-tight drop-shadow-sm">
            {headline}
          </h2>
          {!isOffline && !autoPostponed && (
            <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
          )}
        </div>
        <p className="text-xs sm:text-sm text-emerald-50/95 leading-relaxed mb-4">
          {subtitle}
        </p>
        <button
          type="button"
          onClick={onViewDetail}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-emerald-700 text-xs sm:text-sm font-semibold shadow-sm hover:bg-emerald-50 transition-all"
        >
          <span>Lihat Detail</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
