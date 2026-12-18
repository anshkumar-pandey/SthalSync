import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { MaterialIcon } from '@/components/MaterialIcon';
import { AuthButton } from '@/components/auth/AuthButton';
import { AuthConfirmationPanel } from '@/components/auth/AuthFeedback';
import { AuthInput } from '@/components/auth/AuthInput';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { validateEmail } from '@/utils/authValidation';

export function ForgotPasswordPage() {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const timerRef = useRef<number | null>(null);

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sentEmail, setSentEmail] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const err = validateEmail(email);
    setEmailError(err);
    if (err) return;

    setLoading(true);
    const trimmed = email.trim();
    timerRef.current = window.setTimeout(() => {
      setLoading(false);
      setSentEmail(trimmed);
    }, 550);
  };

  const handleReset = () => {
    setSentEmail(null);
    setEmailError(null);
  };

  return (
    <AuthLayout
      variant="gateway"
      gatewayTag="ACCOUNT RECOVERY · DEMO"
      mobileTitle="Reset Your Password"
      mobileSubtitle="Enter your email to prepare a simulated password reset link."
    >
      {isDesktop ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <h1 className="font-headline text-headline-lg text-on-surface">
              Reset Your Password
            </h1>
            <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-surface-container border border-outline-variant text-primary">
              DEMO
            </span>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            Enter the email address associated with your SthalSync account and we will prepare a simulated recovery link.
          </p>
        </div>
      ) : null}

      {sentEmail ? (
        <AuthConfirmationPanel
          tag="DEMO RESET LINK SENT"
          title="Recovery Simulated"
          iconName="mark_email_read"
          description="Password recovery is simulated for demonstration only. No actual email or password reset link has been sent."
          profileLabel="Entered Email"
          profileValue={sentEmail}
          primaryActionLabel="Try Another Email"
          onPrimaryAction={handleReset}
          secondaryLinkTo="/login"
          secondaryLinkLabel="Back to Login"
        />
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <AuthInput
            id="forgot-email"
            label="Email Address"
            iconName="mail"
            type="email"
            autoComplete="email"
            placeholder="driver@sthalsync.city"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError(null);
            }}
            error={emailError}
            surfaceTone="gateway"
          />

          <AuthButton
            type="submit"
            variant="primary"
            loading={loading}
            loadingLabel="Preparing Demo Reset..."
          >
            Send Reset Link
          </AuthButton>

          <div className="pt-1 flex justify-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:underline"
            >
              <MaterialIcon name="arrow_back" size={18} />
              <span>Back to Login</span>
            </Link>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}
