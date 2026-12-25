import { useState } from 'react';
import bgZeroMileSitabuldi from '@/assets/landing/bg_zero_mile_sitabuldi.jpg';
import { MaterialIcon } from '@/components/MaterialIcon';
import type { NavSectionId, ParkingZone } from '@/types/parking';
import { cn } from '@/utils/cn';

interface MobileBottomSheetProps {
  selectedZone: ParkingZone | null;
  zones: ParkingZone[];
  totalCatalogCount: number;
  loading: boolean;
  error: string | null;
  activeSection: NavSectionId;
  savedZoneIds?: Set<string>;
  onSelectZone: (zoneId: string) => void;
  onToggleSave?: (zoneId: string) => void;
  onNavigate: (zone: ParkingZone) => void;
  onReport: (zone: ParkingZone) => void;
  onRefresh: () => void;
}

function badgeStyleFor(zone: ParkingZone) {
  if (zone.backendStatus === 'AVAILABLE') {
    return {
      pill: 'bg-available-container text-on-available-container',
      count: 'text-available',
      tag: zone.availableBays !== null ? `${zone.availableBays} OPEN` : 'AVAILABLE',
    };
  }
  if (zone.backendStatus === 'OCCUPIED') {
    return {
      pill: 'bg-occupied-container text-on-occupied-container',
      count: 'text-occupied',
      tag: 'OCCUPIED',
    };
  }
  if (
    zone.backendStatus === 'NOT_ALLOWED' ||
    zone.backendStatus === 'TEMPORARILY_CLAIMED'
  ) {
    return {
      pill: 'bg-restricted-container text-on-restricted-container',
      count: 'text-restricted',
      tag:
        zone.backendStatus === 'NOT_ALLOWED' ? 'NOT ALLOWED' : 'TEMP CLAIMED',
    };
  }
  return {
    pill: 'bg-unknown-container text-on-unknown-container',
    count: 'text-unknown',
    tag: 'UNKNOWN',
  };
}

export function MobileBottomSheet({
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
}: MobileBottomSheetProps) {
  const [expanded, setExpanded] = useState(false);

  if (loading && totalCatalogCount === 0) {
    return (
      <section
        aria-label="Loading Nagpur parking zones"
        className="relative overflow-hidden bg-aurora-panel/95 backdrop-blur-xl rounded-t-3xl border-t border-aurora-border z-30 px-gutter-lg py-gutter-md flex items-center gap-2 font-aurora-body shadow-xl"
      >
        <MaterialIcon
          name="progress_activity"
          size={18}
          className="spin-icon text-[#006C4F] dark:text-brand-emerald"
        />
        <span className="font-aurora-body text-body-sm text-aurora-muted">
          Loading Nagpur parking locations...
        </span>
      </section>
    );
  }

  if (error || !selectedZone) {
    return (
      <section
        aria-label="Nagpur parking zone status"
        className="relative overflow-hidden bg-aurora-panel/95 backdrop-blur-xl rounded-t-3xl border-t border-aurora-border z-30 px-gutter-lg pt-3 pb-4 flex flex-col gap-3 shadow-2xl font-aurora-body"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 z-0"
        >
          <img
            src={bgZeroMileSitabuldi}
            alt=""
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover object-bottom opacity-[0.26] dark:opacity-[0.26]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#F5FAF7]/95 via-[#FBFDFC]/85 to-[#FBFDFC]/90 dark:from-[#080F17]/95 dark:via-[#101B27]/90 dark:to-[#101B27]/95" />
        </div>

        <span className="relative z-10 w-10 h-1 rounded-full bg-aurora-border mx-auto block" />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-amber-accent/35 bg-amber-container/85 dark:bg-brand-amber/15 font-aurora-mono text-[10.5px] font-semibold text-on-amber-container dark:text-brand-amber">
            {error
              ? 'Backend Unavailable'
              : totalCatalogCount === 0
                ? 'Nagpur Inventory Empty'
                : 'No Filter Matches'}
          </span>
          <span className="font-aurora-mono text-[11px] font-medium text-aurora-muted tabular-nums">
            0 OPEN BAYS
          </span>
        </div>

        <div className="relative z-10 flex flex-col gap-1">
          <h2 className="font-aurora-display font-bold text-[17px] text-aurora-text leading-snug">
            {error
              ? 'Parking Backend Unavailable'
              : totalCatalogCount === 0
                ? 'No Verified Parking Locations Available'
                : 'No Matching Nagpur Zones'}
          </h2>
          <p className="font-aurora-body text-[12.5px] text-aurora-muted leading-relaxed">
            {error
              ? error
              : totalCatalogCount === 0
                ? 'No verified Nagpur locations are published in the database yet. Unverified placeholders are omitted.'
                : 'Adjust your vehicle mode or filters to view matching Nagpur locations.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="relative z-10 w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#006C4F] hover:bg-[#05815F] text-white dark:bg-brand-emerald dark:hover:bg-[#24E3B0] dark:text-[#002B1E] font-aurora-body font-semibold text-[13px] shadow-sm transition-colors duration-state-change"
        >
          <MaterialIcon name="refresh" size={16} />
          <span>{error ? 'Retry' : 'Refresh Nagpur Zones'}</span>
        </button>
      </section>
    );
  }

  const selectedStyle = badgeStyleFor(selectedZone);
  const isSaved = savedZoneIds?.has(selectedZone.id) ?? false;
  const quickSwitchZone =
    zones.find((z) => z.id !== selectedZone.id) ?? zones[0] ?? selectedZone;
  const quickSwitchStyle = badgeStyleFor(quickSwitchZone);

  return (
    <section
      aria-label="Selected parking zone and nearby list"
      className="relative overflow-hidden bg-aurora-panel/95 backdrop-blur-xl rounded-t-3xl border-t border-aurora-border z-30 flex flex-col transition-all duration-drawer-enter ease-drawer-enter shadow-2xl font-aurora-body"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-0"
      >
        <img
          src={bgZeroMileSitabuldi}
          alt=""
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover object-bottom opacity-[0.22] dark:opacity-[0.22]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#F5FAF7]/95 via-[#FBFDFC]/90 to-[#FBFDFC]/90 dark:from-[#080F17]/95 dark:via-[#101B27]/90 dark:to-[#101B27]/95" />
      </div>

      {/* Drag / Tap Handle */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        aria-label={
          expanded
            ? 'Collapse nearby zones sheet'
            : 'Expand nearby zones sheet'
        }
        className="relative z-10 w-full flex justify-center pt-gutter-sm pb-gutter-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <span className="w-10 h-1 rounded-full bg-aurora-border block" />
      </button>

      {/* Active Zone Detail Card */}
      <div className="relative z-10 px-gutter-lg pb-gutter-md flex flex-col gap-gutter-sm border-b border-aurora-border">
        <div className="flex items-start justify-between gap-gutter-sm">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-gutter-xs mb-0.5">
              <span
                className={cn(
                  'font-mono text-mono-sm px-1.5 py-0.5 rounded-sm',
                  selectedStyle.pill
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
            <h1 className="font-headline text-headline-md text-on-surface truncate">
              {selectedZone.title}
            </h1>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {onToggleSave ? (
              <button
                type="button"
                onClick={() => onToggleSave(selectedZone.id)}
                aria-label={isSaved ? 'Remove from saved locations' : 'Save location'}
                aria-pressed={isSaved}
                className={cn(
                  'w-8 h-8 rounded-xl border flex items-center justify-center transition-colors duration-state-change',
                  isSaved
                    ? 'border-violet-accent/60 bg-violet-container text-on-violet-container'
                    : 'border-aurora-border bg-aurora-card/85 text-aurora-muted hover:text-aurora-text'
                )}
              >
                <MaterialIcon name="bookmark" size={16} filled={isSaved} />
              </button>
            ) : null}
            <span
              className={cn(
                'font-mono text-mono-lg tabular-nums',
                selectedStyle.count
              )}
            >
              {selectedZone.baysDisplay}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between text-on-surface-variant py-gutter-xs gap-2">
          <span className="font-mono text-mono-sm tabular-nums truncate">
            {selectedZone.distanceSummary}
          </span>
          <span className="font-mono text-mono-sm tabular-nums shrink-0">
            {selectedZone.confidencePercent !== null
              ? `${selectedZone.confidencePercent}% CONF`
              : 'CONF N/A'}
          </span>
          <span className="font-mono text-mono-sm tabular-nums truncate">
            {selectedZone.verifiedAgo.toUpperCase()}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 font-aurora-mono text-[10.5px] text-aurora-muted">
          <span className="truncate">{selectedZone.rateLabel}</span>
          <span className="shrink-0">{selectedZone.scheduleLabel}</span>
        </div>

        {selectedZone.spaces.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {selectedZone.spaces.map((sp) => (
              <span
                key={sp.id}
                className="font-aurora-mono text-[10px] px-2 py-0.5 rounded-full border border-aurora-border bg-aurora-card/80 text-aurora-text"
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
          <ol className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container px-gutter-md py-gutter-xs flex flex-col gap-1 list-decimal pl-6 font-body text-body-sm text-on-surface-variant">
            {selectedZone.routeSteps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        ) : null}

        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => onNavigate(selectedZone)}
            className="flex-1 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded-full bg-[#006C4F] hover:bg-[#05815F] text-white dark:bg-brand-emerald dark:hover:bg-[#24E3B0] dark:text-[#002B1E] font-aurora-body font-semibold text-[13.5px] shadow-sm transition-colors duration-state-change active:scale-[0.98]"
          >
            <MaterialIcon name="navigation" size={18} />
            <span>Navigate</span>
          </button>
          <button
            type="button"
            onClick={() => onReport(selectedZone)}
            className="inline-flex items-center justify-center gap-gutter-xs px-4 py-2.5 rounded-full border border-[#9A5F12]/30 dark:border-brand-amber/35 bg-[#FFF0D6]/85 dark:bg-brand-amber/15 text-[#9A5F12] dark:text-brand-amber font-aurora-body font-semibold text-[13.5px] transition-colors duration-state-change"
          >
            <MaterialIcon name="flag" size={18} />
            <span>Report</span>
          </button>
        </div>
      </div>

      {/* Nearby Quick Switch Row or Expanded List */}
      {expanded ? (
        <div className="relative z-10 max-h-48 overflow-y-auto divide-y divide-aurora-border bg-aurora-card/75 backdrop-blur-md">
          {zones.map((zone) => {
            const st = badgeStyleFor(zone);
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => {
                  onSelectZone(zone.id);
                  setExpanded(false);
                }}
                className="w-full text-left px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-sm hover:bg-aurora-card transition-colors duration-state-change"
              >
                <div className="min-w-0">
                  <span className="font-aurora-display font-semibold text-[14px] text-aurora-text block truncate">
                    {zone.title}
                  </span>
                  <span className="font-aurora-body text-[12px] text-aurora-muted block truncate">
                    {zone.locality} · {zone.routeDistanceFromUser}
                  </span>
                </div>
                <span
                  className={cn(
                    'font-aurora-mono text-[10.5px] px-2 py-0.5 rounded-full tabular-nums shrink-0',
                    st.pill
                  )}
                >
                  {st.tag}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="relative z-10 w-full px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-sm bg-aurora-card/70 hover:bg-aurora-card/90 backdrop-blur-md transition-colors duration-state-change"
        >
          <div className="flex items-center gap-gutter-sm min-w-0">
            <MaterialIcon name="expand_less" size={18} className="text-aurora-muted" />
            <span className="font-aurora-display font-semibold text-[13.5px] text-aurora-text truncate">
              {quickSwitchZone.id === selectedZone.id
                ? `${zones.length} Nagpur ${zones.length === 1 ? 'zone' : 'zones'}`
                : quickSwitchZone.title}
            </span>
          </div>
          <span
            className={cn(
              'font-aurora-mono text-[10.5px] px-2 py-0.5 rounded-full tabular-nums shrink-0',
              quickSwitchStyle.pill
            )}
          >
            {quickSwitchStyle.tag}
          </span>
        </button>
      )}
    </section>
  );
}
