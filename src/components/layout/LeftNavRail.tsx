import {
  Bookmark,
  Compass,
  Route,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { SthalSyncBrandMark } from '@/assets/SthalSyncBrandMark';
import type { NavSectionId } from '@/types/parking';
import { cn } from '@/utils/cn';

interface LeftNavRailProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  onOpenPermits: () => void;
  onOpenSettings: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSectionId;
  label: string;
  to: string;
  Icon: typeof Compass;
}> = [
  { id: 'explore', label: 'Explore map', to: '/explore', Icon: Compass },
  { id: 'saved', label: 'Saved bays', to: '/saved', Icon: Bookmark },
  { id: 'routes', label: 'Active routes', to: '/routes', Icon: Route },
];

export function LeftNavRail({
  activeSection,
  onSelectSection,
  onOpenPermits,
  onOpenSettings,
}: LeftNavRailProps) {
  return (
    <aside
      aria-label="Primary navigation"
      className="w-16 shrink-0 min-h-screen border-r border-outline-variant bg-surface-container-lowest flex flex-col items-center justify-between py-gutter-lg z-30"
    >
      <div className="flex flex-col items-center gap-gutter-xl">
        <Link
          to="/explore"
          onClick={() => onSelectSection('explore')}
          aria-label="SthalSync Home"
          className="w-10 h-10 rounded bg-primary dark:bg-primary-container text-on-primary dark:text-on-primary-container flex items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <SthalSyncBrandMark size={22} variant="desktop" />
        </Link>

        <nav className="flex flex-col items-center gap-gutter-sm">
          {NAV_ITEMS.map(({ id, label, to, Icon }) => {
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
                <Icon size={20} strokeWidth={2} aria-hidden="true" />
              </Link>
            );
          })}

          <button
            type="button"
            onClick={onOpenPermits}
            aria-label="Permit wallet"
            aria-current={activeSection === 'permits' ? 'page' : undefined}
            className={cn(
              'w-11 h-11 rounded border flex items-center justify-center transition-colors duration-state-change ease-state-change',
              activeSection === 'permits'
                ? 'border-transparent bg-primary text-on-primary'
                : 'border-transparent text-on-surface-variant hover:bg-surface-container-low dark:hover:bg-surface-container-high hover:text-on-surface'
            )}
          >
            <ShieldCheck size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        </nav>
      </div>

      <div className="flex flex-col items-center gap-gutter-sm">
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Settings"
          className="w-11 h-11 rounded text-on-surface-variant hover:bg-surface-container-low dark:hover:bg-surface-container-high hover:text-on-surface flex items-center justify-center transition-colors duration-state-change"
        >
          <SlidersHorizontal size={20} strokeWidth={2} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onOpenPermits}
          aria-label="Driver profile"
          className="w-9 h-9 rounded bg-surface-container-high border border-outline-variant text-on-surface font-label text-label-sm flex items-center justify-center hover:border-primary transition-colors duration-state-change"
        >
          <span>AK</span>
        </button>
      </div>
    </aside>
  );
}
