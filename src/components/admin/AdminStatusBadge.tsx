import type { AdminParkingStatus, AdminReportStatus } from '@/types/admin';
import { cn } from '@/utils/cn';

interface AdminStatusBadgeProps {
  status: AdminParkingStatus | AdminReportStatus | 'PENDING REVIEW';
  withBorder?: boolean;
}

export function AdminStatusBadge({
  status,
  withBorder = true,
}: AdminStatusBadgeProps) {
  const toneClass =
    status === 'AVAILABLE' || status === 'RESOLVED'
      ? 'text-available border-outline-variant'
      : status === 'OCCUPIED' ||
          status === 'NOT_ALLOWED' ||
          status === 'PENDING' ||
          status === 'PENDING REVIEW' ||
          status === 'REJECTED'
        ? 'text-restricted border-outline-variant'
        : status === 'UNKNOWN'
          ? 'text-on-surface-variant border-outline-variant'
          : 'text-primary border-outline-variant';

  return (
    <span
      className={cn(
        'font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-surface-container-low dark:bg-surface-container inline-flex items-center whitespace-nowrap',
        withBorder ? 'border' : '',
        toneClass
      )}
    >
      {status}
    </span>
  );
}
