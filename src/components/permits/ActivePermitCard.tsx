import type { DemoPermitRecord } from '@/types/permit';
import { PermitEmptyState } from './PermitEmptyState';
import { PermitQRPlaceholder } from './PermitQRPlaceholder';
import { PermitStatusBadge } from './PermitStatusBadge';

interface ActivePermitCardProps {
  permit: DemoPermitRecord | null;
  detailsExpanded: boolean;
  renewalLogged: boolean;
  onToggleDetails: () => void;
  onOpenRenewalModal: () => void;
  onRestoreDemoPermit: () => void;
}

export function ActivePermitCard({
  permit,
  detailsExpanded,
  renewalLogged,
  onToggleDetails,
  onOpenRenewalModal,
  onRestoreDemoPermit,
}: ActivePermitCardProps) {
  return (
    <section
      aria-label="Active permit credential"
      className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-gutter-md flex flex-col gap-gutter-sm"
    >
      {!permit ? (
        <PermitEmptyState
          kind="no-permits"
          variant="mobile"
          onAction={onRestoreDemoPermit}
          actionLabel="Load Demo Permit"
        />
      ) : (
        <>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
              {permit.id}
            </span>
            <PermitStatusBadge
              label={permit.statusLabel}
              tone={permit.tone}
              compact
            />
          </div>

          <h2 className="font-headline text-headline-md text-on-surface">
            {permit.type}
          </h2>

          <PermitQRPlaceholder
            variant="mobile"
            vehicle={permit.mobileVehicle}
            zone={permit.zone}
            validity={permit.mobileValidity}
          />

          {detailsExpanded ? (
            <div className="rounded border border-primary bg-surface-container-low dark:bg-surface-container p-gutter-sm animate-surface-enter">
              <p className="font-body text-body-sm text-on-surface">
                {permit.complianceNote}
              </p>
            </div>
          ) : null}

          {renewalLogged ? (
            <div className="rounded border border-available bg-available-container px-gutter-sm py-1.5 text-on-available-container">
              <span className="font-body text-body-sm">
                Demo renewal request logged locally for {permit.id} (no authority submission).
              </span>
            </div>
          ) : null}

          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              aria-expanded={detailsExpanded}
              onClick={onToggleDetails}
              className="flex-1 py-1.5 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-label text-label-sm hover:border-primary transition-colors duration-state-change"
            >
              {detailsExpanded ? 'Hide Details' : 'View Permit'}
            </button>
            <button
              type="button"
              onClick={onOpenRenewalModal}
              className="flex-1 py-1.5 rounded bg-primary text-on-primary hover:bg-primary-container dark:hover:text-on-primary-container font-label text-label-sm transition-colors duration-state-change"
            >
              Renew Permit
            </button>
          </div>
        </>
      )}
    </section>
  );
}
