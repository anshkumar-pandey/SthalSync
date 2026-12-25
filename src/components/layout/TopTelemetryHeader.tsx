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
  accentTone?: 'emerald' | 'info';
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
  accentTone = 'emerald',
}: TopTelemetryHeaderProps) {
  const isInfoTone = accentTone === 'info';
  return (
    <header className="h-16 shrink-0 border-b border-aurora-border bg-aurora-panel/88 backdrop-blur-xl px-4 lg:px-gutter-xl flex items-center justify-between gap-3 lg:gap-gutter-lg z-30 relative font-aurora-body">
      {/* Brand Wordmark + Contextual Location */}
      <div className="flex items-center gap-3 lg:gap-gutter-lg shrink-0">
        <div className="flex items-baseline gap-gutter-sm">
          <span className="font-aurora-display font-bold text-[17px] text-aurora-text tracking-tight">
            SthalSync
          </span>
          <span className="hidden lg:inline font-aurora-mono text-[11px] text-aurora-muted">
            URBAN INTEL
          </span>
        </div>
        <div className="h-5 w-px bg-aurora-border hidden xl:block" />
        <div className="hidden xl:flex items-center gap-gutter-xs">
          <span
            className={cn(
              'w-2 h-2 rounded-full',
              isInfoTone
                ? 'bg-[#1F6FB8] dark:bg-brand-blue'
                : 'bg-[#006C4F] dark:bg-brand-emerald'
            )}
          />
          <span className="font-aurora-body font-semibold text-[13px] text-aurora-text">
            Nagpur, MH
          </span>
          <span className="font-aurora-mono text-[11px] text-aurora-muted tabular-nums">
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
          className="inline-flex rounded-full border border-aurora-border bg-aurora-card/85 p-0.5"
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
                  'inline-flex items-center gap-gutter-xs px-3 py-1 rounded-full font-aurora-mono text-[11.5px] font-semibold transition-colors duration-state-change',
                  active
                    ? 'bg-[#006C4F] text-white dark:bg-brand-emerald dark:text-[#002B1E] shadow-sm'
                    : 'text-aurora-muted hover:text-aurora-text border border-transparent'
                )}
              >
                <MaterialIcon name={iconName} size={15} />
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
          className="relative w-9 h-9 rounded-full border border-aurora-border bg-aurora-panel/90 text-aurora-text hover:border-border-hover flex items-center justify-center transition-colors duration-state-change"
        >
          <MaterialIcon name="notifications" size={18} />
          {unreadAlerts ? (
            <span
              role="status"
              aria-label="New telemetry alert"
              className="absolute top-2 right-2 w-2 h-2 rounded-full bg-brand-emerald"
            />
          ) : null}
        </button>
      </div>
    </header>
  );
}
