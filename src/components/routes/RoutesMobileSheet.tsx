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
  navActive: boolean;
  onToggleNavigation: () => void;
  onOpenExternalMaps: (zone: ParkingZone) => void;
}

export function RoutesMobileSheet({
  zone,
  routeOptions,
  selectedRoute,
  onSelectRoute,
  navActive,
  onToggleNavigation,
  onOpenExternalMaps,
}: RoutesMobileSheetProps) {
  const [expanded, setExpanded] = useState(false);
  const styles = getSavedStatusStyles(zone.status);
  const confidenceText =
    zone.savedConfidence !== null ? `${zone.savedConfidence}% CONF` : 'UNVERIFIED';

  return (
    <section
      aria-label="Route options and selected destination"
      className="bg-surface-container-lowest dark:bg-surface-container-low border-t border-outline-variant z-30 shrink-0 flex flex-col"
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

      {/* Route Alternatives Quick Pills — natural widths fit cleanly inside 390px without truncation or overflow */}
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
                  'flex-1 min-w-0 px-gutter-sm py-1 rounded-sm font-mono text-[11px] leading-[14px] tracking-normal tabular-nums text-center whitespace-nowrap transition-colors duration-state-change',
                  routeOptions.length <= 3 && 'flex-auto',
                  selected
                    ? 'bg-primary text-on-primary border border-primary'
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
                  'text-left rounded border p-gutter-sm transition-colors duration-state-change',
                  selected
                    ? 'border-primary bg-surface-container-low dark:bg-surface-container-high'
                    : 'border-outline-variant bg-surface-container-lowest dark:bg-surface-container'
                )}
              >
                <div className="flex items-center justify-between gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface truncate">
                    {r.shortTitle} · Via {r.shortVia}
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

      {/* Destination Summary + Primary CTA */}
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
            onClick={onToggleNavigation}
            className="flex-1 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container dark:hover:text-on-primary-container font-label text-label-lg transition-colors duration-state-change active:scale-[0.98]"
          >
            <MaterialIcon name="navigation" size={18} />
            <span>
              {navActive ? 'Navigation Active (Demo)' : 'Start Navigation'}
            </span>
          </button>
          {navActive ? (
            <button
              type="button"
              onClick={() => onOpenExternalMaps(zone)}
              aria-label="Open external Google Maps directions"
              className="px-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-label text-label-sm shrink-0"
            >
              <MaterialIcon name="open_in_new" size={18} />
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
