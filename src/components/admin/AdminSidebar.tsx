import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { NAGPUR_COORDS_FULL } from '@/data/nagpurCartography';
import { useSidebarPreference } from '@/hooks/useSidebarPreference';
import type { AdminSectionId } from '@/types/admin';

interface AdminSidebarProps {
  activeSection: AdminSectionId;
  activeReportCount: number;
  pendingEmployeeCount: number;
  onOpenSettings: () => void;
}

interface AdminMobileDrawerProps extends AdminSidebarProps {
  open: boolean;
  onClose: () => void;
}

const ADMIN_NAV: Array<{
  id: AdminSectionId;
  label: string;
  to: string;
  icon: string;
  tone: SidebarAccentTone;
  adminOnly?: boolean;
}> = [
  { id: 'overview', label: 'Overview', to: '/admin/overview', icon: 'dashboard', tone: 'emerald' },
  {
    id: 'inventory',
    label: 'Parking Inventory',
    to: '/admin/inventory',
    icon: 'local_parking',
    tone: 'info',
  },
  {
    id: 'reports',
    label: 'Reports & Issues',
    to: '/admin/reports',
    icon: 'flag',
    tone: 'amber',
  },
  { id: 'analytics', label: 'Analytics', to: '/admin/analytics', icon: 'analytics', tone: 'violet' },
  {
    id: 'governance',
    label: 'Employees & Audit',
    to: '/admin/governance',
    icon: 'admin_panel_settings',
    tone: 'emerald',
    adminOnly: true,
  },
];

const ADMIN_BRAND: SidebarBrandConfig = {
  to: '/admin/overview',
  ariaLabel: 'SthalSync Admin Console Home',
  title: 'SthalSync',
  subtitle: 'NAGPUR OPS',
  iconVariant: 'desktop',
  brandSurface: 'primary',
};

function useAdminSidebarModel({
  activeReportCount,
  pendingEmployeeCount,
  onOpenSettings,
}: Pick<
  AdminSidebarProps,
  'activeReportCount' | 'pendingEmployeeCount' | 'onOpenSettings'
>) {
  const { backendUser, logout } = useAuth();
  const navigate = useNavigate();

  const isAdmin = backendUser?.role === 'ADMIN';
  const displayName = backendUser?.full_name || 'Authenticated Operator';
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'OP';
  const roleLabel = backendUser?.role ?? 'VERIFIED';

  const items = useMemo<SidebarNavItem[]>(
    () =>
      ADMIN_NAV.filter((item) => !item.adminOnly || isAdmin).map((item) => ({
        id: item.id,
        label: item.label,
        to: item.to,
        icon: item.icon,
        tone: item.tone,
        badgeCount:
          item.id === 'reports'
            ? activeReportCount
            : item.id === 'governance'
              ? pendingEmployeeCount
              : null,
      })),
    [activeReportCount, isAdmin, pendingEmployeeCount]
  );

  const utilityActions = useMemo<SidebarUtilityAction[]>(
    () => [
      {
        id: 'theme-display',
        label: 'Theme & Display',
        icon: 'tune',
        onClick: onOpenSettings,
      },
    ],
    [onOpenSettings]
  );

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const renderFooter = (expanded: boolean) => {
    if (!expanded) {
      return (
        <>
          <div
            title={`${displayName} (${roleLabel})`}
            aria-label={`${displayName} (${roleLabel})`}
            className="w-9 h-9 rounded bg-primary text-on-primary flex items-center justify-center font-mono text-mono-sm"
          >
            {initials}
          </div>
          <button
            type="button"
            onClick={() => {
              void handleLogout();
            }}
            aria-label="Sign out"
            title="Sign out"
            className="w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface-variant hover:text-on-surface hover:border-primary flex items-center justify-center transition-colors duration-state-change"
          >
            <MaterialIcon name="logout" size={16} />
          </button>
        </>
      );
    }

    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded bg-primary text-on-primary flex items-center justify-center font-mono text-mono-sm shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <span className="font-label text-label-lg text-on-surface block leading-tight truncate">
                {displayName}
              </span>
              <span className="font-mono text-mono-sm text-primary block truncate">
                {roleLabel}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              void handleLogout();
            }}
            aria-label="Sign out"
            title="Sign out"
            className="w-8 h-8 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface-variant hover:text-on-surface hover:border-primary flex items-center justify-center shrink-0 transition-colors duration-state-change"
          >
            <MaterialIcon name="logout" size={16} />
          </button>
        </div>
        <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
          {NAGPUR_COORDS_FULL}
        </span>
      </div>
    );
  };

  return {
    items,
    utilityActions,
    renderFooter,
  };
}

export function AdminSidebar({
  activeSection,
  activeReportCount,
  pendingEmployeeCount,
  onOpenSettings,
}: AdminSidebarProps) {
  const { expanded, toggleExpanded } = useSidebarPreference('admin');
  const { items, utilityActions, renderFooter } = useAdminSidebarModel({
    activeReportCount,
    pendingEmployeeCount,
    onOpenSettings,
  });

  return (
    <CollapsibleSidebar
      ariaLabel="Admin navigation"
      expanded={expanded}
      onToggleExpand={toggleExpanded}
      brand={ADMIN_BRAND}
      sectionHeading="OPERATIONS"
      items={items}
      activeId={activeSection}
      utilityActions={utilityActions}
      footerSlot={renderFooter}
    />
  );
}

export function AdminMobileDrawer({
  open,
  onClose,
  activeSection,
  activeReportCount,
  pendingEmployeeCount,
  onOpenSettings,
}: AdminMobileDrawerProps) {
  const { items, utilityActions, renderFooter } = useAdminSidebarModel({
    activeReportCount,
    pendingEmployeeCount,
    onOpenSettings,
  });

  return (
    <MobileNavDrawer
      open={open}
      onClose={onClose}
      ariaLabel="Mobile admin navigation drawer"
      brand={ADMIN_BRAND}
      sectionHeading="OPERATIONS"
      items={items}
      activeId={activeSection}
      utilityActions={utilityActions}
      footerSlot={renderFooter(true)}
    />
  );
}
