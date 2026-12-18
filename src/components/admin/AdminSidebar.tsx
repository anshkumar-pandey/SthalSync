import { Link } from 'react-router-dom';
import { SthalSyncBrandMark } from '@/assets/SthalSyncBrandMark';
import { MaterialIcon } from '@/components/MaterialIcon';
import type { AdminSectionId } from '@/types/admin';
import { cn } from '@/utils/cn';

interface AdminSidebarProps {
  activeSection: AdminSectionId;
  activeReportCount: number;
  onOpenSettings: () => void;
}

const ADMIN_NAV: Array<{
  id: AdminSectionId;
  label: string;
  to: string;
  icon: string;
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
];

export function AdminSidebar({
  activeSection,
  activeReportCount,
  onOpenSettings,
}: AdminSidebarProps) {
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
              ADMIN CONSOLE
            </span>
          </div>
        </div>

        {/* Primary Admin Links */}
        <nav className="p-3 flex flex-col gap-1">
          {ADMIN_NAV.map((item) => {
            const active = activeSection === item.id;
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
                {item.id === 'reports' ? (
                  <span
                    className={cn(
                      'font-mono text-mono-sm px-1.5 py-0.5 rounded-sm border tabular-nums',
                      active
                        ? 'bg-on-primary/15 border-on-primary/30 text-on-primary'
                        : 'bg-surface-container border-outline-variant text-on-surface'
                    )}
                  >
                    {activeReportCount}
                  </span>
                ) : null}
              </Link>
            );
          })}

          <Link
            to="/permits"
            className="min-h-10 px-3 rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface flex items-center gap-2.5 font-label text-label-lg transition-colors duration-state-change"
          >
            <MaterialIcon name="badge" size={18} />
            <span>Permits</span>
          </Link>

          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-10 px-3 rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface flex items-center justify-between gap-2 font-label text-label-lg transition-colors duration-state-change text-left"
          >
            <span className="flex items-center gap-2.5">
              <MaterialIcon name="tune" size={18} />
              <span>Settings</span>
            </span>
            <span className="font-mono text-mono-sm text-on-surface-variant">
              DEMO
            </span>
          </button>
        </nav>
      </div>

      {/* Bottom Operator Block (Explicitly Demo, No Official Auth Claim) */}
      <div className="p-4 border-t border-outline-variant flex flex-col gap-2 bg-surface-container dark:bg-surface-container-low">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded bg-primary text-on-primary flex items-center justify-center font-mono text-mono-sm shrink-0">
            AR
          </div>
          <div className="min-w-0">
            <span className="font-label text-label-lg text-on-surface block leading-tight truncate">
              Ananya Rao
            </span>
            <span className="font-mono text-mono-sm text-primary block">
              OPS LEAD · DEMO
            </span>
          </div>
        </div>
        <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
          12.9716° N · 77.5946° E
        </span>
      </div>
    </aside>
  );
}
