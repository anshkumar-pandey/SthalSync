import { MaterialIcon } from '@/components/MaterialIcon';
import { getSavedStatusStyles } from '@/components/saved/savedStatusStyles';
import type { DemoRouteOption, ParkingZone } from '@/types/parking';
import { cn } from '@/utils/cn';

interface RoutesDesktopInspectorProps {
  zone: ParkingZone;
  activeRoute: DemoRouteOption | null;
  navActive: boolean;
  onToggleNavigation: () => void;
  onViewParkingDetails: (zoneId: string) => void;
}

export function RoutesDesktopInspector({
  zone,
  activeRoute,
  navActive,
  onToggleNavigation,
  onViewParkingDetails,
}: RoutesDesktopInspectorProps) {
  const styles = getSavedStatusStyles(zone.status);
  const etaSummary = activeRoute
    ? `${activeRoute.eta} · ${activeRoute.distance}`
    : `-- · ${zone.routeDistanceFromUser}`;

  return (
    <div className="bg-surface-container-lowest dark:bg-surface-container-low px-gutter-xl py-gutter-lg shrink-0">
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
            {zone.locality} · {zone.address}
          </p>
        </div>

        <div className="text-right shrink-0">
          <span className="font-mono text-mono-lg text-on-surface tabular-nums block">
            {zone.savedCapacityDisplay}
          </span>
          <span className="font-mono text-mono-sm text-on-surface-variant">
            {zone.routeDistanceFromUser} AWAY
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

      <div className="grid grid-cols-3 gap-gutter-md py-gutter-sm px-gutter-md rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container mb-gutter-md">
        <div>
          <span className="font-mono text-mono-sm text-on-surface-variant block">
            EST. APPROACH
          </span>
          <span className="font-mono text-mono-md text-on-surface tabular-nums">
            {etaSummary}
          </span>
        </div>
        <div>
          <span className="font-mono text-mono-sm text-on-surface-variant block">
            LAST VERIFIED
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
              UNVERIFIED
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-gutter-sm">
        <button
          type="button"
          onClick={onToggleNavigation}
          className="flex-1 inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container dark:hover:text-on-primary-container font-label text-label-lg transition-colors duration-state-change active:scale-[0.98]"
        >
          <MaterialIcon name="navigation" size={18} />
          <span>{navActive ? 'Navigation Active (Demo)' : 'Start Navigation'}</span>
        </button>
        <button
          type="button"
          onClick={() => onViewParkingDetails(zone.id)}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container hover:bg-surface-container-low dark:hover:bg-surface-container-high text-on-surface font-label text-label-lg transition-colors duration-state-change"
        >
          <MaterialIcon name="info" size={18} />
          <span>View Parking Details</span>
        </button>
      </div>
    </div>
  );
}
