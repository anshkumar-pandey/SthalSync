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
        className="col-span-5 rounded-xl border border-card-border bg-surface-container-lowest/90 dark:bg-surface-container-low/90 backdrop-blur-md p-5 flex flex-col gap-2 shadow-sm"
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
        className="rounded-xl border border-amber-accent bg-surface-container-lowest/90 dark:bg-surface-container-low/90 backdrop-blur-md p-3.5 flex flex-col gap-3 shadow-sm"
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
            className="min-h-10 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-label text-label-sm hover:border-primary disabled:opacity-60"
          >
            Under Review
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              void handleDecision('VERIFIED');
            }}
            className="min-h-10 rounded bg-primary text-on-primary font-label text-label-sm hover:bg-primary-container disabled:opacity-60"
          >
            Verify
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              void handleDecision('REJECTED');
            }}
            className="min-h-9 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-restricted font-label text-label-sm disabled:opacity-60"
          >
            Reject
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              void handleDecision('RESOLVED');
            }}
            className="min-h-9 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-available font-label text-label-sm disabled:opacity-60"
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
      className="col-span-5 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 flex flex-col gap-4"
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
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            void handleDecision('UNDER_REVIEW');
          }}
          className="min-h-10 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-label text-label-sm hover:border-primary transition-colors duration-state-change disabled:opacity-60"
        >
          Mark Under Review
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            void handleDecision('VERIFIED');
          }}
          className="min-h-10 rounded bg-primary text-on-primary font-label text-label-sm hover:bg-primary-container dark:hover:text-on-primary-container transition-colors duration-state-change disabled:opacity-60"
        >
          Verify Report
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            void handleDecision('REJECTED');
          }}
          className="min-h-10 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-restricted font-label text-label-sm hover:border-restricted transition-colors duration-state-change disabled:opacity-60"
        >
          Reject
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            void handleDecision('RESOLVED');
          }}
          className="min-h-10 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-available font-label text-label-sm hover:border-available transition-colors duration-state-change disabled:opacity-60"
        >
          Resolve
        </button>
      </div>
    </aside>
  );
}
