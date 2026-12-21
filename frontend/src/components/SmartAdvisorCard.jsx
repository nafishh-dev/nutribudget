import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import api from '../api/client';
import { formatNumber, formatProteinPer10k, formatRupiah } from '../utils/format';

export default function SmartAdvisorCard({ date, refreshTrigger, onQuickAdd }) {
  const requestKey = `${date}:${refreshTrigger}`;
  const [result, setResult] = useState({ key: '', advisor: null, error: '' });
  const [addingId, setAddingId] = useState(null);
  const loading = result.key !== requestKey;
  const advisor = loading ? null : result.advisor;
  const error = loading ? '' : result.error;

  useEffect(() => {
    let active = true;

    api
      .get(`/daily-logs/${date}/advisor`)
      .then(({ data }) => {
        if (active) setResult({ key: requestKey, advisor: data, error: '' });
      })
      .catch((err) => {
        if (active) {
          setResult({
            key: requestKey,
            advisor: null,
            error: err.response?.data?.message || 'Gagal memuat rekomendasi makanan.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [date, refreshTrigger, requestKey]);

  const handleQuickAdd = async (recommendation) => {
    setAddingId(recommendation.food_item.id);
    try {
      await onQuickAdd(recommendation);
    } finally {
      setAddingId(null);
    }
  };

  return (
    <section
      aria-label="Saran makanan"
      className="bg-[#F4F4F5] border border-[#E4E4E7] rounded-[6px] overflow-hidden"
    >
      <div className="px-4 py-2.5 border-b border-[#E4E4E7] bg-[#FFFFFF] flex items-center justify-between gap-2">
        <h2 className="text-[11px] font-mono-num font-semibold uppercase tracking-widest text-[#09090B]">
          SARAN MAKANAN
        </h2>
        <span className="text-[10px] font-mono-num text-[#71717A]">SARAN MAKANAN</span>
      </div>

      <div className="p-3.5 space-y-3">
        {loading ? (
          <div className="space-y-2" aria-label="Memuat rekomendasi">
            <div className="h-10 rounded-[4px] bg-[#E4E4E7] animate-pulse" />
            <div className="h-20 rounded-[4px] bg-[#E4E4E7] animate-pulse" />
          </div>
        ) : error ? (
          <p role="alert" className="text-xs font-medium text-[#DC2626]">
            {error}
          </p>
        ) : advisor ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              <div className="border border-[#E4E4E7] rounded-[4px] bg-[#FFFFFF] p-2.5">
                <p className="text-[10px] font-mono-num uppercase tracking-wider text-[#71717A]">
                  Protein yang masih dibutuhkan
                </p>
                <p className="mt-1 text-sm font-mono-num font-semibold text-[#C2410C]">
                  {formatNumber(advisor.remaining_protein, 1)}g
                </p>
              </div>
              <div className="border border-[#E4E4E7] rounded-[4px] bg-[#FFFFFF] p-2.5">
                <p className="text-[10px] font-mono-num uppercase tracking-wider text-[#71717A]">
                  Sisa anggaran
                </p>
                <p className="mt-1 text-sm font-mono-num font-semibold text-[#09090B]">
                  {formatRupiah(advisor.remaining_budget)}
                </p>
              </div>
            </div>

            {advisor.recommendations.length === 0 ? (
              <p className="border-t border-dashed border-[#D4D4D8] pt-3 text-xs text-[#52525B]">
                Target protein harian sudah tercapai.
              </p>
            ) : (
              <div className="space-y-2">
                {advisor.recommendations.slice(0, 3).map((recommendation) => (
                  <div
                    key={recommendation.food_item.id}
                    className="border border-[#E4E4E7] rounded-[4px] bg-[#FFFFFF] p-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 text-xs font-semibold text-[#09090B] truncate">
                        {recommendation.food_item.name}
                      </p>
                      <span className="shrink-0 text-[10px] font-mono-num font-semibold text-[#136f4a]">
                        {formatProteinPer10k(recommendation.protein_per_1k * 10)} g protein / Rp 10.000
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                      <span className="text-[11px] font-mono-num text-[#52525B]">
                        +{formatNumber(recommendation.protein_gain, 1)}g P
                        <span className="mx-1.5 text-[#D4D4D8]">·</span>
                        {formatRupiah(recommendation.projected_cost)}
                      </span>
                      <button
                        type="button"
                        disabled={addingId === recommendation.food_item.id}
                        onClick={() => handleQuickAdd(recommendation)}
                        className="min-h-[28px] px-2 rounded-[4px] border border-[#E4E4E7] bg-[#FFFFFF] text-[11px] font-medium text-[#09090B] inline-flex items-center gap-1 hover:bg-[#F4F4F5] hover:border-[#09090B] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-wait"
                      >
                        <Plus className="w-3 h-3" />
                        <span>
                          {addingId === recommendation.food_item.id ? 'Menambahkan...' : 'Tambah'}
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : null}
      </div>
    </section>
  );
}
