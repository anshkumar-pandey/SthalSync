import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { DEFAULT_SAVED_ZONE_IDS } from '@/data/bengaluruZones';
import {
  getCatalogZones,
  getExploreZones,
  getTelemetryAlerts,
} from '@/services/exploreService';
import type {
  ParkingZone,
  TelemetryAlert,
  VehicleMode,
} from '@/types/parking';

const SAVED_STORAGE_KEY = 'sthalsync-saved-zones';

function getInitialSavedIds(validIds: Set<string>): Set<string> {
  if (typeof window === 'undefined') {
    return new Set(DEFAULT_SAVED_ZONE_IDS);
  }
  try {
    const raw = window.localStorage.getItem(SAVED_STORAGE_KEY);
    if (raw !== null) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const filtered = parsed.filter(
          (id): id is string => typeof id === 'string' && validIds.has(id)
        );
        return new Set(filtered);
      }
    }
  } catch {
    // Ignore storage read/parse errors
  }
  return new Set(DEFAULT_SAVED_ZONE_IDS);
}

interface ParkingContextValue {
  exploreZones: ParkingZone[];
  catalogZones: ParkingZone[];
  alerts: TelemetryAlert[];
  vehicleMode: VehicleMode;
  setVehicleMode: (mode: VehicleMode) => void;
  cycleVehicleMode: () => void;
  selectedZoneId: string;
  setSelectedZoneId: (id: string) => void;
  savedZoneIds: Set<string>;
  savedZones: ParkingZone[];
  toggleSaveZone: (zoneId: string) => void;
  removeSavedZone: (zoneId: string) => void;
  restoreDemoBookmarks: () => void;
  unreadAlerts: boolean;
  markAlertsRead: () => void;
  toastMessage: string | null;
  showToast: (message: string) => void;
  dismissToast: () => void;
}

const ParkingContext = createContext<ParkingContextValue | null>(null);

export function ParkingProvider({ children }: { children: ReactNode }) {
  const exploreZones = useMemo(() => getExploreZones(), []);
  const catalogZones = useMemo(() => getCatalogZones(), []);
  const alerts = useMemo(() => getTelemetryAlerts(), []);

  const validZoneIds = useMemo(
    () => new Set(catalogZones.map((z) => z.id)),
    [catalogZones]
  );

  const [vehicleMode, setVehicleMode] = useState<VehicleMode>('car');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('church-st');
  const [savedZoneIds, setSavedZoneIds] = useState<Set<string>>(() =>
    getInitialSavedIds(validZoneIds)
  );
  const [unreadAlerts, setUnreadAlerts] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SAVED_STORAGE_KEY,
        JSON.stringify(Array.from(savedZoneIds))
      );
    } catch {
      // Ignore storage write errors
    }
  }, [savedZoneIds]);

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

  const savedZones = useMemo(
    () => catalogZones.filter((zone) => savedZoneIds.has(zone.id)),
    [catalogZones, savedZoneIds]
  );

  const toggleSaveZone = useCallback(
    (zoneId: string) => {
      const zone = catalogZones.find((z) => z.id === zoneId);
      const label = zone?.title ?? 'bay';
      setSavedZoneIds((prev) => {
        const next = new Set(prev);
        if (next.has(zoneId)) {
          next.delete(zoneId);
          showToast(`Removed ${label} from Saved Locations.`);
        } else {
          next.add(zoneId);
          showToast(`Saved ${label} to Saved Locations.`);
        }
        return next;
      });
    },
    [catalogZones, showToast]
  );

  const removeSavedZone = useCallback(
    (zoneId: string) => {
      const zone = catalogZones.find((z) => z.id === zoneId);
      const label = zone?.title ?? 'bay';
      setSavedZoneIds((prev) => {
        if (!prev.has(zoneId)) return prev;
        const next = new Set(prev);
        next.delete(zoneId);
        showToast(`Removed ${label} from Saved Locations.`);
        return next;
      });
    },
    [catalogZones, showToast]
  );

  const restoreDemoBookmarks = useCallback(() => {
    setSavedZoneIds(new Set(DEFAULT_SAVED_ZONE_IDS));
    setSelectedZoneId('church-st');
    showToast('Restored 5 demo Saved Locations.');
  }, [showToast]);

  const cycleVehicleMode = useCallback(() => {
    setVehicleMode((prev) =>
      prev === 'car' ? 'bike' : prev === 'bike' ? 'ev' : 'car'
    );
  }, []);

  const markAlertsRead = useCallback(() => {
    setUnreadAlerts(false);
  }, []);

  const value = useMemo<ParkingContextValue>(
    () => ({
      exploreZones,
      catalogZones,
      alerts,
      vehicleMode,
      setVehicleMode,
      cycleVehicleMode,
      selectedZoneId,
      setSelectedZoneId,
      savedZoneIds,
      savedZones,
      toggleSaveZone,
      removeSavedZone,
      restoreDemoBookmarks,
      unreadAlerts,
      markAlertsRead,
      toastMessage,
      showToast,
      dismissToast,
    }),
    [
      exploreZones,
      catalogZones,
      alerts,
      vehicleMode,
      cycleVehicleMode,
      selectedZoneId,
      savedZoneIds,
      savedZones,
      toggleSaveZone,
      removeSavedZone,
      restoreDemoBookmarks,
      unreadAlerts,
      markAlertsRead,
      toastMessage,
      showToast,
      dismissToast,
    ]
  );

  return (
    <ParkingContext.Provider value={value}>{children}</ParkingContext.Provider>
  );
}

export function useParking(): ParkingContextValue {
  const ctx = useContext(ParkingContext);
  if (!ctx) {
    throw new Error('useParking must be used inside a ParkingProvider');
  }
  return ctx;
}
