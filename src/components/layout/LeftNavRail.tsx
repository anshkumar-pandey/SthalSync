import { useMemo } from 'react';
import {
  CollapsibleSidebar,
  MobileNavDrawer,
  type SidebarAccentTone,
  type SidebarBrandConfig,
  type SidebarNavItem,
  type SidebarUtilityAction,
} from '@/components/layout/CollapsibleSidebar';
import { MaterialIcon } from '@/components/MaterialIcon';
import { useAuth } from '@/context/AuthContext';
import { useSidebarPreference } from '@/hooks/useSidebarPreference';
import type { NavSectionId } from '@/types/parking';
import { cn } from '@/utils/cn';

interface LeftNavRailProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  onOpenPermits?: () => void;
  onOpenAccount?: () => void;
  onOpenSettings: () => void;
}

interface DriverMobileDrawerProps extends LeftNavRailProps {
  open: boolean;
  onClose: () => void;
}

const DRIVER_NAV_ITEMS: Array<{
  id: NavSectionId;
  label: string;
  to: string;
  iconName: string;
  tone: SidebarAccentTone;
}> = [
    { id: 'explore', label: 'Explore map', to: '/explore', iconName: 'explore', tone: 'emerald' },
    { id: 'saved', label: 'Saved bays', to: '/saved', iconName: 'bookmark', tone: 'violet' },
    { id: 'routes', label: 'Active routes', to: '/routes', iconName: 'alt_route', tone: 'info' },
    { id: 'permits', label: 'Permit centre', to: '/permits', iconName: 'verified_user', tone: 'amber' },
  ];

function useDriverSidebarModel({
  onSelectSection,
  onOpenPermits,
  onOpenAccount,
  onOpenSettings,
}: Pick<
  LeftNavRailProps,
  'onSelectSection' | 'onOpenPermits' | 'onOpenAccount' | 'onOpenSettings'
>) {
  const { backendUser, firebaseUser, isAuthenticated } = useAuth();
  const displayName =
    backendUser?.full_name || firebaseUser?.displayName || firebaseUser?.email || '';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const handleAccountClick = onOpenAccount ?? onOpenPermits;

  const brand = useMemo<SidebarBrandConfig>(
    () => ({
      to: '/',
      ariaLabel: 'SthalSync Home',
      title: 'SthalSync',
      subtitle: 'NAGPUR DRIVER',
      iconVariant: 'desktop',
      brandSurface: 'card',
      onClick: () => onSelectSection('explore'),
    }),
    [onSelectSection]
  );

  const items = useMemo<SidebarNavItem[]>(
    () =>
      DRIVER_NAV_ITEMS.map(({ id, label, to, iconName, tone }) => ({
        id,
        label,
        to,
        icon: iconName,
        tone,
        onSelect: () => onSelectSection(id),
      })),
    [onSelectSection]
  );

  const utilityActions = useMemo<SidebarUtilityAction[]>(
    () => [
      {
        id: 'settings',
        label: 'Settings',
        icon: 'tune',
        onClick: onOpenSettings,
      },
    ],
    [onOpenSettings]
  );

  const renderFooter = (expanded: boolean, closeDrawer?: () => void) => {
    const accountLabel = isAuthenticated
      ? displayName || 'Driver Account'
      : 'Sign In / Driver Account';

    const onTriggerAccount = () => {
      closeDrawer?.();
      handleAccountClick?.();
    };

    if (!expanded) {
      return (
        <button
          type="button"
          onClick={onTriggerAccount}
          aria-label={
            isAuthenticated
              ? 'Driver account and reports'
              : 'Sign in or driver account'
          }
          title={accountLabel}
          className={cn(
            'group relative w-10 h-10 rounded border font-label text-label-sm flex items-center justify-center transition-colors duration-state-change',
            isAuthenticated
              ? 'bg-primary/10 border-primary text-primary'
              : 'bg-surface-container-high border-outline-variant text-on-surface hover:border-primary'
          )}
        >
          {isAuthenticated && initials ? (
            <span>{initials}</span>
          ) : (
            <MaterialIcon name="person" size={18} />
          )}
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={onTriggerAccount}
        aria-label={
          isAuthenticated
            ? 'Driver account and reports'
            : 'Sign in or driver account'
        }
        className="w-full flex items-center justify-between gap-2.5 rounded p-1.5 hover:bg-surface-container transition-colors duration-state-change text-left"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={cn(
              'w-8 h-8 rounded border font-label text-label-sm flex items-center justify-center shrink-0',
              isAuthenticated
                ? 'bg-primary/10 border-primary text-primary'
                : 'bg-surface-container-high border-outline-variant text-on-surface'
            )}
          >
            {isAuthenticated && initials ? (
              <span>{initials}</span>
            ) : (
              <MaterialIcon name="person" size={18} />
            )}
          </div>
          <div className="min-w-0">
            <span className="font-label text-label-lg text-on-surface block leading-tight truncate">
              {displayName || 'Driver Account'}
            </span>
            <span className="font-mono text-mono-sm text-primary block truncate">
              {backendUser?.role ?? (isAuthenticated ? 'DRIVER' : 'SIGN IN')}
            </span>
          </div>
        </div>
        <MaterialIcon
          name="chevron_right"
          size={18}
          className="text-on-surface-variant shrink-0"
        />
      </button>
    );
  };

  return {
    brand,
    items,
    utilityActions,
    renderFooter,
  };
}

export function LeftNavRail({
  activeSection,
  onSelectSection,
  onOpenPermits,
  onOpenAccount,
  onOpenSettings,
}: LeftNavRailProps) {
  const { expanded, toggleExpanded } = useSidebarPreference('driver');
  const { brand, items, utilityActions, renderFooter } = useDriverSidebarModel({
    onSelectSection,
    onOpenPermits,
    onOpenAccount,
    onOpenSettings,
  });

  return (
    <CollapsibleSidebar
      ariaLabel="Primary navigation"
      expanded={expanded}
      onToggleExpand={toggleExpanded}
      brand={brand}
      sectionHeading="NAVIGATION"
      items={items}
      activeId={activeSection}
      utilityActions={utilityActions}
      footerSlot={(isExpanded) => renderFooter(isExpanded)}
      heritageBackdrop={
        activeSection === 'routes'
          ? 'routes'
          : activeSection === 'explore'
            ? 'explore'
            : undefined
      }
    />
  );
}

export function DriverMobileDrawer({
  open,
  onClose,
  activeSection,
  onSelectSection,
  onOpenPermits,
  onOpenAccount,
  onOpenSettings,
}: DriverMobileDrawerProps) {
  const { brand, items, utilityActions, renderFooter } = useDriverSidebarModel({
    onSelectSection,
    onOpenPermits,
    onOpenAccount,
    onOpenSettings,
  });

  return (
    <MobileNavDrawer
      open={open}
      onClose={onClose}
      ariaLabel="Mobile driver navigation drawer"
      brand={brand}
      sectionHeading="NAVIGATION"
      items={items}
      activeId={activeSection}
      utilityActions={utilityActions}
      footerSlot={renderFooter(true, onClose)}
    />
  );
}
