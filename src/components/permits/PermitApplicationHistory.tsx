import { MaterialIcon } from '@/components/MaterialIcon';
import type { SubmittedPermitApplicationItem } from '@/types/permit';
import { PermitEmptyState } from './PermitEmptyState';
import { PermitStatusBadge } from './PermitStatusBadge';

interface PermitApplicationHistoryProps {
  records: SubmittedPermitApplicationItem[];
  isAuthenticated: boolean;
  isProfileRegistered: boolean;
  hasCategories: boolean;
  expanded: boolean;
  variant: 'desktop' | 'mobile';
  onToggleExpand: () => void;
  onOpenApplicationModal: () => void;
}

function formatDate(iso: string): string {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  return new Date(parsed).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function PermitApplicationHistory({
  records,
  isAuthenticated,
  isProfileRegistered,
  hasCategories,
  expanded,
  variant,
  onToggleExpand,
  onOpenApplicationModal,
}: PermitApplicationHistoryProps) {
  const isMobile = variant === 'mobile';

  if (isMobile) {
    return (
      <section
        aria-label="Submitted permit applications"
        className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low overflow-hidden shrink-0"
      >
        <button
          type="button"
          aria-expanded={expanded}
          onClick={onToggleExpand}
          className="w-full px-gutter-md py-gutter-sm bg-surface-container-low dark:bg-surface-container flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-on-surface">
              Permit Applications
            </h2>
            <span className="font-mono text-mono-sm text-primary tabular-nums">
              {records.length}
            </span>
          </div>
          <MaterialIcon
            name={expanded ? 'expand_less' : 'expand_more'}
            size={20}
            className="text-on-surface-variant"
          />
        </button>

        {expanded ? (
          <div className="p-gutter-md flex flex-col gap-gutter-sm">
            {!isAuthenticated ? (
              <PermitEmptyState kind="unauthenticated" variant="mobile" />
            ) : !isProfileRegistered ? (
              <PermitEmptyState kind="missing-profile" variant="mobile" />
            ) : records.length === 0 ? (
              <PermitEmptyState
                kind="empty-history"
                variant="mobile"
                onAction={hasCategories ? onOpenApplicationModal : undefined}
                actionLabel={hasCategories ? 'Submit Application' : undefined}
              />
            ) : (
              records.map((row) => (
                <div
                  key={row.id}
                  className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-gutter-sm flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <div className="min-w-0">
                      <span className="font-mono text-mono-sm text-on-surface block tabular-nums">
                        {row.vehicle_registration} · {row.id.slice(0, 8).toUpperCase()}
                      </span>
                      <span className="font-body text-body-sm text-on-surface-variant block truncate">
                        {row.category_name} · {formatDate(row.submitted_at)}
                      </span>
                    </div>
                    <PermitStatusBadge
                      label={row.status}
                      tone={row.tone}
                      compact
                    />
                  </div>
                  {row.review_notes ? (
                    <span className="font-body text-body-sm text-on-surface">
                      Review: {row.review_notes}
                    </span>
                  ) : null}
                </div>
              ))
            )}
          </div>
        ) : null}
      </section>
    );
  }

  return (
    <section
      aria-label="Submitted permit applications and status"
      className="flex flex-col gap-gutter-sm pb-gutter-md"
    >
      <div className="flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-on-surface">
            Submitted Permit Applications
          </h2>
          <span className="font-mono text-mono-sm px-2 py-0.5 rounded-lg bg-violet-container border border-violet-accent/30 text-on-violet-container">
            MUNICIPAL QUEUE
          </span>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
            {records.length} RECORD{records.length === 1 ? '' : 'S'}
          </span>
          <button
            type="button"
            aria-expanded={expanded}
            onClick={onToggleExpand}
            className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-sm border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface-variant hover:text-on-surface font-mono text-mono-sm transition-colors duration-state-change"
          >
            <span>{expanded ? 'COLLAPSE' : 'EXPAND'}</span>
            <MaterialIcon
              name={expanded ? 'expand_less' : 'expand_more'}
              size={16}
            />
          </button>
        </div>
      </div>

      {expanded ? (
        !isAuthenticated ? (
          <div className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-gutter-md">
            <PermitEmptyState kind="unauthenticated" variant="desktop" />
          </div>
        ) : !isProfileRegistered ? (
          <div className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-gutter-md">
            <PermitEmptyState kind="missing-profile" variant="desktop" />
          </div>
        ) : records.length === 0 ? (
          <PermitEmptyState
            kind="empty-history"
            variant="desktop"
            onAction={hasCategories ? onOpenApplicationModal : undefined}
            actionLabel={hasCategories ? 'Submit Permit Application' : undefined}
          />
        ) : (
          <div className="rounded-xl border border-card-border bg-surface-container-lowest dark:bg-surface-container-low overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low dark:bg-surface-container">
                  <th
                    scope="col"
                    className="px-gutter-md py-gutter-sm font-label text-label-sm text-on-surface-variant"
                  >
                    Application Ref
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-md py-gutter-sm font-label text-label-sm text-on-surface-variant"
                  >
                    Permit Category &amp; Vehicle
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-md py-gutter-sm font-label text-label-sm text-on-surface-variant"
                  >
                    Submitted
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-md py-gutter-sm font-label text-label-sm text-on-surface-variant"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-md py-gutter-sm font-label text-label-sm text-on-surface-variant"
                  >
                    Review Notes
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {records.map((row) => (
                  <tr key={row.id} className="hover:bg-surface-container-low dark:hover:bg-surface-container">
                    <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-primary tabular-nums">
                      {row.id.slice(0, 8).toUpperCase()}
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <span className="font-body text-body-sm text-on-surface block">
                        {row.category_name}
                      </span>
                      <span className="font-mono text-mono-sm text-on-surface-variant">
                        {row.vehicle_registration}
                      </span>
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      {formatDate(row.submitted_at)}
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <PermitStatusBadge label={row.status} tone={row.tone} />
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface-variant">
                      {row.review_notes || row.supporting_notes || 'Pending municipal review'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : null}
    </section>
  );
}
