import { MaterialIcon } from '@/components/MaterialIcon';
import type { ParkingZone } from '@/types/parking';
import { cn } from '@/utils/cn';
import { getSavedStatusStyles } from './savedStatusStyles';

interface SavedDesktopInspectorProps {
  zone: ParkingZone | null;
  onNavigate: (zone: ParkingZone) => void;
  onRemoveBookmark: (zoneId: string) => void;
}

export function SavedDesktopInspector({
  zone,
  onNavigate,
  onRemoveBookmark,
}: SavedDesktopInspectorProps) {
  if (!zone) {
    return (
      <div className="bg-surface-container-lowest dark:bg-surface-container-low p-gutter-xl shrink-0">
        <div className="flex items-center justify-between py-gutter-sm text-on-surface-variant">
          <span className="font-body text-body-md">
            Select a saved parking location to inspect live verification details and route guidance.
          </span>
        </div>
      </div>
    );
  }

  const styles = getSavedStatusStyles(zone.status);
  const distanceText = `${zone.distanceMeters} m · ${zone.walkMinutes} min`;

  return (
    <section
      aria-label="Selected saved location inspector"
      className="bg-aurora-panel/92 backdrop-blur-xl p-gutter-xl shrink-0 border-t border-aurora-border font-aurora-body"
    >
      <div className="flex items-start justify-between gap-gutter-lg mb-gutter-md">
        <div>
          <div className="flex items-center gap-gutter-xs mb-1">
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
            {zone.address}
          </p>
        </div>

        <div className="text-right shrink-0">
          <span className="font-mono text-mono-lg text-on-surface tabular-nums block">
            {zone.savedCapacityDisplay}
          </span>
          <span className="font-mono text-mono-sm text-on-surface-variant">
            {zone.savedRateLabel}
          </span>
        </div>
      </div>

      {zone.savedWarning ? (
        <div className="mb-gutter-md rounded border border-unknown bg-unknown-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
          <MaterialIcon
            name="warning"
            size={18}
            className="text-on-unknown-container shrink-0 mt-0.5"
          />
          <p className="font-body text-body-sm text-on-unknown-container">
            {zone.savedWarning}
          </p>
        </div>
      ) : null}

      <div className="grid grid-cols-3 gap-gutter-md py-gutter-sm px-gutter-md rounded-xl border border-card-border bg-surface-container-low/85 dark:bg-surface-container/85 mb-gutter-md">
        <div>
          <span className="font-mono text-mono-sm text-on-surface-variant block">
            DISTANCE
          </span>
          <span className="font-mono text-mono-md text-on-surface tabular-nums">
            {distanceText}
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
                aria-label="Verification confidence"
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
          onClick={() => onNavigate(zone)}
          className="flex-1 inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-2.5 rounded-full bg-[#006C4F] hover:bg-[#05815F] text-white dark:bg-brand-emerald dark:hover:bg-[#24E3B0] dark:text-[#002B1E] font-aurora-body font-semibold text-[13.5px] shadow-sm transition-colors duration-state-change active:scale-[0.98]"
        >
          <MaterialIcon name="navigation" size={18} />
          <span>Navigate to Bay</span>
        </button>
        <button
          type="button"
          onClick={() => onRemoveBookmark(zone.id)}
          className="inline-flex items-center justify-center gap-gutter-xs px-5 py-2.5 rounded-full border border-[#6D46B2]/35 dark:border-brand-violet/35 bg-[#ECDCFF]/60 dark:bg-brand-violet/15 hover:bg-[#ECDCFF] dark:hover:bg-brand-violet/25 text-[#6D46B2] dark:text-brand-violet font-aurora-body font-semibold text-[13.5px] transition-colors duration-state-change"
        >
          <MaterialIcon name="bookmark_remove" size={18} />
          <span>Remove Bookmark</span>
        </button>
      </div>
    </section>
  );
}
