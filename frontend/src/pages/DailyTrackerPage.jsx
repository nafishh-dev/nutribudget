import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Copy, LoaderCircle, Plus, Search, Trash2 } from 'lucide-react';
import api from '../api/client';
import AddMealItemModal from '../components/AddMealItemModal';
import BudgetOptimizerCard from '../components/BudgetOptimizerCard';
import SmartAdvisorCard from '../components/SmartAdvisorCard';
import { WeeklyProteinSummaryCard } from '../components/WeeklyProteinSummaryCard';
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
    <div className="px-4 py-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-[#52525B]">{label}</span>
        <div className="font-mono-num text-xs">
          <span className="font-semibold text-[#09090B]">
            {formatNumber(current, unit === 'kkal' ? 0 : 1)}
          </span>
          <span className="text-[#71717A]">
            {' '}
            / {formatNumber(target, unit === 'kkal' ? 0 : 1)} {unit}
          </span>
          <span className={`ml-1.5 text-[11px] ${over ? 'text-[#DC2626] font-semibold' : 'text-[#71717A]'}`}>
            ({pct}%)
          </span>
        </div>
      </div>
      <div className="mt-1.5 h-[3px] w-full bg-[#E4E4E7] rounded-[1px] overflow-hidden">
        <div
          className="h-full transition-all duration-200"
          style={{
            width: `${pct}%`,
            backgroundColor: over ? '#DC2626' : barColor,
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
  const [copyingMenu, setCopyingMenu] = useState(false);
  const [dataRefreshTrigger, setDataRefreshTrigger] = useState(0);
  const [servingsDrafts, setServingsDrafts] = useState({});
  const [updatingItemId, setUpdatingItemId] = useState(null);
  const updatingItemRef = useRef(null);

  // Quick-log inline bar state
  const [foods, setFoods] = useState([]);
  const [quickMeal, setQuickMeal] = useState('Sarapan');
  const [quickFoodId, setQuickFoodId] = useState('');
  const [quickServings, setQuickServings] = useState('1');
  const [quickSubmitting, setQuickSubmitting] = useState(false);
  const foodSelectRef = useRef(null);
  const refreshTrackerData = useCallback(() => {
    setDataRefreshTrigger((current) => current + 1);
  }, []);

  // Search modal fallback
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMealName, setModalMealName] = useState('Sarapan');
  const [deletingId, setDeletingId] = useState(null);
  const dailyLogRequestIdRef = useRef(0);

  const fetchDailyLog = useCallback((dateStr, signal) => {
    const requestId = ++dailyLogRequestIdRef.current;
    return Promise.resolve()
      .then(() => api.get(`/daily-logs/${dateStr}`, { signal }))
      .then(({ data }) => {
        if (signal?.aborted || requestId !== dailyLogRequestIdRef.current) return;
        setDailyLog(data);
      })
      .catch((err) => {
        if (
          err?.code === 'ERR_CANCELED' ||
          err?.name === 'CanceledError' ||
          signal?.aborted ||
          requestId !== dailyLogRequestIdRef.current
        ) {
          return;
        }
        setError(err.response?.data?.message || 'Gagal memuat catatan harian.');
      })
      .finally(() => {
        if (!signal?.aborted && requestId === dailyLogRequestIdRef.current) {
          setLoading(false);
        }
      });
  }, []);

  const reloadDailyLog = useCallback(
    (dateStr) => {
      setLoading(true);
      setError('');
      return fetchDailyLog(dateStr);
    },
    [fetchDailyLog]
  );

  const handleDateChange = (dateStr) => {
    if (dateStr === selectedDate) return;
    setLoading(true);
    setError('');
    setSelectedDate(dateStr);
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchDailyLog(selectedDate, controller.signal);
    return () => {
      controller.abort();
    };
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
      refreshTrackerData();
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
      refreshTrackerData();
    } catch {
      setError('Gagal menghapus item makanan.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopyYesterday = async () => {
    setCopyingMenu(true);
    setError('');
    try {
      await api.post(`/daily-logs/${selectedDate}/copy-from`);
      await reloadDailyLog(selectedDate);
      refreshTrackerData();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menyalin menu kemarin.');
    } finally {
      setCopyingMenu(false);
    }
  };

  const handleUpdateServings = async (item) => {
    if (updatingItemRef.current !== null) return;

    const servings = Number(servingsDrafts[item.id] ?? item.servings);
    if (!Number.isFinite(servings) || servings < 0.1 || servings > 50) {
      setError('Porsi harus berada di antara 0,1 dan 50.');
      return;
    }
    if (servings === Number(item.servings)) {
      setServingsDrafts((current) => {
        const next = { ...current };
        delete next[item.id];
        return next;
      });
      return;
    }

    updatingItemRef.current = item.id;
    setUpdatingItemId(item.id);
    setError('');
    try {
      await api.patch(`/meal-items/${item.id}`, { servings });
      setServingsDrafts((current) => {
        const next = { ...current };
        delete next[item.id];
        return next;
      });
      await reloadDailyLog(selectedDate);
      refreshTrackerData();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memperbarui jumlah porsi.');
    } finally {
      updatingItemRef.current = null;
      setUpdatingItemId(null);
    }
  };

  const handleAdvisorQuickAdd = async (recommendation) => {
    setError('');
    try {
      const { data } = await api.post('/meals/items', {
        date: selectedDate,
        meal_name: quickMeal,
        food_item_id: recommendation.food_item.id,
        servings: recommendation.suggested_servings,
      });
      setDailyLog(data.daily_log);
      refreshTrackerData();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menambahkan rekomendasi makanan.');
    }
  };

  const handleBudgetOptimizerApplied = (updatedLog) => {
    setDailyLog(updatedLog);
    refreshTrackerData();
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
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#09090B]">
            Catatan Harian
          </h1>
          <p className="text-xs text-[#71717A] mt-0.5">{formatDateLong(selectedDate)}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleDateChange(todayStr)}
            className={`min-h-[36px] px-3 rounded-[4px] border text-xs font-medium transition-colors cursor-pointer ${
              selectedDate === todayStr
                ? 'bg-[#09090B] text-white border-[#09090B]'
                : 'bg-[#FFFFFF] text-[#52525B] border-[#E4E4E7] hover:bg-[#F4F4F5]'
            }`}
          >
            Hari Ini
          </button>
          <button
            type="button"
            onClick={() => handleDateChange(yesterdayStr)}
            className={`min-h-[36px] px-3 rounded-[4px] border text-xs font-medium transition-colors cursor-pointer ${
              selectedDate === yesterdayStr
                ? 'bg-[#09090B] text-white border-[#09090B]'
                : 'bg-[#FFFFFF] text-[#52525B] border-[#E4E4E7] hover:bg-[#F4F4F5]'
            }`}
          >
            Kemarin
          </button>
          <div className="relative">
            <Calendar className="w-3.5 h-3.5 text-[#71717A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              aria-label="Pilih tanggal"
              value={selectedDate}
              onChange={(e) => e.target.value && handleDateChange(e.target.value)}
              className="min-h-[36px] pl-8 pr-2.5 rounded-[4px] border border-[#E4E4E7] bg-[#FFFFFF] text-xs font-mono-num font-medium text-[#09090B] focus:outline-none focus:border-[#09090B]"
            />
          </div>
          <button
            type="button"
            onClick={handleCopyYesterday}
            disabled={copyingMenu}
            className="min-h-[36px] px-3 rounded-[4px] border border-[#E4E4E7] bg-[#FFFFFF] text-xs font-medium text-[#52525B] hover:bg-[#F4F4F5] hover:border-[#09090B] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-wait"
          >
            {copyingMenu ? (
              <LoaderCircle className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copyingMenu ? 'Menyalin...' : 'Salin Menu Kemarin'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="px-3.5 py-2.5 rounded-[4px] bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#DC2626]"
        >
          {error}
        </div>
      )}

      <WeeklyProteinSummaryCard
        endDate={selectedDate}
        refreshTrigger={dataRefreshTrigger}
      />

      {/* Asymmetric Split-Pane Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT PANE (8 cols): Inline Quick-Log Bar + Unified Meal Ledger */}
        <div className="lg:col-span-8 space-y-4 min-w-0">
          {/* Inline Quick-Log Bar */}
          <form onSubmit={handleQuickLogSubmit} className="bg-[#F4F4F5] border border-[#E4E4E7] rounded-[6px] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#E4E4E7] bg-[#FFFFFF] flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#09090B]">Catat Cepat Makanan</span>
              <button
                type="button"
                onClick={() => {
                  setModalMealName(quickMeal);
                  setModalOpen(true);
                }}
                className="text-xs font-medium text-[#C2410C] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Search className="w-3 h-3" />
                <span>Cari di katalog</span>
              </button>
            </div>

            <div className="p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
              <div className="sm:col-span-3">
                <label htmlFor="ql-meal" className="block text-[11px] font-medium text-[#52525B] mb-1">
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
                <label htmlFor="ql-food" className="block text-[11px] font-medium text-[#52525B] mb-1">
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
                <label htmlFor="ql-servings" className="block text-[11px] font-medium text-[#52525B] mb-1">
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
              <div className="px-4 py-2 border-t border-[#E4E4E7] bg-[#FFFFFF] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num text-[#52525B]">
                <span>
                  Setara {formatNumber(selectedQuickFood.serving_size * quickServingsNum, 1)}{' '}
                  {selectedQuickFood.serving_unit}
                </span>
                <div className="flex items-center gap-3">
                  <span>{formatNumber(selectedQuickFood.calories * quickServingsNum, 0)} kkal</span>
                  <span className="text-[#C2410C] font-semibold">
                    {formatNumber(selectedQuickFood.protein * quickServingsNum, 1)}g P
                  </span>
                  <span>{formatNumber(selectedQuickFood.carbs * quickServingsNum, 1)}g K</span>
                  <span>{formatNumber(selectedQuickFood.fat * quickServingsNum, 1)}g L</span>
                  <strong className="text-[#09090B]">
                    {formatRupiah(selectedQuickFood.price * quickServingsNum)}
                  </strong>
                </div>
              </div>
            )}
          </form>

          {/* Unified Meal Ledger */}
          {loading && !dailyLog ? (
            <div className="bg-[#F4F4F5] border border-[#E4E4E7] rounded-[6px] h-64 animate-pulse" />
          ) : (
            <section aria-label="Daftar waktu makan" className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-[6px] overflow-hidden">
              {MEAL_SECTIONS.map((mealName, sectionIdx) => {
                const meal = mealsByName[mealName];
                const items = meal?.items || [];
                const mealCalories = items.reduce((acc, it) => acc + Number(it.calories || 0), 0);
                const mealProtein = items.reduce((acc, it) => acc + Number(it.protein || 0), 0);
                const mealCost = items.reduce((acc, it) => acc + Number(it.cost || 0), 0);

                return (
                  <div
                    key={mealName}
                    className={sectionIdx > 0 ? 'border-t border-[#E4E4E7]' : ''}
                  >
                    <div className="px-4 py-2 bg-[#F4F4F5] border-b border-[#E4E4E7] flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-baseline gap-x-3">
                        <h2 className="text-[13px] font-semibold text-[#09090B]">{mealName}</h2>
                        <span className="text-[11px] font-mono-num text-[#71717A]">
                          {formatNumber(mealCalories, 0)} kkal ·{' '}
                          <span className="text-[#C2410C] font-medium">
                            {formatNumber(mealProtein, 1)}g P
                          </span>{' '}
                          · {formatRupiah(mealCost)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleFocusQuickLogForMeal(mealName)}
                        className="min-h-[28px] px-2 rounded-[4px] border border-[#E4E4E7] bg-[#FFFFFF] hover:bg-[#F4F4F5] hover:border-[#09090B] hover:text-[#09090B] text-[11px] font-medium text-[#09090B] inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Pilih</span>
                      </button>
                    </div>

                    {items.length === 0 ? (
                      <div className="px-4 py-2 text-xs text-[#71717A]">
                        Belum ada item tercatat.
                      </div>
                    ) : (
                      <div className="divide-y divide-[#E4E4E7]">
                        {items.map((item) => (
                          <div
                            key={item.id}
                            className="px-4 py-2 flex items-center justify-between gap-3 hover:bg-[#F4F4F5]/60 transition-colors"
                          >
                            <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-3">
                              <div className="min-w-0 flex items-baseline gap-2">
                                <span className="text-[13px] font-medium text-[#09090B] truncate">
                                  {item.food_name_snapshot}
                                </span>
                                <span className="text-[11px] font-mono-num text-[#71717A] shrink-0">
                                  <input
                                    type="number"
                                    step="0.5"
                                    min="0.1"
                                    max="50"
                                    aria-label={`Porsi ${item.food_name_snapshot}`}
                                    value={servingsDrafts[item.id] ?? item.servings}
                                    onChange={(event) =>
                                      setServingsDrafts((current) => ({
                                        ...current,
                                        [item.id]: event.target.value,
                                      }))
                                    }
                                    onBlur={() => handleUpdateServings(item)}
                                    onKeyDown={(event) => {
                                      if (event.key === 'Enter') {
                                        event.preventDefault();
                                        handleUpdateServings(item);
                                        event.currentTarget.blur();
                                      }
                                    }}
                                    disabled={updatingItemId !== null}
                                    className="w-14 h-6 px-1 rounded-[3px] border border-[#E4E4E7] bg-[#FFFFFF] text-[11px] font-mono-num text-center text-[#71717A] focus:outline-none focus:border-[#09090B] disabled:opacity-60"
                                  />
                                  <span className="text-[11px] font-mono-num text-[#71717A]">x</span>
                                </span>
                              </div>

                              <div className="flex items-center gap-2.5 text-xs font-mono-num text-[#52525B] shrink-0">
                                <span>{formatNumber(item.calories, 0)} kkal</span>
                                <span className="text-[#C2410C] font-medium">
                                  {formatNumber(item.protein, 1)}g P
                                </span>
                                <span className="font-semibold text-[#09090B] min-w-[72px] text-right">
                                  {formatRupiah(item.cost)}
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={deletingId === item.id}
                              onClick={() => handleDeleteItem(item.id)}
                              aria-label={`Hapus ${item.food_name_snapshot}`}
                              className="h-7 w-7 rounded-[4px] border border-transparent hover:border-[#FECACA] hover:bg-[#FEF2F2] text-[#71717A] hover:text-[#DC2626] flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-50"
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

        {/* RIGHT PANE (4 cols, sticky): Receipt / Financial Terminal */}
        <div className="lg:col-span-4 lg:sticky lg:top-[72px] space-y-4">
          <aside
            aria-label="Telemetri Anggaran dan Makro"
            className="bg-[#F4F4F5] border border-[#E4E4E7] rounded-[6px] overflow-hidden"
          >
          <div className="px-4 py-2.5 border-b border-dashed border-[#D4D4D8] bg-[#FFFFFF] flex items-center justify-between">
            <h2 className="text-[11px] font-mono-num font-semibold uppercase tracking-widest text-[#09090B]">
              Ringkasan Hari Ini
            </h2>
            <span className="text-[11px] font-mono-num text-[#71717A]">{selectedDate}</span>
          </div>

          {/* Financial Telemetry */}
          <div className="p-4 border-b border-dashed border-[#D4D4D8] space-y-3">
            <div>
              <span className="text-[11px] font-mono-num uppercase tracking-wider text-[#52525B]">
                Sisa anggaran harian
              </span>
              <p
                className={`mt-0.5 text-2xl font-mono-num font-semibold tracking-tight ${
                  isOverBudget ? 'text-[#DC2626]' : 'text-[#09090B]'
                }`}
              >
                {isOverBudget ? '-' : ''}
                {formatRupiah(Math.abs(remainingBudget))}
              </p>
              <p className="mt-0.5 text-[11px] font-mono-num text-[#71717A]">
                Terpakai {formatRupiah(dailyLog?.total_cost)} /{' '}
                {formatRupiah(dailyLog?.target_budget)} ({budgetPct}%)
              </p>
              <div className="mt-2.5 h-[4px] w-full bg-[#E4E4E7] rounded-[1px] overflow-hidden">
                <div
                  className="h-full transition-all duration-200"
                  style={{
                    width: `${budgetPct}%`,
                    backgroundColor: isOverBudget ? '#DC2626' : '#09090B',
                  }}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-dashed border-[#D4D4D8] flex items-baseline justify-between">
              <span className="text-[11px] font-mono-num uppercase tracking-wider text-[#52525B]">
                Info tambahan: Biaya tiap 1 g protein
              </span>
              <span className="text-base font-mono-num font-semibold text-[#C2410C]">
                {costPerProtein !== null ? `${formatRupiah(costPerProtein)}/g` : '—'}
              </span>
            </div>
          </div>

          {/* Macro Telemetry */}
          <div className="divide-y divide-dashed divide-[#D4D4D8]">
            <TelemetryMeter
              label="Kalori"
              current={dailyLog?.total_calories || 0}
              target={dailyLog?.target_calories || 2000}
              unit="kkal"
              barColor="#09090B"
            />
            <TelemetryMeter
              label="Protein"
              current={dailyLog?.total_protein || 0}
              target={dailyLog?.target_protein || 150}
              unit="g"
              barColor="#EA580C"
            />
            <TelemetryMeter
              label="Karbohidrat"
              current={dailyLog?.total_carbs || 0}
              target={dailyLog?.target_carbs || 200}
              unit="g"
              barColor="#52525B"
            />
            <TelemetryMeter
              label="Lemak"
              current={dailyLog?.total_fat || 0}
              target={dailyLog?.target_fat || 65}
              unit="g"
              barColor="#71717A"
            />
          </div>
          </aside>
          <SmartAdvisorCard
            date={selectedDate}
            refreshTrigger={dataRefreshTrigger}
            onQuickAdd={handleAdvisorQuickAdd}
          />
          <BudgetOptimizerCard
            key={`${selectedDate}:${dataRefreshTrigger}`}
            date={selectedDate}
            refreshTrigger={dataRefreshTrigger}
            onApplied={handleBudgetOptimizerApplied}
          />
        </div>
      </div>

      {modalOpen && (
        <AddMealItemModal
          isOpen
          onClose={() => setModalOpen(false)}
          date={selectedDate}
          initialMealName={modalMealName}
          onSuccess={(updatedLog) => {
            setDailyLog(updatedLog);
            refreshTrackerData();
          }}
        />
      )}
    </div>
  );
}
