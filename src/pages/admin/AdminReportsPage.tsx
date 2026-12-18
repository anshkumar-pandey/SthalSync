import { useMemo, useState } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
import { AdminKpiCard } from '@/components/admin/AdminKpiCard';
import { AdminReportInspector } from '@/components/admin/AdminReportInspector';
import { AdminStatusBadge } from '@/components/admin/AdminStatusBadge';
import { useAdmin } from '@/context/AdminContext';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { AdminLayout } from '@/layouts/AdminLayout';
import type { AdminReportStatus } from '@/types/admin';
import { cn } from '@/utils/cn';

export function AdminReportsPage() {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const { reports, selectedReportId, setSelectedReportId, updateReportReview } =
    useAdmin();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AdminReportStatus>(
    'ALL'
  );
  const [forceEmpty, setForceEmpty] = useState(false);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((r) => {
      const matchQ =
        !q ||
        r.id.toLowerCase().includes(q) ||
        r.zoneName.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q);
      const matchSt = statusFilter === 'ALL' || r.status === statusFilter;
      return matchQ && matchSt;
    });
  }, [reports, searchQuery, statusFilter]);

  const selectedReport = useMemo(
    () => reports.find((r) => r.id === selectedReportId) ?? reports[0],
    [reports, selectedReportId]
  );

  // KPI metrics reflect simulated admin review transitions dynamically
  const counts = useMemo(() => {
    const baseTotal = 36 + reports.length;
    const pendingDelta =
      reports.filter((r) => r.status === 'PENDING').length - 1;
    const verifiedDelta =
      reports.filter((r) => r.status === 'VERIFIED').length - 1;
    const resolvedDelta =
      reports.filter((r) => r.status === 'RESOLVED').length - 2;
    return {
      total: baseTotal,
      pending: Math.max(0, 9 + pendingDelta),
      verified: Math.max(0, 18 + verifiedDelta),
      resolved: Math.max(0, 15 + resolvedDelta),
    };
  }, [reports]);

  return (
    <AdminLayout
      activeSection="reports"
      title="Reports & Issues"
      subtitle="Review citizen-submitted parking reports. Verification requires administrator review."
      mobileSubtitle="Requires admin review · Does not auto-update zones"
      hideNotificationsOnMobile
      desktopHeaderExtra={
        <button
          type="button"
          aria-pressed={forceEmpty}
          onClick={() => setForceEmpty((prev) => !prev)}
          className="px-3 py-1.5 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface-variant hover:text-on-surface font-label text-label-sm"
        >
          {forceEmpty ? 'Show Queue' : 'Empty State'}
        </button>
      }
    >
      {isDesktop ? (
        <>
          {/* 4 Report Summary Cards */}
          <section
            aria-label="Report summary KPIs"
            className="grid grid-cols-4 gap-4"
          >
            <AdminKpiCard
              label="Total Reports (Demo)"
              value={String(counts.total)}
            />
            <AdminKpiCard
              label="Pending Review (Demo)"
              value={String(counts.pending)}
              valueTone="restricted"
              demoTagTone="restricted"
            />
            <AdminKpiCard
              label="Verified Reports (Demo)"
              value={String(counts.verified)}
              valueTone="primary"
            />
            <AdminKpiCard
              label="Resolved Issues (Demo)"
              value={String(counts.resolved)}
              valueTone="available"
              demoTagTone="available"
            />
          </section>

          {/* Governance Guardrail Banner */}
          <div className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container px-4 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <MaterialIcon name="policy" size={18} className="text-primary" />
              <span className="font-body text-body-sm text-on-surface">
                Citizen reports are not independent proof of parking availability and never auto-update a zone&apos;s status without administrator verification.
              </span>
            </div>
            <span className="font-mono text-mono-sm text-on-surface-variant shrink-0">
              DEMO DATA · UNVERIFIED
            </span>
          </div>

          {/* Search & Status Filter Strip */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="relative w-72">
              <MaterialIcon
                name="search"
                size={18}
                className="text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by report ID, zone, or category..."
                aria-label="Search citizen reports"
                className="w-full min-h-9 pl-9 pr-3 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                ['ALL', 'PENDING', 'UNDER REVIEW', 'VERIFIED', 'REJECTED', 'RESOLVED'] as const
              ).map((st) => (
                <button
                  key={st}
                  type="button"
                  aria-pressed={statusFilter === st}
                  onClick={() => setStatusFilter(st)}
                  className={cn(
                    'px-2.5 py-1 rounded-sm font-mono text-mono-sm transition-colors duration-state-change',
                    statusFilter === st
                      ? 'bg-primary text-on-primary'
                      : 'border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface-variant hover:text-on-surface'
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Reports Table (7 cols) + Report Inspector (5 cols) */}
          <section
            aria-label="Reports queue and inspector"
            className="grid grid-cols-12 gap-5 items-start"
          >
            <div className="col-span-7 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low overflow-hidden">
              <div className="px-4 py-3 border-b border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between">
                <span className="font-label text-label-lg text-on-surface">
                  Citizen Issue Queue (Demo)
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  {forceEmpty ? 0 : filteredReports.length} SAMPLE CATEGORIES
                </span>
              </div>

              {forceEmpty || filteredReports.length === 0 ? (
                <div className="p-10 flex flex-col items-center justify-center text-center gap-2">
                  <MaterialIcon
                    name="flag"
                    size={32}
                    className="text-on-surface-variant"
                  />
                  <h2 className="font-headline text-headline-md text-on-surface">
                    No Citizen Reports
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    The demo report queue has no items matching this filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('ALL');
                      setForceEmpty(false);
                    }}
                    className="mt-1 px-4 min-h-9 rounded bg-primary text-on-primary font-label text-label-sm"
                  >
                    Restore Queue
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-outline-variant bg-surface-container-low dark:bg-surface-container">
                        <th className="px-3 py-2.5 font-mono text-mono-sm text-on-surface-variant">
                          ID
                        </th>
                        <th className="px-3 py-2.5 font-label text-label-sm text-on-surface-variant">
                          Zone &amp; Category
                        </th>
                        <th className="px-3 py-2.5 font-mono text-mono-sm text-on-surface-variant">
                          DATE
                        </th>
                        <th className="px-3 py-2.5 font-label text-label-sm text-on-surface-variant">
                          Evid.
                        </th>
                        <th className="px-3 py-2.5 font-label text-label-sm text-on-surface-variant">
                          Status
                        </th>
                        <th className="px-3 py-2.5 font-label text-label-sm text-on-surface-variant">
                          Admin
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {filteredReports.map((rpt) => {
                        const selected = rpt.id === selectedReport.id;
                        return (
                          <tr
                            key={rpt.id}
                            data-report-id={rpt.id}
                            onClick={() => setSelectedReportId(rpt.id)}
                            className={cn(
                              'cursor-pointer transition-colors duration-state-change',
                              selected
                                ? 'bg-surface-container dark:bg-surface-container-high'
                                : 'hover:bg-surface-container-low dark:hover:bg-surface-container'
                            )}
                          >
                            <td className="px-3 py-3 font-mono text-mono-sm text-primary tabular-nums">
                              {rpt.id}
                            </td>
                            <td className="px-3 py-3">
                              <span className="font-body text-body-sm text-on-surface block">
                                {rpt.zoneName}
                              </span>
                              <span className="font-mono text-mono-sm text-on-surface-variant">
                                {rpt.category}
                              </span>
                            </td>
                            <td className="px-3 py-3 font-mono text-mono-sm text-on-surface-variant tabular-nums">
                              {rpt.submittedDate}
                            </td>
                            <td className="px-3 py-3">
                              <span className="inline-flex w-7 h-7 rounded-sm border border-outline-variant bg-surface-container-low dark:bg-surface-container items-center justify-center">
                                <MaterialIcon
                                  name="photo_camera"
                                  size={16}
                                  className="text-on-surface-variant"
                                />
                              </span>
                            </td>
                            <td className="px-3 py-3">
                              <AdminStatusBadge status={rpt.status} />
                            </td>
                            <td className="px-3 py-3 font-body text-body-sm text-on-surface">
                              {rpt.assignedAdmin}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <AdminReportInspector
              report={selectedReport}
              variant="desktop"
              onUpdateStatus={updateReportReview}
            />
          </section>
        </>
      ) : (
        /* Mobile Reports */
        <>
          <div className="grid grid-cols-2 gap-2.5">
            <AdminKpiCard
              label="Total (Demo)"
              value={String(counts.total)}
              compact
            />
            <AdminKpiCard
              label="Pending (Demo)"
              value={String(counts.pending)}
              valueTone="restricted"
              compact
            />
            <AdminKpiCard
              label="Verified (Demo)"
              value={String(counts.verified)}
              valueTone="primary"
              compact
            />
            <AdminKpiCard
              label="Resolved (Demo)"
              value={String(counts.resolved)}
              valueTone="available"
              compact
            />
          </div>

          <AdminReportInspector
            report={selectedReport}
            variant="mobile"
            onUpdateStatus={updateReportReview}
          />

          <div className="flex flex-col gap-2.5">
            {filteredReports
              .filter((r) => r.id !== selectedReport.id)
              .map((rpt) => (
                <button
                  key={rpt.id}
                  type="button"
                  onClick={() => setSelectedReportId(rpt.id)}
                  className="w-full text-left rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-mono-sm text-primary">
                      {rpt.id} · {rpt.submittedDate.toUpperCase()}
                    </span>
                    <span className="font-body text-body-sm text-on-surface block truncate">
                      {rpt.category} · {rpt.zoneShort}
                    </span>
                  </div>
                  <AdminStatusBadge status={rpt.status} withBorder={false} />
                </button>
              ))}
          </div>
        </>
      )}
    </AdminLayout>
  );
}
