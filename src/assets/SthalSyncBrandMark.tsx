interface SthalSyncBrandMarkProps {
  size?: number;
  variant?: 'desktop' | 'mobile';
}

export function SthalSyncBrandMark({
  size = 22,
  variant = 'desktop',
}: SthalSyncBrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 4H10V6H6V10H4V4ZM14 4H20V10H18V6H14V4ZM4 14H6V18H10V20H4V14ZM18 14H20V20H14V18H18V14Z"
        fill="currentColor"
      />
      <rect
        x="9"
        y="9"
        width="6"
        height="6"
        rx="1"
        stroke="currentColor"
        strokeWidth="2"
      />
      {variant === 'desktop' ? (
        <circle cx="12" cy="12" r="1.5" fill="currentColor" />
      ) : null}
    </svg>
  );
}
