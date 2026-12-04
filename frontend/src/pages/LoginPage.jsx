import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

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
    setForm({ email: 'demo@nutribudget.test', password: 'password123' });
    setErrors({});
    setGeneralError('');
  };

  return (
    <div className="min-h-screen bg-[#f5f4f0] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-[880px] grid grid-cols-1 md:grid-cols-12 border border-[#dad7ce] rounded-[6px] bg-white overflow-hidden">
        {/* Left Editorial / Financial Context Pane */}
        <div className="md:col-span-5 bg-[#efede7]/70 border-b md:border-b-0 md:border-r border-[#dad7ce] p-6 sm:p-8 flex flex-col justify-between gap-8">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="h-7 w-7 rounded-[4px] bg-[#141614] text-white flex items-center justify-center font-mono-num font-semibold text-xs">
                NB
              </span>
              <span className="font-semibold text-[15px] tracking-tight text-[#141614]">
                NutriBudget
              </span>
            </div>

            <h1 className="mt-8 text-2xl font-semibold tracking-tight text-[#141614] leading-snug">
              Kendalikan target makro dan anggaran makan harian.
            </h1>
            <p className="mt-2.5 text-[13px] text-[#474c47] leading-relaxed">
              Ledger harian untuk mencatat asupan kalori, protein, serta efisiensi biaya per gram
              protein dalam Rupiah.
            </p>
          </div>

          <dl className="border-t border-[#dad7ce] pt-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <dt className="text-[#6e746e]">Pelacakan Harian</dt>
              <dd className="font-mono-num font-semibold text-[#141614]">4 waktu makan</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#6e746e]">Metrik Efisiensi</dt>
              <dd className="font-mono-num font-semibold text-[#136f4a]">g protein / Rp 1.000</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#6e746e]">Analitik Tren</dt>
              <dd className="font-mono-num font-semibold text-[#141614]">7 / 14 / 30 hari</dd>
            </div>
          </dl>
        </div>

        {/* Right Form Pane */}
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          <h2 className="text-base font-semibold text-[#141614]">Masuk ke akun</h2>
          <p className="mt-1 text-[13px] text-[#474c47]">
            Masukkan email dan password Anda untuk melanjutkan.
          </p>

          {generalError && (
            <div
              role="alert"
              className="mt-4 px-3 py-2.5 rounded-[4px] bg-[#fef2f2] border border-[#fecaca] text-xs font-medium text-[#b91c1c]"
            >
              {generalError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            <div>
              <label htmlFor="email" className="block text-xs font-medium text-[#141614] mb-1">
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#6e746e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="nama@email.com"
                  className="nb-input pl-9"
                />
              </div>
              {errors.email && <p className="mt-1 text-xs text-[#b91c1c]">{errors.email[0]}</p>}
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-medium text-[#141614] mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#6e746e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={form.password}
                  onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                  placeholder="Minimal 6 karakter"
                  className="nb-input pl-9"
                />
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-[#b91c1c]">{errors.password[0]}</p>
              )}
            </div>

            <button type="submit" disabled={submitting} className="w-full nb-btn-primary">
              <span>{submitting ? 'Memproses...' : 'Masuk'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#dad7ce] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={fillDemo}
              className="font-medium text-[#136f4a] hover:underline text-left cursor-pointer"
            >
              Isi akun demo (demo@nutribudget.test)
            </button>
            <span className="text-[#474c47]">
              Belum punya akun?{' '}
              <Link to="/register" className="font-semibold text-[#136f4a] hover:underline">
                Daftar
              </Link>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
