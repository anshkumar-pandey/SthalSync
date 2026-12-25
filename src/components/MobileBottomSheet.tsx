import { useState } from 'react';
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
  onSelectZone: (zoneId: string) => void;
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
  onSelectZone,
  onNavigate,
  onReport,
  onRefresh,
}: MobileBottomSheetProps) {
  const [expanded, setExpanded] = useState(false);

  if (loading && totalCatalogCount === 0) {
    return (
      <section
        aria-label="Loading Nagpur parking zones"
        className="bg-surface-container-lowest dark:bg-surface-container-low border-t border-outline-variant z-30 px-gutter-lg py-gutter-md flex items-center gap-2"
      >
        <MaterialIcon name="progress_activity" size={18} className="spin-icon text-primary" />
        <span className="font-body text-body-sm text-on-surface-variant">
          Loading Nagpur parking locations...
        </span>
      </section>
    );
  }

  if (error || !selectedZone) {
    return (
      <section
        aria-label="Nagpur parking zone status"
        className="bg-surface-container-lowest dark:bg-surface-container-low border-t border-outline-variant z-30 px-gutter-lg py-gutter-md flex flex-col gap-gutter-sm"
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="font-title text-title-md text-on-surface">
            {error
              ? 'Parking backend unavailable'
              : totalCatalogCount === 0
                ? 'No verified Nagpur parking locations'
                : 'No matching zones'}
          </span>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded border border-outline-variant bg-surface-container-low text-on-surface font-mono text-mono-sm"
          >
            <MaterialIcon name="refresh" size={14} />
            <span>Retry</span>
          </button>
        </div>
        <p className="font-body text-body-sm text-on-surface-variant">
          {error
            ? error
            : totalCatalogCount === 0
              ? 'No verified Nagpur locations are published in the database yet.'
              : 'Adjust your vehicle mode or filters to view matching Nagpur locations.'}
        </p>
      </section>
    );
  }

  const selectedStyle = badgeStyleFor(selectedZone);
  const quickSwitchZone =
    zones.find((z) => z.id !== selectedZone.id) ?? zones[0] ?? selectedZone;
  const quickSwitchStyle = badgeStyleFor(quickSwitchZone);

  return (
    <section
      aria-label="Selected parking zone and nearby list"
      className="bg-aurora-panel/94 backdrop-blur-xl rounded-t-3xl border-t border-aurora-border z-30 flex flex-col transition-all duration-drawer-enter ease-drawer-enter shadow-xl font-aurora-body"
    >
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
        className="w-full flex justify-center pt-gutter-sm pb-gutter-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <span className="w-10 h-1 rounded-full bg-outline-variant block" />
      </button>

      {/* Active Zone Detail Card */}
      <div className="px-gutter-lg pb-gutter-md flex flex-col gap-gutter-sm border-b border-outline-variant">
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
          <span
            className={cn(
              'font-mono text-mono-lg tabular-nums shrink-0',
              selectedStyle.count
            )}
          >
            {selectedZone.baysDisplay}
          </span>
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
        <div className="max-h-48 overflow-y-auto divide-y divide-outline-variant bg-surface-container-low dark:bg-surface-container">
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
                className="w-full text-left px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-sm hover:bg-surface-container transition-colors duration-state-change"
              >
                <div className="min-w-0">
                  <span className="font-title text-title-md text-on-surface block truncate">
                    {zone.title}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant block truncate">
                    {zone.locality} · {zone.routeDistanceFromUser}
                  </span>
                </div>
                <span
                  className={cn(
                    'font-mono text-mono-sm px-1.5 py-0.5 rounded-sm tabular-nums shrink-0',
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
          className="w-full px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-sm bg-surface-container-low dark:bg-surface-container hover:bg-surface-container transition-colors duration-state-change"
        >
          <div className="flex items-center gap-gutter-sm min-w-0">
            <MaterialIcon name="expand_less" size={18} className="text-on-surface-variant" />
            <span className="font-title text-title-md text-on-surface truncate">
              {quickSwitchZone.id === selectedZone.id
                ? `${zones.length} Nagpur ${zones.length === 1 ? 'zone' : 'zones'}`
                : quickSwitchZone.title}
            </span>
          </div>
          <span
            className={cn(
              'font-mono text-mono-sm px-1.5 py-0.5 rounded-sm tabular-nums shrink-0',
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
