interface MapLegendProps {
  variant?: 'desktop' | 'mobile';
}

export function MapLegend({ variant = 'desktop' }: MapLegendProps) {
  if (variant === 'mobile') {
    return (
      <div className="absolute left-gutter-md bottom-gutter-md z-10 rounded-full border border-aurora-border aurora-pill-chrome shadow-md px-3 py-1.5 flex items-center gap-gutter-sm pointer-events-none">
        <span className="w-2 h-2 rounded-full bg-available" />
        <span className="font-aurora-mono text-[10.5px] text-aurora-text">OPEN</span>
        <span className="w-2 h-2 rounded-full bg-unknown" />
        <span className="font-aurora-mono text-[10.5px] text-aurora-text">UNKNOWN</span>
      </div>
    );
  }

  return (
    <div className="absolute bottom-gutter-lg left-gutter-lg z-10 rounded-full border border-aurora-border aurora-pill-chrome shadow-md px-4 py-1.5 flex items-center gap-gutter-lg pointer-events-none">
      <div className="flex items-center gap-gutter-xs">
        <span className="w-2.5 h-2.5 rounded-full bg-available" />
        <span className="font-aurora-body text-[12px] text-aurora-text">Available</span>
      </div>
      <div className="flex items-center gap-gutter-xs">
        <span className="w-2.5 h-2.5 rounded-full bg-occupied" />
        <span className="font-aurora-body text-[12px] text-aurora-text">Occupied</span>
      </div>
      <div className="flex items-center gap-gutter-xs">
        <span className="w-2.5 h-2.5 rounded-full bg-unknown" />
        <span className="font-aurora-body text-[12px] text-aurora-text">Unknown</span>
      </div>
      <div className="flex items-center gap-gutter-xs">
        <span className="w-2.5 h-2.5 rounded-full bg-restricted" />
        <span className="font-aurora-body text-[12px] text-aurora-text">Not Allowed / Claimed</span>
      </div>
      <div className="h-3.5 w-px bg-aurora-border" />
      <span className="font-aurora-mono text-[11px] font-semibold text-[#1F6FB8] dark:text-brand-blue">
        GOOGLE MAPS · NAGPUR
      </span>
    </div>
  );
}
