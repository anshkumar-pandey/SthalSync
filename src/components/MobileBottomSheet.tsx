import { useState } from 'react';
import { Flag, Navigation } from 'lucide-react';
import type { NavSectionId, ParkingZone } from '@/types/parking';
import { cn } from '@/utils/cn';

interface MobileBottomSheetProps {
  selectedZone: ParkingZone;
  zones: ParkingZone[];
  activeSection: NavSectionId;
  onSelectZone: (zoneId: string) => void;
  onNavigate: (zone: ParkingZone) => void;
  onReport: (zone: ParkingZone) => void;
}

function badgeStyleFor(zone: ParkingZone) {
  if (zone.status === 'available') {
    return {
      pill: 'bg-available-container text-on-available-container',
      count: 'text-available',
      tag: `${zone.availableBays} OPEN`,
    };
  }
  if (zone.status === 'unknown') {
    return {
      pill: 'bg-unknown-container text-on-unknown-container',
      count: 'text-unknown',
      tag: 'UNKNOWN',
    };
  }
  return {
    pill: 'bg-occupied-container text-on-occupied-container',
    count: 'text-occupied',
    tag: 'FULL',
  };
}

export function MobileBottomSheet({
  selectedZone,
  zones,
  activeSection,
  onSelectZone,
  onNavigate,
  onReport,
}: MobileBottomSheetProps) {
  const [expanded, setExpanded] = useState(false);

  const selectedStyle = badgeStyleFor(selectedZone);
  const quickSwitchZone =
    zones.find((z) => z.id !== selectedZone.id) ?? zones[0] ?? selectedZone;
  const quickSwitchStyle = badgeStyleFor(quickSwitchZone);

  return (
    <section
      aria-label="Selected parking zone and nearby list"
      className="bg-surface-container-lowest dark:bg-surface-container-low border-t border-outline-variant z-30 flex flex-col transition-all duration-drawer-enter ease-drawer-enter"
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
              <span className="font-mono text-mono-sm text-primary">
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

        <div className="flex items-center justify-between text-on-surface-variant py-gutter-xs">
          <span className="font-mono text-mono-sm tabular-nums">
            {selectedZone.distanceMeters} m · {selectedZone.walkMinutes} min
          </span>
          <span className="font-mono text-mono-sm tabular-nums">
            {selectedZone.confidencePercent}% CONFIDENCE
          </span>
          <span className="font-mono text-mono-sm tabular-nums">
            VERIFIED {selectedZone.verifiedAgo.toUpperCase()}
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
            className="flex-1 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-primary text-on-primary font-label text-label-lg transition-colors duration-state-change active:scale-[0.98]"
          >
            <Navigation size={18} strokeWidth={2} aria-hidden="true" />
            <span>Navigate to Bay</span>
          </button>
          <button
            type="button"
            onClick={() => onReport(selectedZone)}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-high text-on-surface font-label text-label-lg transition-colors duration-state-change"
          >
            <Flag size={18} strokeWidth={2} aria-hidden="true" />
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
                    {zone.shortAuthority} · {zone.distanceMeters} m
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
          onClick={() => onSelectZone(quickSwitchZone.id)}
          className="w-full text-left px-gutter-lg py-gutter-sm bg-surface-container-low dark:bg-surface-container flex items-center justify-between gap-gutter-sm hover:bg-surface-container transition-colors duration-state-change"
        >
          <div className="min-w-0">
            <span className="font-title text-title-md text-on-surface block truncate">
              {quickSwitchZone.title}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant block truncate">
              {quickSwitchZone.shortAuthority} · {quickSwitchZone.distanceMeters} m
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
