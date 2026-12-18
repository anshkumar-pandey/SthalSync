import { MaterialIcon } from '@/components/MaterialIcon';
import { AdminStatusBadge } from '@/components/admin/AdminStatusBadge';
import type { AdminCitizenReport, AdminParkingZone } from '@/types/admin';

interface AdminZoneInspectorProps {
  mode: 'overview' | 'inventory';
  zone: AdminParkingZone;
  selectedReport?: AdminCitizenReport | null;
  onOpenInventory?: () => void;
  onReviewReports?: () => void;
  onEditZone?: () => void;
}

export function AdminZoneInspector({
  mode,
  zone,
  selectedReport,
  onOpenInventory,
  onReviewReports,
  onEditZone,
}: AdminZoneInspectorProps) {
  const isReportInspect = mode === 'overview' && Boolean(selectedReport);

  const headerTag = isReportInspect && selectedReport
    ? `REPORT ${selectedReport.id} · DEMO`
    : mode === 'inventory'
      ? 'ZONE INSPECTOR · DEMO'
      : `ZONE ${zone.id} · DEMO`;

  const displayName =
    isReportInspect && selectedReport ? selectedReport.zoneName : zone.name;
  const displayStatus =
    isReportInspect && selectedReport ? 'TEMPORARILY_CLAIMED' : zone.status;

  const capacityText =
    zone.isStale || zone.status === 'UNKNOWN'
      ? 'STALE → UNKNOWN'
      : `${zone.availableSpaces ?? 0} / ${zone.totalCapacity} FREE`;

  const confidenceText = isReportInspect
    ? 'UNVERIFIED REPORT'
    : `${zone.confidencePercent}% · ${zone.confidenceSource}`;

  if (mode === 'inventory') {
    return (
      <aside
        aria-label="Zone details inspector"
        className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 flex flex-col gap-4"
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant">
          <div className="min-w-0">
            <span className="font-mono text-mono-sm text-primary block">
              {headerTag}
            </span>
            <h2 className="font-headline text-headline-md text-on-surface truncate">
              {zone.name}
            </h2>
          </div>
          <AdminStatusBadge status={zone.status} />
        </div>

        <div className="flex flex-col gap-2 text-body-sm">
          <div className="flex justify-between py-1.5 border-b border-outline-variant gap-2">
            <span className="text-on-surface-variant">Zone ID</span>
            <span className="font-mono text-mono-sm text-on-surface">
              {zone.id} (DEMO)
            </span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-outline-variant gap-2">
            <span className="text-on-surface-variant">Coordinates</span>
            <span className="font-mono text-mono-sm text-on-surface tabular-nums">
              {zone.coordinatesLabel}
            </span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-outline-variant gap-2">
            <span className="text-on-surface-variant">Category</span>
            <span className="text-on-surface">{zone.category}</span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-outline-variant gap-2">
            <span className="text-on-surface-variant">Permitted Vehicles</span>
            <span className="text-on-surface">{zone.permittedVehicles}</span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-outline-variant gap-2">
            <span className="text-on-surface-variant">Schedule</span>
            <span className="font-mono text-mono-sm text-on-surface">
              {zone.operatingSchedule}
            </span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-outline-variant gap-2">
            <span className="text-on-surface-variant">Confidence (Separate)</span>
            <span className="font-mono text-mono-sm text-primary tabular-nums">
              {zone.confidencePercent}% · {zone.confidenceSource}
            </span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-outline-variant gap-2">
            <span className="text-on-surface-variant">Verification</span>
            <span className="font-mono text-mono-sm text-on-surface">
              {zone.verificationStatus}
            </span>
          </div>
        </div>

        <div className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-3">
          <span className="font-mono text-mono-sm text-on-surface-variant block">
            PROTOTYPE NOTICE
          </span>
          <p className="font-body text-body-sm text-on-surface-variant">
            Edits are simulated locally in this UI prototype and are not persisted to a municipal database.
          </p>
        </div>

        {onEditZone ? (
          <button
            type="button"
            onClick={onEditZone}
            className="w-full min-h-10 rounded bg-primary text-on-primary font-label text-label-lg flex items-center justify-center gap-2 hover:bg-primary-container dark:hover:text-on-primary-container transition-colors duration-state-change"
          >
            <MaterialIcon name="edit" size={18} />
            <span>Edit Zone Metadata</span>
          </button>
        ) : null}
      </aside>
    );
  }

  return (
    <aside
      aria-label="Selected parking zone inspector"
      className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 flex flex-col justify-between gap-4"
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant">
          <div className="min-w-0">
            <span className="font-mono text-mono-sm text-primary block">
              {headerTag}
            </span>
            <h2 className="font-headline text-headline-md text-on-surface truncate">
              {displayName}
            </h2>
          </div>
          <AdminStatusBadge status={displayStatus} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-3">
            <span className="font-label text-label-sm text-on-surface-variant block">
              Capacity (Demo)
            </span>
            <span className="font-mono text-mono-sm text-on-surface tabular-nums">
              {capacityText}
            </span>
          </div>
          <div className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-3">
            <span className="font-label text-label-sm text-on-surface-variant block">
              Confidence (Separate)
            </span>
            <span className="font-mono text-mono-sm text-primary tabular-nums">
              {confidenceText}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2 text-body-sm">
          <div className="flex items-center justify-between py-1.5 border-b border-outline-variant gap-2">
            <span className="text-on-surface-variant">Locality</span>
            <span className="text-on-surface">{zone.localityShort}</span>
          </div>
          <div className="flex items-center justify-between py-1.5 border-b border-outline-variant gap-2">
            <span className="text-on-surface-variant">Last Verified</span>
            <span className="font-mono text-mono-sm text-on-surface tabular-nums">
              {zone.lastVerifiedLabel} · DEMO
            </span>
          </div>
          <div className="flex items-center justify-between py-1.5 border-b border-outline-variant gap-2">
            <span className="text-on-surface-variant">Verification</span>
            <span className="font-mono text-mono-sm text-on-surface">
              {zone.verificationStatus}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 pt-2">
        {onOpenInventory ? (
          <button
            type="button"
            onClick={onOpenInventory}
            className="w-full min-h-10 rounded bg-primary text-on-primary font-label text-label-lg flex items-center justify-center gap-2 hover:bg-primary-container dark:hover:text-on-primary-container transition-colors duration-state-change"
          >
            <MaterialIcon name="edit_location_alt" size={18} />
            <span>Open in Inventory</span>
          </button>
        ) : null}
        {onReviewReports ? (
          <button
            type="button"
            onClick={onReviewReports}
            className="w-full min-h-10 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-label text-label-lg flex items-center justify-center gap-2 hover:border-primary transition-colors duration-state-change"
          >
            <MaterialIcon name="flag" size={18} />
            <span>Review Zone Reports</span>
          </button>
        ) : null}
      </div>
    </aside>
  );
}
