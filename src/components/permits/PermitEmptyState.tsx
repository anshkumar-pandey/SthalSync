import { MaterialIcon } from '@/components/MaterialIcon';
import { cn } from '@/utils/cn';

interface PermitEmptyStateProps {
  kind: 'no-permits' | 'empty-history';
  variant: 'desktop' | 'mobile';
  onAction?: () => void;
  actionLabel?: string;
}

export function PermitEmptyState({
  kind,
  variant,
  onAction,
  actionLabel,
}: PermitEmptyStateProps) {
  const isMobile = variant === 'mobile';

  if (kind === 'empty-history') {
    return (
      <div
        className={cn(
          'rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low flex flex-col items-center justify-center text-center gap-gutter-sm',
          isMobile ? 'py-gutter-md px-gutter-sm' : 'p-gutter-xl'
        )}
      >
        <MaterialIcon
          name="folder_off"
          size={24}
          className="text-on-surface-variant"
        />
        <p className="font-label text-title-md text-on-surface">
          No permit application history
        </p>
        <p className="font-body text-body-sm text-on-surface-variant">
          Submitted demo applications and past renewals will appear in this compliance ledger (DEMO).
        </p>
        {onAction && actionLabel ? (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center gap-1 px-gutter-md py-1.5 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-primary font-label text-label-sm hover:border-primary transition-colors duration-state-change"
          >
            <MaterialIcon name="refresh" size={16} />
            <span>{actionLabel}</span>
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex-1 flex flex-col items-center justify-center text-center gap-gutter-md',
        isMobile ? 'py-gutter-md' : 'py-gutter-xl'
      )}
    >
      <div className="w-12 h-12 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-center text-on-surface-variant">
        <MaterialIcon name="verified_user" size={24} />
      </div>
      <div>
        <h3 className="font-headline text-headline-md text-on-surface mb-1">
          No active permits
        </h3>
        <p className="font-body text-body-sm text-on-surface-variant">
          {isMobile
            ? 'Browse Permit Categories below to review demo requirements.'
            : 'Select a permit category from Permit Discovery to review demo eligibility and required documents.'}
        </p>
      </div>
      {onAction && actionLabel ? (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container dark:hover:text-on-primary-container font-label text-label-lg transition-colors duration-state-change"
        >
          <MaterialIcon name="refresh" size={18} />
          <span>{actionLabel}</span>
        </button>
      ) : null}
    </div>
  );
}
