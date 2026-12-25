import { cn } from '@/utils/cn';

interface AdminKpiCardProps {
  label: string;
  value: string;
  sublabel?: string;
  tagLabel?: string;
  demoTagTone?: 'primary' | 'available' | 'restricted';
  valueTone?: 'default' | 'available' | 'restricted' | 'primary';
  sublabelTone?: 'default' | 'available';
  compact?: boolean;
  fullWidthMobile?: boolean;
}

export function AdminKpiCard({
  label,
  value,
  sublabel,
  tagLabel = 'LIVE',
  demoTagTone = 'primary',
  valueTone = 'default',
  sublabelTone = 'default',
  compact = false,
  fullWidthMobile = false,
}: AdminKpiCardProps) {
  const demoClass =
    demoTagTone === 'available'
      ? 'text-available'
      : demoTagTone === 'restricted'
        ? 'text-restricted'
        : 'text-primary';

  const valClass =
    valueTone === 'available'
      ? 'text-available'
      : valueTone === 'restricted'
        ? 'text-restricted'
        : valueTone === 'primary'
          ? 'text-primary'
          : 'text-on-surface';

  const subClass =
    sublabelTone === 'available'
      ? 'text-available'
      : 'text-on-surface-variant';

  if (compact && fullWidthMobile) {
    return (
      <div className="col-span-2 rounded-2xl border border-aurora-border aurora-glass-card p-3 flex items-center justify-between gap-2 font-aurora-body">
        <div>
          <span className="font-aurora-body font-semibold text-[12px] text-aurora-muted block">
            {label}
          </span>
          {sublabel ? (
            <span className="font-aurora-mono text-[10.5px] text-aurora-muted">
              {sublabel}
            </span>
          ) : null}
        </div>
        <span
          className={cn(
            'font-aurora-mono font-bold text-[20px] tabular-nums',
            valClass
          )}
        >
          {value}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'rounded-2xl border border-aurora-border aurora-glass-card flex flex-col font-aurora-body',
        compact ? 'p-3 gap-0.5' : 'p-4 gap-1.5'
      )}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="font-aurora-body font-semibold text-[12.5px] text-aurora-muted">
          {label}
        </span>
        {!compact && tagLabel ? (
          <span className={cn('font-aurora-mono text-[10.5px]', demoClass)}>{tagLabel}</span>
        ) : null}
      </div>

      <span
        className={cn(
          'font-aurora-mono font-bold tabular-nums',
          compact ? 'text-[20px]' : 'text-[26px] leading-[30px]',
          valClass
        )}
      >
        {value}
      </span>

      {sublabel ? (
        <span className={cn('font-aurora-mono text-[10.5px]', subClass)}>
          {sublabel}
        </span>
      ) : null}
    </div>
  );
}
