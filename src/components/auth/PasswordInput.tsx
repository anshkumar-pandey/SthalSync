import { useState, type InputHTMLAttributes } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
import { evaluatePasswordStrength } from '@/utils/authValidation';
import { cn } from '@/utils/cn';

interface PasswordInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className' | 'type'> {
  id: string;
  label: string;
  value: string;
  leadingIcon?: string;
  error?: string | null;
  showStrength?: boolean;
  surfaceTone?: 'cinematic' | 'gateway';
  labelSize?: 'sm' | 'lg';
  compactDesktop?: boolean;
}

export function PasswordInput({
  id,
  label,
  value,
  leadingIcon = 'lock',
  error,
  showStrength = false,
  surfaceTone = 'gateway',
  labelSize = 'lg',
  compactDesktop = false,
  ...inputProps
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const isError = Boolean(error);
  const strength = showStrength ? evaluatePasswordStrength(value) : null;

  const strengthTextClass =
    !strength || strength.score === 0
      ? 'text-on-surface-variant'
      : strength.score === 1
        ? 'text-restricted'
        : strength.score === 2
          ? 'text-unknown'
          : strength.score === 3
            ? 'text-available'
            : 'text-primary';

  const barFillClass =
    !strength || strength.score === 0
      ? 'bg-outline-variant'
      : strength.score === 1
        ? 'bg-restricted'
        : strength.score === 2
          ? 'bg-unknown'
          : strength.score === 3
            ? 'bg-available'
            : 'bg-primary';

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className={cn(
            'font-label text-on-surface',
            labelSize === 'sm' ? 'text-label-sm' : 'text-label-lg'
          )}
        >
          {label}
        </label>
        {strength ? (
          <span
            aria-live="polite"
            className={cn('font-mono text-mono-sm', strengthTextClass)}
          >
            {strength.label}
          </span>
        ) : null}
      </div>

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
          name={leadingIcon}
          size={18}
          className="text-on-surface-variant mr-2.5 shrink-0"
        />
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          aria-invalid={isError}
          aria-describedby={isError ? `${id}-error` : undefined}
          className="w-full bg-transparent border-none p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none focus:ring-0"
          {...inputProps}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          aria-pressed={visible}
          className="ml-2 w-8 h-8 -mr-1 rounded-sm flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
        >
          <MaterialIcon
            name={visible ? 'visibility_off' : 'visibility'}
            size={18}
          />
        </button>
      </div>

      {strength ? (
        <div
          className="grid grid-cols-4 gap-1.5 pt-0.5"
          aria-hidden="true"
        >
          {[1, 2, 3, 4].map((step) => (
            <div
              key={step}
              className={cn(
                'h-1 rounded-sm transition-colors duration-state-change',
                step <= strength.score ? barFillClass : 'bg-outline-variant'
              )}
            />
          ))}
        </div>
      ) : null}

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
