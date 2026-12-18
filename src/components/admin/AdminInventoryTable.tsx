import { MaterialIcon } from '@/components/MaterialIcon';
import { AdminStatusBadge } from '@/components/admin/AdminStatusBadge';
import type { AdminParkingZone } from '@/types/admin';
import { cn } from '@/utils/cn';

interface AdminInventoryTableProps {
  zones: AdminParkingZone[];
  selectedZoneId: string;
  forceEmpty: boolean;
  variant: 'desktop' | 'mobile';
  onSelectZone: (zoneId: string) => void;
  onEditZone: (zone: AdminParkingZone) => void;
  onResetFilters: () => void;
}

export function AdminInventoryTable({
  zones,
  selectedZoneId,
  forceEmpty,
  variant,
  onSelectZone,
  onEditZone,
  onResetFilters,
}: AdminInventoryTableProps) {
  const showEmpty = forceEmpty || zones.length === 0;

  if (variant === 'mobile') {
    if (showEmpty) {
      return (
        <div className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-6 flex flex-col items-center text-center gap-2">
          <MaterialIcon
            name="local_parking"
            size={28}
            className="text-on-surface-variant"
          />
          <h2 className="font-headline text-headline-md text-on-surface">
            No Parking Zones Match
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Clear active filters or add a demo zone.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-1 px-3 py-1.5 rounded-sm bg-primary text-on-primary font-label text-label-sm"
          >
            Reset Filters
          </button>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-2.5">
        {zones.map((zone) => {
          const selected = zone.id === selectedZoneId;
          return (
            <article
              key={zone.id}
              onClick={() => onSelectZone(zone.id)}
              className={cn(
                'rounded border bg-surface-container-lowest dark:bg-surface-container-low p-3.5 flex flex-col gap-2 transition-colors duration-state-change cursor-pointer',
                selected ? 'border-primary' : 'border-outline-variant'
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-mono text-mono-sm text-primary">
                    {zone.id} · DEMO
                  </span>
                  <h2 className="font-label text-label-lg text-on-surface truncate">
                    {zone.name}
                  </h2>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    {zone.localityShort}
                  </span>
                </div>
                <AdminStatusBadge status={zone.status} withBorder={false} />
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-outline-variant font-mono text-mono-sm">
                <span className="text-on-surface tabular-nums">
                  {zone.isStale || zone.status === 'UNKNOWN'
                    ? 'STALE >45M'
                    : `${zone.availableSpaces ?? 0} / ${zone.totalCapacity} FREE`}
                </span>
                <div className="flex items-center gap-3">
                  <span className="text-on-surface-variant">
                    {zone.lastVerifiedLabel}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditZone(zone);
                    }}
                    className="font-label text-label-sm text-primary hover:underline"
                  >
                    Edit
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  return (
    <div className="col-span-8 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low overflow-hidden">
      <div className="px-4 py-3 border-b border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between gap-2">
        <span className="font-label text-label-lg text-on-surface">
          Registered Parking Zones (Demo)
        </span>
        <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
          {showEmpty ? '0' : zones.length} DEMO RECORDS · PROTOTYPE ONLY
        </span>
      </div>

      {showEmpty ? (
        <div className="p-10 flex flex-col items-center justify-center text-center gap-2">
          <MaterialIcon
            name="local_parking"
            size={32}
            className="text-on-surface-variant"
          />
          <h2 className="font-headline text-headline-md text-on-surface">
            No Parking Zones Match
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Adjust your search or filter criteria, or add a demo parking zone.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-1 px-4 min-h-9 rounded bg-primary text-on-primary font-label text-label-sm"
          >
            Restore Inventory View
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low dark:bg-surface-container">
                <th className="px-3.5 py-2.5 font-mono text-mono-sm text-on-surface-variant">
                  ZONE ID
                </th>
                <th className="px-3.5 py-2.5 font-label text-label-sm text-on-surface-variant">
                  Parking Zone
                </th>
                <th className="px-3.5 py-2.5 font-label text-label-sm text-on-surface-variant">
                  Location
                </th>
                <th className="px-3.5 py-2.5 font-mono text-mono-sm text-on-surface-variant">
                  CAP
                </th>
                <th className="px-3.5 py-2.5 font-mono text-mono-sm text-on-surface-variant">
                  AVAIL
                </th>
                <th className="px-3.5 py-2.5 font-label text-label-sm text-on-surface-variant">
                  Status
                </th>
                <th className="px-3.5 py-2.5 font-mono text-mono-sm text-on-surface-variant">
                  UPDATED
                </th>
                <th className="px-3.5 py-2.5 font-label text-label-sm text-on-surface-variant">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {zones.map((zone) => {
                const selected = zone.id === selectedZoneId;
                const availColor =
                  zone.status === 'AVAILABLE'
                    ? 'text-available'
                    : zone.status === 'OCCUPIED' ||
                        zone.status === 'NOT_ALLOWED'
                      ? 'text-restricted'
                      : zone.status === 'TEMPORARILY_CLAIMED'
                        ? 'text-primary'
                        : 'text-on-surface-variant';

                return (
                  <tr
                    key={zone.id}
                    data-zone-id={zone.id}
                    onClick={() => onSelectZone(zone.id)}
                    className={cn(
                      'cursor-pointer transition-colors duration-state-change',
                      selected
                        ? 'bg-surface-container dark:bg-surface-container-high'
                        : 'hover:bg-surface-container-low dark:hover:bg-surface-container'
                    )}
                  >
                    <td className="px-3.5 py-3 font-mono text-mono-sm text-primary tabular-nums">
                      {zone.id}
                    </td>
                    <td className="px-3.5 py-3 font-body text-body-sm text-on-surface">
                      {zone.name}
                    </td>
                    <td className="px-3.5 py-3 font-body text-body-sm text-on-surface-variant">
                      {zone.localityShort}
                    </td>
                    <td className="px-3.5 py-3 font-mono text-mono-sm text-on-surface tabular-nums">
                      {zone.totalCapacity}
                    </td>
                    <td
                      className={cn(
                        'px-3.5 py-3 font-mono text-mono-sm tabular-nums',
                        availColor
                      )}
                    >
                      {zone.availableSpaces === null ? '--' : zone.availableSpaces}
                    </td>
                    <td className="px-3.5 py-3">
                      <AdminStatusBadge status={zone.status} />
                    </td>
                    <td className="px-3.5 py-3 font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      {zone.lastVerifiedLabel}
                    </td>
                    <td className="px-3.5 py-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditZone(zone);
                        }}
                        className="font-label text-label-sm text-primary hover:underline"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
