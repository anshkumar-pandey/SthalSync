import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AdminProvider } from '@/context/AdminContext';
import { AdminAnalyticsPage } from '@/pages/admin/AdminAnalyticsPage';
import { AdminInventoryPage } from '@/pages/admin/AdminInventoryPage';
import { AdminOverviewPage } from '@/pages/admin/AdminOverviewPage';
import { AdminReportsPage } from '@/pages/admin/AdminReportsPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ExplorePage } from '@/pages/ExplorePage';
import { PermitsPage } from '@/pages/PermitsPage';
import { RoutesPage } from '@/pages/RoutesPage';
import { SavedPage } from '@/pages/SavedPage';

function AdminRoutesWrapper() {
  return (
    <AdminProvider>
      <Outlet />
    </AdminProvider>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<ExplorePage initialSection="explore" />} />
      <Route path="/explore" element={<ExplorePage initialSection="explore" />} />
      <Route path="/saved" element={<SavedPage />} />
      <Route path="/routes" element={<RoutesPage />} />
      <Route path="/permits" element={<PermitsPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/admin" element={<AdminRoutesWrapper />}>
        <Route index element={<Navigate to="/admin/overview" replace />} />
        <Route path="overview" element={<AdminOverviewPage />} />
        <Route path="inventory" element={<AdminInventoryPage />} />
        <Route path="reports" element={<AdminReportsPage />} />
        <Route path="analytics" element={<AdminAnalyticsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/explore" replace />} />
    </Routes>
  );
}
