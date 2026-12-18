import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MaterialIcon } from '@/components/MaterialIcon';
import { AdminKpiCard } from '@/components/admin/AdminKpiCard';
import { AdminOperationsMap } from '@/components/admin/AdminOperationsMap';
import { AdminZoneInspector } from '@/components/admin/AdminZoneInspector';
import { useAdmin } from '@/context/AdminContext';
import { ADMIN_REGIONS } from '@/data/adminDemoData';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { AdminLayout } from '@/layouts/AdminLayout';
import { cn } from '@/utils/cn';

export function AdminOverviewPage() {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const navigate = useNavigate();
  const {
    zones,
    reports,
    updates,
    selectedZoneId,
    setSelectedZoneId,
    setSelectedReportId,
    regionId,
  } = useAdmin();

  const [mapSelectionId, setMapSelectionId] = useState<string>(selectedZoneId);

  const selectedRegionLabel =
    ADMIN_REGIONS.find((r) => r.id === regionId)?.label ??
    'Bengaluru Central (Demo)';

  const totalZonesCount = 143 + zones.length;
  const availableSpaceCount = useMemo(() => {
    const baseOtherZones = 1202;
    const sumCurrentVerified = zones.reduce(
      (sum, z) =>
        !z.isStale && z.status === 'AVAILABLE' && z.availableSpaces !== null
          ? sum + z.availableSpaces
          : sum,
      0
    );
    return baseOtherZones + sumCurrentVerified;
  }, [zones]);

  const activeReportsCount = reports.length + 8;
  const pendingReviewCount = reports.filter(
    (r) => r.status === 'PENDING' || r.status === 'UNDER REVIEW'
  ).length + 6;

  const selectedIssue = useMemo(
    () => reports.find((r) => r.id === mapSelectionId) ?? null,
    [reports, mapSelectionId]
  );

  const selectedZone = useMemo(() => {
    if (selectedIssue) {
      return zones.find((z) => z.id === selectedIssue.zoneId) ?? zones[0];
    }
    return zones.find((z) => z.id === mapSelectionId) ?? zones[0];
  }, [zones, mapSelectionId, selectedIssue]);

  const handleSelectMapTarget = (targetId: string) => {
    setMapSelectionId(targetId);
    const matchedZone = zones.find((z) => z.id === targetId);
    if (matchedZone) {
      setSelectedZoneId(matchedZone.id);
    } else {
      const matchedRpt = reports.find((r) => r.id === targetId);
      if (matchedRpt) {
        setSelectedReportId(matchedRpt.id);
        setSelectedZoneId(matchedRpt.zoneId);
      }
    }
  };

  return (
    <AdminLayout
      activeSection="overview"
      title="Urban Mobility Overview"
      subtitle="Monitor parking infrastructure and city-wide activity."
      mobileSubtitle={`Monitor parking infrastructure · ${selectedRegionLabel}`}
    >
      {isDesktop ? (
        <>
          {/* 5 KPI Cards */}
          <section
            aria-label="City-wide parking KPIs"
            className="grid grid-cols-5 gap-4"
          >
            <AdminKpiCard
              label="Total Parking Zones"
              value={String(totalZonesCount)}
              sublabel="14 STALE → UNKNOWN"
            />
            <AdminKpiCard
              label="Available Spaces"
              value={availableSpaceCount.toLocaleString('en-IN')}
              sublabel="VERIFIED ZONES ONLY"
              demoTagTone="available"
              valueTone="available"
            />
            <AdminKpiCard
              label="Occupancy Rate"
              value="68.4%"
              sublabel="+4.2% VS 08:00"
            />
            <AdminKpiCard
              label="Active Reports"
              value={String(activeReportsCount)}
              sublabel="CITIZEN SUBMISSIONS"
              demoTagTone="restricted"
            />
            <AdminKpiCard
              label="Pending Verifications"
              value={String(pendingReviewCount)}
              sublabel="REQUIRES ADMIN REVIEW"
            />
          </section>

          {/* Map-Centric Operations Grid (8 cols Map + 4 cols Inspector) */}
          <section
            aria-label="City operations map and zone inspector"
            className="grid grid-cols-12 gap-5"
          >
            <div className="col-span-8 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low overflow-hidden flex flex-col">
              <div className="px-4 py-3 border-b border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <MaterialIcon
                    name="satellite_alt"
                    size={18}
                    className="text-primary"
                  />
                  <span className="font-label text-label-lg text-on-surface">
                    City Operations Map — {selectedRegionLabel.replace(' (Demo)', '')}
                  </span>
                </div>
                <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-surface-container dark:bg-surface-container-lowest border border-outline-variant text-on-surface-variant">
                  TELEMETRY · DEMO
                </span>
              </div>

              <div className="h-[420px] w-full">
                <AdminOperationsMap
                  zones={zones}
                  issueReports={reports}
                  selectedTargetId={mapSelectionId}
                  onSelectTarget={handleSelectMapTarget}
                  isMobile={false}
                />
              </div>

              <div className="px-4 py-2.5 border-t border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-4 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm text-on-surface">
                    <span className="w-2.5 h-2.5 rounded-full bg-available" />
                    AVAILABLE
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm text-on-surface">
                    <span className="w-2.5 h-2.5 rounded-full bg-restricted" />
                    OCCUPIED / ISSUE
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm text-on-surface">
                    <span className="w-2.5 h-2.5 rounded-full bg-on-surface-variant" />
                    UNKNOWN (STALE)
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm text-on-surface">
                    <span className="w-2.5 h-2.5 rounded-sm bg-primary" />
                    TEMPORARILY_CLAIMED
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
                  setSelectedZoneId(selectedZone.id);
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
                  Recent Parking Reports (Demo)
                </h2>
                <Link
                  to="/admin/reports"
                  className="font-label text-label-sm text-primary hover:underline"
                >
                  View All
                </Link>
              </div>
              <div className="flex flex-col gap-2">
                {reports.slice(0, 2).map((rpt) => (
                  <button
                    key={rpt.id}
                    type="button"
                    onClick={() => {
                      setSelectedReportId(rpt.id);
                      navigate('/admin/reports');
                    }}
                    className="w-full text-left p-2.5 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container hover:border-primary flex items-center justify-between gap-2 transition-colors duration-state-change"
                  >
                    <div>
                      <span className="font-body text-body-sm text-on-surface block">
                        {rpt.id} · {rpt.category}
                      </span>
                      <span className="font-mono text-mono-sm text-on-surface-variant">
                        {rpt.zoneShort} · {rpt.status === 'PENDING' ? 'Requires Admin Review' : 'Unverified'}
                      </span>
                    </div>
                    <span
                      className={cn(
                        'font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-surface-container shrink-0',
                        rpt.status === 'PENDING' ? 'text-primary' : 'text-on-surface'
                      )}
                    >
                      {rpt.status}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="col-span-4 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-4 flex flex-col gap-3">
              <h2 className="font-label text-label-lg text-on-surface">
                Latest Zone Updates (Demo)
              </h2>
              <div className="flex flex-col gap-2">
                {updates.slice(0, 2).map((upd) => (
                  <div
                    key={upd.id}
                    className="p-2.5 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between gap-2"
                  >
                    <span className="font-body text-body-sm text-on-surface">
                      {upd.message}
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums shrink-0">
                      {upd.timestamp}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-span-3 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-4 flex flex-col justify-between gap-3">
              <div className="flex flex-col gap-2">
                <h2 className="font-label text-label-lg text-on-surface">
                  Pending Actions
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {pendingReviewCount} citizen reports await manual verification before any zone status update.
                </p>
              </div>
              <div className="p-2.5 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between">
                <span className="font-mono text-mono-sm text-on-surface">
                  DATA FRESHNESS
                </span>
                <span className="font-mono text-mono-sm text-available">
                  90.5% LIVE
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
              label="Total Zones (Demo)"
              value={String(totalZonesCount)}
              compact
            />
            <AdminKpiCard
              label="Available (Demo)"
              value={availableSpaceCount.toLocaleString('en-IN')}
              valueTone="available"
              compact
            />
            <AdminKpiCard label="Occupancy (Demo)" value="68.4%" compact />
            <AdminKpiCard
              label="Active Reports (Demo)"
              value={String(activeReportsCount)}
              valueTone="restricted"
              compact
            />
            <AdminKpiCard
              label="Pending Verifications (Demo)"
              value={String(pendingReviewCount)}
              sublabel="REQUIRES ADMIN REVIEW"
              valueTone="primary"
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
                Operations Map
              </span>
              <span className="font-mono text-mono-sm text-primary">
                SYNC 2M AGO
              </span>
            </div>

            <div className="h-48 w-full">
              <AdminOperationsMap
                zones={zones}
                issueReports={reports}
                selectedTargetId={mapSelectionId}
                onSelectTarget={handleSelectMapTarget}
                isMobile
              />
            </div>

            <div className="p-3 border-t border-outline-variant flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="font-label text-label-lg text-on-surface block truncate">
                  {selectedIssue ? selectedIssue.zoneName : selectedZone.name}
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  {selectedIssue
                    ? `UNVERIFIED REPORT · CONF ${selectedIssue.evidenceConfidence}%`
                    : `${selectedZone.status} · CONF ${selectedZone.confidencePercent}% · DEMO`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedZoneId(selectedZone.id);
                  navigate('/admin/inventory');
                }}
                className="px-3 min-h-9 rounded bg-primary text-on-primary font-label text-label-sm flex items-center shrink-0"
              >
                Inspect
              </button>
            </div>
          </section>

          <section
            aria-label="Operational activity"
            className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-3.5 flex flex-col gap-2.5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-label text-label-lg text-on-surface">
                Operational Activity (Demo)
              </h2>
              <span className="font-mono text-mono-sm text-available">
                90.5% LIVE
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedReportId(reports[0].id);
                navigate('/admin/reports');
              }}
              className="w-full text-left p-2.5 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between gap-2"
            >
              <span className="font-body text-body-sm text-on-surface truncate">
                {reports[0].id} · {reports[0].category}
              </span>
              <span className="font-mono text-mono-sm text-primary shrink-0">
                {reports[0].status}
              </span>
            </button>
            {updates.slice(0, 1).map((upd) => (
              <div
                key={upd.id}
                className="p-2.5 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between gap-2"
              >
                <span className="font-body text-body-sm text-on-surface truncate">
                  {upd.mobileMessage}
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant shrink-0">
                  {upd.timestamp}
                </span>
              </div>
            ))}
          </section>
        </>
      )}
    </AdminLayout>
  );
}
