import { MaterialIcon } from '@/components/MaterialIcon';
import type { PermitDemoState } from '@/types/permit';
import { cn } from '@/utils/cn';

interface PermitOverviewCardsProps {
  demoState: PermitDemoState;
  variant: 'desktop' | 'mobile';
  onSelectState: (next: PermitDemoState) => void;
}

export function PermitOverviewCards({
  demoState,
  variant,
  onSelectState,
}: PermitOverviewCardsProps) {
  const isMobile = variant === 'mobile';

  const counts =
    demoState === 'none'
      ? { active: '00', pending: '00', expiring: '00', history: '04' }
      : demoState === 'empty-history'
        ? { active: '02', pending: '00', expiring: '00', history: '00' }
        : demoState === 'expiring'
          ? { active: '01', pending: '01', expiring: '01', history: '04' }
          : demoState === 'pending'
            ? { active: '01', pending: '02', expiring: '00', history: '04' }
            : { active: '02', pending: '01', expiring: '01', history: '04' };

  const cards: Array<{
    id: string;
    desktopLabel: string;
    mobileLabel: string;
    value: string;
    iconName: string;
    iconColorClass: string;
    targetState: PermitDemoState;
    isHighlighted: boolean;
  }> = [
    {
      id: 'active',
      desktopLabel: 'Active Permits',
      mobileLabel: 'Active',
      value: counts.active,
      iconName: 'check_circle',
      iconColorClass: 'text-available',
      targetState: 'active',
      isHighlighted: demoState === 'active',
    },
    {
      id: 'pending',
      desktopLabel: 'Pending Applications',
      mobileLabel: 'Pending',
      value: counts.pending,
      iconName: 'hourglass_top',
      iconColorClass: 'text-unknown',
      targetState: 'pending',
      isHighlighted: demoState === 'pending',
    },
    {
      id: 'expiring',
      desktopLabel: 'Expiring Soon',
      mobileLabel: 'Expiring',
      value: counts.expiring,
      iconName: 'event_upcoming',
      iconColorClass: 'text-unknown',
      targetState: 'expiring',
      isHighlighted: demoState === 'expiring',
    },
    {
      id: 'history',
      desktopLabel: 'Permit History',
      mobileLabel: 'History',
      value: counts.history,
      iconName: 'history',
      iconColorClass: 'text-on-surface-variant',
      targetState:
        demoState === 'empty-history' ? 'active' : 'empty-history',
      isHighlighted: demoState === 'empty-history',
    },
  ];

  if (isMobile) {
    return (
      <section
        aria-label="Permit summary metrics"
        className="flex items-stretch gap-gutter-sm overflow-x-auto no-scrollbar pb-1 shrink-0"
      >
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => onSelectState(card.targetState)}
            className={cn(
              'w-36 shrink-0 text-left rounded border bg-surface-container-lowest dark:bg-surface-container-low p-gutter-sm flex flex-col gap-1 transition-colors duration-state-change',
              card.isHighlighted ? 'border-primary' : 'border-outline-variant'
            )}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="font-label text-label-sm text-on-surface-variant">
                {card.mobileLabel}
              </span>
              <span className="font-mono text-mono-sm text-on-surface-variant">
                DEMO
              </span>
            </div>
            <span className="font-mono text-mono-lg text-on-surface tabular-nums">
              {card.value}
            </span>
          </button>
        ))}
      </section>
    );
  }

  return (
    <div
      aria-label="Permit summary metrics"
      className="grid grid-cols-4 gap-gutter-md"
    >
      {cards.map((card) => (
        <button
          key={card.id}
          type="button"
          onClick={() => onSelectState(card.targetState)}
          className={cn(
            'text-left rounded border bg-surface-container-lowest dark:bg-surface-container-low p-gutter-md flex flex-col gap-1 transition-colors duration-state-change',
            card.isHighlighted
              ? 'border-primary'
              : 'border-outline-variant hover:border-on-surface-variant'
          )}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="font-label text-label-sm text-on-surface-variant">
              {card.desktopLabel}
            </span>
            <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-sm bg-surface-container text-on-surface-variant">
              DEMO
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-1">
            <span className="font-mono text-mono-lg text-on-surface tabular-nums">
              {card.value}
            </span>
            <MaterialIcon
              name={card.iconName}
              size={18}
              className={card.iconColorClass}
            />
          </div>
        </button>
      ))}
    </div>
  );
}
