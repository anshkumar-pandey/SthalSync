import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Navigation, PlayCircle } from 'lucide-react';
import nagpurHeroNight from '@/assets/nagpur-hero-night.jpg';
import bgZeroMileSitabuldi from '@/assets/landing/bg_zero_mile_sitabuldi.jpg';

interface LandingHeroProps {
  onSeeHowItWorks: () => void;
}

export function LandingHero({ onSeeHowItWorks }: LandingHeroProps) {
  return (
    <section
      id="home"
      aria-label="SthalSync Nagpur urban parking hero"
      className="relative overflow-hidden scroll-mt-20 lg:scroll-mt-24 pt-24 sm:pt-28 lg:pt-32 pb-8 lg:pb-16"
    >
      {/* Seamless Environmental Zero Mile Stone (Four Horses) & Sitabuldi Fort Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute -top-8 left-0 right-0 lg:right-[26%] h-[460px] lg:h-[600px] -z-10 overflow-hidden heritage-radial"
      >
        <img
          src={bgZeroMileSitabuldi}
          alt=""
          decoding="async"
          className="w-full h-full object-cover object-[26%_34%] lg:object-[44%_40%] opacity-[0.34] brightness-[1.45] contrast-[1.14] saturate-[1.22] dark:opacity-[0.30] dark:brightness-[1.18] dark:contrast-[1.12] dark:saturate-[1.10]"
        />
        {/* Gentle localized scrim directly behind hero copy to guarantee crisp text legibility */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_24%_54%,rgba(245,250,247,0.72)_0%,rgba(245,250,247,0.28)_50%,transparent_78%)] dark:bg-[radial-gradient(ellipse_at_24%_54%,rgba(8,15,23,0.62)_0%,rgba(8,15,23,0.22)_50%,transparent_78%)]" />
      </div>

      {/* Preserved Original Desktop Deekshabhoomi Monument Scene on the Right-Hand Side */}
      <div
        aria-hidden="true"
        className="hidden lg:block pointer-events-none select-none absolute inset-y-0 right-0 left-[30%] overflow-hidden heritage-deeksha-desktop"
      >
        <img
          src={nagpurHeroNight}
          alt=""
          decoding="async"
          className="w-full h-full object-cover object-[70%_center] opacity-95 brightness-[1.22] contrast-[1.06] saturate-[1.08] dark:opacity-100 dark:brightness-100 dark:contrast-100 dark:saturate-100"
        />
        {/* Feathered Light & Dark edge transitions while keeping Deekshabhoomi bright on the right */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#F5FAF7]/80 via-[#F5FAF7]/25 to-transparent dark:from-[#080F17]/85 dark:via-[#080F17]/30 dark:to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#F5FAF7]/80 via-transparent to-[#F5FAF7]/55 dark:from-[#080F17]/85 dark:via-transparent dark:to-[#080F17]/55" />
      </div>

      {/* Subtle Desktop Emerald Aurora Wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_42%,rgba(16,214,160,0.10),transparent_60%)]"
      />

      {/* Main Content Container */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Typography & CTAs */}
        <div className="min-w-0 lg:col-span-6 flex flex-col items-start gap-5">
          <span
            role="status"
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FBFDFC]/90 dark:bg-[#101B27]/80 backdrop-blur-xl border border-[#C7D9CE] dark:border-[#26384B] shadow-sm"
          >
            <MapPin
              className="w-3.5 h-3.5 text-[#006C4F] dark:text-[#10D6A0]"
              aria-hidden="true"
            />
            <span className="font-aurora-body text-[12px] font-medium tracking-wide text-[#172B21] dark:text-[#F4F8FC]">
              Nagpur City · Maharashtra
            </span>
          </span>

          <h1 className="font-aurora-display font-bold text-[34px] leading-[1.14] sm:text-[50px] lg:text-[58px] lg:leading-[1.08] tracking-[-0.025em] text-[#172B21] dark:text-[#F4F8FC] text-balance">
            Find. Park. Move.
            <br />
            <span className="bg-gradient-to-r from-[#006C4F] via-[#1F6FB8] to-[#6D46B2] dark:from-[#10D6A0] dark:via-[#35B8FF] dark:to-[#A66CFF] bg-clip-text text-transparent">
              Smarter in Nagpur.
            </span>
          </h1>

          <p className="font-aurora-body text-[15px] sm:text-[17px] leading-[1.6] text-[#4D5E53] dark:text-[#AAB8C8] max-w-[500px] text-pretty">
            A unified urban parking discovery, route navigation, and operational management platform built for Nagpur&apos;s streets and civic zones.
          </p>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 w-full sm:w-auto pt-1">
            <Link
              to="/explore"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#006C4F] dark:bg-[#10D6A0] text-white dark:text-[#002B1E] font-aurora-body text-[14px] font-semibold shadow-sm hover:opacity-90 transition-opacity duration-150"
            >
              <Navigation className="w-4 h-4" aria-hidden="true" />
              <span>Explore Parking</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={onSeeHowItWorks}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#FBFDFC]/90 dark:bg-[#101B27]/80 backdrop-blur-xl border border-[#C7D9CE] dark:border-[#26384B] hover:border-[#006C4F] dark:hover:border-[#10D6A0] text-[#172B21] dark:text-[#F4F8FC] font-aurora-body text-[14px] font-semibold shadow-sm transition-colors duration-150"
            >
              <PlayCircle
                className="w-4 h-4 text-[#006C4F] dark:text-[#10D6A0]"
                aria-hidden="true"
              />
              <span>See How It Works</span>
            </button>
          </div>
        </div>

        {/* Desktop Right Companion: Compact Glass Preview Positioned Left of Deekshabhoomi Monument */}
        <div className="hidden lg:flex min-w-0 lg:col-span-6 justify-start pl-3 pt-4">
          <div
            aria-label="Illustrative SthalSync mobile route and parking preview"
            className="relative w-[240px] rounded-[24px] border border-[#006C4F]/30 dark:border-[#10D6A0]/35 bg-[#FBFDFC]/85 dark:bg-[#101B27]/85 backdrop-blur-xl p-3 shadow-[0_24px_60px_-12px_rgba(23,43,33,0.22)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.7)] -rotate-[5deg] transition-transform duration-300"
          >
            <div className="mx-auto w-12 h-1 rounded-full bg-[#172B21]/15 dark:bg-white/20 mb-2.5" />

            <div className="relative h-[264px] rounded-[16px] border border-[#C7D9CE] dark:border-[#26384B] bg-[#EDF6F0] dark:bg-[#0B1622] overflow-hidden flex flex-col justify-between p-3">
              <svg
                viewBox="0 0 220 260"
                className="absolute inset-0 w-full h-full opacity-85"
                fill="none"
                aria-hidden="true"
              >
                <g className="stroke-[#006C4F]/20 dark:stroke-[#10D6A0]/20" strokeWidth="1.2">
                  <path d="M0 42 H220 M0 98 H220 M0 154 H220 M0 210 H220" />
                  <path d="M36 0 V260 M92 0 V260 M148 0 V260 M192 0 V260" />
                  <path d="M10 230 L210 25" strokeOpacity="0.15" />
                </g>

                <path
                  d="M72 184 L84 136 L138 122 L152 74"
                  className="stroke-[#006C4F] dark:stroke-[#10D6A0]"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M72 184 L84 136 L138 122 L152 74"
                  className="stroke-[#D8EEFF] dark:stroke-[#D1FAE5] motion-safe:animate-[routeDash_1.8s_linear_infinite]"
                  strokeWidth="1.5"
                  strokeDasharray="6 6"
                  strokeLinecap="round"
                />

                <circle cx="72" cy="184" r="6" className="fill-[#006C4F] dark:fill-[#10D6A0]" />
                <circle
                  cx="72"
                  cy="184"
                  r="11"
                  className="stroke-[#006C4F]/45 dark:stroke-[#10D6A0]/45"
                  strokeWidth="1.5"
                />

                <path
                  d="M152 28 C140.4 28 131 37.2 131 48.6 C131 62 147.6 74.6 152 77.6 C156.4 74.6 173 62 173 48.6 C173 37.2 163.6 28 152 28 Z"
                  className="fill-[#006C4F] dark:fill-[#10D6A0]"
                />
                <circle cx="152" cy="48.5" r="11.5" className="fill-[#FBFDFC] dark:fill-[#081722]" />
                <text
                  x="152"
                  y="53"
                  textAnchor="middle"
                  className="fill-[#006C4F] dark:fill-[#10D6A0]"
                  fontSize="13"
                  fontWeight="800"
                >
                  P
                </text>
              </svg>

              <div className="relative z-10 flex justify-between items-center">
                <span className="font-aurora-mono text-[9.5px] tracking-wider px-2 py-0.5 rounded-full bg-[#FBFDFC]/90 dark:bg-[#101B27]/90 border border-[#C7D9CE] dark:border-[#26384B] text-[#006C4F] dark:text-[#10D6A0]">
                  ILLUSTRATIVE PREVIEW
                </span>
              </div>

              <div className="relative z-10 rounded-md border border-[#C7D9CE] dark:border-[#26384B] bg-[#FBFDFC]/95 dark:bg-[#101B27]/95 p-2.5 shadow-sm flex flex-col gap-1">
                <span className="font-aurora-mono text-[10px] text-[#1F6FB8] dark:text-[#35B8FF]">
                  CIVIL LINES · NAGPUR
                </span>
                <span className="font-aurora-display font-semibold text-[13px] text-[#172B21] dark:text-[#F4F8FC] leading-tight">
                  Civic Parking Hub
                </span>
                <span className="font-aurora-body text-[11px] text-[#4D5E53] dark:text-[#AAB8C8]">
                  Legal authority verified view
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Responsive Mobile Deekshabhoomi Atmospheric Band inside Hero Sequence (No borders, no card, seamless fade) */}
      <div
        aria-hidden="true"
        className="lg:hidden relative mt-6 h-52 sm:h-64 w-full overflow-hidden pointer-events-none select-none heritage-deeksha-mobile"
      >
        <img
          src={nagpurHeroNight}
          alt=""
          decoding="async"
          className="w-full h-full object-cover object-[72%_44%] opacity-95 brightness-[1.24] contrast-[1.04] saturate-[1.08] dark:opacity-100 dark:brightness-100 dark:contrast-100 dark:saturate-100"
        />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,#F5FAF7_0%,rgba(245,250,247,0.52)_22%,rgba(245,250,247,0.08)_46%,rgba(245,250,247,0.08)_74%,#F5FAF7_100%)] dark:bg-[linear-gradient(to_bottom,#080F17_0%,rgba(8,15,23,0.45)_20%,transparent_44%,transparent_76%,#080F17_100%)]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#F5FAF7]/60 via-transparent to-[#F5FAF7]/20 dark:from-[#080F17]/65 dark:via-transparent dark:to-[#080F17]/20" />
      </div>
    </section>
  );
}
