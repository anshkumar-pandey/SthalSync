import { useState } from 'react';
import bgFutalaLake from '@/assets/landing/bg_futala_lake.jpg';
import { MaterialIcon } from '@/components/MaterialIcon';
import { getSavedStatusStyles } from '@/components/saved/savedStatusStyles';
import type {
  DemoRouteOption,
  ParkingZone,
  RoutePreferenceId,
} from '@/types/parking';
import { cn } from '@/utils/cn';

interface RoutesMobileSheetProps {
  zone: ParkingZone;
  routeOptions: DemoRouteOption[];
  selectedRoute: DemoRouteOption | null;
  preferences?: Record<RoutePreferenceId, boolean>;
  onTogglePreference?: (pref: RoutePreferenceId) => void;
  onSelectRoute: (routeId: DemoRouteOption['id']) => void;
  onOpenGoogleMaps: (zone: ParkingZone) => void;
  onViewParkingDetails?: (zoneId: string) => void;
}

export function RoutesMobileSheet({
  zone,
  routeOptions,
  selectedRoute,
  preferences,
  onTogglePreference,
  onSelectRoute,
  onOpenGoogleMaps,
  onViewParkingDetails,
}: RoutesMobileSheetProps) {
  const [expanded, setExpanded] = useState(false);
  const styles = getSavedStatusStyles(zone.status);
  const confidenceText =
    zone.savedConfidence !== null ? `${zone.savedConfidence}% CONF` : 'CONF N/A';

  return (
    <section
      aria-label="Route options and selected destination"
      className="relative overflow-hidden bg-aurora-panel/95 backdrop-blur-xl rounded-t-3xl border-t border-aurora-border z-30 shrink-0 flex flex-col shadow-2xl font-aurora-body"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-0"
      >
        <img
          src={bgFutalaLake}
          alt=""
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover object-bottom opacity-[0.22] dark:opacity-[0.22]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#F5FAF7]/95 via-[#FBFDFC]/90 to-[#FBFDFC]/90 dark:from-[#080F17]/95 dark:via-[#101B27]/90 dark:to-[#101B27]/95" />
      </div>

      {/* Drag Handle + Expand Toggle */}
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="relative z-10 w-full flex items-center justify-between px-gutter-lg pt-gutter-sm pb-gutter-xs"
      >
        <span className="w-8" />
        <span className="w-10 h-1 rounded-full bg-aurora-border" />
        <span className="inline-flex items-center gap-0.5 text-[#1F6FB8] dark:text-brand-blue font-aurora-mono text-[10.5px] font-semibold">
          <span>{expanded ? 'LESS' : 'MORE'}</span>
          <MaterialIcon
            name={expanded ? 'expand_more' : 'expand_less'}
            size={16}
          />
        </span>
      </button>

      {/* Route Alternatives Quick Pills */}
      {routeOptions.length > 0 ? (
        <div
          className={cn(
            'relative z-10 px-gutter-lg pb-gutter-sm flex items-center gap-gutter-xs',
            routeOptions.length > 3 && 'overflow-x-auto no-scrollbar'
          )}
        >
          {routeOptions.map((r) => {
            const selected = selectedRoute?.id === r.id;
            return (
              <button
                key={r.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onSelectRoute(r.id)}
                className={cn(
                  'flex-1 min-w-0 px-gutter-sm py-1.5 rounded-full font-aurora-mono text-[11px] font-semibold leading-[14px] tracking-normal tabular-nums text-center whitespace-nowrap transition-colors duration-state-change',
                  routeOptions.length <= 3 && 'flex-auto',
                  selected
                    ? 'bg-[#1F6FB8] text-white dark:bg-brand-blue dark:text-[#00253A] border border-transparent shadow-sm'
                    : 'border border-aurora-border bg-aurora-card/85 text-aurora-text'
                )}
              >
                {r.shortTitle} · {r.eta}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Expanded Route Details & Filter Toggles */}
      {expanded ? (
        <div className="relative z-10 px-gutter-lg pb-gutter-sm flex flex-col gap-gutter-xs border-b border-aurora-border max-h-52 overflow-y-auto animate-surface-enter">
          {preferences && onTogglePreference ? (
            <div
              role="group"
              aria-label="Route destination filters"
              className="flex items-center gap-1.5 flex-wrap pb-1"
            >
              <button
                type="button"
                aria-pressed={preferences.verified}
                onClick={() => onTogglePreference('verified')}
                className={cn(
                  'inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-aurora-body font-semibold text-[11px] transition-colors duration-state-change',
                  preferences.verified
                    ? 'bg-[#1F6FB8] text-white dark:bg-brand-blue dark:text-[#00253A]'
                    : 'border border-aurora-border bg-aurora-card/85 text-aurora-muted'
                )}
              >
                <MaterialIcon name="verified" size={13} />
                <span>Verified Legal Only</span>
              </button>
              <button
                type="button"
                aria-pressed={preferences.wide}
                onClick={() => onTogglePreference('wide')}
                className={cn(
                  'inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-aurora-body font-semibold text-[11px] transition-colors duration-state-change',
                  preferences.wide
                    ? 'bg-[#1F6FB8] text-white dark:bg-brand-blue dark:text-[#00253A]'
                    : 'border border-aurora-border bg-aurora-card/85 text-aurora-muted'
                )}
              >
                <span>Off-Street / Covered</span>
              </button>
            </div>
          ) : null}

          {routeOptions.map((r) => {
            const selected = selectedRoute?.id === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  onSelectRoute(r.id);
                  setExpanded(false);
                }}
                className={cn(
                  'text-left rounded-xl border p-gutter-sm transition-colors duration-state-change',
                  selected
                    ? 'border-info bg-info-container/45 dark:bg-surface-container-high'
                    : 'border-outline-variant bg-surface-container-lowest dark:bg-surface-container'
                )}
              >
                <div className="flex items-center justify-between gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface truncate">
                    {r.shortTitle} · {r.shortVia}
                  </span>
                  <span className="font-mono text-mono-sm text-primary tabular-nums shrink-0">
                    {r.eta} ({r.distance})
                  </span>
                </div>
                <span className="font-mono text-mono-sm text-on-surface-variant block truncate">
                  {r.shortNote}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Destination Summary + Primary CTAs */}
      <div className="relative z-10 px-gutter-lg pb-gutter-md flex flex-col gap-gutter-sm">
        <div className="flex items-start justify-between gap-gutter-sm">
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
                  zone.status === 'unknown' ? 'text-unknown' : 'text-primary'
                )}
              >
                {zone.legalAuthority}
              </span>
            </div>
            <h1 className="font-headline text-headline-md text-on-surface truncate">
              {zone.title}
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant truncate">
              {zone.locality} · {zone.savedLastVerified} · {confidenceText}
            </p>
          </div>
          <div className="text-right shrink-0">
            <span className="font-mono text-mono-lg text-primary tabular-nums block">
              {selectedRoute?.eta ?? '--'}
            </span>
            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
              {selectedRoute?.distance ?? zone.routeDistanceFromUser}
            </span>
          </div>
        </div>

        <p className="font-aurora-mono text-[10px] text-aurora-muted leading-snug">
          NOTE: Observed parking availability is an estimate only and is not guaranteed upon arrival.
        </p>

        <div className="flex items-center gap-gutter-xs">
          <button
            type="button"
            onClick={() => onOpenGoogleMaps(zone)}
            className="flex-1 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded-full bg-[#006C4F] hover:bg-[#05815F] text-white dark:bg-brand-emerald dark:hover:bg-[#24E3B0] dark:text-[#002B1E] font-aurora-body font-semibold text-[13.5px] shadow-sm transition-colors duration-state-change active:scale-[0.98]"
          >
            <MaterialIcon name="navigation" size={18} />
            <span>Get Directions</span>
            <MaterialIcon name="open_in_new" size={14} />
          </button>
          {onViewParkingDetails ? (
            <button
              type="button"
              onClick={() => onViewParkingDetails(zone.id)}
              className="inline-flex items-center justify-center gap-1 px-3.5 py-2.5 rounded-full border border-aurora-border bg-aurora-panel/85 text-aurora-text font-aurora-body font-semibold text-[12.5px] shrink-0 transition-colors duration-state-change"
            >
              <MaterialIcon name="info" size={16} className="text-[#1F6FB8] dark:text-brand-blue" />
              <span>Zone Details</span>
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
