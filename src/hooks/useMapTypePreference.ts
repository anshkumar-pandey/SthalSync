import { useCallback, useEffect, useState } from 'react';
import {
  MAP_TYPE_STORAGE_KEY,
  readMapTypePreference,
  writeMapTypePreference,
  type SthalSyncMapType,
} from '@/services/googleMapsStyles';

const MAP_TYPE_SYNC_EVENT = 'sthalsync-map-type-change';

export function useMapTypePreference() {
  const [mapType, setMapTypeState] = useState<SthalSyncMapType>(() =>
    readMapTypePreference()
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleCustom = (event: Event) => {
      const next = (event as CustomEvent<SthalSyncMapType>).detail;
      if (next === 'roadmap' || next === 'satellite') {
        setMapTypeState(next);
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== MAP_TYPE_STORAGE_KEY) return;
      setMapTypeState(readMapTypePreference());
    };

    window.addEventListener(MAP_TYPE_SYNC_EVENT, handleCustom);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(MAP_TYPE_SYNC_EVENT, handleCustom);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const setMapType = useCallback((next: SthalSyncMapType) => {
    setMapTypeState(next);
    writeMapTypePreference(next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent<SthalSyncMapType>(MAP_TYPE_SYNC_EVENT, { detail: next })
      );
    }
  }, []);

  return {
    mapType,
    setMapType,
  };
}
