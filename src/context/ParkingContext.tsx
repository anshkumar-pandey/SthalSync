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
import { useAuth } from '@/context/AuthContext';
import { ApiClientError } from '@/services/apiClient';
import {
  deriveNagpurAlerts,
  loadNagpurZoneById,
  loadNagpurZones,
  loadSavedNagpurZones,
} from '@/services/exploreService';
import {
  mapBackendLocationToParkingZone,
  removeNagpurZoneBookmark,
  saveNagpurZoneBookmark,
} from '@/services/parkingApi';
import type {
  LatLngTuple,
  ParkingZone,
  TelemetryAlert,
  VehicleMode,
} from '@/types/parking';

interface ParkingContextValue {
  exploreZones: ParkingZone[];
  catalogZones: ParkingZone[];
  zonesLoading: boolean;
  zonesError: string | null;
  lastSyncedAt: string | null;
  refreshZones: () => Promise<void>;
  refreshZoneDetail: (zoneId: string) => Promise<ParkingZone | null>;
  userLocation: LatLngTuple | null;
  setUserLocation: (coords: LatLngTuple | null) => void;
  alerts: TelemetryAlert[];
  vehicleMode: VehicleMode;
  setVehicleMode: (mode: VehicleMode) => void;
  cycleVehicleMode: () => void;
  selectedZoneId: string;
  setSelectedZoneId: (id: string) => void;
  savedZoneIds: Set<string>;
  savedZones: ParkingZone[];
  savedLoading: boolean;
  savedError: string | null;
  refreshSavedZones: () => Promise<void>;
  toggleSaveZone: (zoneId: string) => Promise<void>;
  removeSavedZone: (zoneId: string) => Promise<void>;
  unreadAlerts: boolean;
  markAlertsRead: () => void;
  toastMessage: string | null;
  showToast: (message: string) => void;
  dismissToast: () => void;
}

const ParkingContext = createContext<ParkingContextValue | null>(null);

export function ParkingProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, isProfileRegistered, backendUser } = useAuth();

  const [zones, setZones] = useState<ParkingZone[]>([]);
  const [zonesLoading, setZonesLoading] = useState<boolean>(true);
  const [zonesError, setZonesError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<LatLngTuple | null>(null);

  const [savedZonesRecords, setSavedZonesRecords] = useState<ParkingZone[]>([]);
  const [savedLoading, setSavedLoading] = useState<boolean>(false);
  const [savedError, setSavedError] = useState<string | null>(null);

  const [vehicleMode, setVehicleMode] = useState<VehicleMode>('car');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('');
  const [unreadAlerts, setUnreadAlerts] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3600);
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

  const refreshZones = useCallback(async () => {
    setZonesLoading(true);
    setZonesError(null);
    try {
      const nextZones = await loadNagpurZones({}, userLocation);
      setZones(nextZones);
      setLastSyncedAt(new Date().toISOString());
      setUnreadAlerts(nextZones.some((z) => z.isStale || z.status === 'unknown'));
      setSelectedZoneId((prev) => {
        if (prev && nextZones.some((z) => z.id === prev)) return prev;
        return nextZones[0]?.id ?? '';
      });
    } catch (err) {
      setZones([]);
      setZonesError(
        err instanceof Error
          ? err.message
          : 'Unable to load Nagpur parking locations from backend.'
      );
    } finally {
      setZonesLoading(false);
    }
  }, [userLocation]);

  const refreshZoneDetail = useCallback(
    async (zoneId: string): Promise<ParkingZone | null> => {
      if (!zoneId) return null;
      try {
        const updated = await loadNagpurZoneById(zoneId, userLocation);
        setZones((prev) =>
          prev.some((z) => z.id === updated.id)
            ? prev.map((z) => (z.id === updated.id ? updated : z))
            : [...prev, updated]
        );
        setSavedZonesRecords((prev) =>
          prev.some((z) => z.id === updated.id)
            ? prev.map((z) => (z.id === updated.id ? updated : z))
            : prev
        );
        return updated;
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 404) {
          setZones((prev) => prev.filter((z) => z.id !== zoneId));
          setSavedZonesRecords((prev) => prev.filter((z) => z.id !== zoneId));
        }
        showToast(
          err instanceof Error
            ? err.message
            : 'Unable to refresh parking location details.'
        );
        return null;
      }
    },
    [showToast, userLocation]
  );

  const refreshSavedZones = useCallback(async () => {
    if (!isProfileRegistered) {
      setSavedZonesRecords([]);
      setSavedError(null);
      setSavedLoading(false);
      return;
    }

    setSavedLoading(true);
    setSavedError(null);
    try {
      const nextSaved = await loadSavedNagpurZones(userLocation);
      setSavedZonesRecords(nextSaved);
    } catch (err) {
      setSavedZonesRecords([]);
      setSavedError(
        err instanceof Error
          ? err.message
          : 'Unable to synchronize saved Nagpur parking locations.'
      );
    } finally {
      setSavedLoading(false);
    }
  }, [isProfileRegistered, userLocation]);

  useEffect(() => {
    void refreshZones();
  }, [refreshZones]);

  useEffect(() => {
    void refreshSavedZones();
  }, [refreshSavedZones, backendUser?.user_id]);

  useEffect(() => {
    if (!isAuthenticated) {
      setSavedZonesRecords([]);
      setSavedError(null);
      setSavedLoading(false);
      setUserLocation(null);
      setUnreadAlerts(false);
      setToastMessage(null);
      setSelectedZoneId('');
    }
  }, [isAuthenticated]);

  const alerts = useMemo(() => deriveNagpurAlerts(zones), [zones]);

  const savedZones = useMemo(() => {
    const byId = new Map(zones.map((z) => [z.id, z]));
    return savedZonesRecords.map((saved) => byId.get(saved.id) ?? saved);
  }, [savedZonesRecords, zones]);

  const savedZoneIds = useMemo(
    () => new Set(savedZones.map((z) => z.id)),
    [savedZones]
  );

  const toggleSaveZone = useCallback(
    async (zoneId: string) => {
      if (!isAuthenticated) {
        showToast('Sign in with your SthalSync account to save Nagpur parking locations.');
        return;
      }
      if (!isProfileRegistered) {
        showToast('Complete your SthalSync driver registration to save parking locations.');
        return;
      }

      const zone = zones.find((z) => z.id === zoneId) ?? savedZonesRecords.find((z) => z.id === zoneId);
      const label = zone?.title ?? 'location';
      const currentlySaved = savedZoneIds.has(zoneId);

      try {
        if (currentlySaved) {
          await removeNagpurZoneBookmark(zoneId);
          setSavedZonesRecords((prev) => prev.filter((z) => z.id !== zoneId));
          showToast(`Removed ${label} from your saved locations.`);
        } else {
          const savedRaw = await saveNagpurZoneBookmark(zoneId);
          const mapped = mapBackendLocationToParkingZone(savedRaw, userLocation);
          setSavedZonesRecords((prev) => [
            mapped,
            ...prev.filter((z) => z.id !== mapped.id),
          ]);
          showToast(`Saved ${mapped.title} to your account.`);
        }
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 404) {
          setSavedZonesRecords((prev) => prev.filter((z) => z.id !== zoneId));
        }
        showToast(
          err instanceof Error
            ? err.message
            : 'Unable to update saved parking locations.'
        );
      }
    },
    [
      isAuthenticated,
      isProfileRegistered,
      savedZoneIds,
      savedZonesRecords,
      showToast,
      userLocation,
      zones,
    ]
  );

  const removeSavedZone = useCallback(
    async (zoneId: string) => {
      if (!isProfileRegistered) {
        showToast('Sign in with a registered profile to manage saved locations.');
        return;
      }

      const zone = savedZonesRecords.find((z) => z.id === zoneId) ?? zones.find((z) => z.id === zoneId);
      const label = zone?.title ?? 'location';
      try {
        await removeNagpurZoneBookmark(zoneId);
        setSavedZonesRecords((prev) => prev.filter((z) => z.id !== zoneId));
        showToast(`Removed ${label} from your saved locations.`);
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 404) {
          setSavedZonesRecords((prev) => prev.filter((z) => z.id !== zoneId));
        }
        showToast(
          err instanceof Error
            ? err.message
            : 'Unable to remove saved parking location.'
        );
      }
    },
    [isProfileRegistered, savedZonesRecords, showToast, zones]
  );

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
      exploreZones: zones,
      catalogZones: zones,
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
      savedZones,
      savedLoading,
      savedError,
      refreshSavedZones,
      toggleSaveZone,
      removeSavedZone,
      unreadAlerts,
      markAlertsRead,
      toastMessage,
      showToast,
      dismissToast,
    }),
    [
      zones,
      zonesLoading,
      zonesError,
      lastSyncedAt,
      refreshZones,
      refreshZoneDetail,
      userLocation,
      alerts,
      vehicleMode,
      cycleVehicleMode,
      selectedZoneId,
      savedZoneIds,
      savedZones,
      savedLoading,
      savedError,
      refreshSavedZones,
      toggleSaveZone,
      removeSavedZone,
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
