import { useEffect, useState, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { SthalSyncBrandMark } from '@/assets/SthalSyncBrandMark';
import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import { MaterialIcon } from '@/components/MaterialIcon';
import { AuthButton } from '@/components/auth/AuthButton';
import { useAuth } from '@/context/AuthContext';
import type { UserRole } from '@/types/auth';
import { resolvePostAuthDestination } from '@/utils/authNavigation';

interface AuthGateAction {
  label: string;
  onClick: () => void;
  variant?: 'primary' | 'secondary';
  loading?: boolean;
  loadingLabel?: string;
  disabled?: boolean;
}

function AuthGateCard({
  tag,
  title,
  message,
  iconName,
  primaryAction,
  secondaryAction,
  secondaryLink,
}: {
  tag: string;
  title: string;
  message: string;
  iconName: string;
  primaryAction?: AuthGateAction;
  secondaryAction?: AuthGateAction;
  secondaryLink?: { label: string; to: string; iconName?: string };
}) {
  return (
    <div className="relative min-h-screen bg-aurora-bg text-aurora-text font-aurora-body flex items-center justify-center p-6 overflow-hidden">
      <AuroraBackdrop intensity="balanced" />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-aurora-border aurora-glass-card shadow-lg p-6 flex flex-col gap-5 animate-surface-enter">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#006C4F] dark:bg-brand-emerald/20 dark:border dark:border-brand-emerald/40 text-white dark:text-brand-emerald flex items-center justify-center shrink-0 shadow-sm">
            <MaterialIcon name={iconName} size={22} />
          </div>
          <div>
            <span className="font-aurora-mono text-[11px] text-[#006C4F] dark:text-brand-emerald tracking-wider block">
              {tag}
            </span>
            <h1 className="font-aurora-display font-bold text-[20px] leading-[26px] text-aurora-text">
              {title}
            </h1>
          </div>
        </div>

        <p className="font-aurora-body text-[13.5px] leading-[20px] text-aurora-muted">
          {message}
        </p>

        <div className="flex flex-col gap-2.5">
          {primaryAction ? (
            <AuthButton
              variant={primaryAction.variant ?? 'primary'}
              loading={primaryAction.loading}
              loadingLabel={primaryAction.loadingLabel}
              disabled={primaryAction.disabled}
              onClick={primaryAction.onClick}
            >
              {primaryAction.label}
            </AuthButton>
          ) : null}
          {secondaryLink ? (
            <Link
              to={secondaryLink.to}
              className="w-full min-h-11 rounded-full border border-aurora-border bg-aurora-panel/90 text-aurora-text font-aurora-body font-semibold text-[13.5px] flex items-center justify-center gap-2 hover:border-border-hover transition-colors duration-state-change"
            >
              <MaterialIcon name={secondaryLink.iconName ?? 'arrow_back'} size={18} />
              <span>{secondaryLink.label}</span>
            </Link>
          ) : null}
          {secondaryAction ? (
            <AuthButton
              variant={secondaryAction.variant ?? 'secondary'}
              loading={secondaryAction.loading}
              loadingLabel={secondaryAction.loadingLabel}
              disabled={secondaryAction.disabled}
              onClick={secondaryAction.onClick}
            >
              {secondaryAction.label}
            </AuthButton>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function AuthLoadingScreen() {
  return (
    <div className="relative min-h-screen bg-aurora-bg text-aurora-text font-aurora-body flex items-center justify-center p-6 overflow-hidden">
      <AuroraBackdrop intensity="balanced" />
      <div className="relative z-10 rounded-full border border-aurora-border aurora-pill-chrome shadow-lg px-6 py-3.5 flex items-center gap-3.5 animate-surface-enter">
        <div className="w-9 h-9 rounded-full bg-[#006C4F] dark:bg-brand-emerald/20 dark:border dark:border-brand-emerald/40 text-white dark:text-brand-emerald flex items-center justify-center shrink-0">
          <SthalSyncBrandMark size={18} variant="desktop" />
        </div>
        <div className="flex items-center gap-2.5">
          <MaterialIcon name="progress_activity" size={18} className="spin-icon text-[#006C4F] dark:text-brand-emerald" />
          <span className="font-aurora-mono text-[11.5px] text-aurora-text tracking-wider">
            VERIFYING AUTHENTICATION SESSION...
          </span>
        </div>
      </div>
    </div>
  );
}

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
  requireVerifiedEmployee?: boolean;
  requireRegisteredProfile?: boolean;
  requireVerifiedContact?: boolean;
}

export function ProtectedRoute({
  children,
  allowedRoles,
  requireVerifiedEmployee = true,
  requireRegisteredProfile = true,
  requireVerifiedContact = true,
}: ProtectedRouteProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    loading,
    isAuthenticated,
    backendUser,
    profileStatus,
    authError,
    retryingBackend,
    sessionTerminated,
    revalidateSession,
    markSessionExpired,
    refreshProfile,
    retryBackendVerification,
    logout,
  } = useAuth();
  const [bfcacheChecking, setBfcacheChecking] = useState(false);

  // Revalidate authentication if a protected route is restored from the browser's back-forward cache.
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setBfcacheChecking(true);
      void revalidateSession().then((valid) => {
        if (!valid) {
          markSessionExpired();
          navigate('/login', { replace: true, state: { sessionExpired: true } });
        } else {
          setBfcacheChecking(false);
        }
      });
    };

    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [markSessionExpired, navigate, revalidateSession]);

  useEffect(() => {
    if (!loading && !isAuthenticated && sessionTerminated) {
      markSessionExpired();
    }
  }, [isAuthenticated, loading, markSessionExpired, sessionTerminated]);

  if (loading || bfcacheChecking || (isAuthenticated && profileStatus === 'loading')) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        state={{ from: location, sessionExpired: sessionTerminated }}
        replace
      />
    );
  }

  if (profileStatus === 'missing_profile') {
    return (
      <Navigate
        to="/register"
        state={{ from: location, completeProfile: true }}
        replace
      />
    );
  }

  if (profileStatus === 'disabled') {
    return (
      <AuthGateCard
        tag="HTTP 403 · ACCOUNT DISABLED"
        title="Account Deactivated"
        iconName="gpp_bad"
        message={
          authError ||
          'This account has been deactivated by an administrator. Contact SthalSync municipal support if you believe this is an error.'
        }
        primaryAction={{
          label: 'Sign Out',
          onClick: () => {
            void logout().then(() => {
              navigate('/login', { replace: true });
            });
          },
        }}
        secondaryLink={{ label: 'Return to Login', to: '/login' }}
      />
    );
  }

  if (requireRegisteredProfile && !backendUser) {
    return (
      <AuthGateCard
        tag="BACKEND VERIFICATION REQUIRED"
        title="Profile Synchronization Unavailable"
        iconName="cloud_off"
        message={
          authError ||
          'Your Firebase session could not be verified with the SthalSync backend API. Restricted routes remain locked until server-side role verification succeeds.'
        }
        primaryAction={{
          label: 'Retry Backend Verification',
          loading: retryingBackend,
          loadingLabel: 'Retrying Verification...',
          onClick: () => {
            void retryBackendVerification();
          },
        }}
        secondaryLink={{
          label: 'Continue to Account Verification',
          to: '/verify-account',
          iconName: 'verified_user',
        }}
        secondaryAction={{
          label: 'Sign Out',
          variant: 'secondary',
          disabled: retryingBackend,
          onClick: () => {
            void logout().then(() => {
              navigate('/login', { replace: true });
            });
          },
        }}
      />
    );
  }

  if (
    requireVerifiedContact &&
    backendUser &&
    (!backendUser.email_verified || !backendUser.phone_verified)
  ) {
    return (
      <Navigate
        to="/verify-account"
        state={{ from: location }}
        replace
      />
    );
  }

  if (allowedRoles && backendUser && !allowedRoles.includes(backendUser.role)) {
    return (
      <AuthGateCard
        tag="HTTP 403 · ACCESS RESTRICTED"
        title="Administrator Privileges Required"
        iconName="gpp_bad"
        message="This console is restricted to verified Nagpur municipal personnel and administrators. Role checks are enforced by the backend API."
        primaryAction={{
          label: 'Sign Out',
          onClick: () => {
            void logout().then(() => {
              navigate('/login', { replace: true });
            });
          },
        }}
        secondaryLink={{ label: 'Return to Explore', to: '/explore' }}
      />
    );
  }

  if (
    requireVerifiedEmployee &&
    backendUser?.role === 'GOV_EMPLOYEE' &&
    backendUser.employee_verification_status !== 'VERIFIED'
  ) {
    return (
      <AuthGateCard
        tag={`EMPLOYEE STATUS · ${backendUser.employee_verification_status}`}
        title="Identity Verification Pending"
        iconName="hourglass_top"
        message="Your government employee onboarding request is awaiting administrator approval before operational and administrative consoles can be unlocked."
        primaryAction={{
          label: 'Check Approval Status',
          onClick: () => {
            void refreshProfile();
          },
        }}
        secondaryLink={{ label: 'Return to Explore', to: '/explore' }}
      />
    );
  }

  return <>{children}</>;
}

export function GuestRoute({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { loading, isAuthenticated, isProfileRegistered, backendUser, profileStatus } =
    useAuth();

  if (loading || (isAuthenticated && profileStatus === 'loading')) {
    return <AuthLoadingScreen />;
  }

  // Only redirect away from auth screens when BOTH Firebase session and SthalSync DB profile exist.
  if (isAuthenticated && isProfileRegistered && backendUser) {
    const state = location.state as { from?: { pathname?: string } } | null;
    const requestedPath = state?.from?.pathname;
    return <Navigate to={resolvePostAuthDestination(backendUser, requestedPath)} replace />;
  }

  return <>{children}</>;
}
