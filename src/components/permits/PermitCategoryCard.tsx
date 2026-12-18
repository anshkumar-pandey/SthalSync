import { MaterialIcon } from '@/components/MaterialIcon';
import type { PermitCategory } from '@/types/permit';
import { cn } from '@/utils/cn';

interface PermitCategoryCardProps {
  category: PermitCategory;
  expanded: boolean;
  variant: 'desktop' | 'mobile';
  onToggleExpand: (categoryId: PermitCategory['id']) => void;
}

export function PermitCategoryCard({
  category,
  expanded,
  variant,
  onToggleExpand,
}: PermitCategoryCardProps) {
  const isMobile = variant === 'mobile';

  if (isMobile) {
    return (
      <article
        data-category-id={category.id}
        className={cn(
          'rounded border bg-surface-container-lowest dark:bg-surface-container-low p-gutter-md flex flex-col gap-gutter-xs transition-colors duration-state-change',
          expanded ? 'border-primary' : 'border-outline-variant'
        )}
      >
        <div className="flex items-start justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-8 h-8 rounded bg-surface-container border border-outline-variant flex items-center justify-center text-primary shrink-0">
              <MaterialIcon name={category.iconName} size={18} />
            </div>
            <div>
              <h3 className="font-label text-title-md text-on-surface">
                {category.name}
              </h3>
              <span className="font-mono text-mono-sm text-on-surface-variant">
                {category.mobileFeeLabel} · DEMO
              </span>
            </div>
          </div>
        </div>

        <p className="font-body text-body-sm text-on-surface-variant">
          {category.mobileDescription}
        </p>

        {expanded ? (
          <div className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-gutter-sm flex flex-col gap-1 mt-1 animate-surface-enter">
            <span className="font-label text-label-sm text-on-surface">
              Eligibility (DEMO / UNVERIFIED): {category.mobileEligibility}
            </span>
            <span className="font-mono text-mono-sm text-on-surface-variant">
              Validity: {category.validityLabel}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              Docs: {category.mobileRequiredDocs}
            </span>
          </div>
        ) : null}

        <div className="flex items-center justify-end pt-1">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => onToggleExpand(category.id)}
            className="px-gutter-md py-1 rounded-sm border border-outline-variant bg-surface-container-low dark:bg-surface-container text-primary font-label text-label-sm hover:border-primary transition-colors duration-state-change"
          >
            {expanded ? 'Hide Details' : 'View Details'}
          </button>
        </div>
      </article>
    );
  }

  return (
    <article
      data-category-id={category.id}
      className={cn(
        'rounded border bg-surface-container-lowest dark:bg-surface-container-low p-gutter-md flex flex-col gap-gutter-sm transition-colors duration-state-change',
        expanded ? 'border-primary' : 'border-outline-variant'
      )}
    >
      <div className="flex items-start justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-9 h-9 rounded bg-surface-container border border-outline-variant flex items-center justify-center text-primary shrink-0">
            <MaterialIcon name={category.iconName} size={18} />
          </div>
          <div>
            <h3 className="font-label text-title-md text-on-surface">
              {category.name}
            </h3>
            <span className="font-mono text-mono-sm text-on-surface-variant">
              DEMO / UNVERIFIED
            </span>
          </div>
        </div>
        <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-sm bg-surface-container text-on-surface shrink-0 tabular-nums">
          {category.illustrativeFeeLabel}
        </span>
      </div>

      <p className="font-body text-body-sm text-on-surface-variant">
        {category.shortDescription}
      </p>

      <div className="grid grid-cols-2 gap-gutter-xs pt-gutter-xs border-t border-outline-variant">
        <div>
          <span className="font-label text-label-sm text-on-surface-variant block">
            Validity
          </span>
          <span className="font-mono text-mono-sm text-on-surface">
            {category.validityLabel}
          </span>
        </div>
        <div>
          <span className="font-label text-label-sm text-on-surface-variant block">
            Required Docs
          </span>
          <span className="font-body text-body-sm text-on-surface">
            {category.requiredDocs}
          </span>
        </div>
      </div>

      {expanded ? (
        <div className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-gutter-sm flex flex-col gap-1 animate-surface-enter">
          <span className="font-label text-label-sm text-primary">
            Eligibility Summary (DEMO)
          </span>
          <p className="font-body text-body-sm text-on-surface">
            {category.eligibility}. Illustrative rules shown are unverified placeholders and do not represent official regulations.
          </p>
        </div>
      ) : null}

      <div className="flex items-center justify-between pt-1 mt-auto">
        <span className="font-body text-body-sm text-on-surface-variant truncate pr-2">
          {category.eligibility}
        </span>
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => onToggleExpand(category.id)}
          className="shrink-0 inline-flex items-center gap-1 px-gutter-md py-1 rounded-sm border border-outline-variant bg-surface-container-low dark:bg-surface-container hover:border-primary text-primary font-label text-label-sm transition-colors duration-state-change"
        >
          <span>{expanded ? 'Hide Details' : 'View Details'}</span>
        </button>
      </div>
    </article>
  );
}
