import { MaterialIcon } from '@/components/MaterialIcon';
import { AdminStatusBadge } from '@/components/admin/AdminStatusBadge';
import type {
  AdminAnalyticsSummaryOut,
  AdminParkingZone,
  AdminZoneUtilisationItem,
} from '@/types/admin';
import { cn } from '@/utils/cn';

interface AdminChartsProps {
  zones: AdminParkingZone[];
  analyticsSummary: AdminAnalyticsSummaryOut | null;
  filteredUtilisation: AdminZoneUtilisationItem[];
  variant: 'desktop' | 'mobile';
}

export function AdminCharts({
  zones,
  analyticsSummary,
  filteredUtilisation,
  variant,
}: AdminChartsProps) {
  const total = zones.length;
  const availableCount = zones.filter((z) => z.status === 'AVAILABLE').length;
  const occupiedCount = zones.filter((z) => z.status === 'OCCUPIED').length;
  const unknownCount = zones.filter((z) => z.status === 'UNKNOWN').length;
  const restrictedCount = zones.filter(
    (z) => z.status === 'NOT_ALLOWED' || z.status === 'TEMPORARILY_CLAIMED'
  ).length;

  const circumference = 289; // 2 * Math.PI * 46
  const availDash = total > 0 ? Math.round((availableCount / total) * circumference) : 0;
  const occDash = total > 0 ? Math.round((occupiedCount / total) * circumference) : 0;
  const unkDash = total > 0 ? Math.round((unknownCount / total) * circumference) : 0;
  const restDash = Math.max(0, circumference - availDash - occDash - unkDash);

  const freshZones =
    analyticsSummary?.freshness.fresh_zones ??
    zones.filter((z) => !z.isStale && z.status !== 'UNKNOWN').length;
  const staleZones =
    analyticsSummary?.freshness.stale_or_unknown_zones ??
    zones.filter((z) => z.isStale || z.status === 'UNKNOWN').length;

  const rankedUtilisation = [...filteredUtilisation].sort(
    (a, b) => b.utilisation_percent - a.utilisation_percent
  );

  const categoryBreakdown = [
    {
      label: 'On-Street Curb',
      count: zones.filter((z) => z.category === 'ON_STREET_CURB').length,
    },
    {
      label: 'Off-Street Lot',
      count: zones.filter((z) => z.category === 'OFF_STREET_LOT').length,
    },
    {
      label: 'Multi-Level',
      count: zones.filter((z) => z.category === 'MULTI_LEVEL').length,
    },
    {
      label: 'Metro Park & Ride',
      count: zones.filter((z) => z.category === 'METRO_PARK_AND_RIDE').length,
    },
    {
      label: 'EV Hub',
      count: zones.filter((z) => z.category === 'EV_HUB').length,
    },
  ];

  const isMobile = variant === 'mobile';

  return (
    <div className={cn('flex flex-col', isMobile ? 'gap-4' : 'gap-5')}>
      {/* Honest Unavailable Notice for Historical Time-Series */}
      <section
        aria-label="Historical telemetry availability notice"
        className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-4 flex items-start justify-between gap-3 flex-wrap"
      >
        <div className="flex items-start gap-2.5 min-w-0">
          <MaterialIcon name="schedule" size={20} className="text-primary shrink-0 mt-0.5" />
          <div>
            <h2 className="font-label text-label-lg text-on-surface">
              Historical Time-Series Telemetry Unavailable
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              The live backend endpoint (<code>/api/v1/admin/analytics/summary</code>) provides current point-in-time Nagpur telemetry only. Multi-day 24H / 7D / 30D occupancy curves and peak-window trends are not simulated.
            </p>
          </div>
        </div>
        <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-surface-container-lowest dark:bg-surface-container-low border border-outline-variant text-on-surface-variant shrink-0">
          LIVE SNAPSHOT ONLY
        </span>
      </section>

      {/* Availability Donut + Freshness & Category Distribution */}
      <section
        aria-label="Live availability and category distributions"
        className={cn(
          'grid gap-5',
          isMobile ? 'grid-cols-1 gap-4' : 'grid-cols-12'
        )}
      >
        {/* Availability Distribution Donut */}
        <div
          className={cn(
            'rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-4 flex flex-col gap-3',
            isMobile ? '' : 'col-span-5'
          )}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-label text-label-lg text-on-surface">
              Live Status Distribution
            </h2>
            <span className="font-mono text-mono-sm text-on-surface-variant">
              {total} ZONE{total === 1 ? '' : 'S'}
            </span>
          </div>

          <div className="flex items-center gap-5 flex-wrap">
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <svg
                viewBox="0 0 120 120"
                className="w-full h-full -rotate-90"
                role="img"
                aria-label="Live parking status distribution"
              >
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke="currentColor"
                  className="text-surface-container"
                  strokeWidth="16"
                />
                {total > 0 ? (
                  <>
                    <circle
                      cx="60"
                      cy="60"
                      r="46"
                      fill="none"
                      stroke="currentColor"
                      className="text-available"
                      strokeWidth="16"
                      strokeDasharray={`${availDash} ${circumference}`}
                      strokeDashoffset="0"
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r="46"
                      fill="none"
                      stroke="currentColor"
                      className="text-restricted"
                      strokeWidth="16"
                      strokeDasharray={`${occDash} ${circumference}`}
                      strokeDashoffset={`-${availDash}`}
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r="46"
                      fill="none"
                      stroke="currentColor"
                      className="text-on-surface-variant"
                      strokeWidth="16"
                      strokeDasharray={`${unkDash} ${circumference}`}
                      strokeDashoffset={`-${availDash + occDash}`}
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r="46"
                      fill="none"
                      stroke="currentColor"
                      className="text-primary"
                      strokeWidth="16"
                      strokeDasharray={`${restDash} ${circumference}`}
                      strokeDashoffset={`-${availDash + occDash + unkDash}`}
                    />
                  </>
                ) : null}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-title-sm text-on-surface tabular-nums">
                  {total}
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  TOTAL
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 flex-1 min-w-[160px]">
              <div className="flex items-center justify-between font-mono text-mono-sm">
                <span className="inline-flex items-center gap-1.5 text-on-surface">
                  <span className="w-2.5 h-2.5 rounded-full bg-available" />
                  AVAILABLE
                </span>
                <span className="tabular-nums text-on-surface">{availableCount}</span>
              </div>
              <div className="flex items-center justify-between font-mono text-mono-sm">
                <span className="inline-flex items-center gap-1.5 text-on-surface">
                  <span className="w-2.5 h-2.5 rounded-full bg-restricted" />
                  OCCUPIED
                </span>
                <span className="tabular-nums text-on-surface">{occupiedCount}</span>
              </div>
              <div className="flex items-center justify-between font-mono text-mono-sm">
                <span className="inline-flex items-center gap-1.5 text-on-surface">
                  <span className="w-2.5 h-2.5 rounded-full bg-on-surface-variant" />
                  UNKNOWN (STALE)
                </span>
                <span className="tabular-nums text-on-surface">{unknownCount}</span>
              </div>
              <div className="flex items-center justify-between font-mono text-mono-sm">
                <span className="inline-flex items-center gap-1.5 text-on-surface">
                  <span className="w-2.5 h-2.5 rounded-sm bg-primary" />
                  RESTRICTED / CLAIMED
                </span>
                <span className="tabular-nums text-on-surface">{restrictedCount}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Category Mix + Telemetry Freshness */}
        <div
          className={cn(
            'rounded-xl border border-card-border bg-surface-container-lowest/90 dark:bg-surface-container-low/90 backdrop-blur-md p-4 flex flex-col gap-3 shadow-sm',
            isMobile ? '' : 'col-span-7'
          )}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-label text-label-lg text-on-surface">
              Nagpur Infrastructure Mix &amp; Telemetry Freshness
            </h2>
            <span className="font-mono text-mono-sm text-violet-accent">
              {freshZones} FRESH · {staleZones} STALE/UNKNOWN
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {categoryBreakdown.map((item, idx) => {
              const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
              const barColor =
                idx % 4 === 0
                  ? 'bg-primary'
                  : idx % 4 === 1
                    ? 'bg-info'
                    : idx % 4 === 2
                      ? 'bg-violet-accent'
                      : 'bg-amber-accent';
              return (
                <div key={item.label} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between font-mono text-mono-sm">
                    <span className="text-on-surface">{item.label}</span>
                    <span className="text-on-surface-variant tabular-nums">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-container overflow-hidden">
                    <div
                      className={cn('h-full rounded-full transition-all duration-state-change', barColor)}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Ranked Nagpur Zone Utilisation */}
      <section
        aria-label="Ranked Nagpur zone utilisation"
        className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low overflow-hidden flex flex-col"
      >
        <div className="px-4 py-3 border-b border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between">
          <div>
            <span className="font-mono text-mono-sm text-primary">
              BACKEND TELEMETRY RANKING
            </span>
            <h2 className="font-headline text-headline-md text-on-surface">
              Nagpur Zone Utilisation ({rankedUtilisation.length})
            </h2>
          </div>
        </div>

        {rankedUtilisation.length === 0 ? (
          <div className="p-8 text-center">
            <p className="font-body text-body-sm text-on-surface-variant">
              No Nagpur zones available in the active filter to compute utilisation.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low dark:bg-surface-container">
                  <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant">
                    Location
                  </th>
                  <th className="px-3 py-2.5 font-label text-label-sm text-on-surface-variant">
                    Ward
                  </th>
                  <th className="px-3 py-2.5 font-label text-label-sm text-on-surface-variant">
                    Status
                  </th>
                  <th className="px-3 py-2.5 font-mono text-mono-sm text-on-surface-variant">
                    UTILISATION
                  </th>
                  <th className="px-3 py-2.5 font-mono text-mono-sm text-on-surface-variant">
                    CONFIDENCE
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {rankedUtilisation.map((row) => (
                  <tr
                    key={row.location_id}
                    className="hover:bg-surface-container-low dark:hover:bg-surface-container"
                  >
                    <td className="px-4 py-2.5 font-label text-label-lg text-on-surface">
                      {row.name}
                    </td>
                    <td className="px-3 py-2.5 font-body text-body-sm text-on-surface-variant">
                      {row.ward_or_locality}
                    </td>
                    <td className="px-3 py-2.5">
                      <AdminStatusBadge status={row.effective_status} />
                    </td>
                    <td className="px-3 py-2.5 font-mono text-mono-sm text-on-surface tabular-nums">
                      {row.utilisation_percent.toFixed(1)}%
                    </td>
                    <td className="px-3 py-2.5 font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      {row.confidence_score !== null
                        ? `${Math.round(row.confidence_score * 100)}%`
                        : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
