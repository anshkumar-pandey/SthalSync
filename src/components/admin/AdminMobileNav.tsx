import { Link } from 'react-router-dom';
import { MaterialIcon } from '@/components/MaterialIcon';
import type { AdminSectionId } from '@/types/admin';
import { cn } from '@/utils/cn';

interface AdminMobileNavProps {
  activeSection: AdminSectionId;
}

const ITEMS: Array<{
  id: AdminSectionId;
  label: string;
  to: string;
  icon: string;
}> = [
  { id: 'overview', label: 'Overview', to: '/admin/overview', icon: 'dashboard' },
  {
    id: 'inventory',
    label: 'Inventory',
    to: '/admin/inventory',
    icon: 'local_parking',
  },
  { id: 'reports', label: 'Reports', to: '/admin/reports', icon: 'flag' },
  { id: 'analytics', label: 'Analytics', to: '/admin/analytics', icon: 'analytics' },
];

export function AdminMobileNav({ activeSection }: AdminMobileNavProps) {
  return (
    <nav
      aria-label="Mobile admin navigation"
      className="sticky bottom-0 z-30 border-t border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low px-2 py-1.5 grid grid-cols-4 gap-1 shrink-0"
    >
      {ITEMS.map((item) => {
        const active = activeSection === item.id;
        return (
          <Link
            key={item.id}
            to={item.to}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'min-h-11 rounded flex flex-col items-center justify-center gap-0.5 transition-colors duration-state-change',
              active
                ? 'bg-primary text-on-primary'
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
