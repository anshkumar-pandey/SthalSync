import { SthalSyncBrandMark } from '@/assets/SthalSyncBrandMark';
import { CommandSearch } from '@/components/CommandSearch';
import { MaterialIcon } from '@/components/MaterialIcon';
import { ThemeModeSelector } from '@/components/ThemeModeSelector';
import type { GoogleSelectedPlace } from '@/services/googlePlaces';
import type { ParkingZone, VehicleMode, ZoneFilterId } from '@/types/parking';
import { cn } from '@/utils/cn';

interface MobileHeaderDockProps {
  searchQuery: string;
  onSearchChange: (next: string) => void;
  suggestions: ParkingZone[];
  onSelectZone: (zoneId: string) => void;
  onSelectPlace?: (place: GoogleSelectedPlace) => void;
  onRecenter: () => void;
  vehicleMode: VehicleMode;
  onCycleVehicle: () => void;
  zoneFilter: ZoneFilterId;
  onFilterChange: (next: ZoneFilterId) => void;
  unreadAlerts: boolean;
  onToggleNotifications: () => void;
  onOpenAccount?: () => void;
  onOpenMenu?: () => void;
}

const MOBILE_FILTERS: Array<{ id: ZoneFilterId; label: string }> = [
  { id: 'all', label: 'All' },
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
  onSelectPlace,
  onRecenter,
  vehicleMode,
  onCycleVehicle,
  zoneFilter,
  onFilterChange,
  unreadAlerts,
  onToggleNotifications,
  onOpenAccount,
  onOpenMenu,
}: MobileHeaderDockProps) {
  const vehicleIconName =
    vehicleMode === 'bike'
      ? 'two_wheeler'
      : vehicleMode === 'ev'
        ? 'electric_car'
        : 'directions_car';
  const vehicleLabel =
    vehicleMode === 'bike' ? '2W' : vehicleMode === 'ev' ? 'EV' : '4W';

  return (
    <header className="px-gutter-lg pt-gutter-md pb-gutter-sm bg-aurora-panel/90 backdrop-blur-xl border-b border-aurora-border z-30 flex flex-col gap-gutter-sm shrink-0 font-aurora-body">
      <div className="flex items-center justify-between gap-1.5 sm:gap-gutter-sm">
        <div className="flex items-center gap-1.5 sm:gap-gutter-sm min-w-0">
          {onOpenMenu ? (
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Open navigation menu"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-aurora-border bg-aurora-card/85 text-aurora-text flex items-center justify-center shrink-0 hover:border-border-hover transition-colors duration-state-change"
            >
              <MaterialIcon name="menu" size={19} />
            </button>
          ) : null}
          <div className="w-8 h-8 rounded-full bg-[#006C4F] dark:bg-brand-emerald/20 dark:border dark:border-brand-emerald/40 text-white dark:text-brand-emerald flex items-center justify-center shrink-0">
            <SthalSyncBrandMark size={18} variant="mobile" />
          </div>
          <div className="min-w-0">
            <span className="font-aurora-display font-bold text-[14.5px] sm:text-[16px] text-aurora-text block leading-none">
              SthalSync
            </span>
            <span className="font-aurora-mono text-[9.5px] sm:text-[10px] text-[#006C4F] dark:text-brand-emerald truncate block mt-0.5">
              NAGPUR · MH
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-gutter-xs shrink-0">
          <button
            type="button"
            onClick={onCycleVehicle}
            aria-label={`Vehicle type: ${vehicleLabel}`}
            className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-full border border-aurora-border bg-aurora-card/90 text-[#006C4F] dark:text-brand-emerald font-aurora-mono text-[11px] font-semibold"
          >
            <MaterialIcon name={vehicleIconName} size={14} />
            <span>{vehicleLabel}</span>
          </button>

          <ThemeModeSelector variant="compact" />

          <button
            type="button"
            onClick={onToggleNotifications}
            aria-label="Notifications"
            className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-aurora-border bg-aurora-panel/90 text-aurora-text flex items-center justify-center"
          >
            <MaterialIcon name="notifications" size={17} />
            {unreadAlerts ? (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-emerald" />
            ) : null}
          </button>

          {onOpenAccount ? (
            <button
              type="button"
              onClick={onOpenAccount}
              aria-label="Driver account and reports"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-aurora-border bg-aurora-panel/90 text-[#006C4F] dark:text-brand-emerald flex items-center justify-center"
            >
              <MaterialIcon name="person" size={17} />
            </button>
          ) : null}
        </div>
      </div>

      <CommandSearch
        variant="mobile"
        value={searchQuery}
        onChange={onSearchChange}
        suggestions={suggestions}
        onSelectZone={onSelectZone}
        onSelectPlace={onSelectPlace}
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
                'shrink-0 px-3 py-1 rounded-full font-aurora-body font-semibold text-[12px] transition-colors duration-state-change',
                active
                  ? 'bg-[#006C4F] text-white dark:bg-brand-emerald dark:text-[#002B1E] border border-transparent'
                  : 'border border-aurora-border bg-aurora-panel/90 text-aurora-muted hover:text-aurora-text'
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
