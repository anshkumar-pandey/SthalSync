import { useCallback, useRef, useState } from 'react';
import { DriverAccountModal } from '@/components/DriverAccountModal';
import { DriverMobileDrawer, LeftNavRail } from '@/components/layout/LeftNavRail';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { MobileHeaderDock } from '@/components/layout/MobileHeaderDock';
import { TopTelemetryHeader } from '@/components/layout/TopTelemetryHeader';
import type {
  GoogleMapSearchPin,
  SthalSyncMapController,
} from '@/components/map/GoogleMapsView';
import { MapFilterStrip } from '@/components/map/MapFilterStrip';
import { MapLegend } from '@/components/map/MapLegend';
import { MapToolbar } from '@/components/map/MapToolbar';
import { NagpurMap } from '@/components/map/NagpurMap';
import { MobileBottomSheet } from '@/components/MobileBottomSheet';
import {
  NotificationsPopover,
  PermitWalletModal,
  ReportIssueModal,
  SettingsModal,
  ToastBanner,
} from '@/components/Overlays';
import { ZoneInspectorPanel } from '@/components/ZoneInspectorPanel';
import { useAuth } from '@/context/AuthContext';
import {
  DEFAULT_DESKTOP_ZOOM,
  DEFAULT_MOBILE_ZOOM,
  DESKTOP_MAP_CENTER,
  MOBILE_MAP_CENTER,
  isWithinNagpurBounds,
} from '@/data/nagpurCartography';
import { useExploreState } from '@/hooks/useExploreState';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { GoogleSelectedPlace } from '@/services/googlePlaces';
import { submitDriverReport } from '@/services/parkingApi';
import type { LatLngTuple, NavSectionId, ParkingZone } from '@/types/parking';
import { buildGoogleMapsDirectionsUrl } from '@/utils/parkingFilters';

interface ExplorePageProps {
  initialSection?: NavSectionId;
}

export function ExplorePage({ initialSection = 'explore' }: ExplorePageProps) {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const isMobile = !isDesktop;
  const mapRef = useRef<SthalSyncMapController | null>(null);
  const { isProfileRegistered } = useAuth();

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [permitsOpen, setPermitsOpen] = useState(initialSection === 'permits');
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [reportZone, setReportZone] = useState<ParkingZone | null>(null);
  const [searchPin, setSearchPin] = useState<GoogleMapSearchPin | null>(null);

  const {
    allZones,
    zonesLoading,
    zonesError,
    refreshZones,
    refreshZoneDetail,
    userLocation,
    setUserLocation,
    alerts,
    activeSection,
    setActiveSection,
    searchQuery,
    setSearchQuery,
    searchSuggestions,
    vehicleMode,
    setVehicleMode,
    cycleVehicleMode,
    zoneFilter,
    setZoneFilter,
    selectedZone,
    setSelectedZoneId,
    filteredZones,
    openBayCount,
    savedZoneIds,
    toggleSaveZone,
    showRestrictedZone,
    setShowRestrictedZone,
    showClusterBadge,
    setShowClusterBadge,
    unreadAlerts,
    markAlertsRead,
    toastMessage,
    showToast,
    dismissToast,
  } = useExploreState(initialSection);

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
    const center = isMobile ? MOBILE_MAP_CENTER : DESKTOP_MAP_CENTER;
    const zoom = isMobile ? DEFAULT_MOBILE_ZOOM : DEFAULT_DESKTOP_ZOOM;

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          if (isWithinNagpurBounds(lat, lng)) {
            setUserLocation([lat, lng]);
            mapRef.current?.flyTo([lat, lng], 15);
            showToast('Centered on your Nagpur GPS location.');
          } else {
            mapRef.current?.flyTo(center, zoom);
            showToast('Centered on Nagpur (21.1458° N, 79.0882° E).');
          }
        },
        () => {
          mapRef.current?.flyTo(center, zoom);
          showToast('Centered on Nagpur (21.1458° N, 79.0882° E).');
        },
        { timeout: 3500 }
      );
      return;
    }

    mapRef.current?.flyTo(center, zoom);
    showToast('Centered on Nagpur (21.1458° N, 79.0882° E).');
  }, [isMobile, setUserLocation, showToast]);

  const handleSelectZone = useCallback(
    (zoneId: string) => {
      setSelectedZoneId(zoneId);
      const zone = allZones.find((z) => z.id === zoneId);
      if (zone && mapRef.current) {
        mapRef.current.panTo(zone.coordinates);
      }
      void refreshZoneDetail(zoneId);
    },
    [allZones, refreshZoneDetail, setSelectedZoneId]
  );

  const handleSelectPlace = useCallback(
    (place: GoogleSelectedPlace) => {
      setSearchPin({
        coordinates: place.coordinates,
        title: place.title,
        address: place.address,
      });
      mapRef.current?.flyTo(place.coordinates, 15.5);
      showToast(`Centered map on ${place.title}.`);
    },
    [showToast]
  );

  const handleNavigateToBay = useCallback(
    (zone: ParkingZone) => {
      showToast(`Opening Google Maps directions to ${zone.title}.`);
      const mapsUrl = buildGoogleMapsDirectionsUrl(zone, userLocation);
      window.open(mapsUrl, '_blank', 'noopener,noreferrer');
    },
    [showToast, userLocation]
  );

  const handleSubmitReport = useCallback(
    async (
      zoneTitle: string,
      issueType: string,
      notes?: string,
      reporterCoords?: LatLngTuple | null
    ): Promise<void> => {
      if (!reportZone) return;
      if (!isProfileRegistered) {
        throw new Error(
          'Sign in with a registered SthalSync driver account to submit discrepancy reports.'
        );
      }
      const created = await submitDriverReport({
        location_id: reportZone.id,
        category: issueType,
        description: notes,
        reporter_latitude: reporterCoords ? reporterCoords[0] : undefined,
        reporter_longitude: reporterCoords ? reporterCoords[1] : undefined,
      });
      showToast(
        `Report (${created.status}) queued for admin review on ${zoneTitle}. Availability stays unchanged until verified.`
      );
    },
    [isProfileRegistered, reportZone, showToast]
  );

  const handleToggleNotifications = useCallback(() => {
    setNotificationsOpen((prev) => {
      const next = !prev;
      if (next) markAlertsRead();
      return next;
    });
  }, [markAlertsRead]);

  return (
    <>
      {isDesktop ? (
        <div className="min-h-screen md:h-screen flex bg-aurora-bg text-aurora-text font-aurora-body overflow-x-hidden">
          <LeftNavRail
            activeSection={activeSection}
            onSelectSection={setActiveSection}
            onOpenPermits={() => setPermitsOpen(true)}
            onOpenAccount={() => setAccountOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <div className="flex-1 flex flex-col min-w-0">
            <TopTelemetryHeader
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              suggestions={searchSuggestions}
              onSelectZone={handleSelectZone}
              onSelectPlace={handleSelectPlace}
              onRecenter={handleRecenter}
              vehicleMode={vehicleMode}
              onVehicleChange={setVehicleMode}
              unreadAlerts={unreadAlerts}
              onToggleNotifications={handleToggleNotifications}
            />

            <main className="flex-1 flex min-h-0 relative overflow-hidden">
              <section
                aria-label="Interactive Nagpur urban parking map"
                className="flex-1 relative bg-surface-container-low dark:bg-surface-container-lowest overflow-hidden"
              >
                <MapFilterStrip
                  value={zoneFilter}
                  onChange={setZoneFilter}
                  openBayCount={openBayCount}
                />

                <NagpurMap
                  zones={filteredZones}
                  selectedZone={selectedZone}
                  onSelectZone={handleSelectZone}
                  userLocation={userLocation}
                  showRestrictedZone={showRestrictedZone}
                  isMobile={false}
                  onMapReady={handleMapReady}
                  searchPin={searchPin}
                  onClearSearchPin={() => setSearchPin(null)}
                />

                <MapLegend variant="desktop" />

                <MapToolbar
                  variant="desktop"
                  onZoomIn={handleZoomIn}
                  onZoomOut={handleZoomOut}
                  onRecenter={handleRecenter}
                  showRestrictedZone={showRestrictedZone}
                  onToggleRestricted={() =>
                    setShowRestrictedZone((prev) => !prev)
                  }
                  showClusterBadge={showClusterBadge}
                  onToggleCluster={() =>
                    setShowClusterBadge((prev) => !prev)
                  }
                />
              </section>

              <ZoneInspectorPanel
                selectedZone={selectedZone}
                zones={filteredZones}
                totalCatalogCount={allZones.length}
                loading={zonesLoading}
                error={zonesError}
                activeSection={activeSection}
                savedZoneIds={savedZoneIds}
                onSelectZone={handleSelectZone}
                onToggleSave={toggleSaveZone}
                onNavigate={handleNavigateToBay}
                onReport={(zone) => setReportZone(zone)}
                onRefresh={() => {
                  void refreshZones();
                }}
              />
            </main>
          </div>
        </div>
      ) : (
        <div className="h-dvh min-h-[640px] flex flex-col bg-aurora-bg text-aurora-text font-aurora-body relative overflow-hidden">
          <MobileHeaderDock
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            suggestions={searchSuggestions}
            onSelectZone={handleSelectZone}
            onSelectPlace={handleSelectPlace}
            onRecenter={handleRecenter}
            vehicleMode={vehicleMode}
            onCycleVehicle={cycleVehicleMode}
            zoneFilter={zoneFilter}
            onFilterChange={setZoneFilter}
            unreadAlerts={unreadAlerts}
            onToggleNotifications={handleToggleNotifications}
            onOpenAccount={() => setAccountOpen(true)}
            onOpenMenu={() => setMobileDrawerOpen(true)}
          />

          <main className="flex-1 relative bg-surface-container-low dark:bg-surface-container-lowest min-h-[260px] overflow-hidden">
            <NagpurMap
              zones={filteredZones}
              selectedZone={selectedZone}
              onSelectZone={handleSelectZone}
              userLocation={userLocation}
              showRestrictedZone={showRestrictedZone}
              isMobile
              onMapReady={handleMapReady}
              searchPin={searchPin}
              onClearSearchPin={() => setSearchPin(null)}
            />

            <MapToolbar
              variant="mobile"
              onZoomIn={handleZoomIn}
              onZoomOut={handleZoomOut}
              onRecenter={handleRecenter}
              showRestrictedZone={showRestrictedZone}
              onToggleRestricted={() =>
                setShowRestrictedZone((prev) => !prev)
              }
              showClusterBadge={showClusterBadge}
              onToggleCluster={() =>
                setShowClusterBadge((prev) => !prev)
              }
            />

            <MapLegend variant="mobile" />
          </main>

          <MobileBottomSheet
            selectedZone={selectedZone}
            zones={filteredZones}
            totalCatalogCount={allZones.length}
            loading={zonesLoading}
            error={zonesError}
            activeSection={activeSection}
            savedZoneIds={savedZoneIds}
            onSelectZone={handleSelectZone}
            onToggleSave={toggleSaveZone}
            onNavigate={handleNavigateToBay}
            onReport={(zone) => setReportZone(zone)}
            onRefresh={() => {
              void refreshZones();
            }}
          />

          <MobileBottomNav
            activeSection={activeSection}
            onSelectSection={setActiveSection}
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
        zones={allZones}
      />

      <ReportIssueModal
        zone={reportZone}
        open={reportZone !== null}
        onClose={() => setReportZone(null)}
        userLocation={userLocation}
        onSubmitReport={handleSubmitReport}
      />

      <DriverAccountModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
      />

      {isMobile ? (
        <DriverMobileDrawer
          open={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          onOpenPermits={() => setPermitsOpen(true)}
          onOpenAccount={() => setAccountOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      ) : null}

      <ToastBanner
        message={toastMessage}
        onDismiss={dismissToast}
      />
    </>
  );
}
