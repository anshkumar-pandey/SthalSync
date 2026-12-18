import type { PermitStatusTone } from '@/types/permit';
import { cn } from '@/utils/cn';

interface PermitStatusBadgeProps {
  label: string;
  tone: PermitStatusTone;
  compact?: boolean;
}

export function PermitStatusBadge({
  label,
  tone,
  compact = false,
}: PermitStatusBadgeProps) {
  const toneClass =
    tone === 'approved'
      ? 'bg-available-container text-on-available-container'
      : tone === 'pending' || tone === 'expiring'
        ? 'bg-unknown-container text-on-unknown-container'
        : tone === 'rejected'
          ? 'bg-surface-container-high text-restricted'
          : 'bg-occupied-container text-on-occupied-container';

  return (
    <span
      className={cn(
        'font-mono text-mono-sm rounded-sm shrink-0',
        compact ? 'px-1.5 py-0.5' : 'px-2 py-0.5',
        toneClass
      )}
    >
      {label}
    </span>
  );
}
