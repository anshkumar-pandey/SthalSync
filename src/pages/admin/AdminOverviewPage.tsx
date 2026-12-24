import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MaterialIcon } from '@/components/MaterialIcon';
import { AdminKpiCard } from '@/components/admin/AdminKpiCard';
import { AdminOperationsMap } from '@/components/admin/AdminOperationsMap';
import { AdminZoneInspector } from '@/components/admin/AdminZoneInspector';
import { useAdmin } from '@/context/AdminContext';
import { useAuth } from '@/context/AuthContext';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { AdminLayout } from '@/layouts/AdminLayout';
import { cn } from '@/utils/cn';

function formatShortTime(iso: string | null, fallback = 'Live'): string {
  if (!iso) return fallback;
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return fallback;
  return new Date(parsed).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminOverviewPage() {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const navigate = useNavigate();
  const { backendUser } = useAuth();
  const isAdmin = backendUser?.role === 'ADMIN';

  const {
    zones,
    reports,
    verifications,
    auditLogs,
    analyticsSummary,
    loading,
    lastSyncedAt,
    selectedZoneId,
    setSelectedZoneId,
    setSelectedReportId,
    wardFilter,
  } = useAdmin();

  const [mapSelectionId, setMapSelectionId] = useState<string>(selectedZoneId);

  const filteredZones = useMemo(() => {
    if (wardFilter === 'ALL') return zones;
    return zones.filter((z) => z.localityShort === wardFilter);
  }, [zones, wardFilter]);

  const filteredZoneIds = useMemo(
    () => new Set(filteredZones.map((z) => z.id)),
    [filteredZones]
  );

  const filteredReports = useMemo(() => {
    if (wardFilter === 'ALL') return reports;
    return reports.filter((r) => filteredZoneIds.has(r.zoneId));
  }, [reports, wardFilter, filteredZoneIds]);

  const metrics = useMemo(() => {
    const totalZones = filteredZones.length;
    const totalSpaces = filteredZones.reduce((sum, z) => sum + z.totalCapacity, 0);
    const availableSpaces = filteredZones.reduce(
      (sum, z) =>
        !z.isStale && z.status === 'AVAILABLE' && z.availableSpaces !== null
          ? sum + z.availableSpaces
          : sum,
      0
    );
    const verifiedLegal = filteredZones.filter(
      (z) => z.verificationStatus === 'VERIFIED_LEGAL'
    ).length;
    const openReports = filteredReports.filter(
      (r) => r.status === 'PENDING' || r.status === 'UNDER_REVIEW'
    ).length;
    const pendingEmployees = verifications.filter(
      (v) => v.status === 'PENDING_APPROVAL'
    ).length;

    const statusCounts = {
      AVAILABLE: filteredZones.filter((z) => z.status === 'AVAILABLE').length,
      OCCUPIED: filteredZones.filter((z) => z.status === 'OCCUPIED').length,
      UNKNOWN: filteredZones.filter((z) => z.status === 'UNKNOWN').length,
      NOT_ALLOWED: filteredZones.filter((z) => z.status === 'NOT_ALLOWED').length,
      TEMPORARILY_CLAIMED: filteredZones.filter(
        (z) => z.status === 'TEMPORARILY_CLAIMED'
      ).length,
    };

    const freshZones = analyticsSummary?.freshness.fresh_zones ?? filteredZones.filter((z) => !z.isStale && z.status !== 'UNKNOWN').length;
    const freshnessDenom = analyticsSummary?.freshness.total_zones ?? totalZones;
    const freshPct =
      freshnessDenom > 0 ? `${Math.round((freshZones / freshnessDenom) * 100)}%` : '0%';

    return {
      totalZones,
      totalSpaces,
      availableSpaces,
      verifiedLegal,
      openReports,
      pendingEmployees,
      statusCounts,
      freshZones,
      freshnessDenom,
      freshPct,
    };
  }, [filteredZones, filteredReports, verifications, analyticsSummary]);

  const activeTargetId = useMemo(() => {
    if (
      filteredZones.some((z) => z.id === mapSelectionId) ||
      filteredReports.some((r) => r.id === mapSelectionId)
    ) {
      return mapSelectionId;
    }
    return filteredZones[0]?.id ?? '';
  }, [filteredZones, filteredReports, mapSelectionId]);

  const selectedIssue = useMemo(
    () => filteredReports.find((r) => r.id === activeTargetId) ?? null,
    [filteredReports, activeTargetId]
  );

  const selectedZone = useMemo(() => {
    if (selectedIssue) {
      return (
        filteredZones.find((z) => z.id === selectedIssue.zoneId) ??
        filteredZones[0] ??
        null
      );
    }
    return (
      filteredZones.find((z) => z.id === activeTargetId) ??
      filteredZones[0] ??
      null
    );
  }, [filteredZones, activeTargetId, selectedIssue]);

  const handleSelectMapTarget = (targetId: string) => {
    setMapSelectionId(targetId);
    const matchedZone = filteredZones.find((z) => z.id === targetId);
    if (matchedZone) {
      setSelectedZoneId(matchedZone.id);
    } else {
      const matchedRpt = filteredReports.find((r) => r.id === targetId);
      if (matchedRpt) {
        setSelectedReportId(matchedRpt.id);
        setSelectedZoneId(matchedRpt.zoneId);
      }
    }
  };

  const regionTitle =
    wardFilter === 'ALL' ? 'All Nagpur Wards' : `${wardFilter}, Nagpur`;

  return (
    <AdminLayout
      activeSection="overview"
      title="Nagpur Operations Overview"
      subtitle="Monitor authoritative Nagpur parking infrastructure, legal verification, and citizen reports."
      mobileSubtitle={`Nagpur · ${regionTitle}`}
    >
      {isDesktop ? (
        <>
          {/* 5 KPI Cards */}
          <section
            aria-label="Nagpur parking KPIs"
            className="grid grid-cols-5 gap-4"
          >
            <AdminKpiCard
              label="Registered Locations"
              value={loading ? '—' : String(metrics.totalZones)}
              sublabel={`${metrics.statusCounts.UNKNOWN} UNKNOWN / STALE`}
              tagLabel="LIVE"
            />
            <AdminKpiCard
              label="Available / Total Spaces"
              value={
                loading
                  ? '—'
                  : `${metrics.availableSpaces.toLocaleString('en-IN')} / ${metrics.totalSpaces.toLocaleString('en-IN')}`
              }
              sublabel="FRESH AVAILABLE ONLY"
              tagLabel="LIVE"
              demoTagTone="available"
              valueTone="available"
            />
            <AdminKpiCard
              label="Verified Legal Zones"
              value={loading ? '—' : String(metrics.verifiedLegal)}
              sublabel={`${metrics.statusCounts.NOT_ALLOWED} RESTRICTED`}
              tagLabel="LIVE"
              demoTagTone="primary"
            />
            <AdminKpiCard
              label="Pending Driver Reports"
              value={loading ? '—' : String(metrics.openReports)}
              sublabel={`${filteredReports.length} TOTAL SUBMITTED`}
              tagLabel="LIVE"
              demoTagTone={metrics.openReports > 0 ? 'restricted' : undefined}
              valueTone={metrics.openReports > 0 ? 'restricted' : 'default'}
            />
            {isAdmin ? (
              <AdminKpiCard
                label="Pending Employee Approvals"
                value={loading ? '—' : String(metrics.pendingEmployees)}
                sublabel="ADMIN REVIEW REQUIRED"
                tagLabel="ADMIN"
                demoTagTone={metrics.pendingEmployees > 0 ? 'restricted' : undefined}
                valueTone={metrics.pendingEmployees > 0 ? 'restricted' : 'default'}
              />
            ) : (
              <AdminKpiCard
                label="Fresh Zone Telemetry"
                value={loading ? '—' : metrics.freshPct}
                sublabel={`${metrics.freshZones}/${metrics.freshnessDenom} ZONES FRESH`}
                tagLabel="LIVE"
                demoTagTone="available"
              />
            )}
          </section>

          {/* Map-Centric Operations Grid (8 cols Map + 4 cols Inspector) */}
          <section
            aria-label="Nagpur operations map and zone inspector"
            className="grid grid-cols-12 gap-5"
          >
            <div className="col-span-8 rounded-xl border border-card-border bg-surface-container-lowest/90 dark:bg-surface-container-low/90 backdrop-blur-md overflow-hidden flex flex-col shadow-sm">
              <div className="px-4 py-3 border-b border-outline-variant bg-surface-container-low/85 dark:bg-surface-container/85 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <MaterialIcon
                    name="satellite_alt"
                    size={18}
                    className="text-primary"
                  />
                  <span className="font-label text-label-lg text-on-surface">
                    Nagpur Operations Map — {regionTitle}
                  </span>
                </div>
                <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-surface-container dark:bg-surface-container-lowest border border-outline-variant text-on-surface-variant">
                  GOOGLE MAPS · SYNC {formatShortTime(lastSyncedAt, 'PENDING')}
                </span>
              </div>

              <div className="h-[420px] w-full">
                <AdminOperationsMap
                  zones={filteredZones}
                  issueReports={filteredReports}
                  selectedTargetId={activeTargetId}
                  onSelectTarget={handleSelectMapTarget}
                  isMobile={false}
                />
              </div>

              <div className="px-4 py-2.5 border-t border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-4 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm text-on-surface">
                    <span className="w-2.5 h-2.5 rounded-full bg-available" />
                    AVAILABLE ({metrics.statusCounts.AVAILABLE})
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm text-on-surface">
                    <span className="w-2.5 h-2.5 rounded-full bg-restricted" />
                    OCCUPIED ({metrics.statusCounts.OCCUPIED}) · NOT_ALLOWED ({metrics.statusCounts.NOT_ALLOWED})
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm text-on-surface">
                    <span className="w-2.5 h-2.5 rounded-full bg-on-surface-variant" />
                    UNKNOWN ({metrics.statusCounts.UNKNOWN})
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm text-on-surface">
                    <span className="w-2.5 h-2.5 rounded-sm bg-primary" />
                    TEMP CLAIMED ({metrics.statusCounts.TEMPORARILY_CLAIMED})
                  </span>
                </div>
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  CLICK MARKER TO INSPECT
                </span>
              </div>
            </div>

            <div className="col-span-4 flex flex-col">
              <AdminZoneInspector
                mode="overview"
                zone={selectedZone}
                selectedReport={selectedIssue}
                onOpenInventory={() => {
                  if (selectedZone) setSelectedZoneId(selectedZone.id);
                  navigate('/admin/inventory');
                }}
                onReviewReports={() => {
                  if (selectedIssue) setSelectedReportId(selectedIssue.id);
                  navigate('/admin/reports');
                }}
              />
            </div>
          </section>

          {/* Operational Activity Row */}
          <section
            aria-label="Operational activity and freshness"
            className="grid grid-cols-12 gap-5"
          >
            <div className="col-span-5 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-label text-label-lg text-on-surface">
                  Recent Citizen Reports
                </h2>
                <Link
                  to="/admin/reports"
                  className="font-label text-label-sm text-primary hover:underline"
                >
                  View Queue ({filteredReports.length})
                </Link>
              </div>
              {filteredReports.length === 0 ? (
                <p className="font-body text-body-sm text-on-surface-variant py-2">
                  No citizen reports submitted yet for {regionTitle}.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {filteredReports.slice(0, 3).map((rpt) => (
                    <button
                      key={rpt.id}
                      type="button"
                      onClick={() => {
                        setSelectedReportId(rpt.id);
                        navigate('/admin/reports');
                      }}
                      className="w-full text-left p-2.5 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container hover:border-primary flex items-center justify-between gap-2 transition-colors duration-state-change"
                    >
                      <div className="min-w-0">
                        <span className="font-body text-body-sm text-on-surface block truncate">
                          {rpt.zoneName} · {rpt.category}
                        </span>
                        <span className="font-mono text-mono-sm text-on-surface-variant">
                          {rpt.zoneShort} · {rpt.submittedDate}
                        </span>
                      </div>
                      <span
                        className={cn(
                          'font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-surface-container shrink-0',
                          rpt.status === 'PENDING' || rpt.status === 'UNDER_REVIEW'
                            ? 'text-restricted'
                            : 'text-on-surface'
                        )}
                      >
                        {rpt.status}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="col-span-4 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-label text-label-lg text-on-surface">
                  Recent Audit Activity
                </h2>
                {isAdmin ? (
                  <Link
                    to="/admin/governance"
                    className="font-label text-label-sm text-primary hover:underline"
                  >
                    Audit Log
                  </Link>
                ) : null}
              </div>
              {!isAdmin ? (
                <p className="font-body text-body-sm text-on-surface-variant">
                  Audit log inspection is restricted to ADMIN accounts. Signed in as verified GOV_EMPLOYEE.
                </p>
              ) : auditLogs.length === 0 ? (
                <p className="font-body text-body-sm text-on-surface-variant">
                  No administrative audit actions recorded yet.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {auditLogs.slice(0, 3).map((log) => (
                    <div
                      key={log.id}
                      className="p-2.5 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between gap-2"
                    >
                      <span className="font-body text-body-sm text-on-surface truncate">
                        {log.summary}
                      </span>
                      <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums shrink-0">
                        {formatShortTime(log.created_at, '')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="col-span-3 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-4 flex flex-col justify-between gap-3">
              <div className="flex flex-col gap-2">
                <h2 className="font-label text-label-lg text-on-surface">
                  Authority Actions
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {metrics.openReports} report{metrics.openReports === 1 ? '' : 's'} await review. Citizen reports never auto-alter zone availability.
                </p>
                {isAdmin && metrics.pendingEmployees > 0 ? (
                  <Link
                    to="/admin/governance"
                    className="font-label text-label-sm text-primary hover:underline"
                  >
                    Review {metrics.pendingEmployees} pending employee{metrics.pendingEmployees === 1 ? '' : 's'}
                  </Link>
                ) : null}
              </div>
              <div className="p-2.5 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between">
                <span className="font-mono text-mono-sm text-on-surface">
                  FRESH TELEMETRY
                </span>
                <span className="font-mono text-mono-sm text-available">
                  {metrics.freshZones}/{metrics.freshnessDenom} ({metrics.freshPct})
                </span>
              </div>
            </div>
          </section>
        </>
      ) : (
        /* Mobile Overview */
        <>
          <section
            aria-label="Mobile KPIs"
            className="grid grid-cols-2 gap-2.5"
          >
            <AdminKpiCard
              label="Nagpur Zones"
              value={loading ? '—' : String(metrics.totalZones)}
              tagLabel="LIVE"
              compact
            />
            <AdminKpiCard
              label="Available Spaces"
              value={loading ? '—' : metrics.availableSpaces.toLocaleString('en-IN')}
              tagLabel="LIVE"
              valueTone="available"
              compact
            />
            <AdminKpiCard
              label="Verified Legal"
              value={loading ? '—' : String(metrics.verifiedLegal)}
              tagLabel="LIVE"
              compact
            />
            <AdminKpiCard
              label="Open Reports"
              value={loading ? '—' : String(metrics.openReports)}
              tagLabel="LIVE"
              valueTone={metrics.openReports > 0 ? 'restricted' : 'default'}
              compact
            />
            <AdminKpiCard
              label={isAdmin ? 'Pending Employees' : 'Fresh Telemetry'}
              value={
                loading
                  ? '—'
                  : isAdmin
                    ? String(metrics.pendingEmployees)
                    : metrics.freshPct
              }
              sublabel={
                isAdmin ? 'ADMIN VERIFICATION QUEUE' : `${metrics.freshZones}/${metrics.freshnessDenom} FRESH`
              }
              tagLabel={isAdmin ? 'ADMIN' : 'LIVE'}
              valueTone={isAdmin && metrics.pendingEmployees > 0 ? 'restricted' : 'primary'}
              compact
              fullWidthMobile
            />
          </section>

          <section
            aria-label="Operations map"
            className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low overflow-hidden flex flex-col"
          >
            <div className="px-3 py-2 border-b border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between">
              <span className="font-label text-label-sm text-on-surface">
                Nagpur Operations Map
              </span>
              <span className="font-mono text-mono-sm text-primary">
                SYNC {formatShortTime(lastSyncedAt, 'PENDING')}
              </span>
            </div>

            <div className="h-48 w-full">
              <AdminOperationsMap
                zones={filteredZones}
                issueReports={filteredReports}
                selectedTargetId={activeTargetId}
                onSelectTarget={handleSelectMapTarget}
                isMobile
              />
            </div>

            <div className="p-3 border-t border-outline-variant flex items-center justify-between gap-2">
              {selectedIssue || selectedZone ? (
                <>
                  <div className="min-w-0">
                    <span className="font-label text-label-lg text-on-surface block truncate">
                      {selectedIssue ? selectedIssue.zoneName : selectedZone?.name}
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface-variant">
                      {selectedIssue
                        ? `UNVERIFIED REPORT · ${selectedIssue.status}`
                        : `${selectedZone?.status} · ${selectedZone?.verificationStatus}`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedZone) setSelectedZoneId(selectedZone.id);
                      navigate('/admin/inventory');
                    }}
                    className="px-3 min-h-9 rounded bg-primary text-on-primary font-label text-label-sm flex items-center shrink-0"
                  >
                    Inspect
                  </button>
                </>
              ) : (
                <span className="font-body text-body-sm text-on-surface-variant">
                  No registered Nagpur locations yet.
                </span>
              )}
            </div>
          </section>

          <section
            aria-label="Operational activity"
            className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-3.5 flex flex-col gap-2.5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-label text-label-lg text-on-surface">
                Operational Activity
              </h2>
              <span className="font-mono text-mono-sm text-available">
                {metrics.freshPct} FRESH
              </span>
            </div>
            {filteredReports.length === 0 ? (
              <p className="font-body text-body-sm text-on-surface-variant">
                No citizen reports awaiting review.
              </p>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSelectedReportId(filteredReports[0].id);
                  navigate('/admin/reports');
                }}
                className="w-full text-left p-2.5 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between gap-2"
              >
                <span className="font-body text-body-sm text-on-surface truncate">
                  {filteredReports[0].zoneName} · {filteredReports[0].category}
                </span>
                <span className="font-mono text-mono-sm text-primary shrink-0">
                  {filteredReports[0].status}
                </span>
              </button>
            )}
          </section>
        </>
      )}
    </AdminLayout>
  );
}
