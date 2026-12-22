import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/useAuth';

const DEMO_CREDENTIALS = { email: 'demo@nutribudget.test', password: 'password' };

export default function LoginPage() {
  const { login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [form, setForm] = useState(() =>
    location.state?.prefillDemo ? DEMO_CREDENTIALS : { email: '', password: '' }
  );
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setGeneralError('');
    setSubmitting(true);

    try {
      await login(form);
      navigate('/', { replace: true });
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) setErrors(data.errors);
      setGeneralError(data?.message || 'Gagal masuk. Periksa kembali email dan password Anda.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = () => {
    setForm(DEMO_CREDENTIALS);
    setErrors({});
    setGeneralError('');
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md border border-[#E4E4E7] bg-white p-6 sm:p-8">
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

        <div className="mt-8">
          <h1 className="text-xl font-semibold text-[#09090B]">Masuk ke akun</h1>
          <p className="mt-1 text-[13px] text-[#52525B]">
            Lanjutkan mencatat makanan dan anggaran harian Anda.
          </p>
        </div>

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
                className="nb-input !pl-10"
              />
            </div>
            {errors.email && <p className="mt-1 text-xs text-[#DC2626]">{errors.email[0]}</p>}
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
                autoComplete="current-password"
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                placeholder="Minimal 6 karakter"
                className="nb-input !pl-10"
              />
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.password[0]}</p>
            )}
          </div>

          <button type="submit" disabled={submitting} className="w-full nb-btn-primary">
            <span>{submitting ? 'Memproses...' : 'Masuk'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-5 border border-[#E4E4E7] bg-[#F4F4F5] p-3.5 text-xs">
          <p className="font-medium text-[#09090B]">Akun demo adalah sandbox publik bersama.</p>
          <p className="mt-1 text-[#52525B]">
            Aman dicoba tanpa data pribadi. Perubahan dapat dilihat pengguna lain.
          </p>
          <button
            type="button"
            onClick={fillDemo}
            className="mt-2 font-semibold text-[#C2410C] hover:underline text-left cursor-pointer"
          >
            Isi email dan password demo
          </button>
        </div>

        <p className="mt-5 pt-4 border-t border-[#E4E4E7] text-center text-xs text-[#52525B]">
          Belum punya akun?{' '}
          <Link to="/register" className="font-semibold text-[#C2410C] hover:underline">
            Daftar gratis
          </Link>
        </p>
      </div>
    </div>
  );
}
