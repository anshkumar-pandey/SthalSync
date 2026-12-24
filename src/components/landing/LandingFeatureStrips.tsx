import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookmarkCheck,
  Building2,
  Car,
  CarFront,
  Leaf,
  Navigation,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { cn } from '@/utils/cn';

const FEATURE_CARDS = [
  {
    to: '/explore',
    tag: 'DISCOVER',
    title: 'Discover Parking',
    description: 'Find nearby parking locations and review relevant location information.',
    Icon: Car,
    cardClass:
      'from-[#FBFDFC]/95 to-brand-emerald/[0.06] dark:from-[#101B27]/95 dark:to-brand-emerald/[0.10] border-[#006C4F]/30 hover:border-[#006C4F] dark:border-brand-emerald/40 dark:hover:border-brand-emerald',
    iconClass:
      'bg-brand-emerald/15 border-[#006C4F]/30 dark:border-brand-emerald/40 text-[#006C4F] dark:text-[#10D6A0]',
    tagClass: 'text-[#006C4F] dark:text-[#10D6A0]',
    arrowClass:
      'border-[#006C4F]/35 dark:border-brand-emerald/40 text-[#006C4F] dark:text-[#10D6A0]',
  },
  {
    to: '/routes',
    tag: 'NAVIGATE',
    title: 'Navigate Easily',
    description: 'Understand routes and navigate towards selected destinations.',
    Icon: Navigation,
    cardClass:
      'from-[#FBFDFC]/95 to-brand-blue/[0.06] dark:from-[#101B27]/95 dark:to-brand-blue/[0.10] border-[#1F6FB8]/30 hover:border-[#1F6FB8] dark:border-brand-blue/40 dark:hover:border-brand-blue',
    iconClass:
      'bg-brand-blue/15 border-[#1F6FB8]/30 dark:border-brand-blue/40 text-[#1F6FB8] dark:text-[#35B8FF]',
    tagClass: 'text-[#1F6FB8] dark:text-[#35B8FF]',
    arrowClass:
      'border-[#1F6FB8]/35 dark:border-brand-blue/40 text-[#1F6FB8] dark:text-[#35B8FF]',
  },
  {
    to: '/saved',
    tag: 'SAVE',
    title: 'Manage & Save',
    description: 'Save favourite locations and access them easily.',
    Icon: BookmarkCheck,
    cardClass:
      'from-[#FBFDFC]/95 to-brand-violet/[0.06] dark:from-[#101B27]/95 dark:to-brand-violet/[0.10] border-[#6D46B2]/30 hover:border-[#6D46B2] dark:border-brand-violet/40 dark:hover:border-brand-violet',
    iconClass:
      'bg-brand-violet/15 border-[#6D46B2]/30 dark:border-brand-violet/40 text-[#6D46B2] dark:text-[#A66CFF]',
    tagClass: 'text-[#6D46B2] dark:text-[#ECDCFF]',
    arrowClass:
      'border-[#6D46B2]/35 dark:border-brand-violet/40 text-[#6D46B2] dark:text-[#A66CFF]',
  },
  {
    to: '/login',
    tag: 'ADMIN',
    title: 'Admin Operations',
    description: 'Manage parking resources and operational information.',
    Icon: SlidersHorizontal,
    cardClass:
      'from-[#FBFDFC]/95 to-brand-amber/[0.07] dark:from-[#101B27]/95 dark:to-brand-amber/[0.10] border-[#9A5F12]/30 hover:border-[#9A5F12] dark:border-brand-amber/40 dark:hover:border-brand-amber',
    iconClass:
      'bg-brand-amber/15 border-[#9A5F12]/30 dark:border-brand-amber/40 text-[#9A5F12] dark:text-[#FFBD59]',
    tagClass: 'text-[#9A5F12] dark:text-[#FFBD59]',
    arrowClass:
      'border-[#9A5F12]/35 dark:border-brand-amber/40 text-[#9A5F12] dark:text-[#FFBD59]',
  },
];

const PLATFORM_PILLARS = [
  {
    icon: Building2,
    title: 'Nagpur City',
    subtitle: 'City-focused implementation',
  },
  {
    icon: CarFront,
    title: 'Driver Centric',
    subtitle: 'Simple and reliable',
  },
  {
    icon: ShieldCheck,
    title: 'Authority Ready',
    subtitle: 'Built for municipal operations',
  },
  {
    icon: Leaf,
    title: 'Zero Paid APIs',
    subtitle: 'Open and free tooling',
  },
];

export function LandingFeatureStrips() {
  return (
    <section
      id="features"
      aria-label="SthalSync core capabilities and platform pillars"
      className="relative scroll-mt-20 lg:scroll-mt-24 py-12 lg:py-16"
    >
      {/* Seamless Chitnavis Wada Heritage Veranda Jali Pattern & Warm Nagpur Orange Glow */}
      <div
        className="pointer-events-none select-none absolute -inset-y-12 inset-x-0 -z-10 overflow-hidden"
        aria-hidden="true"
      >
        <div className="hidden sm:block absolute right-[18%] top-2 w-[26rem] h-[26rem] rounded-full bg-[#FF9F43]/15 dark:bg-brand-amber/[0.12] blur-3xl" />
        <div className="hidden lg:block absolute left-[10%] bottom-4 w-72 h-72 rounded-full bg-[#006C4F]/10 dark:bg-brand-emerald/[0.08] blur-3xl" />
        <svg
          className="w-full h-full opacity-[0.22] dark:opacity-[0.16] heritage-mask"
          viewBox="0 0 1200 440"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
        >
          <pattern id="chitnavis-lattice-pattern" width="120" height="120" patternUnits="userSpaceOnUse">
            {/* Outer diamond jali */}
            <path
              d="M60 6 L114 60 L60 114 L6 60 Z"
              className="stroke-[#9A5F12] dark:stroke-[#FFBD59]"
              strokeWidth="1.05"
            />
            {/* Cusped Chitnavis Wada heritage archway silhouette */}
            <path
              d="M24 106 V68 C24 44, 42 30, 60 22 C78 30, 96 44, 96 68 V106"
              className="stroke-[#B45309] dark:stroke-[#FFBD59]"
              strokeWidth="1.15"
            />
            {/* Inner courtyard lotus medallion */}
            <circle
              cx="60"
              cy="62"
              r="14"
              className="stroke-[#006C4F] dark:stroke-[#10D6A0]"
              strokeWidth="0.95"
            />
            <circle
              cx="60"
              cy="62"
              r="4"
              className="fill-[#9A5F12]/40 dark:fill-[#FFBD59]/40"
            />
          </pattern>
          <rect width="1200" height="440" fill="url(#chitnavis-lattice-pattern)" />
        </svg>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8">
        <div className="flex flex-col items-center text-center gap-2">
          <h2 className="font-aurora-display font-bold text-[28px] leading-[34px] sm:text-[40px] sm:leading-[48px] tracking-[-0.02em] text-[#172B21] dark:text-[#F4F8FC] text-balance">
            Everything You Need for Smarter Parking
          </h2>
          <p className="font-aurora-body text-[15px] leading-[22px] text-[#4D5E53] dark:text-[#AAB8C8] max-w-[60ch]">
            Four connected capabilities uniting urban discovery, route clarity, saved spots, and administrative operations.
          </p>
        </div>

        {/* 4 Multicolour Aurora Glass Feature Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6 items-stretch">
          {FEATURE_CARDS.map(
            ({ to, tag, title, description, Icon, cardClass, iconClass, tagClass, arrowClass }) => (
              <Link
                key={title}
                to={to}
                className={cn(
                  'group h-full p-6 rounded-2xl bg-gradient-to-b backdrop-blur-xl border shadow-sm hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 transition-all duration-200 flex flex-col justify-between gap-6',
                  cardClass
                )}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={cn(
                      'w-11 h-11 rounded-md border flex items-center justify-center',
                      iconClass
                    )}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className={cn('font-aurora-mono text-[12px] font-medium', tagClass)}>
                    {tag}
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <h3 className="font-aurora-display font-semibold text-[20px] leading-[28px] text-[#172B21] dark:text-[#F4F8FC]">
                    {title}
                  </h3>
                  <p className="font-aurora-body text-[14.5px] leading-[22px] text-[#4D5E53] dark:text-[#AAB8C8]">
                    {description}
                  </p>
                </div>

                <div className="flex justify-end">
                  <span
                    className={cn(
                      'w-9 h-9 rounded-full border flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0',
                      arrowClass
                    )}
                  >
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            )
          )}
        </div>

        {/* Bottom Operational Pillars Strip */}
        <div className="rounded-2xl border border-[#C7D9CE] dark:border-[#26384B] bg-[#FBFDFC]/85 dark:bg-[#101B27]/80 backdrop-blur-xl shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-[#C7D9CE]/80 dark:divide-[#26384B]">
          {PLATFORM_PILLARS.map(({ icon: Icon, title, subtitle }) => (
            <div key={title} className="px-6 py-4 flex items-center gap-3.5">
              <div className="w-10 h-10 shrink-0 rounded-md border border-[#006C4F]/25 dark:border-brand-emerald/35 bg-brand-emerald/15 text-[#006C4F] dark:text-[#10D6A0] flex items-center justify-center">
                <Icon className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="font-aurora-display font-semibold text-[15px] text-[#172B21] dark:text-[#F4F8FC] leading-tight">
                  {title}
                </h3>
                <p className="font-aurora-body text-[12.5px] text-[#4D5E53] dark:text-[#AAB8C8] mt-0.5 leading-snug">
                  {subtitle}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
