import { useMemo, useState } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
import { AdminCharts } from '@/components/admin/AdminCharts';
import { AdminKpiCard } from '@/components/admin/AdminKpiCard';
import { useAdmin } from '@/context/AdminContext';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { AdminLayout } from '@/layouts/AdminLayout';
import type { AdminAnalyticsCategoryFilter } from '@/types/admin';

export function AdminAnalyticsPage() {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const {
    zones,
    analyticsSummary,
    wardFilter,
    loading,
    refreshAll,
  } = useAdmin();

  const [category, setCategory] =
    useState<AdminAnalyticsCategoryFilter>('all');

  const filteredZones = useMemo(() => {
    return zones.filter((z) => {
      const matchWard = wardFilter === 'ALL' || z.localityShort === wardFilter;
      const matchCat = category === 'all' || z.category === category;
      return matchWard && matchCat;
    });
  }, [zones, wardFilter, category]);

  const filteredZoneIds = useMemo(
    () => new Set(filteredZones.map((z) => z.id)),
    [filteredZones]
  );

  const filteredUtilisation = useMemo(() => {
    const base = analyticsSummary?.zone_utilisation ?? [];
    return base.filter((u) => filteredZoneIds.has(u.location_id));
  }, [analyticsSummary, filteredZoneIds]);

  const metrics = useMemo(() => {
    const avgOcc =
      filteredUtilisation.length > 0
        ? `${(
            filteredUtilisation.reduce((sum, u) => sum + u.utilisation_percent, 0) /
            filteredUtilisation.length
          ).toFixed(1)}%`
        : 'N/A';

    const verifiedCount = filteredZones.filter(
      (z) => z.verificationStatus === 'VERIFIED_LEGAL'
    ).length;

    const freshCount = filteredZones.filter(
      (z) => !z.isStale && z.status !== 'UNKNOWN'
    ).length;
    const freshPct =
      filteredZones.length > 0
        ? `${Math.round((freshCount / filteredZones.length) * 100)}%`
        : '0%';

    return {
      avgOcc,
      verifiedCount,
      freshCount,
      staleCount: filteredZones.length - freshCount,
      freshPct,
      openReports: analyticsSummary?.open_reports_count ?? 0,
    };
  }, [filteredZones, filteredUtilisation, analyticsSummary]);

  return (
    <AdminLayout
      activeSection="analytics"
      title="Nagpur Parking Analytics"
      subtitle="Live point-in-time Nagpur utilisation, freshness, and verification distribution."
      mobileSubtitle={`Nagpur Live Analytics · ${filteredZones.length} location(s)`}
    >
      {/* Category Filter & Refresh Strip */}
      <section
        aria-label="Analytics filters"
        className="rounded-xl border border-card-border bg-surface-container-lowest/90 dark:bg-surface-container-low/90 backdrop-blur-md px-4 py-3 flex items-center justify-between gap-4 flex-wrap shadow-sm"
      >
        <div className="flex items-center gap-3 flex-wrap">
          <label
            htmlFor="analytics-category-filter"
            className="font-mono text-mono-sm text-violet-accent"
          >
            CATEGORY FILTER
          </label>
          <select
            id="analytics-category-filter"
            value={category}
            onChange={(e) =>
              setCategory(e.target.value as AdminAnalyticsCategoryFilter)
            }
            className="min-h-9 px-3 py-1 rounded-xl border border-card-border bg-surface-container-low dark:bg-surface-container text-on-surface font-label text-label-sm focus:outline-none focus:ring-2 focus:ring-violet-accent/40 focus:border-violet-accent"
          >
            <option value="all">All Categories ({zones.length})</option>
            <option value="ON_STREET_CURB">On-Street Curb</option>
            <option value="OFF_STREET_LOT">Off-Street Lot</option>
            <option value="MULTI_LEVEL">Multi-Level</option>
            <option value="METRO_PARK_AND_RIDE">Metro Park &amp; Ride</option>
            <option value="EV_HUB">EV Hub</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => void refreshAll()}
          disabled={loading}
          className="px-3 min-h-9 rounded-sm border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-label text-label-sm flex items-center gap-1.5 hover:border-primary disabled:opacity-60"
        >
          <MaterialIcon name="refresh" size={16} />
          <span>{loading ? 'Refreshing...' : 'Refresh Live Telemetry'}</span>
        </button>
      </section>

      {loading && zones.length === 0 ? (
        <section
          aria-label="Loading analytics"
          className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-10 flex flex-col items-center justify-center gap-3 text-center"
        >
          <MaterialIcon
            name="progress_activity"
            size={28}
            className="text-primary spin-icon"
          />
          <span className="font-label text-label-lg text-on-surface">
            Loading Live Nagpur Telemetry…
          </span>
          <span className="font-mono text-mono-sm text-on-surface-variant">
            STALE ZONES RESOLVE TO UNKNOWN · NEVER AVAILABLE
          </span>
        </section>
      ) : zones.length === 0 ? (
        <section
          aria-label="No analytics data"
          className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-10 flex flex-col items-center justify-center gap-2.5 text-center"
        >
          <MaterialIcon
            name="query_stats"
            size={28}
            className="text-on-surface-variant"
          />
          <span className="font-headline text-headline-md text-on-surface">
            No Registered Nagpur Telemetry Yet
          </span>
          <p className="font-body text-body-sm text-on-surface-variant max-w-md">
            Register Nagpur parking locations and record authoritative observations to compute live utilisation and telemetry freshness metrics.
          </p>
        </section>
      ) : (
        <div className={isDesktop ? 'flex flex-col gap-5' : 'flex flex-col gap-4'}>
          <section
            aria-label="Analytics KPIs"
            className={
              isDesktop ? 'grid grid-cols-4 gap-4' : 'grid grid-cols-2 gap-2.5'
            }
          >
            <AdminKpiCard
              label="Mean Zone Utilisation"
              value={metrics.avgOcc}
              sublabel={`${filteredUtilisation.length} ZONE(S) SCORED`}
              tagLabel="LIVE"
              compact={!isDesktop}
            />
            <AdminKpiCard
              label="Verified Legal Zones"
              value={String(metrics.verifiedCount)}
              sublabel={`OF ${filteredZones.length} FILTERED`}
              tagLabel="LIVE"
              demoTagTone="primary"
              compact={!isDesktop}
            />
            <AdminKpiCard
              label="Fresh Telemetry Share"
              value={metrics.freshPct}
              sublabel={`${metrics.staleCount} STALE / UNKNOWN`}
              tagLabel="LIVE"
              demoTagTone="available"
              valueTone="available"
              compact={!isDesktop}
            />
            <AdminKpiCard
              label="Open City Reports"
              value={String(metrics.openReports)}
              sublabel="REQUIRES ADMIN REVIEW"
              tagLabel="LIVE"
              demoTagTone={metrics.openReports > 0 ? 'restricted' : undefined}
              valueTone={metrics.openReports > 0 ? 'restricted' : 'default'}
              compact={!isDesktop}
            />
          </section>

          <AdminCharts
            zones={filteredZones}
            analyticsSummary={analyticsSummary}
            filteredUtilisation={filteredUtilisation}
            variant={isDesktop ? 'desktop' : 'mobile'}
          />
        </div>
      )}
    </AdminLayout>
  );
}
