import { Bell, Bike, Car, Moon, Sun, Zap } from 'lucide-react';
import { SthalSyncBrandMark } from '@/assets/SthalSyncBrandMark';
import { CommandSearch } from '@/components/CommandSearch';
import { useTheme } from '@/context/ThemeContext';
import type { ParkingZone, VehicleMode, ZoneFilterId } from '@/types/parking';
import { cn } from '@/utils/cn';

interface MobileHeaderDockProps {
  searchQuery: string;
  onSearchChange: (next: string) => void;
  suggestions: ParkingZone[];
  onSelectZone: (zoneId: string) => void;
  onRecenter: () => void;
  vehicleMode: VehicleMode;
  onCycleVehicle: () => void;
  zoneFilter: ZoneFilterId;
  onFilterChange: (next: ZoneFilterId) => void;
  unreadAlerts: boolean;
  onToggleNotifications: () => void;
}

const MOBILE_FILTERS: Array<{ id: ZoneFilterId; label: string }> = [
  { id: 'all', label: 'All Zones' },
  { id: 'open', label: 'Open Now' },
  { id: 'legal', label: 'Verified Legal' },
  { id: 'near', label: '< 500 m' },
  { id: 'covered', label: 'Covered' },
];

export function MobileHeaderDock({
  searchQuery,
  onSearchChange,
  suggestions,
  onSelectZone,
  onRecenter,
  vehicleMode,
  onCycleVehicle,
  zoneFilter,
  onFilterChange,
  unreadAlerts,
  onToggleNotifications,
}: MobileHeaderDockProps) {
  const { isDark, toggleTheme } = useTheme();
  const VehicleIcon =
    vehicleMode === 'bike' ? Bike : vehicleMode === 'ev' ? Zap : Car;
  const vehicleLabel =
    vehicleMode === 'bike' ? '2W' : vehicleMode === 'ev' ? 'EV' : '4W';

  return (
    <header className="px-gutter-lg pt-gutter-md pb-gutter-sm bg-surface-container-lowest dark:bg-surface-container-low border-b border-outline-variant z-30 flex flex-col gap-gutter-sm shrink-0">
      <div className="flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <div className="w-8 h-8 rounded bg-primary dark:bg-primary-container text-on-primary dark:text-on-primary-container flex items-center justify-center shrink-0">
            <SthalSyncBrandMark size={18} variant="mobile" />
          </div>
          <div className="min-w-0">
            <span className="font-headline text-headline-md text-on-surface block leading-none">
              SthalSync
            </span>
            <span className="font-mono text-mono-sm text-on-surface-variant truncate block mt-0.5">
              BENGALURU CENTRAL
            </span>
          </div>
        </div>

        <div className="flex items-center gap-gutter-xs shrink-0">
          <button
            type="button"
            onClick={onCycleVehicle}
            aria-label={`Vehicle type: ${vehicleLabel}`}
            className="inline-flex items-center gap-1 px-gutter-sm py-1.5 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-primary font-label text-label-sm"
          >
            <VehicleIcon size={16} strokeWidth={2} aria-hidden="true" />
            <span>{vehicleLabel}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-pressed={isDark}
            className="w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface flex items-center justify-center"
          >
            {isDark ? (
              <Sun size={18} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Moon size={18} strokeWidth={2} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleNotifications}
            aria-label="Notifications"
            className="relative w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface flex items-center justify-center"
          >
            <Bell size={18} strokeWidth={2} aria-hidden="true" />
            {unreadAlerts ? (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-available" />
            ) : null}
          </button>
        </div>
      </div>

      <CommandSearch
        variant="mobile"
        value={searchQuery}
        onChange={onSearchChange}
        suggestions={suggestions}
        onSelectZone={onSelectZone}
        onRecenter={onRecenter}
      />

      <div
        className="flex items-center gap-gutter-xs overflow-x-auto no-scrollbar pb-0.5"
        role="group"
        aria-label="Filter parking zones"
      >
        {MOBILE_FILTERS.map(({ id, label }) => {
          const active = zoneFilter === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => onFilterChange(id)}
              className={cn(
                'shrink-0 px-gutter-md py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change',
                active
                  ? 'bg-primary text-on-primary border border-primary'
                  : 'border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface-variant'
              )}
            >
              {label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
