import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type L from 'leaflet';
import { useNavigate } from 'react-router-dom';
import { SthalSyncBrandMark } from '@/assets/SthalSyncBrandMark';
import { DriverAccountModal } from '@/components/DriverAccountModal';
import { DriverMobileDrawer, LeftNavRail } from '@/components/layout/LeftNavRail';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { NagpurMap } from '@/components/map/NagpurMap';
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
  DEFAULT_DESKTOP_ZOOM,
  DEFAULT_MOBILE_ZOOM,
  DESKTOP_MAP_CENTER,
  MOBILE_MAP_CENTER,
} from '@/data/nagpurCartography';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import {
  fetchNagpurOsrmRoutes,
  requestNagpurGpsLocation,
  type GpsPermissionState,
} from '@/services/routingService';
import type {
  DemoRouteOption,
  LatLngTuple,
  ParkingZone,
  RoutePlannerState,
  RoutePreferenceId,
  VehicleMode,
} from '@/types/parking';
import { cn } from '@/utils/cn';
import {
  buildGoogleMapsDirectionsUrl,
  buildOpenStreetMapDirectionsUrl,
} from '@/utils/parkingFilters';

const DEFAULT_ORIGIN_LABEL = 'Nagpur Zero Mile Anchor (21.1458° N, 79.0882° E)';

const VEHICLES: Array<{ id: VehicleMode; label: string; iconName: string }> = [
  { id: 'car', label: '4W', iconName: 'directions_car' },
  { id: 'bike', label: '2W', iconName: 'two_wheeler' },
  { id: 'ev', label: 'EV', iconName: 'electric_bolt' },
];

export function RoutesPage() {
  const navigate = useNavigate();
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const isMobile = !isDesktop;
  const mapRef = useRef<L.Map | null>(null);
  const mobileDestRef = useRef<HTMLDivElement | null>(null);

  const { isDark, toggleTheme } = useTheme();
  const {
    catalogZones,
    zonesLoading,
    zonesError,
    refreshZones,
    userLocation,
    setUserLocation,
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

  const selectedZone = useMemo<ParkingZone | null>(() => {
    return (
      visibleZones.find((z) => z.id === selectedZoneId) ??
      visibleZones[0] ??
      catalogZones[0] ??
      null
    );
  }, [catalogZones, selectedZoneId, visibleZones]);

  const [gpsStatus, setGpsStatus] = useState<GpsPermissionState>('idle');
  const [gpsMessage, setGpsMessage] = useState<string | null>(null);
  const [originText, setOriginText] = useState(DEFAULT_ORIGIN_LABEL);
  const [destQuery, setDestQuery] = useState(selectedZone?.title ?? '');
  const [headerQuery, setHeaderQuery] = useState('');
  const [routesReversed, setRoutesReversed] = useState(false);

  const [computedRoutes, setComputedRoutes] = useState<DemoRouteOption[]>([]);
  const [routeWarning, setRouteWarning] = useState<string | null>(null);
  const [selectedRouteId, setSelectedRouteId] =
    useState<DemoRouteOption['id']>('fastest');
  const [preferences, setPreferences] = useState<
    Record<RoutePreferenceId, boolean>
  >({
    verified: false,
    tolls: false,
    wide: false,
  });
  const [uiState, setUiState] = useState<RoutePlannerState>('ready');
  const [showStreetLabels, setShowStreetLabels] = useState(true);
  const [mobileDropdownOpen, setMobileDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [permitsOpen, setPermitsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const effectiveOrigin: LatLngTuple = useMemo(
    () => userLocation ?? DESKTOP_MAP_CENTER,
    [userLocation]
  );

  const handleRequestGps = useCallback(async () => {
    setGpsStatus('locating');
    const result = await requestNagpurGpsLocation();
    setGpsStatus(result.status);
    setGpsMessage(result.message);
    if (result.status === 'granted' && result.coords) {
      setUserLocation(result.coords);
      setOriginText(
        `Your Nagpur GPS (${result.coords[0].toFixed(4)}° N, ${result.coords[1].toFixed(4)}° E)`
      );
      mapRef.current?.flyTo(result.coords, 14, { duration: 0.25 });
    } else if (result.status === 'outside-nagpur') {
      setUserLocation(null);
      setOriginText(DEFAULT_ORIGIN_LABEL);
    } else {
      setUserLocation(null);
      setOriginText(DEFAULT_ORIGIN_LABEL);
    }
    showToast(result.message);
  }, [setUserLocation, showToast]);

  // Attempt browser GPS lookup once when entering Routes if not already set
  useEffect(() => {
    if (userLocation) {
      setGpsStatus('granted');
      setOriginText(
        `Your Nagpur GPS (${userLocation[0].toFixed(4)}° N, ${userLocation[1].toFixed(4)}° E)`
      );
    } else if (gpsStatus === 'idle') {
      void requestNagpurGpsLocation().then((result) => {
        setGpsStatus(result.status);
        setGpsMessage(result.message);
        if (result.status === 'granted' && result.coords) {
          setUserLocation(result.coords);
          setOriginText(
            `Your Nagpur GPS (${result.coords[0].toFixed(4)}° N, ${result.coords[1].toFixed(4)}° E)`
          );
        }
      });
    }
  }, [gpsStatus, setUserLocation, userLocation]);

  const computeRouteForZone = useCallback(
    async (zone: ParkingZone | null, reversed: boolean) => {
      if (!zone) {
        setComputedRoutes([]);
        setRouteWarning(null);
        return;
      }
      setUiState('calculating');
      const result = await fetchNagpurOsrmRoutes(effectiveOrigin, zone, reversed);
      setComputedRoutes(result.routes);
      setRouteWarning(result.warning);
      setSelectedRouteId((prev) =>
        result.routes.some((r) => r.id === prev)
          ? prev
          : result.routes[0]?.id ?? 'fastest'
      );
      setUiState('ready');
    },
    [effectiveOrigin]
  );

  useEffect(() => {
    void computeRouteForZone(selectedZone, routesReversed);
  }, [selectedZone?.id, routesReversed, computeRouteForZone]);

  useEffect(() => {
    if (!routesReversed) {
      setDestQuery(selectedZone?.title ?? '');
    }
  }, [routesReversed, selectedZone?.title]);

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
    return computedRoutes.filter((opt) => {
      if (preferences.wide && !opt.wideEntryCompatible) return false;
      return true;
    });
  }, [computedRoutes, preferences.wide]);

  const activeRoute = useMemo<DemoRouteOption | null>(() => {
    if (compatibleRoutes.length === 0) return null;
    return (
      compatibleRoutes.find((r) => r.id === selectedRouteId) ??
      compatibleRoutes[0]
    );
  }, [compatibleRoutes, selectedRouteId]);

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
    const center = userLocation ?? (isMobile ? MOBILE_MAP_CENTER : DESKTOP_MAP_CENTER);
    const zoom = userLocation ? 14 : isMobile ? DEFAULT_MOBILE_ZOOM : DEFAULT_DESKTOP_ZOOM;
    mapRef.current?.flyTo(center, zoom, { duration: 0.25 });
    showToast(
      userLocation
        ? 'Centered route map on your Nagpur GPS location.'
        : 'Centered route map on Nagpur Zero Mile.'
    );
  }, [isMobile, showToast, userLocation]);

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

  const handleSwapEndpoints = useCallback(() => {
    setRoutesReversed((prev) => !prev);
    showToast('Reversed approach direction.');
  }, [showToast]);

  const handleTogglePreference = useCallback((pref: RoutePreferenceId) => {
    setPreferences((prev) => ({
      ...prev,
      [pref]: !prev[pref],
    }));
  }, []);

  const handleOpenGoogleMaps = useCallback(
    (zone: ParkingZone) => {
      const url = buildGoogleMapsDirectionsUrl(zone, userLocation);
      window.open(url, '_blank', 'noopener,noreferrer');
      showToast(`Opened Google Maps directions to ${zone.title}.`);
    },
    [showToast, userLocation]
  );

  const handleOpenOsmDirections = useCallback(
    (zone: ParkingZone) => {
      const url = buildOpenStreetMapDirectionsUrl(zone, userLocation);
      window.open(url, '_blank', 'noopener,noreferrer');
      showToast(`Opened OpenStreetMap directions to ${zone.title}.`);
    },
    [showToast, userLocation]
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

  const showRoutesOnMap = compatibleRoutes.length > 0;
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
        <div className="min-h-screen md:h-screen flex bg-surface text-on-surface overflow-x-hidden">
          <LeftNavRail
            activeSection={permitsOpen ? 'permits' : 'routes'}
            onSelectSection={() => {}}
            onOpenPermits={() => setPermitsOpen(true)}
            onOpenAccount={() => setAccountOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
            {/* Top Contextual Telemetry Header */}
            <header className="h-16 shrink-0 border-b border-outline-variant bg-surface-container-lowest px-4 lg:px-gutter-xl flex items-center justify-between gap-3 lg:gap-gutter-lg z-20">
              <div className="flex items-center gap-3 lg:gap-gutter-lg shrink-0">
                <div className="flex items-baseline gap-gutter-sm">
                  <span className="font-headline text-headline-md text-on-surface tracking-tight">
                    SthalSync
                  </span>
                  <span className="hidden lg:inline font-mono text-mono-sm text-on-surface-variant">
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
                    Nagpur, MH
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                    21.1458° N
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
                      aria-label="Quick search Nagpur parking destination"
                      placeholder="Jump to Sitabuldi, Sadar, Dharampeth..."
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

            {/* Main Workspace */}
            <main className="flex-1 flex min-h-0 overflow-hidden">
              {zonesLoading && catalogZones.length === 0 ? (
                <aside className="w-[460px] shrink-0 border-r border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-gutter-xl flex flex-col justify-center gap-gutter-sm">
                  <div className="flex items-center gap-2 text-primary">
                    <MaterialIcon name="progress_activity" size={18} className="spin-icon" />
                    <span className="font-mono text-mono-sm">LOADING NAGPUR DESTINATIONS</span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Synchronizing verified Nagpur parking locations from backend...
                  </p>
                </aside>
              ) : zonesError ? (
                <aside className="w-[460px] shrink-0 border-r border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-gutter-xl flex flex-col justify-center gap-gutter-sm">
                  <span className="font-mono text-mono-sm text-restricted">
                    BACKEND UNAVAILABLE
                  </span>
                  <h1 className="font-headline text-headline-md text-on-surface">
                    Unable to Load Nagpur Destinations
                  </h1>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {zonesError}
                  </p>
                  <button
                    type="button"
                    onClick={() => void refreshZones()}
                    className="w-fit px-gutter-md py-1.5 rounded bg-primary text-on-primary font-label text-label-sm"
                  >
                    Retry
                  </button>
                </aside>
              ) : selectedZone ? (
                <RoutesPlanningPanel
                  originText={originText}
                  onOriginChange={setOriginText}
                  gpsStatus={gpsStatus}
                  gpsMessage={gpsMessage}
                  onRequestGps={() => void handleRequestGps()}
                  destQuery={destQuery}
                  onDestQueryChange={setDestQuery}
                  zones={visibleZones}
                  selectedZone={selectedZone}
                  onSelectZone={handleSelectZone}
                  onSwapEndpoints={handleSwapEndpoints}
                  preferences={preferences}
                  onTogglePreference={handleTogglePreference}
                  onCalculateRoute={() =>
                    void computeRouteForZone(selectedZone, routesReversed)
                  }
                  uiState={uiState}
                  routeWarning={routeWarning}
                  routeOptions={compatibleRoutes}
                  selectedRouteId={activeRoute?.id ?? selectedRouteId}
                  onSelectRoute={setSelectedRouteId}
                />
              ) : (
                <aside className="w-[460px] shrink-0 border-r border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-gutter-xl flex flex-col justify-center gap-gutter-sm">
                  <span className="font-mono text-mono-sm text-unknown">
                    NAGPUR INVENTORY EMPTY
                  </span>
                  <h1 className="font-headline text-headline-md text-on-surface">
                    No Nagpur Destinations Available
                  </h1>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Add verified Nagpur parking locations in the backend database before planning route approaches.
                  </p>
                </aside>
              )}

              <section
                aria-label="Navigation map and destination details"
                className="flex-1 flex flex-col min-w-0 min-h-0 bg-surface-container-low dark:bg-surface-container-lowest"
              >
                <div className="relative flex-1 min-h-[360px] overflow-hidden border-b border-outline-variant">
                  <NagpurMap
                    zones={visibleZones}
                    selectedZone={selectedZone}
                    onSelectZone={handleSelectZone}
                    userLocation={userLocation}
                    isMobile={false}
                    onMapReady={handleMapReady}
                    variantMode="routes"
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
                      aria-label="Toggle map overlay"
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

                {selectedZone ? (
                  <RoutesDesktopInspector
                    zone={selectedZone}
                    activeRoute={activeRoute}
                    originCoords={userLocation}
                    onOpenGoogleMaps={handleOpenGoogleMaps}
                    onOpenOsmDirections={handleOpenOsmDirections}
                    onViewParkingDetails={handleViewParkingDetails}
                  />
                ) : null}
              </section>
            </main>
          </div>
        </div>
      ) : (
        <div className="h-dvh min-h-[640px] flex flex-col bg-surface text-on-surface overflow-hidden">
          <header className="px-gutter-lg pt-gutter-md pb-gutter-sm bg-surface-container-lowest dark:bg-surface-container-low border-b border-outline-variant z-30 shrink-0 flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(true)}
                  aria-label="Open navigation menu"
                  aria-expanded={mobileDrawerOpen}
                  className="w-9 h-9 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface flex items-center justify-center shrink-0 hover:border-primary transition-colors duration-state-change"
                >
                  <MaterialIcon name="menu" size={20} />
                </button>
                <div className="w-8 h-8 rounded bg-primary dark:bg-primary-container text-on-primary dark:text-on-primary-container dark:border dark:border-primary/30 flex items-center justify-center shrink-0">
                  <SthalSyncBrandMark size={18} variant="mobile" />
                </div>
                <div className="min-w-0">
                  <span className="font-headline text-headline-md text-on-surface block leading-none">
                    SthalSync
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface-variant block truncate mt-0.5">
                    NAGPUR · MAHARASHTRA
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

                <button
                  type="button"
                  onClick={() => setAccountOpen(true)}
                  aria-label="Driver account and reports"
                  className="w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-primary flex items-center justify-center"
                >
                  <MaterialIcon name="person" size={18} />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1 relative">
              <div className="flex items-center justify-between rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container px-gutter-sm py-1">
                <div className="flex items-center gap-gutter-xs min-w-0">
                  <span
                    className={cn(
                      'w-2 h-2 rounded-full shrink-0',
                      gpsStatus === 'granted' ? 'bg-available' : 'bg-primary'
                    )}
                  />
                  <span className="font-mono text-mono-sm text-on-surface-variant shrink-0">
                    FROM
                  </span>
                  <span className="font-body text-body-sm text-on-surface truncate">
                    {originText}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRequestGps()}
                  aria-label="Request browser GPS"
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
                        aria-selected={z.id === selectedZone?.id}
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
            <NagpurMap
              zones={visibleZones}
              selectedZone={selectedZone}
              onSelectZone={handleSelectZone}
              userLocation={userLocation}
              isMobile
              onMapReady={handleMapReady}
              variantMode="routes"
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
                  {activeRoute.eta.toUpperCase()} · {activeRoute.distance.toUpperCase()} ·{' '}
                  {activeRoute.tag}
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

          {selectedZone ? (
            <RoutesMobileSheet
              zone={selectedZone}
              routeOptions={compatibleRoutes}
              selectedRoute={activeRoute}
              onSelectRoute={setSelectedRouteId}
              onOpenGoogleMaps={handleOpenGoogleMaps}
              onOpenOsmDirections={handleOpenOsmDirections}
            />
          ) : (
            <section className="bg-surface-container-lowest dark:bg-surface-container-low border-t border-outline-variant px-gutter-lg py-gutter-md">
              <span className="font-title text-title-md text-on-surface block">
                {zonesError ? 'Backend Unavailable' : 'No verified Nagpur destinations'}
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                {zonesError ||
                  'Add Nagpur parking locations in the backend database to plan route approaches.'}
              </span>
            </section>
          )}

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

      <DriverAccountModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
      />

      {isMobile ? (
        <DriverMobileDrawer
          open={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          activeSection={permitsOpen ? 'permits' : 'routes'}
          onSelectSection={() => {}}
          onOpenPermits={() => setPermitsOpen(true)}
          onOpenAccount={() => setAccountOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      ) : null}

      <ToastBanner message={toastMessage} onDismiss={dismissToast} />
    </>
  );
}
