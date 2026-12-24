import { CommandSearch } from '@/components/CommandSearch';
import { MaterialIcon } from '@/components/MaterialIcon';
import { ThemeModeSelector } from '@/components/ThemeModeSelector';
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
  return (
    <header className="h-16 shrink-0 border-b border-outline-variant bg-surface-container-lowest/85 dark:bg-surface-container-low/85 backdrop-blur-xl px-4 lg:px-gutter-xl flex items-center justify-between gap-3 lg:gap-gutter-lg z-30 relative">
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
          className="inline-flex rounded-xl border border-card-border bg-surface-container-low/85 dark:bg-surface-container/80 p-0.5"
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
                  'inline-flex items-center gap-gutter-xs px-gutter-md py-1 rounded-lg font-label text-label-sm transition-colors duration-state-change',
                  active
                    ? 'bg-surface-container-lowest dark:bg-surface-container-highest text-primary border border-card-border shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                )}
              >
                <MaterialIcon name={iconName} size={16} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <ThemeModeSelector variant="pill" />

        <button
          type="button"
          onClick={onToggleNotifications}
          aria-label="Notifications"
          className="relative w-9 h-9 rounded-xl border border-card-border bg-surface-container-lowest/90 dark:bg-surface-container/85 text-on-surface hover:border-border-hover flex items-center justify-center transition-colors duration-state-change"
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
