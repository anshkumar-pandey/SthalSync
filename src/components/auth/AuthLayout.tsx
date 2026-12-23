import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import cityAerialDayPortrait from '@/assets/city_aerial_day_portrait.jpg';
import cityAerialDayWide from '@/assets/city_aerial_day_wide.jpg';
import cityAerialNightPortrait from '@/assets/city_aerial_night_portrait.jpg';
import cityAerialNightWide from '@/assets/city_aerial_night_wide.jpg';
import { SthalSyncBrandMark } from '@/assets/SthalSyncBrandMark';
import { MaterialIcon } from '@/components/MaterialIcon';
import { useTheme } from '@/context/ThemeContext';
import { useMediaQuery } from '@/hooks/useMediaQuery';

interface AuthLayoutProps {
  variant: 'cinematic' | 'gateway';
  gatewayTag: string;
  mobileTitle: string;
  mobileSubtitle: string;
  mobileHeaderExtra?: ReactNode;
  children: ReactNode;
}

const FEATURE_HIGHLIGHTS = [
  { icon: 'explore', text: 'Discover parking intelligently.' },
  { icon: 'local_parking', text: 'Find your next parking destination.' },
  { icon: 'alt_route', text: 'Navigate the city seamlessly.' },
];

export function AuthLayout({
  variant,
  gatewayTag,
  mobileTitle,
  mobileSubtitle,
  mobileHeaderExtra,
  children,
}: AuthLayoutProps) {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const { isDark, toggleTheme } = useTheme();

  if (variant === 'cinematic') {
    const desktopBg = isDark ? cityAerialNightWide : cityAerialDayWide;
    const mobileBg = isDark ? cityAerialNightPortrait : cityAerialDayPortrait;
    const bgSrc = isDesktop ? desktopBg : mobileBg;
    const bgAlt = isDesktop
      ? isDark
        ? 'Aerial night view of illuminated city skyline, highway light trails, and urban parking plaza'
        : 'Morning aerial view of modern city skyline, structured avenues, and urban parking plaza'
      : isDark
        ? 'Vertical aerial night view of illuminated city avenues, traffic trails, and urban parking bays'
        : 'Morning vertical aerial view of modern city avenues and urban parking bays';

    if (isDesktop) {
      return (
        <div className="relative min-h-screen w-full overflow-x-hidden flex bg-surface text-on-surface">
          <img
            src={bgSrc}
            alt={bgAlt}
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
          />

          {/* Theme-calibrated atmospheric overlay matching Stitch Desktop Light & Dark */}
          {isDark ? (
            <>
              <div className="absolute inset-0 bg-gradient-to-r from-surface-container-lowest/90 via-surface/75 to-surface-container-lowest/90 pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest/90 via-transparent to-surface-container-lowest/70 pointer-events-none" />
            </>
          ) : (
            <>
              <div className="absolute inset-0 bg-gradient-to-r from-surface/95 via-surface/80 to-surface/90 pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-t from-surface/90 via-transparent to-surface/75 pointer-events-none" />
            </>
          )}

          <div className="relative z-10 flex w-full min-h-screen">
            {/* Left Editorial Branding Column (54%) */}
            <section
              aria-label="SthalSync urban mobility introduction"
              className="w-[54%] flex flex-col justify-between px-12 py-10"
            >
              <header className="flex items-center justify-between gap-4">
                <Link
                  to="/"
                  className="flex items-center gap-3 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <div className="w-10 h-10 rounded bg-primary dark:bg-primary-container dark:border dark:border-primary/40 text-on-primary dark:text-primary flex items-center justify-center shrink-0">
                    <SthalSyncBrandMark size={22} variant="desktop" />
                  </div>
                  <div>
                    <span className="font-headline text-headline-md text-on-surface tracking-tight block leading-none">
                      SthalSync
                    </span>
                    <span className="font-mono text-mono-sm text-primary tracking-wider">
                      URBAN MOBILITY
                    </span>
                  </div>
                </Link>

                <div className="flex items-center gap-2.5">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm bg-surface-container-lowest/90 border border-outline-variant dark:border-primary/25">
                    <span className="w-2 h-2 rounded-full bg-available dark:bg-primary" />
                    <span className="font-mono text-mono-sm text-on-surface">
                      {gatewayTag}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label={
                      isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'
                    }
                    aria-pressed={isDark}
                    className="w-9 h-9 rounded border border-outline-variant dark:border-primary/25 bg-surface-container-lowest/90 text-on-surface hover:border-primary flex items-center justify-center transition-colors duration-state-change"
                  >
                    <MaterialIcon
                      name={isDark ? 'light_mode' : 'dark_mode'}
                      size={18}
                    />
                  </button>
                </div>
              </header>

              <div className="max-w-xl flex flex-col gap-6 my-auto py-8">
                <div className="flex flex-col gap-4">
                  <span className="font-mono text-mono-sm text-primary tracking-widest">
                    ENTER THE CITY. OWN YOUR JOURNEY.
                  </span>
                  <h1 className="font-headline text-display-lg text-on-surface tracking-tight">
                    The City Is Yours to Explore.
                  </h1>
                  <p className="font-body text-body-md text-on-surface-variant dark:text-on-surface/90 max-w-md">
                    Discover smarter parking, navigate with confidence, and make every journey count.
                  </p>
                </div>

                <ul className="flex flex-col gap-3 pt-4 border-t border-outline-variant dark:border-primary/20 max-w-md">
                  {FEATURE_HIGHLIGHTS.map(({ icon, text }) => (
                    <li key={icon} className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-sm bg-primary dark:bg-primary-container/80 dark:border dark:border-primary/30 text-on-primary dark:text-primary flex items-center justify-center shrink-0">
                        <MaterialIcon name={icon} size={18} />
                      </div>
                      <span className="font-body text-body-md text-on-surface">
                        {text}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <footer className="flex items-center justify-between gap-4 text-on-surface-variant border-t border-outline-variant dark:border-primary/15 pt-4">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                    21.1458° N · 79.0882° E
                  </span>
                  <span className="text-outline-variant dark:text-primary/40">
                    |
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface-variant whitespace-nowrap">
                    NAGPUR, MAHARASHTRA
                  </span>
                </div>
                <span className="font-mono text-mono-sm text-on-surface-variant whitespace-nowrap">
                  NAGPUR TRAFFIC TELEMETRY
                </span>
              </footer>
            </section>

            {/* Right Registration Card Column (46%) */}
            <section
              aria-label="Account registration"
              className="w-[46%] flex items-center justify-center px-10 py-8"
            >
              <div className="w-full max-w-[490px] rounded-xl bg-surface-container-lowest/90 dark:bg-surface-container-lowest/85 backdrop-blur-md border border-outline-variant dark:border-primary/25 shadow-lg dark:shadow-2xl p-8 flex flex-col gap-4 animate-surface-enter">
                {children}
              </div>
            </section>
          </div>
        </div>
      );
    }

    // Mobile Cinematic Layout (< 1024px)
    return (
      <div className="relative h-[100dvh] w-full flex flex-col overflow-hidden bg-surface text-on-surface">
        <img
          src={bgSrc}
          alt={bgAlt}
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
        />

        <div
          className={
            isDark
              ? 'absolute inset-0 bg-gradient-to-b from-surface-container-lowest/80 via-surface/85 to-surface-container-lowest/95 pointer-events-none'
              : 'absolute inset-0 bg-gradient-to-b from-surface/90 via-surface/85 to-surface/95 pointer-events-none'
          }
        />

        <div className="relative z-10 flex-1 flex flex-col min-h-0">
          <header className="px-5 pt-5 pb-3 shrink-0 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <Link to="/" className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded bg-primary dark:bg-primary-container dark:border dark:border-primary/40 text-on-primary dark:text-primary flex items-center justify-center shrink-0">
                  <SthalSyncBrandMark size={18} variant="mobile" />
                </div>
                <div>
                  <span className="font-headline text-headline-md text-on-surface block leading-none">
                    SthalSync
                  </span>
                  <span className="font-mono text-mono-sm text-primary">
                    URBAN MOBILITY
                  </span>
                </div>
              </Link>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={
                    isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'
                  }
                  aria-pressed={isDark}
                  className="w-8 h-8 rounded border border-outline-variant dark:border-primary/25 bg-surface-container-lowest/90 text-on-surface flex items-center justify-center"
                >
                  <MaterialIcon
                    name={isDark ? 'light_mode' : 'dark_mode'}
                    size={16}
                  />
                </button>
                <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-surface-container-lowest/90 border border-outline-variant dark:border-primary/25 text-primary">
                  DEMO
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-headline-lg text-on-surface">
                {mobileTitle}
              </h1>
              <p className="font-body text-body-sm text-on-surface-variant dark:text-on-surface/85">
                {mobileSubtitle}
              </p>
            </div>

            {mobileHeaderExtra}
          </header>

          <main className="flex-1 min-h-0 overflow-y-auto px-4 pb-6">
            <div className="rounded-xl bg-surface-container-lowest/90 dark:bg-surface-container-lowest/85 backdrop-blur-md border border-outline-variant dark:border-primary/25 shadow-md p-5 flex flex-col gap-4">
              {children}
            </div>
          </main>
        </div>
      </div>
    );
  }

  // Gateway Layout (/login and /forgot-password)
  if (isDesktop) {
    return (
      <div className="min-h-screen w-full flex flex-col justify-between bg-surface text-on-surface overflow-x-hidden">
        <header className="w-full px-12 py-6 border-b border-outline-variant bg-sidebar flex items-center justify-between gap-4">
          <Link
            to="/"
            className="flex items-center gap-3 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <div className="w-10 h-10 rounded bg-primary text-on-primary flex items-center justify-center shrink-0">
              <SthalSyncBrandMark size={22} variant="desktop" />
            </div>
            <div>
              <span className="font-headline text-headline-md text-on-surface tracking-tight block leading-none">
                SthalSync
              </span>
              <span className="font-mono text-mono-sm text-primary tracking-wider">
                URBAN MOBILITY
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm bg-surface-container-lowest border border-outline-variant">
              <span className="w-2 h-2 rounded-full bg-available" />
              <span className="font-mono text-mono-sm text-on-surface">
                {gatewayTag}
              </span>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'
              }
              aria-pressed={isDark}
              className="w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary flex items-center justify-center transition-colors duration-state-change"
            >
              <MaterialIcon
                name={isDark ? 'light_mode' : 'dark_mode'}
                size={18}
              />
            </button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-10">
          <div className="w-full max-w-[460px] rounded-xl bg-surface-container-lowest border border-outline-variant shadow-lg p-8 flex flex-col gap-5 animate-surface-enter">
            {children}
          </div>
        </main>

        <footer className="w-full px-12 py-4 border-t border-outline-variant bg-surface-container-low flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums whitespace-nowrap">
              21.1458° N · 79.0882° E
            </span>
            <span className="text-outline-variant">|</span>
            <span className="font-mono text-mono-sm text-on-surface-variant whitespace-nowrap">
              NAGPUR, MAHARASHTRA
            </span>
          </div>
          <span className="font-mono text-mono-sm text-on-surface-variant whitespace-nowrap">
            NAGPUR TRAFFIC TELEMETRY
          </span>
        </footer>
      </div>
    );
  }

  // Mobile Gateway Layout (< 1024px)
  return (
    <div className="h-[100dvh] w-full flex flex-col overflow-hidden bg-surface text-on-surface">
      <header className="px-5 pt-5 pb-3 shrink-0 flex flex-col gap-3 border-b border-outline-variant bg-surface-container-low">
        <div className="flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-primary text-on-primary flex items-center justify-center shrink-0">
              <SthalSyncBrandMark size={18} variant="mobile" />
            </div>
            <div>
              <span className="font-headline text-headline-md text-on-surface block leading-none">
                SthalSync
              </span>
              <span className="font-mono text-mono-sm text-primary">
                URBAN MOBILITY
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'
              }
              aria-pressed={isDark}
              className="w-8 h-8 rounded border border-outline-variant bg-surface-container-lowest text-on-surface flex items-center justify-center"
            >
              <MaterialIcon
                name={isDark ? 'light_mode' : 'dark_mode'}
                size={16}
              />
            </button>
            <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-surface-container-lowest border border-outline-variant text-primary">
              DEMO
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg text-on-surface">
            {mobileTitle}
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            {mobileSubtitle}
          </p>
        </div>

        {mobileHeaderExtra}
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto px-4 py-5">
        <div className="rounded bg-surface-container-lowest border border-outline-variant shadow-md p-5 flex flex-col gap-4">
          {children}
        </div>
      </main>
    </div>
  );
}
