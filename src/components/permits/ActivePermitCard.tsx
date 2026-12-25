import type { IssuedPermitItem } from '@/types/permit';
import { PermitEmptyState } from './PermitEmptyState';
import { PermitQRPlaceholder } from './PermitQRPlaceholder';
import { PermitStatusBadge } from './PermitStatusBadge';

interface ActivePermitCardProps {
  permit: IssuedPermitItem | null;
  isAuthenticated: boolean;
  isProfileRegistered: boolean;
  hasCategories: boolean;
  detailsExpanded: boolean;
  onToggleDetails: () => void;
  onOpenApplicationModal: () => void;
}

function formatDate(iso: string | null): string {
  if (!iso) return 'Pending';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  return new Date(parsed).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function ActivePermitCard({
  permit,
  isAuthenticated,
  isProfileRegistered,
  hasCategories,
  detailsExpanded,
  onToggleDetails,
  onOpenApplicationModal,
}: ActivePermitCardProps) {
  return (
    <section
      aria-label="Issued permit record"
      className="rounded-2xl border border-aurora-border aurora-glass-card p-gutter-md flex flex-col gap-gutter-sm shadow-sm font-aurora-body"
    >
      {!isAuthenticated ? (
        <PermitEmptyState kind="unauthenticated" variant="mobile" />
      ) : !isProfileRegistered ? (
        <PermitEmptyState kind="missing-profile" variant="mobile" />
      ) : !permit ? (
        <PermitEmptyState
          kind="no-permits"
          variant="mobile"
          onAction={hasCategories ? onOpenApplicationModal : undefined}
          actionLabel={hasCategories ? 'Apply for Permit' : undefined}
        />
      ) : (
        <>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
              {permit.id.slice(0, 12).toUpperCase()}
            </span>
            <PermitStatusBadge label={permit.status} tone={permit.tone} compact />
          </div>

          <h2 className="font-headline text-headline-md text-on-surface">
            {permit.category_name}
          </h2>

          <PermitQRPlaceholder
            variant="mobile"
            vehicle={permit.vehicle_registration}
            zone={permit.nagpur_zone_label}
            validity={`${formatDate(permit.valid_from)} — ${formatDate(permit.valid_until)}`}
          />

          {detailsExpanded ? (
            <div className="rounded border border-primary bg-surface-container-low dark:bg-surface-container p-gutter-sm animate-surface-enter">
              <p className="font-mono text-mono-sm text-on-surface mb-0.5">
                {permit.vehicle_type} · {permit.nagpur_zone_label}
              </p>
              <p className="font-body text-body-sm text-on-surface-variant">
                Payments and automated renewals are not enabled; new requests undergo municipal verification.
              </p>
            </div>
          ) : null}

          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              aria-expanded={detailsExpanded}
              onClick={onToggleDetails}
              className="flex-1 py-2 rounded-full border border-aurora-border bg-aurora-panel/85 text-aurora-text font-aurora-body font-semibold text-[12.5px] hover:border-border-hover transition-colors duration-state-change"
            >
              {detailsExpanded ? 'Hide Details' : 'View Permit'}
            </button>
            <button
              type="button"
              disabled={!hasCategories}
              onClick={onOpenApplicationModal}
              className="flex-1 py-2 rounded-full bg-[#006C4F] hover:bg-[#05815F] text-white dark:bg-brand-emerald dark:hover:bg-[#24E3B0] dark:text-[#002B1E] font-aurora-body font-semibold text-[12.5px] shadow-sm transition-colors duration-state-change disabled:opacity-60"
            >
              New Application
            </button>
          </div>
        </>
      )}
    </section>
  );
}
