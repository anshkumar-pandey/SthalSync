import { useCallback, useEffect, useState } from 'react';
import {
  SIDEBAR_STORAGE_KEYS,
  readSidebarExpandedPreference,
  writeSidebarExpandedPreference,
  type SidebarScope,
} from '@/utils/sidebarPreference';

const SIDEBAR_SYNC_EVENT = 'sthalsync-sidebar-preference-change';

interface SidebarSyncDetail {
  scope: SidebarScope;
  expanded: boolean;
}

export function useSidebarPreference(scope: SidebarScope) {
  const [expanded, setExpandedState] = useState<boolean>(() =>
    readSidebarExpandedPreference(scope)
  );

  useEffect(() => {
    setExpandedState(readSidebarExpandedPreference(scope));
  }, [scope]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleCustomSync = (event: Event) => {
      const detail = (event as CustomEvent<SidebarSyncDetail>).detail;
      if (detail?.scope === scope) {
        setExpandedState(detail.expanded);
      }
    };

    const handleStorageSync = (event: StorageEvent) => {
      if (event.key !== SIDEBAR_STORAGE_KEYS[scope]) return;
      setExpandedState(readSidebarExpandedPreference(scope));
    };

    window.addEventListener(SIDEBAR_SYNC_EVENT, handleCustomSync);
    window.addEventListener('storage', handleStorageSync);
    return () => {
      window.removeEventListener(SIDEBAR_SYNC_EVENT, handleCustomSync);
      window.removeEventListener('storage', handleStorageSync);
    };
  }, [scope]);

  const setExpanded = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      setExpandedState((prev) => {
        const resolved = typeof next === 'function' ? next(prev) : next;
        writeSidebarExpandedPreference(scope, resolved);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent<SidebarSyncDetail>(SIDEBAR_SYNC_EVENT, {
              detail: { scope, expanded: resolved },
            })
          );
        }
        return resolved;
      });
    },
    [scope]
  );

  const toggleExpanded = useCallback(() => {
    setExpanded((prev) => !prev);
  }, [setExpanded]);

  return {
    expanded,
    setExpanded,
    toggleExpanded,
  };
}
