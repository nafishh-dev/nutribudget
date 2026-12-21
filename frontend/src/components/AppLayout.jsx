import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CalendarCheck,
  LogOut,
  SlidersHorizontal,
  UtensilsCrossed,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { formatRupiah } from '../utils/format';

const NAV_ITEMS = [
  { to: '/', label: 'Catatan Hari Ini', mobileLabel: 'Hari Ini', icon: CalendarCheck, end: true },
  { to: '/foods', label: 'Katalog Bahan', mobileLabel: 'Katalog', icon: UtensilsCrossed },
  { to: '/analytics', label: 'Ringkasan', mobileLabel: 'Ringkasan', icon: BarChart3 },
  { to: '/settings', label: 'Target & Anggaran', mobileLabel: 'Target', icon: SlidersHorizontal },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#09090B] flex flex-col">
      {/* Sleek Top Navigation Bar */}
      <header className="sticky top-0 z-30 h-14 bg-[#FFFFFF]/95 backdrop-blur border-b border-[#E4E4E7]">
        <div className="max-w-[1280px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-7">
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <span className="h-7 w-7 rounded-[4px] bg-[#09090B] text-white flex items-center justify-center font-mono-num font-semibold text-xs">
                NB
              </span>
              <span className="font-semibold text-[15px] tracking-tight text-[#09090B]">
                NutriBudget
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-1 h-14" aria-label="Navigasi Utama">
              {NAV_ITEMS.map(({ to, label, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `relative h-14 px-3 inline-flex items-center text-[13px] transition-colors ${
                      isActive
                        ? 'text-[#09090B] font-semibold after:absolute after:bottom-0 after:left-3 after:right-3 after:h-[2px] after:bg-[#EA580C]'
                        : 'text-[#52525B] font-medium hover:text-[#09090B]'
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-3 pr-3 border-r border-[#E4E4E7] text-xs">
              <div className="text-right">
                <p className="font-medium text-[#09090B] leading-tight">{user?.name}</p>
                <p className="text-[11px] font-mono-num text-[#71717A] leading-tight">
                  Anggaran {formatRupiah(user?.daily_budget_target)}/hari
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Keluar dari akun"
              className="min-h-[36px] px-2.5 rounded-[4px] border border-[#E4E4E7] bg-[#FFFFFF] hover:bg-[#FEF2F2] hover:text-[#DC2626] hover:border-[#FECACA] text-xs font-medium text-[#52525B] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content (padded at bottom on mobile for bottom nav) */}
      <main className="flex-1 pb-20 md:pb-8">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Bawah Seluler"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFFFF] border-t border-[#E4E4E7] grid grid-cols-4 pb-[env(safe-area-inset-bottom)]"
      >
        {NAV_ITEMS.map(({ to, mobileLabel, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `min-h-[54px] flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                isActive ? 'text-[#C2410C] font-semibold' : 'text-[#71717A]'
              }`
            }
          >
            <Icon className="w-4 h-4" />
            <span>{mobileLabel}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
