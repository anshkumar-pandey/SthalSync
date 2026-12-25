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
        className="flex items-center gap-1 pointer-events-auto aurora-pill-chrome border border-aurora-border rounded-full p-1 shadow-md"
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
                'inline-flex items-center gap-gutter-xs px-3 py-1 rounded-full font-aurora-body font-semibold text-[12px] transition-colors duration-state-change',
                active
                  ? 'bg-[#006C4F] text-white dark:bg-brand-emerald dark:text-[#002B1E] shadow-sm'
                  : 'text-aurora-muted hover:bg-aurora-card/80 hover:text-aurora-text'
              )}
            >
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Live Availability Telemetry Counter */}
      <div className="pointer-events-auto inline-flex items-center gap-gutter-sm px-3.5 py-1.5 rounded-full border border-aurora-border aurora-pill-chrome shadow-md">
        <span className="w-2 h-2 rounded-full bg-brand-emerald" />
        <span className="font-aurora-mono text-[11px] font-semibold text-[#006C4F] dark:text-brand-emerald tabular-nums">
          {animatedCount} {animatedCount === 1 ? 'BAY' : 'BAYS'} OPEN NEARBY
        </span>
      </div>
    </div>
  );
}
