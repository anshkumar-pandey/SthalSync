export function RoutesMapLegend() {
  return (
    <div className="absolute left-gutter-lg bottom-gutter-md z-20 rounded-full border border-aurora-border aurora-pill-chrome shadow-md px-4 py-1.5 flex items-center gap-gutter-md pointer-events-none font-aurora-body">
      <div className="flex items-center gap-1.5">
        <span className="w-3.5 h-0.5 rounded-full bg-info" />
        <span className="font-mono text-mono-sm text-info">
          ACTIVE APPROACH
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-available" />
        <span className="font-mono text-mono-sm text-on-surface">
          VERIFIED LEGAL
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-unknown" />
        <span className="font-mono text-mono-sm text-on-surface">
          UNKNOWN / UNVERIFIED
        </span>
      </div>
    </div>
  );
}
