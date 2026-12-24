import { MonitorCog, Moon, Sun } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import type { ThemeMode } from '@/types/theme';
import { cn } from '@/utils/cn';

const THEME_OPTIONS: Array<{
  mode: ThemeMode;
  label: string;
  Icon: typeof Sun;
}> = [
  { mode: 'light', label: 'Light', Icon: Sun },
  { mode: 'dark', label: 'Dark', Icon: Moon },
  { mode: 'system', label: 'System', Icon: MonitorCog },
];

interface ThemeModeSelectorProps {
  /** 'pill' renders Light / Dark / System buttons; 'compact' renders a single cyclic trigger; 'cards' renders 3 labeled cards. */
  variant?: 'pill' | 'compact' | 'cards';
  className?: string;
}

/**
 * Shared 3-mode (Light / Dark / System) Aurora Glass theme selector consistent with the landing page header.
 */
export function ThemeModeSelector({
  variant = 'pill',
  className,
}: ThemeModeSelectorProps) {
  const { theme, setTheme } = useTheme();

  if (variant === 'compact') {
    const order: ThemeMode[] = ['light', 'dark', 'system'];
    const currentIndex = order.indexOf(theme);
    const nextMode = order[(currentIndex + 1) % order.length];
    const CurrentIcon =
      theme === 'light' ? Sun : theme === 'dark' ? Moon : MonitorCog;

    return (
      <button
        type="button"
        onClick={() => setTheme(nextMode)}
        aria-label={`Theme mode: ${theme}. Tap to switch to ${nextMode}.`}
        title={`Appearance: ${theme} (tap for ${nextMode})`}
        className={cn(
          'w-9 h-9 rounded-xl border border-card-border bg-surface-container-lowest/90 dark:bg-surface-container/85 hover:border-primary/60 text-on-surface flex items-center justify-center transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
          className
        )}
      >
        <CurrentIcon className="w-4 h-4" aria-hidden="true" />
      </button>
    );
  }

  if (variant === 'cards') {
    return (
      <div
        role="group"
        aria-label="Appearance mode"
        className={cn('grid grid-cols-3 gap-2', className)}
      >
        {THEME_OPTIONS.map(({ mode, label, Icon }) => {
          const selected = theme === mode;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => setTheme(mode)}
              aria-pressed={selected}
              className={cn(
                'flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border font-label text-label-sm transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                selected
                  ? 'border-primary bg-primary/15 text-primary shadow-sm'
                  : 'border-card-border bg-surface-container-low/80 dark:bg-surface-container/70 text-on-surface-variant hover:text-on-surface hover:border-border-hover'
              )}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="Theme selector"
      className={cn(
        'inline-flex items-center gap-0.5 p-1 rounded-full border border-card-border bg-surface-container-low/85 dark:bg-surface-container/80 backdrop-blur-md',
        className
      )}
    >
      {THEME_OPTIONS.map(({ mode, label, Icon }) => {
        const selected = theme === mode;
        return (
          <button
            key={mode}
            type="button"
            onClick={() => setTheme(mode)}
            aria-label={`${label} theme`}
            aria-pressed={selected}
            title={`${label} theme`}
            className={cn(
              'w-7 h-7 rounded-full flex items-center justify-center transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary',
              selected
                ? 'bg-primary/15 border border-primary/40 text-primary shadow-sm'
                : 'border border-transparent text-on-surface-variant hover:text-on-surface'
            )}
          >
            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
