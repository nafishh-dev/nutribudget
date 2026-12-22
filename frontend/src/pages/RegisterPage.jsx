import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail, User } from 'lucide-react';
import { useAuth } from '../context/useAuth';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    daily_calorie_target: 2000,
    daily_protein_target: 150,
    daily_budget_target: 50000,
  });
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setGeneralError('');
    setSubmitting(true);

    try {
      const createdUser = await register({
        ...form,
        daily_calorie_target: Number(form.daily_calorie_target),
        daily_protein_target: Number(form.daily_protein_target),
        daily_budget_target: Number(form.daily_budget_target),
      });
      if (createdUser?.id != null) {
        localStorage.setItem(`nb_onboarding_pending_${createdUser.id}`, 'true');
      }
      navigate('/', { replace: true });
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) setErrors(data.errors);
      setGeneralError(data?.message || 'Gagal mendaftar. Periksa kembali isian Anda.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-[880px] grid grid-cols-1 md:grid-cols-12 border border-[#E4E4E7] rounded-[6px] bg-white overflow-hidden">
        {/* Left Editorial Context Pane */}
        <div className="md:col-span-5 bg-[#F4F4F5]/70 border-b md:border-b-0 md:border-r border-[#E4E4E7] p-6 sm:p-8 flex flex-col justify-between gap-8">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <Link to="/" className="inline-flex items-center gap-2.5 whitespace-nowrap">
                <span className="h-7 w-7 rounded-[4px] bg-[#09090B] text-white flex items-center justify-center font-mono-num font-semibold text-xs">
                  NB
                </span>
                <span className="font-semibold text-[15px] tracking-tight text-[#09090B]">
                  NutriBudget
                </span>
              </Link>
              <Link
                to="/"
                className="text-xs text-[#52525B] hover:text-[#09090B] transition-colors whitespace-nowrap"
              >
                ← Kembali ke beranda
              </Link>
            </div>

            <h1 className="mt-8 text-2xl font-semibold tracking-tight text-[#09090B] leading-snug">
              Atur target nutrisi dan anggaran sejak hari pertama.
            </h1>
            <p className="mt-2.5 text-[13px] text-[#52525B] leading-relaxed">
              Target ini jadi patokan harian Anda dan bisa diubah kapan saja.
            </p>
          </div>

          <dl className="border-t border-[#E4E4E7] pt-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <dt className="text-[#71717A]">Patokan Kalori</dt>
              <dd className="font-mono-num font-semibold text-[#09090B]">2.000 kkal</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#71717A]">Patokan Protein</dt>
              <dd className="font-mono-num font-semibold text-[#C2410C]">150 g</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#71717A]">Patokan Anggaran</dt>
              <dd className="font-mono-num font-semibold text-[#09090B]">Rp 50.000</dd>
            </div>
          </dl>
        </div>

        {/* Right Form Pane */}
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          <h2 className="text-base font-semibold text-[#09090B]">Daftar akun baru</h2>
          <p className="mt-1 text-[13px] text-[#52525B]">
            Target awal menjadi patokan harian dan bisa diubah kapan saja.
          </p>

          {generalError && (
            <div
              role="alert"
              className="mt-4 px-3 py-2.5 rounded-[4px] bg-[#FEF2F2] border border-[#fecaca] text-xs font-medium text-[#DC2626]"
            >
              {generalError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            <div>
              <label htmlFor="name" className="block text-xs font-medium text-[#09090B] mb-1">
                Nama Lengkap
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Nama Anda"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'name-error' : undefined}
                  className="nb-input !pl-10"
                />
              </div>
              {errors.name && (
                <p id="name-error" role="alert" className="mt-1 text-xs text-[#DC2626]">
                  {errors.name[0]}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="block text-xs font-medium text-[#09090B] mb-1">
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="nama@email.com"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  className="nb-input !pl-10"
                />
              </div>
              {errors.email && (
                <p id="email-error" role="alert" className="mt-1 text-xs text-[#DC2626]">
                  {errors.email[0]}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-medium text-[#09090B] mb-1">
                Kata sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                  placeholder="Minimal 6 karakter"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                  className="nb-input !pl-10"
                />
              </div>
              {errors.password && (
                <p id="password-error" role="alert" className="mt-1 text-xs text-[#DC2626]">
                  {errors.password[0]}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <div>
                <label htmlFor="reg-cal" className="block text-[11px] font-medium text-[#52525B] mb-1">
                  Kalori (kkal)
                </label>
                <input
                  id="reg-cal"
                  type="number"
                  min={500}
                  max={10000}
                  value={form.daily_calorie_target}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, daily_calorie_target: e.target.value }))
                  }
                  aria-invalid={Boolean(errors.daily_calorie_target)}
                  aria-describedby={
                    errors.daily_calorie_target ? 'reg-cal-error' : undefined
                  }
                  className="nb-input font-mono-num"
                />
                {errors.daily_calorie_target && (
                  <p id="reg-cal-error" role="alert" className="mt-1 text-xs text-[#DC2626]">
                    {errors.daily_calorie_target[0]}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="reg-pro" className="block text-[11px] font-medium text-[#52525B] mb-1">
                  Protein (g)
                </label>
                <input
                  id="reg-pro"
                  type="number"
                  min={10}
                  max={1000}
                  value={form.daily_protein_target}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, daily_protein_target: e.target.value }))
                  }
                  aria-invalid={Boolean(errors.daily_protein_target)}
                  aria-describedby={
                    errors.daily_protein_target ? 'reg-pro-error' : undefined
                  }
                  className="nb-input font-mono-num"
                />
                {errors.daily_protein_target && (
                  <p id="reg-pro-error" role="alert" className="mt-1 text-xs text-[#DC2626]">
                    {errors.daily_protein_target[0]}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="reg-bud" className="block text-[11px] font-medium text-[#52525B] mb-1">
                  Anggaran (Rp)
                </label>
                <input
                  id="reg-bud"
                  type="number"
                  min={0}
                  step={1000}
                  value={form.daily_budget_target}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, daily_budget_target: e.target.value }))
                  }
                  aria-invalid={Boolean(errors.daily_budget_target)}
                  aria-describedby={
                    errors.daily_budget_target ? 'reg-bud-error' : undefined
                  }
                  className="nb-input font-mono-num"
                />
                {errors.daily_budget_target && (
                  <p id="reg-bud-error" role="alert" className="mt-1 text-xs text-[#DC2626]">
                    {errors.daily_budget_target[0]}
                  </p>
                )}
              </div>
            </div>
            <p className="text-xs text-[#71717A]">
              Target awal ini bisa diubah kapan saja di Pengaturan.
            </p>

            <button type="submit" disabled={submitting} className="w-full nb-btn-primary">
              <span>{submitting ? 'Membuat akun...' : 'Buat Akun'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-5 pt-4 border-t border-[#E4E4E7] text-center text-xs text-[#52525B]">
            Sudah punya akun?{' '}
            <Link to="/login" className="font-semibold text-[#C2410C] hover:underline">
              Masuk di sini
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
