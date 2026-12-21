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
const SERVING_PRESETS = [0.5, 1, 1.5, 2];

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
        if (data.length > 0) {
          setSelectedFoodId(data[0].id);
        }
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
      return { calories: 0, protein: 0, carbs: 0, fat: 0, cost: 0, totalUnit: 0 };
    }
    return {
      calories: selectedFood.calories * numericServings,
      protein: selectedFood.protein * numericServings,
      carbs: selectedFood.carbs * numericServings,
      fat: selectedFood.fat * numericServings,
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#141614]/45 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-meal-modal-title"
      tabIndex={-1}
    >
      <div className="w-full sm:max-w-xl bg-white border border-[#dad7ce] rounded-t-[6px] sm:rounded-[6px] max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-[#dad7ce] bg-[#efede7]/50 flex items-center justify-between">
          <div className="flex items-baseline gap-2.5">
            <h2 id="add-meal-modal-title" className="text-sm font-semibold text-[#141614]">
              Tambah Makanan
            </h2>
            <span className="text-xs font-mono-num text-[#6e746e]">{date}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="h-8 w-8 rounded-[4px] border border-[#dad7ce] bg-white flex items-center justify-center text-[#474c47] hover:bg-[#efede7] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-4">
          {error && (
            <div className="px-3 py-2 rounded-[4px] bg-[#fef2f2] border border-[#fecaca] text-xs font-medium text-[#b91c1c]">
              {error}
            </div>
          )}

          {/* Waktu Makan */}
          <div>
            <span className="block text-xs font-medium text-[#474c47] mb-1.5">Waktu Makan</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {MEAL_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setMealName(option)}
                  className={`min-h-[36px] px-2.5 rounded-[4px] text-xs font-medium border transition-colors cursor-pointer ${
                    mealName === option
                      ? 'bg-[#141614] text-white border-[#141614]'
                      : 'bg-white text-[#474c47] border-[#dad7ce] hover:bg-[#efede7]'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          {/* Pilih Bahan */}
          <div>
            <label htmlFor="food-search" className="block text-xs font-medium text-[#474c47] mb-1.5">
              Pilih Bahan (urut efisiensi protein)
            </label>
            <div className="relative mb-2">
              <Search className="w-3.5 h-3.5 text-[#6e746e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="food-search"
                data-dialog-initial-focus
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari dada ayam, telur, tempe..."
                className="nb-input pl-8 text-[13px]"
              />
            </div>

            <div className="border border-[#dad7ce] rounded-[4px] max-h-48 overflow-y-auto divide-y divide-[#dad7ce]">
              {loadingFoods ? (
                <p className="p-3 text-xs text-[#6e746e]">Memuat daftar makanan...</p>
              ) : filteredFoods.length === 0 ? (
                <p className="p-3 text-xs text-[#6e746e]">Tidak ada bahan yang cocok.</p>
              ) : (
                filteredFoods.map((food) => {
                  const isSelected = food.id === selectedFoodId;
                  return (
                    <button
                      key={food.id}
                      type="button"
                      onClick={() => setSelectedFoodId(food.id)}
                      className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isSelected ? 'bg-[#eaf4ef]' : 'hover:bg-[#f5f4f0]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-semibold text-[#141614] truncate">
                            {food.name}
                          </span>
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-[2px] border border-[#dad7ce] bg-[#f5f4f0] text-[#474c47]">
                            {formatCategoryLabel(food.category)}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono-num text-[#6e746e] mt-0.5">
                          {formatNumber(food.serving_size, 0)}
                          {food.serving_unit}: {formatNumber(food.calories, 0)} kkal ·{' '}
                          {formatNumber(food.protein, 1)}g P · {formatRupiah(food.price)}
                        </p>
                      </div>
                      <div className="shrink-0 flex items-center gap-2">
                        <span className="text-[11px] font-mono-num font-semibold text-[#136f4a]">
                          {formatProteinPer10k(food.protein_per_1k * 10)} g protein / Rp 10.000
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#136f4a]" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Pengali Porsi */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="servings-input" className="text-xs font-medium text-[#474c47]">
                  Pengali Porsi
                </label>
                {selectedFood && (
                  <span className="text-[11px] font-mono-num text-[#141614]">
                    = {formatNumber(preview.totalUnit, 1)} {selectedFood.serving_unit}
                  </span>
                )}
              </div>
              <input
                id="servings-input"
                type="number"
                step="0.05"
                min="0.05"
                max="100"
                required
                value={servings}
                onChange={(e) => setServings(e.target.value)}
                className="nb-input font-mono-num font-semibold"
              />
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {SERVING_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setServings(String(preset))}
                  className={`min-h-[40px] rounded-[4px] border text-xs font-mono-num font-medium cursor-pointer ${
                    Number(servings) === preset
                      ? 'bg-[#141614] text-white border-[#141614]'
                      : 'bg-white text-[#474c47] border-[#dad7ce] hover:bg-[#efede7]'
                  }`}
                >
                  {preset}x
                </button>
              ))}
            </div>
          </div>

          {/* Preview Strip */}
          <div className="border border-[#dad7ce] rounded-[4px] bg-[#f5f4f0] grid grid-cols-5 divide-x divide-[#dad7ce] font-mono-num">
            <div className="p-2.5">
              <p className="text-[10px] text-[#6e746e] font-sans">Kalori</p>
              <p className="text-xs font-semibold text-[#141614]">
                {formatNumber(preview.calories, 0)}
              </p>
            </div>
            <div className="p-2.5">
              <p className="text-[10px] text-[#6e746e] font-sans">Protein</p>
              <p className="text-xs font-semibold text-[#136f4a]">
                {formatNumber(preview.protein, 1)}g
              </p>
            </div>
            <div className="p-2.5">
              <p className="text-[10px] text-[#6e746e] font-sans">Karbo</p>
              <p className="text-xs font-semibold text-[#141614]">
                {formatNumber(preview.carbs, 1)}g
              </p>
            </div>
            <div className="p-2.5">
              <p className="text-[10px] text-[#6e746e] font-sans">Lemak</p>
              <p className="text-xs font-semibold text-[#141614]">
                {formatNumber(preview.fat, 1)}g
              </p>
            </div>
            <div className="p-2.5">
              <p className="text-[10px] text-[#6e746e] font-sans">Biaya</p>
              <p className="text-xs font-semibold text-[#141614] truncate">
                {formatRupiah(preview.cost)}
              </p>
            </div>
          </div>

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
