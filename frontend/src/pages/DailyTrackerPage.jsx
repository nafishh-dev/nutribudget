import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Plus, Search, Trash2 } from 'lucide-react';
import api from '../api/client';
import AddMealItemModal from '../components/AddMealItemModal';
import {
  formatDateLong,
  formatNumber,
  formatRupiah,
  getLocalDateString,
} from '../utils/format';

const MEAL_SECTIONS = ['Sarapan', 'Makan Siang', 'Makan Malam', 'Snack'];

function TelemetryMeter({ label, current, target, unit, barColor }) {
  const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
  const over = target > 0 && current > target;

  return (
    <div className="px-4 py-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-[#474c47]">{label}</span>
        <div className="font-mono-num text-xs">
          <span className="font-semibold text-[#141614]">
            {formatNumber(current, unit === 'kkal' ? 0 : 1)}
          </span>
          <span className="text-[#6e746e]">
            {' '}
            / {formatNumber(target, unit === 'kkal' ? 0 : 1)} {unit}
          </span>
          <span className={`ml-1.5 text-[11px] ${over ? 'text-[#b91c1c] font-semibold' : 'text-[#6e746e]'}`}>
            ({pct}%)
          </span>
        </div>
      </div>
      <div className="mt-2 h-[3px] w-full bg-[#efede7] rounded-[1px] overflow-hidden">
        <div
          className="h-full transition-all duration-200"
          style={{
            width: `${pct}%`,
            backgroundColor: over ? '#b91c1c' : barColor,
          }}
        />
      </div>
    </div>
  );
}

export default function DailyTrackerPage() {
  const todayStr = useMemo(() => getLocalDateString(0), []);
  const yesterdayStr = useMemo(() => getLocalDateString(-1), []);

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [dailyLog, setDailyLog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Quick-log inline bar state
  const [foods, setFoods] = useState([]);
  const [quickMeal, setQuickMeal] = useState('Sarapan');
  const [quickFoodId, setQuickFoodId] = useState('');
  const [quickServings, setQuickServings] = useState('1');
  const [quickSubmitting, setQuickSubmitting] = useState(false);
  const foodSelectRef = useRef(null);

  // Search modal fallback
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMealName, setModalMealName] = useState('Sarapan');
  const [deletingId, setDeletingId] = useState(null);

  const fetchDailyLog = useCallback(async (dateStr) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/daily-logs/${dateStr}`);
      setDailyLog(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memuat catatan harian.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDailyLog(selectedDate);
  }, [selectedDate, fetchDailyLog]);

  useEffect(() => {
    let active = true;
    api
      .get('/food-items', { params: { sort: 'best_protein_value' } })
      .then(({ data }) => {
        if (!active) return;
        setFoods(data);
        if (data.length > 0) {
          setQuickFoodId(String(data[0].id));
        }
      })
      .catch(() => {
        // Handled silently; user can retry via modal
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedQuickFood = useMemo(
    () => foods.find((f) => String(f.id) === String(quickFoodId)) || null,
    [foods, quickFoodId]
  );

  const quickServingsNum = Math.max(0, Number(quickServings) || 0);

  const handleQuickLogSubmit = async (e) => {
    e.preventDefault();
    if (!selectedQuickFood || quickServingsNum <= 0) return;

    setQuickSubmitting(true);
    setError('');
    try {
      const { data } = await api.post('/meals/items', {
        date: selectedDate,
        meal_name: quickMeal,
        food_item_id: selectedQuickFood.id,
        servings: quickServingsNum,
      });
      setDailyLog(data.daily_log);
      setQuickServings('1');
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal mencatat makanan.');
    } finally {
      setQuickSubmitting(false);
    }
  };

  const handleFocusQuickLogForMeal = (mealName) => {
    setQuickMeal(mealName);
    foodSelectRef.current?.focus();
  };

  const handleDeleteItem = async (itemId) => {
    setDeletingId(itemId);
    try {
      const { data } = await api.delete(`/meals/items/${itemId}`);
      setDailyLog(data.daily_log);
    } catch {
      setError('Gagal menghapus item makanan.');
    } finally {
      setDeletingId(null);
    }
  };

  const mealsByName = useMemo(() => {
    const map = {};
    for (const m of dailyLog?.meals || []) {
      map[m.name] = m;
    }
    return map;
  }, [dailyLog]);

  const remainingBudget = (dailyLog?.target_budget || 0) - (dailyLog?.total_cost || 0);
  const isOverBudget = remainingBudget < 0;
  const budgetPct =
    dailyLog?.target_budget > 0
      ? Math.min(100, Math.round((dailyLog.total_cost / dailyLog.target_budget) * 100))
      : 0;

  const costPerProtein =
    dailyLog && dailyLog.total_protein > 0
      ? dailyLog.total_cost / dailyLog.total_protein
      : null;

  return (
    <div className="space-y-4">
      {/* Workspace Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#141614]">
            Daily Tracker
          </h1>
          <p className="text-xs text-[#6e746e] mt-0.5">{formatDateLong(selectedDate)}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedDate(todayStr)}
            className={`min-h-[36px] px-3 rounded-[4px] border text-xs font-medium transition-colors cursor-pointer ${
              selectedDate === todayStr
                ? 'bg-[#141614] text-white border-[#141614]'
                : 'bg-white text-[#474c47] border-[#dad7ce] hover:bg-[#efede7]'
            }`}
          >
            Hari Ini
          </button>
          <button
            type="button"
            onClick={() => setSelectedDate(yesterdayStr)}
            className={`min-h-[36px] px-3 rounded-[4px] border text-xs font-medium transition-colors cursor-pointer ${
              selectedDate === yesterdayStr
                ? 'bg-[#141614] text-white border-[#141614]'
                : 'bg-white text-[#474c47] border-[#dad7ce] hover:bg-[#efede7]'
            }`}
          >
            Kemarin
          </button>
          <div className="relative">
            <Calendar className="w-3.5 h-3.5 text-[#6e746e] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              aria-label="Pilih tanggal"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="min-h-[36px] pl-8 pr-2.5 rounded-[4px] border border-[#dad7ce] bg-white text-xs font-mono-num font-medium text-[#141614] focus:outline-none focus:border-[#136f4a]"
            />
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="px-3.5 py-2.5 rounded-[4px] bg-[#fef2f2] border border-[#fecaca] text-xs font-medium text-[#b91c1c]"
        >
          {error}
        </div>
      )}

      {/* Asymmetric Split-Pane Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT PANE (8 cols): Inline Quick-Log Bar + Unified Meal Ledger */}
        <div className="lg:col-span-8 space-y-4 min-w-0">
          {/* Inline Quick-Log Bar */}
          <form onSubmit={handleQuickLogSubmit} className="nb-panel overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#dad7ce] bg-[#efede7]/65 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#141614]">Catat Cepat Makanan</span>
              <button
                type="button"
                onClick={() => {
                  setModalMealName(quickMeal);
                  setModalOpen(true);
                }}
                className="text-xs font-medium text-[#136f4a] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Search className="w-3 h-3" />
                <span>Cari di katalog</span>
              </button>
            </div>

            <div className="p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
              <div className="sm:col-span-3">
                <label htmlFor="ql-meal" className="block text-[11px] font-medium text-[#474c47] mb-1">
                  Waktu Makan
                </label>
                <select
                  id="ql-meal"
                  value={quickMeal}
                  onChange={(e) => setQuickMeal(e.target.value)}
                  className="nb-input text-[13px]"
                >
                  {MEAL_SECTIONS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-5">
                <label htmlFor="ql-food" className="block text-[11px] font-medium text-[#474c47] mb-1">
                  Bahan Makanan
                </label>
                <select
                  ref={foodSelectRef}
                  id="ql-food"
                  value={quickFoodId}
                  onChange={(e) => setQuickFoodId(e.target.value)}
                  className="nb-input text-[13px]"
                >
                  {foods.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({formatNumber(f.protein, 0)}g P · {formatRupiah(f.price)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="ql-servings" className="block text-[11px] font-medium text-[#474c47] mb-1">
                  Porsi
                </label>
                <input
                  id="ql-servings"
                  type="number"
                  step="0.05"
                  min="0.05"
                  max="100"
                  required
                  value={quickServings}
                  onChange={(e) => setQuickServings(e.target.value)}
                  className="nb-input font-mono-num font-semibold text-center"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={quickSubmitting || !selectedQuickFood || quickServingsNum <= 0}
                  className="w-full nb-btn-primary"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{quickSubmitting ? '...' : 'Catat'}</span>
                </button>
              </div>
            </div>

            {selectedQuickFood && (
              <div className="px-4 py-2 border-t border-[#dad7ce] bg-[#f5f4f0] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num text-[#474c47]">
                <span>
                  Setara {formatNumber(selectedQuickFood.serving_size * quickServingsNum, 1)}{' '}
                  {selectedQuickFood.serving_unit}
                </span>
                <div className="flex items-center gap-3">
                  <span>{formatNumber(selectedQuickFood.calories * quickServingsNum, 0)} kkal</span>
                  <span className="text-[#136f4a] font-semibold">
                    {formatNumber(selectedQuickFood.protein * quickServingsNum, 1)}g P
                  </span>
                  <span>{formatNumber(selectedQuickFood.carbs * quickServingsNum, 1)}g K</span>
                  <span>{formatNumber(selectedQuickFood.fat * quickServingsNum, 1)}g L</span>
                  <strong className="text-[#141614]">
                    {formatRupiah(selectedQuickFood.price * quickServingsNum)}
                  </strong>
                </div>
              </div>
            )}
          </form>

          {/* Unified Meal Ledger */}
          {loading && !dailyLog ? (
            <div className="nb-panel h-64 animate-pulse" />
          ) : (
            <section aria-label="Ledger Waktu Makan" className="nb-panel overflow-hidden">
              {MEAL_SECTIONS.map((mealName, sectionIdx) => {
                const meal = mealsByName[mealName];
                const items = meal?.items || [];
                const mealCalories = items.reduce((acc, it) => acc + Number(it.calories || 0), 0);
                const mealProtein = items.reduce((acc, it) => acc + Number(it.protein || 0), 0);
                const mealCost = items.reduce((acc, it) => acc + Number(it.cost || 0), 0);

                return (
                  <div
                    key={mealName}
                    className={sectionIdx > 0 ? 'border-t border-[#dad7ce]' : ''}
                  >
                    <div className="px-4 py-2 bg-[#efede7]/65 border-b border-[#dad7ce] flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-baseline gap-x-3">
                        <h2 className="text-[13px] font-semibold text-[#141614]">{mealName}</h2>
                        <span className="text-[11px] font-mono-num text-[#6e746e]">
                          {formatNumber(mealCalories, 0)} kkal ·{' '}
                          <span className="text-[#136f4a] font-medium">
                            {formatNumber(mealProtein, 1)}g P
                          </span>{' '}
                          · {formatRupiah(mealCost)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleFocusQuickLogForMeal(mealName)}
                        className="min-h-[28px] px-2 rounded-[4px] border border-[#dad7ce] bg-white hover:bg-[#f5f4f0] hover:border-[#136f4a] hover:text-[#136f4a] text-[11px] font-medium text-[#141614] inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Pilih</span>
                      </button>
                    </div>

                    {items.length === 0 ? (
                      <div className="px-4 py-2 text-xs text-[#6e746e]">
                        Belum ada item tercatat.
                      </div>
                    ) : (
                      <div className="divide-y divide-[#dad7ce]">
                        {items.map((item) => (
                          <div
                            key={item.id}
                            className="px-4 py-2 flex items-center justify-between gap-3 hover:bg-[#f5f4f0]/60 transition-colors"
                          >
                            <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-3">
                              <div className="min-w-0 flex items-baseline gap-2">
                                <span className="text-[13px] font-medium text-[#141614] truncate">
                                  {item.food_name_snapshot}
                                </span>
                                <span className="text-[11px] font-mono-num text-[#6e746e] shrink-0">
                                  {formatNumber(item.servings, 2)}x
                                </span>
                              </div>

                              <div className="flex items-center gap-2.5 text-xs font-mono-num text-[#474c47] shrink-0">
                                <span>{formatNumber(item.calories, 0)} kkal</span>
                                <span className="text-[#136f4a] font-medium">
                                  {formatNumber(item.protein, 1)}g P
                                </span>
                                <span className="font-semibold text-[#141614] min-w-[72px] text-right">
                                  {formatRupiah(item.cost)}
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={deletingId === item.id}
                              onClick={() => handleDeleteItem(item.id)}
                              aria-label={`Hapus ${item.food_name_snapshot}`}
                              className="h-7 w-7 rounded-[4px] border border-transparent hover:border-[#fecaca] hover:bg-[#fef2f2] text-[#6e746e] hover:text-[#b91c1c] flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          )}
        </div>

        {/* RIGHT PANE (4 cols, sticky): Financial & Macro Telemetry */}
        <aside
          aria-label="Telemetri Anggaran dan Makro"
          className="lg:col-span-4 lg:sticky lg:top-[72px] nb-panel overflow-hidden"
        >
          <div className="px-4 py-2.5 border-b border-[#dad7ce] bg-[#efede7]/65 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#474c47]">
              Telemetri Harian
            </h2>
            <span className="text-[11px] font-mono-num text-[#6e746e]">{selectedDate}</span>
          </div>

          {/* Financial Telemetry */}
          <div className="p-4 border-b border-[#dad7ce] space-y-3">
            <div>
              <span className="text-xs font-medium text-[#474c47]">Sisa Budget Harian</span>
              <p
                className={`mt-0.5 text-2xl font-mono-num font-semibold tracking-tight ${
                  isOverBudget ? 'text-[#b91c1c]' : 'text-[#141614]'
                }`}
              >
                {isOverBudget ? '-' : ''}
                {formatRupiah(Math.abs(remainingBudget))}
              </p>
              <p className="mt-0.5 text-[11px] font-mono-num text-[#6e746e]">
                Terpakai {formatRupiah(dailyLog?.total_cost)} /{' '}
                {formatRupiah(dailyLog?.target_budget)} ({budgetPct}%)
              </p>
              <div className="mt-2.5 h-[4px] w-full bg-[#efede7] rounded-[1px] overflow-hidden">
                <div
                  className="h-full transition-all duration-200"
                  style={{
                    width: `${budgetPct}%`,
                    backgroundColor: isOverBudget ? '#b91c1c' : '#136f4a',
                  }}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[#dad7ce] flex items-baseline justify-between">
              <span className="text-xs font-medium text-[#474c47]">Cost / Gram Protein</span>
              <span className="text-base font-mono-num font-semibold text-[#136f4a]">
                {costPerProtein !== null ? `${formatRupiah(costPerProtein)}/g` : '—'}
              </span>
            </div>
          </div>

          {/* Macro Telemetry */}
          <div className="divide-y divide-[#dad7ce]">
            <TelemetryMeter
              label="Kalori"
              current={dailyLog?.total_calories || 0}
              target={dailyLog?.target_calories || 2000}
              unit="kkal"
              barColor="#c25e1a"
            />
            <TelemetryMeter
              label="Protein"
              current={dailyLog?.total_protein || 0}
              target={dailyLog?.target_protein || 150}
              unit="g"
              barColor="#136f4a"
            />
            <TelemetryMeter
              label="Karbohidrat"
              current={dailyLog?.total_carbs || 0}
              target={dailyLog?.target_carbs || 200}
              unit="g"
              barColor="#a16207"
            />
            <TelemetryMeter
              label="Lemak"
              current={dailyLog?.total_fat || 0}
              target={dailyLog?.target_fat || 65}
              unit="g"
              barColor="#475569"
            />
          </div>
        </aside>
      </div>

      <AddMealItemModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        date={selectedDate}
        initialMealName={modalMealName}
        onSuccess={(updatedLog) => setDailyLog(updatedLog)}
      />
    </div>
  );
}
