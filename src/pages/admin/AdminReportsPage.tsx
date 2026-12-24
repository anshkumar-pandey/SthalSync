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
  const {
    reports,
    loading,
    wardFilter,
    selectedReportId,
    setSelectedReportId,
    updateReportReview,
  } = useAdmin();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AdminReportStatus>(
    'ALL'
  );

  const wardReports = useMemo(() => {
    if (wardFilter === 'ALL') return reports;
    return reports.filter((r) => r.zoneShort === wardFilter);
  }, [reports, wardFilter]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return wardReports.filter((r) => {
      const matchQ =
        !q ||
        r.id.toLowerCase().includes(q) ||
        r.zoneName.toLowerCase().includes(q) ||
        r.zoneShort.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q);
      const matchSt = statusFilter === 'ALL' || r.status === statusFilter;
      return matchQ && matchSt;
    });
  }, [wardReports, searchQuery, statusFilter]);

  const selectedReport = useMemo(
    () =>
      filteredReports.find((r) => r.id === selectedReportId) ??
      wardReports.find((r) => r.id === selectedReportId) ??
      filteredReports[0] ??
      null,
    [filteredReports, wardReports, selectedReportId]
  );

  const counts = useMemo(() => {
    const open = wardReports.filter(
      (r) => r.status === 'PENDING' || r.status === 'UNDER_REVIEW'
    ).length;
    const verified = wardReports.filter((r) => r.status === 'VERIFIED').length;
    const resolved = wardReports.filter((r) => r.status === 'RESOLVED').length;
    return {
      total: wardReports.length,
      open,
      verified,
      resolved,
    };
  }, [wardReports]);

  return (
    <AdminLayout
      activeSection="reports"
      title="Reports & Issues"
      subtitle="Review citizen-submitted Nagpur reports. Verification requires authorized operator decision."
      mobileSubtitle="Citizen submissions · Never auto-updates zones"
      hideNotificationsOnMobile
    >
      {isDesktop ? (
        <>
          {/* 4 Report Summary Cards */}
          <section
            aria-label="Report summary KPIs"
            className="grid grid-cols-4 gap-4"
          >
            <AdminKpiCard
              label="Total Reports"
              value={loading ? '—' : String(counts.total)}
              tagLabel="LIVE"
            />
            <AdminKpiCard
              label="Open Review Queue"
              value={loading ? '—' : String(counts.open)}
              sublabel="PENDING + UNDER_REVIEW"
              tagLabel="LIVE"
              valueTone={counts.open > 0 ? 'restricted' : 'default'}
              demoTagTone={counts.open > 0 ? 'restricted' : undefined}
            />
            <AdminKpiCard
              label="Verified Reports"
              value={loading ? '—' : String(counts.verified)}
              tagLabel="LIVE"
              valueTone="primary"
            />
            <AdminKpiCard
              label="Resolved Issues"
              value={loading ? '—' : String(counts.resolved)}
              tagLabel="LIVE"
              valueTone="available"
              demoTagTone="available"
            />
          </section>

          {/* Governance Guardrail Banner */}
          <div className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container px-4 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <MaterialIcon name="policy" size={18} className="text-primary" />
              <span className="font-body text-body-sm text-on-surface">
                Citizen reports are never independent proof of parking availability and cannot auto-update any zone&apos;s availability or legal status.
              </span>
            </div>
            <span className="font-mono text-mono-sm text-on-surface-variant shrink-0">
              INVARIANT · ADMIN AUDIT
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
                placeholder="Filter by ID, Nagpur zone, or category..."
                aria-label="Search citizen reports"
                className="w-full min-h-9 pl-9 pr-3 rounded-xl border border-card-border bg-surface-container-lowest dark:bg-surface-container text-on-surface font-body text-body-sm focus:outline-none focus:border-amber-accent focus:ring-2 focus:ring-amber-accent/25"
              />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                ['ALL', 'PENDING', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED', 'RESOLVED'] as const
              ).map((st) => (
                <button
                  key={st}
                  type="button"
                  aria-pressed={statusFilter === st}
                  onClick={() => setStatusFilter(st)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg font-mono text-mono-sm transition-colors duration-state-change',
                    statusFilter === st
                      ? 'bg-amber-accent text-on-amber shadow-sm'
                      : 'border border-card-border bg-surface-container-lowest dark:bg-surface-container text-on-surface-variant hover:text-on-surface hover:border-border-hover'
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
            <div className="col-span-7 rounded-xl border border-card-border bg-surface-container-lowest dark:bg-surface-container-low overflow-hidden shadow-sm">
              <div className="px-4 py-3 border-b border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between">
                <span className="font-label text-label-lg text-on-surface">
                  Citizen Issue Queue
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  {filteredReports.length} REPORT{filteredReports.length === 1 ? '' : 'S'}
                </span>
              </div>

              {filteredReports.length === 0 ? (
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
                    {wardReports.length === 0
                      ? 'No driver reports have been submitted for Nagpur locations yet.'
                      : 'No submitted reports match your active search or status filter.'}
                  </p>
                  {searchQuery || statusFilter !== 'ALL' ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setStatusFilter('ALL');
                      }}
                      className="mt-1 px-4 min-h-9 rounded bg-primary text-on-primary font-label text-label-sm"
                    >
                      Clear Filters
                    </button>
                  ) : null}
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
                          SUBMITTED
                        </th>
                        <th className="px-3 py-2.5 font-label text-label-sm text-on-surface-variant">
                          Claimed
                        </th>
                        <th className="px-3 py-2.5 font-label text-label-sm text-on-surface-variant">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {filteredReports.map((rpt) => {
                        const selected = rpt.id === selectedReport?.id;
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
                              {rpt.id.slice(0, 8)}
                            </td>
                            <td className="px-3 py-3">
                              <span className="font-body text-body-sm text-on-surface block">
                                {rpt.zoneName}
                              </span>
                              <span className="font-mono text-mono-sm text-on-surface-variant">
                                {rpt.zoneShort} · {rpt.category}
                              </span>
                            </td>
                            <td className="px-3 py-3 font-mono text-mono-sm text-on-surface-variant tabular-nums">
                              {rpt.submittedDate}
                            </td>
                            <td className="px-3 py-3 font-mono text-mono-sm text-on-surface-variant">
                              {rpt.claimedCondition || '—'}
                            </td>
                            <td className="px-3 py-3">
                              <AdminStatusBadge status={rpt.status} />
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
              label="Total Reports"
              value={loading ? '—' : String(counts.total)}
              tagLabel="LIVE"
              compact
            />
            <AdminKpiCard
              label="Open Queue"
              value={loading ? '—' : String(counts.open)}
              tagLabel="LIVE"
              valueTone={counts.open > 0 ? 'restricted' : 'default'}
              compact
            />
            <AdminKpiCard
              label="Verified"
              value={loading ? '—' : String(counts.verified)}
              tagLabel="LIVE"
              valueTone="primary"
              compact
            />
            <AdminKpiCard
              label="Resolved"
              value={loading ? '—' : String(counts.resolved)}
              tagLabel="LIVE"
              valueTone="available"
              compact
            />
          </div>

          <AdminReportInspector
            report={selectedReport}
            variant="mobile"
            onUpdateStatus={updateReportReview}
          />

          {filteredReports.length === 0 ? (
            <div className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-6 text-center">
              <p className="font-body text-body-sm text-on-surface-variant">
                No Nagpur citizen reports match this filter.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {filteredReports
                .filter((r) => r.id !== selectedReport?.id)
                .map((rpt) => (
                  <button
                    key={rpt.id}
                    type="button"
                    onClick={() => setSelectedReportId(rpt.id)}
                    className="w-full text-left rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-mono-sm text-primary">
                        {rpt.id.slice(0, 8)} · {rpt.submittedDate}
                      </span>
                      <span className="font-body text-body-sm text-on-surface block truncate">
                        {rpt.category} · {rpt.zoneName}
                      </span>
                    </div>
                    <AdminStatusBadge status={rpt.status} withBorder={false} />
                  </button>
                ))}
            </div>
          )}
        </>
      )}
    </AdminLayout>
  );
}
