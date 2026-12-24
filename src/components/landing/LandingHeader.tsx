import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, MonitorCog, Moon, Sun, X } from 'lucide-react';
import { SthalSyncBrandMark } from '@/assets/SthalSyncBrandMark';
import { useTheme } from '@/context/ThemeContext';
import type { ThemeMode } from '@/types/theme';
import { cn } from '@/utils/cn';

interface LandingHeaderProps {
  activeSection: string;
  onNavigateSection: (sectionId: string) => void;
  onMobileMenuOpenChange?: (open: boolean) => void;
}

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'why-sthalsync', label: 'Why SthalSync' },
  { id: 'contact', label: 'Contact' },
];

const THEME_OPTIONS: Array<{
  mode: ThemeMode;
  label: string;
  Icon: typeof Sun;
}> = [
  { mode: 'light', label: 'Light', Icon: Sun },
  { mode: 'dark', label: 'Dark', Icon: Moon },
  { mode: 'system', label: 'System', Icon: MonitorCog },
];

export function LandingHeader({
  activeSection,
  onNavigateSection,
  onMobileMenuOpenChange,
}: LandingHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { theme, setTheme } = useTheme();

  const updateMenuOpen = (next: boolean) => {
    setMobileMenuOpen(next);
    onMobileMenuOpenChange?.(next);
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        updateMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const handleLinkClick = (sectionId: string) => {
    updateMenuOpen(false);
    onNavigateSection(sectionId);
  };

  const cycleTheme = () => {
    const order: ThemeMode[] = ['light', 'dark', 'system'];
    const idx = order.indexOf(theme);
    const next = order[(idx + 1) % order.length];
    setTheme(next);
  };

  const CurrentThemeIcon =
    theme === 'light' ? Sun : theme === 'dark' ? Moon : MonitorCog;

  return (
    <>
      {mobileMenuOpen ? (
        <button
          type="button"
          aria-label="Close navigation menu backdrop"
          onClick={() => updateMenuOpen(false)}
          className="lg:hidden fixed inset-0 z-40 bg-black/25 dark:bg-black/45 backdrop-blur-[2px] transition-opacity"
        />
      ) : null}

      <header className="fixed top-3 sm:top-4 inset-x-0 z-50 flex flex-col items-center px-3 sm:px-4 pointer-events-none">
        {/* Desktop Floating Glass Navigation Capsule (lg+) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:inline-flex pointer-events-auto items-center gap-2 xl:gap-3.5 px-3 xl:px-4 py-2 rounded-full bg-[#FBFDFC]/85 dark:bg-[#101B27]/80 backdrop-blur-xl border border-[#C7D9CE] dark:border-[#26384B] shadow-[0_8px_28px_-6px_rgba(23,43,33,0.12)] dark:shadow-[0_14px_34px_-8px_rgba(0,0,0,0.55)] max-w-full"
        >
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('home');
            }}
            className="flex items-center gap-2 pr-2.5 xl:pr-3.5 border-r border-[#C7D9CE] dark:border-[#26384B] shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10B981] rounded-full"
          >
            <SthalSyncBrandMark size={28} variant="desktop" />
            <span className="flex flex-col">
              <span className="font-aurora-display font-bold text-[15px] text-[#172B21] dark:text-[#F4F8FC] leading-none tracking-tight">
                SthalSync
              </span>
              <span className="hidden xl:block font-aurora-body font-medium text-[11px] text-[#4D5E53] dark:text-[#AAB8C8] leading-tight mt-0.5 whitespace-nowrap">
                Urban Parking · Nagpur
              </span>
            </span>
          </a>

          <div className="flex items-center gap-0.5 xl:gap-1 shrink-0">
            {NAV_LINKS.map((item) => {
              const active = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item.id);
                  }}
                  className={cn(
                    'px-2.5 xl:px-3 py-1.5 rounded-full font-aurora-body text-[13px] xl:text-[14px] font-semibold whitespace-nowrap transition-colors duration-150',
                    active
                      ? 'bg-brand-emerald/20 border border-[#006C4F]/30 dark:border-brand-emerald/40 text-[#006C4F] dark:text-[#10D6A0]'
                      : 'border border-transparent text-[#4D5E53] dark:text-[#AAB8C8] hover:text-[#172B21] dark:hover:text-[#F4F8FC]'
                  )}
                >
                  {item.label}
                </a>
              );
            })}
          </div>

          {/* Light / Dark / System Theme Selector */}
          <div
            className="flex items-center gap-1 pl-2 xl:pl-3 border-l border-[#C7D9CE] dark:border-[#26384B] shrink-0"
            role="group"
            aria-label="Theme selector"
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
                    'w-8 h-8 rounded-full flex items-center justify-center transition-colors duration-150',
                    selected
                      ? 'bg-brand-emerald/20 border border-[#006C4F]/35 dark:border-brand-emerald/45 text-[#006C4F] dark:text-[#10D6A0]'
                      : 'border border-transparent text-[#4D5E53] dark:text-[#AAB8C8] hover:text-[#172B21] dark:hover:text-[#F4F8FC]'
                  )}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          {/* Auth Actions */}
          <div className="flex items-center gap-1.5 pl-2 xl:pl-3 border-l border-[#C7D9CE] dark:border-[#26384B] shrink-0">
            <Link
              to="/login"
              className="px-3 py-1.5 rounded-full font-aurora-body text-[13px] xl:text-[14px] font-semibold text-[#172B21] dark:text-[#F4F8FC] hover:text-[#006C4F] dark:hover:text-[#10D6A0] transition-colors whitespace-nowrap"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="px-3.5 xl:px-4 py-1.5 rounded-full bg-[#006C4F] dark:bg-[#10D6A0] text-white dark:text-[#002B1E] font-aurora-body text-[13px] xl:text-[14px] font-semibold hover:opacity-90 transition-opacity shadow-sm whitespace-nowrap"
            >
              Get Started
            </Link>
          </div>
        </nav>

        {/* Mobile & Tablet Compact Floating Glass Bar (< lg) */}
        <div className="lg:hidden pointer-events-auto w-full max-w-xl">
          <nav
            aria-label="Mobile Navigation"
            className="w-full flex items-center justify-between px-3.5 py-2 rounded-full bg-[#FBFDFC]/90 dark:bg-[#101B27]/85 backdrop-blur-xl border border-[#C7D9CE] dark:border-[#26384B] shadow-[0_8px_24px_-6px_rgba(23,43,33,0.12)] dark:shadow-[0_12px_28px_-8px_rgba(0,0,0,0.55)]"
          >
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick('home');
              }}
              className="flex items-center gap-2 min-w-0"
            >
              <SthalSyncBrandMark size={28} variant="mobile" />
              <span className="font-aurora-display font-bold text-[16px] text-[#172B21] dark:text-[#F4F8FC] truncate">
                SthalSync
              </span>
            </a>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={cycleTheme}
                aria-label={`Theme mode: ${theme}. Tap to switch.`}
                title={`Theme: ${theme}`}
                className="w-10 h-10 rounded-full bg-[#EDF6F0] dark:bg-[#142230]/90 border border-[#C7D9CE] dark:border-[#26384B] flex items-center justify-center text-[#172B21] dark:text-[#F4F8FC] transition-colors"
              >
                <CurrentThemeIcon className="w-[18px] h-[18px]" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => updateMenuOpen(!mobileMenuOpen)}
                aria-expanded={mobileMenuOpen}
                aria-controls="landing-mobile-menu"
                aria-label={
                  mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'
                }
                className={cn(
                  'w-10 h-10 rounded-full flex items-center justify-center transition-colors border',
                  mobileMenuOpen
                    ? 'bg-brand-emerald/20 border-[#006C4F]/40 dark:border-brand-emerald/50 text-[#006C4F] dark:text-[#10D6A0]'
                    : 'bg-brand-emerald/15 border-[#006C4F]/30 dark:border-brand-emerald/40 text-[#006C4F] dark:text-[#10D6A0]'
                )}
              >
                {mobileMenuOpen ? (
                  <X className="w-[18px] h-[18px]" aria-hidden="true" />
                ) : (
                  <Menu className="w-[18px] h-[18px]" aria-hidden="true" />
                )}
              </button>
            </div>
          </nav>

          {/* Open Glass Navigation Dropdown Menu */}
          {mobileMenuOpen ? (
            <div
              id="landing-mobile-menu"
              role="dialog"
              aria-label="Navigation Menu"
              className="mt-2.5 p-4 rounded-xl bg-[#FBFDFC]/95 dark:bg-[#101B27]/95 backdrop-blur-xl border border-[#C7D9CE] dark:border-[#26384B] shadow-2xl flex flex-col gap-4 animate-surface-enter"
            >
              <div className="flex flex-col gap-1">
                {NAV_LINKS.map((item) => {
                  const active = activeSection === item.id;
                  return (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        handleLinkClick(item.id);
                      }}
                      className={cn(
                        'min-h-[44px] px-3.5 py-2.5 rounded-lg flex items-center justify-between font-aurora-body text-[14px] font-semibold transition-colors',
                        active
                          ? 'bg-brand-emerald/20 border border-[#006C4F]/30 dark:border-brand-emerald/40 text-[#006C4F] dark:text-[#10D6A0]'
                          : 'border border-transparent text-[#172B21] dark:text-[#F4F8FC] hover:bg-[#EDF6F0] dark:hover:bg-[#142230]'
                      )}
                    >
                      <span>{item.label}</span>
                      {active ? (
                        <span
                          className="w-2 h-2 rounded-full bg-[#006C4F] dark:bg-[#10D6A0]"
                          aria-hidden="true"
                        />
                      ) : null}
                    </a>
                  );
                })}
              </div>

              {/* Theme Selector inside Mobile Menu */}
              <div className="pt-3 border-t border-[#C7D9CE] dark:border-[#26384B] flex items-center justify-between gap-2 flex-wrap">
                <span className="font-aurora-body text-[12px] font-medium text-[#4D5E53] dark:text-[#AAB8C8]">
                  Appearance
                </span>
                <div
                  className="inline-flex items-center gap-1 p-1 rounded-full bg-[#EDF6F0] dark:bg-[#142230] border border-[#C7D9CE] dark:border-[#26384B]"
                  role="group"
                  aria-label="Theme selector"
                >
                  {THEME_OPTIONS.map(({ mode, label }) => {
                    const selected = theme === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setTheme(mode)}
                        aria-pressed={selected}
                        className={cn(
                          'px-2.5 py-1 rounded-full font-aurora-body text-[12px] font-semibold transition-colors',
                          selected
                            ? 'bg-brand-emerald/20 border border-[#006C4F]/35 dark:border-brand-emerald/40 text-[#006C4F] dark:text-[#10D6A0]'
                            : 'border border-transparent text-[#4D5E53] dark:text-[#AAB8C8]'
                        )}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sign In / Get Started Buttons */}
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/login"
                  onClick={() => updateMenuOpen(false)}
                  className="min-h-[44px] inline-flex items-center justify-center rounded-full border border-[#C7D9CE] dark:border-[#26384B] bg-[#FBFDFC] dark:bg-[#142230] font-aurora-body text-[14px] font-semibold text-[#172B21] dark:text-[#F4F8FC]"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => updateMenuOpen(false)}
                  className="min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#006C4F] dark:bg-[#10D6A0] text-white dark:text-[#002B1E] font-aurora-body text-[14px] font-semibold"
                >
                  Get Started
                </Link>
              </div>
            </div>
          ) : null}
        </div>
      </header>
    </>
  );
}
