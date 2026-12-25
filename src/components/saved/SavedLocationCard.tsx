import { MaterialIcon } from '@/components/MaterialIcon';
import type { ParkingZone } from '@/types/parking';
import { cn } from '@/utils/cn';
import { getSavedStatusStyles } from './savedStatusStyles';

interface SavedLocationCardProps {
  zone: ParkingZone;
  selected: boolean;
  variant: 'desktop' | 'mobile';
  onSelect: (zoneId: string) => void;
  onRemoveBookmark: (zoneId: string) => void;
  onNavigate?: (zone: ParkingZone) => void;
  onFocusMap?: (zoneId: string) => void;
}

export function SavedLocationCard({
  zone,
  selected,
  variant,
  onSelect,
  onRemoveBookmark,
  onNavigate,
  onFocusMap,
}: SavedLocationCardProps) {
  const styles = getSavedStatusStyles(zone.status);
  const isMobile = variant === 'mobile';
  const distanceText = `${zone.distanceMeters} m · ${zone.walkMinutes} min`;

  return (
    <article
      data-zone-id={zone.id}
      onClick={() => onSelect(zone.id)}
      className={cn(
        'relative z-10 rounded-2xl border aurora-glass-card p-gutter-md transition-all duration-state-change cursor-pointer',
        isMobile && 'flex flex-col gap-gutter-xs',
        selected
          ? 'border-[#6D46B2] dark:border-brand-violet ring-1 ring-[#6D46B2]/35 dark:ring-brand-violet/35 shadow-md'
          : 'border-aurora-border hover:border-border-hover'
      )}
    >
      <div
        className={cn(
          'flex items-start justify-between gap-gutter-sm',
          !isMobile && 'mb-gutter-xs'
        )}
      >
        <div className="min-w-0">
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

          <h2 className="font-title text-title-md text-on-surface font-bold truncate">
            {zone.title}
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant truncate">
            {zone.locality} · {isMobile ? zone.mobileAddress : zone.address}
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemoveBookmark(zone.id);
          }}
          aria-label={`Remove ${zone.title} from saved locations`}
          title="Remove bookmark"
          className="shrink-0 w-8 h-8 rounded-lg border border-violet-accent/30 bg-violet-container/60 dark:bg-violet-container/40 hover:border-violet-accent text-violet-accent flex items-center justify-center transition-colors duration-state-change"
        >
          <MaterialIcon name="bookmark" size={18} filled />
        </button>
      </div>

      {isMobile && zone.mobileWarning ? (
        <div className="rounded border border-unknown bg-unknown-container px-gutter-sm py-1 flex items-center gap-1.5">
          <MaterialIcon
            name="warning"
            size={15}
            className="text-on-unknown-container shrink-0"
          />
          <span className="font-body text-body-sm text-on-unknown-container">
            {zone.mobileWarning}
          </span>
        </div>
      ) : null}

      <div
        className={cn(
          'flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-outline-variant text-on-surface-variant',
          !isMobile && 'mt-gutter-xs'
        )}
      >
        {isMobile ? (
          <>
            <span className="font-mono text-mono-sm tabular-nums text-on-surface">
              {distanceText}
            </span>
            <span className="font-mono text-mono-sm tabular-nums">
              {zone.savedLastVerified}
            </span>
            {zone.savedConfidence !== null ? (
              <span className="font-mono text-mono-sm tabular-nums text-primary">
                {zone.savedConfidence}% CONF
              </span>
            ) : (
              <span className="font-mono text-mono-sm text-unknown">
                UNVERIFIED
              </span>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center gap-gutter-md flex-wrap">
              <span className="font-mono text-mono-sm tabular-nums text-on-surface">
                {distanceText}
              </span>
              <span className="font-mono text-mono-sm tabular-nums">
                {zone.savedLastVerified}
              </span>
            </div>
            {zone.savedConfidence !== null ? (
              <span className="font-mono text-mono-sm tabular-nums text-primary">
                {zone.savedConfidence}% CONFIDENCE
              </span>
            ) : (
              <span className="font-mono text-mono-sm text-unknown">
                NO CONFIDENCE
              </span>
            )}
          </>
        )}
      </div>

      {isMobile ? (
        <div className="flex items-center gap-gutter-xs pt-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate?.(zone);
            }}
            className="flex-1 inline-flex items-center justify-center gap-1 px-gutter-md py-1.5 rounded bg-primary text-on-primary hover:bg-primary-container dark:hover:text-on-primary-container font-label text-label-sm transition-colors duration-state-change active:scale-[0.98]"
          >
            <MaterialIcon name="navigation" size={16} />
            <span>Navigate</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onFocusMap?.(zone.id);
            }}
            className="inline-flex items-center justify-center gap-1 px-gutter-md py-1.5 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface hover:bg-surface-container dark:hover:bg-surface-container-high font-label text-label-sm transition-colors duration-state-change"
          >
            <MaterialIcon name="map" size={16} />
            <span>On Map</span>
          </button>
        </div>
      ) : null}
    </article>
  );
}
