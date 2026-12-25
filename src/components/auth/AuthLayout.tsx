import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { SthalSyncBrandMark } from '@/assets/SthalSyncBrandMark';
import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import {
  HeritageAmbientBackground,
  type HeritagePreset,
} from '@/components/HeritageAmbientBackground';
import { MaterialIcon } from '@/components/MaterialIcon';
import { ThemeModeSelector } from '@/components/ThemeModeSelector';
import { useMediaQuery } from '@/hooks/useMediaQuery';

interface AuthLayoutProps {
  variant: 'cinematic' | 'gateway';
  heritagePreset?: HeritagePreset;
  gatewayTag: string;
  mobileTitle: string;
  mobileSubtitle: string;
  mobileHeaderExtra?: ReactNode;
  children: ReactNode;
}

const FEATURE_HIGHLIGHTS = [
  {
    icon: 'local_parking',
    title: 'Discover parking intelligently.',
    subtitle: 'Locate verified civic lots across Sitabuldi, Dharampeth, and MIHAN.',
    badgeClass:
      'bg-[#006C4F]/12 dark:bg-brand-emerald/15 border border-[#006C4F]/25 dark:border-brand-emerald/35 text-[#006C4F] dark:text-brand-emerald',
  },
  {
    icon: 'explore',
    title: 'Find your next parking destination.',
    subtitle: 'Compare zone capacity, hours, and landmark proximity before you depart.',
    badgeClass:
      'bg-[#1F6FB8]/12 dark:bg-brand-blue/15 border border-[#1F6FB8]/25 dark:border-brand-blue/35 text-[#1F6FB8] dark:text-brand-blue',
  },
  {
    icon: 'alt_route',
    title: 'Navigate the city seamlessly.',
    subtitle: 'Move from arrival gate to active permit without friction.',
    badgeClass:
      'bg-[#6D46B2]/12 dark:bg-brand-violet/15 border border-[#6D46B2]/25 dark:border-brand-violet/35 text-[#6D46B2] dark:text-brand-violet',
  },
];

export function AuthLayout({
  variant,
  heritagePreset,
  gatewayTag,
  mobileTitle,
  mobileSubtitle,
  mobileHeaderExtra,
  children,
}: AuthLayoutProps) {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const resolvedPreset: HeritagePreset =
    heritagePreset ?? (variant === 'cinematic' ? 'auth-register' : 'auth-login');

  if (variant === 'cinematic') {
    if (isDesktop) {
      return (
        <div className="relative min-h-screen w-full overflow-x-hidden flex flex-col justify-between bg-aurora-bg text-aurora-text font-aurora-body">
          <HeritageAmbientBackground preset={resolvedPreset} />
          <AuroraBackdrop intensity="balanced" className="opacity-50" />

          {/* Top Floating Aurora Glass Chrome */}
          <header className="relative z-10 w-full max-w-7xl mx-auto px-6 pt-4">
            <div className="aurora-pill-chrome rounded-full border border-aurora-border px-5 py-2 flex items-center justify-between gap-4 shadow-sm">
              <Link
                to="/"
                className="flex items-center gap-3 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-border"
              >
                <div className="w-9 h-9 rounded-full bg-[#006C4F] dark:bg-brand-emerald/20 dark:border dark:border-brand-emerald/40 text-white dark:text-brand-emerald flex items-center justify-center shrink-0">
                  <SthalSyncBrandMark size={20} variant="desktop" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-aurora-display font-bold text-[17px] text-aurora-text tracking-tight">
                    SthalSync
                  </span>
                  <span className="font-aurora-mono text-[11px] text-aurora-muted tracking-wider uppercase">
                    Urban Mobility
                  </span>
                </div>
              </Link>

              <div className="flex items-center gap-3">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-aurora-card/85 border border-aurora-border">
                  <span className="w-2 h-2 rounded-full bg-[#006C4F] dark:bg-brand-emerald" />
                  <span className="font-aurora-mono text-[11px] text-[#006C4F] dark:text-brand-emerald tracking-wider">
                    {gatewayTag}
                  </span>
                </div>

                <ThemeModeSelector variant="pill" />
              </div>
            </div>
          </header>

          {/* Main 54/46 Split Editorial + Glass Card */}
          <main className="relative z-10 w-full max-w-7xl mx-auto flex-1 flex items-center px-6 py-4 xl:py-6 gap-8 xl:gap-10">
            {/* Left Editorial Branding Column (50%) */}
            <section
              aria-label="SthalSync urban mobility introduction"
              className="w-[48%] xl:w-[50%] flex flex-col justify-center gap-5 pr-2"
            >
              <div className="flex flex-col gap-3.5">
                <span className="font-aurora-mono text-[11px] text-[#006C4F] dark:text-brand-emerald tracking-[0.16em] uppercase">
                  ENTER THE CITY. OWN YOUR JOURNEY.
                </span>
                <h1 className="font-aurora-display font-bold text-[44px] leading-[1.08] tracking-[-0.025em] text-aurora-text">
                  The City Is Yours to Explore.
                </h1>
                <p className="font-aurora-body text-[15px] leading-[23px] text-aurora-muted max-w-lg">
                  Join Nagpur&apos;s connected urban parking network. Save favourite civic
                  zones, plan clear arrival routes, and keep your vehicle permits ready in
                  one place.
                </p>
              </div>

              <ul className="flex flex-col gap-3.5 pt-4 border-t border-aurora-border/80 max-w-lg">
                {FEATURE_HIGHLIGHTS.map(({ icon, title, subtitle, badgeClass }) => (
                  <li key={icon} className="flex items-start gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${badgeClass}`}
                    >
                      <MaterialIcon name={icon} size={18} />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-aurora-body font-semibold text-[14px] text-aurora-text">
                        {title}
                      </span>
                      <span className="font-aurora-body text-[12.5px] leading-[18px] text-aurora-muted">
                        {subtitle}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* Right Registration Glass Card Column (50%) */}
            <section
              aria-label="Account registration"
              className="w-[52%] xl:w-[50%] flex items-center justify-center"
            >
              <div className="w-full max-w-[530px] rounded-2xl aurora-glass-card border border-aurora-border p-5 xl:p-7 flex flex-col gap-3 xl:gap-4 animate-surface-enter">
                {children}
              </div>
            </section>
          </main>

          {/* Bottom Floating Telemetry Footer Pill */}
          <footer className="relative z-10 w-full max-w-7xl mx-auto px-6 pb-4">
            <div className="aurora-pill-chrome rounded-full border border-aurora-border px-5 py-2 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="font-aurora-mono text-[11px] text-aurora-muted tabular-nums whitespace-nowrap">
                  21.1458° N · 79.0882° E | NAGPUR, MAHARASHTRA
                </span>
              </div>
              <span className="font-aurora-mono text-[11px] text-[#006C4F] dark:text-brand-emerald whitespace-nowrap">
                STHALSYNC URBAN MOBILITY NETWORK
              </span>
            </div>
          </footer>
        </div>
      );
    }

    // Mobile Cinematic Layout (< 1024px)
    return (
      <div className="relative h-[100dvh] w-full flex flex-col overflow-hidden bg-aurora-bg text-aurora-text font-aurora-body">
        <HeritageAmbientBackground preset={resolvedPreset} />
        <AuroraBackdrop intensity="balanced" className="opacity-50" />

        <div className="relative z-10 flex-1 flex flex-col min-h-0">
          <header className="px-4 pt-4 pb-3 shrink-0 flex flex-col gap-3">
            <div className="aurora-pill-chrome rounded-full border border-aurora-border px-3.5 py-2 flex items-center justify-between gap-2 shadow-sm">
              <Link to="/" className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#006C4F] dark:bg-brand-emerald/20 dark:border dark:border-brand-emerald/40 text-white dark:text-brand-emerald flex items-center justify-center shrink-0">
                  <SthalSyncBrandMark size={17} variant="mobile" />
                </div>
                <div className="min-w-0">
                  <span className="font-aurora-display font-bold text-[15px] text-aurora-text block leading-none truncate">
                    SthalSync
                  </span>
                  <span className="font-aurora-mono text-[10px] text-[#006C4F] dark:text-brand-emerald">
                    URBAN MOBILITY
                  </span>
                </div>
              </Link>

              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-aurora-mono text-[10px] px-2.5 py-1 rounded-full bg-aurora-card/90 border border-aurora-border text-[#006C4F] dark:text-brand-emerald">
                  NAGPUR
                </span>
                <ThemeModeSelector variant="compact" />
              </div>
            </div>

            <div className="flex flex-col gap-0.5 px-1">
              <h1 className="font-aurora-display font-bold text-[24px] leading-[30px] text-aurora-text">
                {mobileTitle}
              </h1>
              <p className="font-aurora-body text-[13px] leading-[18px] text-aurora-muted">
                {mobileSubtitle}
              </p>
            </div>

            {mobileHeaderExtra}
          </header>

          <main className="flex-1 min-h-0 overflow-y-auto px-4 pb-6">
            <div className="rounded-2xl aurora-glass-card border border-aurora-border p-5 flex flex-col gap-4">
              {children}
            </div>
          </main>
        </div>
      </div>
    );
  }

  // Gateway Layout (/login, /forgot-password, and /verify-account)
  if (isDesktop) {
    return (
      <div className="relative min-h-screen w-full flex flex-col justify-between bg-aurora-bg text-aurora-text font-aurora-body overflow-x-hidden">
        <HeritageAmbientBackground preset={resolvedPreset} />
        <AuroraBackdrop intensity="balanced" className="opacity-50" />

        <header className="relative z-10 w-full max-w-6xl mx-auto px-6 pt-5">
          <div className="aurora-pill-chrome rounded-full border border-aurora-border px-5 py-2.5 flex items-center justify-between gap-4 shadow-sm">
            <Link
              to="/"
              className="flex items-center gap-3 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-border"
            >
              <div className="w-9 h-9 rounded-full bg-[#006C4F] dark:bg-brand-emerald/20 dark:border dark:border-brand-emerald/40 text-white dark:text-brand-emerald flex items-center justify-center shrink-0">
                <SthalSyncBrandMark size={20} variant="desktop" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-aurora-display font-bold text-[17px] text-aurora-text tracking-tight">
                  SthalSync
                </span>
                <span className="font-aurora-mono text-[11px] text-aurora-muted tracking-wider uppercase">
                  Urban Mobility
                </span>
              </div>
            </Link>

            <div className="flex items-center gap-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-aurora-card/85 border border-aurora-border">
                <span className="w-2 h-2 rounded-full bg-[#006C4F] dark:bg-brand-emerald" />
                <span className="font-aurora-mono text-[11px] text-[#006C4F] dark:text-brand-emerald tracking-wider">
                  {gatewayTag}
                </span>
              </div>

              <ThemeModeSelector variant="pill" />
            </div>
          </div>
        </header>

        <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-8">
          <div className="w-full max-w-[468px] rounded-2xl aurora-glass-card border border-aurora-border p-8 flex flex-col gap-5 animate-surface-enter">
            {children}
          </div>
        </main>

        <footer className="relative z-10 w-full max-w-6xl mx-auto px-6 pb-5">
          <div className="aurora-pill-chrome rounded-full border border-aurora-border px-5 py-2 flex items-center justify-between gap-4">
            <span className="font-aurora-mono text-[11px] text-aurora-muted tabular-nums whitespace-nowrap">
              21.1458° N · 79.0882° E | NAGPUR, MAHARASHTRA
            </span>
            <span className="font-aurora-mono text-[11px] text-[#006C4F] dark:text-brand-emerald whitespace-nowrap">
              ● NAGPUR TRAFFIC TELEMETRY
            </span>
          </div>
        </footer>
      </div>
    );
  }

  // Mobile Gateway Layout (< 1024px)
  return (
    <div className="relative h-[100dvh] w-full flex flex-col overflow-hidden bg-aurora-bg text-aurora-text font-aurora-body">
      <HeritageAmbientBackground preset={resolvedPreset} />
      <AuroraBackdrop intensity="balanced" className="opacity-50" />

      <header className="relative z-10 px-4 pt-4 pb-2 shrink-0 flex flex-col gap-3">
        <div className="aurora-pill-chrome rounded-full border border-aurora-border px-3.5 py-2 flex items-center justify-between gap-2 shadow-sm">
          <Link to="/" className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#006C4F] dark:bg-brand-emerald/20 dark:border dark:border-brand-emerald/40 text-white dark:text-brand-emerald flex items-center justify-center shrink-0">
              <SthalSyncBrandMark size={17} variant="mobile" />
            </div>
            <div className="min-w-0">
              <span className="font-aurora-display font-bold text-[15px] text-aurora-text block leading-none truncate">
                SthalSync
              </span>
              <span className="font-aurora-mono text-[10px] text-[#006C4F] dark:text-brand-emerald">
                URBAN MOBILITY
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-aurora-mono text-[10px] px-2.5 py-1 rounded-full bg-aurora-card/90 border border-aurora-border text-[#006C4F] dark:text-brand-emerald">
              NAGPUR
            </span>
            <ThemeModeSelector variant="compact" />
          </div>
        </div>

        <div className="flex flex-col gap-0.5 px-1">
          <h1 className="font-aurora-display font-bold text-[24px] leading-[30px] text-aurora-text">
            {mobileTitle}
          </h1>
          <p className="font-aurora-body text-[13px] leading-[18px] text-aurora-muted">
            {mobileSubtitle}
          </p>
        </div>

        {mobileHeaderExtra}
      </header>

      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto px-4 pb-6 pt-2">
        <div className="rounded-2xl aurora-glass-card border border-aurora-border p-5 flex flex-col gap-4">
          {children}
        </div>
      </main>
    </div>
  );
}
