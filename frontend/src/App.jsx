import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext.jsx';
import DailyTrackerPage from './pages/DailyTrackerPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const FoodsCatalogPage = lazy(() => import('./pages/FoodsCatalogPage'));
const TargetPage = lazy(() => import('./pages/SettingsPage'));

function PageLoadingFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center bg-white text-sm text-zinc-500">
      Memuat halaman...
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoadingFallback />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/" element={<DailyTrackerPage />} />
                <Route path="/foods" element={<FoodsCatalogPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/settings" element={<TargetPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
