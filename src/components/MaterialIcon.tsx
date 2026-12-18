import type { CSSProperties } from 'react';
import { cn } from '@/utils/cn';

interface MaterialIconProps {
  name: string;
  size?: number;
  filled?: boolean;
  className?: string;
}

export function MaterialIcon({
  name,
  size = 20,
  filled = false,
  className,
}: MaterialIconProps) {
  const style: CSSProperties = {
    fontSize: `${size}px`,
    ...(filled ? { fontVariationSettings: "'FILL' 1" } : {}),
  };

  return (
    <span
      className={cn('material-symbols-outlined select-none', className)}
      style={style}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}
