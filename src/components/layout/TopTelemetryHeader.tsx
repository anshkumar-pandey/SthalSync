import { CommandSearch } from '@/components/CommandSearch';
import { MaterialIcon } from '@/components/MaterialIcon';
import { useTheme } from '@/context/ThemeContext';
import type { GoogleSelectedPlace } from '@/services/googlePlaces';
import type { ParkingZone, VehicleMode } from '@/types/parking';
import { cn } from '@/utils/cn';

interface TopTelemetryHeaderProps {
  searchQuery: string;
  onSearchChange: (next: string) => void;
  suggestions: ParkingZone[];
  onSelectZone: (zoneId: string) => void;
  onSelectPlace?: (place: GoogleSelectedPlace) => void;
  onRecenter: () => void;
  vehicleMode: VehicleMode;
  onVehicleChange: (mode: VehicleMode) => void;
  unreadAlerts: boolean;
  onToggleNotifications: () => void;
}

const VEHICLES: Array<{ id: VehicleMode; label: string; iconName: string }> = [
  { id: 'car', label: '4W', iconName: 'directions_car' },
  { id: 'bike', label: '2W', iconName: 'two_wheeler' },
  { id: 'ev', label: 'EV', iconName: 'electric_car' },
];

export function TopTelemetryHeader({
  searchQuery,
  onSearchChange,
  suggestions,
  onSelectZone,
  onSelectPlace,
  onRecenter,
  vehicleMode,
  onVehicleChange,
  unreadAlerts,
  onToggleNotifications,
}: TopTelemetryHeaderProps) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <header className="h-16 shrink-0 border-b border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low px-4 lg:px-gutter-xl flex items-center justify-between gap-3 lg:gap-gutter-lg z-30 relative">
      {/* Brand Wordmark + Contextual Location */}
      <div className="flex items-center gap-3 lg:gap-gutter-lg shrink-0">
        <div className="flex items-baseline gap-gutter-sm">
          <span className="font-headline text-headline-md text-on-surface tracking-tight">
            SthalSync
          </span>
          <span className="hidden lg:inline font-mono text-mono-sm text-on-surface-variant">
            URBAN INTEL
          </span>
        </div>
        <div className="h-5 w-px bg-outline-variant hidden xl:block" />
        <div className="hidden xl:flex items-center gap-gutter-xs">
          <MaterialIcon name="near_me" size={16} className="text-primary" />
          <span className="font-label text-label-lg text-on-surface">
            Nagpur, MH
          </span>
          <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
            21.1458° N
          </span>
        </div>
      </div>

      {/* Command Search with Autocomplete */}
      <CommandSearch
        variant="desktop"
        value={searchQuery}
        onChange={onSearchChange}
        suggestions={suggestions}
        onSelectZone={onSelectZone}
        onSelectPlace={onSelectPlace}
        onRecenter={onRecenter}
      />

      {/* Vehicle Type Selector + Theme Switch + Notifications */}
      <div className="flex items-center gap-gutter-sm shrink-0">
        <div
          role="group"
          aria-label="Vehicle type"
          className="inline-flex rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-0.5"
        >
          {VEHICLES.map(({ id, label, iconName }) => {
            const active = vehicleMode === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => onVehicleChange(id)}
                className={cn(
                  'inline-flex items-center gap-gutter-xs px-gutter-md py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change',
                  active
                    ? 'bg-surface-container-lowest dark:bg-surface-container-highest text-primary border border-outline-variant'
                    : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                )}
              >
                <MaterialIcon name={iconName} size={16} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-pressed={isDark}
          className="w-10 h-10 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface hover:bg-surface-container-low dark:hover:bg-surface-container-high flex items-center justify-center transition-colors duration-state-change"
        >
          <MaterialIcon name={isDark ? 'light_mode' : 'dark_mode'} size={18} />
        </button>

        <button
          type="button"
          onClick={onToggleNotifications}
          aria-label="Notifications"
          className="relative w-10 h-10 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface hover:bg-surface-container-low dark:hover:bg-surface-container-high flex items-center justify-center transition-colors duration-state-change"
        >
          <MaterialIcon name="notifications" size={18} />
          {unreadAlerts ? (
            <span
              role="status"
              aria-label="New telemetry alert"
              className="absolute top-2 right-2 w-2 h-2 rounded-full bg-available"
            />
          ) : null}
        </button>
      </div>
    </header>
  );
}
