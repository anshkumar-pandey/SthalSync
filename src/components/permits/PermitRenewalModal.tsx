import { MaterialIcon } from '@/components/MaterialIcon';
import type { DemoPermitRecord } from '@/types/permit';

interface PermitRenewalModalProps {
  open: boolean;
  permit: DemoPermitRecord | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function PermitRenewalModal({
  open,
  permit,
  onConfirm,
  onCancel,
}: PermitRenewalModalProps) {
  if (!open || !permit) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="permit-renewal-title"
      onClick={onCancel}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-gutter-lg"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-gutter-xl flex flex-col gap-gutter-md animate-surface-enter"
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-md">
          <div>
            <div className="flex items-center gap-gutter-xs mb-1">
              <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-sm bg-unknown-container text-on-unknown-container">
                DEMO / UNVERIFIED
              </span>
            </div>
            <h2
              id="permit-renewal-title"
              className="font-headline text-headline-md text-on-surface"
            >
              Confirm Demo Renewal?
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close renewal dialog"
            className="w-9 h-9 rounded border border-outline-variant flex items-center justify-center text-on-surface-variant hover:text-on-surface"
          >
            <MaterialIcon name="close" size={18} />
          </button>
        </div>

        <p className="font-body text-body-md text-on-surface">
          Preview extending demonstration pass{' '}
          <span className="font-mono text-mono-md text-primary">{permit.id}</span>{' '}
          ({permit.type}) for 12 months.
        </p>

        <div className="rounded border border-unknown bg-unknown-container p-gutter-md flex items-start gap-gutter-sm">
          <MaterialIcon
            name="warning"
            size={18}
            className="text-on-unknown-container shrink-0 mt-0.5"
          />
          <p className="font-body text-body-sm text-on-unknown-container">
            Simulated UI preview only. No official renewal application or payment is submitted to any municipal authority, and this does not grant legal parking rights.
          </p>
        </div>

        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
          <button
            type="button"
            onClick={onCancel}
            className="px-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface font-label text-label-lg"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container dark:hover:text-on-primary-container font-label text-label-lg transition-colors duration-state-change"
          >
            Confirm Renewal
          </button>
        </div>
      </div>
    </div>
  );
}
