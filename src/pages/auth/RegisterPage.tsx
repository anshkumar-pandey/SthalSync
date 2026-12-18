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
  validateMobile,
  validatePasswordRequirement,
  validateRequiredText,
} from '@/utils/authValidation';

interface RegisterErrors {
  fullName: string | null;
  email: string | null;
  mobile: string | null;
  password: string | null;
  confirmPassword: string | null;
  terms: string | null;
}

const EMPTY_ERRORS: RegisterErrors = {
  fullName: null,
  email: null,
  mobile: null,
  password: null,
  confirmPassword: null,
  terms: null,
};

export function RegisterPage() {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const timerRef = useRef<number | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [errors, setErrors] = useState<RegisterErrors>(EMPTY_ERRORS);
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

    const nextErrors: RegisterErrors = {
      fullName: validateRequiredText(fullName, 'Full name'),
      email: validateEmail(email),
      mobile: validateMobile(mobile),
      password: validatePasswordRequirement(password, 'register'),
      confirmPassword: !confirmPassword
        ? 'Please confirm your password.'
        : confirmPassword !== password
          ? 'Passwords do not match.'
          : null,
      terms: termsAccepted
        ? null
        : 'Please accept the Terms and Privacy Policy to continue.',
    };

    setErrors(nextErrors);
    const hasError = Object.values(nextErrors).some(Boolean);
    if (hasError) return;

    setLoading(true);
    const submittedEmail = email.trim();
    timerRef.current = window.setTimeout(() => {
      setLoading(false);
      // Clear sensitive field values immediately after simulated submission
      setPassword('');
      setConfirmPassword('');
      setConfirmedEmail(submittedEmail);
    }, 550);
  };

  const handleReset = () => {
    setConfirmedEmail(null);
    setErrors(EMPTY_ERRORS);
    setNotice(null);
  };

  const handleGooglePlaceholder = () => {
    setNotice(
      'Continue with Google is a UI placeholder only. No Google OAuth flow or real account creation is connected.'
    );
  };

  return (
    <AuthLayout
      variant="cinematic"
      gatewayTag="URBAN MOBILITY NETWORK · DEMO"
      mobileTitle="Start Your Journey."
      mobileSubtitle="Create your urban mobility account to discover smarter parking."
    >
      {isDesktop ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-headline-lg text-on-surface">
              Create Your Account
            </h2>
            <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-surface-container dark:bg-surface-container-lowest border border-outline-variant dark:border-primary/25 text-primary">
              DEMO
            </span>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            Your smarter city journey starts here.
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
          tag="DEMO REGISTRATION CONFIRMED"
          title="Welcome to SthalSync"
          iconName="check_circle"
          description="This registration is simulated for demonstration only. No real account has been created, no credentials were stored, and no session was granted."
          profileLabel="Simulated Profile"
          profileValue={confirmedEmail}
          primaryActionLabel="Return to Registration Form"
          onPrimaryAction={handleReset}
          secondaryLinkTo="/login"
          secondaryLinkLabel="Proceed to Sign In (Demo)"
        />
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
          <AuthInput
            id="register-full-name"
            label="Full Name"
            iconName="person"
            type="text"
            autoComplete="name"
            placeholder="Aarav Kulkarni"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (errors.fullName) {
                setErrors((prev) => ({ ...prev, fullName: null }));
              }
            }}
            error={errors.fullName}
            surfaceTone="cinematic"
            labelSize="sm"
            compactDesktop={isDesktop}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <AuthInput
              id="register-email"
              label="Email Address"
              iconName="mail"
              type="email"
              autoComplete="email"
              placeholder="name@domain.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) {
                  setErrors((prev) => ({ ...prev, email: null }));
                }
              }}
              error={errors.email}
              surfaceTone="cinematic"
              labelSize="sm"
              compactDesktop={isDesktop}
            />

            <AuthInput
              id="register-mobile"
              label="Mobile Number"
              iconName="call"
              type="tel"
              autoComplete="tel"
              placeholder="+91 98450 00000"
              value={mobile}
              onChange={(e) => {
                setMobile(e.target.value);
                if (errors.mobile) {
                  setErrors((prev) => ({ ...prev, mobile: null }));
                }
              }}
              error={errors.mobile}
              surfaceTone="cinematic"
              monoValue
              labelSize="sm"
              compactDesktop={isDesktop}
            />
          </div>

          <PasswordInput
            id="register-password"
            label="Password"
            leadingIcon="lock"
            autoComplete="new-password"
            placeholder="Create a strong password"
            value={password}
            onChange={(e) => {
              const nextVal = e.target.value;
              setPassword(nextVal);
              if (errors.password || errors.confirmPassword) {
                setErrors((prev) => ({
                  ...prev,
                  password: null,
                  confirmPassword:
                    confirmPassword && confirmPassword !== nextVal
                      ? 'Passwords do not match.'
                      : null,
                }));
              }
            }}
            error={errors.password}
            showStrength
            surfaceTone="cinematic"
            labelSize="sm"
            compactDesktop={isDesktop}
          />

          <PasswordInput
            id="register-confirm-password"
            label="Confirm Password"
            leadingIcon="verified_user"
            autoComplete="new-password"
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (errors.confirmPassword) {
                setErrors((prev) => ({ ...prev, confirmPassword: null }));
              }
            }}
            error={errors.confirmPassword}
            surfaceTone="cinematic"
            labelSize="sm"
            compactDesktop={isDesktop}
          />

          <div className="flex flex-col gap-1 pt-0.5">
            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                id="register-terms"
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => {
                  setTermsAccepted(e.target.checked);
                  if (errors.terms) {
                    setErrors((prev) => ({ ...prev, terms: null }));
                  }
                }}
                aria-invalid={Boolean(errors.terms)}
                className="mt-0.5 w-4 h-4 rounded-sm border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low text-primary accent-primary focus:ring-primary"
              />
              <span className="font-body text-body-sm text-on-surface-variant">
                I agree to the{' '}
                <button
                  type="button"
                  onClick={() =>
                    setNotice(
                      'Demo Terms of Service & Privacy Policy: SthalSync demonstration forms do not store user accounts or transmit personal data.'
                    )
                  }
                  className="text-primary hover:underline font-semibold"
                >
                  Terms of Service
                </button>{' '}
                and{' '}
                <button
                  type="button"
                  onClick={() =>
                    setNotice(
                      'Demo Terms of Service & Privacy Policy: SthalSync demonstration forms do not store user accounts or transmit personal data.'
                    )
                  }
                  className="text-primary hover:underline font-semibold"
                >
                  Privacy Policy
                </button>{' '}
                (Demo).
              </span>
            </label>

            {errors.terms ? (
              <p
                role="alert"
                className="font-body text-body-sm text-restricted"
              >
                {errors.terms}
              </p>
            ) : null}
          </div>

          <AuthButton
            type="submit"
            variant="primary"
            loading={loading}
            loadingLabel="Creating Demo Account..."
          >
            Create Account
          </AuthButton>

          <div className="flex items-center gap-3 my-0.5">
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
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-label text-label-lg text-primary hover:underline ml-1"
            >
              Sign In
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
