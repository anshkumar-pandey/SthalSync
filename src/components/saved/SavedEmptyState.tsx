import { Link } from 'react-router-dom';
import { MaterialIcon } from '@/components/MaterialIcon';
import { cn } from '@/utils/cn';

interface SavedEmptyStateProps {
  hasAnySaved: boolean;
  isAuthenticated: boolean;
  isProfileRegistered: boolean;
  loading?: boolean;
  error?: string | null;
  variant: 'desktop' | 'mobile';
  onClearFilters: () => void;
  onRetry?: () => void;
}

export function SavedEmptyState({
  hasAnySaved,
  isAuthenticated,
  isProfileRegistered,
  loading = false,
  error = null,
  variant,
  onClearFilters,
  onRetry,
}: SavedEmptyStateProps) {
  const isMobile = variant === 'mobile';

  if (loading) {
    return (
      <div
        className={cn(
          'flex-1 flex flex-col items-center justify-center text-center gap-gutter-sm',
          isMobile ? 'py-gutter-xl px-gutter-md' : 'p-gutter-xl'
        )}
      >
        <MaterialIcon
          name="progress_activity"
          size={28}
          className="text-primary spin-icon"
        />
        <h2 className="font-headline text-headline-md text-on-surface">
          Syncing Saved Locations…
        </h2>
        <p className="font-body text-body-sm text-on-surface-variant">
          Retrieving your saved Nagpur parking bookmarks from the backend.
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className={cn(
          'flex-1 flex flex-col items-center justify-center text-center',
          isMobile ? 'py-gutter-xl px-gutter-md' : 'p-gutter-xl'
        )}
      >
        <div className="w-12 h-12 rounded border border-restricted bg-restricted-container/40 flex items-center justify-center text-restricted mb-gutter-md">
          <MaterialIcon name="cloud_off" size={24} />
        </div>
        <h2 className="font-headline text-headline-md text-on-surface mb-1">
          Unable to Load Saved Locations
        </h2>
        <p className="font-body text-body-sm text-on-surface-variant max-w-xs mb-gutter-lg">
          {error}
        </p>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg transition-colors duration-state-change"
          >
            <MaterialIcon name="refresh" size={18} />
            <span>Retry Sync</span>
          </button>
        ) : null}
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div
        className={cn(
          'flex-1 flex flex-col items-center justify-center text-center',
          isMobile ? 'py-gutter-xl px-gutter-md' : 'p-gutter-xl'
        )}
      >
        <div className="w-12 h-12 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-center text-primary mb-gutter-md">
          <MaterialIcon name="login" size={24} />
        </div>
        <h2 className="font-headline text-headline-md text-on-surface mb-1">
          Sign In to Sync Saved Locations
        </h2>
        <p
          className={cn(
            'font-body text-body-sm text-on-surface-variant mb-gutter-lg',
            !isMobile && 'max-w-xs'
          )}
        >
          Saved Nagpur parking bookmarks are stored with your verified SthalSync account and synchronized across devices.
        </p>
        <div className="flex items-center gap-gutter-sm flex-wrap justify-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg transition-colors duration-state-change"
          >
            <MaterialIcon name="login" size={18} />
            <span>Sign In</span>
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface font-label text-label-lg hover:border-primary transition-colors duration-state-change"
          >
            <span>Create Driver Account</span>
          </Link>
        </div>
      </div>
    );
  }

  if (!isProfileRegistered) {
    return (
      <div
        className={cn(
          'flex-1 flex flex-col items-center justify-center text-center',
          isMobile ? 'py-gutter-xl px-gutter-md' : 'p-gutter-xl'
        )}
      >
        <div className="w-12 h-12 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-center text-primary mb-gutter-md">
          <MaterialIcon name="badge" size={24} />
        </div>
        <h2 className="font-headline text-headline-md text-on-surface mb-1">
          Complete Driver Registration
        </h2>
        <p
          className={cn(
            'font-body text-body-sm text-on-surface-variant mb-gutter-lg',
            !isMobile && 'max-w-xs'
          )}
        >
          Your Firebase account is signed in, but a SthalSync driver profile is required before saving Nagpur parking bookmarks.
        </p>
        <Link
          to="/register"
          state={{ completeProfile: true }}
          className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg transition-colors duration-state-change"
        >
          <MaterialIcon name="person_add" size={18} />
          <span>Complete Registration</span>
        </Link>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex-1 flex flex-col items-center justify-center text-center',
        isMobile ? 'py-gutter-xl px-gutter-md' : 'p-gutter-xl'
      )}
    >
      <div className="w-12 h-12 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-center text-on-surface-variant mb-gutter-md">
        <MaterialIcon
          name={hasAnySaved ? 'search_off' : 'bookmark_border'}
          size={24}
        />
      </div>

      <h2 className="font-headline text-headline-md text-on-surface mb-1">
        {hasAnySaved ? 'No matching saved locations' : 'No saved Nagpur locations'}
      </h2>

      <p
        className={cn(
          'font-body text-body-sm text-on-surface-variant mb-gutter-lg',
          !isMobile && 'max-w-xs'
        )}
      >
        {hasAnySaved
          ? isMobile
            ? 'No saved locations match your active search or status filter.'
            : 'No saved parking locations match your active search or availability filter.'
          : isMobile
            ? 'Bookmark Nagpur parking zones from Explore to monitor them here.'
            : 'Bookmark Nagpur parking zones from Explore to monitor their live availability and legality status here.'}
      </p>

      {hasAnySaved ? (
        <button
          type="button"
          onClick={onClearFilters}
          className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container dark:hover:text-on-primary-container font-label text-label-lg transition-colors duration-state-change"
        >
          <MaterialIcon name="filter_alt_off" size={18} />
          <span>Clear Filters</span>
        </button>
      ) : (
        <Link
          to="/explore"
          className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container dark:hover:text-on-primary-container font-label text-label-lg transition-colors duration-state-change"
        >
          <MaterialIcon name="explore" size={18} />
          <span>Explore Nagpur Parking</span>
        </Link>
      )}
    </div>
  );
}
