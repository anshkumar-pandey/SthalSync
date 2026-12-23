import { useCallback, useMemo, useRef, useState } from 'react';
import type L from 'leaflet';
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
import { SavedDesktopInspector } from '@/components/saved/SavedDesktopInspector';
import { SavedEmptyState } from '@/components/saved/SavedEmptyState';
import { SavedLocationCard } from '@/components/saved/SavedLocationCard';
import { SavedMapLegend } from '@/components/saved/SavedMapLegend';
import { SavedMobileMapInspector } from '@/components/saved/SavedMobileMapInspector';
import { useAuth } from '@/context/AuthContext';
import { useParking } from '@/context/ParkingContext';
import { useTheme } from '@/context/ThemeContext';
import {
  DEFAULT_DESKTOP_ZOOM,
  DEFAULT_MOBILE_ZOOM,
  DESKTOP_MAP_CENTER,
  MOBILE_MAP_CENTER,
} from '@/data/nagpurCartography';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type {
  ParkingZone,
  SavedDesktopViewMode,
  SavedMobileViewMode,
  SavedStatusFilterId,
  VehicleMode,
} from '@/types/parking';
import { cn } from '@/utils/cn';
import { buildGoogleMapsDirectionsUrl } from '@/utils/parkingFilters';

const VEHICLES: Array<{ id: VehicleMode; label: string; iconName: string }> = [
  { id: 'car', label: '4W', iconName: 'directions_car' },
  { id: 'bike', label: '2W', iconName: 'two_wheeler' },
  { id: 'ev', label: 'EV', iconName: 'electric_bolt' },
];

export function SavedPage() {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const isMobile = !isDesktop;
  const mapRef = useRef<L.Map | null>(null);
  const { isDark, toggleTheme } = useTheme();
  const { isAuthenticated, isProfileRegistered } = useAuth();

  const {
    catalogZones,
    alerts,
    vehicleMode,
    setVehicleMode,
    cycleVehicleMode,
    selectedZoneId,
    setSelectedZoneId,
    savedZones,
    savedLoading,
    savedError,
    refreshSavedZones,
    removeSavedZone,
    unreadAlerts,
    markAlertsRead,
    toastMessage,
    showToast,
    dismissToast,
  } = useParking();

  const [statusFilter, setStatusFilter] = useState<SavedStatusFilterId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [desktopViewMode, setDesktopViewMode] =
    useState<SavedDesktopViewMode>('split');
  const [mobileViewMode, setMobileViewMode] =
    useState<SavedMobileViewMode>('list');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [permitsOpen, setPermitsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const vehicleSavedZones = useMemo(
    () =>
      savedZones.filter((zone) => zone.supportedVehicles.includes(vehicleMode)),
    [savedZones, vehicleMode]
  );

  const statusCounts = useMemo(
    () => ({
      all: vehicleSavedZones.length,
      available: vehicleSavedZones.filter((z) => z.status === 'available').length,
      occupied: vehicleSavedZones.filter((z) => z.status === 'occupied').length,
      unknown: vehicleSavedZones.filter((z) => z.status === 'unknown').length,
    }),
    [vehicleSavedZones]
  );

  const filteredZones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vehicleSavedZones.filter((zone) => {
      const matchesStatus =
        statusFilter === 'all' || zone.status === statusFilter;
      const matchesQuery =
        !q ||
        `${zone.title} ${zone.locality} ${zone.address} ${zone.legalAuthority}`
          .toLowerCase()
          .includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [searchQuery, statusFilter, vehicleSavedZones]);

  const selectedZone = useMemo<ParkingZone | null>(() => {
    if (filteredZones.length === 0) return null;
    return (
      filteredZones.find((zone) => zone.id === selectedZoneId) ??
      filteredZones[0]
    );
  }, [filteredZones, selectedZoneId]);

  const handleMapReady = useCallback((map: L.Map) => {
    mapRef.current = map;
  }, []);

  const handleRecenter = useCallback(() => {
    mapRef.current?.flyTo(
      isMobile ? MOBILE_MAP_CENTER : DESKTOP_MAP_CENTER,
      isMobile ? DEFAULT_MOBILE_ZOOM : DEFAULT_DESKTOP_ZOOM,
      { duration: 0.25 }
    );
    showToast('Centered map on Nagpur (21.1458° N, 79.0882° E).');
  }, [isMobile, showToast]);

  const handleSelectZone = useCallback(
    (zoneId: string) => {
      setSelectedZoneId(zoneId);
      const target = catalogZones.find((z) => z.id === zoneId);
      if (target && mapRef.current) {
        mapRef.current.panTo(target.coordinates, {
          animate: true,
          duration: 0.24,
        });
      }
    },
    [catalogZones, setSelectedZoneId]
  );

  const handleNavigate = useCallback(
    (zone: ParkingZone) => {
      showToast(`Opening navigation route to ${zone.title}.`);
      const mapsUrl = buildGoogleMapsDirectionsUrl(zone);
      window.open(mapsUrl, '_blank', 'noopener,noreferrer');
    },
    [showToast]
  );

  const handleClearFilters = useCallback(() => {
    setStatusFilter('all');
    setSearchQuery('');
  }, []);

  const handleFocusOnMap = useCallback(
    (zoneId: string) => {
      setSelectedZoneId(zoneId);
      setMobileViewMode('map');
      window.setTimeout(() => {
        const target = catalogZones.find((z) => z.id === zoneId);
        if (target && mapRef.current) {
          mapRef.current.invalidateSize({ animate: false });
          mapRef.current.panTo(target.coordinates, { animate: false });
        }
      }, 60);
    },
    [catalogZones, setSelectedZoneId]
  );

  const handleToggleNotifications = useCallback(() => {
    setNotificationsOpen((prev) => {
      const next = !prev;
      if (next) markAlertsRead();
      return next;
    });
  }, [markAlertsRead]);

  const filterChips: Array<{
    id: SavedStatusFilterId;
    label: string;
    count: number;
    dotClass?: string;
  }> = [
    { id: 'all', label: 'All', count: statusCounts.all },
    {
      id: 'available',
      label: 'Available',
      count: statusCounts.available,
      dotClass: 'bg-available',
    },
    {
      id: 'occupied',
      label: 'Occupied',
      count: statusCounts.occupied,
      dotClass: 'bg-occupied',
    },
    {
      id: 'unknown',
      label: 'Unknown',
      count: statusCounts.unknown,
      dotClass: 'bg-unknown',
    },
  ];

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
            activeSection={permitsOpen ? 'permits' : 'saved'}
            onSelectSection={() => {}}
            onOpenPermits={() => setPermitsOpen(true)}
            onOpenAccount={() => setAccountOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
            {/* Top Contextual Telemetry & Search Header */}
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
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      aria-label="Search saved locations by zone, locality, or street"
                      placeholder="Search saved zones, roads, or localities..."
                      className="w-full bg-transparent border-none p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
                    />
                    {searchQuery.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="inline-flex items-center justify-center text-on-surface-variant hover:text-on-surface ml-gutter-sm p-1 rounded"
                      >
                        <MaterialIcon name="close" size={16} />
                      </button>
                    ) : null}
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
                  className="w-10 h-10 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface hover:bg-surface-container-low dark:hover:bg-surface-container-high flex items-center justify-center transition-colors duration-state-change"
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

            {/* Main Split / List Workspace */}
            <main className="flex-1 flex min-h-0 overflow-hidden">
              <section
                aria-label="Saved parking locations"
                className={cn(
                  'bg-surface flex flex-col min-h-0 transition-all border-outline-variant',
                  desktopViewMode === 'split'
                    ? 'w-[310px] lg:w-[420px] xl:w-[520px] shrink-0 border-r'
                    : 'flex-1 border-r-0'
                )}
              >
                <div className="px-gutter-xl pt-gutter-lg pb-gutter-md border-b border-outline-variant bg-surface-container-lowest flex flex-col gap-gutter-md">
                  <div className="flex items-start justify-between gap-gutter-md">
                    <div>
                      <div className="flex items-center gap-gutter-sm mb-1">
                        <h1 className="font-headline text-headline-lg text-on-surface">
                          Saved Locations
                        </h1>
                        <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-sm bg-surface-container border border-outline-variant text-primary">
                          NAGPUR · SYNCED
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        Bookmarked urban bays with live verification status and legality confidence.
                      </p>
                    </div>

                    <div
                      role="group"
                      aria-label="View mode"
                      className="inline-flex shrink-0 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-0.5"
                    >
                      <button
                        type="button"
                        aria-pressed={desktopViewMode === 'split'}
                        onClick={() => setDesktopViewMode('split')}
                        className={cn(
                          'inline-flex items-center gap-1 px-gutter-sm py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change',
                          desktopViewMode === 'split'
                            ? 'bg-surface-container-lowest dark:bg-surface-container-high text-primary border border-outline-variant'
                            : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                        )}
                      >
                        <MaterialIcon name="map" size={16} />
                        <span>Split</span>
                      </button>
                      <button
                        type="button"
                        aria-pressed={desktopViewMode === 'list'}
                        onClick={() => setDesktopViewMode('list')}
                        className={cn(
                          'inline-flex items-center gap-1 px-gutter-sm py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change',
                          desktopViewMode === 'list'
                            ? 'bg-surface-container-lowest dark:bg-surface-container-high text-primary border border-outline-variant'
                            : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                        )}
                      >
                        <MaterialIcon name="view_list" size={16} />
                        <span>List</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex items-center rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container px-gutter-md py-1.5 focus-within:border-primary focus-within:bg-surface-container-lowest dark:focus-within:bg-surface-container transition-colors duration-state-change">
                      <MaterialIcon
                        name="filter_list"
                        size={16}
                        className="text-on-surface-variant mr-gutter-sm shrink-0"
                      />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        aria-label="Filter saved locations"
                        placeholder="Filter by zone name, street, or locality..."
                        className="w-full bg-transparent border-none p-0 font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
                      />
                    </div>

                    <div
                      role="group"
                      aria-label="Availability status filters"
                      className="flex items-center gap-gutter-xs flex-wrap"
                    >
                      {filterChips.map(({ id, label, count, dotClass }) => {
                        const active = statusFilter === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setStatusFilter(id)}
                            className={cn(
                              'inline-flex items-center gap-1.5 px-gutter-md py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change',
                              active
                                ? 'bg-primary text-on-primary border border-primary'
                                : 'border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface-variant hover:text-on-surface'
                            )}
                          >
                            {dotClass && !active ? (
                              <span
                                className={cn(
                                  'w-1.5 h-1.5 rounded-full',
                                  dotClass
                                )}
                              />
                            ) : dotClass ? (
                              <span
                                className={cn(
                                  'w-1.5 h-1.5 rounded-full',
                                  dotClass
                                )}
                              />
                            ) : null}
                            <span>{label}</span>
                            <span
                              className={cn(
                                'font-mono text-mono-sm tabular-nums',
                                active && 'opacity-85'
                              )}
                            >
                              {count}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {savedLoading || savedError || !isAuthenticated || !isProfileRegistered || filteredZones.length === 0 ? (
                  <SavedEmptyState
                    hasAnySaved={vehicleSavedZones.length > 0}
                    isAuthenticated={isAuthenticated}
                    isProfileRegistered={isProfileRegistered}
                    loading={savedLoading}
                    error={savedError}
                    variant="desktop"
                    onClearFilters={handleClearFilters}
                    onRetry={() => void refreshSavedZones()}
                  />
                ) : (
                  <div className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-sm">
                    {filteredZones.map((zone) => (
                      <SavedLocationCard
                        key={zone.id}
                        zone={zone}
                        selected={selectedZone?.id === zone.id}
                        variant="desktop"
                        onSelect={handleSelectZone}
                        onRemoveBookmark={removeSavedZone}
                      />
                    ))}
                  </div>
                )}
              </section>

              {desktopViewMode === 'split' ? (
                <section
                  aria-label="Map and selected parking details"
                  className="flex-1 flex flex-col min-w-0 min-h-0 bg-surface-container-low dark:bg-surface-container-lowest"
                >
                  <div className="relative flex-1 min-h-[300px] overflow-hidden border-b border-outline-variant">
                    <NagpurMap
                      zones={filteredZones}
                      selectedZone={selectedZone}
                      onSelectZone={handleSelectZone}
                      isMobile={false}
                      onMapReady={handleMapReady}
                      variantMode="saved"
                    />

                    <SavedMapLegend variant="desktop" />

                    <div className="absolute right-gutter-lg bottom-gutter-md z-20 flex flex-col gap-gutter-xs">
                      <button
                        type="button"
                        onClick={handleRecenter}
                        aria-label="Recenter map on Nagpur"
                        className="w-10 h-10 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low text-primary hover:bg-surface-container-low dark:hover:bg-surface-container-high flex items-center justify-center transition-colors duration-state-change"
                      >
                        <MaterialIcon name="my_location" size={20} />
                      </button>
                    </div>
                  </div>

                  <SavedDesktopInspector
                    zone={selectedZone}
                    onNavigate={handleNavigate}
                    onRemoveBookmark={removeSavedZone}
                  />
                </section>
              ) : null}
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

            <div className="flex flex-col gap-0.5 pt-1">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-xs min-w-0">
                  <h1 className="font-headline text-headline-lg text-on-surface leading-tight truncate">
                    Saved Locations
                  </h1>
                  <span className="font-mono text-mono-sm px-1 py-0.5 rounded-sm bg-surface-container border border-outline-variant text-primary shrink-0">
                    SYNCED
                  </span>
                </div>

                <div
                  role="group"
                  aria-label="View mode"
                  className="inline-flex shrink-0 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-0.5"
                >
                  <button
                    type="button"
                    aria-pressed={mobileViewMode === 'list'}
                    onClick={() => setMobileViewMode('list')}
                    className={cn(
                      'inline-flex items-center gap-1 px-gutter-sm py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change',
                      mobileViewMode === 'list'
                        ? 'bg-surface-container-lowest dark:bg-surface-container-high text-primary border border-outline-variant'
                        : 'text-on-surface-variant border border-transparent'
                    )}
                  >
                    <MaterialIcon name="view_list" size={15} />
                    <span>List</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={mobileViewMode === 'map'}
                    onClick={() => setMobileViewMode('map')}
                    className={cn(
                      'inline-flex items-center gap-1 px-gutter-sm py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change',
                      mobileViewMode === 'map'
                        ? 'bg-surface-container-lowest dark:bg-surface-container-high text-primary border border-outline-variant'
                        : 'text-on-surface-variant border border-transparent'
                    )}
                  >
                    <MaterialIcon name="map" size={15} />
                    <span>Map</span>
                  </button>
                </div>
              </div>
              <p className="font-body text-body-sm text-on-surface-variant">
                Bookmarked bays with live verification status.
              </p>
            </div>

            <form
              role="search"
              onSubmit={(e) => e.preventDefault()}
              className="flex items-center rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container px-gutter-md py-gutter-xs focus-within:border-primary focus-within:bg-surface-container-lowest dark:focus-within:bg-surface-container"
            >
              <MaterialIcon
                name="search"
                size={18}
                className="text-on-surface-variant mr-gutter-sm shrink-0"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search saved locations"
                placeholder="Search saved zones, roads, localities..."
                className="w-full bg-transparent border-none p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
              />
              {searchQuery.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="inline-flex items-center justify-center text-on-surface-variant hover:text-on-surface ml-gutter-xs p-0.5 rounded"
                >
                  <MaterialIcon name="close" size={16} />
                </button>
              ) : null}
            </form>

            <div
              role="group"
              aria-label="Availability status filters"
              className="flex items-center gap-gutter-xs overflow-x-auto no-scrollbar pb-0.5"
            >
              {filterChips.map(({ id, label, count, dotClass }) => {
                const active = statusFilter === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatusFilter(id)}
                    className={cn(
                      'shrink-0 inline-flex items-center gap-1 px-gutter-sm py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change',
                      active
                        ? 'bg-primary text-on-primary border border-primary'
                        : 'border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface-variant'
                    )}
                  >
                    {dotClass ? (
                      <span
                        className={cn('w-1.5 h-1.5 rounded-full', dotClass)}
                      />
                    ) : null}
                    <span>{label}</span>
                    <span
                      className={cn(
                        'font-mono text-mono-sm tabular-nums',
                        active && 'opacity-85'
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </header>

          <main className="flex-1 min-h-0 flex flex-col overflow-hidden relative">
            {mobileViewMode === 'list' ? (
              <section
                aria-label="Saved parking list"
                className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-sm"
              >
                {savedLoading || savedError || !isAuthenticated || !isProfileRegistered || filteredZones.length === 0 ? (
                  <SavedEmptyState
                    hasAnySaved={vehicleSavedZones.length > 0}
                    isAuthenticated={isAuthenticated}
                    isProfileRegistered={isProfileRegistered}
                    loading={savedLoading}
                    error={savedError}
                    variant="mobile"
                    onClearFilters={handleClearFilters}
                    onRetry={() => void refreshSavedZones()}
                  />
                ) : (
                  <div className="flex flex-col gap-gutter-sm">
                    {filteredZones.map((zone) => (
                      <SavedLocationCard
                        key={zone.id}
                        zone={zone}
                        selected={selectedZone?.id === zone.id}
                        variant="mobile"
                        onSelect={handleSelectZone}
                        onRemoveBookmark={removeSavedZone}
                        onNavigate={handleNavigate}
                        onFocusMap={handleFocusOnMap}
                      />
                    ))}
                  </div>
                )}
              </section>
            ) : (
              <section
                aria-label="Saved parking map"
                className="flex-1 flex flex-col min-h-0 relative bg-surface-container-low dark:bg-surface-container-lowest"
              >
                <div className="flex-1 relative overflow-hidden">
                  <NagpurMap
                    zones={filteredZones}
                    selectedZone={selectedZone}
                    onSelectZone={handleSelectZone}
                    isMobile
                    onMapReady={handleMapReady}
                    variantMode="saved"
                  />

                  <SavedMapLegend variant="mobile" />

                  <button
                    type="button"
                    onClick={handleRecenter}
                    aria-label="Recenter map"
                    className="absolute right-gutter-md bottom-gutter-md z-20 w-10 h-10 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low text-primary flex items-center justify-center"
                  >
                    <MaterialIcon name="my_location" size={20} />
                  </button>
                </div>

                <SavedMobileMapInspector
                  zone={selectedZone}
                  onNavigate={handleNavigate}
                  onRemoveBookmark={removeSavedZone}
                />
              </section>
            )}
          </main>

          <MobileBottomNav
            activeSection={permitsOpen ? 'permits' : 'saved'}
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
          activeSection={permitsOpen ? 'permits' : 'saved'}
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
