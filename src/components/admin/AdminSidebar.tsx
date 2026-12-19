import { Link, useNavigate } from 'react-router-dom';
import { SthalSyncBrandMark } from '@/assets/SthalSyncBrandMark';
import { MaterialIcon } from '@/components/MaterialIcon';
import { useAuth } from '@/context/AuthContext';
import { NAGPUR_COORDS_FULL } from '@/data/nagpurCartography';
import type { AdminSectionId } from '@/types/admin';
import { cn } from '@/utils/cn';

interface AdminSidebarProps {
  activeSection: AdminSectionId;
  activeReportCount: number;
  pendingEmployeeCount: number;
  onOpenSettings: () => void;
}

const ADMIN_NAV: Array<{
  id: AdminSectionId;
  label: string;
  to: string;
  icon: string;
  adminOnly?: boolean;
}> = [
  { id: 'overview', label: 'Overview', to: '/admin/overview', icon: 'dashboard' },
  {
    id: 'inventory',
    label: 'Parking Inventory',
    to: '/admin/inventory',
    icon: 'local_parking',
  },
  {
    id: 'reports',
    label: 'Reports & Issues',
    to: '/admin/reports',
    icon: 'flag',
  },
  { id: 'analytics', label: 'Analytics', to: '/admin/analytics', icon: 'analytics' },
  {
    id: 'governance',
    label: 'Employees & Audit',
    to: '/admin/governance',
    icon: 'admin_panel_settings',
    adminOnly: true,
  },
];

export function AdminSidebar({
  activeSection,
  activeReportCount,
  pendingEmployeeCount,
  onOpenSettings,
}: AdminSidebarProps) {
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

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <aside
      aria-label="Admin navigation"
      className="w-60 shrink-0 min-h-screen border-r border-outline-variant bg-surface-container-low dark:bg-surface-container-lowest flex flex-col justify-between z-30"
    >
      <div className="flex flex-col">
        {/* Brand Lockup */}
        <div className="px-5 py-4 border-b border-outline-variant flex items-center gap-3">
          <Link
            to="/admin/overview"
            className="w-9 h-9 rounded bg-primary text-on-primary flex items-center justify-center shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            aria-label="SthalSync Admin Console Home"
          >
            <SthalSyncBrandMark size={20} variant="desktop" />
          </Link>
          <div>
            <span className="font-headline text-headline-md text-on-surface block leading-none">
              SthalSync
            </span>
            <span className="font-mono text-mono-sm text-primary">
              NAGPUR OPS
            </span>
          </div>
        </div>

        {/* Primary Admin Links */}
        <nav className="p-3 flex flex-col gap-1">
          {ADMIN_NAV.filter((item) => !item.adminOnly || isAdmin).map((item) => {
            const active = activeSection === item.id;
            const badgeCount =
              item.id === 'reports'
                ? activeReportCount
                : item.id === 'governance'
                  ? pendingEmployeeCount
                  : null;

            return (
              <Link
                key={item.id}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'min-h-10 px-3 rounded flex items-center justify-between gap-2 font-label text-label-lg transition-colors duration-state-change',
                  active
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                )}
              >
                <span className="flex items-center gap-2.5">
                  <MaterialIcon name={item.icon} size={18} filled={active} />
                  <span>{item.label}</span>
                </span>
                {badgeCount !== null && badgeCount > 0 ? (
                  <span
                    className={cn(
                      'font-mono text-mono-sm px-1.5 py-0.5 rounded-sm border tabular-nums',
                      active
                        ? 'bg-on-primary/15 border-on-primary/30 text-on-primary'
                        : 'bg-surface-container border-outline-variant text-on-surface'
                    )}
                  >
                    {badgeCount}
                  </span>
                ) : null}
              </Link>
            );
          })}

          <Link
            to="/explore"
            className="min-h-10 px-3 rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface flex items-center gap-2.5 font-label text-label-lg transition-colors duration-state-change"
          >
            <MaterialIcon name="explore" size={18} />
            <span>Driver Explore</span>
          </Link>

          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-10 px-3 rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface flex items-center justify-between gap-2 font-label text-label-lg transition-colors duration-state-change text-left"
          >
            <span className="flex items-center gap-2.5">
              <MaterialIcon name="tune" size={18} />
              <span>Theme &amp; Display</span>
            </span>
          </button>
        </nav>
      </div>

      {/* Bottom Authenticated Operator Block */}
      <div className="p-4 border-t border-outline-variant flex flex-col gap-2 bg-surface-container dark:bg-surface-container-low">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded bg-primary text-on-primary flex items-center justify-center font-mono text-mono-sm shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <span className="font-label text-label-lg text-on-surface block leading-tight truncate">
                {displayName}
              </span>
              <span className="font-mono text-mono-sm text-primary block">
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
    </aside>
  );
}
