import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type L from 'leaflet';
import { useNavigate } from 'react-router-dom';
import { SthalSyncBrandMark } from '@/assets/SthalSyncBrandMark';
import { LeftNavRail } from '@/components/layout/LeftNavRail';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { BengaluruMap } from '@/components/map/BengaluruMap';
import { MaterialIcon } from '@/components/MaterialIcon';
import {
  NotificationsPopover,
  PermitWalletModal,
  SettingsModal,
  ToastBanner,
} from '@/components/Overlays';
import { RoutesDesktopInspector } from '@/components/routes/RoutesDesktopInspector';
import { RoutesMapLegend } from '@/components/routes/RoutesMapLegend';
import { RoutesMobileSheet } from '@/components/routes/RoutesMobileSheet';
import { RoutesPlanningPanel } from '@/components/routes/RoutesPlanningPanel';
import { useParking } from '@/context/ParkingContext';
import { useTheme } from '@/context/ThemeContext';
import {
  DESKTOP_MAP_CENTER,
  MOBILE_MAP_CENTER,
} from '@/data/bengaluruCartography';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type {
  DemoRouteOption,
  ParkingZone,
  RoutePlannerState,
  RoutePreferenceId,
  VehicleMode,
} from '@/types/parking';
import { cn } from '@/utils/cn';
import { buildGoogleMapsDirectionsUrl } from '@/utils/parkingFilters';

const DEFAULT_ORIGIN = 'Current GPS · MG Road Metro';
const STATE_CYCLE: RoutePlannerState[] = [
  'ready',
  'calculating',
  'no-route',
  'location-unavailable',
];

const VEHICLES: Array<{ id: VehicleMode; label: string; iconName: string }> = [
  { id: 'car', label: '4W', iconName: 'directions_car' },
  { id: 'bike', label: '2W', iconName: 'two_wheeler' },
  { id: 'ev', label: 'EV', iconName: 'electric_bolt' },
];

export function RoutesPage() {
  const navigate = useNavigate();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const isMobile = !isDesktop;
  const mapRef = useRef<L.Map | null>(null);
  const mobileDestRef = useRef<HTMLDivElement | null>(null);
  const calcTimerRef = useRef<number | null>(null);

  const { isDark, toggleTheme } = useTheme();
  const {
    catalogZones,
    alerts,
    vehicleMode,
    setVehicleMode,
    cycleVehicleMode,
    selectedZoneId,
    setSelectedZoneId,
    unreadAlerts,
    markAlertsRead,
    toastMessage,
    showToast,
    dismissToast,
  } = useParking();

  const visibleZones = useMemo(() => {
    const matches = catalogZones.filter((z) =>
      z.supportedVehicles.includes(vehicleMode)
    );
    return matches.length > 0 ? matches : catalogZones;
  }, [catalogZones, vehicleMode]);

  const selectedZone = useMemo<ParkingZone>(() => {
    return (
      visibleZones.find((z) => z.id === selectedZoneId) ??
      visibleZones[0] ??
      catalogZones[0]
    );
  }, [catalogZones, selectedZoneId, visibleZones]);

  const [originText, setOriginText] = useState(DEFAULT_ORIGIN);
  const [destQuery, setDestQuery] = useState(selectedZone.title);
  const [headerQuery, setHeaderQuery] = useState('');
  const [routesReversed, setRoutesReversed] = useState(false);
  const [selectedRouteId, setSelectedRouteId] =
    useState<DemoRouteOption['id']>('fastest');
  const [preferences, setPreferences] = useState<
    Record<RoutePreferenceId, boolean>
  >({
    verified: true,
    tolls: false,
    wide: false,
  });
  const [uiState, setUiState] = useState<RoutePlannerState>('ready');
  const [navActive, setNavActive] = useState(false);
  const [showStreetLabels, setShowStreetLabels] = useState(true);
  const [mobileDropdownOpen, setMobileDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [permitsOpen, setPermitsOpen] = useState(false);

  useEffect(() => {
    if (!routesReversed) {
      setDestQuery(selectedZone.title);
    }
  }, [routesReversed, selectedZone.title]);

  useEffect(() => {
    return () => {
      if (calcTimerRef.current !== null) {
        window.clearTimeout(calcTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        mobileDestRef.current &&
        !mobileDestRef.current.contains(e.target as Node)
      ) {
        setMobileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const compatibleRoutes = useMemo(() => {
    return selectedZone.routeOptions.filter((opt) => {
      if (preferences.tolls && !opt.avoidTollsCompatible) return false;
      if (preferences.wide && !opt.wideEntryCompatible) return false;
      return true;
    });
  }, [preferences.tolls, preferences.wide, selectedZone.routeOptions]);

  const activeRoute = useMemo<DemoRouteOption | null>(() => {
    if (uiState === 'no-route' || uiState === 'location-unavailable') {
      return null;
    }
    if (compatibleRoutes.length === 0) return null;
    return (
      compatibleRoutes.find((r) => r.id === selectedRouteId) ??
      compatibleRoutes[0]
    );
  }, [compatibleRoutes, selectedRouteId, uiState]);

  const handleMapReady = useCallback((map: L.Map) => {
    mapRef.current = map;
  }, []);

  const handleZoomIn = useCallback(() => {
    mapRef.current?.zoomIn();
  }, []);

  const handleZoomOut = useCallback(() => {
    mapRef.current?.zoomOut();
  }, []);

  const handleRecenter = useCallback(() => {
    mapRef.current?.flyTo(
      isMobile ? MOBILE_MAP_CENTER : DESKTOP_MAP_CENTER,
      isMobile ? 15.25 : 16,
      { duration: 0.25 }
    );
    showToast('Centered route corridor on Bengaluru Central.');
  }, [isMobile, showToast]);

  const handleSelectZone = useCallback(
    (zoneId: string) => {
      setSelectedZoneId(zoneId);
      setRoutesReversed(false);
      const target = catalogZones.find((z) => z.id === zoneId);
      if (target) {
        setDestQuery(target.title);
        if (mapRef.current) {
          mapRef.current.panTo(target.coordinates, {
            animate: true,
            duration: 0.24,
          });
        }
      }
    },
    [catalogZones, setSelectedZoneId]
  );

  const handleHeaderSearchChange = useCallback(
    (next: string) => {
      setHeaderQuery(next);
      const q = next.trim().toLowerCase();
      if (q.length > 2) {
        const match = visibleZones.find((z) =>
          `${z.title} ${z.locality}`.toLowerCase().includes(q)
        );
        if (match) {
          handleSelectZone(match.id);
        }
      }
    },
    [handleSelectZone, visibleZones]
  );

  const runCalculationPulse = useCallback(() => {
    if (calcTimerRef.current !== null) {
      window.clearTimeout(calcTimerRef.current);
    }
    setUiState('calculating');
    calcTimerRef.current = window.setTimeout(() => {
      setUiState('ready');
    }, 600);
  }, []);

  const handleResetGps = useCallback(() => {
    setOriginText(DEFAULT_ORIGIN);
    setRoutesReversed(false);
    setUiState('ready');
    handleRecenter();
  }, [handleRecenter]);

  const handleSwapEndpoints = useCallback(() => {
    setOriginText(destQuery);
    setDestQuery(originText);
    setRoutesReversed((prev) => !prev);
    runCalculationPulse();
    showToast('Swapped route origin and destination (DEMO).');
  }, [destQuery, originText, runCalculationPulse, showToast]);

  const handleTogglePreference = useCallback((pref: RoutePreferenceId) => {
    setPreferences((prev) => ({
      ...prev,
      [pref]: !prev[pref],
    }));
  }, []);

  const handleCycleDemoState = useCallback(() => {
    setUiState((prev) => {
      const idx = (STATE_CYCLE.indexOf(prev) + 1) % STATE_CYCLE.length;
      return STATE_CYCLE[idx];
    });
  }, []);

  const handleResetDemoState = useCallback(() => {
    setOriginText(DEFAULT_ORIGIN);
    setDestQuery(selectedZone.title);
    setRoutesReversed(false);
    setPreferences({ verified: true, tolls: false, wide: false });
    setUiState('ready');
  }, [selectedZone.title]);

  const handleToggleNavigation = useCallback(() => {
    const next = !navActive;
    setNavActive(next);
    showToast(
      next
        ? `Turn-by-turn DEMO preview active for ${selectedZone.title}.`
        : 'Turn-by-turn preview ended.'
    );
  }, [navActive, selectedZone.title, showToast]);

  const handleOpenExternalMaps = useCallback(
    (zone: ParkingZone) => {
      const url = buildGoogleMapsDirectionsUrl(zone);
      window.open(url, '_blank', 'noopener,noreferrer');
      showToast(`Opened Google Maps approach to ${zone.title}.`);
    },
    [showToast]
  );

  const handleViewParkingDetails = useCallback(
    (zoneId: string) => {
      setSelectedZoneId(zoneId);
      navigate('/explore');
    },
    [navigate, setSelectedZoneId]
  );

  const handleToggleNotifications = useCallback(() => {
    setNotificationsOpen((prev) => {
      const next = !prev;
      if (next) markAlertsRead();
      return next;
    });
  }, [markAlertsRead]);

  const showRoutesOnMap =
    uiState !== 'no-route' &&
    uiState !== 'location-unavailable' &&
    compatibleRoutes.length > 0;

  const vehicleIconName =
    vehicleMode === 'bike'
      ? 'two_wheeler'
      : vehicleMode === 'ev'
        ? 'electric_bolt'
        : 'directions_car';
  const vehicleLabel =
    vehicleMode === 'bike' ? '2W' : vehicleMode === 'ev' ? 'EV' : '4W';

  return (
    <>
      {isDesktop ? (
        <div className="min-h-screen lg:h-screen flex bg-surface text-on-surface overflow-x-hidden">
          <LeftNavRail
            activeSection={permitsOpen ? 'permits' : 'routes'}
            onSelectSection={() => {}}
            onOpenPermits={() => setPermitsOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
            {/* Top Contextual Telemetry Header */}
            <header className="h-16 shrink-0 border-b border-outline-variant bg-surface-container-lowest px-gutter-xl flex items-center justify-between gap-gutter-lg z-20">
              <div className="flex items-center gap-gutter-lg shrink-0">
                <div className="flex items-baseline gap-gutter-sm">
                  <span className="font-headline text-headline-md text-on-surface tracking-tight">
                    SthalSync
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface-variant">
                    URBAN INTEL
                  </span>
                </div>
                <div className="h-5 w-px bg-outline-variant hidden xl:block" />
                <div className="hidden xl:flex items-center gap-gutter-xs">
                  <MaterialIcon
                    name="near_me"
                    size={16}
                    className="text-primary"
                  />
                  <span className="font-label text-label-lg text-on-surface">
                    Bengaluru Central
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                    12.9716° N
                  </span>
                </div>
              </div>

              <div className="relative flex-1 max-w-md">
                <form
                  role="search"
                  onSubmit={(e) => e.preventDefault()}
                  className="relative w-full"
                >
                  <div className="flex items-center rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container px-gutter-md py-gutter-xs focus-within:border-primary focus-within:bg-surface-container-lowest dark:focus-within:bg-surface-container transition-colors duration-state-change">
                    <MaterialIcon
                      name="search"
                      size={18}
                      className="text-on-surface-variant mr-gutter-sm shrink-0"
                    />
                    <input
                      type="search"
                      value={headerQuery}
                      onChange={(e) => handleHeaderSearchChange(e.target.value)}
                      aria-label="Quick search parking destination"
                      placeholder="Jump to Church St, UB City, Rest House..."
                      className="w-full bg-transparent border-none p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
                    />
                  </div>
                </form>
              </div>

              <div className="flex items-center gap-gutter-sm shrink-0">
                <div
                  role="group"
                  aria-label="Vehicle type"
                  className="inline-flex rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-0.5"
                >
                  {VEHICLES.map(({ id, label, iconName }) => {
                    const active = vehicleMode === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setVehicleMode(id)}
                        className={cn(
                          'inline-flex items-center gap-gutter-xs px-gutter-md py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change',
                          active
                            ? 'bg-surface-container-lowest dark:bg-surface-container-high text-primary border border-outline-variant'
                            : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                        )}
                      >
                        <MaterialIcon name={iconName} size={16} />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={
                    isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'
                  }
                  aria-pressed={isDark}
                  title={
                    isDark
                      ? 'Graphite & Jade Dark Theme'
                      : 'Limestone & Teal Light Theme'
                  }
                  className="w-10 h-10 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container hover:bg-surface-container-low dark:hover:bg-surface-container-high text-on-surface flex items-center justify-center transition-colors duration-state-change"
                >
                  <MaterialIcon
                    name={isDark ? 'light_mode' : 'dark_mode'}
                    size={18}
                  />
                </button>

                <button
                  type="button"
                  onClick={handleToggleNotifications}
                  aria-label="Notifications"
                  className="relative w-10 h-10 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container hover:bg-surface-container-low dark:hover:bg-surface-container-high text-on-surface flex items-center justify-center transition-colors duration-state-change"
                >
                  <MaterialIcon name="notifications" size={20} />
                  {unreadAlerts ? (
                    <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-available" />
                  ) : null}
                </button>
              </div>
            </header>

            {/* Main Workspace: 460px Planning Column + Satellite Map & Destination Inspector */}
            <main className="flex-1 flex min-h-0 overflow-hidden">
              <RoutesPlanningPanel
                originText={originText}
                onOriginChange={setOriginText}
                onResetGps={handleResetGps}
                destQuery={destQuery}
                onDestQueryChange={setDestQuery}
                zones={visibleZones}
                selectedZone={selectedZone}
                onSelectZone={handleSelectZone}
                onSwapEndpoints={handleSwapEndpoints}
                preferences={preferences}
                onTogglePreference={handleTogglePreference}
                onCalculateRoute={runCalculationPulse}
                onCycleDemoState={handleCycleDemoState}
                uiState={uiState}
                onResetDemoState={handleResetDemoState}
                routeOptions={compatibleRoutes}
                selectedRouteId={activeRoute?.id ?? selectedRouteId}
                onSelectRoute={setSelectedRouteId}
              />

              <section
                aria-label="Navigation map and destination details"
                className="flex-1 flex flex-col min-w-0 min-h-0 bg-surface-container-low dark:bg-surface-container-lowest"
              >
                {navActive && activeRoute ? (
                  <div
                    role="region"
                    aria-label="Active turn-by-turn demo preview"
                    className="px-gutter-xl py-gutter-sm bg-primary text-on-primary flex items-center justify-between gap-gutter-md z-20 shrink-0 animate-surface-enter"
                  >
                    <div className="flex items-center gap-gutter-md min-w-0">
                      <MaterialIcon name="turn_right" size={24} />
                      <div className="min-w-0">
                        <span className="font-mono text-mono-sm opacity-85 block">
                          IN {activeRoute.maneuverDistance.toUpperCase()} · NEXT MANEUVER (DEMO)
                        </span>
                        <span className="font-title text-title-md font-bold block truncate">
                          {activeRoute.maneuverInstruction}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-gutter-sm shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenExternalMaps(selectedZone)}
                        className="inline-flex items-center gap-1 px-gutter-md py-1 rounded border border-on-primary/40 text-on-primary font-label text-label-sm hover:bg-primary-container transition-colors duration-state-change"
                      >
                        <span>Google Maps</span>
                        <MaterialIcon name="open_in_new" size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setNavActive(false)}
                        className="px-gutter-md py-1 rounded border border-on-primary/40 text-on-primary font-label text-label-sm hover:bg-primary-container transition-colors duration-state-change"
                      >
                        End Preview
                      </button>
                    </div>
                  </div>
                ) : null}

                <div className="relative flex-1 min-h-[360px] overflow-hidden border-b border-outline-variant">
                  <BengaluruMap
                    zones={visibleZones}
                    selectedZone={selectedZone}
                    onSelectZone={handleSelectZone}
                    showRestrictedZone={false}
                    showClusterBadge={false}
                    onClusterClick={() => {}}
                    isMobile={false}
                    onMapReady={handleMapReady}
                    variantMode="routes"
                    showStreetLabels={showStreetLabels}
                    routeOptions={compatibleRoutes}
                    selectedRoute={activeRoute}
                    showRoutesOnMap={showRoutesOnMap}
                    routesReversed={routesReversed}
                  />

                  <div
                    role="toolbar"
                    aria-label="Map controls"
                    className="absolute right-gutter-lg top-gutter-lg z-20 flex flex-col gap-gutter-xs"
                  >
                    <button
                      type="button"
                      onClick={handleZoomIn}
                      aria-label="Zoom in"
                      className="w-10 h-10 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low hover:bg-surface-container-low dark:hover:bg-surface-container-high text-on-surface flex items-center justify-center transition-colors duration-state-change"
                    >
                      <MaterialIcon name="add" size={20} />
                    </button>
                    <button
                      type="button"
                      onClick={handleZoomOut}
                      aria-label="Zoom out"
                      className="w-10 h-10 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low hover:bg-surface-container-low dark:hover:bg-surface-container-high text-on-surface flex items-center justify-center transition-colors duration-state-change"
                    >
                      <MaterialIcon name="remove" size={20} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowStreetLabels((prev) => !prev)}
                      aria-label="Toggle street labels"
                      aria-pressed={showStreetLabels}
                      className={cn(
                        'w-10 h-10 rounded border flex items-center justify-center transition-colors duration-state-change',
                        showStreetLabels
                          ? 'border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low text-primary hover:bg-surface-container-low dark:hover:bg-surface-container-high'
                          : 'border-primary bg-primary text-on-primary'
                      )}
                    >
                      <MaterialIcon name="layers" size={20} />
                    </button>
                    <button
                      type="button"
                      onClick={handleRecenter}
                      aria-label="Recenter route"
                      className="w-10 h-10 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low hover:bg-surface-container-low dark:hover:bg-surface-container-high text-primary flex items-center justify-center transition-colors duration-state-change"
                    >
                      <MaterialIcon name="my_location" size={20} />
                    </button>
                  </div>

                  <RoutesMapLegend />
                </div>

                <RoutesDesktopInspector
                  zone={selectedZone}
                  activeRoute={activeRoute}
                  navActive={navActive}
                  onToggleNavigation={handleToggleNavigation}
                  onViewParkingDetails={handleViewParkingDetails}
                />
              </section>
            </main>
          </div>
        </div>
      ) : (
        <div className="h-dvh min-h-[640px] flex flex-col bg-surface text-on-surface overflow-hidden">
          <header className="px-gutter-lg pt-gutter-md pb-gutter-sm bg-surface-container-lowest dark:bg-surface-container-low border-b border-outline-variant z-30 shrink-0 flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <div className="w-8 h-8 rounded bg-primary dark:bg-primary-container text-on-primary dark:text-on-primary-container dark:border dark:border-primary/30 flex items-center justify-center shrink-0">
                  <SthalSyncBrandMark size={18} variant="mobile" />
                </div>
                <div className="min-w-0">
                  <span className="font-headline text-headline-md text-on-surface block leading-none">
                    SthalSync
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface-variant block truncate mt-0.5">
                    BENGALURU CENTRAL
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-gutter-xs shrink-0">
                <button
                  type="button"
                  onClick={cycleVehicleMode}
                  aria-label={`Vehicle type: ${vehicleLabel}`}
                  className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-primary font-label text-label-sm"
                >
                  <MaterialIcon name={vehicleIconName} size={16} />
                  <span>{vehicleLabel}</span>
                </button>

                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={
                    isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'
                  }
                  aria-pressed={isDark}
                  className="w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface flex items-center justify-center"
                >
                  <MaterialIcon
                    name={isDark ? 'light_mode' : 'dark_mode'}
                    size={18}
                  />
                </button>

                <button
                  type="button"
                  onClick={handleToggleNotifications}
                  aria-label="Notifications"
                  className="relative w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface flex items-center justify-center"
                >
                  <MaterialIcon name="notifications" size={18} />
                  {unreadAlerts ? (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-available" />
                  ) : null}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1 relative">
              <div className="flex items-center justify-between rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container px-gutter-sm py-1">
                <div className="flex items-center gap-gutter-xs min-w-0">
                  <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                  <span className="font-mono text-mono-sm text-on-surface-variant shrink-0">
                    FROM
                  </span>
                  <span className="font-body text-body-sm text-on-surface truncate">
                    {originText}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleResetGps}
                  aria-label="Refresh GPS"
                  className="text-primary p-0.5 shrink-0"
                >
                  <MaterialIcon name="my_location" size={16} />
                </button>
              </div>

              <div ref={mobileDestRef} className="relative">
                <form
                  role="search"
                  onSubmit={(e) => e.preventDefault()}
                  className="flex items-center rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container px-gutter-sm py-1 focus-within:border-primary focus-within:bg-surface-container-lowest dark:focus-within:bg-surface-container"
                >
                  <MaterialIcon
                    name="local_parking"
                    size={16}
                    className="text-primary mr-gutter-xs shrink-0"
                  />
                  <input
                    type="search"
                    value={destQuery}
                    onFocus={() => setMobileDropdownOpen(true)}
                    onChange={(e) => {
                      setDestQuery(e.target.value);
                      setMobileDropdownOpen(true);
                    }}
                    aria-label="Destination parking zone"
                    autoComplete="off"
                    className="w-full bg-transparent border-none p-0 font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
                  />
                  <button
                    type="button"
                    onClick={handleSwapEndpoints}
                    aria-label="Swap origin and destination"
                    className="text-on-surface-variant p-0.5 shrink-0 ml-1"
                  >
                    <MaterialIcon name="swap_vert" size={16} />
                  </button>
                </form>

                {mobileDropdownOpen ? (
                  <ul
                    role="listbox"
                    aria-label="Parking destinations"
                    className="absolute left-0 right-0 top-full mt-1 border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-high rounded divide-y divide-outline-variant z-40 max-h-52 overflow-y-auto"
                  >
                    {visibleZones.map((z) => (
                      <li
                        key={z.id}
                        role="option"
                        aria-selected={z.id === selectedZone.id}
                        onClick={() => {
                          handleSelectZone(z.id);
                          setMobileDropdownOpen(false);
                        }}
                        className="flex items-center justify-between px-gutter-md py-gutter-xs hover:bg-surface-container-low dark:hover:bg-surface-container-highest cursor-pointer"
                      >
                        <span className="font-body text-body-sm text-on-surface truncate pr-2">
                          {z.title}
                        </span>
                        <span
                          className={cn(
                            'font-mono text-mono-sm shrink-0',
                            z.status === 'unknown'
                              ? 'text-unknown'
                              : z.status === 'occupied'
                                ? 'text-occupied'
                                : 'text-available'
                          )}
                        >
                          {z.savedStatusLabel}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </div>
          </header>

          <main className="flex-1 relative bg-surface-container-low dark:bg-surface-container-lowest min-h-[240px] overflow-hidden">
            <BengaluruMap
              zones={visibleZones}
              selectedZone={selectedZone}
              onSelectZone={handleSelectZone}
              showRestrictedZone={false}
              showClusterBadge={false}
              onClusterClick={() => {}}
              isMobile
              onMapReady={handleMapReady}
              variantMode="routes"
              showStreetLabels={showStreetLabels}
              routeOptions={compatibleRoutes}
              selectedRoute={activeRoute}
              showRoutesOnMap={showRoutesOnMap}
              routesReversed={routesReversed}
            />

            {activeRoute ? (
              <div className="absolute left-gutter-md top-gutter-md z-20 rounded border border-primary bg-surface-container-lowest dark:bg-surface-container-low px-gutter-sm py-1 flex items-center gap-1.5 pointer-events-none">
                <MaterialIcon
                  name="alt_route"
                  size={14}
                  className="text-primary"
                />
                <span className="font-mono text-mono-sm text-primary tabular-nums">
                  {activeRoute.eta.toUpperCase()} ·{' '}
                  {activeRoute.distance.toUpperCase()} · DEMO
                </span>
              </div>
            ) : null}

            <div
              role="toolbar"
              aria-label="Map controls"
              className="absolute right-gutter-md bottom-gutter-md z-20 flex flex-col gap-gutter-xs"
            >
              <button
                type="button"
                onClick={handleZoomIn}
                aria-label="Zoom in"
                className="w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low text-on-surface flex items-center justify-center"
              >
                <MaterialIcon name="add" size={18} />
              </button>
              <button
                type="button"
                onClick={handleRecenter}
                aria-label="Recenter map"
                className="w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low text-primary flex items-center justify-center"
              >
                <MaterialIcon name="my_location" size={18} />
              </button>
              <button
                type="button"
                onClick={() => setShowStreetLabels((prev) => !prev)}
                aria-label="Map layers"
                aria-pressed={showStreetLabels}
                className={cn(
                  'w-9 h-9 rounded border flex items-center justify-center',
                  showStreetLabels
                    ? 'border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low text-on-surface'
                    : 'border-primary bg-primary text-on-primary'
                )}
              >
                <MaterialIcon name="layers" size={18} />
              </button>
            </div>
          </main>

          <RoutesMobileSheet
            zone={selectedZone}
            routeOptions={compatibleRoutes}
            selectedRoute={activeRoute}
            onSelectRoute={setSelectedRouteId}
            navActive={navActive}
            onToggleNavigation={handleToggleNavigation}
            onOpenExternalMaps={handleOpenExternalMaps}
          />

          <MobileBottomNav
            activeSection={permitsOpen ? 'permits' : 'routes'}
            onSelectSection={() => {}}
            onOpenPermits={() => setPermitsOpen(true)}
          />
        </div>
      )}

      <NotificationsPopover
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        alerts={alerts}
        onSelectZone={handleSelectZone}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />

      <PermitWalletModal
        open={permitsOpen}
        onClose={() => setPermitsOpen(false)}
        zones={catalogZones}
      />

      <ToastBanner message={toastMessage} onDismiss={dismissToast} />
    </>
  );
}
