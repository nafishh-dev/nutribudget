import { useState } from 'react';
import { CheckCircle2, Save } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/useAuth';

const SETTINGS_FIELDS = [
  'daily_calorie_target',
  'daily_budget_target',
  'daily_protein_target',
  'daily_carbs_target',
  'daily_fat_target',
  'current_weight',
  'target_weight',
];

const REQUIRED_FIELDS = [
  'daily_calorie_target',
  'daily_budget_target',
  'daily_protein_target',
  'daily_carbs_target',
  'daily_fat_target',
];

const FIELD_CONFIG = {
  daily_calorie_target: {
    id: 'st-cal',
    label: 'Energi dari makanan per hari (kkal)',
    help: 'Contoh: 2.000 kkal. Gunakan patokan harian Anda.',
    min: 500,
    max: 10000,
  },
  daily_budget_target: {
    id: 'st-bud',
    label: 'Batas belanja makanan per hari (Rp)',
    help: 'Contoh: Rp 50.000 untuk batas belanja hari ini.',
    min: 0,
    step: 1000,
  },
  daily_protein_target: {
    id: 'st-pro',
    label: 'Protein per hari (g)',
    help: 'Contoh: 150 g. Target ini bisa diubah kapan saja.',
    min: 10,
    max: 1000,
    step: 0.5,
  },
  daily_carbs_target: {
    id: 'st-carb',
    label: 'Karbohidrat per hari (g)',
    help: 'Contoh: 200 g. Karbohidrat banyak terdapat pada nasi, roti, dan kentang.',
    min: 0,
    max: 1500,
    step: 0.5,
  },
  daily_fat_target: {
    id: 'st-fat',
    label: 'Lemak per hari (g)',
    help: 'Contoh: 65 g. Lemak juga terdapat pada minyak, telur, dan kacang.',
    min: 0,
    max: 500,
    step: 0.5,
  },
  current_weight: {
    id: 'st-cw',
    label: 'Berat saat ini (kg)',
    help: 'Contoh: 65.5 kg. Boleh dikosongkan jika belum ingin mencatat.',
    min: 20,
    max: 400,
    step: 0.1,
  },
  target_weight: {
    id: 'st-tw',
    label: 'Berat yang ingin dicapai (kg)',
    help: 'Contoh: 60 kg. Boleh dikosongkan jika belum punya tujuan.',
    min: 20,
    max: 400,
    step: 0.1,
  },
};

const FIELD_GROUPS = [
  {
    title: 'Target harian',
    fields: [
      'daily_calorie_target',
      'daily_protein_target',
      'daily_carbs_target',
      'daily_fat_target',
    ],
  },
  { title: 'Anggaran harian', fields: ['daily_budget_target'] },
  { title: 'Berat badan', fields: ['current_weight', 'target_weight'] },
];

function SettingsForm({ user }) {
  const { setUser } = useAuth();
  const [form, setForm] = useState(() => ({
    daily_calorie_target: user ? String(user.daily_calorie_target ?? 2000) : '',
    daily_protein_target: user ? String(user.daily_protein_target ?? 150) : '',
    daily_carbs_target: user ? String(user.daily_carbs_target ?? 200) : '',
    daily_fat_target: user ? String(user.daily_fat_target ?? 65) : '',
    daily_budget_target: user ? String(user.daily_budget_target ?? 50000) : '',
    current_weight: user?.current_weight != null ? String(user.current_weight) : '',
    target_weight: user?.target_weight != null ? String(user.target_weight) : '',
  }));
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});

  const getFieldError = (field) => {
    const fieldError = errors[field];
    return Array.isArray(fieldError) ? fieldError[0] : fieldError;
  };

  const handleFieldChange = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setSavedMsg('');
    setError('');
    setErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSavedMsg('');
    setError('');
    setErrors({});

    const validationErrors = {};
    for (const field of REQUIRED_FIELDS) {
      if (form[field].trim() === '') {
        validationErrors[field] = 'Isi bagian ini sebelum menyimpan.';
      } else if (!Number.isFinite(Number(form[field]))) {
        validationErrors[field] = 'Masukkan angka yang valid.';
      }
    }

    for (const field of ['current_weight', 'target_weight']) {
      if (form[field] !== '' && !Number.isFinite(Number(form[field]))) {
        validationErrors[field] = 'Masukkan angka yang valid atau kosongkan bagian ini.';
      }
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setError('Periksa kembali isian yang ditandai sebelum menyimpan.');
      return;
    }

    setSaving(true);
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
      setSavedMsg('Perubahan berhasil disimpan.');
    } catch (err) {
      const data = err.response?.data;
      const apiErrors =
        err.response?.status === 422 && data?.errors && typeof data.errors === 'object'
          ? data.errors
          : null;

      if (apiErrors && Object.keys(apiErrors).length > 0) {
        setErrors(apiErrors);
        const hasMappedError = SETTINGS_FIELDS.some((field) => apiErrors[field]);
        setError(
          data?.message ||
            (hasMappedError
              ? 'Ada isian yang perlu diperbaiki. Lihat pesan di bawah kolom terkait.'
              : 'Perubahan belum berhasil disimpan.')
        );
      } else {
        setError(data?.message || 'Perubahan belum berhasil disimpan. Coba lagi.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#09090B] sm:text-2xl">
          Pengaturan harian
        </h1>
        <p className="mt-0.5 text-xs text-[#71717A]">
          Atur patokan makan, belanja, dan berat badan. Perubahan berlaku untuk catatan hari ini
          dan berikutnya.
        </p>
      </div>

      {savedMsg && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-[4px] border border-[#EA580C]/30 bg-[#FFF7ED] px-3.5 py-2.5 text-xs font-medium text-[#C2410C]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-[4px] border border-[#fecaca] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#DC2626]"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="nb-panel overflow-hidden">
        {FIELD_GROUPS.map((group, groupIndex) => (
          <section key={group.title} aria-labelledby={`settings-group-${groupIndex}`}>
            <div
              className={`border-b border-[#E4E4E7] bg-[#F4F4F5]/60 px-4 py-3 sm:px-5 ${
                groupIndex > 0 ? 'border-t' : ''
              }`}
            >
              <h2
                id={`settings-group-${groupIndex}`}
                className="text-xs font-semibold uppercase tracking-wider text-[#52525B]"
              >
                {group.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5">
              {group.fields.map((field) => {
                const config = FIELD_CONFIG[field];
                const fieldError = getFieldError(field);
                const helpId = `${config.id}-help`;
                const errorId = `${config.id}-error`;

                return (
                  <div key={field}>
                    <label
                      htmlFor={config.id}
                      className="mb-1 block text-xs font-medium text-[#09090B]"
                    >
                      {config.label}
                    </label>
                    <input
                      id={config.id}
                      type="number"
                      min={config.min}
                      max={config.max}
                      step={config.step}
                      required={REQUIRED_FIELDS.includes(field)}
                      aria-required={REQUIRED_FIELDS.includes(field)}
                      aria-invalid={Boolean(fieldError)}
                      aria-describedby={`${helpId}${fieldError ? ` ${errorId}` : ''}`}
                      value={form[field]}
                      onChange={(event) => handleFieldChange(field, event.target.value)}
                      className="nb-input font-mono-num font-semibold"
                    />
                    <p id={helpId} className="mt-1 text-xs leading-relaxed text-[#71717A]">
                      {config.help}
                    </p>
                    {fieldError && (
                      <p id={errorId} role="alert" className="mt-1 text-xs text-[#DC2626]">
                        {fieldError}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}

        <div className="flex justify-end border-t border-[#E4E4E7] bg-[#FFFFFF] px-4 py-3.5 sm:px-5">
          <button type="submit" disabled={saving} className="nb-btn-primary w-full sm:w-auto">
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Menyimpan...' : 'Simpan perubahan'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  return <SettingsForm key={user?.id ?? 'no-user'} user={user} />;
}
