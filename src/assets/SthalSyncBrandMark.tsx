interface SthalSyncBrandMarkProps {
  size?: number;
  variant?: 'desktop' | 'mobile';
}

export function SthalSyncBrandMark({
  size = 24,
  variant = 'desktop',
}: SthalSyncBrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M32 5C18.193 5 7 15.96 7 29.48C7 43.78 23.75 55.66 30.08 59.65C31.25 60.38 32.75 60.38 33.92 59.65C40.25 55.66 57 43.78 57 29.48C57 15.96 45.807 5 32 5Z"
        fill="#091B26"
        stroke="#2FE29B"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {variant === 'desktop' ? (
        <g opacity="0.3" fill="#5EEAD4">
          <rect x="17" y="40" width="5" height="9" rx="0.8" />
          <rect x="23.5" y="36" width="5.5" height="13" rx="0.8" />
          <rect x="30.5" y="33" width="5" height="16" rx="0.8" />
          <rect x="37" y="37.5" width="5" height="11.5" rx="0.8" />
          <rect x="43" y="41" width="4" height="8" rx="0.8" />
        </g>
      ) : null}
      <path
        d="M40.5 19.5H26.5C21.6 19.5 21.6 29.2 27.6 29.2H36.4C42.4 29.2 42.4 39.2 36.2 39.2H23"
        stroke="#FFFFFF"
        strokeWidth="4.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="40.5" cy="19.5" r="3" fill="#2FE29B" />
      <circle
        cx="23"
        cy="39.2"
        r="3"
        fill="#091B26"
        stroke="#2FE29B"
        strokeWidth="2"
      />
    </svg>
  );
}

export function SthalSyncHorizontalLogo({
  subtitle = 'Smart Parking for Nagpur',
  lightText = true,
  compact = false,
}: {
  subtitle?: string;
  lightText?: boolean;
  compact?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <SthalSyncBrandMark size={compact ? 32 : 40} variant="desktop" />
      <span className="flex flex-col leading-none">
        <span
          className={`font-title font-bold tracking-tight ${
            compact ? 'text-[18px]' : 'text-[22px]'
          } ${lightText ? 'text-white' : 'text-on-surface'}`}
        >
          Sthal
          <span className={lightText ? 'text-[#2FE29B]' : 'text-primary'}>
            Sync
          </span>
        </span>
        {subtitle ? (
          <span
            className={`font-body text-[11px] tracking-wide mt-0.5 ${
              lightText ? 'text-[#8FA89F]' : 'text-on-surface-variant'
            }`}
          >
            {subtitle}
          </span>
        ) : null}
      </span>
    </span>
  );
}
