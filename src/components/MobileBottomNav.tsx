import { Compass, SquareParking, User } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cn } from '@/utils/cn';

export function MobileBottomNav() {
  return (
    <nav
      aria-label="Mobile navigation"
      className="h-16 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low grid grid-cols-3 items-center shrink-0"
    >
      <NavLink
        to="/"
        end
        className={({ isActive }) =>
          cn(
            'flex flex-col items-center justify-center gap-0.5 py-1',
            isActive
              ? 'text-light-primary dark:text-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          )
        }
      >
        <Compass size={22} strokeWidth={2.2} aria-hidden="true" />
        <span className="font-label text-label-sm">Explore</span>
      </NavLink>

      <span
        aria-disabled="true"
        title="Active Session view will be added in a later phase"
        className="flex flex-col items-center justify-center gap-0.5 py-1 text-light-on-surface-variant dark:text-dark-on-surface-variant opacity-75 select-none cursor-default"
      >
        <SquareParking size={22} strokeWidth={1.8} aria-hidden="true" />
        <span className="font-label text-label-sm">Session</span>
      </span>

      <span
        aria-disabled="true"
        title="Account view will be added in a later phase"
        className="flex flex-col items-center justify-center gap-0.5 py-1 text-light-on-surface-variant dark:text-dark-on-surface-variant opacity-75 select-none cursor-default"
      >
        <User size={22} strokeWidth={1.8} aria-hidden="true" />
        <span className="font-label text-label-sm">Account</span>
      </span>
    </nav>
  );
}
