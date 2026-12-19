import { Link } from 'react-router-dom';
import { SthalSyncBrandMark } from '@/assets/SthalSyncBrandMark';
import { MaterialIcon } from '@/components/MaterialIcon';
import { useAuth } from '@/context/AuthContext';
import type { NavSectionId } from '@/types/parking';
import { cn } from '@/utils/cn';

interface LeftNavRailProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  onOpenPermits?: () => void;
  onOpenAccount?: () => void;
  onOpenSettings: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSectionId;
  label: string;
  to: string;
  iconName: string;
}> = [
  { id: 'explore', label: 'Explore map', to: '/explore', iconName: 'explore' },
  { id: 'saved', label: 'Saved bays', to: '/saved', iconName: 'bookmark' },
  { id: 'routes', label: 'Active routes', to: '/routes', iconName: 'alt_route' },
  { id: 'permits', label: 'Permit centre', to: '/permits', iconName: 'verified_user' },
];

export function LeftNavRail({
  activeSection,
  onSelectSection,
  onOpenPermits,
  onOpenAccount,
  onOpenSettings,
}: LeftNavRailProps) {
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

  return (
    <aside
      aria-label="Primary navigation"
      className="w-16 shrink-0 min-h-screen border-r border-outline-variant bg-surface-container-lowest flex flex-col items-center justify-between py-gutter-lg z-30"
    >
      <div className="flex flex-col items-center gap-gutter-xl">
        <Link
          to="/"
          onClick={() => onSelectSection('explore')}
          aria-label="SthalSync Home"
          className="w-10 h-10 rounded bg-surface-container-lowest dark:bg-surface-container border border-outline-variant flex items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary hover:border-primary transition-colors duration-state-change"
        >
          <SthalSyncBrandMark size={26} variant="desktop" />
        </Link>

        <nav className="flex flex-col items-center gap-gutter-sm">
          {NAV_ITEMS.map(({ id, label, to, iconName }) => {
            const active = activeSection === id;
            return (
              <Link
                key={id}
                to={to}
                aria-label={label}
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectSection(id)}
                className={cn(
                  'w-11 h-11 rounded border flex items-center justify-center transition-colors duration-state-change ease-state-change',
                  active
                    ? 'border-transparent bg-primary text-on-primary'
                    : 'border-transparent text-on-surface-variant hover:bg-surface-container-low dark:hover:bg-surface-container-high hover:text-on-surface'
                )}
              >
                <MaterialIcon name={iconName} size={20} filled={active} />
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col items-center gap-gutter-sm">
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Settings"
          className="w-11 h-11 rounded text-on-surface-variant hover:bg-surface-container-low dark:hover:bg-surface-container-high hover:text-on-surface flex items-center justify-center transition-colors duration-state-change"
        >
          <MaterialIcon name="tune" size={20} />
        </button>
        <button
          type="button"
          onClick={handleAccountClick}
          aria-label={isAuthenticated ? 'Driver account and reports' : 'Sign in or driver account'}
          title={isAuthenticated ? displayName || 'Driver Account' : 'Sign In / Driver Account'}
          className={cn(
            'w-9 h-9 rounded border font-label text-label-sm flex items-center justify-center transition-colors duration-state-change',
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
      </div>
    </aside>
  );
}
