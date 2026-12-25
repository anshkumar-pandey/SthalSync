import { useState } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
import { getSavedStatusStyles } from '@/components/saved/savedStatusStyles';
import type { DemoRouteOption, ParkingZone } from '@/types/parking';
import { cn } from '@/utils/cn';

interface RoutesMobileSheetProps {
  zone: ParkingZone;
  routeOptions: DemoRouteOption[];
  selectedRoute: DemoRouteOption | null;
  onSelectRoute: (routeId: DemoRouteOption['id']) => void;
  onOpenGoogleMaps: (zone: ParkingZone) => void;
}

export function RoutesMobileSheet({
  zone,
  routeOptions,
  selectedRoute,
  onSelectRoute,
  onOpenGoogleMaps,
}: RoutesMobileSheetProps) {
  const [expanded, setExpanded] = useState(false);
  const styles = getSavedStatusStyles(zone.status);
  const confidenceText =
    zone.savedConfidence !== null ? `${zone.savedConfidence}% CONF` : 'CONF N/A';

  return (
    <section
      aria-label="Route options and selected destination"
      className="bg-aurora-panel/94 backdrop-blur-xl rounded-t-3xl border-t border-aurora-border z-30 shrink-0 flex flex-col shadow-xl font-aurora-body"
    >
      {/* Drag Handle + Expand Toggle */}
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full flex items-center justify-between px-gutter-lg pt-gutter-sm pb-gutter-xs"
      >
        <span className="w-8" />
        <span className="w-10 h-1 rounded-full bg-outline-variant" />
        <span className="inline-flex items-center gap-0.5 text-primary font-mono text-mono-sm">
          <span>{expanded ? 'LESS' : 'MORE'}</span>
          <MaterialIcon
            name={expanded ? 'expand_more' : 'expand_less'}
            size={16}
          />
        </span>
      </button>

      {/* Route Alternatives Quick Pills */}
      {routeOptions.length > 0 ? (
        <div
          className={cn(
            'px-gutter-lg pb-gutter-sm flex items-center gap-gutter-xs',
            routeOptions.length > 3 && 'overflow-x-auto no-scrollbar'
          )}
        >
          {routeOptions.map((r) => {
            const selected = selectedRoute?.id === r.id;
            return (
              <button
                key={r.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onSelectRoute(r.id)}
                className={cn(
                  'flex-1 min-w-0 px-gutter-sm py-1.5 rounded-xl font-mono text-[11px] leading-[14px] tracking-normal tabular-nums text-center whitespace-nowrap transition-colors duration-state-change',
                  routeOptions.length <= 3 && 'flex-auto',
                  selected
                    ? 'bg-info text-on-info border border-info shadow-sm'
                    : 'border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface'
                )}
              >
                {r.shortTitle} · {r.eta}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Expanded Route Details */}
      {expanded ? (
        <div className="px-gutter-lg pb-gutter-sm flex flex-col gap-gutter-xs border-b border-outline-variant max-h-44 overflow-y-auto animate-surface-enter">
          {routeOptions.map((r) => {
            const selected = selectedRoute?.id === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  onSelectRoute(r.id);
                  setExpanded(false);
                }}
                className={cn(
                  'text-left rounded-xl border p-gutter-sm transition-colors duration-state-change',
                  selected
                    ? 'border-info bg-info-container/45 dark:bg-surface-container-high'
                    : 'border-outline-variant bg-surface-container-lowest dark:bg-surface-container'
                )}
              >
                <div className="flex items-center justify-between gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface truncate">
                    {r.shortTitle} · {r.shortVia}
                  </span>
                  <span className="font-mono text-mono-sm text-primary tabular-nums shrink-0">
                    {r.eta} ({r.distance})
                  </span>
                </div>
                <span className="font-mono text-mono-sm text-on-surface-variant block truncate">
                  {r.shortNote}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Destination Summary + Primary CTAs */}
      <div className="px-gutter-lg pb-gutter-md flex flex-col gap-gutter-sm">
        <div className="flex items-start justify-between gap-gutter-sm">
          <div className="min-w-0">
            <div className="flex items-center gap-gutter-xs mb-0.5 flex-wrap">
              <span
                className={cn(
                  'font-mono text-mono-sm px-1.5 py-0.5 rounded-sm tabular-nums',
                  styles.badge
                )}
              >
                {zone.savedStatusLabel}
              </span>
              <span
                className={cn(
                  'font-mono text-mono-sm',
                  zone.status === 'unknown' ? 'text-unknown' : 'text-primary'
                )}
              >
                {zone.legalAuthority}
              </span>
            </div>
            <h1 className="font-headline text-headline-md text-on-surface truncate">
              {zone.title}
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant truncate">
              {zone.locality} · {zone.savedLastVerified} · {confidenceText}
            </p>
          </div>
          <div className="text-right shrink-0">
            <span className="font-mono text-mono-lg text-primary tabular-nums block">
              {selectedRoute?.eta ?? '--'}
            </span>
            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
              {selectedRoute?.distance ?? zone.routeDistanceFromUser}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-gutter-xs">
          <button
            type="button"
            onClick={() => onOpenGoogleMaps(zone)}
            className="flex-1 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded-full bg-[#006C4F] hover:bg-[#05815F] text-white dark:bg-brand-emerald dark:hover:bg-[#24E3B0] dark:text-[#002B1E] font-aurora-body font-semibold text-[13.5px] shadow-sm transition-colors duration-state-change active:scale-[0.98]"
          >
            <MaterialIcon name="navigation" size={18} />
            <span>Get Directions</span>
            <MaterialIcon name="open_in_new" size={14} />
          </button>
        </div>
      </div>
    </section>
  );
}
