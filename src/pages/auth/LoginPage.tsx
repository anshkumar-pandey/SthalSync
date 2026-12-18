import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthButton } from '@/components/auth/AuthButton';
import {
  AuthConfirmationPanel,
  AuthInlineNotice,
} from '@/components/auth/AuthFeedback';
import { AuthInput } from '@/components/auth/AuthInput';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { useMediaQuery } from '@/hooks/useMediaQuery';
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
  const timerRef = useRef<number | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  const [errors, setErrors] = useState<LoginErrors>({
    email: null,
    password: null,
  });
  const [loading, setLoading] = useState(false);
  const [confirmedEmail, setConfirmedEmail] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);

    const nextErrors: LoginErrors = {
      email: validateEmail(email),
      password: validatePasswordRequirement(password, 'login'),
    };
    setErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) return;

    setLoading(true);
    const submittedEmail = email.trim();
    timerRef.current = window.setTimeout(() => {
      setLoading(false);
      // Do not persist credentials or grant any authenticated session
      setPassword('');
      setConfirmedEmail(submittedEmail);
    }, 550);
  };

  const handleReset = () => {
    setConfirmedEmail(null);
    setErrors({ email: null, password: null });
    setNotice(null);
  };

  const handleGooglePlaceholder = () => {
    setNotice(
      'Continue with Google is a UI placeholder only. No Google OAuth authentication is connected or active.'
    );
  };

  return (
    <AuthLayout
      variant="gateway"
      gatewayTag="AUTH GATEWAY · DEMO"
      mobileTitle="Welcome Back"
      mobileSubtitle="Sign in to access your saved parking, routes, and permits."
    >
      {isDesktop ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <h1 className="font-headline text-headline-lg text-on-surface">
              Welcome Back
            </h1>
            <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-surface-container border border-outline-variant text-primary">
              DEMO
            </span>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            Sign in to access your saved parking zones, routes, and active permits.
          </p>
        </div>
      ) : null}

      {notice ? (
        <AuthInlineNotice
          tone="info"
          message={notice}
          onDismiss={() => setNotice(null)}
        />
      ) : null}

      {confirmedEmail ? (
        <AuthConfirmationPanel
          tag="DEMO SIGN-IN CONFIRMED"
          title="Session Simulated"
          iconName="verified_user"
          description={
            rememberMe
              ? 'Authentication is simulated for demonstration only. No real session was created, no protected routes were unlocked, and Remember Me does not store credentials.'
              : 'Authentication is simulated for demonstration only. No real session has been created and no protected capabilities are unlocked.'
          }
          profileLabel="Simulated Account"
          profileValue={confirmedEmail}
          primaryActionLabel="Return to Sign In"
          onPrimaryAction={handleReset}
        />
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
            loading={loading}
            loadingLabel="Simulating Sign In..."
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
            onClick={handleGooglePlaceholder}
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
