import { AdminStatusBadge } from '@/components/admin/AdminStatusBadge';
import {
  ANALYTICS_CATEGORY_MODIFIERS,
  ANALYTICS_RANGE_PRESETS,
  ANALYTICS_RANKED_ROWS,
} from '@/data/adminDemoData';
import type {
  AdminAnalyticsCategoryFilter,
  AdminAnalyticsRange,
} from '@/types/admin';
import { cn } from '@/utils/cn';

interface AdminChartsProps {
  range: AdminAnalyticsRange;
  category: AdminAnalyticsCategoryFilter;
  variant: 'desktop' | 'mobile';
}

const TIME_X_POSITIONS = [40, 128, 216, 304, 392, 480, 568, 660];
const TIME_LABELS = [
  { x: 30, label: '06:00' },
  { x: 115, label: '09:00' },
  { x: 203, label: '12:00' },
  { x: 291, label: '15:00' },
  { x: 379, label: '18:00' },
  { x: 467, label: '19:00' },
  { x: 555, label: '21:00' },
  { x: 640, label: '23:59' },
];

const MOBILE_X_POSITIONS = [16, 64, 112, 160, 208, 256, 280, 304];

function percentToSvgY(pct: number, yMin = 20, yMax = 180): number {
  const clamped = Math.max(0, Math.min(100, pct));
  return Math.round(yMax - ((clamped / 100) * (yMax - yMin)));
}

export function AdminCharts({ range, category, variant }: AdminChartsProps) {
  const preset = ANALYTICS_RANGE_PRESETS[range];
  const catMod = ANALYTICS_CATEGORY_MODIFIERS[category];

  const adjustedWeekday = preset.weekdaySeries.map((val) =>
    Math.max(8, Math.min(96, Math.round(val + catMod.occupancyOffset * 0.45)))
  );
  const adjustedWeekend = preset.weekendSeries.map((val) =>
    Math.max(8, Math.min(96, Math.round(val + catMod.occupancyOffset * 0.35)))
  );

  const weekdayPoints = adjustedWeekday
    .map((pct, i) => `${TIME_X_POSITIONS[i]},${percentToSvgY(pct)}`)
    .join(' ');
  const weekendPoints = adjustedWeekend
    .map((pct, i) => `${TIME_X_POSITIONS[i]},${percentToSvgY(pct)}`)
    .join(' ');

  const mobilePoints = adjustedWeekday
    .slice(0, 7)
    .map(
      (pct, i) =>
        `${[16, 64, 112, 160, 208, 256, 304][i] ?? MOBILE_X_POSITIONS[i]},${percentToSvgY(pct, 15, 95)}`
    )
    .join(' ');
  const mobilePeakY = percentToSvgY(adjustedWeekday[5] ?? 89, 15, 95);

  const totalReportsNum = preset.dailyReports.reduce((s, d) => s + d.count, 0);
  const maxBar = Math.max(...preset.dailyReports.map((d) => d.count), 1);

  if (variant === 'mobile') {
    return (
      <div className="flex flex-col gap-4">
        {/* Occupancy Trend Line Chart */}
        <section
          aria-label="Occupancy trend chart"
          className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-3.5 flex flex-col gap-2.5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-label text-label-lg text-on-surface">
              Occupancy Trend (Demo)
            </h2>
            <span className="font-mono text-mono-sm text-primary">WEEKDAY</span>
          </div>
          <svg
            viewBox="0 0 320 120"
            className="w-full h-28"
            role="img"
            aria-label="Mobile occupancy trend chart"
          >
            <g
              className="text-outline-variant"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="2 2"
            >
              <line x1="16" y1="15" x2="304" y2="15" />
              <line x1="16" y1="55" x2="304" y2="55" />
              <line x1="16" y1="95" x2="304" y2="95" />
            </g>
            <polyline
              fill="none"
              stroke="currentColor"
              className="text-primary"
              strokeWidth="2.5"
              points={mobilePoints}
            />
            <circle
              cx={256}
              cy={mobilePeakY}
              r={4}
              className="fill-current text-primary"
            />
            <g className="fill-current text-on-surface-variant font-mono text-[9px]">
              <text x="12" y="112">06h</text>
              <text x="104" y="112">12h</text>
              <text x="200" y="112">18h</text>
              <text x="284" y="112">24h</text>
            </g>
          </svg>
        </section>

        {/* Availability Mix Donut */}
        <section
          aria-label="Availability distribution"
          className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-3.5 flex items-center gap-4"
        >
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg
              viewBox="0 0 120 120"
              className="w-full h-full -rotate-90"
              role="img"
              aria-label="Availability distribution"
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
              <circle
                cx="60"
                cy="60"
                r="46"
                fill="none"
                stroke="currentColor"
                className="text-available"
                strokeWidth="16"
                strokeDasharray="133 289"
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
                strokeDasharray="90 289"
                strokeDashoffset="-133"
              />
              <circle
                cx="60"
                cy="60"
                r="46"
                fill="none"
                stroke="currentColor"
                className="text-on-surface-variant"
                strokeWidth="16"
                strokeDasharray="29 289"
                strokeDashoffset="-223"
              />
              <circle
                cx="60"
                cy="60"
                r="46"
                fill="none"
                stroke="currentColor"
                className="text-primary"
                strokeWidth="16"
                strokeDasharray="37 289"
                strokeDashoffset="-252"
              />
            </svg>
            <span className="font-mono text-mono-sm text-on-surface absolute tabular-nums">
              148
            </span>
          </div>

          <div className="flex-1 flex flex-col gap-1">
            <h2 className="font-label text-label-lg text-on-surface mb-0.5">
              Availability Mix (Demo)
            </h2>
            <div className="flex items-center justify-between font-mono text-mono-sm">
              <span className="text-available">AVAILABLE</span>
              <span className="tabular-nums">46%</span>
            </div>
            <div className="flex items-center justify-between font-mono text-mono-sm">
              <span className="text-restricted">OCCUPIED</span>
              <span className="tabular-nums">31%</span>
            </div>
            <div className="flex items-center justify-between font-mono text-mono-sm">
              <span className="text-on-surface-variant">UNKNOWN</span>
              <span className="tabular-nums">10%</span>
            </div>
            <div className="flex items-center justify-between font-mono text-mono-sm">
              <span className="text-primary">CLAIMED/RES</span>
              <span className="tabular-nums">13%</span>
            </div>
          </div>
        </section>

        {/* Ranked Corridor Utilisation */}
        <section
          aria-label="Top utilised zones"
          className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-3.5 flex flex-col gap-2.5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-label text-label-lg text-on-surface">
              Top Corridors (Demo)
            </h2>
            <span className="font-mono text-mono-sm text-on-surface-variant">
              UTILISATION
            </span>
          </div>
          {catMod.corridors.slice(0, 3).map((cor) => (
            <div
              key={cor.name}
              className="p-2.5 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between gap-2"
            >
              <div>
                <span className="font-label text-label-sm text-on-surface block">
                  {cor.name}
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  {cor.utilisation >= 85 ? 'OCCUPIED' : 'AVAILABLE'} · CONF 94%
                </span>
              </div>
              <span
                className={cn(
                  'font-mono text-mono-sm tabular-nums',
                  cor.tone === 'restricted'
                    ? 'text-restricted'
                    : cor.tone === 'available'
                      ? 'text-available'
                      : 'text-primary'
                )}
              >
                {cor.utilisation.toFixed(1)}%
              </span>
            </div>
          ))}
        </section>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Primary Charts Row: Line Chart (8 cols) + Donut Chart (4 cols) */}
      <section
        aria-label="Occupancy trends and status distribution"
        className="grid grid-cols-12 gap-5"
      >
        {/* Line Chart */}
        <div className="col-span-8 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">
                Parking Occupancy Trends
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Hourly occupancy % across verified zones ({range} · {catMod.label}) — Weekday vs Weekend (Demo)
              </p>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm text-on-surface">
                <span className="w-3 h-0.5 bg-primary inline-block" />
                WEEKDAY
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm text-on-surface-variant">
                <span className="w-3 h-0.5 bg-available inline-block" />
                WEEKEND
              </span>
              <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-surface-container border border-outline-variant text-primary">
                DEMO
              </span>
            </div>
          </div>

          <div className="w-full">
            <svg
              viewBox="0 0 680 210"
              className="w-full h-52 overflow-visible"
              role="img"
              aria-label="Simulated parking occupancy trend line chart"
            >
              <g
                className="text-outline-variant"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="3 3"
              >
                <line x1="40" y1="20" x2="660" y2="20" />
                <line x1="40" y1="60" x2="660" y2="60" />
                <line x1="40" y1="100" x2="660" y2="100" />
                <line x1="40" y1="140" x2="660" y2="140" />
                <line x1="40" y1="180" x2="660" y2="180" />
              </g>

              <g className="fill-current text-on-surface-variant font-mono text-[10px]">
                <text x="6" y="24">100%</text>
                <text x="12" y="64">75%</text>
                <text x="12" y="104">50%</text>
                <text x="12" y="144">25%</text>
                <text x="18" y="184">0%</text>
              </g>

              <polyline
                fill="none"
                stroke="currentColor"
                className="text-available"
                strokeWidth="2"
                strokeDasharray="5 3"
                points={weekendPoints}
              />

              <polyline
                fill="none"
                stroke="currentColor"
                className="text-primary"
                strokeWidth="2.5"
                points={weekdayPoints}
              />

              <g className="fill-current text-primary">
                {adjustedWeekday.map((pct, i) => (
                  <circle
                    key={TIME_LABELS[i].label}
                    cx={TIME_X_POSITIONS[i]}
                    cy={percentToSvgY(pct)}
                    r={i === 5 ? 4.5 : 3.5}
                  />
                ))}
              </g>

              <g className="fill-current text-on-surface-variant font-mono text-[10px]">
                {TIME_LABELS.map((item) => (
                  <text key={item.label} x={item.x} y="200">
                    {item.label}
                  </text>
                ))}
              </g>
            </svg>
          </div>
        </div>

        {/* Availability Mix Donut */}
        <div className="col-span-4 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">
                Availability Mix
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                148 zones by status (Demo)
              </p>
            </div>
            <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-surface-container border border-outline-variant text-primary">
              DEMO
            </span>
          </div>

          <div className="flex items-center justify-center py-1">
            <div className="relative w-40 h-40 flex items-center justify-center">
              <svg
                viewBox="0 0 120 120"
                className="w-full h-full -rotate-90"
                role="img"
                aria-label="Availability status distribution donut chart"
              >
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke="currentColor"
                  className="text-surface-container"
                  strokeWidth="14"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke="currentColor"
                  className="text-available"
                  strokeWidth="14"
                  strokeDasharray="133 289"
                  strokeDashoffset="0"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke="currentColor"
                  className="text-restricted"
                  strokeWidth="14"
                  strokeDasharray="90 289"
                  strokeDashoffset="-133"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke="currentColor"
                  className="text-on-surface-variant"
                  strokeWidth="14"
                  strokeDasharray="29 289"
                  strokeDashoffset="-223"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke="currentColor"
                  className="text-primary"
                  strokeWidth="14"
                  strokeDasharray="37 289"
                  strokeDashoffset="-252"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-headline text-headline-md text-on-surface tabular-nums">
                  148
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  ZONES
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-2 border-t border-outline-variant">
            <div className="flex items-center justify-between font-mono text-mono-sm">
              <span className="inline-flex items-center gap-1.5 text-on-surface">
                <span className="w-2 h-2 rounded-full bg-available" />
                AVAILABLE
              </span>
              <span className="tabular-nums text-on-surface">46%</span>
            </div>
            <div className="flex items-center justify-between font-mono text-mono-sm">
              <span className="inline-flex items-center gap-1.5 text-on-surface">
                <span className="w-2 h-2 rounded-full bg-restricted" />
                OCCUPIED
              </span>
              <span className="tabular-nums text-on-surface">31%</span>
            </div>
            <div className="flex items-center justify-between font-mono text-mono-sm">
              <span className="inline-flex items-center gap-1.5 text-on-surface">
                <span className="w-2 h-2 rounded-full bg-on-surface-variant" />
                UNKNOWN
              </span>
              <span className="tabular-nums text-on-surface">10%</span>
            </div>
            <div className="flex items-center justify-between font-mono text-mono-sm">
              <span className="inline-flex items-center gap-1.5 text-on-surface">
                <span className="w-2 h-2 rounded-sm bg-primary" />
                CLAIMED/RES
              </span>
              <span className="tabular-nums text-on-surface">13%</span>
            </div>
          </div>
        </div>
      </section>

      {/* Secondary Row: Zone Utilisation Comparison + Reports & Category Mix */}
      <section
        aria-label="Zone utilisation and report trends"
        className="grid grid-cols-12 gap-5"
      >
        <div className="col-span-6 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">
                Zone Utilisation Comparison
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Peak corridor load across Bengaluru Central (Demo)
              </p>
            </div>
            <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-surface-container border border-outline-variant text-primary">
              DEMO
            </span>
          </div>

          <div className="flex flex-col gap-3">
            {catMod.corridors.map((cor) => (
              <div key={cor.name} className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm text-on-surface">
                    {cor.name}
                  </span>
                  <span
                    className={cn(
                      'font-mono text-mono-sm tabular-nums',
                      cor.tone === 'restricted'
                        ? 'text-restricted'
                        : cor.tone === 'available'
                          ? 'text-available'
                          : 'text-primary'
                    )}
                  >
                    {cor.utilisation}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-sm bg-surface-container overflow-hidden">
                  <div
                    className={cn(
                      'h-full rounded-sm transition-all duration-drawer-enter',
                      cor.tone === 'restricted'
                        ? 'bg-restricted'
                        : cor.tone === 'available'
                          ? 'bg-available'
                          : 'bg-primary'
                    )}
                    style={{ width: `${cor.utilisation}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Reports & Category Mix */}
        <div className="col-span-6 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">
                Reports &amp; Category Mix
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                {range} citizen submission volume &amp; zone types (Demo)
              </p>
            </div>
            <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-surface-container border border-outline-variant text-primary">
              DEMO
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-on-surface-variant">
                Daily Citizen Reports (Mon–Sun)
              </span>
              <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                {preset.citizenReports} ({totalReportsNum} SAMPLE BAR UNITS) · ADMIN REVIEWED
              </span>
            </div>
            <div className="h-24 px-3 pt-3 pb-2 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container grid grid-cols-7 gap-2 items-end">
              {preset.dailyReports.map((item, idx) => {
                const heightPx = Math.max(
                  18,
                  Math.round((item.count / maxBar) * 60)
                );
                return (
                  <div
                    key={`${item.day}-${idx}`}
                    className="flex flex-col items-center gap-1"
                  >
                    <div
                      className={cn(
                        'w-full rounded-sm transition-all duration-drawer-enter',
                        item.highlight === 'peak'
                          ? 'bg-restricted'
                          : item.highlight === 'low'
                            ? 'bg-available'
                            : 'bg-primary'
                      )}
                      style={{ height: `${heightPx}px` }}
                    />
                    <span className="font-mono text-mono-sm text-on-surface-variant">
                      {item.day}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2.5 pt-2 border-t border-outline-variant">
            {[
              { label: 'STREET', val: '52%' },
              { label: 'GARAGE', val: '24%' },
              { label: 'LOT', val: '16%' },
              { label: 'PERMIT', val: '8%' },
            ].map((item) => (
              <div
                key={item.label}
                className="p-2.5 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container"
              >
                <span className="font-mono text-mono-sm text-on-surface-variant block">
                  {item.label}
                </span>
                <span className="font-label text-label-lg text-on-surface tabular-nums">
                  {item.val}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Row: Freshness & Confidence (4 cols) + Ranked Zone Performance (8 cols) */}
      <section
        aria-label="Freshness and ranked zone performance"
        className="grid grid-cols-12 gap-5"
      >
        <div className="col-span-4 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-headline text-headline-md text-on-surface">
                Freshness &amp; Confidence
              </h2>
              <span className="font-mono text-mono-sm text-primary">DEMO</span>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">
              Confidence is tracked separately from status; stale zones default to UNKNOWN.
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="p-3 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between">
              <div>
                <span className="font-label text-label-sm text-on-surface block">
                  Fresh (&lt; 15 min)
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  134 OF 148 ZONES
                </span>
              </div>
              <span className="font-headline text-headline-md text-available tabular-nums">
                {preset.freshShare}
              </span>
            </div>
            <div className="p-3 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between">
              <div>
                <span className="font-label text-label-sm text-on-surface block">
                  Stale → Forced UNKNOWN
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  14 ZONES HELD FROM AVAILABLE
                </span>
              </div>
              <span className="font-headline text-headline-md text-on-surface tabular-nums">
                9.5%
              </span>
            </div>
            <div className="p-3 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between">
              <div>
                <span className="font-label text-label-sm text-on-surface block">
                  Mean Verification Confidence
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  SENSOR + PATROL AUDIT
                </span>
              </div>
              <span className="font-headline text-headline-md text-primary tabular-nums">
                91%
              </span>
            </div>
          </div>
        </div>

        <div className="col-span-8 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-on-surface">
              Ranked Zone Performance (Demo)
            </h2>
            <span className="font-mono text-mono-sm text-on-surface-variant">
              SORTED BY UTILISATION
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low dark:bg-surface-container">
                  <th className="px-4 py-2.5 font-mono text-mono-sm text-on-surface-variant">
                    ZONE
                  </th>
                  <th className="px-4 py-2.5 font-mono text-mono-sm text-on-surface-variant">
                    CATEGORY
                  </th>
                  <th className="px-4 py-2.5 font-mono text-mono-sm text-on-surface-variant">
                    UTILISATION
                  </th>
                  <th className="px-4 py-2.5 font-mono text-mono-sm text-on-surface-variant">
                    CONFIDENCE
                  </th>
                  <th className="px-4 py-2.5 font-mono text-mono-sm text-on-surface-variant">
                    STATUS
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {ANALYTICS_RANKED_ROWS.map((row) => (
                  <tr key={row.meta}>
                    <td className="px-4 py-3">
                      <span className="font-label text-label-lg text-on-surface block">
                        {row.name}
                      </span>
                      <span className="font-mono text-mono-sm text-on-surface-variant">
                        {row.meta}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-mono-sm text-on-surface">
                      {row.category}
                    </td>
                    <td
                      className={cn(
                        'px-4 py-3 font-mono text-mono-sm tabular-nums',
                        row.utilisationTone === 'restricted'
                          ? 'text-restricted'
                          : row.utilisationTone === 'muted'
                            ? 'text-on-surface-variant'
                            : 'text-on-surface'
                      )}
                    >
                      {row.utilisationLabel}
                    </td>
                    <td className="px-4 py-3 font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      {row.confidenceLabel}
                    </td>
                    <td className="px-4 py-3">
                      <AdminStatusBadge status={row.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
