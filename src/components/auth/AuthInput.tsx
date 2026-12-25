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
          'flex items-center rounded-xl border px-3.5 transition-colors duration-state-change',
          compactDesktop ? 'min-h-[42px] py-1.5' : 'min-h-11',
          surfaceTone === 'cinematic'
            ? 'bg-aurora-input/90 backdrop-blur-sm'
            : 'bg-aurora-input/95',
          isError
            ? 'border-restricted focus-within:border-restricted focus-within:ring-2 focus-within:ring-restricted/25'
            : 'border-aurora-border hover:border-border-hover focus-within:border-focus-border focus-within:bg-aurora-panel focus-within:ring-2 focus-within:ring-focus-border/20'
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
