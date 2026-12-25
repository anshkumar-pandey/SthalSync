import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MaterialIcon } from '@/components/MaterialIcon';
import { useAuth } from '@/context/AuthContext';
import { fetchMyDriverReports, type DriverReportOut } from '@/services/parkingApi';
import { cn } from '@/utils/cn';

interface DriverAccountModalProps {
  open: boolean;
  initialTab?: 'profile' | 'reports';
  onClose: () => void;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return 'Not available';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  return new Date(parsed).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function DriverAccountModal({
  open,
  initialTab = 'profile',
  onClose,
}: DriverAccountModalProps) {
  const navigate = useNavigate();
  const {
    firebaseUser,
    backendUser,
    isAuthenticated,
    isProfileRegistered,
    profileStatus,
    updateProfile,
    sendVerificationEmail,
    reloadAuthSession,
    logout,
  } = useAuth();

  const [tab, setTab] = useState<'profile' | 'reports'>(initialTab);
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<{
    tone: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);
  const [verificationBusy, setVerificationBusy] = useState(false);

  const [reports, setReports] = useState<DriverReportOut[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setProfileNotice(null);
      setFullName(backendUser?.full_name || firebaseUser?.displayName || '');
      setPhoneNumber(backendUser?.phone_number || '');
    }
  }, [
    open,
    initialTab,
    backendUser?.full_name,
    backendUser?.phone_number,
    firebaseUser?.displayName,
  ]);

  const loadReports = useCallback(async () => {
    if (!isProfileRegistered) {
      setReports([]);
      setReportsError(null);
      return;
    }
    setReportsLoading(true);
    setReportsError(null);
    try {
      const rows = await fetchMyDriverReports();
      setReports(rows);
    } catch (err) {
      setReportsError(
        err instanceof Error
          ? err.message
          : 'Unable to load your submitted Nagpur parking reports.'
      );
    } finally {
      setReportsLoading(false);
    }
  }, [isProfileRegistered]);

  useEffect(() => {
    if (open && tab === 'reports' && isProfileRegistered) {
      void loadReports();
    }
  }, [open, tab, isProfileRegistered, loadReports]);

  const emailVerified = Boolean(
    backendUser?.email_verified ?? firebaseUser?.emailVerified
  );
  const phoneVerified = Boolean(backendUser?.phone_verified);
  const canOpenAdmin =
    backendUser?.role === 'ADMIN' ||
    (backendUser?.role === 'GOV_EMPLOYEE' &&
      backendUser?.employee_verification_status === 'VERIFIED');

  if (!open) return null;

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = fullName.trim();
    const cleanPhone = phoneNumber.trim();
    if (cleanName.length < 2) {
      setProfileNotice({
        tone: 'error',
        message: 'Full name must be at least 2 characters.',
      });
      return;
    }
    if (
      !phoneVerified &&
      cleanPhone &&
      !/^\+[1-9]\d{6,14}$/.test(cleanPhone.replace(/[\s\-()]+/g, ''))
    ) {
      setProfileNotice({
        tone: 'error',
        message: 'Include country code in E.164 format (for example, +919823000000).',
      });
      return;
    }

    setSavingProfile(true);
    setProfileNotice(null);
    try {
      await updateProfile({
        full_name: cleanName,
        ...(phoneVerified
          ? {}
          : {
              phone_number: cleanPhone ? cleanPhone.replace(/[\s\-()]+/g, '') : undefined,
            }),
      });
      setProfileNotice({
        tone: 'success',
        message: 'Profile details updated in SthalSync backend.',
      });
    } catch (err) {
      setProfileNotice({
        tone: 'error',
        message:
          err instanceof Error ? err.message : 'Unable to update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSendVerification = async () => {
    setVerificationBusy(true);
    setProfileNotice(null);
    try {
      await sendVerificationEmail();
      setProfileNotice({
        tone: 'info',
        message:
          'Verification email sent via Firebase. After confirming the link in your inbox, click Refresh Status.',
      });
    } catch (err) {
      setProfileNotice({
        tone: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to send verification email.',
      });
    } finally {
      setVerificationBusy(false);
    }
  };

  const handleRefreshSession = async () => {
    setVerificationBusy(true);
    setProfileNotice(null);
    try {
      const updated = await reloadAuthSession();
      setProfileNotice({
        tone: updated?.email_verified ? 'success' : 'info',
        message: updated?.email_verified
          ? 'Email address verification confirmed.'
          : 'Session refreshed. Email address is still marked unverified.',
      });
    } catch (err) {
      setProfileNotice({
        tone: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to refresh authentication state.',
      });
    } finally {
      setVerificationBusy(false);
    }
  };

  const handleSignOut = async () => {
    onClose();
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="driver-account-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-gutter-lg"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-2xl border border-aurora-border aurora-glass-card shadow-2xl p-gutter-xl flex flex-col gap-gutter-md animate-surface-enter font-aurora-body"
      >
        <div className="flex items-center justify-between border-b border-aurora-border pb-gutter-sm">
          <div>
            <span className="font-aurora-mono text-[10.5px] text-[#006C4F] dark:text-brand-emerald block">
              STHALSYNC ACCOUNT · NAGPUR
            </span>
            <h2
              id="driver-account-title"
              className="font-aurora-display font-bold text-[19px] text-aurora-text"
            >
              Driver Profile &amp; Activity
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="w-9 h-9 rounded-full border border-aurora-border bg-aurora-panel/90 flex items-center justify-center text-aurora-muted hover:text-aurora-text hover:border-border-hover transition-colors duration-state-change"
          >
            <MaterialIcon name="close" size={18} />
          </button>
        </div>

        {!isAuthenticated ? (
          <div className="flex flex-col gap-gutter-md">
            <p className="font-aurora-body text-[14px] text-aurora-muted">
              Sign in or register a SthalSync driver account to save Nagpur parking locations, submit discrepancy reports, track review history, and apply for parking permits.
            </p>
            <div className="flex items-center gap-gutter-sm flex-wrap">
              <Link
                to="/login"
                onClick={onClose}
                className="flex-1 min-w-[140px] min-h-10 px-4 rounded-full bg-[#006C4F] text-white dark:bg-brand-emerald dark:text-[#002B1E] font-aurora-body font-semibold text-[13px] shadow-sm flex items-center justify-center gap-1.5"
              >
                <MaterialIcon name="login" size={18} />
                <span>Sign In</span>
              </Link>
              <Link
                to="/register"
                onClick={onClose}
                className="flex-1 min-w-[140px] min-h-10 px-4 rounded-full border border-aurora-border bg-aurora-panel/90 text-aurora-text font-aurora-body font-semibold text-[13px] hover:border-border-hover flex items-center justify-center gap-1.5"
              >
                <MaterialIcon name="person_add" size={18} />
                <span>Create Driver Account</span>
              </Link>
            </div>
          </div>
        ) : !isProfileRegistered ? (
          <div className="flex flex-col gap-gutter-md">
            <div className="rounded-xl border border-unknown/50 bg-unknown-container/80 p-gutter-md text-on-unknown-container flex flex-col gap-1">
              <span className="font-aurora-mono text-[10.5px]">
                {profileStatus === 'missing_profile'
                  ? 'PROFILE REGISTRATION INCOMPLETE'
                  : 'BACKEND PROFILE UNAVAILABLE'}
              </span>
              <p className="font-aurora-body text-[13px]">
                Firebase identity{' '}
                <span className="font-mono">{firebaseUser?.email || firebaseUser?.uid}</span>{' '}
                is signed in, but a SthalSync database profile is required before saving locations, reporting issues, or applying for permits.
              </p>
            </div>
            <div className="flex items-center gap-gutter-sm flex-wrap">
              <Link
                to="/register"
                state={{ completeProfile: true }}
                onClick={onClose}
                className="flex-1 min-h-10 px-4 rounded-full bg-[#006C4F] text-white dark:bg-brand-emerald dark:text-[#002B1E] font-aurora-body font-semibold text-[13px] shadow-sm flex items-center justify-center gap-1.5"
              >
                <MaterialIcon name="badge" size={18} />
                <span>Complete Driver Registration</span>
              </Link>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="min-h-10 px-4 rounded-full border border-aurora-border bg-aurora-panel/90 text-aurora-text font-aurora-body font-semibold text-[13px] hover:border-border-hover"
              >
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Tab Switcher */}
            <div
              role="tablist"
              aria-label="Account sections"
              className="grid grid-cols-2 gap-1 p-1 rounded-full border border-aurora-border bg-aurora-card/80"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'profile'}
                onClick={() => setTab('profile')}
                className={cn(
                  'py-1.5 rounded-full font-aurora-body font-semibold text-[12.5px] transition-colors duration-state-change',
                  tab === 'profile'
                    ? 'bg-[#006C4F] text-white dark:bg-brand-emerald dark:text-[#002B1E] shadow-sm'
                    : 'text-aurora-muted hover:text-aurora-text'
                )}
              >
                Driver Profile
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'reports'}
                onClick={() => setTab('reports')}
                className={cn(
                  'py-1.5 rounded-full font-aurora-body font-semibold text-[12.5px] transition-colors duration-state-change',
                  tab === 'reports'
                    ? 'bg-[#006C4F] text-white dark:bg-brand-emerald dark:text-[#002B1E] shadow-sm'
                    : 'text-aurora-muted hover:text-aurora-text'
                )}
              >
                My Reports History
              </button>
            </div>

            {tab === 'profile' ? (
              <div className="flex flex-col gap-gutter-md">
                {/* Identity Summary, Email & Mobile Verification */}
                <div className="rounded-xl border border-aurora-border bg-aurora-card/75 p-gutter-md flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-aurora-mono text-[10.5px] text-[#006C4F] dark:text-brand-emerald">
                      ROLE: {backendUser?.role}
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={cn(
                          'font-aurora-mono text-[10.5px] px-2.5 py-0.5 rounded-full border',
                          emailVerified
                            ? 'border-available/50 text-available bg-available-container/40'
                            : 'border-unknown/50 text-unknown bg-unknown-container/40'
                        )}
                      >
                        {emailVerified ? 'EMAIL VERIFIED' : 'EMAIL UNVERIFIED'}
                      </span>
                      <span
                        className={cn(
                          'font-aurora-mono text-[10.5px] px-2.5 py-0.5 rounded-full border',
                          phoneVerified
                            ? 'border-available/50 text-available bg-available-container/40'
                            : 'border-unknown/50 text-unknown bg-unknown-container/40'
                        )}
                      >
                        {phoneVerified ? 'MOBILE VERIFIED' : 'MOBILE UNVERIFIED'}
                      </span>
                    </div>
                  </div>
                  <span className="font-aurora-body text-[13.5px] text-aurora-text">
                    {backendUser?.email || firebaseUser?.email || 'No email on file'}
                  </span>
                  {backendUser?.phone_number ? (
                    <span className="font-aurora-mono text-[11px] text-aurora-muted">
                      Mobile: {backendUser.phone_number}
                    </span>
                  ) : null}

                  {(!emailVerified || !phoneVerified) ? (
                    <div className="pt-2 border-t border-aurora-border flex items-center gap-2 flex-wrap">
                      <Link
                        to="/verify-account"
                        onClick={onClose}
                        className="px-3 py-1 rounded-full bg-[#006C4F] text-white dark:bg-brand-emerald dark:text-[#002B1E] font-aurora-body font-semibold text-[11.5px] inline-flex items-center gap-1 shadow-sm"
                      >
                        <MaterialIcon name="verified_user" size={14} />
                        <span>Verify Email / Mobile</span>
                      </Link>
                      {!emailVerified && firebaseUser?.email ? (
                        <button
                          type="button"
                          disabled={verificationBusy}
                          onClick={() => void handleSendVerification()}
                          className="px-3 py-1 rounded-full border border-aurora-border bg-aurora-panel/90 text-aurora-text font-aurora-body font-semibold text-[11.5px] disabled:opacity-60"
                        >
                          Send Verification Email
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={verificationBusy}
                        onClick={() => void handleRefreshSession()}
                        className="px-3 py-1 rounded-full border border-aurora-border bg-aurora-panel/90 text-aurora-text font-aurora-body font-semibold text-[11.5px] disabled:opacity-60"
                      >
                        Refresh Status
                      </button>
                    </div>
                  ) : null}
                </div>

                {profileNotice ? (
                  <div
                    role={profileNotice.tone === 'error' ? 'alert' : 'status'}
                    className={cn(
                      'rounded-xl border p-gutter-sm font-aurora-body text-[13px]',
                      profileNotice.tone === 'error'
                        ? 'border-restricted/50 bg-restricted-container/60 text-on-restricted-container'
                        : profileNotice.tone === 'success'
                          ? 'border-available/50 bg-available-container/60 text-on-available-container'
                          : 'border-aurora-border bg-aurora-card/85 text-aurora-text'
                    )}
                  >
                    {profileNotice.message}
                  </div>
                ) : null}

                {/* Editable Profile Fields */}
                <form onSubmit={handleSaveProfile} className="flex flex-col gap-gutter-sm">
                  <div>
                    <label
                      htmlFor="driver-profile-name"
                      className="font-aurora-mono text-[10.5px] text-aurora-muted block mb-1"
                    >
                      FULL NAME *
                    </label>
                    <input
                      id="driver-profile-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full min-h-10 px-3 rounded-xl border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-body text-[13.5px] hover:border-border-hover focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label
                        htmlFor="driver-profile-phone"
                        className="font-aurora-mono text-[10.5px] text-aurora-muted"
                      >
                        PHONE NUMBER
                      </label>
                      {phoneVerified ? (
                        <Link
                          to="/verify-account"
                          onClick={onClose}
                          className="font-aurora-body font-semibold text-[12px] text-[#006C4F] dark:text-brand-emerald hover:underline"
                        >
                          Change Number via OTP
                        </Link>
                      ) : null}
                    </div>
                    <input
                      id="driver-profile-phone"
                      type="tel"
                      value={phoneNumber}
                      disabled={phoneVerified}
                      readOnly={phoneVerified}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                      className="w-full min-h-10 px-3 rounded-xl border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-mono text-[12px] hover:border-border-hover focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-75 disabled:cursor-not-allowed"
                    />
                    {phoneVerified ? (
                      <p className="font-aurora-body text-[12px] text-aurora-muted mt-1">
                        Verified numbers can only be updated using Firebase Phone OTP verification.
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-aurora-border flex-wrap">
                    <div className="flex items-center gap-2">
                      {canOpenAdmin ? (
                        <Link
                          to="/admin/overview"
                          onClick={onClose}
                          className="px-3.5 min-h-9 rounded-full border border-[#006C4F]/40 dark:border-brand-emerald/40 bg-[#006C4F]/10 dark:bg-brand-emerald/15 text-[#006C4F] dark:text-brand-emerald font-aurora-body font-semibold text-[12.5px] flex items-center gap-1"
                        >
                          <MaterialIcon name="admin_panel_settings" size={16} />
                          <span>Admin Console</span>
                        </Link>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => void handleSignOut()}
                        className="px-3.5 min-h-9 rounded-full border border-aurora-border bg-aurora-panel/90 text-aurora-text font-aurora-body font-semibold text-[12.5px] hover:border-border-hover"
                      >
                        Sign Out
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="px-5 min-h-9 rounded-full bg-[#006C4F] hover:bg-[#05815F] text-white dark:bg-brand-emerald dark:hover:bg-[#24E3B0] dark:text-[#002B1E] font-aurora-body font-semibold text-[13px] shadow-sm transition-colors duration-state-change disabled:opacity-60"
                    >
                      {savingProfile ? 'Saving...' : 'Save Profile'}
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              /* My Reports History Tab */
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-aurora-mono text-[10.5px] text-aurora-muted">
                    SUBMITTED DISCREPANCY REPORTS
                  </span>
                  <button
                    type="button"
                    onClick={() => void loadReports()}
                    disabled={reportsLoading}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-aurora-border bg-aurora-panel/90 text-aurora-text font-aurora-mono text-[10.5px] hover:border-border-hover"
                  >
                    <MaterialIcon
                      name="refresh"
                      size={14}
                      className={reportsLoading ? 'spin-icon' : undefined}
                    />
                    <span>Refresh</span>
                  </button>
                </div>

                {reportsError ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-restricted/50 bg-restricted-container/60 text-on-restricted-container p-gutter-sm font-aurora-body text-[13px]"
                  >
                    {reportsError}
                  </div>
                ) : reportsLoading ? (
                  <p className="font-aurora-body text-[13px] text-aurora-muted py-4 text-center">
                    Loading your submitted reports...
                  </p>
                ) : reports.length === 0 ? (
                  <div className="rounded-xl border border-aurora-border bg-aurora-card/75 p-gutter-md text-center flex flex-col gap-1">
                    <span className="font-aurora-body font-semibold text-[14px] text-aurora-text">
                      No Reports Submitted Yet
                    </span>
                    <span className="font-aurora-body text-[13px] text-aurora-muted">
                      Report discrepancies from any Nagpur parking zone details drawer. Citizen reports queue for municipal review and never auto-alter availability.
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-gutter-xs max-h-72 overflow-y-auto">
                    {reports.map((rpt) => (
                      <div
                        key={rpt.id}
                        className="rounded-xl border border-aurora-border bg-aurora-card/75 p-gutter-sm flex flex-col gap-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-aurora-body font-semibold text-[13.5px] text-aurora-text block truncate">
                              {rpt.location_name || rpt.location_id.slice(0, 8)}
                            </span>
                            <span className="font-aurora-mono text-[10.5px] text-aurora-muted">
                              {rpt.ward_or_locality ? `${rpt.ward_or_locality} · ` : ''}
                              {rpt.category} · {formatDateTime(rpt.created_at)}
                            </span>
                          </div>
                          <span
                            className={cn(
                              'font-aurora-mono text-[10.5px] px-2.5 py-0.5 rounded-full border shrink-0',
                              rpt.status === 'RESOLVED' || rpt.status === 'VERIFIED'
                                ? 'border-available/50 text-available'
                                : rpt.status === 'REJECTED'
                                  ? 'border-restricted/50 text-restricted'
                                  : 'border-[#006C4F]/40 dark:border-brand-emerald/40 text-[#006C4F] dark:text-brand-emerald'
                            )}
                          >
                            {rpt.status}
                          </span>
                        </div>
                        {rpt.description ? (
                          <p className="font-aurora-body text-[13px] text-aurora-muted">
                            {rpt.description}
                          </p>
                        ) : null}
                        {rpt.latest_review_notes ? (
                          <div className="mt-1 pt-1 border-t border-aurora-border font-aurora-body text-[13px] text-aurora-text">
                            <span className="font-aurora-mono text-[10.5px] text-[#006C4F] dark:text-brand-emerald block">
                              ADMIN REVIEW ({formatDateTime(rpt.reviewed_at)}):
                            </span>
                            {rpt.latest_review_notes}
                          </div>
                        ) : (
                          <span className="font-aurora-mono text-[10.5px] text-aurora-muted">
                            Awaiting municipal verification · Availability unchanged
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
