import { useCallback, useRef, useState } from 'react';
import type L from 'leaflet';
import { LeftNavRail } from '@/components/layout/LeftNavRail';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { MobileHeaderDock } from '@/components/layout/MobileHeaderDock';
import { TopTelemetryHeader } from '@/components/layout/TopTelemetryHeader';
import { BengaluruMap } from '@/components/map/BengaluruMap';
import { MapFilterStrip } from '@/components/map/MapFilterStrip';
import { MapLegend } from '@/components/map/MapLegend';
import { MapToolbar } from '@/components/map/MapToolbar';
import { MobileBottomSheet } from '@/components/MobileBottomSheet';
import {
  NotificationsPopover,
  PermitWalletModal,
  ReportIssueModal,
  SettingsModal,
  ToastBanner,
} from '@/components/Overlays';
import { ZoneInspectorPanel } from '@/components/ZoneInspectorPanel';
import {
  DESKTOP_MAP_CENTER,
  MOBILE_MAP_CENTER,
} from '@/data/bengaluruCartography';
import { useExploreState } from '@/hooks/useExploreState';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { NavSectionId, ParkingZone } from '@/types/parking';
import { buildGoogleMapsDirectionsUrl } from '@/utils/parkingFilters';

interface ExplorePageProps {
  initialSection?: NavSectionId;
}

export function ExplorePage({ initialSection = 'explore' }: ExplorePageProps) {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const isMobile = !isDesktop;
  const mapRef = useRef<L.Map | null>(null);

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [permitsOpen, setPermitsOpen] = useState(initialSection === 'permits');
  const [reportZone, setReportZone] = useState<ParkingZone | null>(null);

  const {
    allZones,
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
    showToast('Centered on Bengaluru Central (12.9716° N).');
  }, [isMobile, showToast]);

  const handleSelectZone = useCallback(
    (zoneId: string) => {
      setSelectedZoneId(zoneId);
      const zone = allZones.find((z) => z.id === zoneId);
      if (zone && mapRef.current) {
        mapRef.current.panTo(zone.coordinates, { animate: true, duration: 0.24 });
      }
    },
    [allZones, setSelectedZoneId]
  );

  const handleNavigateToBay = useCallback(
    (zone: ParkingZone) => {
      setActiveSection('routes');
      showToast(`Route locked to ${zone.title}.`);
      const mapsUrl = buildGoogleMapsDirectionsUrl(zone);
      window.open(mapsUrl, '_blank', 'noopener,noreferrer');
    },
    [setActiveSection, showToast]
  );

  const handleSubmitReport = useCallback(
    (zoneTitle: string, issueType: string) => {
      showToast(`Issue report (${issueType}) queued for ${zoneTitle}.`);
    },
    [showToast]
  );

  const handleToggleNotifications = useCallback(() => {
    setNotificationsOpen((prev) => {
      const next = !prev;
      if (next) markAlertsRead();
      return next;
    });
  }, [markAlertsRead]);

  const handleClusterClick = useCallback(() => {
    showToast('12 additional verified bays tracked east toward Indiranagar.');
  }, [showToast]);

  return (
    <>
      {isDesktop ? (
        <div className="min-h-screen lg:h-screen flex bg-surface text-on-surface overflow-x-hidden">
          <LeftNavRail
            activeSection={activeSection}
            onSelectSection={setActiveSection}
            onOpenPermits={() => setPermitsOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <div className="flex-1 flex flex-col min-w-0">
            <TopTelemetryHeader
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              suggestions={searchSuggestions}
              onSelectZone={handleSelectZone}
              onRecenter={handleRecenter}
              vehicleMode={vehicleMode}
              onVehicleChange={setVehicleMode}
              unreadAlerts={unreadAlerts}
              onToggleNotifications={handleToggleNotifications}
            />

            <main className="flex-1 flex min-h-0 relative overflow-hidden">
              <section
                aria-label="Interactive urban parking map"
                className="flex-1 relative bg-surface-container-low dark:bg-surface-container-lowest overflow-hidden"
              >
                <MapFilterStrip
                  value={zoneFilter}
                  onChange={setZoneFilter}
                  openBayCount={openBayCount}
                />

                <BengaluruMap
                  zones={filteredZones}
                  selectedZone={selectedZone}
                  onSelectZone={handleSelectZone}
                  showRestrictedZone={showRestrictedZone}
                  showClusterBadge={showClusterBadge}
                  onClusterClick={handleClusterClick}
                  isMobile={false}
                  onMapReady={handleMapReady}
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
                activeSection={activeSection}
                savedZoneIds={savedZoneIds}
                onSelectZone={handleSelectZone}
                onToggleSave={toggleSaveZone}
                onNavigate={handleNavigateToBay}
                onReport={(zone) => setReportZone(zone)}
              />
            </main>
          </div>
        </div>
      ) : (
        <div className="h-dvh min-h-[640px] flex flex-col bg-surface text-on-surface relative overflow-hidden">
          <MobileHeaderDock
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            suggestions={searchSuggestions}
            onSelectZone={handleSelectZone}
            onRecenter={handleRecenter}
            vehicleMode={vehicleMode}
            onCycleVehicle={cycleVehicleMode}
            zoneFilter={zoneFilter}
            onFilterChange={setZoneFilter}
            unreadAlerts={unreadAlerts}
            onToggleNotifications={handleToggleNotifications}
          />

          <main className="flex-1 relative bg-surface-container-low dark:bg-surface-container-lowest min-h-[260px] overflow-hidden">
            <BengaluruMap
              zones={filteredZones}
              selectedZone={selectedZone}
              onSelectZone={handleSelectZone}
              showRestrictedZone={false}
              showClusterBadge={false}
              onClusterClick={handleClusterClick}
              isMobile
              onMapReady={handleMapReady}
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
            activeSection={activeSection}
            onSelectZone={handleSelectZone}
            onNavigate={handleNavigateToBay}
            onReport={(zone) => setReportZone(zone)}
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
        onSubmitReport={handleSubmitReport}
      />

      <ToastBanner
        message={toastMessage}
        onDismiss={dismissToast}
      />
    </>
  );
}
