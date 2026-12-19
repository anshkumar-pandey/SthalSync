import { cn } from '@/utils/cn';

interface PermitQRPlaceholderProps {
  variant: 'desktop' | 'mobile';
  vehicle?: string;
  zone?: string;
  validity?: string;
}

export function PermitQRPlaceholder({
  variant,
  vehicle,
  zone,
  validity,
}: PermitQRPlaceholderProps) {
  const isMobile = variant === 'mobile';

  return (
    <div
      className={cn(
        'rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center gap-gutter-md',
        isMobile ? 'p-gutter-sm' : 'p-gutter-md'
      )}
    >
      <div
        className={cn(
          'shrink-0 rounded bg-surface-container-lowest dark:bg-surface-container-lowest border border-outline-variant flex items-center justify-center',
          isMobile ? 'w-16 h-16 p-1' : 'w-20 h-20 p-1.5'
        )}
      >
        <svg
          viewBox="0 0 36 36"
          className="w-full h-full text-on-surface"
          role="img"
          aria-label="Non-functional QR inspection placeholder"
        >
          <rect
            x="2"
            y="2"
            width="10"
            height="10"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          <rect x="5" y="5" width="4" height="4" fill="currentColor" />
          <rect
            x="24"
            y="2"
            width="10"
            height="10"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          <rect x="27" y="5" width="4" height="4" fill="currentColor" />
          <rect
            x="2"
            y="24"
            width="10"
            height="10"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          <rect x="5" y="27" width="4" height="4" fill="currentColor" />
          <rect x="15" y="4" width="3" height="3" fill="currentColor" />
          <rect x="15" y="10" width="3" height="3" fill="currentColor" />
          <rect x="4" y="15" width="3" height="3" fill="currentColor" />
          <rect x="10" y="15" width="6" height="3" fill="currentColor" />
          <rect x="19" y="15" width="4" height="4" fill="currentColor" />
          <rect x="27" y="16" width="5" height="3" fill="currentColor" />
          <rect x="15" y="22" width="4" height="4" fill="currentColor" />
          <rect x="22" y="24" width="4" height="4" fill="currentColor" />
          <rect x="29" y="26" width="5" height="5" fill="currentColor" />
          <rect x="15" y="30" width="5" height="3" fill="currentColor" />
        </svg>
      </div>

      {isMobile ? (
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="font-mono text-mono-sm text-primary">
            PASS REFERENCE PLACEHOLDER
          </span>
          <span className="font-body text-body-sm text-on-surface truncate">
            {vehicle} · {zone}
          </span>
          <span className="font-mono text-mono-sm text-on-surface-variant">
            {validity}
          </span>
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          <span className="font-mono text-mono-sm text-primary">
            PASS REFERENCE PLACEHOLDER
          </span>
          <p className="font-body text-body-sm text-on-surface-variant">
            Visual identifier only. Present official Nagpur municipal documentation where requested.
          </p>
        </div>
      )}
    </div>
  );
}
