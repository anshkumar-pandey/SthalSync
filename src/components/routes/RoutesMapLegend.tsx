export function RoutesMapLegend() {
  return (
    <div className="absolute left-gutter-lg bottom-gutter-md z-20 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low px-gutter-md py-1.5 flex items-center gap-gutter-md pointer-events-none">
      <div className="flex items-center gap-1.5">
        <span className="w-3 h-0.5 bg-primary" />
        <span className="font-mono text-mono-sm text-on-surface">
          ACTIVE ROUTE
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-3 h-0.5 bg-unknown" />
        <span className="font-mono text-mono-sm text-on-surface">
          DEMO CONGESTION
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-sm bg-available" />
        <span className="font-mono text-mono-sm text-on-surface">
          VERIFIED
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-sm bg-unknown" />
        <span className="font-mono text-mono-sm text-on-surface">
          UNVERIFIED
        </span>
      </div>
    </div>
  );
}
