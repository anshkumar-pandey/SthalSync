import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthButton } from '@/components/auth/AuthButton';
import {
  AuthConfirmationPanel,
  AuthInlineNotice,
} from '@/components/auth/AuthFeedback';
import { AuthInput } from '@/components/auth/AuthInput';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { MobileNumberInput } from '@/components/auth/MobileNumberInput';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { useAuth } from '@/context/AuthContext';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { cn } from '@/utils/cn';
import {
  formatE164Phone,
  validateCountryMobile,
  validateEmail,
  validatePasswordRequirement,
  validateRequiredText,
} from '@/utils/authValidation';

type RegistrationMode = 'driver' | 'employee';

interface RegisterErrors {
  fullName: string | null;
  email: string | null;
  mobile: string | null;
  password: string | null;
  confirmPassword: string | null;
  inviteCode: string | null;
  employeeCode: string | null;
  departmentName: string | null;
  terms: string | null;
}

const EMPTY_ERRORS: RegisterErrors = {
  fullName: null,
  email: null,
  mobile: null,
  password: null,
  confirmPassword: null,
  inviteCode: null,
  employeeCode: null,
  departmentName: null,
  terms: null,
};

export function RegisterPage() {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const navigate = useNavigate();

  const {
    firebaseUser,
    isAuthenticated,
    isFirebaseConfigured,
    profileStatus,
    authError,
    register,
    loginWithGoogle,
    completeDriverProfile,
    registerEmployee,
    completeEmployeeOnboarding,
    logout,
    clearAuthError,
  } = useAuth();

  const [mode, setMode] = useState<RegistrationMode>('driver');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [nationalMobile, setNationalMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [employeeCode, setEmployeeCode] = useState('');
  const [departmentName, setDepartmentName] = useState('');
  const [designation, setDesignation] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [errors, setErrors] = useState<RegisterErrors>(EMPTY_ERRORS);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [confirmedState, setConfirmedState] = useState<{
    email: string;
    role: 'DRIVER' | 'GOV_EMPLOYEE';
  } | null>(null);
  const [notice, setNotice] = useState<{ tone: 'info' | 'error'; message: string } | null>(
    null
  );

  // Pre-fill display name/email if Firebase session already exists (e.g., Google Sign-In)
  useEffect(() => {
    if (firebaseUser) {
      if (!fullName && firebaseUser.displayName) {
        setFullName(firebaseUser.displayName);
      }
      if (!email && firebaseUser.email) {
        setEmail(firebaseUser.email);
      }
    }
  }, [firebaseUser, fullName, email]);

  const needsProfileCompletionOnly =
    isAuthenticated && !confirmedState && profileStatus === 'missing_profile';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    clearAuthError();

    const formattedMobile = formatE164Phone(countryCode, nationalMobile);

    const nextErrors: RegisterErrors = {
      ...EMPTY_ERRORS,
      fullName: validateRequiredText(fullName, 'Full name'),
      email: needsProfileCompletionOnly ? null : validateEmail(email),
      mobile: validateCountryMobile(countryCode, nationalMobile, true),
      password: needsProfileCompletionOnly
        ? null
        : validatePasswordRequirement(password, 'register'),
      confirmPassword: needsProfileCompletionOnly
        ? null
        : !confirmPassword
          ? 'Please confirm your password.'
          : confirmPassword !== password
            ? 'Passwords do not match.'
            : null,
      inviteCode:
        mode === 'employee'
          ? validateRequiredText(inviteCode, 'Employee invite code')
          : null,
      employeeCode:
        mode === 'employee'
          ? validateRequiredText(employeeCode, 'Employee ID')
          : null,
      departmentName:
        mode === 'employee'
          ? validateRequiredText(departmentName, 'Department name')
          : null,
      terms: termsAccepted
        ? null
        : mode === 'employee'
          ? 'Please acknowledge the Terms and identity verification consent.'
          : 'Please accept the Terms and Privacy Policy to continue.',
    };

    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setSubmitting(true);
    try {
      if (mode === 'driver') {
        if (needsProfileCompletionOnly) {
          const principal = await completeDriverProfile({
            fullName: fullName.trim(),
            phoneNumber: formattedMobile || undefined,
          });
          if (principal && principal.email_verified && principal.phone_verified) {
            setConfirmedState({
              email: principal.email || firebaseUser?.email || email.trim(),
              role: 'DRIVER',
            });
          } else {
            navigate('/verify-account', { replace: true });
          }
        } else {
          const result = await register({
            fullName: fullName.trim(),
            email: email.trim(),
            mobile: formattedMobile || undefined,
            password,
          });
          setPassword('');
          setConfirmPassword('');
          if (
            result.backendUser &&
            result.backendUser.email_verified &&
            result.backendUser.phone_verified
          ) {
            setConfirmedState({
              email: result.backendUser.email || email.trim(),
              role: 'DRIVER',
            });
          } else {
            navigate('/verify-account', { replace: true });
          }
        }
      } else {
        const identity = needsProfileCompletionOnly
          ? await completeEmployeeOnboarding({
              full_name: fullName.trim(),
              phone_number: formattedMobile || undefined,
              invite_code: inviteCode.trim(),
              employee_code: employeeCode.trim(),
              department_name: departmentName.trim(),
              designation: designation.trim() || undefined,
              consent_acknowledged: termsAccepted,
            })
          : await registerEmployee({
              fullName: fullName.trim(),
              email: email.trim(),
              mobile: formattedMobile || undefined,
              password,
              invite_code: inviteCode.trim(),
              employee_code: employeeCode.trim(),
              department_name: departmentName.trim(),
              designation: designation.trim() || undefined,
              consent_acknowledged: termsAccepted,
            });
        setPassword('');
        setConfirmPassword('');
        if (identity.email_verified && identity.phone_verified) {
          setConfirmedState({
            email: identity.email || firebaseUser?.email || email.trim(),
            role: 'GOV_EMPLOYEE',
          });
        } else {
          navigate('/verify-account', { replace: true });
        }
      }
    } catch (err) {
      setPassword('');
      setConfirmPassword('');
      setNotice({
        tone: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Registration failed. Please verify your details and try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setNotice(null);
    clearAuthError();
    setGoogleLoading(true);
    try {
      const { hasProfile, backendUser, profileStatus: nextStatus } =
        await loginWithGoogle(true);
      if (hasProfile && backendUser) {
        if (!backendUser.email_verified || !backendUser.phone_verified) {
          navigate('/verify-account', { replace: true });
        } else {
          const isOpsAllowed =
            backendUser.role === 'ADMIN' ||
            (backendUser.role === 'GOV_EMPLOYEE' &&
              backendUser.employee_verification_status === 'VERIFIED');
          navigate(isOpsAllowed ? '/admin/overview' : '/explore', { replace: true });
        }
      } else if (nextStatus === 'missing_profile') {
        setNotice({
          tone: 'info',
          message:
            'Google account signed in. Please complete your SthalSync Driver registration or enter an Employee Invite code below.',
        });
      }
    } catch (err) {
      setNotice({
        tone: 'error',
        message:
          err instanceof Error ? err.message : 'Google sign-in failed. Please try again.',
      });
    } finally {
      setGoogleLoading(false);
    }
  };

  const activeError =
    notice ??
    (authError
      ? { tone: 'error' as const, message: authError }
      : !isFirebaseConfigured
        ? {
            tone: 'error' as const,
            message: 'Firebase client configuration is missing in .env.local.',
          }
        : null);

  return (
    <AuthLayout
      variant="cinematic"
      heritagePreset="auth-register"
      gatewayTag="URBAN MOBILITY NETWORK · NAGPUR"
      mobileTitle="Start Your Journey."
      mobileSubtitle="Create your Nagpur mobility account to discover verified parking."
    >
      {isDesktop ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-aurora-display font-bold text-[24px] leading-[30px] text-aurora-text">
              {needsProfileCompletionOnly
                ? 'Complete Your Profile'
                : 'Create Your Account'}
            </h2>
            <span className="font-aurora-mono text-[11px] px-2.5 py-1 rounded-full bg-[#006C4F]/10 dark:bg-brand-emerald/15 border border-[#006C4F]/25 dark:border-brand-emerald/35 text-[#006C4F] dark:text-brand-emerald">
              NAGPUR
            </span>
          </div>
          <p className="font-aurora-body text-[13.5px] leading-[20px] text-aurora-muted">
            {needsProfileCompletionOnly
              ? 'Finish creating your SthalSync profile in our database to unlock personalized features.'
              : 'Your smarter Nagpur journey starts here.'}
          </p>
        </div>
      ) : null}

      {activeError ? (
        <AuthInlineNotice
          tone={activeError.tone}
          message={activeError.message}
          onDismiss={() => {
            setNotice(null);
            clearAuthError();
          }}
        />
      ) : null}

      {isAuthenticated && !confirmedState && profileStatus !== 'ready' ? (
        <div className="rounded border border-outline-variant bg-surface-container-low/90 px-3 py-2 flex items-center justify-between gap-2">
          <span className="font-mono text-mono-sm text-on-surface truncate">
            Firebase: {firebaseUser?.email || firebaseUser?.uid}
          </span>
          <button
            type="button"
            onClick={() => {
              void logout();
            }}
            className="font-label text-label-sm text-primary hover:underline shrink-0"
          >
            Sign Out
          </button>
        </div>
      ) : null}

      {confirmedState ? (
        <AuthConfirmationPanel
          tag={
            confirmedState.role === 'GOV_EMPLOYEE'
              ? 'EMPLOYEE ONBOARDING QUEUED'
              : 'ACCOUNT REGISTERED'
          }
          title={
            confirmedState.role === 'GOV_EMPLOYEE'
              ? 'Pending Admin Approval'
              : 'Welcome to SthalSync'
          }
          iconName={
            confirmedState.role === 'GOV_EMPLOYEE' ? 'hourglass_top' : 'check_circle'
          }
          description={
            confirmedState.role === 'GOV_EMPLOYEE'
              ? 'Your Firebase credentials and government employee invite have been submitted. Operational and admin consoles remain locked until an Administrator verifies your identity.'
              : 'Your Firebase account and SthalSync Nagpur driver profile are now active.'
          }
          profileLabel="Registered Email"
          profileValue={confirmedState.email}
          primaryActionLabel="Continue to Explore"
          onPrimaryAction={() => navigate('/explore', { replace: true })}
          secondaryLinkTo="/saved"
          secondaryLinkLabel="View Saved Locations"
        />
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
          {/* Role selector allows ONLY Driver self-registration or Invite-gated Employee onboarding (never Admin) */}
          <div
            role="group"
            aria-label="Account registration type"
            className="grid grid-cols-2 gap-1.5 p-1 rounded-full border border-aurora-border bg-aurora-card/85"
          >
            <button
              type="button"
              onClick={() => {
                setMode('driver');
                setErrors(EMPTY_ERRORS);
              }}
              aria-pressed={mode === 'driver'}
              className={cn(
                'py-2 px-3 rounded-full font-aurora-body font-semibold text-[12.5px] transition-all duration-150',
                mode === 'driver'
                  ? 'bg-[#006C4F] text-white dark:bg-brand-emerald dark:text-[#002B1E] shadow-sm'
                  : 'text-aurora-muted hover:text-aurora-text'
              )}
            >
              Driver Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('employee');
                setErrors(EMPTY_ERRORS);
              }}
              aria-pressed={mode === 'employee'}
              className={cn(
                'py-2 px-3 rounded-full font-aurora-body font-semibold text-[12.5px] transition-all duration-150',
                mode === 'employee'
                  ? 'bg-[#006C4F] text-white dark:bg-brand-emerald dark:text-[#002B1E] shadow-sm'
                  : 'text-aurora-muted hover:text-aurora-text'
              )}
            >
              Employee Invite
            </button>
          </div>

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
              if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: null }));
            }}
            error={errors.fullName}
            surfaceTone="cinematic"
            labelSize="sm"
            compactDesktop={isDesktop}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {!needsProfileCompletionOnly ? (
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
                  if (errors.email) setErrors((prev) => ({ ...prev, email: null }));
                }}
                error={errors.email}
                surfaceTone="cinematic"
                labelSize="sm"
                compactDesktop={isDesktop}
              />
            ) : null}

            <MobileNumberInput
              id="register-mobile"
              label="Mobile Number (+91 default)"
              countryCode={countryCode}
              onCountryCodeChange={(nextCode) => {
                setCountryCode(nextCode);
                if (errors.mobile) setErrors((prev) => ({ ...prev, mobile: null }));
              }}
              nationalNumber={nationalMobile}
              onNationalNumberChange={(nextNumber) => {
                setNationalMobile(nextNumber);
                if (errors.mobile) setErrors((prev) => ({ ...prev, mobile: null }));
              }}
              error={errors.mobile}
              surfaceTone="cinematic"
              labelSize="sm"
              compactDesktop={isDesktop}
            />
          </div>

          {!needsProfileCompletionOnly ? (
            <>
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
            </>
          ) : null}

          {mode === 'employee' ? (
            <div className="flex flex-col gap-3 rounded border border-outline-variant bg-surface-container-low/60 dark:bg-surface-container/60 p-3">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <AuthInput
                  id="register-invite-code"
                  label="Admin Invite Code"
                  iconName="key"
                  type="text"
                  placeholder="STHAL-NAG-..."
                  value={inviteCode}
                  onChange={(e) => {
                    setInviteCode(e.target.value);
                    if (errors.inviteCode) {
                      setErrors((prev) => ({ ...prev, inviteCode: null }));
                    }
                  }}
                  error={errors.inviteCode}
                  surfaceTone="cinematic"
                  monoValue
                  labelSize="sm"
                  compactDesktop={isDesktop}
                />
                <AuthInput
                  id="register-employee-code"
                  label="Official Employee ID"
                  iconName="badge"
                  type="text"
                  placeholder="NMC-..."
                  value={employeeCode}
                  onChange={(e) => {
                    setEmployeeCode(e.target.value);
                    if (errors.employeeCode) {
                      setErrors((prev) => ({ ...prev, employeeCode: null }));
                    }
                  }}
                  error={errors.employeeCode}
                  surfaceTone="cinematic"
                  monoValue
                  labelSize="sm"
                  compactDesktop={isDesktop}
                />
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <AuthInput
                  id="register-department"
                  label="Department"
                  iconName="account_balance"
                  type="text"
                  placeholder="Nagpur Municipal Corporation"
                  value={departmentName}
                  onChange={(e) => {
                    setDepartmentName(e.target.value);
                    if (errors.departmentName) {
                      setErrors((prev) => ({ ...prev, departmentName: null }));
                    }
                  }}
                  error={errors.departmentName}
                  surfaceTone="cinematic"
                  labelSize="sm"
                  compactDesktop={isDesktop}
                />
                <AuthInput
                  id="register-designation"
                  label="Designation (Optional)"
                  iconName="work"
                  type="text"
                  placeholder="Zone Warden / Inspector"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  surfaceTone="cinematic"
                  labelSize="sm"
                  compactDesktop={isDesktop}
                />
              </div>
            </div>
          ) : null}

          <div className="flex flex-col gap-1 pt-0.5">
            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                id="register-terms"
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => {
                  setTermsAccepted(e.target.checked);
                  if (errors.terms) setErrors((prev) => ({ ...prev, terms: null }));
                }}
                aria-invalid={Boolean(errors.terms)}
                className="mt-0.5 w-4 h-4 rounded-sm border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low text-primary accent-primary focus:ring-primary"
              />
              <span className="font-body text-body-sm text-on-surface-variant">
                {mode === 'employee'
                  ? 'I consent to administrator review of my official employment identity and accept the SthalSync Terms.'
                  : 'I agree to the SthalSync Terms of Service and Privacy Policy.'}
              </span>
            </label>

            {errors.terms ? (
              <p role="alert" className="font-body text-body-sm text-restricted">
                {errors.terms}
              </p>
            ) : null}
          </div>

          <AuthButton
            type="submit"
            variant="primary"
            loading={submitting}
            loadingLabel={
              mode === 'employee' ? 'Submitting Onboarding...' : 'Creating Account...'
            }
            disabled={!isFirebaseConfigured || googleLoading}
          >
            {needsProfileCompletionOnly
              ? mode === 'employee'
                ? 'Submit Employee Onboarding'
                : 'Complete Driver Profile'
              : mode === 'employee'
                ? 'Onboard with Invite Code'
                : 'Create Account'}
          </AuthButton>

          {!needsProfileCompletionOnly ? (
            <>
              <div className="flex items-center gap-3 my-0.5">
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
                  void handleGoogleSignUp();
                }}
              >
                Continue with Google
              </AuthButton>
            </>
          ) : null}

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
