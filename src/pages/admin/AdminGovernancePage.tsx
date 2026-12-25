import { useMemo, useState, type FormEvent } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
import { AdminKpiCard } from '@/components/admin/AdminKpiCard';
import { useAdmin } from '@/context/AdminContext';
import { useAuth } from '@/context/AuthContext';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { AdminLayout } from '@/layouts/AdminLayout';
import type { AdminUserVerificationFilter } from '@/types/admin';
import { cn } from '@/utils/cn';

function formatAuditTime(iso: string | null): string {
  if (!iso) return 'Not recorded';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  return new Date(parsed).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminGovernancePage() {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const { backendUser } = useAuth();
  const {
    verifications,
    invites,
    userAccounts,
    auditLogs,
    adminOnlyError,
    loading,
    issueEmployeeInvite,
    decideEmployeeVerification,
    showAdminToast,
  } = useAdmin();

  const [deptName, setDeptName] = useState('Nagpur Municipal Traffic Cell');
  const [assignedWard, setAssignedWard] = useState('');
  const [targetEmail, setTargetEmail] = useState('');
  const [expiresHours, setExpiresHours] = useState('72');
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [generatedInvite, setGeneratedInvite] = useState<{
    invite_id: string;
    invite_code: string;
    expires_at: string;
  } | null>(null);

  const [empStatusFilter, setEmpStatusFilter] = useState<
    'ALL' | 'PENDING_APPROVAL' | 'VERIFIED' | 'REJECTED'
  >('ALL');
  const [decisionNotesByUser, setDecisionNotesByUser] = useState<
    Record<string, string>
  >({});
  const [decisionBusyUser, setDecisionBusyUser] = useState<string | null>(null);
  const [decisionError, setDecisionError] = useState<string | null>(null);

  const [userVerifFilter, setUserVerifFilter] =
    useState<AdminUserVerificationFilter>('ALL');
  const [userRoleFilter, setUserRoleFilter] = useState<
    'ALL' | 'DRIVER' | 'GOV_EMPLOYEE' | 'ADMIN'
  >('ALL');
  const [userQuery, setUserQuery] = useState('');
  const [auditQuery, setAuditQuery] = useState('');

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return userAccounts.filter((usr) => {
      if (userRoleFilter !== 'ALL' && usr.role !== userRoleFilter) return false;
      if (userVerifFilter === 'VERIFIED' && !usr.account_verified) return false;
      if (userVerifFilter === 'UNVERIFIED' && usr.account_verified) return false;
      if (userVerifFilter === 'EMAIL_PENDING' && usr.email_verified) return false;
      if (userVerifFilter === 'MOBILE_PENDING' && usr.phone_verified) return false;
      if (!q) return true;
      return (
        usr.full_name.toLowerCase().includes(q) ||
        (usr.email ?? '').toLowerCase().includes(q) ||
        (usr.phone_number ?? '').toLowerCase().includes(q)
      );
    });
  }, [userAccounts, userQuery, userRoleFilter, userVerifFilter]);

  const pendingVerifications = useMemo(
    () => verifications.filter((v) => v.status === 'PENDING_APPROVAL'),
    [verifications]
  );

  const filteredVerifications = useMemo(() => {
    if (empStatusFilter === 'ALL') return verifications;
    return verifications.filter((v) => v.status === empStatusFilter);
  }, [verifications, empStatusFilter]);

  const activeInvitesCount = useMemo(() => {
    const now = Date.now();
    return invites.filter((inv) => {
      if (inv.used_at) return false;
      const exp = Date.parse(inv.expires_at);
      return Number.isNaN(exp) ? true : exp > now;
    }).length;
  }, [invites]);

  const filteredAuditLogs = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      (log) =>
        log.action.toLowerCase().includes(q) ||
        log.target_type.toLowerCase().includes(q) ||
        log.target_id.toLowerCase().includes(q) ||
        log.summary.toLowerCase().includes(q) ||
        (log.actor_name ?? '').toLowerCase().includes(q) ||
        (log.actor_email ?? '').toLowerCase().includes(q)
    );
  }, [auditLogs, auditQuery]);

  const handleIssueInvite = async (e: FormEvent) => {
    e.preventDefault();
    if (deptName.trim().length < 2) {
      setInviteError('Department name must be at least 2 characters.');
      return;
    }
    const hrs = Number.parseInt(expiresHours, 10);
    if (Number.isNaN(hrs) || hrs < 1 || hrs > 720) {
      setInviteError('Expiry must be between 1 and 720 hours.');
      return;
    }
    setInviteError(null);
    setInviteBusy(true);
    try {
      const created = await issueEmployeeInvite({
        department_name: deptName.trim(),
        assigned_ward: assignedWard.trim() || undefined,
        target_email: targetEmail.trim() || undefined,
        expires_in_hours: hrs,
      });
      setGeneratedInvite(created);
      setAssignedWard('');
      setTargetEmail('');
    } catch (err) {
      setInviteError(
        err instanceof Error ? err.message : 'Unable to issue employee invite.'
      );
    } finally {
      setInviteBusy(false);
    }
  };

  const handleCopyInviteCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showAdminToast('One-time invite code copied to clipboard.');
    } catch {
      showAdminToast(`Copy manually: ${code}`);
    }
  };

  const handleDecideEmployee = async (
    userId: string,
    decision: 'VERIFIED' | 'REJECTED'
  ) => {
    const note = (decisionNotesByUser[userId] ?? '').trim();
    if (note.length < 3) {
      setDecisionError(
        'Enter review notes (at least 3 characters) before recording an employee decision.'
      );
      return;
    }
    setDecisionError(null);
    setDecisionBusyUser(userId);
    try {
      await decideEmployeeVerification(userId, decision, note);
    } catch (err) {
      setDecisionError(
        err instanceof Error
          ? err.message
          : 'Unable to record employee verification decision.'
      );
    } finally {
      setDecisionBusyUser(null);
    }
  };

  return (
    <AdminLayout
      activeSection="governance"
      title="Employees & Audit Governance"
      subtitle="ADMIN-only government employee verification queue, single-use onboarding invites, and audit trail."
      mobileSubtitle="ADMIN-only onboarding, verification & audit logs"
      hideRegionSelectorOnDesktop
    >
      {adminOnlyError ? (
        <div
          role="alert"
          className="rounded-2xl border border-restricted/50 bg-restricted-container/70 text-on-restricted-container px-4 py-3 flex items-center gap-2.5 shadow-sm"
        >
          <MaterialIcon name="gpp_bad" size={18} />
          <span className="font-aurora-body text-[13px]">{adminOnlyError}</span>
        </div>
      ) : null}

      {/* Summary KPIs */}
      <section
        aria-label="Governance summary KPIs"
        className={cn(
          'grid gap-4',
          isDesktop ? 'grid-cols-4' : 'grid-cols-2 gap-2.5'
        )}
      >
        <AdminKpiCard
          label="Pending Employee Approvals"
          value={loading ? '—' : String(pendingVerifications.length)}
          sublabel="AWAITING ADMIN DECISION"
          tagLabel="LIVE"
          demoTagTone={pendingVerifications.length > 0 ? 'restricted' : undefined}
          valueTone={pendingVerifications.length > 0 ? 'restricted' : 'default'}
          compact={!isDesktop}
        />
        <AdminKpiCard
          label="Total Employee Records"
          value={loading ? '—' : String(verifications.length)}
          sublabel="ONBOARDED APPLICATIONS"
          tagLabel="LIVE"
          compact={!isDesktop}
        />
        <AdminKpiCard
          label="Active Unused Invites"
          value={loading ? '—' : String(activeInvitesCount)}
          sublabel={`${invites.length} TOTAL ISSUED`}
          tagLabel="LIVE"
          demoTagTone="primary"
          compact={!isDesktop}
        />
        <AdminKpiCard
          label="Recorded Audit Events"
          value={loading ? '—' : String(auditLogs.length)}
          sublabel="LATEST 40 EVENTS"
          tagLabel="LIVE"
          demoTagTone="available"
          compact={!isDesktop}
        />
      </section>

      {/* Invite Form + Employee Verification Queue */}
      <section
        aria-label="Employee onboarding and verification"
        className={cn(
          'grid gap-5 items-start',
          isDesktop ? 'grid-cols-12' : 'grid-cols-1'
        )}
      >
        {/* Issue Single-Use Invite (4 cols on desktop) */}
        <div
          className={cn(
            'rounded-2xl border border-aurora-border aurora-glass-card p-5 flex flex-col gap-3.5 shadow-sm',
            isDesktop ? 'col-span-4' : ''
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="font-aurora-mono text-[10.5px] text-[#006C4F] dark:text-brand-emerald">
                INVITE ISSUANCE · ADMIN ONLY
              </span>
              <h2 className="font-aurora-display font-bold text-[19px] text-aurora-text">
                Issue Employee Invite
              </h2>
            </div>
            <MaterialIcon name="key" size={20} className="text-[#006C4F] dark:text-brand-emerald" />
          </div>

          <p className="font-aurora-body text-[13px] text-aurora-muted">
            Public employee self-registration is disabled. Issue a single-use invite code for verified municipal personnel.
          </p>

          {inviteError ? (
            <div
              role="alert"
              className="rounded-xl border border-restricted/50 bg-restricted-container/60 text-on-restricted-container px-3.5 py-2.5 font-aurora-body text-[13px]"
            >
              {inviteError}
            </div>
          ) : null}

          {generatedInvite ? (
            <div className="rounded-xl border border-available/50 bg-available-container/60 text-on-available-container p-3.5 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-aurora-mono text-[10.5px] font-semibold">
                  ONE-TIME INVITE CODE (SHOWN ONCE)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void handleCopyInviteCode(generatedInvite.invite_code)
                  }
                  className="px-2.5 py-0.5 rounded-full bg-[#006C4F] text-white dark:bg-brand-emerald dark:text-[#002B1E] font-aurora-mono text-[10.5px] shadow-sm"
                >
                  Copy
                </button>
              </div>
              <code className="font-aurora-mono text-[12.5px] break-all select-all">
                {generatedInvite.invite_code}
              </code>
              <span className="font-aurora-mono text-[10.5px]">
                Expires: {formatAuditTime(generatedInvite.expires_at)}
              </span>
            </div>
          ) : null}

          <form onSubmit={handleIssueInvite} className="flex flex-col gap-3">
            <div>
              <label
                htmlFor="invite-dept"
                className="font-aurora-mono text-[10.5px] text-aurora-muted block mb-1"
              >
                DEPARTMENT NAME *
              </label>
              <input
                id="invite-dept"
                type="text"
                required
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                className="w-full min-h-10 px-3 rounded-xl border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-body text-[13px] hover:border-border-hover focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="invite-ward"
                className="font-aurora-mono text-[10.5px] text-aurora-muted block mb-1"
              >
                ASSIGNED NAGPUR WARD (OPTIONAL)
              </label>
              <input
                id="invite-ward"
                type="text"
                value={assignedWard}
                onChange={(e) => setAssignedWard(e.target.value)}
                placeholder="e.g. Sitabuldi / Dharampeth"
                className="w-full min-h-10 px-3 rounded-xl border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-body text-[13px] hover:border-border-hover focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="invite-email"
                className="font-aurora-mono text-[10.5px] text-aurora-muted block mb-1"
              >
                TARGET EMAIL RESTRICTION (OPTIONAL)
              </label>
              <input
                id="invite-email"
                type="email"
                value={targetEmail}
                onChange={(e) => setTargetEmail(e.target.value)}
                placeholder="officer@nmcnagpur.gov.in"
                className="w-full min-h-10 px-3 rounded-xl border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-body text-[13px] hover:border-border-hover focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="invite-hours"
                className="font-aurora-mono text-[10.5px] text-aurora-muted block mb-1"
              >
                EXPIRY (HOURS, 1–720)
              </label>
              <input
                id="invite-hours"
                type="number"
                min={1}
                max={720}
                required
                value={expiresHours}
                onChange={(e) => setExpiresHours(e.target.value)}
                className="w-full min-h-10 px-3 rounded-xl border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-mono text-[12px] hover:border-border-hover focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <button
              type="submit"
              disabled={inviteBusy}
              className="min-h-10 px-5 rounded-full bg-[#006C4F] hover:bg-[#05815F] text-white dark:bg-brand-emerald dark:hover:bg-[#24E3B0] dark:text-[#002B1E] font-aurora-body font-semibold text-[13px] shadow-sm transition-colors duration-state-change disabled:opacity-60"
            >
              {inviteBusy ? 'Issuing Invite...' : 'Generate Single-Use Invite'}
            </button>
          </form>

          {/* Issued Invites Metadata */}
          <div className="pt-3 border-t border-aurora-border flex flex-col gap-2">
            <span className="font-aurora-mono text-[10.5px] text-aurora-muted">
              RECENTLY ISSUED INVITES ({invites.length})
            </span>
            {invites.length === 0 ? (
              <p className="font-aurora-body text-[13px] text-aurora-muted">
                No employee invites issued yet.
              </p>
            ) : (
              <div className="flex flex-col gap-2 max-h-56 overflow-y-auto">
                {invites.slice(0, 10).map((inv) => (
                  <div
                    key={inv.id}
                    className="p-2.5 rounded-xl border border-aurora-border bg-aurora-card/75 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="font-aurora-body font-medium text-[13px] text-aurora-text block truncate">
                        {inv.department_name}
                      </span>
                      <span className="font-aurora-mono text-[10.5px] text-aurora-muted block truncate">
                        {inv.target_email || 'Any invited email'} · Exp{' '}
                        {formatAuditTime(inv.expires_at)}
                      </span>
                    </div>
                    <span
                      className={cn(
                        'font-aurora-mono text-[10.5px] px-2.5 py-0.5 rounded-full shrink-0 border',
                        inv.used_at
                          ? 'border-aurora-border bg-aurora-panel/80 text-aurora-muted'
                          : 'border-available/40 bg-available-container/60 text-on-available-container'
                      )}
                    >
                      {inv.used_at ? 'USED' : 'ACTIVE'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Employee Verification Queue (8 cols on desktop) */}
        <div
          className={cn(
            'rounded-2xl border border-aurora-border aurora-glass-card p-5 flex flex-col gap-4 shadow-sm',
            isDesktop ? 'col-span-8' : ''
          )}
        >
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <span className="font-aurora-mono text-[10.5px] text-[#006C4F] dark:text-brand-emerald">
                IDENTITY VERIFICATION QUEUE
              </span>
              <h2 className="font-aurora-display font-bold text-[19px] text-aurora-text">
                Government Employee Onboarding Applications
              </h2>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                ['ALL', 'PENDING_APPROVAL', 'VERIFIED', 'REJECTED'] as const
              ).map((st) => (
                <button
                  key={st}
                  type="button"
                  aria-pressed={empStatusFilter === st}
                  onClick={() => setEmpStatusFilter(st)}
                  className={cn(
                    'px-3 py-1.5 rounded-full font-aurora-mono text-[10.5px] font-semibold transition-colors duration-state-change',
                    empStatusFilter === st
                      ? 'bg-[#006C4F] text-white dark:bg-brand-emerald dark:text-[#002B1E] shadow-sm'
                      : 'border border-aurora-border bg-aurora-panel/90 text-aurora-muted hover:text-aurora-text hover:border-border-hover'
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {decisionError ? (
            <div
              role="alert"
              className="rounded-xl border border-restricted/50 bg-restricted-container/60 text-on-restricted-container px-3.5 py-2.5 font-aurora-body text-[13px]"
            >
              {decisionError}
            </div>
          ) : null}

          {filteredVerifications.length === 0 ? (
            <div className="p-8 rounded-xl border border-aurora-border bg-aurora-card/75 flex flex-col items-center text-center gap-2">
              <MaterialIcon
                name="badge"
                size={28}
                className="text-aurora-muted"
              />
              <span className="font-aurora-body font-semibold text-[14px] text-aurora-text">
                No Employee Verification Records
              </span>
              <p className="font-aurora-body text-[13px] text-aurora-muted max-w-md">
                {verifications.length === 0
                  ? 'No government employee onboarding submissions exist yet.'
                  : 'No employee onboarding records match the selected status filter.'}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredVerifications.map((emp) => {
                const isSelf = backendUser?.user_id === emp.user_id;
                const isBusy = decisionBusyUser === emp.user_id;
                const draftNotes =
                  decisionNotesByUser[emp.user_id] ?? emp.review_notes ?? '';

                return (
                  <div
                    key={emp.verification_id}
                    className="rounded-xl border border-aurora-border bg-aurora-card/75 p-4 flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-aurora-body font-semibold text-[14.5px] text-aurora-text">
                            {emp.full_name}
                          </span>
                          <span className="font-aurora-mono text-[10.5px] px-2.5 py-0.5 rounded-full bg-aurora-panel/90 border border-aurora-border text-[#006C4F] dark:text-brand-emerald">
                            {emp.employee_code}
                          </span>
                        </div>
                        <span className="font-aurora-body text-[13px] text-aurora-muted block">
                          {emp.department_name}
                          {emp.designation ? ` · ${emp.designation}` : ''}
                        </span>
                        <span className="font-aurora-mono text-[11px] text-aurora-muted block">
                          {emp.email || 'No email'} · {emp.phone_number || 'No mobile'} · Consent:{' '}
                          {emp.consent_recorded_at
                            ? formatAuditTime(emp.consent_recorded_at)
                            : 'Not recorded'}
                        </span>
                        <div className="flex items-center gap-1.5 flex-wrap mt-2">
                          <span
                            className={cn(
                              'font-aurora-mono text-[10px] px-2.5 py-0.5 rounded-full border',
                              emp.email_verified
                                ? 'border-available/50 bg-available-container/35 text-available'
                                : 'border-unknown/50 bg-unknown-container/35 text-unknown'
                            )}
                          >
                            {emp.email_verified ? 'EMAIL VERIFIED' : 'EMAIL PENDING'}
                          </span>
                          <span
                            className={cn(
                              'font-aurora-mono text-[10px] px-2.5 py-0.5 rounded-full border',
                              emp.phone_verified
                                ? 'border-available/50 bg-available-container/35 text-available'
                                : 'border-unknown/50 bg-unknown-container/35 text-unknown'
                            )}
                          >
                            {emp.phone_verified ? 'MOBILE VERIFIED' : 'MOBILE PENDING'}
                          </span>
                          <span
                            className={cn(
                              'font-aurora-mono text-[10px] px-2.5 py-0.5 rounded-full border',
                              emp.account_verified
                                ? 'border-[#006C4F]/45 dark:border-brand-emerald/45 text-[#006C4F] dark:text-brand-emerald'
                                : 'border-aurora-border text-aurora-muted'
                            )}
                          >
                            {emp.account_verified ? 'CONTACT COMPLETE' : 'CONTACT INCOMPLETE'}
                          </span>
                        </div>
                      </div>

                      <span
                        className={cn(
                          'font-aurora-mono text-[10.5px] px-2.5 py-0.5 rounded-full border',
                          emp.status === 'VERIFIED'
                            ? 'border-available/50 bg-available-container/35 text-available'
                            : emp.status === 'REJECTED'
                              ? 'border-restricted/50 bg-restricted-container/35 text-restricted'
                              : 'border-[#006C4F]/45 dark:border-brand-emerald/45 text-[#006C4F] dark:text-brand-emerald'
                        )}
                      >
                        {emp.status}
                      </span>
                    </div>

                    {isSelf ? (
                      <p className="font-aurora-mono text-[11px] text-aurora-muted">
                        SELF-APPROVAL BLOCKED: Another administrator must decide your own verification record.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <input
                          type="text"
                          value={draftNotes}
                          onChange={(e) =>
                            setDecisionNotesByUser((prev) => ({
                              ...prev,
                              [emp.user_id]: e.target.value,
                            }))
                          }
                          placeholder="Verification review notes (min 3 chars)..."
                          aria-label={`Verification review notes for ${emp.full_name}`}
                          className="w-full min-h-10 px-3 rounded-xl border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-body text-[13px] hover:border-border-hover focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                        />
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleDecideEmployee(emp.user_id, 'VERIFIED')
                            }
                            className="px-4 min-h-9 rounded-full bg-[#006C4F] hover:bg-[#05815F] text-white dark:bg-brand-emerald dark:hover:bg-[#24E3B0] dark:text-[#002B1E] font-aurora-body font-semibold text-[12.5px] shadow-sm transition-colors duration-state-change disabled:opacity-60"
                          >
                            Approve (VERIFIED)
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleDecideEmployee(emp.user_id, 'REJECTED')
                            }
                            className="px-4 min-h-9 rounded-full border border-aurora-border bg-aurora-panel/90 text-restricted hover:border-restricted font-aurora-body font-semibold text-[12.5px] transition-colors duration-state-change disabled:opacity-60"
                          >
                            Reject
                          </button>
                          {emp.reviewed_at ? (
                            <span className="font-aurora-mono text-[10.5px] text-aurora-muted">
                              Last decided {formatAuditTime(emp.reviewed_at)}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Account Verification Directory (All Registered Users) */}
      <section
        aria-label="Account verification status directory"
        className="rounded-2xl border border-aurora-border aurora-glass-card overflow-hidden flex flex-col shadow-sm"
      >
        <div className="px-4 py-3.5 border-b border-aurora-border bg-aurora-card/85 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <span className="font-aurora-mono text-[10.5px] text-[#006C4F] dark:text-brand-emerald">
              CONTACT &amp; ACCOUNT VERIFICATION · ADMIN ONLY
            </span>
            <h2 className="font-aurora-display font-bold text-[18px] text-aurora-text">
              Registered User Verification Status ({filteredUsers.length})
            </h2>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: 'ALL', label: 'ALL' },
                  { id: 'VERIFIED', label: 'VERIFIED' },
                  { id: 'UNVERIFIED', label: 'UNVERIFIED' },
                  { id: 'EMAIL_PENDING', label: 'EMAIL PENDING' },
                  { id: 'MOBILE_PENDING', label: 'MOBILE PENDING' },
                ] as const
              ).map((flt) => (
                <button
                  key={flt.id}
                  type="button"
                  aria-pressed={userVerifFilter === flt.id}
                  onClick={() => setUserVerifFilter(flt.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-full font-aurora-mono text-[10.5px] font-semibold transition-colors duration-state-change',
                    userVerifFilter === flt.id
                      ? 'bg-[#006C4F] text-white dark:bg-brand-emerald dark:text-[#002B1E] shadow-sm'
                      : 'border border-aurora-border bg-aurora-panel/90 text-aurora-muted hover:text-aurora-text hover:border-border-hover'
                  )}
                >
                  {flt.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter users by role"
              value={userRoleFilter}
              onChange={(e) =>
                setUserRoleFilter(
                  e.target.value as 'ALL' | 'DRIVER' | 'GOV_EMPLOYEE' | 'ADMIN'
                )
              }
              className="min-h-10 px-3 rounded-full border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-mono text-[11px] hover:border-border-hover focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            >
              <option value="ALL">All Roles</option>
              <option value="DRIVER">DRIVER</option>
              <option value="GOV_EMPLOYEE">GOV_EMPLOYEE</option>
              <option value="ADMIN">ADMIN</option>
            </select>

            <div className="relative w-full sm:w-64">
              <MaterialIcon
                name="search"
                size={18}
                className="text-aurora-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="search"
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder="Search name, email, phone..."
                aria-label="Filter registered users"
                className="w-full min-h-10 pl-10 pr-3 rounded-full border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-body text-[13px] hover:border-border-hover focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="p-8 flex flex-col items-center text-center gap-2">
            <MaterialIcon
              name="verified_user"
              size={28}
              className="text-aurora-muted"
            />
            <span className="font-aurora-body font-semibold text-[14px] text-aurora-text">
              No Matching Registered Accounts
            </span>
            <p className="font-aurora-body text-[13px] text-aurora-muted">
              Adjust verification or role filters to inspect other SthalSync accounts.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-aurora-border bg-aurora-card/70">
                  <th className="px-3 py-2.5 font-label text-label-sm text-on-surface-variant">
                    Account
                  </th>
                  <th className="px-3 py-2.5 font-mono text-mono-sm text-on-surface-variant">
                    ROLE
                  </th>
                  <th className="px-3 py-2.5 font-mono text-mono-sm text-on-surface-variant">
                    EMAIL VERIFICATION
                  </th>
                  <th className="px-3 py-2.5 font-mono text-mono-sm text-on-surface-variant">
                    MOBILE VERIFICATION
                  </th>
                  <th className="px-3 py-2.5 font-mono text-mono-sm text-on-surface-variant">
                    ACCOUNT STATUS
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-aurora-border/70">
                {filteredUsers.map((usr) => (
                  <tr
                    key={usr.id}
                    className="hover:bg-aurora-card/60 transition-colors duration-state-change"
                  >
                    <td className="px-3 py-2.5 font-body text-body-sm text-on-surface">
                      <span className="font-label text-label-lg block">
                        {usr.full_name}
                      </span>
                      <span className="font-mono text-mono-sm text-on-surface-variant block">
                        {usr.email || 'No email'} · {usr.phone_number || 'No mobile'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-aurora-mono text-[11px] text-[#006C4F] dark:text-brand-emerald whitespace-nowrap">
                      {usr.role}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span
                        className={cn(
                          'font-aurora-mono text-[10.5px] px-2.5 py-0.5 rounded-full border',
                          usr.email_verified
                            ? 'border-available/50 bg-available-container/35 text-available'
                            : 'border-unknown/50 bg-unknown-container/35 text-unknown'
                        )}
                      >
                        {usr.email_verified ? 'VERIFIED' : 'UNVERIFIED'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span
                        className={cn(
                          'font-aurora-mono text-[10.5px] px-2.5 py-0.5 rounded-full border',
                          usr.phone_verified
                            ? 'border-available/50 bg-available-container/35 text-available'
                            : 'border-unknown/50 bg-unknown-container/35 text-unknown'
                        )}
                      >
                        {usr.phone_verified ? 'VERIFIED' : 'UNVERIFIED'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span
                        className={cn(
                          'font-aurora-mono text-[10.5px] px-2.5 py-0.5 rounded-full border',
                          usr.account_verified
                            ? 'border-available/50 bg-available-container/40 text-available'
                            : 'border-restricted/50 bg-restricted-container/35 text-restricted'
                        )}
                      >
                        {usr.account_verified ? 'COMPLETE' : 'INCOMPLETE'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Append-Only Audit Log Trail */}
      <section
        aria-label="Administrative audit trail"
        className="rounded-2xl border border-aurora-border aurora-glass-card overflow-hidden flex flex-col shadow-sm"
      >
        <div className="px-4 py-3.5 border-b border-aurora-border bg-aurora-card/85 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <span className="font-aurora-mono text-[10.5px] text-[#006C4F] dark:text-brand-emerald">
              APPEND-ONLY AUDIT TRAIL
            </span>
            <h2 className="font-aurora-display font-bold text-[18px] text-aurora-text">
              Recorded Authority Actions ({filteredAuditLogs.length})
            </h2>
          </div>

          <div className="relative w-full sm:w-72">
            <MaterialIcon
              name="search"
              size={18}
              className="text-aurora-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="search"
              value={auditQuery}
              onChange={(e) => setAuditQuery(e.target.value)}
              placeholder="Filter by action, actor, or target..."
              aria-label="Filter audit logs"
              className="w-full min-h-10 pl-10 pr-3 rounded-full border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-body text-[13px] hover:border-border-hover focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        {filteredAuditLogs.length === 0 ? (
          <div className="p-8 flex flex-col items-center text-center gap-2">
            <MaterialIcon
              name="history"
              size={28}
              className="text-aurora-muted"
            />
            <span className="font-aurora-body font-semibold text-[14px] text-aurora-text">
              No Recorded Audit Events
            </span>
            <p className="font-aurora-body text-[13px] text-aurora-muted">
              Administrative mutations will appear here automatically once recorded by the backend.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-aurora-border bg-aurora-card/70">
                  <th className="px-3 py-2.5 font-mono text-mono-sm text-on-surface-variant">
                    TIME
                  </th>
                  <th className="px-3 py-2.5 font-mono text-mono-sm text-on-surface-variant">
                    ACTION
                  </th>
                  <th className="px-3 py-2.5 font-label text-label-sm text-on-surface-variant">
                    Actor
                  </th>
                  <th className="px-3 py-2.5 font-label text-label-sm text-on-surface-variant">
                    Resource
                  </th>
                  <th className="px-3 py-2.5 font-label text-label-sm text-on-surface-variant">
                    Summary
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-aurora-border/70">
                {filteredAuditLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-aurora-card/60 transition-colors duration-state-change"
                  >
                    <td className="px-3 py-2.5 font-mono text-mono-sm text-on-surface-variant whitespace-nowrap">
                      {formatAuditTime(log.created_at)}
                    </td>
                    <td className="px-3 py-2.5 font-aurora-mono text-[11px] text-[#006C4F] dark:text-brand-emerald whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="px-3 py-2.5 font-body text-body-sm text-on-surface">
                      <span>{log.actor_name || log.actor_email || 'System'}</span>
                      {log.actor_role ? (
                        <span className="font-mono text-mono-sm text-on-surface-variant block">
                          {log.actor_role}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-mono-sm text-on-surface-variant whitespace-nowrap">
                      {log.target_type} · {log.target_id.slice(0, 8)}
                    </td>
                    <td className="px-3 py-2.5 font-body text-body-sm text-on-surface">
                      {log.summary}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AdminLayout>
  );
}
