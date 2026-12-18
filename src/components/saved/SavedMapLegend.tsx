interface SavedMapLegendProps {
  variant: 'desktop' | 'mobile';
}

export function SavedMapLegend({ variant }: SavedMapLegendProps) {
  if (variant === 'mobile') {
    return (
      <div className="absolute left-gutter-md bottom-gutter-md z-20 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low px-gutter-sm py-1 flex items-center gap-gutter-sm pointer-events-none">
        <span className="w-2 h-2 rounded-sm bg-available" />
        <span className="font-mono text-mono-sm text-on-surface">OPEN</span>
        <span className="w-2 h-2 rounded-sm bg-unknown" />
        <span className="font-mono text-mono-sm text-on-surface">UNVERIFIED</span>
      </div>
    );
  }

  return (
    <div className="absolute left-gutter-lg bottom-gutter-md z-20 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low px-gutter-md py-1.5 flex items-center gap-gutter-md pointer-events-none">
      <div className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-sm bg-available" />
        <span className="font-mono text-mono-sm text-on-surface">AVAILABLE</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-sm bg-occupied" />
        <span className="font-mono text-mono-sm text-on-surface">OCCUPIED</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-sm bg-unknown" />
        <span className="font-mono text-mono-sm text-on-surface">UNVERIFIED</span>
      </div>
    </div>
  );
}
