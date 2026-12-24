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
        className="w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-gutter-xl flex flex-col gap-gutter-md animate-surface-enter"
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
          <div>
            <span className="font-mono text-mono-sm text-primary block">
              STHALSYNC ACCOUNT · NAGPUR
            </span>
            <h2
              id="driver-account-title"
              className="font-headline text-headline-md text-on-surface"
            >
              Driver Profile &amp; Activity
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="w-9 h-9 rounded border border-outline-variant flex items-center justify-center text-on-surface-variant hover:text-on-surface"
          >
            <MaterialIcon name="close" size={18} />
          </button>
        </div>

        {!isAuthenticated ? (
          <div className="flex flex-col gap-gutter-md">
            <p className="font-body text-body-md text-on-surface-variant">
              Sign in or register a SthalSync driver account to save Nagpur parking locations, submit discrepancy reports, track review history, and apply for parking permits.
            </p>
            <div className="flex items-center gap-gutter-sm flex-wrap">
              <Link
                to="/login"
                onClick={onClose}
                className="flex-1 min-w-[140px] min-h-10 px-gutter-md rounded bg-primary text-on-primary font-label text-label-lg flex items-center justify-center gap-1.5"
              >
                <MaterialIcon name="login" size={18} />
                <span>Sign In</span>
              </Link>
              <Link
                to="/register"
                onClick={onClose}
                className="flex-1 min-w-[140px] min-h-10 px-gutter-md rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-label text-label-lg flex items-center justify-center gap-1.5"
              >
                <MaterialIcon name="person_add" size={18} />
                <span>Create Driver Account</span>
              </Link>
            </div>
          </div>
        ) : !isProfileRegistered ? (
          <div className="flex flex-col gap-gutter-md">
            <div className="rounded border border-unknown bg-unknown-container p-gutter-md text-on-unknown-container flex flex-col gap-1">
              <span className="font-mono text-mono-sm">
                {profileStatus === 'missing_profile'
                  ? 'PROFILE REGISTRATION INCOMPLETE'
                  : 'BACKEND PROFILE UNAVAILABLE'}
              </span>
              <p className="font-body text-body-sm">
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
                className="flex-1 min-h-10 px-gutter-md rounded bg-primary text-on-primary font-label text-label-lg flex items-center justify-center gap-1.5"
              >
                <MaterialIcon name="badge" size={18} />
                <span>Complete Driver Registration</span>
              </Link>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="min-h-10 px-gutter-md rounded border border-outline-variant bg-surface-container-low text-on-surface font-label text-label-lg"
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
              className="grid grid-cols-2 gap-gutter-xs p-1 rounded-xl border border-card-border bg-surface-container-low dark:bg-surface-container"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'profile'}
                onClick={() => setTab('profile')}
                className={cn(
                  'py-1.5 rounded-lg font-label text-label-sm transition-colors duration-state-change',
                  tab === 'profile'
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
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
                  'py-1.5 rounded-lg font-label text-label-sm transition-colors duration-state-change',
                  tab === 'reports'
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                )}
              >
                My Reports History
              </button>
            </div>

            {tab === 'profile' ? (
              <div className="flex flex-col gap-gutter-md">
                {/* Identity Summary, Email & Mobile Verification */}
                <div className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-gutter-md flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-mono text-mono-sm text-primary">
                      ROLE: {backendUser?.role}
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={cn(
                          'font-mono text-mono-sm px-2 py-0.5 rounded-sm border',
                          emailVerified
                            ? 'border-available text-available bg-available-container/40'
                            : 'border-unknown text-unknown bg-unknown-container/40'
                        )}
                      >
                        {emailVerified ? 'EMAIL VERIFIED' : 'EMAIL UNVERIFIED'}
                      </span>
                      <span
                        className={cn(
                          'font-mono text-mono-sm px-2 py-0.5 rounded-sm border',
                          phoneVerified
                            ? 'border-available text-available bg-available-container/40'
                            : 'border-unknown text-unknown bg-unknown-container/40'
                        )}
                      >
                        {phoneVerified ? 'MOBILE VERIFIED' : 'MOBILE UNVERIFIED'}
                      </span>
                    </div>
                  </div>
                  <span className="font-body text-body-sm text-on-surface">
                    {backendUser?.email || firebaseUser?.email || 'No email on file'}
                  </span>
                  {backendUser?.phone_number ? (
                    <span className="font-mono text-mono-sm text-on-surface-variant">
                      Mobile: {backendUser.phone_number}
                    </span>
                  ) : null}

                  {(!emailVerified || !phoneVerified) ? (
                    <div className="pt-2 border-t border-outline-variant flex items-center gap-2 flex-wrap">
                      <Link
                        to="/verify-account"
                        onClick={onClose}
                        className="px-2.5 py-1 rounded-sm bg-primary text-on-primary font-label text-label-sm inline-flex items-center gap-1"
                      >
                        <MaterialIcon name="verified_user" size={14} />
                        <span>Verify Email / Mobile</span>
                      </Link>
                      {!emailVerified && firebaseUser?.email ? (
                        <button
                          type="button"
                          disabled={verificationBusy}
                          onClick={() => void handleSendVerification()}
                          className="px-2.5 py-1 rounded-sm border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low text-on-surface font-label text-label-sm disabled:opacity-60"
                        >
                          Send Verification Email
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={verificationBusy}
                        onClick={() => void handleRefreshSession()}
                        className="px-2.5 py-1 rounded-sm border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low text-on-surface font-label text-label-sm disabled:opacity-60"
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
                      'rounded border p-gutter-sm font-body text-body-sm',
                      profileNotice.tone === 'error'
                        ? 'border-restricted bg-restricted-container/60 text-on-restricted-container'
                        : profileNotice.tone === 'success'
                          ? 'border-available bg-available-container/60 text-on-available-container'
                          : 'border-primary bg-surface-container-low text-on-surface'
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
                      className="font-mono text-mono-sm text-on-surface-variant block mb-1"
                    >
                      FULL NAME *
                    </label>
                    <input
                      id="driver-profile-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full min-h-10 px-3 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-body text-body-sm focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label
                        htmlFor="driver-profile-phone"
                        className="font-mono text-mono-sm text-on-surface-variant"
                      >
                        PHONE NUMBER
                      </label>
                      {phoneVerified ? (
                        <Link
                          to="/verify-account"
                          onClick={onClose}
                          className="font-label text-label-sm text-primary hover:underline"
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
                      className="w-full min-h-10 px-3 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-mono text-mono-sm focus:outline-none focus:border-primary disabled:opacity-75 disabled:cursor-not-allowed"
                    />
                    {phoneVerified ? (
                      <p className="font-body text-body-sm text-on-surface-variant mt-1">
                        Verified numbers can only be updated using Firebase Phone OTP verification.
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant flex-wrap">
                    <div className="flex items-center gap-2">
                      {canOpenAdmin ? (
                        <Link
                          to="/admin/overview"
                          onClick={onClose}
                          className="px-3 min-h-9 rounded border border-primary text-primary font-label text-label-sm flex items-center gap-1"
                        >
                          <MaterialIcon name="admin_panel_settings" size={16} />
                          <span>Admin Console</span>
                        </Link>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => void handleSignOut()}
                        className="px-3 min-h-9 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-label text-label-sm"
                      >
                        Sign Out
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="px-4 min-h-9 rounded bg-primary text-on-primary font-label text-label-lg disabled:opacity-60"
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
                  <span className="font-mono text-mono-sm text-on-surface-variant">
                    SUBMITTED DISCREPANCY REPORTS
                  </span>
                  <button
                    type="button"
                    onClick={() => void loadReports()}
                    disabled={reportsLoading}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border border-outline-variant text-on-surface font-mono text-mono-sm hover:border-primary"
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
                    className="rounded border border-restricted bg-restricted-container/60 text-on-restricted-container p-gutter-sm font-body text-body-sm"
                  >
                    {reportsError}
                  </div>
                ) : reportsLoading ? (
                  <p className="font-body text-body-sm text-on-surface-variant py-4 text-center">
                    Loading your submitted reports...
                  </p>
                ) : reports.length === 0 ? (
                  <div className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-gutter-md text-center flex flex-col gap-1">
                    <span className="font-label text-label-lg text-on-surface">
                      No Reports Submitted Yet
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      Report discrepancies from any Nagpur parking zone details drawer. Citizen reports queue for municipal review and never auto-alter availability.
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-gutter-xs max-h-72 overflow-y-auto">
                    {reports.map((rpt) => (
                      <div
                        key={rpt.id}
                        className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-gutter-sm flex flex-col gap-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-label text-label-lg text-on-surface block truncate">
                              {rpt.location_name || rpt.location_id.slice(0, 8)}
                            </span>
                            <span className="font-mono text-mono-sm text-on-surface-variant">
                              {rpt.ward_or_locality ? `${rpt.ward_or_locality} · ` : ''}
                              {rpt.category} · {formatDateTime(rpt.created_at)}
                            </span>
                          </div>
                          <span
                            className={cn(
                              'font-mono text-mono-sm px-2 py-0.5 rounded-sm border shrink-0',
                              rpt.status === 'RESOLVED' || rpt.status === 'VERIFIED'
                                ? 'border-available text-available'
                                : rpt.status === 'REJECTED'
                                  ? 'border-restricted text-restricted'
                                  : 'border-primary text-primary'
                            )}
                          >
                            {rpt.status}
                          </span>
                        </div>
                        {rpt.description ? (
                          <p className="font-body text-body-sm text-on-surface-variant">
                            {rpt.description}
                          </p>
                        ) : null}
                        {rpt.latest_review_notes ? (
                          <div className="mt-1 pt-1 border-t border-outline-variant font-body text-body-sm text-on-surface">
                            <span className="font-mono text-mono-sm text-primary block">
                              ADMIN REVIEW ({formatDateTime(rpt.reviewed_at)}):
                            </span>
                            {rpt.latest_review_notes}
                          </div>
                        ) : (
                          <span className="font-mono text-mono-sm text-on-surface-variant">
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
