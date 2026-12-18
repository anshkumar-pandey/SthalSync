import { useEffect, useRef, useState } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
import { getSavedStatusStyles } from '@/components/saved/savedStatusStyles';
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
  onResetGps: () => void;
  destQuery: string;
  onDestQueryChange: (next: string) => void;
  zones: ParkingZone[];
  selectedZone: ParkingZone;
  onSelectZone: (zoneId: string) => void;
  onSwapEndpoints: () => void;
  preferences: Record<RoutePreferenceId, boolean>;
  onTogglePreference: (pref: RoutePreferenceId) => void;
  onCalculateRoute: () => void;
  onCycleDemoState: () => void;
  uiState: RoutePlannerState;
  onResetDemoState: () => void;
  routeOptions: DemoRouteOption[];
  selectedRouteId: DemoRouteOption['id'];
  onSelectRoute: (routeId: DemoRouteOption['id']) => void;
}

export function RoutesPlanningPanel({
  originText,
  onOriginChange,
  onResetGps,
  destQuery,
  onDestQueryChange,
  zones,
  selectedZone,
  onSelectZone,
  onSwapEndpoints,
  preferences,
  onTogglePreference,
  onCalculateRoute,
  onCycleDemoState,
  uiState,
  onResetDemoState,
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

  const noRouteState =
    uiState === 'no-route' || uiState === 'location-unavailable';
  const statusStyles = getSavedStatusStyles(selectedZone.status);

  return (
    <section
      aria-label="Route planning and alternatives"
      className="w-[460px] shrink-0 border-r border-outline-variant bg-surface flex flex-col min-h-0"
    >
      {/* Top Planner Form */}
      <div className="px-gutter-xl pt-gutter-lg pb-gutter-md border-b border-outline-variant bg-surface-container-lowest flex flex-col gap-gutter-md shrink-0">
        <div>
          <div className="flex items-center gap-gutter-sm mb-1">
            <h1 className="font-headline text-headline-lg text-on-surface">
              Routes &amp; Navigation
            </h1>
            <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-sm bg-surface-container border border-outline-variant text-on-surface-variant">
              DEMO
            </span>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            Turn-by-turn urban approach to verified legal parking bays.
          </p>
        </div>

        {/* Origin & Destination Inputs */}
        <div className="flex flex-col gap-gutter-xs relative">
          <div className="flex items-center rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container px-gutter-md py-1.5 focus-within:border-primary focus-within:bg-surface-container-lowest dark:focus-within:bg-surface-container transition-colors duration-state-change">
            <span className="w-2.5 h-2.5 rounded-full bg-primary mr-gutter-sm shrink-0" />
            <input
              type="text"
              value={originText}
              onChange={(e) => onOriginChange(e.target.value)}
              aria-label="Starting location"
              className="w-full bg-transparent border-none p-0 font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
            />
            <button
              type="button"
              onClick={onResetGps}
              aria-label="Use current GPS location"
              title="Reset to current GPS"
              className="text-primary hover:bg-surface-container dark:hover:bg-surface-container-high p-1 rounded ml-1 shrink-0 transition-colors duration-state-change"
            >
              <MaterialIcon name="my_location" size={16} />
            </button>
          </div>

          <div ref={destContainerRef} className="relative">
            <div className="flex items-center rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container px-gutter-md py-1.5 focus-within:border-primary focus-within:bg-surface-container-lowest dark:focus-within:bg-surface-container transition-colors duration-state-change">
              <MaterialIcon
                name="local_parking"
                size={16}
                className="text-primary mr-gutter-sm shrink-0"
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
                aria-label="Swap origin and destination"
                title="Swap endpoints"
                className="text-on-surface-variant hover:text-on-surface p-1 rounded ml-1 shrink-0 transition-colors duration-state-change"
              >
                <MaterialIcon name="swap_vert" size={16} />
              </button>
            </div>

            {dropdownOpen ? (
              <ul
                role="listbox"
                aria-label="Parking destinations"
                className="absolute left-0 right-0 top-full mt-1 border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-high rounded divide-y divide-outline-variant z-40 max-h-56 overflow-y-auto animate-surface-enter"
              >
                {suggestions.length === 0 ? (
                  <li className="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface-variant">
                    No matching parking destinations found.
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

        {/* Route Preferences & Action Row */}
        <div className="flex flex-col gap-gutter-sm">
          <div
            role="group"
            aria-label="Route preferences"
            className="flex items-center gap-gutter-xs flex-wrap"
          >
            <button
              type="button"
              aria-pressed={preferences.verified}
              onClick={() => onTogglePreference('verified')}
              className={cn(
                'inline-flex items-center gap-1 px-gutter-sm py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change',
                preferences.verified
                  ? 'bg-primary text-on-primary border border-primary'
                  : 'border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface-variant hover:text-on-surface'
              )}
            >
              <MaterialIcon name="verified" size={14} />
              <span>Verified Legal</span>
            </button>
            <button
              type="button"
              aria-pressed={preferences.tolls}
              onClick={() => onTogglePreference('tolls')}
              className={cn(
                'inline-flex items-center gap-1 px-gutter-sm py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change',
                preferences.tolls
                  ? 'bg-primary text-on-primary border border-primary'
                  : 'border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface-variant hover:text-on-surface'
              )}
            >
              <span>Avoid Tolls</span>
            </button>
            <button
              type="button"
              aria-pressed={preferences.wide}
              onClick={() => onTogglePreference('wide')}
              className={cn(
                'inline-flex items-center gap-1 px-gutter-sm py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change',
                preferences.wide
                  ? 'bg-primary text-on-primary border border-primary'
                  : 'border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface-variant hover:text-on-surface'
              )}
            >
              <span>Wide Entry</span>
            </button>
          </div>

          <div className="flex items-center gap-gutter-xs">
            <button
              type="button"
              onClick={onCalculateRoute}
              className="flex-1 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container dark:hover:text-on-primary-container font-label text-label-lg transition-colors duration-state-change active:scale-[0.98]"
            >
              <MaterialIcon name="directions" size={18} />
              <span>Calculate Route</span>
            </button>
            <button
              type="button"
              onClick={onCycleDemoState}
              title="Cycle interaction states"
              className="inline-flex items-center justify-center gap-1 px-gutter-sm py-gutter-sm rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container hover:bg-surface-container dark:hover:bg-surface-container-high text-on-surface-variant font-mono text-mono-sm transition-colors duration-state-change"
            >
              <MaterialIcon name="science" size={16} />
              <span>STATES</span>
            </button>
          </div>
        </div>
      </div>

      {/* Dynamic Route Status Banner */}
      {uiState === 'calculating' ? (
        <div className="px-gutter-xl py-gutter-sm border-b border-outline-variant bg-surface-container-low dark:bg-surface-container shrink-0">
          <div className="flex items-center gap-gutter-sm text-primary">
            <MaterialIcon
              name="progress_activity"
              size={18}
              className="animate-spin"
            />
            <span className="font-label text-label-sm">
              Calculating optimal urban approach (DEMO)...
            </span>
          </div>
        </div>
      ) : uiState === 'location-unavailable' ? (
        <div className="px-gutter-xl py-gutter-sm border-b border-outline-variant bg-surface-container-low dark:bg-surface-container shrink-0">
          <div className="flex items-center justify-between gap-gutter-sm text-unknown">
            <div className="flex items-center gap-gutter-xs min-w-0">
              <MaterialIcon name="location_off" size={18} />
              <span className="font-body text-body-sm truncate">
                GPS signal unavailable. Enter starting street manually.
              </span>
            </div>
            <button
              type="button"
              onClick={onResetDemoState}
              className="font-label text-label-sm underline shrink-0"
            >
              Retry GPS
            </button>
          </div>
        </div>
      ) : selectedZone.status === 'unknown' ? (
        <div className="px-gutter-xl py-gutter-sm border-b border-outline-variant bg-surface-container-low dark:bg-surface-container shrink-0">
          <div className="flex items-center gap-gutter-xs text-unknown">
            <MaterialIcon name="warning" size={18} />
            <span className="font-body text-body-sm">
              Destination availability is unverified. Check signage on arrival.
            </span>
          </div>
        </div>
      ) : null}

      {/* Route Alternatives List or Empty State */}
      <div className="flex-1 overflow-y-auto px-gutter-xl py-gutter-md flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between">
          <span className="font-mono text-mono-sm text-on-surface-variant">
            ROUTE ALTERNATIVES · DEMO
          </span>
          <span className="font-mono text-mono-sm text-primary tabular-nums">
            {noRouteState
              ? '0 OPTIONS'
              : `${routeOptions.length} OPTION${routeOptions.length !== 1 ? 'S' : ''}`}
          </span>
        </div>

        {noRouteState || routeOptions.length === 0 ? (
          <div className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-gutter-lg text-center flex flex-col items-center gap-gutter-sm my-gutter-md">
            <MaterialIcon
              name={
                uiState === 'location-unavailable'
                  ? 'location_off'
                  : 'wrong_location'
              }
              size={28}
              className="text-unknown"
            />
            <h2 className="font-headline text-headline-md text-on-surface">
              {uiState === 'location-unavailable'
                ? 'Location unavailable'
                : 'No route found'}
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              {uiState === 'location-unavailable'
                ? 'Enable location services or type a starting landmark in Bengaluru Central.'
                : 'No drivable approach matches your active route restrictions.'}
            </p>
            <button
              type="button"
              onClick={onResetDemoState}
              className="inline-flex items-center gap-1 px-gutter-md py-1.5 rounded bg-primary text-on-primary font-label text-label-sm"
            >
              <MaterialIcon name="refresh" size={16} />
              <span>Reset Demo Route</span>
            </button>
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
                    'text-left w-full rounded border p-gutter-md transition-colors duration-state-change',
                    isSelected
                      ? 'border-primary bg-surface-container-lowest dark:bg-surface-container-high'
                      : 'border-outline-variant bg-surface-container-lowest dark:bg-surface-container hover:border-on-surface-variant'
                  )}
                >
                  <div className="flex items-start justify-between gap-gutter-sm mb-1">
                    <div className="flex items-center gap-gutter-xs flex-wrap">
                      <span className="font-title text-title-md font-bold text-on-surface">
                        {route.title}
                      </span>
                      <span
                        className={cn(
                          'font-mono text-mono-sm px-1.5 py-0.5 rounded-sm',
                          isSelected
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-container dark:bg-surface-container-lowest text-on-surface-variant'
                        )}
                      >
                        {route.tag}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono text-mono-md font-semibold text-primary tabular-nums">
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
