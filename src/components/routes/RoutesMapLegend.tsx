export function RoutesMapLegend() {
  return (
    <div className="absolute left-gutter-lg bottom-gutter-md z-20 rounded-full border border-aurora-border aurora-pill-chrome shadow-md px-3.5 py-1.5 flex items-center gap-3 pointer-events-none font-aurora-body max-w-[calc(100%-5rem)] flex-wrap">
      <div className="flex items-center gap-1.5">
        <span className="w-3.5 h-0.5 rounded-full bg-[#1F6FB8] dark:bg-brand-blue" />
        <span className="font-aurora-mono text-[10.5px] font-semibold text-[#1F6FB8] dark:text-brand-blue">
          ACTIVE APPROACH
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-available" />
        <span className="font-aurora-mono text-[10.5px] text-aurora-text">
          VERIFIED LEGAL
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-unknown" />
        <span className="font-aurora-mono text-[10.5px] text-aurora-text">
          UNKNOWN / UNVERIFIED
        </span>
      </div>
    </div>
  );
}
