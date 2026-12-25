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
    <div className="absolute bottom-gutter-lg left-gutter-lg z-10 rounded-2xl xl:rounded-full border border-aurora-border aurora-pill-chrome shadow-md px-3.5 py-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 pointer-events-none max-w-[calc(100%-5.5rem)]">
      <div className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-available shrink-0" />
        <span className="font-aurora-body text-[11.5px] text-aurora-text whitespace-nowrap">Available</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-occupied shrink-0" />
        <span className="font-aurora-body text-[11.5px] text-aurora-text whitespace-nowrap">Occupied</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-unknown shrink-0" />
        <span className="font-aurora-body text-[11.5px] text-aurora-text whitespace-nowrap">Unknown</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-restricted shrink-0" />
        <span className="font-aurora-body text-[11.5px] text-aurora-text whitespace-nowrap">Not Allowed</span>
      </div>
      <div className="hidden xl:block h-3.5 w-px bg-aurora-border" />
      <span className="hidden xl:inline font-aurora-mono text-[11px] font-semibold text-[#1F6FB8] dark:text-brand-blue whitespace-nowrap">
        GOOGLE MAPS · NAGPUR
      </span>
    </div>
  );
}
