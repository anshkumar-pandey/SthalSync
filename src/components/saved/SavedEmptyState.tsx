import { MaterialIcon } from '@/components/MaterialIcon';
import { cn } from '@/utils/cn';

interface SavedEmptyStateProps {
  hasAnySaved: boolean;
  variant: 'desktop' | 'mobile';
  onRestoreDemo: () => void;
  onClearFilters: () => void;
}

export function SavedEmptyState({
  hasAnySaved,
  variant,
  onRestoreDemo,
  onClearFilters,
}: SavedEmptyStateProps) {
  const isMobile = variant === 'mobile';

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
        {hasAnySaved ? 'No matching saved bays' : 'No saved locations'}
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
            ? 'Bookmark verified bays or curbside zones from Explore to monitor them here.'
            : 'Bookmark verified bays or curbside zones from Explore to monitor their live availability and legality status here.'}
      </p>

      <button
        type="button"
        onClick={hasAnySaved ? onClearFilters : onRestoreDemo}
        className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container dark:hover:text-on-primary-container font-label text-label-lg transition-colors duration-state-change"
      >
        <MaterialIcon
          name={hasAnySaved ? 'filter_alt_off' : 'refresh'}
          size={18}
        />
        <span>{hasAnySaved ? 'Clear Filters' : 'Restore Demo Bookmarks'}</span>
      </button>
    </div>
  );
}
