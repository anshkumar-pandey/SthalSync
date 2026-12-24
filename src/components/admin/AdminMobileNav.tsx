import { Link } from 'react-router-dom';
import { MaterialIcon } from '@/components/MaterialIcon';
import { useAuth } from '@/context/AuthContext';
import type { AdminSectionId } from '@/types/admin';
import { cn } from '@/utils/cn';

interface AdminMobileNavProps {
  activeSection: AdminSectionId;
}

type AdminNavTone = 'emerald' | 'info' | 'amber' | 'violet';

const ITEMS: Array<{
  id: AdminSectionId;
  label: string;
  to: string;
  icon: string;
  tone: AdminNavTone;
  adminOnly?: boolean;
}> = [
  { id: 'overview', label: 'Overview', to: '/admin/overview', icon: 'dashboard', tone: 'emerald' },
  {
    id: 'inventory',
    label: 'Inventory',
    to: '/admin/inventory',
    icon: 'local_parking',
    tone: 'info',
  },
  { id: 'reports', label: 'Reports', to: '/admin/reports', icon: 'flag', tone: 'amber' },
  { id: 'analytics', label: 'Analytics', to: '/admin/analytics', icon: 'analytics', tone: 'violet' },
  {
    id: 'governance',
    label: 'Governance',
    to: '/admin/governance',
    icon: 'admin_panel_settings',
    tone: 'emerald',
    adminOnly: true,
  },
];

const ACTIVE_PILL: Record<AdminNavTone, string> = {
  emerald: 'bg-primary text-on-primary shadow-sm',
  info: 'bg-info text-on-info shadow-sm',
  amber: 'bg-amber-accent text-on-amber shadow-sm',
  violet: 'bg-violet-accent text-on-violet shadow-sm',
};

export function AdminMobileNav({ activeSection }: AdminMobileNavProps) {
  const { backendUser } = useAuth();
  const isAdmin = backendUser?.role === 'ADMIN';
  const visibleItems = ITEMS.filter((item) => !item.adminOnly || isAdmin);

  return (
    <nav
      aria-label="Mobile admin navigation"
      className={cn(
        'sticky bottom-0 z-30 border-t border-outline-variant bg-surface-container-lowest/90 dark:bg-surface-container-low/90 backdrop-blur-xl px-2 py-1.5 grid gap-1 shrink-0',
        visibleItems.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
      )}
    >
      {visibleItems.map((item) => {
        const active = activeSection === item.id;
        return (
          <Link
            key={item.id}
            to={item.to}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'min-h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors duration-state-change',
              active
                ? ACTIVE_PILL[item.tone]
                : 'text-on-surface-variant hover:text-on-surface'
            )}
          >
            <MaterialIcon name={item.icon} size={18} filled={active} />
            <span className="font-label text-label-sm">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
