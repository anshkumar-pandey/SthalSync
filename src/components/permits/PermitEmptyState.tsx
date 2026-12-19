import { Link } from 'react-router-dom';
import { MaterialIcon } from '@/components/MaterialIcon';
import { cn } from '@/utils/cn';

interface PermitEmptyStateProps {
  kind: 'no-permits' | 'empty-history' | 'unauthenticated' | 'missing-profile';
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

  if (kind === 'unauthenticated' || kind === 'missing-profile') {
    const isUnauth = kind === 'unauthenticated';
    return (
      <div
        className={cn(
          'flex-1 flex flex-col items-center justify-center text-center gap-gutter-md',
          isMobile ? 'py-gutter-md' : 'py-gutter-xl'
        )}
      >
        <div className="w-12 h-12 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-center text-primary">
          <MaterialIcon name={isUnauth ? 'login' : 'badge'} size={24} />
        </div>
        <div>
          <h3 className="font-headline text-headline-md text-on-surface mb-1">
            {isUnauth ? 'Sign In to View Permits' : 'Complete Driver Registration'}
          </h3>
          <p className="font-body text-body-sm text-on-surface-variant">
            {isUnauth
              ? 'Sign in with your SthalSync account to retrieve issued Nagpur permits and submit applications.'
              : 'Complete your SthalSync profile registration to view permits and submit applications.'}
          </p>
        </div>
        <Link
          to={isUnauth ? '/login' : '/register'}
          state={isUnauth ? undefined : { completeProfile: true }}
          className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg transition-colors duration-state-change"
        >
          <MaterialIcon name={isUnauth ? 'login' : 'person_add'} size={18} />
          <span>{isUnauth ? 'Sign In' : 'Complete Registration'}</span>
        </Link>
      </div>
    );
  }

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
          No submitted permit applications
        </p>
        <p className="font-body text-body-sm text-on-surface-variant">
          Permit applications you submit for municipal review in Nagpur will appear here with live review status.
        </p>
        {onAction && actionLabel ? (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center gap-1 px-gutter-md py-1.5 rounded bg-primary text-on-primary font-label text-label-sm hover:bg-primary-container transition-colors duration-state-change"
          >
            <MaterialIcon name="edit_document" size={16} />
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
          No issued permits on account
        </h3>
        <p className="font-body text-body-sm text-on-surface-variant">
          Select an active Nagpur permit category to submit an application for municipal verification.
        </p>
      </div>
      {onAction && actionLabel ? (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container dark:hover:text-on-primary-container font-label text-label-lg transition-colors duration-state-change"
        >
          <MaterialIcon name="edit_document" size={18} />
          <span>{actionLabel}</span>
        </button>
      ) : null}
    </div>
  );
}
