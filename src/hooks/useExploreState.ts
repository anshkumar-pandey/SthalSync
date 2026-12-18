import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getExploreZones, getTelemetryAlerts } from '@/services/exploreService';
import type {
  NavSectionId,
  VehicleMode,
  ZoneFilterId,
} from '@/types/parking';
import { countOpenBays, filterParkingZones } from '@/utils/parkingFilters';

export function useExploreState(initialSection: NavSectionId = 'explore') {
  const allZones = useMemo(() => getExploreZones(), []);
  const alerts = useMemo(() => getTelemetryAlerts(), []);

  const [activeSection, setActiveSection] = useState<NavSectionId>(initialSection);
  const [searchQuery, setSearchQuery] = useState('');
  const [vehicleMode, setVehicleMode] = useState<VehicleMode>('car');
  const [zoneFilter, setZoneFilter] = useState<ZoneFilterId>('all');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('church-st');
  const [savedZoneIds, setSavedZoneIds] = useState<Set<string>>(
    () => new Set(['church-st', 'ub-city'])
  );
  const [showRestrictedZone, setShowRestrictedZone] = useState(true);
  const [showClusterBadge, setShowClusterBadge] = useState(true);
  const [unreadAlerts, setUnreadAlerts] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  const dismissToast = useCallback(() => {
    setToastMessage(null);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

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
    return (
      filteredZones.find((z) => z.id === selectedZoneId) ??
      filteredZones[0] ??
      allZones.find((z) => z.id === selectedZoneId) ??
      allZones[0]
    );
  }, [allZones, filteredZones, selectedZoneId]);

  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allZones.slice(0, 3);
    return allZones.filter((z) =>
      `${z.title} ${z.legalAuthority} ${z.note}`.toLowerCase().includes(q)
    );
  }, [allZones, searchQuery]);

  const toggleSaveZone = useCallback(
    (zoneId: string) => {
      setSavedZoneIds((prev) => {
        const next = new Set(prev);
        if (next.has(zoneId)) {
          next.delete(zoneId);
          showToast('Removed zone from Saved bays.');
        } else {
          next.add(zoneId);
          showToast('Saved bay for quick access.');
        }
        return next;
      });
    },
    [showToast]
  );

  const cycleVehicleMode = useCallback(() => {
    setVehicleMode((prev) =>
      prev === 'car' ? 'bike' : prev === 'bike' ? 'ev' : 'car'
    );
  }, []);

  const markAlertsRead = useCallback(() => {
    setUnreadAlerts(false);
  }, []);

  return {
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
    selectedZoneId: selectedZone.id,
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
