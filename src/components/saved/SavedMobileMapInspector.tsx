import { MaterialIcon } from '@/components/MaterialIcon';
import type { ParkingZone } from '@/types/parking';
import { cn } from '@/utils/cn';
import { getSavedStatusStyles } from './savedStatusStyles';

interface SavedMobileMapInspectorProps {
  zone: ParkingZone | null;
  onNavigate: (zone: ParkingZone) => void;
  onRemoveBookmark: (zoneId: string) => void;
}

export function SavedMobileMapInspector({
  zone,
  onNavigate,
  onRemoveBookmark,
}: SavedMobileMapInspectorProps) {
  if (!zone) {
    return (
      <div className="bg-surface-container-lowest dark:bg-surface-container-low border-t border-outline-variant px-gutter-lg py-gutter-md shrink-0">
        <span className="font-body text-body-sm text-on-surface-variant">
          No saved locations to display on map.
        </span>
      </div>
    );
  }

  const styles = getSavedStatusStyles(zone.status);
  const distanceText = `${zone.distanceMeters} m · ${zone.walkMinutes} min`;

  return (
    <div className="bg-surface-container-lowest dark:bg-surface-container-low border-t border-outline-variant px-gutter-lg py-gutter-md shrink-0">
      <div className="flex items-start justify-between gap-gutter-sm mb-gutter-xs">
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
                zone.legallyVerified ? 'text-primary' : 'text-unknown'
              )}
            >
              {zone.legalAuthority}
            </span>
          </div>
          <h2 className="font-headline text-headline-md text-on-surface truncate">
            {zone.title}
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant truncate">
            {distanceText} · {zone.savedLastVerified}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onRemoveBookmark(zone.id)}
          aria-label={`Remove ${zone.title} bookmark`}
          className="w-9 h-9 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-primary flex items-center justify-center shrink-0 transition-colors duration-state-change"
        >
          <MaterialIcon name="bookmark" size={18} filled />
        </button>
      </div>

      <button
        type="button"
        onClick={() => onNavigate(zone)}
        className="w-full inline-flex items-center justify-center gap-1 px-gutter-md py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container dark:hover:text-on-primary-container font-label text-label-lg transition-colors duration-state-change active:scale-[0.98]"
      >
        <MaterialIcon name="navigation" size={18} />
        <span>Navigate to Bay</span>
      </button>
    </div>
  );
}
