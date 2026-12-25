import { MaterialIcon } from '@/components/MaterialIcon';
import { getSavedStatusStyles } from '@/components/saved/savedStatusStyles';
import type { DemoRouteOption, LatLngTuple, ParkingZone } from '@/types/parking';
import { cn } from '@/utils/cn';

interface RoutesDesktopInspectorProps {
  zone: ParkingZone;
  activeRoute: DemoRouteOption | null;
  originCoords: LatLngTuple | null;
  onOpenGoogleMaps: (zone: ParkingZone) => void;
  onViewParkingDetails: (zoneId: string) => void;
}

export function RoutesDesktopInspector({
  zone,
  activeRoute,
  originCoords,
  onOpenGoogleMaps,
  onViewParkingDetails,
}: RoutesDesktopInspectorProps) {
  const styles = getSavedStatusStyles(zone.status);
  const etaSummary = activeRoute
    ? `${activeRoute.eta} · ${activeRoute.distance}`
    : `-- · ${zone.routeDistanceFromUser}`;

  return (
    <div className="bg-aurora-panel/92 backdrop-blur-xl px-gutter-xl py-gutter-lg shrink-0 border-t border-aurora-border font-aurora-body">
      <div className="flex items-start justify-between gap-gutter-lg mb-gutter-md">
        <div>
          <div className="flex items-center gap-gutter-xs mb-1 flex-wrap">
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
                zone.legallyVerified ? 'text-primary' : 'text-unknown'
              )}
            >
              {zone.legalAuthority}
            </span>
          </div>
          <h2 className="font-headline text-headline-lg text-on-surface">
            {zone.title}
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            {zone.locality}, Nagpur · {zone.address} ({zone.coordinates[0].toFixed(4)}° N,{' '}
            {zone.coordinates[1].toFixed(4)}° E)
          </p>
        </div>

        <div className="text-right shrink-0">
          <span className="font-mono text-mono-lg text-on-surface tabular-nums block">
            {zone.savedCapacityDisplay}
          </span>
          <span className="font-mono text-mono-sm text-on-surface-variant">
            {originCoords ? 'FROM GPS' : 'FROM ZERO MILE'}
          </span>
        </div>
      </div>

      {zone.routeWarning ? (
        <div className="mb-gutter-md rounded border border-unknown bg-unknown-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
          <MaterialIcon
            name="warning"
            size={18}
            className="text-on-unknown-container shrink-0 mt-0.5"
          />
          <p className="font-body text-body-sm text-on-unknown-container">
            {zone.routeWarning}
          </p>
        </div>
      ) : null}

      <div className="grid grid-cols-3 gap-gutter-md py-gutter-sm px-gutter-md rounded-xl border border-card-border bg-surface-container-low/85 dark:bg-surface-container/85 mb-gutter-md">
        <div>
          <span className="font-mono text-mono-sm text-info block">
            EST. APPROACH
          </span>
          <span className="font-mono text-mono-md text-on-surface tabular-nums">
            {etaSummary}
          </span>
        </div>
        <div>
          <span className="font-mono text-mono-sm text-on-surface-variant block">
            LAST OBSERVED
          </span>
          <span className="font-mono text-mono-md text-on-surface tabular-nums">
            {zone.savedLastVerified}
          </span>
        </div>
        <div>
          <span className="font-mono text-mono-sm text-on-surface-variant block">
            CONFIDENCE
          </span>
          {zone.savedConfidence !== null ? (
            <div className="flex items-center gap-gutter-sm mt-0.5">
              <div
                role="progressbar"
                aria-label="Destination confidence"
                aria-valuenow={zone.savedConfidence}
                aria-valuemin={0}
                aria-valuemax={100}
                className="flex-1 h-1.5 rounded-sm bg-surface-container-highest overflow-hidden"
              >
                <div
                  className="h-full bg-primary transition-all duration-200"
                  style={{ width: `${zone.savedConfidence}%` }}
                />
              </div>
              <span className="font-mono text-mono-md text-primary tabular-nums">
                {zone.savedConfidence}%
              </span>
            </div>
          ) : (
            <span className="font-mono text-mono-md text-unknown">
              N/A
            </span>
          )}
        </div>
      </div>

      <p className="font-mono text-mono-sm text-on-surface-variant mb-gutter-sm">
        NOTE: Observed parking availability is an estimate only and is not guaranteed upon arrival.
      </p>

      <div className="flex items-center gap-gutter-sm flex-wrap">
        <button
          type="button"
          onClick={() => onOpenGoogleMaps(zone)}
          className="flex-1 inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-2.5 rounded-full bg-[#006C4F] hover:bg-[#05815F] text-white dark:bg-brand-emerald dark:hover:bg-[#24E3B0] dark:text-[#002B1E] font-aurora-body font-semibold text-[13.5px] shadow-sm transition-colors duration-state-change active:scale-[0.98]"
        >
          <MaterialIcon name="navigation" size={18} />
          <span>Get Directions</span>
          <MaterialIcon name="open_in_new" size={15} />
        </button>
        <button
          type="button"
          onClick={() => onViewParkingDetails(zone.id)}
          className="inline-flex items-center justify-center gap-gutter-xs px-5 py-2.5 rounded-full border border-aurora-border bg-aurora-panel/85 hover:border-[#1F6FB8]/50 dark:hover:border-brand-blue/50 text-aurora-text font-aurora-body font-semibold text-[13.5px] transition-colors duration-state-change"
        >
          <MaterialIcon name="info" size={18} className="text-[#1F6FB8] dark:text-brand-blue" />
          <span>Zone Details</span>
        </button>
      </div>
    </div>
  );
}
