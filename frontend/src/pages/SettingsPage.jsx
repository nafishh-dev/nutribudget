import { useEffect, useState } from 'react';
import { CheckCircle2, Save } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function SettingsPage() {
  const { user, setUser } = useAuth();

  const [form, setForm] = useState({
    daily_calorie_target: '',
    daily_protein_target: '',
    daily_carbs_target: '',
    daily_fat_target: '',
    daily_budget_target: '',
    current_weight: '',
    target_weight: '',
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    setForm({
      daily_calorie_target: String(user.daily_calorie_target ?? 2000),
      daily_protein_target: String(user.daily_protein_target ?? 150),
      daily_carbs_target: String(user.daily_carbs_target ?? 200),
      daily_fat_target: String(user.daily_fat_target ?? 65),
      daily_budget_target: String(user.daily_budget_target ?? 50000),
      current_weight: user.current_weight != null ? String(user.current_weight) : '',
      target_weight: user.target_weight != null ? String(user.target_weight) : '',
    });
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    setError('');

    try {
      const payload = {
        daily_calorie_target: Number(form.daily_calorie_target),
        daily_protein_target: Number(form.daily_protein_target),
        daily_carbs_target: Number(form.daily_carbs_target),
        daily_fat_target: Number(form.daily_fat_target),
        daily_budget_target: Number(form.daily_budget_target),
        current_weight: form.current_weight !== '' ? Number(form.current_weight) : null,
        target_weight: form.target_weight !== '' ? Number(form.target_weight) : null,
      };

      const { data } = await api.put('/me/targets', payload);
      setUser(data.user);
      setSavedMsg('Target harian berhasil disimpan.');
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memperbarui target harian.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-4">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#141614]">
          Pengaturan Target Harian
        </h1>
        <p className="text-xs text-[#6e746e] mt-0.5">
          Target baru otomatis menjadi acuan untuk catatan harian berikutnya.
        </p>
      </div>

      {savedMsg && (
        <div className="px-3.5 py-2.5 rounded-[4px] bg-[#eaf4ef] border border-[#136f4a]/30 text-xs font-medium text-[#136f4a] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      {error && (
        <div className="px-3.5 py-2.5 rounded-[4px] bg-[#fef2f2] border border-[#fecaca] text-xs font-medium text-[#b91c1c]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="nb-panel overflow-hidden">
        <div className="px-5 py-3 border-b border-[#dad7ce] bg-[#efede7]/60">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#474c47]">
            Target Nutrisi &amp; Anggaran
          </h2>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="st-cal" className="block text-xs font-medium text-[#141614] mb-1">
              Target Kalori Harian (kkal)
            </label>
            <input
              id="st-cal"
              type="number"
              min={500}
              max={10000}
              required
              value={form.daily_calorie_target}
              onChange={(e) => setForm((p) => ({ ...p, daily_calorie_target: e.target.value }))}
              className="nb-input font-mono-num font-semibold"
            />
          </div>

          <div>
            <label htmlFor="st-bud" className="block text-xs font-medium text-[#141614] mb-1">
              Target Budget Harian (Rp)
            </label>
            <input
              id="st-bud"
              type="number"
              min={0}
              step={1000}
              required
              value={form.daily_budget_target}
              onChange={(e) => setForm((p) => ({ ...p, daily_budget_target: e.target.value }))}
              className="nb-input font-mono-num font-semibold"
            />
          </div>

          <div>
            <label htmlFor="st-pro" className="block text-xs font-medium text-[#141614] mb-1">
              Target Protein (g)
            </label>
            <input
              id="st-pro"
              type="number"
              min={10}
              max={1000}
              step="0.5"
              required
              value={form.daily_protein_target}
              onChange={(e) => setForm((p) => ({ ...p, daily_protein_target: e.target.value }))}
              className="nb-input font-mono-num font-semibold"
            />
          </div>

          <div>
            <label htmlFor="st-carb" className="block text-xs font-medium text-[#141614] mb-1">
              Target Karbohidrat (g)
            </label>
            <input
              id="st-carb"
              type="number"
              min={0}
              max={1500}
              step="0.5"
              required
              value={form.daily_carbs_target}
              onChange={(e) => setForm((p) => ({ ...p, daily_carbs_target: e.target.value }))}
              className="nb-input font-mono-num font-semibold"
            />
          </div>

          <div>
            <label htmlFor="st-fat" className="block text-xs font-medium text-[#141614] mb-1">
              Target Lemak (g)
            </label>
            <input
              id="st-fat"
              type="number"
              min={0}
              max={500}
              step="0.5"
              required
              value={form.daily_fat_target}
              onChange={(e) => setForm((p) => ({ ...p, daily_fat_target: e.target.value }))}
              className="nb-input font-mono-num font-semibold"
            />
          </div>
        </div>

        <div className="px-5 py-3 border-y border-[#dad7ce] bg-[#efede7]/60">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#474c47]">
            Target Berat Badan
          </h2>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="st-cw" className="block text-xs font-medium text-[#141614] mb-1">
              Berat Saat Ini (kg)
            </label>
            <input
              id="st-cw"
              type="number"
              step="0.1"
              min={20}
              max={400}
              value={form.current_weight}
              onChange={(e) => setForm((p) => ({ ...p, current_weight: e.target.value }))}
              className="nb-input font-mono-num font-semibold"
            />
          </div>

          <div>
            <label htmlFor="st-tw" className="block text-xs font-medium text-[#141614] mb-1">
              Target Berat Badan (kg)
            </label>
            <input
              id="st-tw"
              type="number"
              step="0.1"
              min={20}
              max={400}
              value={form.target_weight}
              onChange={(e) => setForm((p) => ({ ...p, target_weight: e.target.value }))}
              className="nb-input font-mono-num font-semibold"
            />
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[#dad7ce] bg-[#f5f4f0] flex justify-end">
          <button type="submit" disabled={saving} className="nb-btn-primary">
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Target'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
