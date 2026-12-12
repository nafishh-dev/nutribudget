import { useState } from 'react';
import { Calculator, LoaderCircle } from 'lucide-react';
import api from '../api/client';
import { formatNumber, formatRupiah } from '../utils/format';

const MEAL_TYPES = ['Sarapan', 'Makan Siang', 'Makan Malam', 'Snack'];

export default function BudgetOptimizerCard({ date, refreshTrigger, onApplied }) {
  const [mealType, setMealType] = useState('Sarapan');
  const [maxItems, setMaxItems] = useState(3);
  const [resultState, setResultState] = useState(null);
  const [errorState, setErrorState] = useState({ key: '', message: '' });
  const [calculating, setCalculating] = useState(false);
  const [applying, setApplying] = useState(false);
  const resultKey = `${date}:${mealType}:${maxItems}:${refreshTrigger}`;
  const result = resultState?.key === resultKey ? resultState.data : null;
  const message = resultState?.key === resultKey ? resultState.message : '';
  const error = errorState.key === resultKey ? errorState.message : '';

  const handleCalculate = async () => {
    const requestKey = resultKey;
    setCalculating(true);
    setErrorState({ key: requestKey, message: '' });
    try {
      const { data } = await api.post('/advisor/optimize-budget', {
        date,
        meal_type: mealType,
        max_items: maxItems,
      });
      setResultState({ key: requestKey, data: data.data, message: data.message });
    } catch (err) {
      setErrorState({
        key: requestKey,
        message: err.response?.data?.message || 'Gagal menghitung kombinasi bahan.',
      });
    } finally {
      setCalculating(false);
    }
  };

  const handleApply = async () => {
    if (!result?.items?.length) return;

    const requestKey = resultKey;
    setApplying(true);
    setErrorState({ key: requestKey, message: '' });
    try {
      const { data } = await api.post('/meals/batch-items', {
        date,
        meal_type: mealType,
        items: result.items.map((item) => ({
          food_item_id: item.food_item.id,
          servings: item.servings,
        })),
      });
      onApplied(data.data.daily_log);
    } catch (err) {
      setErrorState({
        key: requestKey,
        message: err.response?.data?.message || 'Gagal menerapkan rekomendasi ke jadwal makan.',
      });
    } finally {
      setApplying(false);
    }
  };

  return (
    <section
      aria-label="Optimasi protein dan serat berbatas anggaran"
      className="bg-white border border-zinc-200 rounded-[6px] overflow-hidden"
    >
      <div className="px-4 py-2.5 border-b border-zinc-200 flex items-center justify-between gap-2">
        <h2 className="text-[11px] font-mono-num font-semibold uppercase tracking-widest text-zinc-900">
          OPTIMASI ANGGARAN
        </h2>
        <span className="text-[10px] font-mono-num text-zinc-500">{date}</span>
      </div>

      <div className="p-3.5 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="block text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              Waktu makan
            </span>
            <select
              value={mealType}
              onChange={(event) => {
                setMealType(event.target.value);
                setErrorState({ key: '', message: '' });
              }}
              className="w-full min-h-[34px] px-2 rounded-[4px] border border-zinc-200 bg-white text-xs text-zinc-900 focus:outline-none focus:border-zinc-900"
            >
              {MEAL_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="block text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              Maks. jenis bahan
            </span>
            <select
              value={maxItems}
              onChange={(event) => {
                setMaxItems(Number(event.target.value));
                setErrorState({ key: '', message: '' });
              }}
              className="w-full min-h-[34px] px-2 rounded-[4px] border border-zinc-200 bg-white text-xs font-mono-num text-zinc-900 focus:outline-none focus:border-zinc-900"
            >
              {[1, 2, 3, 4, 5].map((count) => (
                <option key={count} value={count}>{count}</option>
              ))}
            </select>
          </label>
        </div>

        <button
          type="button"
          onClick={handleCalculate}
          disabled={calculating}
          className="w-full min-h-[36px] px-3 rounded-[4px] border border-zinc-900 bg-zinc-900 text-xs font-medium text-white inline-flex items-center justify-center gap-1.5 hover:bg-zinc-700 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-wait"
        >
          {calculating ? <LoaderCircle className="w-3.5 h-3.5 animate-spin" /> : <Calculator className="w-3.5 h-3.5" />}
          {calculating ? 'Menghitung...' : 'Hitung Kombinasi Optimal'}
        </button>

        {error && <p role="alert" className="text-xs font-medium text-red-600">{error}</p>}

        {result && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div className="border border-zinc-200 rounded-[4px] p-2">
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">Sisa budget</p>
                <p className="mt-1 text-xs font-mono-num font-semibold text-zinc-900">
                  {formatRupiah(result.remaining_budget)}
                </p>
              </div>
              <div className="border border-zinc-200 rounded-[4px] p-2">
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">Kombinasi</p>
                <p className="mt-1 text-xs font-mono-num font-semibold text-zinc-900">
                  {formatRupiah(result.total_cost)}
                </p>
              </div>
            </div>

            {result.items.length === 0 ? (
              <p className="border-t border-zinc-200 pt-2 text-xs text-zinc-600">{message}</p>
            ) : (
              <>
                <div className="space-y-2">
                  {result.items.map((item) => (
                    <div
                      key={item.food_item.id}
                      className="border border-zinc-200 rounded-[4px] bg-white p-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 text-xs font-semibold text-zinc-900 truncate">
                          {item.food_item.name}
                        </p>
                        <span className="shrink-0 text-[10px] font-mono-num text-zinc-600">
                          {formatNumber(item.servings, 1)}x
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] font-mono-num text-zinc-600">
                        <span>+{formatNumber(item.protein_gain, 1)}g protein</span>
                        <span>+{formatNumber(item.fiber_gain, 1)}g serat</span>
                        <span>{formatNumber(item.calories_gain, 0)} kkal</span>
                        <span className="font-semibold text-zinc-900">
                          {formatRupiah(item.subtotal_cost)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-zinc-200 pt-2 flex items-center justify-between gap-2">
                  <p className="text-[11px] font-mono-num text-zinc-600">
                    +{formatNumber(result.total_protein, 1)}g P · +{formatNumber(result.total_fiber, 1)}g serat
                  </p>
                  <button
                    type="button"
                    onClick={handleApply}
                    disabled={applying}
                    className="min-h-[32px] px-2.5 rounded-[4px] border border-zinc-900 bg-white text-[11px] font-medium text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-wait"
                  >
                    {applying ? 'Menerapkan...' : 'Terapkan ke Jadwal Makan'}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
