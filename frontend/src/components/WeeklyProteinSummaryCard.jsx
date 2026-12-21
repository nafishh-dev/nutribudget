import { Award, RefreshCw, Zap } from 'lucide-react';
import { useWeeklyProteinSummary } from '../hooks/useWeeklyProteinSummary';
import {
  formatDateShort,
  formatNumber,
  formatProteinPer10k,
  formatRupiah,
} from '../utils/format';

export function WeeklyProteinSummaryCard({ endDate = null, refreshTrigger = 0 }) {
  const { data, loading, error, refetch } = useWeeklyProteinSummary(endDate, refreshTrigger);

  if (loading) {
    return (
      <div className="nb-panel p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="h-4 w-44 bg-[#E4E4E7] rounded-[4px] animate-pulse" />
          <div className="h-4 w-20 bg-[#E4E4E7] rounded-[4px] animate-pulse" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="p-3 bg-[#F4F4F5]/40 rounded-[4px] space-y-2">
              <div className="h-3 w-24 bg-[#E4E4E7] rounded-[4px] animate-pulse" />
              <div className="h-6 w-16 bg-[#E4E4E7] rounded-[4px] animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="nb-panel p-5 text-center space-y-3">
        <p className="text-xs font-medium text-[#DC2626]">{error}</p>
        <button
          type="button"
          onClick={refetch}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] bg-[#09090B] text-white text-xs font-medium hover:bg-[#27272A] transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Coba Lagi</span>
        </button>
      </div>
    );
  }

  const loggedDays = data?.logged_days ?? 0;

  if (loggedDays === 0) {
    return (
      <div className="nb-panel p-6 text-center space-y-2">
        <div className="inline-flex items-center justify-center w-8 h-8 rounded-[4px] bg-[#F4F4F5] text-[#71717A] mb-1">
          <Award className="w-4 h-4 text-[#C2410C]" />
        </div>
        <h2 className="text-sm font-semibold text-[#09090B]">Ringkasan Protein Mingguan</h2>
        <p className="text-xs text-[#71717A] max-w-md mx-auto">
          Belum ada catatan makanan dalam 7 hari terakhir ({formatDateShort(data?.start_date)} – {formatDateShort(data?.end_date)}). Mulai catat menu harian Anda untuk melihat statistik protein &amp; efisiensi biaya.
        </p>
      </div>
    );
  }

  return (
    <div className="nb-panel overflow-hidden">
      <div className="px-4 py-3 border-b border-[#E4E4E7] bg-[#F4F4F5]/60 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#09090B] flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-[#C2410C]" />
            <span>Ringkasan Protein &amp; Biaya Mingguan</span>
          </h2>
          <p className="text-[11px] text-[#71717A] mt-0.5">
            Periode: {formatDateShort(data.start_date)} – {formatDateShort(data.end_date)} · {loggedDays} dari 7 hari tercatat
          </p>
        </div>
        <button
          type="button"
          onClick={refetch}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#71717A] hover:text-[#09090B] transition-colors cursor-pointer"
          title="Perbarui"
        >
          <RefreshCw className="w-3 h-3" />
          <span>Muat ulang</span>
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-[#E4E4E7]">
        <div className="px-4 py-3.5">
          <p className="text-xs text-[#52525B]">Total Protein</p>
          <p className="mt-1 text-lg sm:text-xl font-mono-num font-semibold text-[#09090B]">
            {formatNumber(data.totalProtein ?? data.total_protein, 1)}{' '}
            <span className="text-xs font-normal text-[#71717A]">g</span>
          </p>
        </div>

        <div className="px-4 py-3.5">
          <p className="text-xs text-[#52525B]">Rata-rata Protein / Hari</p>
          <p className="mt-1 text-lg sm:text-xl font-mono-num font-semibold text-[#09090B]">
            {formatNumber(data.avgDailyProtein ?? data.avg_daily_protein, 1)}{' '}
            <span className="text-xs font-normal text-[#71717A]">g/hari</span>
          </p>
        </div>

        <div className="px-4 py-3.5">
          <p className="text-xs text-[#52525B]">Total Biaya Protein</p>
          <p className="mt-1 text-lg sm:text-xl font-mono-num font-semibold text-[#09090B]">
            {formatRupiah(data.totalCost ?? data.total_cost)}
          </p>
        </div>

        <div className="px-4 py-3.5">
          <p className="text-xs text-[#52525B]">Protein per Rp 10.000</p>
          <p className="mt-1 text-lg sm:text-xl font-mono-num font-semibold text-[#C2410C]">
            {formatProteinPer10k(data.proteinPer10k ?? data.protein_per_10k)}{' '}
            <span className="text-xs font-normal text-[#71717A]">g protein</span>
          </p>
        </div>
      </div>
    </div>
  );
}
