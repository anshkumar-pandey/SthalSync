import { Link } from 'react-router-dom';
import { MaterialIcon } from '@/components/MaterialIcon';
import type { NavSectionId } from '@/types/parking';
import { cn } from '@/utils/cn';

interface MobileBottomNavProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  onOpenPermits?: () => void;
}

export function MobileBottomNav({
  activeSection,
  onSelectSection,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Primary mobile navigation"
      className="h-16 border-t border-aurora-border bg-aurora-panel/92 backdrop-blur-xl grid grid-cols-4 z-40 shrink-0 px-1.5 font-aurora-body"
    >
      <Link
        to="/explore"
        onClick={() => onSelectSection('explore')}
        aria-current={activeSection === 'explore' ? 'page' : undefined}
        className={cn(
          'my-1.5 mx-0.5 rounded-full flex flex-col items-center justify-center gap-0.5 transition-colors duration-state-change',
          activeSection === 'explore'
            ? 'bg-available-container/70 text-[#006C4F] dark:text-brand-emerald font-semibold'
            : 'text-aurora-muted hover:text-aurora-text'
        )}
      >
        <MaterialIcon
          name="explore"
          size={20}
          filled={activeSection === 'explore'}
        />
        <span className="font-aurora-body font-semibold text-[11px]">Explore</span>
      </Link>

      <Link
        to="/saved"
        onClick={() => onSelectSection('saved')}
        aria-current={activeSection === 'saved' ? 'page' : undefined}
        className={cn(
          'my-1.5 mx-0.5 rounded-full flex flex-col items-center justify-center gap-0.5 transition-colors duration-state-change',
          activeSection === 'saved'
            ? 'bg-violet-container/80 text-violet-accent font-semibold'
            : 'text-aurora-muted hover:text-aurora-text'
        )}
      >
        <MaterialIcon
          name="bookmark"
          size={20}
          filled={activeSection === 'saved'}
        />
        <span className="font-aurora-body font-semibold text-[11px]">Saved</span>
      </Link>

      <Link
        to="/routes"
        onClick={() => onSelectSection('routes')}
        aria-current={activeSection === 'routes' ? 'page' : undefined}
        className={cn(
          'my-1.5 mx-0.5 rounded-full flex flex-col items-center justify-center gap-0.5 transition-colors duration-state-change',
          activeSection === 'routes'
            ? 'bg-info-container/80 text-[#1F6FB8] dark:text-brand-blue font-semibold'
            : 'text-aurora-muted hover:text-aurora-text'
        )}
      >
        <MaterialIcon name="alt_route" size={20} />
        <span className="font-aurora-body font-semibold text-[11px]">Routes</span>
      </Link>

      <Link
        to="/permits"
        onClick={() => onSelectSection('permits')}
        aria-current={activeSection === 'permits' ? 'page' : undefined}
        className={cn(
          'my-1.5 mx-0.5 rounded-full flex flex-col items-center justify-center gap-0.5 transition-colors duration-state-change',
          activeSection === 'permits'
            ? 'bg-amber-container/80 text-amber-accent font-semibold'
            : 'text-aurora-muted hover:text-aurora-text'
        )}
      >
        <MaterialIcon
          name="verified_user"
          size={20}
          filled={activeSection === 'permits'}
        />
        <span className="font-aurora-body font-semibold text-[11px]">Permits</span>
      </Link>
    </nav>
  );
}
