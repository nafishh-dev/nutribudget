import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import api from '../api/client';
import {
  formatCategoryLabel,
  formatNumber,
  formatProteinPer10k,
  formatRupiah,
} from '../utils/format';

const MEAL_OPTIONS = ['Sarapan', 'Makan Siang', 'Makan Malam', 'Snack'];
const SERVING_PRESETS = [
  { value: 0.5, label: '½' },
  { value: 1, label: '1' },
  { value: 1.5, label: '1½' },
  { value: 2, label: '2' },
];

export default function AddMealItemModal({
  isOpen,
  onClose,
  date,
  initialMealName = 'Sarapan',
  onSuccess,
}) {
  const [foods, setFoods] = useState([]);
  const [loadingFoods, setLoadingFoods] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedFoodId, setSelectedFoodId] = useState(null);
  const [mealName, setMealName] = useState(initialMealName);
  const [servings, setServings] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const trigger = document.activeElement;
    const dialog = dialogRef.current;
    const initialFocus =
      dialog?.querySelector('[data-dialog-initial-focus]') ||
      dialog?.querySelector('button:not([disabled]), input:not([disabled])');
    (initialFocus || dialog)?.focus();

    return () => {
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const dialog = dialogRef.current;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (!submitting) onClose();
        return;
      }

      if (event.key !== 'Tab' || !dialog) return;
      const focusable = dialog.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last || !dialog.contains(document.activeElement))
      ) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, submitting]);

  useEffect(() => {
    let active = true;
    api
      .get('/food-items', { params: { sort: 'best_protein_value' } })
      .then(({ data }) => {
        if (!active) return;
        setFoods(data);
      })
      .catch(() => {
        if (active) setError('Gagal memuat katalog bahan makanan.');
      })
      .finally(() => {
        if (active) setLoadingFoods(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredFoods = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return foods;
    return foods.filter(
      (f) => f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q)
    );
  }, [foods, search]);

  const selectedFood = useMemo(
    () => foods.find((f) => f.id === selectedFoodId) || null,
    [foods, selectedFoodId]
  );

  const numericServings = Math.max(0, Number(servings) || 0);

  const preview = useMemo(() => {
    if (!selectedFood || numericServings <= 0) {
      return {
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        fiber: 0,
        cost: 0,
        totalUnit: 0,
      };
    }
    return {
      calories: selectedFood.calories * numericServings,
      protein: selectedFood.protein * numericServings,
      carbs: selectedFood.carbs * numericServings,
      fat: selectedFood.fat * numericServings,
      fiber: Number(selectedFood.fiber || 0) * numericServings,
      cost: selectedFood.price * numericServings,
      totalUnit: selectedFood.serving_size * numericServings,
    };
  }, [selectedFood, numericServings]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFood || numericServings <= 0) {
      setError('Pilih bahan makanan dan masukkan jumlah porsi lebih dari 0.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const { data } = await api.post('/meals/items', {
        date,
        meal_name: mealName,
        food_item_id: selectedFood.id,
        servings: numericServings,
      });
      onSuccess(data.daily_log);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menambahkan makanan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#09090B]/45 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-meal-modal-title"
      tabIndex={-1}
    >
      <div className="w-full sm:max-w-xl bg-[#FFFFFF] border border-[#E4E4E7] rounded-t-[6px] sm:rounded-[6px] max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E4E4E7] bg-[#F4F4F5] flex items-center justify-between">
          <div className="flex items-baseline gap-2.5">
            <h2 id="add-meal-modal-title" className="text-sm font-semibold text-[#09090B]">
              Tambah Makanan
            </h2>
            <span className="text-xs font-mono-num text-[#71717A]">{date}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="h-8 w-8 rounded-[4px] border border-[#E4E4E7] bg-[#FFFFFF] flex items-center justify-center text-[#52525B] hover:bg-[#F4F4F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-4">
          {error && (
            <div role="alert" className="px-3 py-2 rounded-[4px] bg-[#FFF7ED] border border-[#EA580C] text-xs font-medium text-[#C2410C]">
              {error}
            </div>
          )}

          {/* Waktu Makan */}
          <div>
            <span className="block text-xs font-medium text-[#52525B] mb-1.5">Waktu Makan</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {MEAL_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setMealName(option)}
                  aria-pressed={mealName === option}
                  className={`min-h-[36px] px-2.5 rounded-[4px] text-xs font-medium border transition-colors cursor-pointer ${
                    mealName === option
                      ? 'bg-[#09090B] text-[#FFFFFF] border-[#09090B]'
                      : 'bg-[#FFFFFF] text-[#52525B] border-[#E4E4E7] hover:bg-[#F4F4F5]'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          {/* Pilih Bahan */}
          <div>
            <label htmlFor="food-search" className="block text-xs font-medium text-[#52525B] mb-1.5">
              Cari dan pilih makanan
            </label>
            <div className="relative mb-2">
              <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="food-search"
                data-dialog-initial-focus
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari dada ayam, telur, tempe..."
                className="nb-input !pl-10 text-[13px]"
              />
            </div>

            <div className="border border-[#E4E4E7] rounded-[4px] max-h-48 overflow-y-auto divide-y divide-[#E4E4E7]">
              {loadingFoods ? (
                <p className="p-3 text-xs text-[#71717A]">Memuat daftar makanan...</p>
              ) : filteredFoods.length === 0 ? (
                <p className="p-3 text-xs text-[#71717A]">Tidak ada makanan yang cocok.</p>
              ) : (
                filteredFoods.map((food) => {
                  const isSelected = food.id === selectedFoodId;
                  return (
                    <button
                      key={food.id}
                      type="button"
                      onClick={() => setSelectedFoodId(food.id)}
                      aria-pressed={isSelected}
                      className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isSelected ? 'bg-[#FFF7ED]' : 'hover:bg-[#F4F4F5]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-semibold text-[#09090B] truncate">
                            {food.name}
                          </span>
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-[2px] border border-[#E4E4E7] bg-[#F4F4F5] text-[#52525B]">
                            {formatCategoryLabel(food.category)}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono-num text-[#71717A] mt-0.5">
                          {formatNumber(food.serving_size, 0)}
                          {food.serving_unit}: {formatNumber(food.calories, 0)} kkal ·{' '}
                          {formatNumber(food.protein, 1)}g P · {formatRupiah(food.price)}
                        </p>
                      </div>
                      <div className="shrink-0 flex items-center gap-2">
                        <span className="text-[11px] font-mono-num font-semibold text-[#C2410C]">
                          {formatProteinPer10k(food.protein_per_1k * 10)} g protein / Rp 10.000
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#C2410C]" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="space-y-2">
            {selectedFood ? (
              <p className="text-xs text-[#52525B]">
                1 porsi ={' '}
                <span className="font-mono-num font-semibold text-[#09090B]">
                  {formatNumber(selectedFood.serving_size, 1)} {selectedFood.serving_unit}
                </span>{' '}
                · {formatNumber(selectedFood.calories, 0)} kkal per porsi
              </p>
            ) : (
              <p className="text-xs text-[#71717A]">Pilih makanan untuk melihat acuan porsinya.</p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="servings-input" className="text-xs font-medium text-[#52525B]">
                    Jumlah porsi
                  </label>
                  {selectedFood && (
                    <span className="text-[11px] font-mono-num font-semibold text-[#09090B]">
                      = {formatNumber(preview.totalUnit, 1)} {selectedFood.serving_unit}
                    </span>
                  )}
                </div>
                <input
                  id="servings-input"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="100"
                  required
                  value={servings}
                  onChange={(e) => setServings(e.target.value)}
                  className="nb-input font-mono-num font-semibold"
                />
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {SERVING_PRESETS.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setServings(String(value))}
                    aria-pressed={Number(servings) === value}
                    className={`min-h-[40px] rounded-[4px] border text-sm font-mono-num font-medium cursor-pointer ${
                      Number(servings) === value
                        ? 'bg-[#09090B] text-[#FFFFFF] border-[#09090B]'
                        : 'bg-[#FFFFFF] text-[#52525B] border-[#E4E4E7] hover:bg-[#F4F4F5]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <section aria-label="Pratinjau makanan" className="border border-[#E4E4E7] rounded-[4px] bg-[#F4F4F5] p-3">
            <h3 className="text-xs font-semibold text-[#09090B] mb-2">
              {selectedFood ? 'Pratinjau jumlah ini' : 'Pratinjau'}
            </h3>
            {selectedFood ? (
              <>
                <p className="text-[11px] font-mono-num text-[#52525B] mb-2">
                  Total takaran:{' '}
                  <strong className="text-[#09090B]">
                    = {formatNumber(preview.totalUnit, 1)} {selectedFood.serving_unit}
                  </strong>
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-2 font-mono-num">
                  <div>
                    <p className="text-[10px] text-[#71717A] font-sans">Kalori</p>
                    <p className="text-xs font-semibold text-[#09090B]">{formatNumber(preview.calories, 0)} kkal</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#71717A] font-sans">Protein</p>
                    <p className="text-xs font-semibold text-[#C2410C]">{formatNumber(preview.protein, 1)} g</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#71717A] font-sans">Karbohidrat</p>
                    <p className="text-xs font-semibold text-[#09090B]">{formatNumber(preview.carbs, 1)} g</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#71717A] font-sans">Lemak</p>
                    <p className="text-xs font-semibold text-[#09090B]">{formatNumber(preview.fat, 1)} g</p>
                  </div>
                  {selectedFood.fiber !== null && selectedFood.fiber !== undefined && (
                    <div>
                      <p className="text-[10px] text-[#71717A] font-sans">Serat</p>
                      <p className="text-xs font-semibold text-[#09090B]">{formatNumber(preview.fiber, 1)} g</p>
                    </div>
                  )}
                  <div>
                    <p className="text-[10px] text-[#71717A] font-sans">Estimasi biaya</p>
                    <p className="text-xs font-semibold text-[#09090B]">{formatRupiah(preview.cost)}</p>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#71717A]">Pilih makanan untuk melihat gizi dan estimasi biayanya.</p>
            )}
          </section>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="nb-btn-secondary">
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || !selectedFood}
              className="nb-btn-primary"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{submitting ? 'Menyimpan...' : 'Simpan'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}