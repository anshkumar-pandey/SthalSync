interface MapLegendProps {
  variant?: 'desktop' | 'mobile';
}

export function MapLegend({ variant = 'desktop' }: MapLegendProps) {
  if (variant === 'mobile') {
    return (
      <div className="absolute left-gutter-md bottom-gutter-md z-10 rounded-xl border border-card-border bg-surface-container-lowest/90 dark:bg-surface-container/90 backdrop-blur-xl shadow-md px-gutter-sm py-1.5 flex items-center gap-gutter-sm pointer-events-none">
        <span className="w-2 h-2 rounded-full bg-available" />
        <span className="font-mono text-mono-sm text-on-surface">OPEN</span>
        <span className="w-2 h-2 rounded-full bg-unknown" />
        <span className="font-mono text-mono-sm text-on-surface">UNKNOWN</span>
      </div>
    );
  }

  return (
    <div className="absolute bottom-gutter-lg left-gutter-lg z-10 rounded-xl border border-card-border bg-surface-container-lowest/90 dark:bg-surface-container/90 backdrop-blur-xl shadow-md px-gutter-md py-gutter-sm flex items-center gap-gutter-lg pointer-events-none">
      <div className="flex items-center gap-gutter-xs">
        <span className="w-2.5 h-2.5 rounded-full bg-available" />
        <span className="font-body text-body-sm text-on-surface">Available</span>
      </div>
      <div className="flex items-center gap-gutter-xs">
        <span className="w-2.5 h-2.5 rounded-full bg-occupied" />
        <span className="font-body text-body-sm text-on-surface">Occupied</span>
      </div>
      <div className="flex items-center gap-gutter-xs">
        <span className="w-2.5 h-2.5 rounded-full bg-unknown" />
        <span className="font-body text-body-sm text-on-surface">Unknown</span>
      </div>
      <div className="flex items-center gap-gutter-xs">
        <span className="w-2.5 h-2.5 rounded-full bg-restricted" />
        <span className="font-body text-body-sm text-on-surface">Not Allowed / Claimed</span>
      </div>
      <div className="h-3.5 w-px bg-outline-variant" />
      <span className="font-mono text-mono-sm text-info">GOOGLE MAPS · NAGPUR</span>
    </div>
  );
}
