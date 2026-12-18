import { useEffect, useState } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
import { AdminStatusBadge } from '@/components/admin/AdminStatusBadge';
import type { AdminCitizenReport, AdminReportStatus } from '@/types/admin';

interface AdminReportInspectorProps {
  report: AdminCitizenReport;
  variant: 'desktop' | 'mobile';
  onUpdateStatus: (
    reportId: string,
    nextStatus: AdminReportStatus,
    notes: string
  ) => void;
}

export function AdminReportInspector({
  report,
  variant,
  onUpdateStatus,
}: AdminReportInspectorProps) {
  const [notes, setNotes] = useState(report.adminNotes);

  useEffect(() => {
    setNotes(report.adminNotes);
  }, [report.id, report.adminNotes]);

  if (variant === 'mobile') {
    return (
      <section
        aria-label="Selected report"
        className="rounded border border-primary bg-surface-container-lowest dark:bg-surface-container-low p-3.5 flex flex-col gap-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="font-mono text-mono-sm text-primary">
              {report.id} · DEMO
            </span>
            <h2 className="font-label text-label-lg text-on-surface">
              {report.category} — {report.zoneShort}
            </h2>
          </div>
          <AdminStatusBadge status={report.status} withBorder={false} />
        </div>

        <div className="p-2.5 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between gap-2">
          <span className="font-mono text-mono-sm text-on-surface-variant">
            {report.evidenceFile}
          </span>
          <span className="font-mono text-mono-sm text-primary tabular-nums">
            CONF {report.evidenceConfidence}%
          </span>
        </div>

        <p className="font-body text-body-sm text-on-surface-variant">
          {report.submittedInfo} · {report.submittedTimeline}
        </p>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onUpdateStatus(report.id, 'UNDER REVIEW', notes)}
            className="min-h-10 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-label text-label-sm hover:border-primary"
          >
            Under Review
          </button>
          <button
            type="button"
            onClick={() => onUpdateStatus(report.id, 'VERIFIED', notes)}
            className="min-h-10 rounded bg-primary text-on-primary font-label text-label-sm hover:bg-primary-container dark:hover:text-on-primary-container"
          >
            Verify
          </button>
          <button
            type="button"
            onClick={() => onUpdateStatus(report.id, 'REJECTED', notes)}
            className="min-h-9 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-restricted font-label text-label-sm"
          >
            Reject
          </button>
          <button
            type="button"
            onClick={() => onUpdateStatus(report.id, 'RESOLVED', notes)}
            className="min-h-9 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-available font-label text-label-sm"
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
        <div>
          <span className="font-mono text-mono-sm text-primary block">
            REPORT {report.id} · DEMO
          </span>
          <h2 className="font-headline text-headline-md text-on-surface">
            {report.category}
          </h2>
        </div>
        <AdminStatusBadge
          status={report.status === 'PENDING' ? 'PENDING REVIEW' : report.status}
        />
      </div>

      {/* Evidence Placeholder */}
      <div className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded bg-surface-container dark:bg-surface-container-lowest border border-outline-variant flex items-center justify-center shrink-0">
            <MaterialIcon
              name="image_search"
              size={24}
              className="text-primary"
            />
          </div>
          <div>
            <span className="font-label text-label-sm text-on-surface block">
              Evidence Placeholder (Demo)
            </span>
            <span className="font-mono text-mono-sm text-on-surface-variant">
              {report.evidenceFile}
            </span>
          </div>
        </div>
        <span className="font-mono text-mono-sm text-primary tabular-nums">
          CONF {report.evidenceConfidence}%
        </span>
      </div>

      {/* Submitted Details */}
      <div className="flex flex-col gap-1.5 text-body-sm">
        <div className="flex justify-between py-1 border-b border-outline-variant gap-2">
          <span className="text-on-surface-variant">Associated Zone</span>
          <span className="font-mono text-mono-sm text-on-surface">
            {report.zoneId} · {report.zoneShort}
          </span>
        </div>
        <div className="flex justify-between py-1 border-b border-outline-variant gap-2">
          <span className="text-on-surface-variant">Submitted Info</span>
          <span className="text-on-surface text-right">
            {report.submittedInfo}
          </span>
        </div>
        <div className="flex justify-between py-1 border-b border-outline-variant gap-2">
          <span className="text-on-surface-variant">Review Timeline</span>
          <span className="font-mono text-mono-sm text-on-surface">
            {report.submittedTimeline}
          </span>
        </div>
      </div>

      {/* Admin Notes */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="admin-report-notes"
          className="font-label text-label-sm text-on-surface"
        >
          Administrator Notes (Demo)
        </label>
        <textarea
          id="admin-report-notes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Record verification notes before changing report status..."
          className="w-full p-2.5 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
        />
      </div>

      {/* Review Actions (Strictly never alters underlying zone availability) */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onUpdateStatus(report.id, 'UNDER REVIEW', notes)}
          className="min-h-10 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-label text-label-sm hover:border-primary transition-colors duration-state-change"
        >
          Mark Under Review
        </button>
        <button
          type="button"
          onClick={() => onUpdateStatus(report.id, 'VERIFIED', notes)}
          className="min-h-10 rounded bg-primary text-on-primary font-label text-label-sm hover:bg-primary-container dark:hover:text-on-primary-container transition-colors duration-state-change"
        >
          Verify Report
        </button>
        <button
          type="button"
          onClick={() => onUpdateStatus(report.id, 'REJECTED', notes)}
          className="min-h-10 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-restricted font-label text-label-sm hover:border-restricted transition-colors duration-state-change"
        >
          Reject
        </button>
        <button
          type="button"
          onClick={() => onUpdateStatus(report.id, 'RESOLVED', notes)}
          className="min-h-10 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-available font-label text-label-sm hover:border-available transition-colors duration-state-change"
        >
          Resolve
        </button>
      </div>
    </aside>
  );
}
