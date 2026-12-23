export type SidebarScope = 'admin' | 'driver';

export const SIDEBAR_STORAGE_KEYS: Record<SidebarScope, string> = {
  admin: 'sthalsync-admin-sidebar-expanded',
  driver: 'sthalsync-driver-sidebar-expanded',
};

// Preserve existing initial UX: Admin opens expanded; Driver rail opens compact.
export const SIDEBAR_DEFAULT_EXPANDED: Record<SidebarScope, boolean> = {
  admin: true,
  driver: false,
};

export function readSidebarExpandedPreference(
  scope: SidebarScope,
  storage?: Pick<Storage, 'getItem'> | null
): boolean {
  const defaultValue = SIDEBAR_DEFAULT_EXPANDED[scope];
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;

  if (!targetStorage) return defaultValue;

  try {
    const raw = targetStorage.getItem(SIDEBAR_STORAGE_KEYS[scope]);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // Ignore storage read restrictions.
  }
  return defaultValue;
}

export function writeSidebarExpandedPreference(
  scope: SidebarScope,
  expanded: boolean,
  storage?: Pick<Storage, 'setItem'> | null
): void {
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;

  if (!targetStorage) return;

  try {
    targetStorage.setItem(SIDEBAR_STORAGE_KEYS[scope], expanded ? 'true' : 'false');
  } catch {
    // Ignore storage write restrictions.
  }
}
