import { MaterialIcon } from '@/components/MaterialIcon';
import type { PermitCategoryItem } from '@/types/permit';
import { cn } from '@/utils/cn';

interface PermitCategoryCardProps {
  category: PermitCategoryItem;
  expanded: boolean;
  variant: 'desktop' | 'mobile';
  onToggleExpand: (categoryId: string) => void;
  onApply: (categoryId: string) => void;
}

function iconForCategoryCode(code: string): string {
  const c = code.toLowerCase();
  if (c.includes('res')) return 'home';
  if (c.includes('vis')) return 'person_pin_circle';
  if (c.includes('com')) return 'local_shipping';
  if (c.includes('temp')) return 'schedule';
  if (c.includes('acc')) return 'accessible';
  return 'policy';
}

export function PermitCategoryCard({
  category,
  expanded,
  variant,
  onToggleExpand,
  onApply,
}: PermitCategoryCardProps) {
  const isMobile = variant === 'mobile';
  const iconName = iconForCategoryCode(category.code);

  if (isMobile) {
    return (
      <article
        data-category-id={category.id}
        className={cn(
          'rounded-xl border bg-surface-container-lowest/90 dark:bg-surface-container-low/90 p-gutter-md flex flex-col gap-gutter-xs transition-all duration-state-change shadow-sm',
          expanded ? 'border-amber-accent shadow-md' : 'border-card-border hover:border-border-hover'
        )}
      >
        <div className="flex items-start justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-8 h-8 rounded-xl bg-amber-container/75 border border-amber-accent/35 flex items-center justify-center text-on-amber-container shrink-0">
              <MaterialIcon name={iconName} size={18} />
            </div>
            <div>
              <h3 className="font-label text-title-md text-on-surface">
                {category.name}
              </h3>
              <span className="font-mono text-mono-sm text-on-surface-variant">
                CODE: {category.code}
              </span>
            </div>
          </div>
        </div>

        <p className="font-body text-body-sm text-on-surface-variant">
          {category.description}
        </p>

        {expanded ? (
          <div className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-gutter-sm flex flex-col gap-1 mt-1 animate-surface-enter">
            <span className="font-label text-label-sm text-on-surface">
              Eligibility Notes
            </span>
            <p className="font-body text-body-sm text-on-surface-variant">
              {category.eligibility_notes ||
                'Consult municipal signage and Nagpur Transport guidelines for required verification documents.'}
            </p>
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => onToggleExpand(category.id)}
            className="px-gutter-md py-1 rounded-lg border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-label text-label-sm hover:border-amber-accent transition-colors duration-state-change"
          >
            {expanded ? 'Hide Details' : 'Details'}
          </button>
          <button
            type="button"
            onClick={() => onApply(category.id)}
            className="px-gutter-md py-1 rounded-lg bg-primary text-on-primary font-label text-label-sm hover:bg-primary-container dark:hover:text-on-primary-container transition-colors duration-state-change"
          >
            Apply
          </button>
        </div>
      </article>
    );
  }

  return (
    <article
      data-category-id={category.id}
      className={cn(
        'rounded-xl border bg-surface-container-lowest/90 dark:bg-surface-container-low/90 p-gutter-md flex flex-col gap-gutter-sm transition-all duration-state-change shadow-sm',
        expanded ? 'border-amber-accent shadow-md' : 'border-card-border hover:border-border-hover'
      )}
    >
      <div className="flex items-start justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-9 h-9 rounded-xl bg-amber-container/75 border border-amber-accent/35 flex items-center justify-center text-on-amber-container shrink-0">
            <MaterialIcon name={iconName} size={18} />
          </div>
          <div>
            <h3 className="font-label text-title-md text-on-surface">
              {category.name}
            </h3>
            <span className="font-mono text-mono-sm text-on-surface-variant">
              NAGPUR CODE · {category.code}
            </span>
          </div>
        </div>
        <span className="font-mono text-mono-sm px-2 py-0.5 rounded-lg bg-amber-container/70 border border-amber-accent/30 text-on-amber-container shrink-0">
          MUNICIPAL REVIEW
        </span>
      </div>

      <p className="font-body text-body-sm text-on-surface-variant">
        {category.description}
      </p>

      {expanded ? (
        <div className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-gutter-sm flex flex-col gap-1 animate-surface-enter">
          <span className="font-label text-label-sm text-primary">
            Eligibility &amp; Governance Notes
          </span>
          <p className="font-body text-body-sm text-on-surface">
            {category.eligibility_notes ||
              'Submitted applications enter PENDING municipal review. Online fee collection and automatic approvals are not enabled.'}
          </p>
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2 pt-1 mt-auto border-t border-outline-variant">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => onToggleExpand(category.id)}
          className="inline-flex items-center gap-1 px-gutter-md py-1 rounded-sm border border-outline-variant bg-surface-container-low dark:bg-surface-container hover:border-primary text-on-surface font-label text-label-sm transition-colors duration-state-change"
        >
          <span>{expanded ? 'Hide Eligibility' : 'View Eligibility'}</span>
        </button>
        <button
          type="button"
          onClick={() => onApply(category.id)}
          className="inline-flex items-center gap-1 px-gutter-md py-1 rounded-sm bg-primary text-on-primary hover:bg-primary-container font-label text-label-sm transition-colors duration-state-change"
        >
          <MaterialIcon name="edit_document" size={15} />
          <span>Apply for Category</span>
        </button>
      </div>
    </article>
  );
}
