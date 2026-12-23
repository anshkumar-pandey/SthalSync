import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { GuestRoute, ProtectedRoute } from '@/components/auth/RouteGuards';
import { AdminProvider } from '@/context/AdminContext';
import { AdminAnalyticsPage } from '@/pages/admin/AdminAnalyticsPage';
import { AdminGovernancePage } from '@/pages/admin/AdminGovernancePage';
import { AdminInventoryPage } from '@/pages/admin/AdminInventoryPage';
import { AdminOverviewPage } from '@/pages/admin/AdminOverviewPage';
import { AdminReportsPage } from '@/pages/admin/AdminReportsPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { VerifyAccountPage } from '@/pages/auth/VerifyAccountPage';
import { ExplorePage } from '@/pages/ExplorePage';
import { LandingPage } from '@/pages/LandingPage';
import { PermitsPage } from '@/pages/PermitsPage';
import { RoutesPage } from '@/pages/RoutesPage';
import { SavedPage } from '@/pages/SavedPage';

function DriverRoutesWrapper() {
  return (
    <ProtectedRoute requireRegisteredProfile>
      <Outlet />
    </ProtectedRoute>
  );
}

function AdminRoutesWrapper() {
  return (
    <ProtectedRoute
      allowedRoles={['ADMIN', 'GOV_EMPLOYEE']}
      requireVerifiedEmployee
      requireRegisteredProfile
    >
      <AdminProvider>
        <Outlet />
      </AdminProvider>
    </ProtectedRoute>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route element={<DriverRoutesWrapper />}>
        <Route path="/explore" element={<ExplorePage initialSection="explore" />} />
        <Route path="/saved" element={<SavedPage />} />
        <Route path="/routes" element={<RoutesPage />} />
        <Route path="/permits" element={<PermitsPage />} />
      </Route>
      <Route
        path="/register"
        element={
          <GuestRoute>
            <RegisterPage />
          </GuestRoute>
        }
      />
      <Route
        path="/login"
        element={
          <GuestRoute>
            <LoginPage />
          </GuestRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <GuestRoute>
            <ForgotPasswordPage />
          </GuestRoute>
        }
      />
      <Route
        path="/verify-account"
        element={
          <ProtectedRoute
            requireRegisteredProfile={false}
            requireVerifiedContact={false}
          >
            <VerifyAccountPage />
          </ProtectedRoute>
        }
      />
      <Route path="/admin" element={<AdminRoutesWrapper />}>
        <Route index element={<Navigate to="/admin/overview" replace />} />
        <Route path="overview" element={<AdminOverviewPage />} />
        <Route path="inventory" element={<AdminInventoryPage />} />
        <Route path="reports" element={<AdminReportsPage />} />
        <Route path="analytics" element={<AdminAnalyticsPage />} />
        <Route
          path="governance"
          element={
            <ProtectedRoute
              allowedRoles={['ADMIN']}
              requireRegisteredProfile
            >
              <AdminGovernancePage />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
