import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/useAuth';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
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
    setForm({ email: 'demo@nutribudget.test', password: 'password' });
    setErrors({});
    setGeneralError('');
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-[880px] grid grid-cols-1 md:grid-cols-12 border border-[#E4E4E7] rounded-[6px] bg-white overflow-hidden">
        {/* Left Editorial / Financial Context Pane */}
        <div className="md:col-span-5 bg-[#F4F4F5]/70 border-b md:border-b-0 md:border-r border-[#E4E4E7] p-6 sm:p-8 flex flex-col justify-between gap-8">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="h-7 w-7 rounded-[4px] bg-[#09090B] text-white flex items-center justify-center font-mono-num font-semibold text-xs">
                NB
              </span>
              <span className="font-semibold text-[15px] tracking-tight text-[#09090B]">
                NutriBudget
              </span>
            </div>

            <h1 className="mt-8 text-2xl font-semibold tracking-tight text-[#09090B] leading-snug">
              Kendalikan target makro dan anggaran makan harian.
            </h1>
            <p className="mt-2.5 text-[13px] text-[#52525B] leading-relaxed">
              Ledger harian untuk mencatat asupan kalori, protein, serta efisiensi biaya per gram
              protein dalam Rupiah.
            </p>
          </div>

          <dl className="border-t border-[#E4E4E7] pt-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <dt className="text-[#71717A]">Pelacakan Harian</dt>
              <dd className="font-mono-num font-semibold text-[#09090B]">4 waktu makan</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#71717A]">Metrik Efisiensi</dt>
              <dd className="font-mono-num font-semibold text-[#EA580C]">g protein / Rp 1.000</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#71717A]">Analitik Tren</dt>
              <dd className="font-mono-num font-semibold text-[#09090B]">7 / 14 / 30 hari</dd>
            </div>
          </dl>
        </div>

        {/* Right Form Pane */}
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          <h2 className="text-base font-semibold text-[#09090B]">Masuk ke akun</h2>
          <p className="mt-1 text-[13px] text-[#52525B]">
            Masukkan email dan password Anda untuk melanjutkan.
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
                Password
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

          <div className="mt-5 pt-4 border-t border-[#E4E4E7] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div>
              <button
                type="button"
                onClick={fillDemo}
                className="font-medium text-[#EA580C] hover:underline text-left cursor-pointer"
              >
                Isi akun demo (demo@nutribudget.test)
              </button>
              <p className="mt-1 text-[11px] leading-relaxed text-[#71717A]">
                Sandbox publik bersama. Jangan simpan data pribadi atau sensitif.
              </p>
            </div>
            <span className="text-[#52525B]">
              Belum punya akun?{' '}
              <Link to="/register" className="font-semibold text-[#EA580C] hover:underline">
                Daftar
              </Link>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
