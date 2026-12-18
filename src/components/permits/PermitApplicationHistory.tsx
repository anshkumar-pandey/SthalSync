import { MaterialIcon } from '@/components/MaterialIcon';
import type { PermitApplicationRecord } from '@/types/permit';
import { PermitEmptyState } from './PermitEmptyState';
import { PermitStatusBadge } from './PermitStatusBadge';

interface PermitApplicationHistoryProps {
  records: PermitApplicationRecord[];
  isEmptyHistory: boolean;
  expanded: boolean;
  variant: 'desktop' | 'mobile';
  onToggleExpand: () => void;
  onRestoreHistory: () => void;
}

export function PermitApplicationHistory({
  records,
  isEmptyHistory,
  expanded,
  variant,
  onToggleExpand,
  onRestoreHistory,
}: PermitApplicationHistoryProps) {
  const isMobile = variant === 'mobile';

  if (isMobile) {
    return (
      <section
        aria-label="Application history"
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
              Application History
            </h2>
            <span className="font-mono text-mono-sm text-on-surface-variant">
              DEMO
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
            {isEmptyHistory || records.length === 0 ? (
              <PermitEmptyState
                kind="empty-history"
                variant="mobile"
                onAction={onRestoreHistory}
                actionLabel="Restore Demo History"
              />
            ) : (
              records.map((row) => (
                <div
                  key={row.ref}
                  className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-gutter-sm flex items-center justify-between gap-gutter-sm"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-mono-sm text-on-surface block tabular-nums">
                      {row.ref}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant block truncate">
                      {row.category} · {row.submitted}
                    </span>
                  </div>
                  <PermitStatusBadge
                    label={row.statusLabel}
                    tone={row.tone}
                    compact
                  />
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
      aria-label="Application status and history"
      className="flex flex-col gap-gutter-sm pb-gutter-md"
    >
      <div className="flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-on-surface">
            Application Status &amp; History
          </h2>
          <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-sm bg-surface-container border border-outline-variant text-on-surface-variant">
            DEMO LEDGER
          </span>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
            {isEmptyHistory ? '0 RECORDS' : `${records.length} RECORDS`}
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
        isEmptyHistory || records.length === 0 ? (
          <PermitEmptyState
            kind="empty-history"
            variant="desktop"
            onAction={onRestoreHistory}
            actionLabel="Restore Demo History"
          />
        ) : (
          <div className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low overflow-hidden">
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
                    Permit Category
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
                    Last Updated
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {records.map((row) => (
                  <tr
                    key={row.ref}
                    className="hover:bg-surface-container-low dark:hover:bg-surface-container transition-colors duration-state-change"
                  >
                    <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface tabular-nums">
                      {row.ref}
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface">
                      {row.category}
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      {row.submitted}
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <PermitStatusBadge
                        label={row.statusLabel}
                        tone={row.tone}
                        compact
                      />
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      {row.updated}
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
