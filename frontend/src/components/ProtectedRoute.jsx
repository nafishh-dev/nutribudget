import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import PageLoader from './PageLoader';

export default function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <PageLoader delayMs={0} label="Memuat sesi NutriBudget" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
