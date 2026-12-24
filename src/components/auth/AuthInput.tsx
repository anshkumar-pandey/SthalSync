import type { InputHTMLAttributes } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
import { cn } from '@/utils/cn';

interface AuthInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> {
  id: string;
  label: string;
  iconName: string;
  error?: string | null;
  surfaceTone?: 'cinematic' | 'gateway';
  monoValue?: boolean;
  labelSize?: 'sm' | 'lg';
  compactDesktop?: boolean;
}

export function AuthInput({
  id,
  label,
  iconName,
  error,
  surfaceTone = 'gateway',
  monoValue = false,
  labelSize = 'lg',
  compactDesktop = false,
  ...inputProps
}: AuthInputProps) {
  const isError = Boolean(error);

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className={cn(
          'font-label text-on-surface',
          labelSize === 'sm' ? 'text-label-sm' : 'text-label-lg'
        )}
      >
        {label}
      </label>

      <div
        className={cn(
          'flex items-center rounded-[11px] border px-3 transition-colors duration-state-change',
          compactDesktop ? 'min-h-[40px] py-1.5' : 'min-h-11',
          surfaceTone === 'cinematic'
            ? 'bg-input-surface/90 dark:bg-input-surface/80 backdrop-blur-sm'
            : 'bg-input-surface',
          isError
            ? 'border-restricted focus-within:border-restricted focus-within:ring-2 focus-within:ring-restricted/25'
            : 'border-outline-variant hover:border-border-hover focus-within:border-focus-border focus-within:bg-surface-container-lowest dark:focus-within:bg-surface-container-low focus-within:ring-2 focus-within:ring-focus-border/20'
        )}
      >
        <MaterialIcon
          name={iconName}
          size={18}
          className="text-on-surface-variant mr-2.5 shrink-0"
        />
        <input
          id={id}
          aria-invalid={isError}
          aria-describedby={isError ? `${id}-error` : undefined}
          className={cn(
            'w-full bg-transparent border-none p-0 text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none focus:ring-0',
            monoValue ? 'font-mono text-mono-sm' : 'font-body text-body-md'
          )}
          {...inputProps}
        />
      </div>

      {isError ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="font-body text-body-sm text-restricted flex items-center gap-1"
        >
          <MaterialIcon name="error" size={15} className="shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
