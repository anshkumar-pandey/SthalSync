import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { MaterialIcon } from '@/components/MaterialIcon';
import { AuthButton } from '@/components/auth/AuthButton';
import {
  AuthConfirmationPanel,
  AuthInlineNotice,
} from '@/components/auth/AuthFeedback';
import { AuthInput } from '@/components/auth/AuthInput';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { useAuth } from '@/context/AuthContext';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { validateEmail } from '@/utils/authValidation';

export function ForgotPasswordPage() {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const { resetPassword, isFirebaseConfigured, clearAuthError } = useAuth();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sentEmail, setSentEmail] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    clearAuthError();

    const err = validateEmail(email);
    setEmailError(err);
    if (err) return;

    setLoading(true);
    const trimmed = email.trim();
    try {
      await resetPassword(trimmed);
      setSentEmail(trimmed);
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Unable to send password reset email.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSentEmail(null);
    setEmailError(null);
    setSubmitError(null);
  };

  return (
    <AuthLayout
      variant="gateway"
      heritagePreset="auth-login"
      gatewayTag="ACCOUNT RECOVERY · FIREBASE"
      mobileTitle="Reset Your Password"
      mobileSubtitle="Enter your email to receive a Firebase password reset link."
    >
      {isDesktop ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <h1 className="font-aurora-display font-bold text-[26px] leading-[32px] text-aurora-text">
              Reset Your Password
            </h1>
            <span className="inline-flex items-center gap-1 font-aurora-mono text-[11px] px-2.5 py-1 rounded-full bg-[#1F6FB8]/10 dark:bg-brand-blue/15 border border-[#1F6FB8]/25 dark:border-brand-blue/35 text-[#1F6FB8] dark:text-brand-blue">
              NAGPUR
            </span>
          </div>
          <p className="font-aurora-body text-[13.5px] leading-[20px] text-aurora-muted">
            Enter the email address associated with your SthalSync account to receive a password reset link.
          </p>
        </div>
      ) : null}

      {submitError || !isFirebaseConfigured ? (
        <AuthInlineNotice
          tone="error"
          message={
            submitError ||
            'Firebase client configuration is missing in .env.local.'
          }
          onDismiss={() => setSubmitError(null)}
        />
      ) : null}

      {sentEmail ? (
        <AuthConfirmationPanel
          tag="RESET EMAIL SENT"
          title="Check Your Inbox"
          iconName="mark_email_read"
          description="If a Firebase account exists for this email address, a password reset link has been sent. Please inspect your inbox and spam folder."
          profileLabel="Requested Email"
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
            loadingLabel="Sending Reset Link..."
            disabled={!isFirebaseConfigured}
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
