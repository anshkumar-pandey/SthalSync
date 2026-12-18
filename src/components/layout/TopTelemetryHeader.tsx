import {
  Bell,
  Bike,
  Car,
  Moon,
  Navigation2,
  Sun,
  Zap,
} from 'lucide-react';
import { CommandSearch } from '@/components/CommandSearch';
import { useTheme } from '@/context/ThemeContext';
import type { ParkingZone, VehicleMode } from '@/types/parking';
import { cn } from '@/utils/cn';

interface TopTelemetryHeaderProps {
  searchQuery: string;
  onSearchChange: (next: string) => void;
  suggestions: ParkingZone[];
  onSelectZone: (zoneId: string) => void;
  onRecenter: () => void;
  vehicleMode: VehicleMode;
  onVehicleChange: (mode: VehicleMode) => void;
  unreadAlerts: boolean;
  onToggleNotifications: () => void;
}

const VEHICLES: Array<{ id: VehicleMode; label: string; Icon: typeof Car }> = [
  { id: 'car', label: '4W', Icon: Car },
  { id: 'bike', label: '2W', Icon: Bike },
  { id: 'ev', label: 'EV', Icon: Zap },
];

export function TopTelemetryHeader({
  searchQuery,
  onSearchChange,
  suggestions,
  onSelectZone,
  onRecenter,
  vehicleMode,
  onVehicleChange,
  unreadAlerts,
  onToggleNotifications,
}: TopTelemetryHeaderProps) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <header className="h-16 shrink-0 border-b border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low px-gutter-xl flex items-center justify-between gap-gutter-lg z-30 relative">
      {/* Brand Wordmark + Contextual Location */}
      <div className="flex items-center gap-gutter-lg shrink-0">
        <div className="flex items-baseline gap-gutter-sm">
          <span className="font-headline text-headline-md text-on-surface tracking-tight">
            SthalSync
          </span>
          <span className="font-mono text-mono-sm text-on-surface-variant">
            URBAN INTEL
          </span>
        </div>
        <div className="h-5 w-px bg-outline-variant hidden xl:block" />
        <div className="hidden xl:flex items-center gap-gutter-xs">
          <Navigation2
            size={15}
            strokeWidth={2}
            className="text-primary"
            aria-hidden="true"
          />
          <span className="font-label text-label-lg text-on-surface">
            Bengaluru Central
          </span>
          <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
            12.9716° N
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
        onRecenter={onRecenter}
      />

      {/* Vehicle Type Selector + Theme Switch + Notifications */}
      <div className="flex items-center gap-gutter-sm shrink-0">
        <div
          role="group"
          aria-label="Vehicle type"
          className="inline-flex rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-0.5"
        >
          {VEHICLES.map(({ id, label, Icon }) => {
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
                <Icon size={16} strokeWidth={2} aria-hidden="true" />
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
          className="relative w-10 h-10 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface hover:bg-surface-container-low dark:hover:bg-surface-container-high flex items-center justify-center transition-colors duration-state-change"
        >
          <Bell size={18} strokeWidth={2} aria-hidden="true" />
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
