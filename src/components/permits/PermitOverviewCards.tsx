import { MaterialIcon } from '@/components/MaterialIcon';
import { cn } from '@/utils/cn';

interface PermitOverviewCardsProps {
  approvedCount: number;
  pendingCount: number;
  expiringCount: number;
  totalApplicationsCount: number;
  loading: boolean;
  variant: 'desktop' | 'mobile';
}

export function PermitOverviewCards({
  approvedCount,
  pendingCount,
  expiringCount,
  totalApplicationsCount,
  loading,
  variant,
}: PermitOverviewCardsProps) {
  const isMobile = variant === 'mobile';

  const cards = [
    {
      id: 'active',
      desktopLabel: 'Active Permits',
      mobileLabel: 'Active',
      value: loading ? '—' : String(approvedCount).padStart(2, '0'),
      iconName: 'check_circle',
      iconColorClass: 'text-available',
    },
    {
      id: 'pending',
      desktopLabel: 'Pending Applications',
      mobileLabel: 'Pending',
      value: loading ? '—' : String(pendingCount).padStart(2, '0'),
      iconName: 'hourglass_top',
      iconColorClass: 'text-unknown',
    },
    {
      id: 'expiring',
      desktopLabel: 'Expiring Soon',
      mobileLabel: 'Expiring',
      value: loading ? '—' : String(expiringCount).padStart(2, '0'),
      iconName: 'event_upcoming',
      iconColorClass: 'text-unknown',
    },
    {
      id: 'history',
      desktopLabel: 'Submitted Applications',
      mobileLabel: 'Applications',
      value: loading ? '—' : String(totalApplicationsCount).padStart(2, '0'),
      iconName: 'history',
      iconColorClass: 'text-on-surface-variant',
    },
  ];

  if (isMobile) {
    return (
      <section
        aria-label="Permit summary metrics"
        className="flex items-stretch gap-gutter-sm overflow-x-auto no-scrollbar pb-1 shrink-0"
      >
        {cards.map((card) => (
          <div
            key={card.id}
            className="w-36 shrink-0 text-left rounded-2xl border aurora-glass-card p-gutter-sm flex flex-col gap-1"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="font-aurora-body font-semibold text-[12px] text-aurora-muted">
                {card.mobileLabel}
              </span>
              <MaterialIcon name={card.iconName} size={15} className={card.iconColorClass} />
            </div>
            <span className="font-aurora-mono text-[20px] font-bold text-aurora-text tabular-nums">
              {card.value}
            </span>
          </div>
        ))}
      </section>
    );
  }

  return (
    <section
      aria-label="Permit summary metrics"
      className="grid grid-cols-4 gap-gutter-md"
    >
      {cards.map((card) => (
        <div
          key={card.id}
          className={cn(
            'rounded-2xl border aurora-glass-card p-gutter-md flex flex-col gap-gutter-xs'
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-aurora-body font-semibold text-[12.5px] text-aurora-muted">
              {card.desktopLabel}
            </span>
            <MaterialIcon name={card.iconName} size={18} className={card.iconColorClass} />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-aurora-mono text-[26px] font-bold text-aurora-text tabular-nums">
              {card.value}
            </span>
            <span className="font-aurora-mono text-[10.5px] text-[#006C4F] dark:text-brand-emerald">NAGPUR</span>
          </div>
        </div>
      ))}
    </section>
  );
}
