import dikshabhoomiNagpur from '@/assets/landing/dikshabhoomi_nagpur.jpg';
import { HeritageAmbientBackground } from '@/components/HeritageAmbientBackground';
import { MaterialIcon } from '@/components/MaterialIcon';
import type { NavSectionId, ParkingZone } from '@/types/parking';
import { cn } from '@/utils/cn';
import { buildGoogleMapsDirectionsUrl } from '@/utils/parkingFilters';

interface ZoneInspectorPanelProps {
  selectedZone: ParkingZone | null;
  zones: ParkingZone[];
  totalCatalogCount: number;
  loading: boolean;
  error: string | null;
  activeSection: NavSectionId;
  savedZoneIds: Set<string>;
  onSelectZone: (zoneId: string) => void;
  onToggleSave: (zoneId: string) => void;
  onNavigate: (zone: ParkingZone) => void;
  onReport: (zone: ParkingZone) => void;
  onRefresh: () => void;
}

function getZoneStatusStyles(zone: ParkingZone) {
  if (zone.backendStatus === 'AVAILABLE') {
    return {
      pillClass: 'bg-available-container text-on-available-container',
      countClass: 'text-available',
      rowTag: zone.availableBays !== null ? `${zone.availableBays} OPEN` : 'AVAILABLE',
    };
  }
  if (zone.backendStatus === 'OCCUPIED') {
    return {
      pillClass: 'bg-occupied-container text-on-occupied-container',
      countClass: 'text-occupied',
      rowTag: 'OCCUPIED',
    };
  }
  if (
    zone.backendStatus === 'NOT_ALLOWED' ||
    zone.backendStatus === 'TEMPORARILY_CLAIMED'
  ) {
    return {
      pillClass: 'bg-restricted-container text-on-restricted-container',
      countClass: 'text-restricted',
      rowTag:
        zone.backendStatus === 'NOT_ALLOWED' ? 'NOT ALLOWED' : 'TEMP CLAIMED',
    };
  }
  return {
    pillClass: 'bg-unknown-container text-on-unknown-container',
    countClass: 'text-unknown',
    rowTag: 'UNKNOWN',
  };
}

export function ZoneInspectorPanel({
  selectedZone,
  zones,
  totalCatalogCount,
  loading,
  error,
  activeSection,
  savedZoneIds,
  onSelectZone,
  onToggleSave,
  onNavigate,
  onReport,
  onRefresh,
}: ZoneInspectorPanelProps) {
  return (
    <aside
      aria-label="Nagpur parking discovery and zone details"
      className="relative w-[320px] lg:w-[360px] xl:w-[380px] shrink-0 border-l border-aurora-border bg-aurora-panel/90 backdrop-blur-xl flex flex-col min-h-0 z-20 overflow-hidden font-aurora-body"
    >
      <HeritageAmbientBackground
        preset="driver-explore"
        placement="contained"
        scrimMode="panel"
      />
      <div className="relative z-10 flex flex-col min-h-0 flex-1">
      {/* Contextual Selected Zone Detail Drawer */}
      {loading && totalCatalogCount === 0 ? (
        <section
          aria-label="Loading parking locations"
          className="border-b border-aurora-border bg-aurora-panel/70 backdrop-blur-md p-6 flex flex-col gap-gutter-sm"
        >
          <div className="flex items-center gap-2 text-[#006C4F] dark:text-brand-emerald">
            <MaterialIcon name="progress_activity" size={18} className="spin-icon" />
            <span className="font-aurora-mono text-[11px] font-semibold">
              SYNCING NAGPUR INVENTORY
            </span>
          </div>
          <p className="font-aurora-body text-body-sm text-aurora-muted">
            Fetching Nagpur parking locations and verification telemetry from the backend...
          </p>
        </section>
      ) : error ? (
        <section
          role="alert"
          aria-label="Parking service error"
          className="border-b border-aurora-border bg-aurora-panel/70 backdrop-blur-md p-6 flex flex-col gap-gutter-md"
        >
          <div className="flex items-center gap-2 text-restricted">
            <MaterialIcon name="cloud_off" size={18} />
            <span className="font-aurora-mono text-[11px] font-semibold">
              BACKEND UNAVAILABLE
            </span>
          </div>
          <p className="font-aurora-body text-body-sm text-aurora-text">{error}</p>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center justify-center gap-gutter-xs px-4 py-2.5 rounded-full bg-[#006C4F] hover:bg-[#05815F] text-white dark:bg-brand-emerald dark:hover:bg-[#24E3B0] dark:text-[#002B1E] font-aurora-body font-semibold text-[13px] transition-colors duration-state-change shadow-sm"
          >
            <MaterialIcon name="refresh" size={18} />
            <span>Retry Connection</span>
          </button>
        </section>
      ) : !selectedZone ? (
        <section
          aria-label="No verified parking locations"
          className="border-b border-aurora-border bg-aurora-panel/55 backdrop-blur-md p-5 flex flex-col gap-4"
        >
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-aurora-mono text-[11px] font-semibold text-amber-accent">
                <MaterialIcon name="location_off" size={15} />
                <span>
                  {totalCatalogCount === 0 ? 'INVENTORY EMPTY' : 'NO FILTER MATCHES'}
                </span>
              </span>
              <span className="font-aurora-mono text-[11px] font-medium px-2 py-0.5 rounded-full border border-aurora-border bg-aurora-card/85 text-aurora-muted tabular-nums">
                0 OPEN BAYS
              </span>
            </div>

            <h1 className="font-aurora-display font-bold text-[20px] leading-snug text-aurora-text">
              Nagpur Parking Discovery
            </h1>
            <p className="font-aurora-body text-[12.5px] leading-relaxed text-aurora-muted">
              {totalCatalogCount === 0
                ? 'Real-time parking telemetry and verified bay availability across Nagpur Municipal limits.'
                : 'Adjust your vehicle mode or active filter strip to view matching Nagpur locations.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#006C4F] hover:bg-[#05815F] text-white dark:bg-brand-emerald dark:hover:bg-[#24E3B0] dark:text-[#002B1E] font-aurora-body font-semibold text-[13.5px] transition-colors duration-state-change shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus-border"
          >
            <MaterialIcon
              name="refresh"
              size={18}
              className={loading ? 'spin-icon' : undefined}
            />
            <span>Refresh Nagpur Zones</span>
          </button>

          {/* Seamless Deekshabhoomi Heritage Empty State Card */}
          <div className="relative overflow-hidden rounded-2xl aurora-glass-card p-4 flex flex-col gap-2.5">
            <img
              src={dikshabhoomiNagpur}
              alt=""
              loading="lazy"
              decoding="async"
              className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-[50%_38%] opacity-[0.42] contrast-[1.14] saturate-[1.14] dark:opacity-[0.26] dark:contrast-[1.08]"
            />
            <div className="pointer-events-none select-none absolute inset-0 bg-gradient-to-br from-[#FBFDFC]/85 via-[#FBFDFC]/55 to-[#EFF7F1]/45 dark:from-[#101B27]/90 dark:via-[#101B27]/70 dark:to-[#080F17]/90" />

            <div className="relative z-10 flex flex-col gap-2">
              <span className="w-fit inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-amber-accent/35 bg-amber-container/85 dark:bg-brand-amber/15 font-aurora-mono text-[10.5px] font-semibold text-on-amber-container dark:text-brand-amber">
                Nagpur Inventory Empty
              </span>
              <h2 className="font-aurora-display font-bold text-[15.5px] text-aurora-text leading-snug">
                No Verified Parking Locations Available
              </h2>
              <p className="font-aurora-body text-[12px] text-aurora-muted leading-relaxed">
                {totalCatalogCount === 0
                  ? 'No Nagpur parking locations have been published in the backend database yet. Unverified or fabricated placeholders are not displayed.'
                  : 'No parking locations match your current vehicle or filter selection.'}
              </p>
            </div>
          </div>
        </section>
      ) : (
        (() => {
          const selectedStyles = getZoneStatusStyles(selectedZone);
          const isSaved = savedZoneIds.has(selectedZone.id);
          const mapsUrl = buildGoogleMapsDirectionsUrl(selectedZone);
          const confidenceBarWidth = selectedZone.confidencePercent ?? 0;

          return (
            <section
              aria-label="Selected parking zone details"
              className="border-b border-aurora-border bg-aurora-panel/70 backdrop-blur-md p-gutter-lg flex flex-col gap-gutter-md"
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
                    <span
                      className={cn(
                        'font-mono text-mono-sm',
                        selectedZone.legallyVerified ? 'text-primary' : 'text-unknown'
                      )}
                    >
                      {selectedZone.legalAuthority}
                    </span>
                  </div>
                  <h1 className="font-headline text-headline-md text-on-surface">
                    {selectedZone.title}
                  </h1>
                  <p className="font-body text-body-sm text-on-surface-variant truncate">
                    {selectedZone.address}
                  </p>
                </div>

                <div className="flex items-center gap-gutter-xs shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleSave(selectedZone.id)}
                    aria-label={isSaved ? 'Remove from saved locations' : 'Save location'}
                    aria-pressed={isSaved}
                    className={cn(
                      'w-8 h-8 rounded-xl border flex items-center justify-center transition-colors duration-state-change',
                      isSaved
                        ? 'border-violet-accent/60 bg-violet-container text-on-violet-container'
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

              {/* Telemetry Metrics Row (Confidence strictly separate from Availability Status) */}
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
                      {selectedZone.confidencePercent !== null
                        ? `${selectedZone.confidencePercent}%`
                        : 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-on-surface-variant block">
                      Observed
                    </span>
                    <span className="font-mono text-mono-md text-on-surface tabular-nums truncate block">
                      {selectedZone.verifiedAgo}
                    </span>
                  </div>
                </div>

                <div
                  className="w-full h-1 rounded-none bg-surface-container-highest overflow-hidden"
                  role="progressbar"
                  aria-label="Zone observation confidence"
                  aria-valuenow={confidenceBarWidth}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className={cn(
                      'h-full transition-all duration-200',
                      selectedZone.backendStatus === 'AVAILABLE'
                        ? 'bg-available'
                        : selectedZone.backendStatus === 'NOT_ALLOWED' ||
                            selectedZone.backendStatus === 'TEMPORARILY_CLAIMED'
                          ? 'bg-restricted'
                          : 'bg-unknown'
                    )}
                    style={{ width: `${confidenceBarWidth}%` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-gutter-sm font-mono text-mono-sm text-on-surface-variant">
                  <span>{selectedZone.rateLabel}</span>
                  <span>{selectedZone.scheduleLabel}</span>
                </div>
              </div>

              {selectedZone.spaces.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {selectedZone.spaces.map((sp) => (
                    <span
                      key={sp.id}
                      className="font-mono text-mono-sm px-2 py-0.5 rounded-sm border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-high text-on-surface"
                    >
                      {sp.space_code} ({sp.vehicle_type}): {sp.effective_status}
                      {sp.effective_status === 'AVAILABLE' && sp.available_slots !== null
                        ? ` · ${sp.available_slots}/${sp.total_slots}`
                        : ` · 0/${sp.total_slots}`}
                    </span>
                  ))}
                </div>
              ) : null}

              {activeSection === 'routes' ? (
                <div className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-gutter-sm flex flex-col gap-gutter-xs animate-surface-enter">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 font-mono text-mono-sm text-primary">
                      <MaterialIcon name="alt_route" size={14} />
                      NAGPUR APPROACH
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
                  className="flex-1 inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded-full bg-[#006C4F] hover:bg-[#05815F] text-white dark:bg-brand-emerald dark:hover:bg-[#24E3B0] dark:text-[#002B1E] font-aurora-body font-semibold text-[13.5px] transition-colors duration-state-change ease-state-change shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus-border active:scale-[0.98]"
                >
                  <MaterialIcon name="navigation" size={18} />
                  <span>Navigate</span>
                </button>
                <button
                  type="button"
                  onClick={() => onReport(selectedZone)}
                  className="inline-flex items-center justify-center gap-gutter-xs px-4 py-2.5 rounded-full border border-[#9A5F12]/30 dark:border-brand-amber/35 bg-[#FFF0D6]/85 dark:bg-brand-amber/15 text-[#9A5F12] dark:text-brand-amber font-aurora-body font-semibold text-[13.5px] transition-colors duration-state-change hover:bg-[#FFE4BA] dark:hover:bg-brand-amber/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-accent"
                >
                  <MaterialIcon name="flag" size={18} />
                  <span>Report</span>
                </button>
              </div>
            </section>
          );
        })()
      )}

      {/* Nagpur Parking List Header */}
      <div className="px-gutter-lg py-gutter-sm border-b border-aurora-border flex items-center justify-between bg-aurora-panel/80 backdrop-blur-md">
        <h2 className="font-aurora-body font-semibold text-[13px] text-aurora-text">
          {activeSection === 'saved' ? 'Saved Nagpur Zones' : 'Parking Zone List'}
        </h2>
        <div className="flex items-center gap-2">
          <span className="font-aurora-mono text-[10.5px] px-2 py-0.5 rounded-full border border-aurora-border bg-aurora-card/85 text-aurora-muted tabular-nums">
            {zones.length} / {totalCatalogCount} ZONES
          </span>
          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh Nagpur zones"
            title="Refresh Nagpur zones"
            className="p-1.5 rounded-full border border-aurora-border bg-aurora-card/85 text-aurora-muted hover:text-[#006C4F] dark:hover:text-brand-emerald hover:border-border-hover transition-colors duration-state-change"
          >
            <MaterialIcon
              name="refresh"
              size={14}
              className={loading ? 'spin-icon' : undefined}
            />
          </button>
        </div>
      </div>

      {/* Discovery List */}
      <div className="flex-1 overflow-y-auto divide-y divide-aurora-border">
        {zones.length === 0 ? (
          <div className="p-4">
            <div className="rounded-2xl border border-aurora-border bg-aurora-card/75 backdrop-blur-md p-4 flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-accent" />
                <span className="font-aurora-display font-semibold text-[13.5px] text-aurora-text">
                  {loading
                    ? 'Syncing Nagpur Registry'
                    : error
                      ? 'Registry Connection Interrupted'
                      : 'Awaiting Verified Registry'}
                </span>
              </div>
              <p className="font-aurora-body text-[12px] text-aurora-muted leading-relaxed">
                {loading
                  ? 'Loading Nagpur parking locations...'
                  : error
                    ? 'Unable to load Nagpur zones right now.'
                    : totalCatalogCount === 0
                      ? 'No Nagpur parking locations are currently available in the database.'
                      : 'No parking zones match the active vehicle and filter criteria.'}
              </p>
            </div>
          </div>
        ) : (
          zones.map((zone) => {
            const active = selectedZone ? zone.id === selectedZone.id : false;
            const styles = getZoneStatusStyles(zone);

            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => onSelectZone(zone.id)}
                className={cn(
                  'w-full text-left px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-sm transition-colors duration-state-change',
                  active
                    ? 'bg-aurora-card/90 border-l-2 border-[#006C4F] dark:border-brand-emerald'
                    : 'bg-aurora-panel/50 hover:bg-aurora-card/75'
                )}
              >
                <div className="min-w-0">
                  <span className="font-aurora-display font-semibold text-[14px] text-aurora-text block truncate">
                    {zone.title}
                  </span>
                  <span className="font-aurora-body text-[12px] text-aurora-muted block truncate">
                    {zone.locality} · {zone.shortAuthority} · {zone.verifiedAgo}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <span
                    className={cn(
                      'font-aurora-mono text-[10.5px] px-2 py-0.5 rounded-full tabular-nums block',
                      styles.pillClass
                    )}
                  >
                    {styles.rowTag}
                  </span>
                  <span className="font-aurora-mono text-[11px] text-aurora-muted tabular-nums mt-0.5 block">
                    {zone.routeDistanceFromUser}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
      </div>
    </aside>
  );
}
