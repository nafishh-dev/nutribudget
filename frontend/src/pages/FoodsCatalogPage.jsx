import { useEffect, useRef, useState } from 'react';
import { Award, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/useAuth';
import useDebounce from '../hooks/useDebounce';
import { formatNumber, formatRupiah } from '../utils/format';

const CATEGORIES = ['All', 'Protein', 'Carbs', 'Fats', 'Vegetable', 'Supplement', 'Other'];
const FORM_CATEGORIES = ['Protein', 'Carbs', 'Fats', 'Vegetable', 'Supplement', 'Other'];
const CATEGORY_LABELS = {
  All: 'Semua',
  Protein: 'Protein',
  Carbs: 'Karbohidrat',
  Fats: 'Lemak',
  Vegetable: 'Sayuran',
  Supplement: 'Suplemen',
  Other: 'Lainnya',
};

const formatCategoryLabel = (categoryValue) => CATEGORY_LABELS[categoryValue] || categoryValue;
const formatProteinPer10k = (protein, price) => formatNumber((protein / price) * 10000, 1);

const EMPTY_FORM = {
  name: '',
  category: 'Protein',
  serving_size: '100',
  serving_unit: 'g',
  calories: '',
  protein: '',
  carbs: '',
  fat: '',
  fiber: '',
  price: '',
};

function FormFieldError({ errors, field }) {
  const message = errors[field]?.[0];
  return message ? (
    <p role="alert" className="mt-1 text-xs font-medium text-[#C2410C]">
      {message}
    </p>
  ) : null;
}

export default function FoodsCatalogPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [category, setCategory] = useState('All');
  const [sortBestProtein, setSortBestProtein] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState('');
  const [catalogResult, setCatalogResult] = useState({
    key: null,
    foods: [],
    error: '',
  });

  const [formOpen, setFormOpen] = useState(false);
  const [editingFood, setEditingFood] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const deletingIdRef = useRef(null);
  const foodDialogRef = useRef(null);
  const foodDialogTriggerRef = useRef(null);

  useEffect(() => {
    if (!formOpen) return undefined;

    const dialog = foodDialogRef.current;
    const initialFocus =
      dialog?.querySelector('[data-dialog-initial-focus]') ||
      dialog?.querySelector('button:not([disabled]), input:not([disabled])');
    (initialFocus || dialog)?.focus();

    return () => {
      const trigger = foodDialogTriggerRef.current;
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
      foodDialogTriggerRef.current = null;
    };
  }, [formOpen]);

  useEffect(() => {
    if (!formOpen) return undefined;

    const dialog = foodDialogRef.current;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (!saving) setFormOpen(false);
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
  }, [formOpen, saving]);

  const normalizedSearch = debouncedSearch.trim();
  const requestKey = JSON.stringify([
    category,
    normalizedSearch,
    sortBestProtein,
    refreshKey,
  ]);
  const loading = catalogResult.key !== requestKey;
  const foods = loading ? [] : catalogResult.foods;
  const visibleError = error || (!loading ? catalogResult.error : '');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const params = {};
    if (category !== 'All') params.category = category;
    if (normalizedSearch) params.search = normalizedSearch;
    if (sortBestProtein) params.sort = 'best_protein_value';

    api
      .get('/food-items', { params, signal: controller.signal })
      .then(({ data }) => {
        if (active) setCatalogResult({ key: requestKey, foods: data, error: '' });
      })
      .catch(() => {
        if (active && !controller.signal.aborted) {
          setCatalogResult({
            key: requestKey,
            foods: [],
            error: 'Gagal memuat katalog bahan makanan.',
          });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [category, normalizedSearch, refreshKey, requestKey, sortBestProtein]);

  const openCreateModal = () => {
    foodDialogTriggerRef.current = document.activeElement;
    setEditingFood(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setFormOpen(true);
  };

  const openEditModal = (food) => {
    foodDialogTriggerRef.current = document.activeElement;
    setEditingFood(food);
    setForm({
      name: food.name,
      category: food.category,
      serving_size: String(food.serving_size),
      serving_unit: food.serving_unit,
      calories: String(food.calories),
      protein: String(food.protein),
      carbs: String(food.carbs),
      fat: String(food.fat),
      fiber: food.fiber !== null && food.fiber !== undefined ? String(food.fiber) : '',
      price: String(food.price),
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const handleSaveFood = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormErrors({});

    const payload = {
      name: form.name.trim(),
      category: form.category,
      serving_size: Number(form.serving_size),
      serving_unit: form.serving_unit.trim(),
      calories: Number(form.calories),
      protein: Number(form.protein),
      carbs: Number(form.carbs),
      fat: Number(form.fat),
      fiber: form.fiber === '' || form.fiber === null ? 0 : Number(form.fiber),
      price: Number(form.price),
    };

    try {
      if (editingFood) {
        await api.put(`/food-items/${editingFood.id}`, payload);
      } else {
        await api.post('/food-items', payload);
      }
      setFormOpen(false);
      setError('');
      setRefreshKey((current) => current + 1);
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) setFormErrors(data.errors);
      else setError(data?.message || 'Gagal menyimpan bahan makanan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFood = async (food) => {
    if (deletingIdRef.current !== null) return;
    if (!window.confirm(`Hapus bahan "${food.name}"?`)) return;
    deletingIdRef.current = food.id;
    setDeletingId(food.id);
    try {
      await api.delete(`/food-items/${food.id}`);
      setError('');
      setRefreshKey((current) => current + 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menghapus bahan makanan.');
    } finally {
      deletingIdRef.current = null;
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#09090B]">
            Katalog &amp; Efisiensi Bahan
          </h1>
          <p className="text-xs text-[#71717A] mt-0.5">
            Indeks kepadatan protein per Rp 1.000 dan manajemen bahan makanan kustom.
          </p>
        </div>

        <button type="button" onClick={openCreateModal} className="nb-btn-primary shrink-0">
          <Plus className="w-3.5 h-3.5" />
          <span>Tambah Bahan Kustom</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="nb-panel p-3.5 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              aria-label="Cari bahan makanan"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama bahan (mis. Dada Ayam, Tempe, Telur)..."
              className="nb-input pl-8 text-[13px]"
            />
          </div>

          <button
            type="button"
            onClick={() => setSortBestProtein((prev) => !prev)}
            aria-pressed={sortBestProtein}
            className={`min-h-[40px] px-3.5 rounded-[4px] border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
              sortBestProtein
                ? 'bg-[#FFF7ED] text-[#C2410C] border-[#EA580C]/40 font-semibold'
                : 'bg-white text-[#52525B] border-[#E4E4E7] hover:bg-[#F4F4F5]'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Paling Efisien (Gram Protein / Rp 1.000)</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[32px] px-2.5 rounded-[3px] text-xs font-medium border transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-[#09090B] text-white border-[#09090B]'
                  : 'bg-[#FFFFFF] text-[#52525B] border-[#E4E4E7] hover:bg-[#F4F4F5]'
              }`}
            >
              {formatCategoryLabel(cat)}
            </button>
          ))}
        </div>
      </div>

      {visibleError && (
        <div className="px-3.5 py-2.5 rounded-[4px] bg-[#FEF2F2] border border-[#fecaca] text-xs font-medium text-[#DC2626]">
          {visibleError}
        </div>
      )}

      {/* Ledger Table */}
      {loading ? (
        <div className="nb-panel h-56 animate-pulse" />
      ) : foods.length === 0 ? (
        <div className="nb-panel p-8 text-center text-xs text-[#71717A]">
          Tidak ada bahan makanan yang ditemukan.
        </div>
      ) : (
        <div className="nb-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="border-b border-[#E4E4E7] bg-[#F4F4F5]/70 text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
                  <th className="py-2.5 px-4">Bahan Makanan</th>
                  <th className="py-2.5 px-3">Porsi</th>
                  <th className="py-2.5 px-3 text-right">Kalori</th>
                  <th className="py-2.5 px-3 text-right">Protein</th>
                  <th className="py-2.5 px-3 text-right">Serat</th>
                  <th className="py-2.5 px-3 text-right">Harga</th>
                  <th className="py-2.5 px-3 text-right">Efisiensi</th>
                  <th className="py-2.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7] text-[13px]">
                {foods.map((food, idx) => {
                  const isOwner = !food.is_public && food.user_id === user?.id;
                  const rank = sortBestProtein ? idx + 1 : null;

                  return (
                    <tr key={food.id} className="hover:bg-[#FFFFFF]/70 transition-colors">
                      <td className="py-2.5 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {rank && rank <= 3 && (
                            <span
                              className={`text-[10px] font-mono-num font-semibold px-1.5 py-0.5 rounded-[2px] ${
                                rank === 1
                                  ? 'bg-[#C2410C] text-white'
                                  : 'bg-[#FFF7ED] text-[#C2410C] border border-[#EA580C]/30'
                              }`}
                            >
                              #{rank}
                            </span>
                          )}
                          <span className="font-medium text-[#09090B]">{food.name}</span>
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-[2px] border border-[#E4E4E7] bg-[#FFFFFF] text-[#52525B]">
                            {formatCategoryLabel(food.category)}
                          </span>
                          {isOwner && (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-[2px] border border-[#fde68a] bg-[#fffbeb] text-[#a16207]">
                              Kustom
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-xs font-mono-num text-[#52525B] whitespace-nowrap">
                        {formatNumber(food.serving_size, 0)} {food.serving_unit}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num whitespace-nowrap">
                        {formatNumber(food.calories, 0)} kkal
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#C2410C] whitespace-nowrap">
                        {formatNumber(food.protein, 1)}g
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-[#52525B] whitespace-nowrap">
                        {formatNumber(food.fiber ?? 0, 1)}g
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num whitespace-nowrap">
                        {formatRupiah(food.price)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num whitespace-nowrap">
                        <span className="font-semibold text-[#C2410C]">
                          {formatNumber(food.protein_per_1k, 1)}g/1rb
                        </span>
                        <span className="block text-[10px] text-[#71717A]">
                          {food.cost_per_protein ? `${formatRupiah(food.cost_per_protein)}/g` : '—'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        {isOwner ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(food)}
                              aria-label={`Edit ${food.name}`}
                              className="h-7 w-7 rounded-[4px] border border-[#E4E4E7] hover:bg-[#F4F4F5] text-[#52525B] inline-flex items-center justify-center cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteFood(food)}
                              disabled={deletingId === food.id}
                              aria-label={`Hapus ${food.name}`}
                              className="h-7 w-7 rounded-[4px] border border-[#E4E4E7] hover:bg-[#FEF2F2] hover:border-[#fecaca] text-[#52525B] hover:text-[#DC2626] inline-flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-[#71717A]">Publik</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Custom Food Modal */}
      {formOpen && (
        <div
          ref={foodDialogRef}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#09090B]/45 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="custom-food-modal-title"
          tabIndex={-1}
        >
          <div className="w-full sm:max-w-lg bg-white border border-[#E4E4E7] rounded-t-[6px] sm:rounded-[6px] max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E4E4E7] bg-[#F4F4F5]/50 flex items-center justify-between">
              <h2 id="custom-food-modal-title" className="text-sm font-semibold text-[#09090B]">
                {editingFood ? 'Edit Bahan Kustom' : 'Tambah Bahan Kustom'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Tutup"
                className="h-8 w-8 rounded-[4px] border border-[#E4E4E7] bg-white flex items-center justify-center text-[#52525B] hover:bg-[#F4F4F5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveFood} className="p-4 overflow-y-auto space-y-4">
              <section className="space-y-3 pb-4 border-b border-[#E4E4E7]">
                <h3 className="text-sm font-semibold text-[#09090B]">Identitas Bahan</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="cf-name" className="block text-xs font-medium text-[#09090B] mb-1">
                      Nama Bahan
                    </label>
                    <input
                      id="cf-name"
                      data-dialog-initial-focus
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Mis. Dada ayam"
                      className="nb-input"
                      aria-invalid={Boolean(formErrors.name)}
                    />
                    <FormFieldError errors={formErrors} field="name" />
                  </div>
                  <div>
                    <label htmlFor="cf-cat" className="block text-xs font-medium text-[#09090B] mb-1">
                      Kategori
                    </label>
                    <select
                      id="cf-cat"
                      value={form.category}
                      onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                      className="nb-input"
                    >
                      {FORM_CATEGORIES.map((categoryValue) => (
                        <option key={categoryValue} value={categoryValue}>
                          {formatCategoryLabel(categoryValue)}
                        </option>
                      ))}
                    </select>
                    <FormFieldError errors={formErrors} field="category" />
                  </div>
                </div>
              </section>

              <section className="space-y-3 pb-4 border-b border-[#E4E4E7]">
                <div>
                  <h3 className="text-sm font-semibold text-[#09090B]">Ukuran 1 Porsi Acuan</h3>
                  <p className="mt-1 text-xs text-[#52525B]">
                    Isi seluruh nilai gizi dan harga di bawah sesuai 1 porsi ini.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="cf-size" className="block text-xs font-medium text-[#09090B] mb-1">
                      Ukuran
                    </label>
                    <input
                      id="cf-size"
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={form.serving_size}
                      onChange={(e) => setForm((p) => ({ ...p, serving_size: e.target.value }))}
                      className="nb-input font-mono-num"
                      aria-invalid={Boolean(formErrors.serving_size)}
                    />
                    <FormFieldError errors={formErrors} field="serving_size" />
                  </div>
                  <div>
                    <label htmlFor="cf-unit" className="block text-xs font-medium text-[#09090B] mb-1">
                      Satuan
                    </label>
                    <input
                      id="cf-unit"
                      type="text"
                      required
                      value={form.serving_unit}
                      onChange={(e) => setForm((p) => ({ ...p, serving_unit: e.target.value }))}
                      placeholder="g / ml / butir"
                      className="nb-input"
                      aria-invalid={Boolean(formErrors.serving_unit)}
                    />
                    <FormFieldError errors={formErrors} field="serving_unit" />
                  </div>
                </div>
              </section>

              <section className="space-y-3 pb-4 border-b border-[#E4E4E7]">
                <div>
                  <h3 className="text-sm font-semibold text-[#09090B]">Kandungan Gizi per 1 Porsi</h3>
                  <p className="mt-1 text-xs text-[#52525B]">
                    Contoh label dada ayam 100 g: 165 kkal, protein 31 g, karbo 0 g, lemak 3,6 g, serat 0 g.
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label htmlFor="cf-cal" className="block text-xs font-medium text-[#09090B] mb-1">
                      Kalori (kkal)
                    </label>
                    <input
                      id="cf-cal"
                      type="number"
                      step="0.1"
                      min="0"
                      required
                      value={form.calories}
                      onChange={(e) => setForm((p) => ({ ...p, calories: e.target.value }))}
                      className="nb-input font-mono-num"
                      aria-invalid={Boolean(formErrors.calories)}
                    />
                    <FormFieldError errors={formErrors} field="calories" />
                  </div>
                  <div>
                    <label htmlFor="cf-pro" className="block text-xs font-medium text-[#09090B] mb-1">
                      Protein (g)
                    </label>
                    <input
                      id="cf-pro"
                      type="number"
                      step="0.1"
                      min="0"
                      required
                      value={form.protein}
                      onChange={(e) => setForm((p) => ({ ...p, protein: e.target.value }))}
                      className="nb-input font-mono-num"
                      aria-invalid={Boolean(formErrors.protein)}
                    />
                    <FormFieldError errors={formErrors} field="protein" />
                  </div>
                  <div>
                    <label htmlFor="cf-carb" className="block text-xs font-medium text-[#09090B] mb-1">
                      Karbohidrat (g)
                    </label>
                    <input
                      id="cf-carb"
                      type="number"
                      step="0.1"
                      min="0"
                      required
                      value={form.carbs}
                      onChange={(e) => setForm((p) => ({ ...p, carbs: e.target.value }))}
                      className="nb-input font-mono-num"
                      aria-invalid={Boolean(formErrors.carbs)}
                    />
                    <FormFieldError errors={formErrors} field="carbs" />
                  </div>
                  <div>
                    <label htmlFor="cf-fat" className="block text-xs font-medium text-[#09090B] mb-1">
                      Lemak (g)
                    </label>
                    <input
                      id="cf-fat"
                      type="number"
                      step="0.1"
                      min="0"
                      required
                      value={form.fat}
                      onChange={(e) => setForm((p) => ({ ...p, fat: e.target.value }))}
                      className="nb-input font-mono-num"
                      aria-invalid={Boolean(formErrors.fat)}
                    />
                    <FormFieldError errors={formErrors} field="fat" />
                  </div>
                  <div>
                    <label htmlFor="cf-fiber" className="block text-xs font-medium text-[#09090B] mb-1">
                      Serat (g) <span className="font-normal text-[#71717A]">opsional</span>
                    </label>
                    <input
                      id="cf-fiber"
                      type="number"
                      step="0.1"
                      min="0"
                      value={form.fiber}
                      onChange={(e) => setForm((p) => ({ ...p, fiber: e.target.value }))}
                      className="nb-input font-mono-num"
                      aria-invalid={Boolean(formErrors.fiber)}
                      aria-describedby={formErrors.fiber ? 'cf-fiber-error' : undefined}
                    />
                    {formErrors.fiber && (
                      <p id="cf-fiber-error" role="alert" className="mt-1 text-xs font-medium text-[#C2410C]">
                        {formErrors.fiber[0]}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              <section className="space-y-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#09090B]">Harga per 1 Porsi</h3>
                  <label htmlFor="cf-price" className="block text-xs font-medium text-[#09090B] mt-2 mb-1">
                    Harga (Rp)
                  </label>
                  <input
                    id="cf-price"
                    type="number"
                    step="100"
                    min="0"
                    required
                    value={form.price}
                    onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                    placeholder="Mis. 8500"
                    className="nb-input font-mono-num"
                    aria-invalid={Boolean(formErrors.price)}
                  />
                  <FormFieldError errors={formErrors} field="price" />
                </div>
                {Number(form.protein) > 0 && Number(form.price) > 0 && (
                  <p className="text-xs text-[#52525B]">
                    Efisiensi protein:{' '}
                    <strong className="font-mono-num text-[#C2410C]">
                      ~{formatProteinPer10k(Number(form.protein), Number(form.price))} g protein per Rp 10.000
                    </strong>
                  </p>
                )}
              </section>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="nb-btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" disabled={saving} className="nb-btn-primary">
                  {saving ? 'Menyimpan...' : editingFood ? 'Simpan Perubahan' : 'Simpan Bahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
