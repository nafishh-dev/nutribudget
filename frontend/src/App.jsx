import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext.jsx';
import { useAuth } from './context/useAuth';
import DailyTrackerPage from './pages/DailyTrackerPage';
import LandingPage from './pages/LandingPage';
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

function HomeRoute() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <PageLoadingFallback />;
  return isAuthenticated ? <AppLayout /> : <LandingPage />;
}

function GuestRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <PageLoadingFallback />;
  return isAuthenticated ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoadingFallback />}>
          <Routes>
            <Route path="/" element={<HomeRoute />}>
              <Route index element={<DailyTrackerPage />} />
            </Route>
            <Route path="/welcome" element={<LandingPage />} />
            <Route
              path="/login"
              element={
                <GuestRoute>
                  <LoginPage />
                </GuestRoute>
              }
            />
            <Route
              path="/register"
              element={
                <GuestRoute>
                  <RegisterPage />
                </GuestRoute>
              }
            />

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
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
