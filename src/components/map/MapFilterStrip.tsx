import { useAnimatedNumber } from '@/hooks/useAnimatedNumber';
import type { ZoneFilterId } from '@/types/parking';
import { cn } from '@/utils/cn';

interface MapFilterStripProps {
  value: ZoneFilterId;
  onChange: (next: ZoneFilterId) => void;
  openBayCount: number;
}

const DESKTOP_FILTERS: Array<{ id: ZoneFilterId; label: string }> = [
  { id: 'all', label: 'All Zones' },
  { id: 'open', label: 'Open Now' },
  { id: 'legal', label: 'Verified Legal' },
  { id: 'near', label: '< 500 m' },
];

export function MapFilterStrip({
  value,
  onChange,
  openBayCount,
}: MapFilterStripProps) {
  const animatedCount = useAnimatedNumber(openBayCount, 240);

  return (
    <div className="absolute top-gutter-lg left-gutter-lg right-gutter-lg flex items-center justify-between gap-gutter-md z-10 pointer-events-none">
      <div
        role="group"
        aria-label="Zone availability filters"
        className="flex items-center gap-gutter-xs pointer-events-auto bg-surface-container-lowest/90 dark:bg-surface-container/90 backdrop-blur-xl border border-card-border rounded-xl p-1 shadow-md"
      >
        {DESKTOP_FILTERS.map(({ id, label }) => {
          const active = value === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(id)}
              className={cn(
                'inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-lg font-label text-label-sm transition-colors duration-state-change',
                active
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface-variant hover:bg-surface-container-low dark:hover:bg-surface-container-high hover:text-on-surface'
              )}
            >
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Live Availability Telemetry Counter */}
      <div className="pointer-events-auto inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-xs rounded-xl border border-card-border bg-surface-container-lowest/90 dark:bg-surface-container/90 backdrop-blur-xl shadow-md">
        <span className="w-2 h-2 rounded-full bg-available" />
        <span className="font-mono text-mono-sm text-on-surface tabular-nums">
          {animatedCount} {animatedCount === 1 ? 'BAY' : 'BAYS'} OPEN NEARBY
        </span>
      </div>
    </div>
  );
}
