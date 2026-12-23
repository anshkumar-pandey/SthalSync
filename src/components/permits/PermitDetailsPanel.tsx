import { MaterialIcon } from '@/components/MaterialIcon';
import type { IssuedPermitItem } from '@/types/permit';
import { PermitEmptyState } from './PermitEmptyState';
import { PermitQRPlaceholder } from './PermitQRPlaceholder';
import { PermitStatusBadge } from './PermitStatusBadge';

interface PermitDetailsPanelProps {
  permit: IssuedPermitItem | null;
  permits: IssuedPermitItem[];
  onSelectPermit: (id: string) => void;
  isAuthenticated: boolean;
  isProfileRegistered: boolean;
  hasCategories: boolean;
  detailsExpanded: boolean;
  onToggleDetails: () => void;
  onOpenApplicationModal: () => void;
}

function formatDate(iso: string | null): string {
  if (!iso) return 'Pending approval';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  return new Date(parsed).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function PermitDetailsPanel({
  permit,
  permits,
  onSelectPermit,
  isAuthenticated,
  isProfileRegistered,
  hasCategories,
  detailsExpanded,
  onToggleDetails,
  onOpenApplicationModal,
}: PermitDetailsPanelProps) {
  return (
    <aside
      aria-label="Issued permit inspector"
      className="w-[300px] lg:w-[360px] xl:w-[410px] shrink-0 border-l border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low flex flex-col min-h-0 overflow-y-auto"
    >
      <div className="px-gutter-lg py-gutter-md border-b border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between gap-gutter-sm shrink-0">
        <div className="flex items-center gap-gutter-xs">
          <MaterialIcon name="badge" size={18} className="text-primary" />
          <h2 className="font-headline text-headline-md text-on-surface">
            Permit Record Inspector
          </h2>
        </div>
        <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-sm bg-surface-container dark:bg-surface-container-lowest border border-outline-variant text-primary">
          NAGPUR
        </span>
      </div>

      <div className="p-gutter-lg flex flex-col gap-gutter-md flex-1">
        {!isAuthenticated ? (
          <PermitEmptyState kind="unauthenticated" variant="desktop" />
        ) : !isProfileRegistered ? (
          <PermitEmptyState kind="missing-profile" variant="desktop" />
        ) : !permit ? (
          <PermitEmptyState
            kind="no-permits"
            variant="desktop"
            onAction={hasCategories ? onOpenApplicationModal : undefined}
            actionLabel={hasCategories ? 'Submit Permit Application' : undefined}
          />
        ) : (
          <>
            {permits.length > 1 ? (
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="desktop-permit-select"
                  className="font-mono text-mono-sm text-on-surface-variant"
                >
                  SELECT ISSUED PERMIT ({permits.length})
                </label>
                <select
                  id="desktop-permit-select"
                  value={permit.id}
                  onChange={(e) => onSelectPermit(e.target.value)}
                  className="min-h-9 px-gutter-sm rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container font-body text-body-sm text-on-surface focus:outline-none focus:border-primary"
                >
                  {permits.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.vehicle_registration} · {p.category_name} ({p.status})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                  {permit.id.slice(0, 12).toUpperCase()}
                </span>
                <PermitStatusBadge label={permit.status} tone={permit.tone} />
              </div>
              <h3 className="font-headline text-headline-md text-on-surface">
                {permit.category_name}
              </h3>
              <p className="font-body text-body-sm text-on-surface-variant">
                Issued record stored in SthalSync Nagpur registry. Validity depends on ongoing compliance with posted ward signage.
              </p>
            </div>

            <dl className="grid grid-cols-1 gap-gutter-sm rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container p-gutter-md">
              <div className="flex items-center justify-between gap-2 pb-gutter-xs border-b border-outline-variant">
                <dt className="font-label text-label-sm text-on-surface-variant">
                  Vehicle Registration
                </dt>
                <dd className="font-mono text-mono-sm text-on-surface tabular-nums">
                  {permit.vehicle_registration} ({permit.vehicle_type})
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 pb-gutter-xs border-b border-outline-variant">
                <dt className="font-label text-label-sm text-on-surface-variant">
                  Nagpur Zone Label
                </dt>
                <dd className="font-body text-body-sm text-on-surface">
                  {permit.nagpur_zone_label}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 pb-gutter-xs border-b border-outline-variant">
                <dt className="font-label text-label-sm text-on-surface-variant">
                  Valid From
                </dt>
                <dd className="font-mono text-mono-sm text-on-surface tabular-nums">
                  {formatDate(permit.valid_from)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="font-label text-label-sm text-on-surface-variant">
                  Valid Until
                </dt>
                <dd className="font-mono text-mono-sm text-on-surface tabular-nums">
                  {formatDate(permit.valid_until)}
                </dd>
              </div>
            </dl>

            <PermitQRPlaceholder variant="desktop" />

            {detailsExpanded ? (
              <div className="rounded border border-primary bg-surface-container-low dark:bg-surface-container p-gutter-md flex flex-col gap-1 animate-surface-enter">
                <span className="font-label text-label-sm text-primary">
                  Record Metadata
                </span>
                <p className="font-mono text-mono-sm text-on-surface">
                  ID: {permit.id}
                </p>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Created: {formatDate(permit.created_at)}. Online renewal payments are not integrated; submit a new municipal application if an extension is required.
                </p>
              </div>
            ) : null}

            <div className="mt-auto pt-gutter-sm border-t border-outline-variant flex items-center gap-gutter-sm">
              <button
                type="button"
                aria-expanded={detailsExpanded}
                onClick={onToggleDetails}
                className="flex-1 py-gutter-sm px-gutter-md rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container hover:border-primary text-on-surface font-label text-label-lg transition-colors duration-state-change"
              >
                {detailsExpanded ? 'Hide Details' : 'Inspect Record'}
              </button>
              <button
                type="button"
                disabled={!hasCategories}
                onClick={onOpenApplicationModal}
                className="flex-1 py-gutter-sm px-gutter-md rounded bg-primary hover:bg-primary-container dark:hover:text-on-primary-container text-on-primary font-label text-label-lg transition-colors duration-state-change disabled:opacity-60"
              >
                New Application
              </button>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
