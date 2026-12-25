import { useEffect, useState } from 'react';
import { AdminStatusBadge } from '@/components/admin/AdminStatusBadge';
import type { AdminCitizenReport, AdminReportStatus } from '@/types/admin';

interface AdminReportInspectorProps {
  report: AdminCitizenReport | null;
  variant: 'desktop' | 'mobile';
  onUpdateStatus: (
    reportId: string,
    nextStatus: AdminReportStatus,
    notes: string
  ) => Promise<void>;
}

export function AdminReportInspector({
  report,
  variant,
  onUpdateStatus,
}: AdminReportInspectorProps) {
  const [notes, setNotes] = useState(report?.latestReviewNotes ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setNotes(report?.latestReviewNotes ?? '');
    setError(null);
  }, [report?.id, report?.latestReviewNotes]);

  if (!report) {
    return (
      <aside
        aria-label="Report inspector"
        className="col-span-5 rounded-2xl border border-aurora-border aurora-glass-card p-5 flex flex-col gap-2 shadow-sm"
      >
        <span className="font-mono text-mono-sm text-on-surface-variant">
          REPORT INSPECTOR
        </span>
        <h2 className="font-headline text-headline-md text-on-surface">
          No Report Selected
        </h2>
        <p className="font-body text-body-sm text-on-surface-variant">
          Select a submitted Nagpur citizen report to review details and record an administrative decision.
        </p>
      </aside>
    );
  }

  const handleDecision = async (nextStatus: AdminReportStatus) => {
    if (notes.trim().length < 3) {
      setError('Enter review notes (at least 3 characters) before recording a decision.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onUpdateStatus(report.id, nextStatus, notes.trim());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to record report decision.'
      );
    } finally {
      setBusy(false);
    }
  };

  if (variant === 'mobile') {
    return (
      <section
        aria-label="Selected report"
        className="rounded-2xl border border-[#9A5F12]/40 dark:border-brand-amber/50 aurora-glass-card p-4 flex flex-col gap-3 shadow-sm"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="font-mono text-mono-sm text-primary">
              {report.zoneShort.toUpperCase()} · {report.submittedDate}
            </span>
            <h2 className="font-label text-label-lg text-on-surface">
              {report.category} — {report.zoneName}
            </h2>
          </div>
          <AdminStatusBadge status={report.status} withBorder={false} />
        </div>

        {error ? (
          <p role="alert" className="font-body text-body-sm text-restricted">
            {error}
          </p>
        ) : null}

        <p className="font-body text-body-sm text-on-surface-variant">
          {report.description || 'No description supplied.'}{' '}
          {report.claimedCondition ? `(Claimed: ${report.claimedCondition})` : ''}
        </p>

        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Administrator review notes (required)..."
          aria-label="Administrator review notes"
          className="w-full p-2 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-body text-body-sm"
        />

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              void handleDecision('UNDER_REVIEW');
            }}
            className="min-h-10 rounded-full border border-[#1F6FB8]/35 dark:border-brand-blue/35 bg-[#D8EEFF]/70 dark:bg-brand-blue/15 text-[#1F6FB8] dark:text-brand-blue font-aurora-body font-semibold text-[12px] disabled:opacity-60"
          >
            Under Review
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              void handleDecision('VERIFIED');
            }}
            className="min-h-10 rounded-full bg-[#006C4F] text-white dark:bg-brand-emerald dark:text-[#002B1E] font-aurora-body font-semibold text-[12px] shadow-sm disabled:opacity-60"
          >
            Verify
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              void handleDecision('REJECTED');
            }}
            className="min-h-10 rounded-full border border-aurora-border bg-aurora-panel/90 text-restricted font-aurora-body font-semibold text-[12px] disabled:opacity-60"
          >
            Reject
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              void handleDecision('RESOLVED');
            }}
            className="min-h-10 rounded-full border border-[#9A5F12]/30 dark:border-brand-amber/35 bg-[#FFF0D6]/85 dark:bg-brand-amber/15 text-[#9A5F12] dark:text-brand-amber font-aurora-body font-semibold text-[12px] disabled:opacity-60"
          >
            Resolve
          </button>
        </div>
      </section>
    );
  }

  return (
    <aside
      aria-label="Report inspector"
      className="col-span-5 rounded-2xl border border-aurora-border aurora-glass-card p-5 flex flex-col gap-4 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant">
        <div className="min-w-0">
          <span className="font-mono text-mono-sm text-primary block truncate">
            {report.zoneName.toUpperCase()}
          </span>
          <h2 className="font-headline text-headline-md text-on-surface">
            {report.category}
          </h2>
        </div>
        <AdminStatusBadge
          status={report.status === 'PENDING' ? 'PENDING REVIEW' : report.status}
        />
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded border border-restricted bg-restricted-container/70 text-on-restricted-container px-3 py-2 font-body text-body-sm"
        >
          {error}
        </div>
      ) : null}

      {/* Submitted Details */}
      <div className="flex flex-col gap-1.5 text-body-sm">
        <div className="flex justify-between py-1 border-b border-outline-variant gap-2">
          <span className="text-on-surface-variant">Ward / Location</span>
          <span className="font-mono text-mono-sm text-on-surface">
            {report.zoneShort}
          </span>
        </div>
        <div className="flex justify-between py-1 border-b border-outline-variant gap-2">
          <span className="text-on-surface-variant">Claimed Condition</span>
          <span className="font-mono text-mono-sm text-on-surface">
            {report.claimedCondition || 'None'}
          </span>
        </div>
        <div className="flex justify-between py-1 border-b border-outline-variant gap-2">
          <span className="text-on-surface-variant">Timeline</span>
          <span className="font-mono text-mono-sm text-on-surface">
            {report.submittedTimeline}
          </span>
        </div>
        <div className="py-1.5 border-b border-outline-variant">
          <span className="text-on-surface-variant block mb-0.5">
            Driver Description
          </span>
          <p className="text-on-surface">
            {report.description || 'No additional observation notes provided.'}
          </p>
        </div>
      </div>

      {/* Admin Notes */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="admin-report-notes"
          className="font-label text-label-sm text-on-surface"
        >
          Review Decision Notes (Required)
        </label>
        <textarea
          id="admin-report-notes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Record verification findings before saving decision..."
          className="w-full p-2.5 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
        />
      </div>

      {/* Review Actions (Strictly never alters underlying zone availability) */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            void handleDecision('UNDER_REVIEW');
          }}
          className="min-h-10 rounded-full border border-[#1F6FB8]/35 dark:border-brand-blue/35 bg-[#D8EEFF]/70 dark:bg-brand-blue/15 text-[#1F6FB8] dark:text-brand-blue font-aurora-body font-semibold text-[12.5px] transition-colors duration-state-change disabled:opacity-60"
        >
          Mark Under Review
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            void handleDecision('VERIFIED');
          }}
          className="min-h-10 rounded-full bg-[#006C4F] hover:bg-[#05815F] text-white dark:bg-brand-emerald dark:hover:bg-[#24E3B0] dark:text-[#002B1E] font-aurora-body font-semibold text-[12.5px] shadow-sm transition-colors duration-state-change disabled:opacity-60"
        >
          Verify Report
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            void handleDecision('REJECTED');
          }}
          className="min-h-10 rounded-full border border-aurora-border bg-aurora-panel/90 text-restricted font-aurora-body font-semibold text-[12.5px] hover:border-restricted transition-colors duration-state-change disabled:opacity-60"
        >
          Reject
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            void handleDecision('RESOLVED');
          }}
          className="min-h-10 rounded-full border border-[#9A5F12]/30 dark:border-brand-amber/35 bg-[#FFF0D6]/85 dark:bg-brand-amber/15 text-[#9A5F12] dark:text-brand-amber font-aurora-body font-semibold text-[12.5px] transition-colors duration-state-change disabled:opacity-60"
        >
          Resolve
        </button>
      </div>
    </aside>
  );
}
