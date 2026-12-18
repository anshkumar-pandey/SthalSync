import { MaterialIcon } from '@/components/MaterialIcon';
import type { DemoPermitRecord } from '@/types/permit';
import { PermitEmptyState } from './PermitEmptyState';
import { PermitQRPlaceholder } from './PermitQRPlaceholder';
import { PermitStatusBadge } from './PermitStatusBadge';

interface PermitDetailsPanelProps {
  permit: DemoPermitRecord | null;
  detailsExpanded: boolean;
  renewalLogged: boolean;
  onToggleDetails: () => void;
  onOpenRenewalModal: () => void;
  onRestoreDemoPermit: () => void;
}

export function PermitDetailsPanel({
  permit,
  detailsExpanded,
  renewalLogged,
  onToggleDetails,
  onOpenRenewalModal,
  onRestoreDemoPermit,
}: PermitDetailsPanelProps) {
  return (
    <aside
      aria-label="Active permit inspector"
      className="w-[410px] shrink-0 border-l border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low flex flex-col min-h-0 overflow-y-auto"
    >
      <div className="px-gutter-lg py-gutter-md border-b border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between gap-gutter-sm shrink-0">
        <div className="flex items-center gap-gutter-xs">
          <MaterialIcon name="badge" size={18} className="text-primary" />
          <h2 className="font-headline text-headline-md text-on-surface">
            Active Permit Inspector
          </h2>
        </div>
        <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-sm bg-surface-container dark:bg-surface-container-lowest border border-outline-variant text-on-surface-variant">
          DEMO
        </span>
      </div>

      <div className="p-gutter-lg flex flex-col gap-gutter-md flex-1">
        {!permit ? (
          <PermitEmptyState
            kind="no-permits"
            variant="desktop"
            onAction={onRestoreDemoPermit}
            actionLabel="Load Demo Permit"
          />
        ) : (
          <>
            <div className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                  {permit.id}
                </span>
                <PermitStatusBadge
                  label={permit.statusLabel}
                  tone={permit.tone}
                />
              </div>
              <h3 className="font-headline text-headline-md text-on-surface">
                {permit.type}
              </h3>
              <p className="font-body text-body-sm text-on-surface-variant">
                {permit.note}
              </p>
            </div>

            <dl className="grid grid-cols-1 gap-gutter-sm rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container p-gutter-md">
              <div className="flex items-center justify-between gap-2 pb-gutter-xs border-b border-outline-variant">
                <dt className="font-label text-label-sm text-on-surface-variant">
                  Vehicle Registration
                </dt>
                <dd className="font-mono text-mono-sm text-on-surface tabular-nums">
                  {permit.vehicle}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 pb-gutter-xs border-b border-outline-variant">
                <dt className="font-label text-label-sm text-on-surface-variant">
                  Associated Zone
                </dt>
                <dd className="font-body text-body-sm text-on-surface">
                  {permit.zone}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 pb-gutter-xs border-b border-outline-variant">
                <dt className="font-label text-label-sm text-on-surface-variant">
                  Valid From
                </dt>
                <dd className="font-mono text-mono-sm text-on-surface tabular-nums">
                  {permit.validFrom}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="font-label text-label-sm text-on-surface-variant">
                  Valid Until
                </dt>
                <dd className="font-mono text-mono-sm text-on-surface tabular-nums">
                  {permit.validUntil}
                </dd>
              </div>
            </dl>

            <PermitQRPlaceholder variant="desktop" />

            {detailsExpanded ? (
              <div className="rounded border border-primary bg-surface-container-low dark:bg-surface-container p-gutter-md flex flex-col gap-1 animate-surface-enter">
                <span className="font-label text-label-sm text-primary">
                  Compliance &amp; Zone Conditions (DEMO)
                </span>
                <p className="font-body text-body-sm text-on-surface">
                  {permit.complianceNote}
                </p>
              </div>
            ) : null}

            {renewalLogged ? (
              <div className="rounded border border-available bg-available-container p-gutter-sm flex items-center gap-gutter-xs text-on-available-container animate-surface-enter">
                <MaterialIcon name="check_circle" size={16} />
                <span className="font-body text-body-sm">
                  Demo renewal preview logged for {permit.id} (no municipal submission).
                </span>
              </div>
            ) : null}

            <div className="mt-auto pt-gutter-sm border-t border-outline-variant flex items-center gap-gutter-sm">
              <button
                type="button"
                aria-expanded={detailsExpanded}
                onClick={onToggleDetails}
                className="flex-1 py-gutter-sm px-gutter-md rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container hover:border-primary text-on-surface font-label text-label-lg transition-colors duration-state-change"
              >
                {detailsExpanded ? 'Hide Details' : 'View Permit'}
              </button>
              <button
                type="button"
                onClick={onOpenRenewalModal}
                className="flex-1 py-gutter-sm px-gutter-md rounded bg-primary hover:bg-primary-container dark:hover:text-on-primary-container text-on-primary font-label text-label-lg transition-colors duration-state-change active:scale-[0.98]"
              >
                Renew Permit
              </button>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
