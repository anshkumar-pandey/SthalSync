interface MapLegendProps {
  variant?: 'desktop' | 'mobile';
}

export function MapLegend({ variant = 'desktop' }: MapLegendProps) {
  if (variant === 'mobile') {
    return (
      <div className="absolute left-gutter-md bottom-gutter-md z-10 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container px-gutter-sm py-1 flex items-center gap-gutter-sm pointer-events-none">
        <span className="w-2 h-2 rounded-sm bg-available" />
        <span className="font-mono text-mono-sm text-on-surface">OPEN</span>
        <span className="w-2 h-2 rounded-sm bg-unknown" />
        <span className="font-mono text-mono-sm text-on-surface">UNKNOWN</span>
      </div>
    );
  }

  return (
    <div className="absolute bottom-gutter-lg left-gutter-lg z-10 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container px-gutter-md py-gutter-sm flex items-center gap-gutter-lg pointer-events-none">
      <div className="flex items-center gap-gutter-xs">
        <span className="w-2.5 h-2.5 rounded-sm bg-available" />
        <span className="font-body text-body-sm text-on-surface">Available</span>
      </div>
      <div className="flex items-center gap-gutter-xs">
        <span className="w-2.5 h-2.5 rounded-sm bg-occupied" />
        <span className="font-body text-body-sm text-on-surface">Occupied</span>
      </div>
      <div className="flex items-center gap-gutter-xs">
        <span className="w-2.5 h-2.5 rounded-sm bg-unknown" />
        <span className="font-body text-body-sm text-on-surface">Unknown</span>
      </div>
      <div className="flex items-center gap-gutter-xs">
        <span className="w-2.5 h-2.5 rounded-sm bg-restricted" />
        <span className="font-body text-body-sm text-on-surface">Not Allowed / Claimed</span>
      </div>
      <div className="h-3.5 w-px bg-outline-variant" />
      <span className="font-mono text-mono-sm text-on-surface-variant">GOOGLE MAPS · NAGPUR</span>
    </div>
  );
}
