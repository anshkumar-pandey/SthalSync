import { useEffect, useRef, useState } from 'react';
import { HeritageAmbientBackground } from '@/components/HeritageAmbientBackground';
import { MaterialIcon } from '@/components/MaterialIcon';
import { getSavedStatusStyles } from '@/components/saved/savedStatusStyles';
import type { GpsPermissionState } from '@/services/routingService';
import type {
  DemoRouteOption,
  ParkingZone,
  RoutePlannerState,
  RoutePreferenceId,
} from '@/types/parking';
import { cn } from '@/utils/cn';

interface RoutesPlanningPanelProps {
  originText: string;
  onOriginChange: (next: string) => void;
  gpsStatus: GpsPermissionState;
  gpsMessage: string | null;
  onRequestGps: () => void;
  destQuery: string;
  onDestQueryChange: (next: string) => void;
  zones: ParkingZone[];
  selectedZone: ParkingZone;
  onSelectZone: (zoneId: string) => void;
  onSwapEndpoints: () => void;
  preferences: Record<RoutePreferenceId, boolean>;
  onTogglePreference: (pref: RoutePreferenceId) => void;
  onCalculateRoute: () => void;
  uiState: RoutePlannerState;
  routeWarning: string | null;
  routeOptions: DemoRouteOption[];
  selectedRouteId: DemoRouteOption['id'];
  onSelectRoute: (routeId: DemoRouteOption['id']) => void;
}

export function RoutesPlanningPanel({
  originText,
  onOriginChange,
  gpsStatus,
  gpsMessage,
  onRequestGps,
  destQuery,
  onDestQueryChange,
  zones,
  selectedZone,
  onSelectZone,
  onSwapEndpoints,
  preferences,
  onTogglePreference,
  onCalculateRoute,
  uiState,
  routeWarning,
  routeOptions,
  selectedRouteId,
  onSelectRoute,
}: RoutesPlanningPanelProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const destContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        destContainerRef.current &&
        !destContainerRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const suggestions = zones.filter((z) => {
    if (preferences.verified && !z.legallyVerified) return false;
    const q = destQuery.trim().toLowerCase();
    if (!q || q === selectedZone.title.toLowerCase()) return true;
    return `${z.title} ${z.locality} ${z.legalAuthority}`
      .toLowerCase()
      .includes(q);
  });

  const statusStyles = getSavedStatusStyles(selectedZone.status);

  return (
    <section
      aria-label="Route planning and alternatives"
      className="relative overflow-hidden w-[310px] lg:w-[390px] xl:w-[420px] shrink-0 border-r border-aurora-border bg-aurora-panel/90 backdrop-blur-xl flex flex-col min-h-0 font-aurora-body"
    >
      <HeritageAmbientBackground
        preset="driver-routes"
        placement="contained"
        scrimMode="panel"
      />
      {/* Top Planner Form */}
      <div className="relative z-10 px-gutter-xl pt-gutter-lg pb-gutter-md border-b border-aurora-border bg-aurora-panel/75 backdrop-blur-md flex flex-col gap-gutter-md shrink-0">
        <div>
          <div className="flex items-center gap-gutter-sm mb-1">
            <h1 className="font-aurora-display font-bold text-[24px] leading-[28px] text-aurora-text">
              Nagpur Routes
            </h1>
            <span className="font-aurora-mono text-[10.5px] px-2 py-0.5 rounded-full bg-[#1F6FB8]/15 dark:bg-brand-blue/15 border border-[#1F6FB8]/30 dark:border-brand-blue/35 text-[#1F6FB8] dark:text-brand-blue">
              GOOGLE MAPS
            </span>
          </div>
          <p className="font-aurora-body text-[13px] text-aurora-muted">
            Preview Nagpur parking coordinates and launch driving directions in Google Maps.
          </p>
        </div>

        {/* Origin & Destination Inputs */}
        <div className="flex flex-col gap-gutter-xs relative">
          <div className="flex items-center rounded-full border border-aurora-border bg-aurora-input/95 px-gutter-md py-1.5 focus-within:border-[#1F6FB8] dark:focus-within:border-brand-blue focus-within:bg-aurora-panel transition-colors duration-state-change">
            <span
              className={cn(
                'w-2.5 h-2.5 rounded-full mr-gutter-sm shrink-0',
                gpsStatus === 'granted' ? 'bg-available' : 'bg-info'
              )}
            />
            <input
              type="text"
              value={originText}
              onChange={(e) => onOriginChange(e.target.value)}
              aria-label="Starting location"
              className="w-full bg-transparent border-none p-0 font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
            />
            <button
              type="button"
              onClick={onRequestGps}
              aria-label="Request browser GPS location"
              title="Use my browser GPS location"
              className="text-primary hover:bg-surface-container dark:hover:bg-surface-container-high p-1 rounded ml-1 shrink-0 transition-colors duration-state-change"
            >
              <MaterialIcon
                name={gpsStatus === 'locating' ? 'progress_activity' : 'my_location'}
                size={16}
                className={gpsStatus === 'locating' ? 'spin-icon' : undefined}
              />
            </button>
          </div>

          <div ref={destContainerRef} className="relative">
            <div className="flex items-center rounded-full border border-aurora-border bg-aurora-input/95 px-gutter-md py-1.5 focus-within:border-[#1F6FB8] dark:focus-within:border-brand-blue focus-within:bg-aurora-panel transition-colors duration-state-change">
              <MaterialIcon
                name="local_parking"
                size={16}
                className="text-info mr-gutter-sm shrink-0"
              />
              <input
                type="text"
                value={destQuery}
                onFocus={() => setDropdownOpen(true)}
                onClick={() => setDropdownOpen(true)}
                onChange={(e) => {
                  onDestQueryChange(e.target.value);
                  setDropdownOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setDropdownOpen(false);
                }}
                aria-label="Destination parking zone"
                autoComplete="off"
                className="w-full bg-transparent border-none p-0 font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
              />
              <button
                type="button"
                onClick={onSwapEndpoints}
                aria-label="Swap origin and destination direction"
                title="Swap direction"
                className="text-on-surface-variant hover:text-on-surface p-1 rounded ml-1 shrink-0 transition-colors duration-state-change"
              >
                <MaterialIcon name="swap_vert" size={16} />
              </button>
            </div>

            {dropdownOpen ? (
              <ul
                role="listbox"
                aria-label="Nagpur parking destinations"
                className="absolute left-0 right-0 top-full mt-1 border border-card-border bg-surface-container-lowest/95 dark:bg-surface-container-high/95 backdrop-blur-xl rounded-2xl shadow-lg divide-y divide-outline-variant z-40 max-h-56 overflow-y-auto animate-surface-enter"
              >
                {suggestions.length === 0 ? (
                  <li className="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface-variant">
                    No matching Nagpur parking destinations found.
                  </li>
                ) : (
                  suggestions.map((z) => (
                    <li
                      key={z.id}
                      role="option"
                      aria-selected={z.id === selectedZone.id}
                      onClick={() => {
                        onSelectZone(z.id);
                        setDropdownOpen(false);
                      }}
                      className="flex items-center justify-between px-gutter-md py-gutter-xs hover:bg-surface-container-low dark:hover:bg-surface-container-highest cursor-pointer transition-colors duration-state-change"
                    >
                      <div className="min-w-0 pr-2">
                        <span className="font-body text-body-sm text-on-surface font-semibold block truncate">
                          {z.title}
                        </span>
                        <span className="font-mono text-mono-sm text-on-surface-variant block truncate">
                          {z.legalAuthority}
                        </span>
                      </div>
                      <span
                        className={cn(
                          'font-mono text-mono-sm shrink-0',
                          z.status === 'available'
                            ? 'text-available'
                            : z.status === 'occupied'
                              ? 'text-occupied'
                              : 'text-unknown'
                        )}
                      >
                        {z.savedStatusLabel}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            ) : null}
          </div>
        </div>

        {/* Route Preferences & Compute Action */}
        <div className="flex flex-col gap-gutter-sm">
          <div
            role="group"
            aria-label="Destination filters"
            className="flex items-center gap-gutter-xs flex-wrap"
          >
            <button
              type="button"
              aria-pressed={preferences.verified}
              onClick={() => onTogglePreference('verified')}
              className={cn(
                'inline-flex items-center gap-1 px-3 py-1 rounded-full font-aurora-body font-semibold text-[12px] transition-colors duration-state-change',
                preferences.verified
                  ? 'bg-[#1F6FB8] text-white dark:bg-brand-blue dark:text-[#00253A] border border-transparent'
                  : 'border border-aurora-border bg-aurora-panel/90 text-aurora-muted hover:text-aurora-text'
              )}
            >
              <MaterialIcon name="verified" size={14} />
              <span>Verified Legal Only</span>
            </button>
            <button
              type="button"
              aria-pressed={preferences.wide}
              onClick={() => onTogglePreference('wide')}
              className={cn(
                'inline-flex items-center gap-1 px-3 py-1 rounded-full font-aurora-body font-semibold text-[12px] transition-colors duration-state-change',
                preferences.wide
                  ? 'bg-[#1F6FB8] text-white dark:bg-brand-blue dark:text-[#00253A] border border-transparent'
                  : 'border border-aurora-border bg-aurora-panel/90 text-aurora-muted hover:text-aurora-text'
              )}
            >
              <span>Off-Street / Covered</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onCalculateRoute}
            disabled={uiState === 'calculating'}
            className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded-full bg-[#1F6FB8] hover:bg-[#195E9D] text-white dark:bg-brand-blue dark:hover:bg-[#5AC8FF] dark:text-[#00253A] font-aurora-body font-semibold text-[13.5px] shadow-sm transition-colors duration-state-change active:scale-[0.98] disabled:opacity-60"
          >
            <MaterialIcon name="directions" size={18} />
            <span>
              {uiState === 'calculating' ? 'Calculating Approach...' : 'Recalculate Approach'}
            </span>
          </button>
        </div>
      </div>

      {/* Honest GPS & Destination Notices */}
      {gpsMessage && (gpsStatus === 'denied' || gpsStatus === 'outside-nagpur' || gpsStatus === 'unavailable') ? (
        <div className="relative z-10 px-gutter-xl py-gutter-sm border-b border-aurora-border bg-aurora-card/75 backdrop-blur-md shrink-0 flex items-center justify-between gap-2">
          <div className="flex items-center gap-gutter-xs text-unknown min-w-0">
            <MaterialIcon name="location_off" size={18} className="shrink-0" />
            <span className="font-aurora-body text-body-sm truncate">{gpsMessage}</span>
          </div>
          <button
            type="button"
            onClick={onRequestGps}
            className="font-aurora-mono text-[11px] font-semibold text-[#1F6FB8] dark:text-brand-blue underline shrink-0"
          >
            Retry GPS
          </button>
        </div>
      ) : null}

      {routeWarning ? (
        <div className="relative z-10 px-gutter-xl py-gutter-sm border-b border-aurora-border bg-aurora-card/75 backdrop-blur-md shrink-0">
          <div className="flex items-start gap-gutter-xs text-unknown">
            <MaterialIcon name="info" size={17} className="shrink-0 mt-0.5" />
            <span className="font-aurora-body text-body-sm">{routeWarning}</span>
          </div>
        </div>
      ) : null}

      {selectedZone.status === 'unknown' || !selectedZone.legallyVerified ? (
        <div className="relative z-10 px-gutter-xl py-gutter-sm border-b border-aurora-border bg-aurora-card/75 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-gutter-xs text-unknown">
            <MaterialIcon name="warning" size={18} />
            <span className="font-aurora-body text-body-sm">
              Destination availability or legal status is unverified. Check posted municipal signage on arrival.
            </span>
          </div>
        </div>
      ) : null}

      {/* Route Alternatives List or Empty State */}
      <div className="relative z-10 flex-1 overflow-y-auto px-gutter-xl py-gutter-md flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between">
          <span className="font-aurora-mono text-[10.5px] font-semibold tracking-wider text-aurora-muted">
            APPROACH OPTIONS
          </span>
          <span className="font-aurora-mono text-[10.5px] font-semibold text-[#1F6FB8] dark:text-brand-blue tabular-nums">
            {routeOptions.length} OPTION{routeOptions.length !== 1 ? 'S' : ''}
          </span>
        </div>

        {routeOptions.length === 0 ? (
          <div className="rounded-2xl aurora-glass-card p-gutter-lg text-center flex flex-col items-center gap-gutter-sm my-gutter-md">
            <MaterialIcon
              name="wrong_location"
              size={28}
              className="text-unknown"
            />
            <h2 className="font-aurora-display font-bold text-headline-md text-aurora-text">
              No route options match filter
            </h2>
            <p className="font-aurora-body text-body-sm text-aurora-muted">
              Adjust your verified-legal or facility-type filters, or recalculate from Nagpur Zero Mile.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-gutter-sm">
            {routeOptions.map((route) => {
              const isSelected = route.id === selectedRouteId;
              return (
                <button
                  key={route.id}
                  type="button"
                  onClick={() => onSelectRoute(route.id)}
                  className={cn(
                    'text-left w-full rounded-2xl border aurora-glass-card p-gutter-md transition-colors duration-state-change',
                    isSelected
                      ? 'border-[#1F6FB8] dark:border-brand-blue ring-1 ring-[#1F6FB8]/30 dark:ring-brand-blue/35 shadow-sm'
                      : 'border-aurora-border hover:border-border-hover'
                  )}
                >
                  <div className="flex items-start justify-between gap-gutter-sm mb-1">
                    <div className="flex items-center gap-gutter-xs flex-wrap">
                      <span className="font-title text-title-md font-bold text-on-surface">
                        {route.title}
                      </span>
                      <span
                        className={cn(
                          'font-aurora-mono text-[10px] font-semibold px-2 py-0.5 rounded-full',
                          isSelected
                            ? 'bg-[#1F6FB8] text-white dark:bg-brand-blue dark:text-[#00253A]'
                            : 'bg-aurora-panel border border-aurora-border text-aurora-muted'
                        )}
                      >
                        {route.tag}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-aurora-mono text-[13px] font-semibold text-[#1F6FB8] dark:text-brand-blue tabular-nums">
                        {route.eta}
                      </span>
                      <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums ml-1">
                        ({route.distance})
                      </span>
                    </div>
                  </div>

                  <p className="font-body text-body-sm text-on-surface mb-1">
                    {route.via}
                  </p>

                  <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-outline-variant">
                    <span className="font-mono text-mono-sm text-on-surface-variant truncate">
                      {route.note}
                    </span>
                    <span
                      className={cn(
                        'font-mono text-mono-sm shrink-0',
                        statusStyles.badge.includes('available')
                          ? 'text-available'
                          : statusStyles.badge.includes('occupied')
                            ? 'text-occupied'
                            : 'text-unknown'
                      )}
                    >
                      {selectedZone.savedStatusLabel}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
