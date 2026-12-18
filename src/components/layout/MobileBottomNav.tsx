import { Bookmark, Compass, Route, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { NavSectionId } from '@/types/parking';
import { cn } from '@/utils/cn';

interface MobileBottomNavProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  onOpenPermits: () => void;
}

export function MobileBottomNav({
  activeSection,
  onSelectSection,
  onOpenPermits,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Primary mobile navigation"
      className="h-16 border-t border-outline-variant bg-surface-container-lowest grid grid-cols-4 z-40 shrink-0"
    >
      <Link
        to="/explore"
        onClick={() => onSelectSection('explore')}
        aria-current={activeSection === 'explore' ? 'page' : undefined}
        className={cn(
          'flex flex-col items-center justify-center gap-0.5',
          activeSection === 'explore' ? 'text-primary' : 'text-on-surface-variant'
        )}
      >
        <Compass size={20} strokeWidth={2} aria-hidden="true" />
        <span className="font-label text-label-sm">Explore</span>
      </Link>

      <Link
        to="/saved"
        onClick={() => onSelectSection('saved')}
        aria-current={activeSection === 'saved' ? 'page' : undefined}
        className={cn(
          'flex flex-col items-center justify-center gap-0.5',
          activeSection === 'saved' ? 'text-primary' : 'text-on-surface-variant'
        )}
      >
        <Bookmark size={20} strokeWidth={2} aria-hidden="true" />
        <span className="font-label text-label-sm">Saved</span>
      </Link>

      <Link
        to="/routes"
        onClick={() => onSelectSection('routes')}
        aria-current={activeSection === 'routes' ? 'page' : undefined}
        className={cn(
          'flex flex-col items-center justify-center gap-0.5',
          activeSection === 'routes' ? 'text-primary' : 'text-on-surface-variant'
        )}
      >
        <Route size={20} strokeWidth={2} aria-hidden="true" />
        <span className="font-label text-label-sm">Routes</span>
      </Link>

      <button
        type="button"
        onClick={onOpenPermits}
        aria-current={activeSection === 'permits' ? 'page' : undefined}
        className={cn(
          'flex flex-col items-center justify-center gap-0.5',
          activeSection === 'permits' ? 'text-primary' : 'text-on-surface-variant'
        )}
      >
        <ShieldCheck size={20} strokeWidth={2} aria-hidden="true" />
        <span className="font-label text-label-sm">Permits</span>
      </button>
    </nav>
  );
}
