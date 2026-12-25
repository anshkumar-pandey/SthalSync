import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthButton } from '@/components/auth/AuthButton';
import {
  AuthConfirmationPanel,
  AuthInlineNotice,
} from '@/components/auth/AuthFeedback';
import { AuthInput } from '@/components/auth/AuthInput';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { useAuth } from '@/context/AuthContext';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { resolvePostAuthDestination } from '@/utils/authNavigation';
import {
  validateEmail,
  validatePasswordRequirement,
} from '@/utils/authValidation';

interface LoginErrors {
  email: string | null;
  password: string | null;
}

export function LoginPage() {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as {
    from?: { pathname?: string };
    sessionExpired?: boolean;
  } | null;
  const fromPath = locationState?.from?.pathname;

  const {
    firebaseUser,
    isAuthenticated,
    isFirebaseConfigured,
    profileStatus,
    authError,
    retryingBackend,
    sessionNotice,
    login,
    loginWithGoogle,
    logout,
    retryBackendVerification,
    clearAuthError,
    clearSessionNotice,
    consumeLogoutTransition,
  } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) {
      consumeLogoutTransition();
    }
  }, [consumeLogoutTransition, isAuthenticated]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  const [errors, setErrors] = useState<LoginErrors>({
    email: null,
    password: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();

    const nextErrors: LoginErrors = {
      email: validateEmail(email),
      password: validatePasswordRequirement(password, 'login'),
    };
    setErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) return;

    setSubmitting(true);
    try {
      const principal = await login(email.trim(), password, rememberMe);
      setPassword('');
      if (principal) {
        navigate(resolvePostAuthDestination(principal, fromPath), { replace: true });
      }
    } catch (err) {
      setPassword('');
      setLocalError(
        err instanceof Error ? err.message : 'Unable to sign in. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLocalError(null);
    clearAuthError();
    setGoogleLoading(true);
    try {
      const { hasProfile, backendUser, profileStatus: nextStatus } =
        await loginWithGoogle(rememberMe);
      if (hasProfile && backendUser) {
        navigate(resolvePostAuthDestination(backendUser, fromPath), { replace: true });
      } else if (nextStatus === 'missing_profile') {
        navigate('/register', {
          replace: true,
          state: { from: location.state, completeProfile: true },
        });
      }
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Google sign-in failed. Please try again.'
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleRetryBackend = async () => {
    setLocalError(null);
    const principal = await retryBackendVerification();
    if (principal) {
      navigate(resolvePostAuthDestination(principal, fromPath), { replace: true });
    }
  };

  const handleContinueToVerification = () => {
    setLocalError(null);
    clearAuthError();
    navigate('/verify-account', {
      state: { from: locationState?.from, fromRecovery: true },
    });
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    setLocalError(null);
    clearAuthError();
    try {
      await logout();
    } finally {
      setSigningOut(false);
    }
  };

  const activeSessionNotice =
    sessionNotice ?? (locationState?.sessionExpired ? 'expired' : null);

  const visibleError =
    localError ||
    authError ||
    (!isFirebaseConfigured
      ? 'Firebase client configuration is missing in .env.local.'
      : null);

  const showMissingProfilePanel =
    isAuthenticated && profileStatus === 'missing_profile';

  return (
    <AuthLayout
      variant="gateway"
      heritagePreset="auth-login"
      gatewayTag="AUTH GATEWAY · FIREBASE"
      mobileTitle="Welcome Back"
      mobileSubtitle="Sign in to access your saved parking, routes, and permits."
    >
      {isDesktop ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <h1 className="font-aurora-display font-bold text-[26px] leading-[32px] text-aurora-text">
              Welcome Back
            </h1>
            <span className="inline-flex items-center gap-1 font-aurora-mono text-[11px] px-2.5 py-1 rounded-full bg-[#006C4F]/10 dark:bg-brand-emerald/15 border border-[#006C4F]/25 dark:border-brand-emerald/35 text-[#006C4F] dark:text-brand-emerald">
              NAGPUR
            </span>
          </div>
          <p className="font-aurora-body text-[13.5px] leading-[20px] text-aurora-muted">
            Sign in to access your saved parking zones, routes, and active permits.
          </p>
        </div>
      ) : null}

      {!visibleError && activeSessionNotice === 'logged_out' ? (
        <AuthInlineNotice
          tone="success"
          message="Your session has ended successfully. Please log in again to continue."
          onDismiss={clearSessionNotice}
        />
      ) : null}

      {!visibleError && activeSessionNotice === 'expired' ? (
        <div className="flex flex-col gap-2">
          <AuthInlineNotice
            tone="error"
            message="Your session has expired. Please log in again or return to the login page."
            onDismiss={() => {
              clearSessionNotice();
              navigate('/login', { replace: true });
            }}
          />
          <Link
            to="/login"
            onClick={() => {
              clearSessionNotice();
            }}
            className="self-start font-label text-label-sm text-primary hover:underline"
          >
            Return to Login
          </Link>
        </div>
      ) : null}

      {visibleError ? (
        <AuthInlineNotice
          tone="error"
          message={visibleError}
          onDismiss={() => {
            setLocalError(null);
            clearAuthError();
          }}
        />
      ) : null}

      {showMissingProfilePanel ? (
        <AuthConfirmationPanel
          tag="PROFILE REGISTRATION REQUIRED"
          title="Complete SthalSync Account"
          iconName="badge"
          description="Your Firebase authentication succeeded, but no SthalSync database profile exists yet. Signing in does not automatically create a driver or employee profile — complete registration to continue."
          profileLabel="Signed-In Email"
          profileValue={firebaseUser?.email ?? firebaseUser?.uid ?? undefined}
          primaryActionLabel="Complete Registration"
          onPrimaryAction={() =>
            navigate('/register', { state: { completeProfile: true } })
          }
        />
      ) : isAuthenticated && (profileStatus === 'error' || profileStatus === 'disabled') ? (
        <div className="flex flex-col gap-3 rounded border border-outline-variant bg-surface-container-low p-4">
          <p className="font-body text-body-sm text-on-surface">
            Signed in as{' '}
            <span className="font-mono text-mono-sm text-primary">
              {firebaseUser?.email || firebaseUser?.uid}
            </span>
            , but backend profile verification did not succeed.
          </p>
          <div className="flex flex-col gap-2">
            <AuthButton
              variant="primary"
              loading={retryingBackend}
              loadingLabel="Retrying Verification..."
              disabled={signingOut}
              onClick={() => {
                void handleRetryBackend();
              }}
            >
              Retry Backend Verification
            </AuthButton>
            {profileStatus !== 'disabled' ? (
              <AuthButton
                variant="secondary"
                disabled={retryingBackend || signingOut}
                onClick={handleContinueToVerification}
              >
                Continue to Account Verification
              </AuthButton>
            ) : null}
            <AuthButton
              variant="secondary"
              loading={signingOut}
              loadingLabel="Signing Out..."
              disabled={retryingBackend}
              onClick={() => {
                void handleSignOut();
              }}
            >
              Sign Out
            </AuthButton>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <AuthInput
            id="login-email"
            label="Email Address"
            iconName="mail"
            type="email"
            autoComplete="email"
            placeholder="driver@sthalsync.city"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) {
                setErrors((prev) => ({ ...prev, email: null }));
              }
            }}
            error={errors.email}
            surfaceTone="gateway"
          />

          <PasswordInput
            id="login-password"
            label="Password"
            leadingIcon="lock"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) {
                setErrors((prev) => ({ ...prev, password: null }));
              }
            }}
            error={errors.password}
            surfaceTone="gateway"
          />

          <div className="flex items-center justify-between gap-3 pt-0.5">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                id="login-remember-me"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded-sm border border-outline-variant bg-surface-container-low text-primary accent-primary focus:ring-primary"
              />
              <span className="font-body text-body-sm text-on-surface-variant">
                Remember Me
              </span>
            </label>

            <Link
              to="/forgot-password"
              className="font-label text-label-sm text-primary hover:underline"
            >
              Forgot Password?
            </Link>
          </div>

          <AuthButton
            type="submit"
            variant="primary"
            loading={submitting}
            loadingLabel="Signing In..."
            disabled={!isFirebaseConfigured || googleLoading}
          >
            Sign In
          </AuthButton>

          <div className="flex items-center gap-3 py-0.5">
            <div className="flex-1 h-px bg-outline-variant" />
            <span className="font-mono text-mono-sm text-on-surface-variant">
              OR
            </span>
            <div className="flex-1 h-px bg-outline-variant" />
          </div>

          <AuthButton
            variant="google"
            loading={googleLoading}
            loadingLabel="Connecting Google..."
            disabled={!isFirebaseConfigured || submitting}
            onClick={() => {
              void handleGoogleSignIn();
            }}
          >
            Continue with Google
          </AuthButton>

          <p className="font-body text-body-sm text-on-surface-variant text-center pt-1">
            New to SthalSync?{' '}
            <Link
              to="/register"
              className="font-label text-label-lg text-primary hover:underline ml-1"
            >
              Create Account
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
