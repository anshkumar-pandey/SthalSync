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
      <div className="col-span-2 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-3 flex items-center justify-between gap-2">
        <div>
          <span className="font-label text-label-sm text-on-surface-variant block">
            {label}
          </span>
          {sublabel ? (
            <span className="font-mono text-mono-sm text-on-surface-variant">
              {sublabel}
            </span>
          ) : null}
        </div>
        <span
          className={cn(
            'font-headline text-headline-md tabular-nums',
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
        'rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low flex flex-col',
        compact ? 'p-3 gap-0.5' : 'p-4 gap-1.5'
      )}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="font-label text-label-sm text-on-surface-variant">
          {label}
        </span>
        {!compact && tagLabel ? (
          <span className={cn('font-mono text-mono-sm', demoClass)}>{tagLabel}</span>
        ) : null}
      </div>

      <span
        className={cn(
          'font-headline tabular-nums',
          compact ? 'text-headline-md' : 'text-headline-lg',
          valClass
        )}
      >
        {value}
      </span>

      {sublabel ? (
        <span className={cn('font-mono text-mono-sm', subClass)}>
          {sublabel}
        </span>
      ) : null}
    </div>
  );
}
