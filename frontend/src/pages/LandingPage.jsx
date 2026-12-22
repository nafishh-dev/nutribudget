import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

const EXAMPLE_FOODS = [
  { name: 'Dada ayam', portion: '100 g', calories: '165 kkal', protein: '31 g', cost: 'Rp 4.500' },
  { name: 'Nasi putih', portion: '150 g', calories: '195 kkal', protein: '4,1 g', cost: 'Rp 2.250' },
  { name: 'Telur rebus', portion: '1 butir', calories: '72 kkal', protein: '6,3 g', cost: 'Rp 2.000' },
];

const DAILY_STEPS = ['Catat makanan', 'Lihat sisa asupan', 'Pantau uang makan'];

export default function LandingPage() {
  const { user, loading } = useAuth();

  return (
    <main className="min-h-screen bg-[#FFFFFF] text-[#09090B]">
      <header className="border-b border-[#E4E4E7]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="inline-flex items-center gap-2.5" aria-label="NutriBudget, beranda">
            <span className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#09090B] font-mono-num text-xs font-semibold text-white">
              NB
            </span>
            <span className="text-[15px] font-semibold tracking-tight">NutriBudget</span>
          </Link>
          {!loading &&
            (user ? (
              <Link
                to="/"
                className="min-h-10 inline-flex items-center px-3 text-sm font-medium text-[#52525B] hover:text-[#09090B]"
              >
                Catatan Harian
              </Link>
            ) : (
              <Link
                to="/login"
                className="min-h-10 inline-flex items-center px-3 text-sm font-medium text-[#52525B] hover:text-[#09090B]"
              >
                Masuk
              </Link>
            ))}
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-14 lg:py-20">
        <section>
          <h1 className="max-w-xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
            Catat makanan. Pantau protein. Jaga uang makan.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-[#52525B] sm:text-lg">
            NutriBudget membantu Anda mencatat makan harian, melihat kalori dan protein, serta
            menjaga pengeluaran tetap sesuai anggaran.
          </p>

          {loading ? (
            <div className="mt-7 min-h-11" aria-hidden="true" />
          ) : user ? (
            <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              <Link
                to="/"
                className="nb-btn-primary min-h-11 px-5 text-sm"
              >
                Kembali ke Catatan Harian
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                <Link
                  to="/register"
                  className="nb-btn-primary min-h-11 px-5 text-sm"
                >
                  Mulai Gratis
                </Link>
                <Link
                  to="/login"
                  className="nb-btn-secondary min-h-11 px-5 text-sm"
                >
                  Masuk
                </Link>
                <Link
                  to="/login"
                  state={{ prefillDemo: true }}
                  className="min-h-11 inline-flex items-center justify-center border border-[#E4E4E7] bg-[#FFFFFF] px-4 text-sm font-medium text-[#C2410C] hover:bg-[#FFF7ED]"
                >
                  Coba Akun Demo
                </Link>
              </div>
              <p className="mt-3 max-w-lg text-xs leading-5 text-[#52525B]">
                Demo memakai sandbox publik bersama. Aman dicoba tanpa data pribadi; data yang
                ditambahkan dapat dilihat pengguna lain.
              </p>
            </>
          )}

          <ol className="mt-9 grid grid-cols-1 gap-2 border-t border-[#E4E4E7] pt-5 sm:grid-cols-3 sm:gap-3">
            {DAILY_STEPS.map((step, index) => (
              <li key={step} className="flex items-center gap-2 text-sm font-medium">
                <span className="font-mono-num text-xs text-[#C2410C]">0{index + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>

        <section
          aria-labelledby="daily-example-title"
          className="border border-[#E4E4E7] bg-[#F4F4F5]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] bg-[#FFFFFF] px-4 py-3 sm:px-5">
            <h2 id="daily-example-title" className="text-sm font-semibold">
              Contoh tampilan harian
            </h2>
            <span className="text-xs text-[#71717A]">Contoh, bukan data akun</span>
          </div>

          <div className="p-4 sm:p-5">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <p className="text-xs text-[#71717A]">Menu hari ini</p>
                <p className="mt-1 font-semibold">Makan siang</p>
              </div>
              <p className="font-mono-num text-xs text-[#52525B]">3 bahan</p>
            </div>

            <div className="divide-y divide-[#E4E4E7] border-y border-[#E4E4E7] bg-[#FFFFFF]">
              {EXAMPLE_FOODS.map((food) => (
                <div
                  key={food.name}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-3 sm:px-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{food.name}</p>
                    <p className="mt-1 text-xs text-[#71717A]">{food.portion}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono-num text-xs font-medium">{food.calories}</p>
                    <p className="mt-1 font-mono-num text-xs text-[#52525B]">
                      {food.protein} · {food.cost}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-3 divide-x divide-[#E4E4E7] border border-[#E4E4E7] bg-[#FFFFFF]">
              <div className="min-w-0 p-2.5 sm:p-3">
                <p className="text-[10px] leading-4 text-[#71717A] sm:text-xs">Kalori tercatat</p>
                <p className="mt-1 font-mono-num text-xs font-semibold sm:text-sm">432 kkal</p>
              </div>
              <div className="min-w-0 p-2.5 sm:p-3">
                <p className="text-[10px] leading-4 text-[#71717A] sm:text-xs">Protein tercatat</p>
                <p className="mt-1 font-mono-num text-xs font-semibold sm:text-sm">41,4 g</p>
              </div>
              <div className="min-w-0 p-2.5 sm:p-3">
                <p className="text-[10px] leading-4 text-[#71717A] sm:text-xs">Biaya makan</p>
                <p className="mt-1 font-mono-num text-xs font-semibold sm:text-sm">Rp 8.750</p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-[10px] leading-4 text-[#52525B] sm:text-xs">
              <p>Sisa kalori: <span className="font-mono-num font-semibold text-[#09090B]">1.568 kkal</span></p>
              <p>Sisa protein: <span className="font-mono-num font-semibold text-[#09090B]">108,6 g</span></p>
              <p>Sisa anggaran: <span className="font-mono-num font-semibold text-[#09090B]">Rp 41.250</span></p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
