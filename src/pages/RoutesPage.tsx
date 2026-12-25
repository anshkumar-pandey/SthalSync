import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import bgFutalaLake from '@/assets/landing/bg_futala_lake.jpg';
import { SthalSyncBrandMark } from '@/assets/SthalSyncBrandMark';
import { DriverAccountModal } from '@/components/DriverAccountModal';
import { HeritageAmbientBackground } from '@/components/HeritageAmbientBackground';
import { DriverMobileDrawer, LeftNavRail } from '@/components/layout/LeftNavRail';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import type { SthalSyncMapController } from '@/components/map/GoogleMapsView';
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
import { ThemeModeSelector } from '@/components/ThemeModeSelector';
import { useParking } from '@/context/ParkingContext';
import {
  DEFAULT_DESKTOP_ZOOM,
  DEFAULT_MOBILE_ZOOM,
  DESKTOP_MAP_CENTER,
  MOBILE_MAP_CENTER,
} from '@/data/nagpurCartography';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import {
  computeNagpurApproachOptions,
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
import { buildGoogleMapsDirectionsUrl } from '@/utils/parkingFilters';

const DEFAULT_ORIGIN_LABEL = 'Nagpur Zero Mile Anchor (21.1458° N, 79.0882° E)';

const VEHICLES: Array<{ id: VehicleMode; label: string; iconName: string }> = [
  { id: 'car', label: '4W', iconName: 'directions_car' },
  { id: 'bike', label: '2W', iconName: 'two_wheeler' },
  { id: 'ev', label: 'EV', iconName: 'electric_bolt' },
];

export function RoutesPage() {
  const navigate = useNavigate();
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const isWideDesktop = useMediaQuery('(min-width: 1024px)');
  const isMobile = !isDesktop;
  const mapRef = useRef<SthalSyncMapController | null>(null);
  const mobileDestRef = useRef<HTMLDivElement | null>(null);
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
      mapRef.current?.flyTo(result.coords, 14);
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
      const result = computeNagpurApproachOptions(effectiveOrigin, zone, reversed);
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

  const handleMapReady = useCallback((map: SthalSyncMapController) => {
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
    mapRef.current?.flyTo(center, zoom);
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
          mapRef.current.panTo(target.coordinates);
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
        <div className="min-h-screen md:h-screen flex bg-aurora-bg text-aurora-text font-aurora-body overflow-x-hidden">
          <LeftNavRail
            activeSection={permitsOpen ? 'permits' : 'routes'}
            onSelectSection={() => {}}
            onOpenPermits={() => setPermitsOpen(true)}
            onOpenAccount={() => setAccountOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
            {/* Top Contextual Telemetry Header */}
            <header className="h-16 shrink-0 border-b border-aurora-border bg-aurora-panel/90 backdrop-blur-xl px-4 lg:px-gutter-xl flex items-center justify-between gap-3 lg:gap-gutter-lg z-20 font-aurora-body">
              <div className="flex items-center gap-3 lg:gap-gutter-lg shrink-0">
                <div className="flex items-baseline gap-gutter-sm">
                  <span className="font-aurora-display font-bold text-[17px] text-aurora-text tracking-tight">
                    SthalSync
                  </span>
                  <span className="hidden lg:inline font-aurora-mono text-[11px] text-aurora-muted">
                    URBAN INTEL
                  </span>
                </div>
                <div className="h-5 w-px bg-aurora-border hidden xl:block" />
                <div className="hidden xl:flex items-center gap-gutter-xs">
                  <span className="w-2 h-2 rounded-full bg-[#1F6FB8] dark:bg-brand-blue" />
                  <span className="font-aurora-body font-semibold text-[13px] text-aurora-text">
                    Nagpur, MH
                  </span>
                  <span className="font-aurora-mono text-[11px] text-aurora-muted tabular-nums">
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
                  <div className="flex items-center rounded-full border border-aurora-border bg-aurora-input/90 px-gutter-md py-1.5 focus-within:border-[#1F6FB8] dark:focus-within:border-brand-blue focus-within:bg-aurora-panel transition-colors duration-state-change shadow-sm">
                    <MaterialIcon
                      name="search"
                      size={18}
                      className="text-aurora-muted mr-gutter-sm shrink-0"
                    />
                    <input
                      type="search"
                      value={headerQuery}
                      onChange={(e) => handleHeaderSearchChange(e.target.value)}
                      aria-label="Quick search Nagpur parking destination"
                      placeholder={
                        isWideDesktop
                          ? 'Jump to Sitabuldi, Sadar, Dharampeth...'
                          : 'Jump to Nagpur zone...'
                      }
                      className="w-full bg-transparent border-none p-0 font-aurora-body text-[13px] text-aurora-text placeholder:text-aurora-muted focus:outline-none focus:ring-0"
                    />
                  </div>
                </form>
              </div>

              <div className="flex items-center gap-gutter-sm shrink-0">
                <div
                  role="group"
                  aria-label="Vehicle type"
                  className="inline-flex rounded-full border border-aurora-border bg-aurora-card/85 p-0.5"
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
                          'inline-flex items-center gap-gutter-xs px-3 py-1 rounded-full font-aurora-mono text-[11.5px] font-semibold transition-colors duration-state-change',
                          active
                            ? 'bg-[#1F6FB8] text-white dark:bg-brand-blue dark:text-[#00253A] shadow-sm'
                            : 'text-aurora-muted hover:text-aurora-text border border-transparent'
                        )}
                      >
                        <MaterialIcon name={iconName} size={15} />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                <ThemeModeSelector variant="pill" />

                <button
                  type="button"
                  onClick={handleToggleNotifications}
                  aria-label="Notifications"
                  className="relative w-9 h-9 rounded-full border border-aurora-border bg-aurora-panel/90 text-aurora-text hover:border-border-hover flex items-center justify-center transition-colors duration-state-change"
                >
                  <MaterialIcon name="notifications" size={18} />
                  {unreadAlerts ? (
                    <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-brand-blue" />
                  ) : null}
                </button>
              </div>
            </header>

            {/* Main Workspace */}
            <main className="flex-1 flex min-h-0 overflow-hidden">
              {zonesLoading && catalogZones.length === 0 ? (
                <aside className="relative overflow-hidden w-[310px] lg:w-[390px] xl:w-[420px] shrink-0 border-r border-aurora-border bg-aurora-panel/90 backdrop-blur-xl p-gutter-xl flex flex-col justify-center gap-gutter-sm font-aurora-body">
                  <HeritageAmbientBackground
                    preset="driver-routes"
                    placement="contained"
                    scrimMode="panel"
                  />
                  <div className="relative z-10 flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-[#1F6FB8] dark:text-brand-blue">
                      <MaterialIcon name="progress_activity" size={18} className="spin-icon" />
                      <span className="font-aurora-mono text-[11px] font-semibold">
                        LOADING NAGPUR DESTINATIONS
                      </span>
                    </div>
                    <p className="font-aurora-body text-body-sm text-aurora-muted">
                      Synchronizing verified Nagpur parking locations from backend...
                    </p>
                  </div>
                </aside>
              ) : zonesError ? (
                <aside className="relative overflow-hidden w-[310px] lg:w-[390px] xl:w-[420px] shrink-0 border-r border-aurora-border bg-aurora-panel/90 backdrop-blur-xl p-gutter-xl flex flex-col justify-center gap-gutter-sm font-aurora-body">
                  <HeritageAmbientBackground
                    preset="driver-routes"
                    placement="contained"
                    scrimMode="panel"
                  />
                  <div className="relative z-10 flex flex-col gap-2.5">
                    <span className="font-aurora-mono text-[11px] font-semibold text-restricted">
                      BACKEND UNAVAILABLE
                    </span>
                    <h1 className="font-aurora-display font-bold text-headline-md text-aurora-text">
                      Unable to Load Nagpur Destinations
                    </h1>
                    <p className="font-aurora-body text-body-sm text-aurora-muted">
                      {zonesError}
                    </p>
                    <button
                      type="button"
                      onClick={() => void refreshZones()}
                      className="w-fit px-4 py-2 rounded-full bg-[#1F6FB8] hover:bg-[#195E9D] text-white dark:bg-brand-blue dark:hover:bg-[#5AC8FF] dark:text-[#00253A] font-aurora-body font-semibold text-[13px] shadow-sm transition-colors duration-state-change"
                    >
                      Retry
                    </button>
                  </div>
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
                <aside
                  aria-label="Route planning and empty destination status"
                  className="relative overflow-hidden w-[310px] lg:w-[390px] xl:w-[420px] shrink-0 border-r border-aurora-border bg-aurora-panel/90 backdrop-blur-xl flex flex-col justify-between min-h-0 font-aurora-body"
                >
                  <HeritageAmbientBackground
                    preset="driver-routes"
                    placement="contained"
                    scrimMode="panel"
                  />

                  <div className="relative z-10 flex-1 overflow-y-auto px-5 pt-5 pb-4 flex flex-col gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h1 className="font-aurora-display font-bold text-[22px] leading-[26px] text-aurora-text">
                          Nagpur Routes
                        </h1>
                        <span className="font-aurora-mono text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[#1F6FB8]/15 dark:bg-brand-blue/15 border border-[#1F6FB8]/30 dark:border-brand-blue/35 text-[#1F6FB8] dark:text-brand-blue">
                          GOOGLE MAPS
                        </span>
                      </div>
                      <p className="font-aurora-body text-[12.5px] text-aurora-muted leading-relaxed">
                        Preview Nagpur parking coordinates and launch driving directions in Google Maps.
                      </p>
                    </div>

                    {/* Origin & Destination Capsules */}
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center rounded-full border border-aurora-border bg-aurora-input/95 px-3.5 py-2 focus-within:border-[#1F6FB8] dark:focus-within:border-brand-blue">
                        <span
                          className={cn(
                            'w-2.5 h-2.5 rounded-full mr-2.5 shrink-0',
                            gpsStatus === 'granted' ? 'bg-available' : 'bg-[#1F6FB8] dark:bg-brand-blue'
                          )}
                        />
                        <input
                          type="text"
                          value={originText}
                          onChange={(e) => setOriginText(e.target.value)}
                          aria-label="Starting location"
                          className="w-full bg-transparent border-none p-0 font-aurora-body text-[12.5px] text-aurora-text placeholder:text-aurora-muted focus:outline-none focus:ring-0"
                        />
                        <button
                          type="button"
                          onClick={() => void handleRequestGps()}
                          aria-label="Request browser GPS location"
                          title="Use my browser GPS location"
                          className="text-[#1F6FB8] dark:text-brand-blue p-1 rounded-full ml-1 shrink-0 hover:bg-aurora-card"
                        >
                          <MaterialIcon
                            name={gpsStatus === 'locating' ? 'progress_activity' : 'my_location'}
                            size={16}
                            className={gpsStatus === 'locating' ? 'spin-icon' : undefined}
                          />
                        </button>
                      </div>

                      <div className="flex items-center rounded-full border border-aurora-border bg-aurora-input/70 px-3.5 py-2 opacity-65">
                        <MaterialIcon
                          name="local_parking"
                          size={16}
                          className="text-aurora-muted mr-2.5 shrink-0"
                        />
                        <input
                          type="text"
                          value=""
                          readOnly
                          disabled
                          placeholder="Awaiting verified Nagpur destinations..."
                          aria-label="Destination parking zone unavailable"
                          className="w-full bg-transparent border-none p-0 font-aurora-body text-[12.5px] text-aurora-muted placeholder:text-aurora-muted focus:outline-none focus:ring-0 cursor-not-allowed"
                        />
                        <button
                          type="button"
                          disabled
                          aria-label="Swap origin and destination unavailable"
                          title="Destination required before swapping"
                          className="text-aurora-muted p-1 rounded-full ml-1 shrink-0 opacity-50 cursor-not-allowed"
                        >
                          <MaterialIcon name="swap_vert" size={16} />
                        </button>
                      </div>
                    </div>

                    {/* Filters (Disabled while inventory empty) & Refresh CTA */}
                    <div className="flex flex-col gap-2.5">
                      <div
                        role="group"
                        aria-label="Destination filters unavailable"
                        className="flex items-center gap-2 flex-wrap opacity-55"
                      >
                        <button
                          type="button"
                          disabled
                          aria-disabled="true"
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full font-aurora-body font-semibold text-[12px] border border-aurora-border bg-aurora-panel/90 text-aurora-muted cursor-not-allowed"
                        >
                          <MaterialIcon name="verified" size={14} />
                          <span>Verified Legal Only</span>
                        </button>
                        <button
                          type="button"
                          disabled
                          aria-disabled="true"
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full font-aurora-body font-semibold text-[12px] border border-aurora-border bg-aurora-panel/90 text-aurora-muted cursor-not-allowed"
                        >
                          <span>Off-Street / Covered</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => void refreshZones()}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#1F6FB8] hover:bg-[#195E9D] text-white dark:bg-brand-blue dark:hover:bg-[#5AC8FF] dark:text-[#00253A] font-aurora-body font-semibold text-[13.5px] shadow-sm transition-colors duration-state-change"
                      >
                        <MaterialIcon name="refresh" size={18} />
                        <span>Refresh Nagpur Destinations</span>
                      </button>
                    </div>

                    {/* Seamless Futala Lake Heritage Empty Destinations Card */}
                    <div className="relative overflow-hidden rounded-2xl aurora-glass-card p-5 flex flex-col gap-2.5">
                      <img
                        src={bgFutalaLake}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.26] dark:opacity-[0.24]"
                      />
                      <div className="pointer-events-none select-none absolute inset-0 bg-gradient-to-br from-[#FBFDFC]/85 via-[#FBFDFC]/70 to-[#F5FAF7]/90 dark:from-[#101B27]/90 dark:via-[#101B27]/70 dark:to-[#080F17]/90" />

                      <div className="relative z-10 flex flex-col gap-2">
                        <span className="w-fit inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-amber-accent/35 bg-amber-container/85 dark:bg-brand-amber/15 font-aurora-mono text-[10.5px] font-semibold text-on-amber-container dark:text-brand-amber">
                          Nagpur Inventory Empty
                        </span>
                        <h2 className="font-aurora-display font-bold text-[16px] text-aurora-text leading-snug">
                          No Nagpur Destinations Available
                        </h2>
                        <p className="font-aurora-body text-[12px] text-aurora-muted leading-relaxed">
                          {catalogZones.length === 0
                            ? 'Add verified Nagpur parking locations in the backend database before planning route approaches.'
                            : 'No parking destinations match your active Verified Legal or Off-Street filters.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="relative z-10 px-5 py-3 border-t border-aurora-border bg-aurora-panel/80 backdrop-blur-md flex items-center justify-between gap-2 shrink-0">
                    <div>
                      <span className="font-aurora-mono text-[10px] tracking-wider text-aurora-muted block">
                        ROUTE INVENTORY STATUS
                      </span>
                      <span className="font-aurora-body font-semibold text-[12.5px] text-aurora-text">
                        0 Active Approaches
                      </span>
                    </div>
                    <span className="font-aurora-mono text-[10px] px-2 py-0.5 rounded-full border border-amber-accent/35 bg-amber-container/75 dark:bg-brand-amber/15 text-on-amber-container dark:text-brand-amber">
                      CITRUS BELT · NAGPUR
                    </span>
                  </div>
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
                    className="absolute right-gutter-lg bottom-gutter-lg z-20 flex flex-col gap-gutter-xs items-end"
                  >
                    <div className="flex flex-col rounded-2xl border border-aurora-border aurora-pill-chrome shadow-lg divide-y divide-aurora-border overflow-hidden">
                      <button
                        type="button"
                        onClick={handleZoomIn}
                        aria-label="Zoom in"
                        className="w-10 h-10 flex items-center justify-center text-aurora-text hover:bg-aurora-card/80 transition-colors duration-state-change"
                      >
                        <MaterialIcon name="add" size={20} />
                      </button>
                      <button
                        type="button"
                        onClick={handleZoomOut}
                        aria-label="Zoom out"
                        className="w-10 h-10 flex items-center justify-center text-aurora-text hover:bg-aurora-card/80 transition-colors duration-state-change"
                      >
                        <MaterialIcon name="remove" size={20} />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowStreetLabels((prev) => !prev)}
                      aria-label="Toggle map overlay"
                      aria-pressed={showStreetLabels}
                      className={cn(
                        'w-10 h-10 rounded-full border shadow-lg flex items-center justify-center transition-colors duration-state-change',
                        showStreetLabels
                          ? 'border-aurora-border aurora-pill-chrome text-[#1F6FB8] dark:text-brand-blue hover:bg-aurora-card/90'
                          : 'border-transparent bg-[#1F6FB8] text-white dark:bg-brand-blue dark:text-[#00253A]'
                      )}
                    >
                      <MaterialIcon name="layers" size={20} />
                    </button>
                    <button
                      type="button"
                      onClick={handleRecenter}
                      aria-label="Recenter route"
                      className="w-10 h-10 rounded-full border border-aurora-border aurora-pill-chrome shadow-lg text-[#1F6FB8] dark:text-brand-blue hover:bg-aurora-card/90 flex items-center justify-center transition-colors duration-state-change"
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
                    onViewParkingDetails={handleViewParkingDetails}
                  />
                ) : null}
              </section>
            </main>
          </div>
        </div>
      ) : (
        <div className="h-dvh min-h-[640px] flex flex-col bg-aurora-bg text-aurora-text font-aurora-body overflow-hidden">
          <header className="px-gutter-lg pt-gutter-md pb-gutter-sm bg-aurora-panel/90 backdrop-blur-xl border-b border-aurora-border z-30 shrink-0 flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-1.5 sm:gap-gutter-sm">
              <div className="flex items-center gap-1.5 sm:gap-gutter-sm min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(true)}
                  aria-label="Open navigation menu"
                  aria-expanded={mobileDrawerOpen}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-aurora-border bg-aurora-card/85 text-aurora-text flex items-center justify-center shrink-0 hover:border-border-hover transition-colors duration-state-change"
                >
                  <MaterialIcon name="menu" size={19} />
                </button>
                <div className="w-8 h-8 rounded-full bg-[#1F6FB8] dark:bg-brand-blue/20 dark:border dark:border-brand-blue/40 text-white dark:text-brand-blue flex items-center justify-center shrink-0">
                  <SthalSyncBrandMark size={18} variant="mobile" />
                </div>
                <div className="min-w-0">
                  <span className="font-aurora-display font-bold text-[14.5px] sm:text-[16px] text-aurora-text block leading-none">
                    SthalSync
                  </span>
                  <span className="font-aurora-mono text-[9.5px] sm:text-[10px] text-[#1F6FB8] dark:text-brand-blue block truncate mt-0.5">
                    ROUTES · NAGPUR
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 sm:gap-gutter-xs shrink-0">
                <button
                  type="button"
                  onClick={cycleVehicleMode}
                  aria-label={`Vehicle type: ${vehicleLabel}`}
                  className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-full border border-aurora-border bg-aurora-card/90 text-[#1F6FB8] dark:text-brand-blue font-aurora-mono text-[11px] font-semibold"
                >
                  <MaterialIcon name={vehicleIconName} size={14} />
                  <span>{vehicleLabel}</span>
                </button>

                <ThemeModeSelector variant="compact" />

                <button
                  type="button"
                  onClick={handleToggleNotifications}
                  aria-label="Notifications"
                  className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-aurora-border bg-aurora-panel/90 text-aurora-text flex items-center justify-center"
                >
                  <MaterialIcon name="notifications" size={17} />
                  {unreadAlerts ? (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-blue" />
                  ) : null}
                </button>

                <button
                  type="button"
                  onClick={() => setAccountOpen(true)}
                  aria-label="Driver account and reports"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-aurora-border bg-aurora-panel/90 text-[#1F6FB8] dark:text-brand-blue flex items-center justify-center"
                >
                  <MaterialIcon name="person" size={17} />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 relative">
              <div className="flex items-center justify-between rounded-full border border-aurora-border bg-aurora-input/90 px-3.5 py-1.5">
                <div className="flex items-center gap-gutter-xs min-w-0">
                  <span
                    className={cn(
                      'w-2 h-2 rounded-full shrink-0',
                      gpsStatus === 'granted' ? 'bg-available' : 'bg-[#1F6FB8] dark:bg-brand-blue'
                    )}
                  />
                  <span className="font-aurora-mono text-[10.5px] font-semibold text-aurora-muted shrink-0">
                    FROM
                  </span>
                  <span className="font-aurora-body text-[12px] text-aurora-text truncate">
                    {originText}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRequestGps()}
                  aria-label="Request browser GPS"
                  className="text-[#1F6FB8] dark:text-brand-blue p-0.5 shrink-0"
                >
                  <MaterialIcon name="my_location" size={16} />
                </button>
              </div>

              <div ref={mobileDestRef} className="relative">
                <form
                  role="search"
                  onSubmit={(e) => e.preventDefault()}
                  className={cn(
                    'flex items-center rounded-full border border-aurora-border bg-aurora-input/90 px-3.5 py-1.5 transition-colors duration-state-change',
                    catalogZones.length === 0
                      ? 'opacity-65'
                      : 'focus-within:border-[#1F6FB8] dark:focus-within:border-brand-blue focus-within:bg-aurora-panel'
                  )}
                >
                  <MaterialIcon
                    name="local_parking"
                    size={16}
                    className={cn(
                      'mr-gutter-xs shrink-0',
                      catalogZones.length === 0
                        ? 'text-aurora-muted'
                        : 'text-[#1F6FB8] dark:text-brand-blue'
                    )}
                  />
                  <input
                    type="search"
                    value={catalogZones.length === 0 ? '' : destQuery}
                    disabled={catalogZones.length === 0}
                    onFocus={() => {
                      if (catalogZones.length > 0) setMobileDropdownOpen(true);
                    }}
                    onChange={(e) => {
                      setDestQuery(e.target.value);
                      setMobileDropdownOpen(true);
                    }}
                    placeholder={
                      catalogZones.length === 0
                        ? 'Awaiting verified Nagpur destinations...'
                        : 'Select Nagpur parking destination...'
                    }
                    aria-label="Destination parking zone"
                    autoComplete="off"
                    className="w-full bg-transparent border-none p-0 font-aurora-body text-[12.5px] text-aurora-text placeholder:text-aurora-muted focus:outline-none focus:ring-0 disabled:cursor-not-allowed"
                  />
                  <button
                    type="button"
                    disabled={catalogZones.length === 0}
                    onClick={handleSwapEndpoints}
                    aria-label="Swap origin and destination"
                    className="text-aurora-muted hover:text-aurora-text p-0.5 shrink-0 ml-1 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <MaterialIcon name="swap_vert" size={16} />
                  </button>
                </form>

                {mobileDropdownOpen ? (
                  <ul
                    role="listbox"
                    aria-label="Parking destinations"
                    className="absolute left-0 right-0 top-full mt-1 border border-aurora-border aurora-glass-card rounded-2xl shadow-xl divide-y divide-aurora-border z-40 max-h-52 overflow-y-auto"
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
              <div className="absolute left-gutter-md bottom-gutter-md z-20 rounded-full border border-[#1F6FB8]/45 dark:border-brand-blue/45 aurora-pill-chrome shadow-md px-3 py-1 flex items-center gap-1.5 pointer-events-none max-w-[calc(100%-4.5rem)]">
                <MaterialIcon
                  name="alt_route"
                  size={14}
                  className="text-[#1F6FB8] dark:text-brand-blue"
                />
                <span className="font-aurora-mono text-[11px] font-semibold text-[#1F6FB8] dark:text-brand-blue tabular-nums">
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
                className="w-9 h-9 rounded-full border border-aurora-border aurora-pill-chrome shadow-lg text-aurora-text flex items-center justify-center"
              >
                <MaterialIcon name="add" size={18} />
              </button>
              <button
                type="button"
                onClick={handleRecenter}
                aria-label="Recenter map"
                className="w-9 h-9 rounded-full border border-aurora-border aurora-pill-chrome shadow-lg text-[#1F6FB8] dark:text-brand-blue flex items-center justify-center"
              >
                <MaterialIcon name="my_location" size={18} />
              </button>
              <button
                type="button"
                onClick={() => setShowStreetLabels((prev) => !prev)}
                aria-label="Map layers"
                aria-pressed={showStreetLabels}
                className={cn(
                  'w-9 h-9 rounded-full border shadow-lg flex items-center justify-center',
                  showStreetLabels
                    ? 'border-aurora-border aurora-pill-chrome text-aurora-text'
                    : 'border-transparent bg-[#1F6FB8] text-white dark:bg-brand-blue dark:text-[#00253A]'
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
              preferences={preferences}
              onTogglePreference={handleTogglePreference}
              onSelectRoute={setSelectedRouteId}
              onOpenGoogleMaps={handleOpenGoogleMaps}
              onViewParkingDetails={handleViewParkingDetails}
            />
          ) : (
            <section
              aria-label="Empty Nagpur destinations status"
              className="relative overflow-hidden bg-aurora-panel/95 backdrop-blur-xl rounded-t-3xl border-t border-aurora-border z-30 px-gutter-lg pt-3 pb-4 flex flex-col gap-2.5 shadow-2xl"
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
                  className="w-full h-full object-cover object-bottom opacity-[0.26] dark:opacity-[0.26]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#F5FAF7]/95 via-[#FBFDFC]/85 to-[#FBFDFC]/90 dark:from-[#080F17]/95 dark:via-[#101B27]/90 dark:to-[#101B27]/95" />
              </div>

              <span className="relative z-10 w-10 h-1 rounded-full bg-aurora-border mx-auto block" />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-amber-accent/35 bg-amber-container/85 dark:bg-brand-amber/15 font-aurora-mono text-[10.5px] font-semibold text-on-amber-container dark:text-brand-amber">
                  {zonesError ? 'Backend Unavailable' : 'Nagpur Inventory Empty'}
                </span>
                <span className="font-aurora-mono text-[11px] font-medium text-[#1F6FB8] dark:text-brand-blue tabular-nums">
                  0 ROUTES
                </span>
              </div>

              <div className="relative z-10 flex flex-col gap-1">
                <h2 className="font-aurora-display font-bold text-[17px] text-aurora-text leading-snug">
                  {zonesError ? 'Unable to Load Nagpur Destinations' : 'No Nagpur Destinations Available'}
                </h2>
                <p className="font-aurora-body text-[12.5px] text-aurora-muted leading-relaxed">
                  {zonesError ||
                    'Add Nagpur parking locations in the backend database to plan route approaches.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => void refreshZones()}
                className="relative z-10 w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#1F6FB8] hover:bg-[#195E9D] text-white dark:bg-brand-blue dark:hover:bg-[#5AC8FF] dark:text-[#00253A] font-aurora-body font-semibold text-[13px] shadow-sm transition-colors duration-state-change"
              >
                <MaterialIcon name="refresh" size={16} />
                <span>{zonesError ? 'Retry' : 'Refresh Nagpur Zones'}</span>
              </button>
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
