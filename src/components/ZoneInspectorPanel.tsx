import { MaterialIcon } from '@/components/MaterialIcon';
import type { NavSectionId, ParkingZone } from '@/types/parking';
import { cn } from '@/utils/cn';
import { buildGoogleMapsDirectionsUrl } from '@/utils/parkingFilters';

interface ZoneInspectorPanelProps {
  selectedZone: ParkingZone;
  zones: ParkingZone[];
  activeSection: NavSectionId;
  savedZoneIds: Set<string>;
  onSelectZone: (zoneId: string) => void;
  onToggleSave: (zoneId: string) => void;
  onNavigate: (zone: ParkingZone) => void;
  onReport: (zone: ParkingZone) => void;
}

function getZoneStatusStyles(zone: ParkingZone) {
  if (zone.status === 'available') {
    return {
      pillClass: 'bg-available-container text-on-available-container',
      countClass: 'text-available',
      rowTag: `${zone.availableBays} OPEN`,
    };
  }
  if (zone.status === 'unknown') {
    return {
      pillClass: 'bg-unknown-container text-on-unknown-container',
      countClass: 'text-unknown',
      rowTag: 'UNKNOWN',
    };
  }
  return {
    pillClass: 'bg-occupied-container text-on-occupied-container',
    countClass: 'text-occupied',
    rowTag: 'FULL',
  };
}

export function ZoneInspectorPanel({
  selectedZone,
  zones,
  activeSection,
  savedZoneIds,
  onSelectZone,
  onToggleSave,
  onNavigate,
  onReport,
}: ZoneInspectorPanelProps) {
  const selectedStyles = getZoneStatusStyles(selectedZone);
  const isSaved = savedZoneIds.has(selectedZone.id);
  const mapsUrl = buildGoogleMapsDirectionsUrl(selectedZone);

  return (
    <aside
      aria-label="Parking discovery and zone details"
      className="w-[400px] shrink-0 border-l border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low flex flex-col min-h-0 z-20"
    >
      {/* Contextual Selected Zone Detail Drawer */}
      <section
        aria-label="Selected parking zone details"
        className="border-b border-outline-variant bg-surface-container-low dark:bg-surface-container p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div className="flex items-start justify-between gap-gutter-sm">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-gutter-xs mb-1">
              <span
                className={cn(
                  'font-mono text-mono-sm px-1.5 py-0.5 rounded-sm',
                  selectedStyles.pillClass
                )}
              >
                {selectedZone.badgeLabel}
              </span>
              <span className="font-mono text-mono-sm text-primary">
                {selectedZone.legalAuthority}
              </span>
            </div>
            <h1 className="font-headline text-headline-md text-on-surface">
              {selectedZone.title}
            </h1>
          </div>

          <div className="flex items-center gap-gutter-xs shrink-0">
            <button
              type="button"
              onClick={() => onToggleSave(selectedZone.id)}
              aria-label={isSaved ? 'Remove from saved bays' : 'Save bay'}
              aria-pressed={isSaved}
              className={cn(
                'w-8 h-8 rounded border flex items-center justify-center transition-colors duration-state-change',
                isSaved
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-outline-variant bg-surface-container-lowest dark:bg-surface-container-high text-on-surface-variant hover:text-on-surface'
              )}
            >
              <MaterialIcon name="bookmark" size={17} filled={isSaved} />
            </button>
            <span
              className={cn(
                'font-mono text-mono-lg tabular-nums',
                selectedStyles.countClass
              )}
            >
              {selectedZone.baysDisplay}
            </span>
          </div>
        </div>

        {/* Telemetry Metrics Row */}
        <div className="flex flex-col gap-gutter-sm py-gutter-sm border-y border-outline-variant">
          <div className="grid grid-cols-3 gap-gutter-sm">
            <div>
              <span className="font-label text-label-sm text-on-surface-variant block">
                Distance
              </span>
              <span className="font-mono text-mono-md text-on-surface tabular-nums">
                {selectedZone.distanceSummary}
              </span>
            </div>
            <div>
              <span className="font-label text-label-sm text-on-surface-variant block">
                Confidence
              </span>
              <span className="font-mono text-mono-md text-on-surface tabular-nums">
                {selectedZone.confidencePercent}%
              </span>
            </div>
            <div>
              <span className="font-label text-label-sm text-on-surface-variant block">
                Verified
              </span>
              <span className="font-mono text-mono-md text-on-surface tabular-nums">
                {selectedZone.verifiedAgo}
              </span>
            </div>
          </div>

          <div
            className="w-full h-1 rounded-none bg-surface-container-highest overflow-hidden"
            role="progressbar"
            aria-label="Zone telemetry confidence"
            aria-valuenow={selectedZone.confidencePercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={cn(
                'h-full transition-all duration-200',
                selectedZone.status === 'unknown' ? 'bg-unknown' : 'bg-available'
              )}
              style={{ width: `${selectedZone.confidencePercent}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-gutter-sm font-mono text-mono-sm text-on-surface-variant">
            <span>{selectedZone.rateLabel}</span>
            <span>{selectedZone.scheduleLabel}</span>
          </div>
        </div>

        {activeSection === 'routes' ? (
          <div className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-gutter-sm flex flex-col gap-gutter-xs animate-surface-enter">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 font-mono text-mono-sm text-primary">
                <MaterialIcon name="alt_route" size={14} />
                ACTIVE APPROACH CORRIDOR
              </span>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-mono-sm text-primary hover:underline"
              >
                Google Maps
                <MaterialIcon name="open_in_new" size={13} />
              </a>
            </div>
            <ol className="flex flex-col gap-1 pl-4 list-decimal font-body text-body-sm text-on-surface-variant">
              {selectedZone.routeSteps.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>
          </div>
        ) : (
          <p className="font-body text-body-sm text-on-surface-variant text-pretty">
            {selectedZone.note}
          </p>
        )}

        {/* Primary Actions */}
        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => onNavigate(selectedZone)}
            className="flex-1 inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary active:scale-[0.98]"
          >
            <MaterialIcon name="navigation" size={18} />
            <span>Navigate to Bay</span>
          </button>
          <button
            type="button"
            onClick={() => onReport(selectedZone)}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-high text-on-surface font-label text-label-lg transition-colors duration-state-change hover:bg-surface-container dark:hover:bg-surface-container-highest focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <MaterialIcon name="flag" size={18} />
            <span>Report</span>
          </button>
        </div>
      </section>

      {/* Nearby Parking List Header */}
      <div className="px-gutter-lg py-gutter-sm border-b border-outline-variant flex items-center justify-between bg-surface-container-lowest dark:bg-surface-container-low">
        <h2 className="font-label text-label-lg text-on-surface">
          {activeSection === 'saved' ? 'Saved Zones' : 'Nearby Zones'}
        </h2>
        <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
          {zones.length} WITHIN 800 M
        </span>
      </div>

      {/* Nearby Parking Discovery List */}
      <div className="flex-1 overflow-y-auto divide-y divide-outline-variant">
        {zones.length === 0 ? (
          <div className="p-gutter-lg font-body text-body-sm text-on-surface-variant">
            No parking zones match the active vehicle and filter criteria.
          </div>
        ) : (
          zones.map((zone) => {
            const active = zone.id === selectedZone.id;
            const styles = getZoneStatusStyles(zone);

            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => onSelectZone(zone.id)}
                className={cn(
                  'w-full text-left px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-sm transition-colors duration-state-change',
                  active
                    ? 'bg-surface-container-low dark:bg-surface-container border-l-2 border-primary'
                    : 'bg-surface-container-lowest dark:bg-surface-container-low hover:bg-surface-container-low dark:hover:bg-surface-container'
                )}
              >
                <div className="min-w-0">
                  <span className="font-title text-title-md text-on-surface block truncate">
                    {zone.title}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant block truncate">
                    {zone.shortAuthority} · {zone.verifiedAgo}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <span
                    className={cn(
                      'font-mono text-mono-sm px-1.5 py-0.5 rounded-sm tabular-nums block',
                      styles.pillClass
                    )}
                  >
                    {styles.rowTag}
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums mt-0.5 block">
                    {zone.distanceMeters} m
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
