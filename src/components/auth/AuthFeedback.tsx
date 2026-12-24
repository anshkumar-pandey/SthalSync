import { Link } from 'react-router-dom';
import { MaterialIcon } from '@/components/MaterialIcon';
import { AuthButton } from './AuthButton';

interface AuthInlineNoticeProps {
  tone: 'info' | 'error' | 'success';
  message: string;
  onDismiss?: () => void;
}

export function AuthInlineNotice({
  tone,
  message,
  onDismiss,
}: AuthInlineNoticeProps) {
  const isError = tone === 'error';
  const isSuccess = tone === 'success';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={
        isError
          ? 'rounded-xl border border-restricted/50 bg-restricted-container/75 text-on-restricted-container px-3.5 py-2.5 flex items-start justify-between gap-2 animate-surface-enter'
          : isSuccess
            ? 'rounded-xl border border-available/45 bg-available-container/75 text-on-available-container px-3.5 py-2.5 flex items-start justify-between gap-2 animate-surface-enter'
            : 'rounded-xl border border-info/40 bg-info-container/75 text-on-info-container px-3.5 py-2.5 flex items-start justify-between gap-2 animate-surface-enter'
      }
    >
      <div className="flex items-start gap-2 min-w-0">
        <MaterialIcon
          name={isError ? 'error' : isSuccess ? 'check_circle' : 'info'}
          size={17}
          className="mt-0.5 shrink-0"
        />
        <span className="font-body text-body-sm">{message}</span>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notice"
          className="shrink-0 opacity-80 hover:opacity-100"
        >
          <MaterialIcon name="close" size={16} />
        </button>
      ) : null}
    </div>
  );
}

interface AuthConfirmationPanelProps {
  tag: string;
  title: string;
  iconName: string;
  description: string;
  profileLabel?: string;
  profileValue?: string;
  primaryActionLabel: string;
  onPrimaryAction: () => void;
  secondaryLinkTo?: string;
  secondaryLinkLabel?: string;
}

export function AuthConfirmationPanel({
  tag,
  title,
  iconName,
  description,
  profileLabel,
  profileValue,
  primaryActionLabel,
  onPrimaryAction,
  secondaryLinkTo,
  secondaryLinkLabel,
}: AuthConfirmationPanelProps) {
  return (
    <div
      role="status"
      className="rounded-xl border border-primary/35 bg-surface-container-low/85 dark:bg-surface-container-lowest/85 backdrop-blur-md p-5 sm:p-6 flex flex-col gap-4 animate-surface-enter"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary dark:bg-primary-container dark:border dark:border-primary/40 text-on-primary dark:text-primary flex items-center justify-center shrink-0">
          <MaterialIcon name={iconName} size={22} />
        </div>
        <div>
          <span className="font-mono text-mono-sm text-primary block">
            {tag}
          </span>
          <h2 className="font-headline text-headline-md text-on-surface">
            {title}
          </h2>
        </div>
      </div>

      <div className="rounded-xl border border-outline-variant bg-surface-container-lowest/90 dark:bg-surface/80 p-3.5 flex flex-col gap-2">
        <p className="font-body text-body-sm text-on-surface">{description}</p>
        {profileValue ? (
          <div className="pt-2 border-t border-outline-variant flex items-center justify-between gap-2">
            <span className="font-label text-label-sm text-on-surface-variant">
              {profileLabel ?? 'Submitted Email'}
            </span>
            <span className="font-mono text-mono-sm text-primary truncate">
              {profileValue}
            </span>
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-2.5">
        <AuthButton variant="primary" onClick={onPrimaryAction}>
          {primaryActionLabel}
        </AuthButton>

        {secondaryLinkTo && secondaryLinkLabel ? (
          <Link
            to={secondaryLinkTo}
            className="w-full min-h-11 rounded border border-outline-variant bg-surface-container-low text-on-surface font-label text-label-lg flex items-center justify-center gap-2 hover:bg-surface-container hover:border-primary transition-colors duration-state-change"
          >
            <MaterialIcon name="arrow_back" size={18} />
            <span>{secondaryLinkLabel}</span>
          </Link>
        ) : null}
      </div>
    </div>
  );
}
