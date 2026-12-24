import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
import { cn } from '@/utils/cn';

interface AuthButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  variant?: 'primary' | 'secondary' | 'google';
  loading?: boolean;
  loadingLabel?: string;
  children: ReactNode;
}

export function AuthButton({
  variant = 'primary',
  loading = false,
  loadingLabel,
  disabled,
  children,
  type = 'button',
  ...props
}: AuthButtonProps) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={cn(
        'w-full min-h-11 px-4 py-2 rounded-xl font-label text-label-lg flex items-center justify-center gap-2.5 transition-all duration-150 active:scale-[0.99] motion-reduce:active:scale-100 disabled:opacity-75 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        variant === 'primary' &&
          'bg-primary text-on-primary shadow-sm hover:bg-primary-container dark:hover:text-on-primary-container',
        variant === 'secondary' &&
          'border border-card-border bg-surface-container-low/85 dark:bg-surface-container/75 text-on-surface hover:bg-surface-container hover:border-border-hover',
        variant === 'google' &&
          'border border-card-border bg-surface-container-lowest/90 dark:bg-surface-container/80 text-on-surface hover:bg-surface-container hover:border-border-hover'
      )}
      {...props}
    >
      {loading ? (
        <>
          <MaterialIcon name="progress_activity" size={18} className="spin-icon" />
          <span>{loadingLabel || children}</span>
        </>
      ) : (
        <>
          {variant === 'google' ? (
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.09A12 12 0 0 0 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.38-2.29V6.62H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.09Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.09c.95-2.84 3.6-4.95 6.72-4.95Z"
              />
            </svg>
          ) : null}
          <span>{children}</span>
        </>
      )}
    </button>
  );
}
