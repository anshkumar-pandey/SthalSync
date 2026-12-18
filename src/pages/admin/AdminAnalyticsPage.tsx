import { useState } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
import { AdminCharts } from '@/components/admin/AdminCharts';
import { AdminKpiCard } from '@/components/admin/AdminKpiCard';
import {
  ANALYTICS_CATEGORY_MODIFIERS,
  ANALYTICS_RANGE_PRESETS,
} from '@/data/adminDemoData';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { AdminLayout } from '@/layouts/AdminLayout';
import type {
  AdminAnalyticsCategoryFilter,
  AdminAnalyticsRange,
  AdminAnalyticsViewState,
} from '@/types/admin';
import { cn } from '@/utils/cn';

const RANGES: AdminAnalyticsRange[] = ['24H', '7D', '30D', '90D'];

export function AdminAnalyticsPage() {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const [range, setRange] = useState<AdminAnalyticsRange>('7D');
  const [category, setCategory] =
    useState<AdminAnalyticsCategoryFilter>('all');
  const [viewState, setViewState] = useState<AdminAnalyticsViewState>('live');

  const preset = ANALYTICS_RANGE_PRESETS[range];
  const catMod = ANALYTICS_CATEGORY_MODIFIERS[category];

  const baseOcc = Number.parseFloat(preset.avgOccupancy) || 71.8;
  const displayOcc = `${Math.max(25, Math.min(96, baseOcc + catMod.occupancyOffset)).toFixed(1)}%`;

  return (
    <AdminLayout
      activeSection="analytics"
      title="Parking Analytics"
      subtitle="Understand parking utilisation, demand peaks, and telemetry freshness across zones."
      mobileSubtitle="Utilisation & demand insights · Bengaluru Central (Demo)"
    >
      {isDesktop ? (
        <>
          {/* Analytics Filter & State Bar */}
          <section
            aria-label="Analytics filters"
            className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low px-4 py-3 flex items-center justify-between gap-4 flex-wrap"
          >
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-mono-sm text-on-surface-variant mr-1">
                  WINDOW
                </span>
                {RANGES.map((r) => {
                  const active = range === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRange(r)}
                      className={cn(
                        'px-2.5 min-h-8 rounded-sm border font-mono text-mono-sm transition-colors duration-state-change',
                        active
                          ? 'border-primary bg-primary text-on-primary'
                          : 'border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface hover:bg-surface-container'
                      )}
                    >
                      {r}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="analytics-category-filter"
                  className="font-mono text-mono-sm text-on-surface-variant"
                >
                  CATEGORY
                </label>
                <select
                  id="analytics-category-filter"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as AdminAnalyticsCategoryFilter)
                  }
                  className="min-h-8 px-2.5 py-1 rounded-sm border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-label text-label-sm focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="all">All Categories (148)</option>
                  <option value="street">Street Zones (77)</option>
                  <option value="garage">Multi-Level Garages (36)</option>
                  <option value="lot">Surface Lots (23)</option>
                  <option value="permit">Permit Zones (12)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-mono text-mono-sm text-on-surface-variant mr-1">
                STATE
              </span>
              {(
                [
                  { id: 'live', label: 'LIVE DEMO' },
                  { id: 'loading', label: 'LOADING' },
                  { id: 'empty', label: 'NO DATA' },
                ] as const
              ).map((st) => {
                const active = viewState === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setViewState(st.id)}
                    className={cn(
                      'px-2.5 min-h-8 rounded-sm border font-mono text-mono-sm transition-colors duration-state-change',
                      active
                        ? 'border-primary bg-primary text-on-primary'
                        : 'border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface hover:bg-surface-container'
                    )}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
          </section>

          {viewState === 'loading' ? (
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
                Aggregating Demo Telemetry…
              </span>
              <span className="font-mono text-mono-sm text-on-surface-variant">
                SIMULATED LOADING STATE · STALE SENSORS EXCLUDED FROM AVAILABLE
              </span>
            </section>
          ) : viewState === 'empty' ? (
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
                No Verified Telemetry in Selected Window
              </span>
              <p className="font-body text-body-sm text-on-surface-variant max-w-md">
                Zones without recent verified updates remain marked UNKNOWN and are excluded from occupancy averages. Reset filters to view Bengaluru Central demo telemetry.
              </p>
              <button
                type="button"
                onClick={() => setViewState('live')}
                className="mt-1 px-4 min-h-9 rounded bg-primary text-on-primary font-label text-label-sm"
              >
                Restore Live Demo
              </button>
            </section>
          ) : (
            <div className="flex flex-col gap-5">
              <section
                aria-label="Analytics KPIs"
                className="grid grid-cols-4 gap-4"
              >
                <AdminKpiCard
                  label="Avg City Occupancy"
                  value={displayOcc}
                  sublabel={preset.occupancyDelta}
                  sublabelTone="available"
                />
                <AdminKpiCard
                  label="Peak Demand Window"
                  value={preset.peakWindow}
                  sublabel={preset.peakLoad}
                />
                <AdminKpiCard
                  label="Fresh Telemetry Share"
                  value={preset.freshShare}
                  sublabel={preset.staleCount}
                  demoTagTone="available"
                  valueTone="available"
                />
                <AdminKpiCard
                  label="Citizen Reports"
                  value={preset.citizenReports}
                  sublabel={preset.verifiedShare}
                  demoTagTone="restricted"
                />
              </section>

              <AdminCharts
                range={range}
                category={category}
                variant="desktop"
              />
            </div>
          )}
        </>
      ) : (
        /* Mobile Analytics */
        <>
          <section
            aria-label="Analytics filters"
            className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-3 flex flex-col gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {(['24H', '7D', '30D'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={range === r}
                    onClick={() => setRange(r)}
                    className={cn(
                      'px-2 min-h-8 rounded-sm border font-mono text-mono-sm',
                      range === r
                        ? 'border-primary bg-primary text-on-primary'
                        : 'border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface'
                    )}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-pressed={viewState === 'live'}
                  onClick={() => setViewState('live')}
                  className={cn(
                    'px-2 min-h-8 rounded-sm border font-mono text-mono-sm',
                    viewState === 'live'
                      ? 'border-primary bg-primary text-on-primary'
                      : 'border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface'
                  )}
                >
                  LIVE
                </button>
                <button
                  type="button"
                  aria-pressed={viewState === 'empty'}
                  onClick={() => setViewState('empty')}
                  className={cn(
                    'px-2 min-h-8 rounded-sm border font-mono text-mono-sm',
                    viewState === 'empty'
                      ? 'border-primary bg-primary text-on-primary'
                      : 'border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface'
                  )}
                >
                  EMPTY
                </button>
              </div>
            </div>
          </section>

          {viewState === 'empty' ? (
            <section
              aria-label="No analytics data"
              className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-6 flex flex-col items-center text-center gap-2"
            >
              <MaterialIcon
                name="query_stats"
                size={24}
                className="text-on-surface-variant"
              />
              <span className="font-label text-label-lg text-on-surface">
                No Verified Telemetry
              </span>
              <p className="font-body text-body-sm text-on-surface-variant">
                Stale zones remain UNKNOWN until verified.
              </p>
              <button
                type="button"
                onClick={() => setViewState('live')}
                className="mt-1 px-3 min-h-8 rounded bg-primary text-on-primary font-label text-label-sm"
              >
                Restore Live Demo
              </button>
            </section>
          ) : (
            <div className="flex flex-col gap-4">
              <section
                aria-label="Analytics KPIs"
                className="grid grid-cols-2 gap-2.5"
              >
                <AdminKpiCard
                  label="Avg Occupancy (Demo)"
                  value={displayOcc}
                  sublabel={preset.mobileDelta}
                  sublabelTone="available"
                  compact
                />
                <AdminKpiCard
                  label="Peak Window (Demo)"
                  value="18–20h"
                  sublabel={preset.peakLoad.replace(' PEAK LOAD', ' LOAD')}
                  compact
                />
                <AdminKpiCard
                  label="Fresh Data (Demo)"
                  value={preset.freshShare}
                  sublabel="14 UNKNOWN"
                  valueTone="available"
                  compact
                />
                <AdminKpiCard
                  label="Reports (Demo)"
                  value={preset.citizenReports}
                  sublabel="81% VERIFIED"
                  compact
                />
              </section>

              <AdminCharts
                range={range}
                category={category}
                variant="mobile"
              />
            </div>
          )}
        </>
      )}
    </AdminLayout>
  );
}
