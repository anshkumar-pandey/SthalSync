import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { MaterialIcon } from '@/components/MaterialIcon';
import { AuthButton } from '@/components/auth/AuthButton';
import { AuthInlineNotice } from '@/components/auth/AuthFeedback';
import { AuthInput } from '@/components/auth/AuthInput';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { MobileNumberInput } from '@/components/auth/MobileNumberInput';
import { useAuth } from '@/context/AuthContext';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import {
  clearPhoneRecaptchaVerifierForHost,
  confirmFirebasePhoneOtp,
  ensurePhoneRecaptchaVerifier,
  invalidatePhoneRecaptchaVerifierForHost,
  isRecaptchaRecoverableError,
  mapFirebaseAuthError,
  RecaptchaLifecycleAbortedError,
  startFirebasePhoneOtp,
} from '@/services/firebase';
import {
  formatE164Phone,
  splitE164Phone,
  validateCountryMobile,
  validateOtpCode,
} from '@/utils/authValidation';
import {
  deriveVerificationChannelStatus,
  resolvePostAuthDestination,
} from '@/utils/authNavigation';
import { cn } from '@/utils/cn';

const EMAIL_RESEND_COOLDOWN_SEC = 60;
const OTP_RESEND_COOLDOWN_SEC = 60;
const MAX_OTP_VERIFY_ATTEMPTS = 5;
const RECAPTCHA_CONTAINER_ID = 'sthalsync-phone-recaptcha';

export function VerifyAccountPage() {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const navigate = useNavigate();
  const {
    firebaseUser,
    backendUser,
    profileStatus,
    authError,
    retryingBackend,
    sendVerificationEmail,
    reloadFirebaseClaims,
    syncVerification,
    retryBackendVerification,
    preparePhoneOtp,
    logout,
  } = useAuth();

  // Email verification state
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailCooldown, setEmailCooldown] = useState(0);
  const [emailNotice, setEmailNotice] = useState<{
    tone: 'info' | 'success' | 'error';
    message: string;
  } | null>(null);

  // Mobile OTP state
  const initialSplit = splitE164Phone(
    backendUser?.verified_phone_number ||
      backendUser?.phone_number ||
      firebaseUser?.phoneNumber
  );
  const [countryCode, setCountryCode] = useState(initialSplit.countryCode);
  const [nationalNumber, setNationalNumber] = useState(initialSplit.nationalNumber);
  const [editingVerifiedPhone, setEditingVerifiedPhone] = useState(false);
  const [phoneInputError, setPhoneInputError] = useState<string | null>(null);

  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [activeTargetE164, setActiveTargetE164] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpInputError, setOtpInputError] = useState<string | null>(null);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpAttempts, setOtpAttempts] = useState(0);
  const [otpSending, setOtpSending] = useState(false);
  const [otpConfirming, setOtpConfirming] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);
  const [initializingSession, setInitializingSession] = useState(true);
  const [pendingBackendSync, setPendingBackendSync] = useState(false);
  const [backendSyncError, setBackendSyncError] = useState<string | null>(null);
  const [phoneNotice, setPhoneNotice] = useState<{
    tone: 'info' | 'success' | 'error';
    message: string;
  } | null>(null);

  const [recaptchaHost, setRecaptchaHost] = useState<HTMLDivElement | null>(null);
  const mountedRef = useRef(true);
  const phoneHydratedRef = useRef(false);
  const initializedUidRef = useRef<string | null>(null);

  const {
    emailVerified,
    phoneVerified,
    firebaseClaimsVerified,
    backendSyncedAndVerified,
    needsBackendSync,
  } = deriveVerificationChannelStatus(firebaseUser, backendUser);
  const channelsReady = emailVerified && phoneVerified;

  useEffect(() => {
    if (phoneHydratedRef.current) return;
    const candidatePhone = backendUser?.phone_number || firebaseUser?.phoneNumber;
    if (candidatePhone) {
      const parsed = splitE164Phone(candidatePhone);
      setCountryCode(parsed.countryCode);
      setNationalNumber(parsed.nationalNumber);
      phoneHydratedRef.current = true;
    }
  }, [backendUser?.phone_number, firebaseUser?.phoneNumber]);

  useEffect(() => {
    const uid = firebaseUser?.uid ?? null;
    if (!uid) {
      initializedUidRef.current = null;
      setInitializingSession(false);
      return;
    }
    if (initializedUidRef.current === uid) {
      return;
    }
    initializedUidRef.current = uid;

    let cancelled = false;
    setInitializingSession(true);

    void (async () => {
      const refreshedUser = await reloadFirebaseClaims();
      if (cancelled) return;

      const claimState = deriveVerificationChannelStatus(refreshedUser, backendUser);
      if (claimState.needsBackendSync) {
        try {
          await syncVerification();
          if (!cancelled) {
            setBackendSyncError(null);
            setPendingBackendSync(false);
          }
        } catch (err) {
          if (!cancelled) {
            const msg =
              err instanceof Error
                ? err.message
                : 'Unable to reach SthalSync backend API for profile synchronization.';
            setBackendSyncError(msg);
            setPendingBackendSync(true);
          }
        }
      } else {
        setBackendSyncError(null);
        setPendingBackendSync(false);
      }

      if (!cancelled) {
        setInitializingSession(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [backendUser, firebaseUser?.uid, reloadFirebaseClaims, syncVerification]);

  useEffect(() => {
    if (emailCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setEmailCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [emailCooldown]);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setOtpCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpCooldown]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!recaptchaHost) return;
    return () => {
      clearPhoneRecaptchaVerifierForHost(recaptchaHost);
    };
  }, [recaptchaHost]);

  const handleResendEmail = async () => {
    if (emailCooldown > 0) return;
    setEmailNotice(null);
    setEmailBusy(true);
    try {
      await sendVerificationEmail();
      setEmailCooldown(EMAIL_RESEND_COOLDOWN_SEC);
      setEmailNotice({
        tone: 'info',
        message: `Verification link sent to ${
          backendUser?.email || firebaseUser?.email || 'your email'
        }. Open the link in your inbox, then click Refresh Verification Status.`,
      });
    } catch (err) {
      setEmailNotice({
        tone: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to send verification email right now.',
      });
    } finally {
      setEmailBusy(false);
    }
  };

  const handleRefreshEmailStatus = async () => {
    setEmailNotice(null);
    setEmailBusy(true);
    try {
      const refreshed = await reloadFirebaseClaims();
      if (!refreshed?.emailVerified) {
        setEmailNotice({
          tone: 'info',
          message:
            'Email is still marked unverified by Firebase. Confirm the verification link in your inbox or spam folder and try again.',
        });
        return;
      }

      try {
        await syncVerification();
        setBackendSyncError(null);
        setPendingBackendSync(false);
        setEmailNotice({
          tone: 'success',
          message: 'Email verification confirmed and synchronized with SthalSync.',
        });
      } catch (syncErr) {
        const msg =
          syncErr instanceof Error
            ? syncErr.message
            : 'Backend synchronization failed.';
        setBackendSyncError(msg);
        setPendingBackendSync(true);
        setEmailNotice({
          tone: 'error',
          message: `Email verified in Firebase, but backend sync failed: ${msg}`,
        });
      }
    } catch (err) {
      setEmailNotice({
        tone: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to refresh email verification status.',
      });
    } finally {
      if (mountedRef.current) {
        setEmailBusy(false);
      }
    }
  };

  const handleSendOtp = async () => {
    setPhoneNotice(null);
    setPhoneInputError(null);
    setOtpInputError(null);

    const mobileErr = validateCountryMobile(countryCode, nationalNumber, true);
    if (mobileErr) {
      setPhoneInputError(mobileErr);
      return;
    }
    if (otpCooldown > 0 || otpSending) return;
    if (!recaptchaHost) {
      setPhoneNotice({
        tone: 'error',
        message: 'Verification security container is still initializing. Please try again.',
      });
      return;
    }

    const e164Phone = formatE164Phone(countryCode, nationalNumber);
    setOtpSending(true);
    try {
      // 1. Server-side OTP rate limit & duplicate-number check before invoking Firebase reCAPTCHA/SMS.
      await preparePhoneOtp(e164Phone);

      // 2. Reuse the active RecaptchaVerifier for this host container, or initialize/render once.
      const verifier = await ensurePhoneRecaptchaVerifier(recaptchaHost, {
        onExpired: () => {
          if (!mountedRef.current) return;
          setPhoneNotice({
            tone: 'error',
            message:
              'reCAPTCHA verification expired. Click Send Verification OTP to start a fresh verification check.',
          });
        },
        onError: (widgetError) => {
          if (!mountedRef.current) return;
          setPhoneNotice({
            tone: 'error',
            message: widgetError
              ? mapFirebaseAuthError(widgetError)
              : 'Unable to initialize Firebase reCAPTCHA. Check your network or domain authorization and try again.',
          });
        },
      });

      const nextVerificationId = await startFirebasePhoneOtp(e164Phone, verifier);
      if (!mountedRef.current) return;
      setVerificationId(nextVerificationId);
      setActiveTargetE164(e164Phone);
      setOtpCode('');
      setOtpAttempts(0);
      setOtpCooldown(OTP_RESEND_COOLDOWN_SEC);
      setPhoneNotice({
        tone: 'info',
        message: `6-digit SMS verification OTP requested for ${e164Phone}.`,
      });
    } catch (err) {
      if (err instanceof RecaptchaLifecycleAbortedError || !mountedRef.current) {
        return;
      }
      if (isRecaptchaRecoverableError(err)) {
        invalidatePhoneRecaptchaVerifierForHost(recaptchaHost);
      }
      setPhoneNotice({
        tone: 'error',
        message: mapFirebaseAuthError(err),
      });
    } finally {
      if (mountedRef.current) {
        setOtpSending(false);
      }
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setPhoneNotice(null);
    setOtpInputError(null);

    if (!verificationId) {
      setOtpInputError('Request an OTP first before verifying.');
      return;
    }
    if (otpAttempts >= MAX_OTP_VERIFY_ATTEMPTS) {
      setPhoneNotice({
        tone: 'error',
        message:
          'Maximum OTP verification retries reached for this challenge. Request a new OTP to continue.',
      });
      return;
    }

    const codeErr = validateOtpCode(otpCode);
    if (codeErr) {
      setOtpInputError(codeErr);
      return;
    }

    setOtpConfirming(true);
    try {
      await confirmFirebasePhoneOtp(verificationId, otpCode);
    } catch (err) {
      setOtpAttempts((prev) => prev + 1);
      setPhoneNotice({
        tone: 'error',
        message: mapFirebaseAuthError(err),
      });
      setOtpConfirming(false);
      return;
    }

    try {
      const synced = await syncVerification();
      setPendingBackendSync(false);
      setBackendSyncError(null);
      setVerificationId(null);
      setActiveTargetE164(null);
      setOtpCode('');
      setEditingVerifiedPhone(false);
      setPhoneNotice({
        tone: 'success',
        message: `Mobile number ${
          synced?.verified_phone_number || ''
        } verified via Firebase OTP.`,
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Backend synchronization failed.';
      setPendingBackendSync(true);
      setBackendSyncError(msg);
      setVerificationId(null);
      setActiveTargetE164(null);
      setOtpCode('');
      setPhoneNotice({
        tone: 'error',
        message: `Mobile verified in Firebase, but backend sync failed: ${msg}`,
      });
    } finally {
      setOtpConfirming(false);
    }
  };

  const handleRetryBackendSync = async () => {
    setPhoneNotice(null);
    setBackendSyncError(null);
    setSyncBusy(true);
    try {
      const synced = await retryBackendVerification();
      if (!synced) {
        const msg =
          authError ||
          'Backend synchronization did not succeed. Check connectivity and try again.';
        setBackendSyncError(msg);
        setPendingBackendSync(true);
        return;
      }
      setPendingBackendSync(false);
      setBackendSyncError(null);
      setEditingVerifiedPhone(false);
      setPhoneNotice({
        tone: 'success',
        message: synced.verified_phone_number
          ? `Verification synchronized (${synced.verified_phone_number}).`
          : 'Backend verification claims synchronized successfully.',
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Backend synchronization failed. Please try again.';
      setBackendSyncError(msg);
      setPendingBackendSync(true);
    } finally {
      if (mountedRef.current) {
        setSyncBusy(false);
      }
    }
  };

  const handleChangeNumber = () => {
    phoneHydratedRef.current = true;
    setPendingBackendSync(false);
    setVerificationId(null);
    setActiveTargetE164(null);
    setOtpCode('');
    setOtpInputError(null);
    setPhoneInputError(null);
    setPhoneNotice(null);
    setOtpAttempts(0);
    setEditingVerifiedPhone(true);
  };

  const handleContinue = async () => {
    if (!channelsReady) return;
    let activePrincipal = backendUser;
    if (
      !activePrincipal ||
      !activePrincipal.email_verified ||
      !activePrincipal.phone_verified ||
      needsBackendSync
    ) {
      setSyncBusy(true);
      setBackendSyncError(null);
      try {
        activePrincipal = await syncVerification();
        setPendingBackendSync(false);
      } catch (err) {
        setPendingBackendSync(true);
        setBackendSyncError(
          err instanceof Error
            ? err.message
            : 'Unable to synchronize verification with backend.'
        );
        return;
      } finally {
        if (mountedRef.current) {
          setSyncBusy(false);
        }
      }
    }
    if (!activePrincipal?.email_verified || !activePrincipal?.phone_verified) {
      return;
    }
    navigate(resolvePostAuthDestination(activePrincipal), { replace: true });
  };

  return (
    <AuthLayout
      variant="gateway"
      heritagePreset="auth-verify"
      gatewayTag="MANDATORY VERIFICATION · FIREBASE"
      mobileTitle="Verify Your Account"
      mobileSubtitle="Complete email and mobile OTP verification to unlock SthalSync."
    >
      {isDesktop ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <h1 className="font-aurora-display font-bold text-[26px] leading-[32px] text-aurora-text">
              Account Verification
            </h1>
            <span className="font-aurora-mono text-[11px] px-2.5 py-1 rounded-full bg-[#006C4F]/10 dark:bg-brand-emerald/15 border border-[#006C4F]/25 dark:border-brand-emerald/35 text-[#006C4F] dark:text-brand-emerald">
              {backendUser?.role ?? 'ACCOUNT'}
            </span>
          </div>
          <p className="font-aurora-body text-[13.5px] leading-[20px] text-aurora-muted">
            Protected SthalSync features require both verified email ownership and Firebase OTP mobile verification.
          </p>
        </div>
      ) : null}

      {/* 1. Email Verification Card */}
      <section
        aria-label="Email verification status"
        className="rounded-2xl border border-aurora-border bg-aurora-card/70 p-4 flex flex-col gap-3"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <MaterialIcon name="mark_email_read" size={18} className="text-[#006C4F] dark:text-brand-emerald" />
            <span className="font-aurora-body font-semibold text-[14.5px] text-aurora-text">
              1. Email Verification
            </span>
          </div>
          <span
            className={cn(
              'font-aurora-mono text-[10.5px] px-2.5 py-0.5 rounded-full border',
              emailVerified
                ? 'border-[#006C4F]/30 dark:border-brand-emerald/35 bg-[#006C4F]/12 dark:bg-brand-emerald/15 text-[#006C4F] dark:text-brand-emerald'
                : 'border-[#9A5F12]/35 dark:border-brand-amber/40 bg-[#9A5F12]/12 dark:bg-brand-amber/15 text-[#9A5F12] dark:text-brand-amber'
            )}
          >
            {emailVerified ? 'EMAIL VERIFIED' : '● PENDING VERIFICATION'}
          </span>
        </div>

        <p className="font-mono text-mono-sm text-on-surface-variant break-all">
          {backendUser?.email || firebaseUser?.email || 'No email associated'}
        </p>

        {emailNotice ? (
          <AuthInlineNotice
            tone={emailNotice.tone}
            message={emailNotice.message}
            onDismiss={() => setEmailNotice(null)}
          />
        ) : null}

        {emailVerified ? (
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="font-body text-body-sm text-available">
              Your email address is verified with Firebase Authentication.
            </p>
            <button
              type="button"
              disabled={emailBusy}
              onClick={() => void handleRefreshEmailStatus()}
              className="font-label text-label-sm text-primary hover:underline disabled:opacity-60"
            >
              {emailBusy ? 'Checking...' : 'Recheck Status'}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="font-body text-body-sm text-on-surface-variant">
              Open the verification link sent to your inbox, then refresh your status.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <AuthButton
                variant="secondary"
                loading={emailBusy}
                loadingLabel="Sending..."
                disabled={emailCooldown > 0}
                onClick={() => void handleResendEmail()}
              >
                {emailCooldown > 0
                  ? `Resend (${emailCooldown}s)`
                  : 'Resend Verification Email'}
              </AuthButton>
              <AuthButton
                variant="primary"
                loading={emailBusy}
                loadingLabel="Checking..."
                onClick={() => void handleRefreshEmailStatus()}
              >
                Refresh Status
              </AuthButton>
            </div>
          </div>
        )}
      </section>

      {/* 2. Mobile Number OTP Verification Card */}
      <section
        aria-label="Mobile OTP verification"
        className="rounded-2xl border border-aurora-border bg-aurora-card/70 p-4 flex flex-col gap-3"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <MaterialIcon name="phonelink_lock" size={18} className="text-[#006C4F] dark:text-brand-emerald" />
            <span className="font-aurora-body font-semibold text-[14.5px] text-aurora-text">
              2. Mobile OTP Verification
            </span>
          </div>
          <span
            className={cn(
              'font-aurora-mono text-[10.5px] px-2.5 py-0.5 rounded-full border',
              phoneVerified
                ? 'border-[#006C4F]/30 dark:border-brand-emerald/35 bg-[#006C4F]/12 dark:bg-brand-emerald/15 text-[#006C4F] dark:text-brand-emerald'
                : 'border-[#9A5F12]/35 dark:border-brand-amber/40 bg-[#9A5F12]/12 dark:bg-brand-amber/15 text-[#9A5F12] dark:text-brand-amber'
            )}
          >
            {phoneVerified ? 'MOBILE VERIFIED' : '● OTP REQUIRED'}
          </span>
        </div>

        {phoneNotice ? (
          <AuthInlineNotice
            tone={phoneNotice.tone}
            message={phoneNotice.message}
            onDismiss={() => setPhoneNotice(null)}
          />
        ) : null}

        {phoneVerified && !editingVerifiedPhone ? (
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <p className="font-mono text-mono-sm text-on-surface">
                {backendUser?.verified_phone_number ||
                  backendUser?.phone_number ||
                  firebaseUser?.phoneNumber}
              </p>
              <p className="font-body text-body-sm text-available">
                Verified via Firebase Phone Authentication.
              </p>
            </div>
            <button
              type="button"
              onClick={handleChangeNumber}
              className="font-label text-label-sm text-primary hover:underline"
            >
              Change Number
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {!verificationId ? (
              <>
                <MobileNumberInput
                  id="verify-mobile-number"
                  label="Mobile Number (+91 India default)"
                  countryCode={countryCode}
                  onCountryCodeChange={(nextCode) => {
                    setCountryCode(nextCode);
                    if (phoneInputError) setPhoneInputError(null);
                  }}
                  nationalNumber={nationalNumber}
                  onNationalNumberChange={(nextNum) => {
                    setNationalNumber(nextNum);
                    if (phoneInputError) setPhoneInputError(null);
                  }}
                  error={phoneInputError}
                  disabled={otpSending}
                  surfaceTone="gateway"
                  labelSize="sm"
                />

                <p className="font-mono text-mono-sm text-on-surface-variant">
                  Protected by Firebase reCAPTCHA · SMS charges/quotas depend on your Firebase project plan.
                </p>

                <AuthButton
                  variant="primary"
                  loading={otpSending}
                  loadingLabel="Sending OTP..."
                  disabled={otpCooldown > 0}
                  onClick={() => void handleSendOtp()}
                >
                  {otpCooldown > 0
                    ? `Send OTP (${otpCooldown}s)`
                    : 'Send Verification OTP'}
                </AuthButton>
              </>
            ) : (
              <form onSubmit={handleVerifyOtp} noValidate className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2 text-body-sm">
                  <span className="font-mono text-mono-sm text-on-surface-variant">
                    Target: {activeTargetE164}
                  </span>
                  <button
                    type="button"
                    onClick={handleChangeNumber}
                    className="font-label text-label-sm text-primary hover:underline"
                  >
                    Change Number
                  </button>
                </div>

                <AuthInput
                  id="verify-otp-code"
                  label="6-Digit Verification OTP"
                  iconName="pin"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="123456"
                  value={otpCode}
                  onChange={(e) => {
                    setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                    if (otpInputError) setOtpInputError(null);
                  }}
                  error={otpInputError}
                  monoValue
                  surfaceTone="gateway"
                  labelSize="sm"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <AuthButton
                    type="submit"
                    variant="primary"
                    loading={otpConfirming}
                    loadingLabel="Verifying OTP..."
                    disabled={otpAttempts >= MAX_OTP_VERIFY_ATTEMPTS || otpSending}
                  >
                    Verify OTP
                  </AuthButton>
                  <AuthButton
                    variant="secondary"
                    loading={otpSending}
                    loadingLabel="Resending..."
                    disabled={otpCooldown > 0 || otpConfirming}
                    onClick={() => void handleSendOtp()}
                  >
                    {otpCooldown > 0 ? `Resend OTP (${otpCooldown}s)` : 'Resend OTP'}
                  </AuthButton>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Dedicated Firebase invisible reCAPTCHA mount node */}
        <div
          ref={setRecaptchaHost}
          id={RECAPTCHA_CONTAINER_ID}
          aria-hidden="true"
        />
      </section>

      {backendUser?.role === 'GOV_EMPLOYEE' &&
      backendUser.employee_verification_status !== 'VERIFIED' ? (
        <AuthInlineNotice
          tone="info"
          message={`Government employee onboarding status: ${backendUser.employee_verification_status}. Admin identity approval is still required for operations access after completing email and mobile verification.`}
        />
      ) : null}

      {(pendingBackendSync ||
        backendSyncError ||
        profileStatus === 'error' ||
        (firebaseClaimsVerified && !backendSyncedAndVerified)) ? (
        <section
          aria-label="Backend verification synchronization"
          className="rounded-2xl border border-[#1F6FB8]/35 dark:border-brand-blue/35 bg-[#1F6FB8]/10 dark:bg-brand-blue/10 p-4 flex flex-col gap-2.5"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-aurora-body font-semibold text-[14.5px] text-aurora-text">
              Backend Profile Synchronization
            </span>
            <span className="font-aurora-mono text-[10.5px] px-2.5 py-0.5 rounded-full border border-[#1F6FB8]/35 dark:border-brand-blue/40 bg-[#1F6FB8]/12 dark:bg-brand-blue/15 text-[#1F6FB8] dark:text-brand-blue">
              SYNC REQUIRED
            </span>
          </div>
          <AuthInlineNotice
            tone={backendSyncError || authError ? 'error' : 'info'}
            message={
              backendSyncError ||
              authError ||
              'Synchronize your verified Firebase claims with the SthalSync backend before entering protected routes.'
            }
          />
          <AuthButton
            variant="secondary"
            loading={syncBusy || retryingBackend}
            loadingLabel="Synchronizing Backend..."
            onClick={() => void handleRetryBackendSync()}
          >
            Retry Backend Verification
          </AuthButton>
        </section>
      ) : null}

      <div className="flex flex-col gap-2 pt-1">
        <AuthButton
          variant="primary"
          loading={syncBusy || initializingSession}
          loadingLabel={
            initializingSession
              ? 'Refreshing Verification Claims...'
              : 'Synchronizing Backend...'
          }
          disabled={!channelsReady}
          onClick={() => void handleContinue()}
        >
          {!channelsReady
            ? 'Complete Email & Mobile Verification to Continue'
            : backendSyncedAndVerified && !needsBackendSync
              ? 'Continue to SthalSync'
              : 'Sync & Continue to SthalSync'}
        </AuthButton>

        <AuthButton
          variant="secondary"
          disabled={syncBusy || retryingBackend}
          onClick={() => {
            void logout().then(() => navigate('/login', { replace: true }));
          }}
        >
          Sign Out
        </AuthButton>
      </div>
    </AuthLayout>
  );
}
