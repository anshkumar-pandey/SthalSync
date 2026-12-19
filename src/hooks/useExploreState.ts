import { useEffect, useMemo, useState } from 'react';
import { useParking } from '@/context/ParkingContext';
import type { NavSectionId, ZoneFilterId } from '@/types/parking';
import { countOpenBays, filterParkingZones } from '@/utils/parkingFilters';

export function useExploreState(initialSection: NavSectionId = 'explore') {
  const {
    exploreZones: allZones,
    zonesLoading,
    zonesError,
    lastSyncedAt,
    refreshZones,
    refreshZoneDetail,
    userLocation,
    setUserLocation,
    alerts,
    vehicleMode,
    setVehicleMode,
    cycleVehicleMode,
    selectedZoneId,
    setSelectedZoneId,
    savedZoneIds,
    toggleSaveZone,
    unreadAlerts,
    markAlertsRead,
    toastMessage,
    showToast,
    dismissToast,
  } = useParking();

  const [activeSection, setActiveSection] = useState<NavSectionId>(initialSection);
  const [searchQuery, setSearchQuery] = useState('');
  const [zoneFilter, setZoneFilter] = useState<ZoneFilterId>('all');
  const [showRestrictedZone, setShowRestrictedZone] = useState(true);
  const [showClusterBadge, setShowClusterBadge] = useState(false);

  useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  const filteredZones = useMemo(
    () =>
      filterParkingZones(allZones, {
        vehicle: vehicleMode,
        filter: zoneFilter,
        searchQuery,
        savedOnly: activeSection === 'saved',
        savedZoneIds,
      }),
    [allZones, vehicleMode, zoneFilter, searchQuery, activeSection, savedZoneIds]
  );

  const openBayCount = useMemo(
    () => countOpenBays(filteredZones),
    [filteredZones]
  );

  const selectedZone = useMemo(() => {
    if (allZones.length === 0) return null;
    return (
      filteredZones.find((z) => z.id === selectedZoneId) ??
      filteredZones[0] ??
      allZones.find((z) => z.id === selectedZoneId) ??
      allZones[0] ??
      null
    );
  }, [allZones, filteredZones, selectedZoneId]);

  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allZones.slice(0, 5);
    return allZones.filter((z) =>
      `${z.title} ${z.locality} ${z.address} ${z.legalAuthority} ${z.note}`
        .toLowerCase()
        .includes(q)
    );
  }, [allZones, searchQuery]);

  return {
    allZones,
    zonesLoading,
    zonesError,
    lastSyncedAt,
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
    selectedZoneId: selectedZone?.id ?? '',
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
  };
}
