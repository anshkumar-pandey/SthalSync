import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Building2,
  Compass,
  FileCheck2,
  Flag,
  Mail,
  Map as MapIcon,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import bgAmbazariKasturchand from '@/assets/landing/bg_ambazari_kasturchand.jpg';
import bgFutalaLake from '@/assets/landing/bg_futala_lake.jpg';
import bgPenchDragonRegional from '@/assets/landing/bg_pench_dragon_regional.jpg';
import nagpurHeroMapDark from '@/assets/landing/nagpur_hero_map_dark.jpg';
import nagpurHeroMapLight from '@/assets/landing/nagpur_hero_map_light.jpg';
import { SthalSyncHorizontalLogo } from '@/assets/SthalSyncBrandMark';
import { useTheme } from '@/context/ThemeContext';
import { cn } from '@/utils/cn';

const HOW_IT_WORKS_STEPS = [
  {
    step: 'STEP 01',
    shortStep: '01',
    title: 'Discover',
    body: 'Explore parking locations in Nagpur across key commercial and civic zones.',
    Icon: Compass,
    pillClass:
      'bg-brand-emerald/15 border-[#006C4F]/30 dark:border-brand-emerald/40 text-[#006C4F] dark:text-[#10D6A0]',
    iconClass: 'text-[#006C4F] dark:text-[#10D6A0]',
  },
  {
    step: 'STEP 02',
    shortStep: '02',
    title: 'Review',
    body: 'Understand available location information, access notes, and saved preferences.',
    Icon: FileCheck2,
    pillClass:
      'bg-brand-blue/15 border-[#1F6FB8]/30 dark:border-brand-blue/40 text-[#1F6FB8] dark:text-[#35B8FF]',
    iconClass: 'text-[#1F6FB8] dark:text-[#35B8FF]',
  },
  {
    step: 'STEP 03',
    shortStep: '03',
    title: 'Navigate',
    body: 'Proceed towards your selected destination with integrated route guidance.',
    Icon: Compass,
    pillClass:
      'bg-brand-violet/15 border-[#6D46B2]/30 dark:border-brand-violet/40 text-[#6D46B2] dark:text-[#ECDCFF]',
    iconClass: 'text-[#6D46B2] dark:text-[#A66CFF]',
  },
];

const WHY_ROWS = [
  {
    Icon: Building2,
    text: 'Nagpur-focused urban parking discovery',
    iconClass: 'text-[#006C4F] dark:text-[#10D6A0]',
  },
  {
    Icon: MapIcon,
    text: 'Convenient location exploration & integrated navigation',
    iconClass: 'text-[#1F6FB8] dark:text-[#35B8FF]',
  },
  {
    Icon: Bookmark,
    text: 'Saved parking locations for frequent trips',
    iconClass: 'text-[#6D46B2] dark:text-[#A66CFF]',
  },
  {
    Icon: ShieldCheck,
    text: 'Dedicated administrative experience for operational records',
    iconClass: 'text-[#9A5F12] dark:text-[#FFBD59]',
  },
];

export function LandingExtendedSections() {
  const { isDark } = useTheme();
  const hubMapSrc = isDark ? nagpurHeroMapDark : nagpurHeroMapLight;

  return (
    <>
      {/* How It Works — Seamless Futala Lake Environmental Backdrop */}
      <section
        id="how-it-works"
        aria-label="How SthalSync works"
        className="relative overflow-hidden scroll-mt-20 lg:scroll-mt-24 py-12 lg:py-20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 -z-10 overflow-hidden heritage-mask"
        >
          <img
            src={bgFutalaLake}
            alt=""
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover object-[58%_58%] opacity-[0.34] brightness-[1.20] contrast-[1.12] saturate-[1.26] dark:opacity-[0.28] dark:brightness-[1.10] dark:contrast-[1.08] dark:saturate-[1.15]"
          />
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,#F5FAF7_0%,rgba(245,250,247,0.42)_18%,rgba(245,250,247,0.16)_52%,rgba(245,250,247,0.38)_84%,#F5FAF7_100%)] dark:bg-[linear-gradient(to_bottom,#080F17_0%,rgba(8,15,23,0.32)_18%,transparent_52%,rgba(8,15,23,0.32)_84%,#080F17_100%)]" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8 lg:gap-10">
          <div className="flex flex-col items-center text-center gap-2">
            <h2 className="font-aurora-display font-bold text-[28px] leading-[34px] sm:text-[40px] sm:leading-[48px] tracking-[-0.02em] text-[#172B21] dark:text-[#F4F8FC]">
              How It Works
            </h2>
            <p className="font-aurora-body text-[15px] leading-[22px] text-[#4D5E53] dark:text-[#AAB8C8] max-w-[60ch]">
              Three clear steps from searching a neighbourhood in Nagpur to arriving at your destination.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6 items-stretch">
            {HOW_IT_WORKS_STEPS.map(({ step, title, body, Icon, pillClass, iconClass }, index) => (
              <article
                key={step}
                className="h-full p-6 rounded-2xl bg-[#FBFDFC]/90 dark:bg-[#101B27]/80 backdrop-blur-xl border border-[#C7D9CE] dark:border-[#26384B] shadow-sm flex flex-col gap-4"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      'px-3 py-1 rounded-full border font-aurora-mono text-[12px] font-medium',
                      pillClass
                    )}
                  >
                    {step}
                  </span>
                  {index === 2 ? (
                    <Compass className={cn('w-5 h-5', iconClass)} aria-hidden="true" />
                  ) : (
                    <Icon className={cn('w-5 h-5', iconClass)} aria-hidden="true" />
                  )}
                </div>
                <h3 className="font-aurora-display font-semibold text-[20px] leading-[28px] text-[#172B21] dark:text-[#F4F8FC]">
                  {title}
                </h3>
                <p className="font-aurora-body text-[15px] leading-[22px] text-[#4D5E53] dark:text-[#AAB8C8]">
                  {body}
                </p>
              </article>
            ))}
          </div>

          <div className="rounded-2xl border border-[#006C4F]/25 dark:border-brand-emerald/30 bg-[#FBFDFC]/90 dark:bg-[#101B27]/80 backdrop-blur-xl px-5 py-4 flex items-start gap-3 shadow-sm">
            <ShieldAlert
              className="w-5 h-5 text-[#006C4F] dark:text-[#10D6A0] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="font-aurora-body text-[13.5px] leading-relaxed text-[#4D5E53] dark:text-[#AAB8C8]">
              <strong className="text-[#172B21] dark:text-[#F4F8FC]">
                Telemetry Integrity Rule:
              </strong>{' '}
              Availability depends on verified and sufficiently fresh backend observations. Locations lacking recent verified updates display as{' '}
              <code className="font-aurora-mono text-[#006C4F] dark:text-[#10D6A0]">
                UNKNOWN
              </code>{' '}
              rather than assuming open bays.
            </p>
          </div>
        </div>
      </section>

      {/* Why SthalSync — Seamless Ambazari Lake & Kasturchand Park Backdrop */}
      <section
        id="why-sthalsync"
        aria-label="Why SthalSync"
        className="relative overflow-hidden scroll-mt-20 lg:scroll-mt-24 py-12 lg:py-20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 -z-10 overflow-hidden heritage-mask"
        >
          <img
            src={bgAmbazariKasturchand}
            alt=""
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover object-[50%_50%] opacity-[0.38] brightness-[1.02] contrast-[1.24] saturate-[1.28] dark:opacity-[0.28] dark:brightness-[1.12] dark:contrast-[1.14] dark:saturate-[1.16]"
          />
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,#F5FAF7_0%,rgba(245,250,247,0.34)_18%,rgba(245,250,247,0.14)_52%,rgba(245,250,247,0.34)_84%,#F5FAF7_100%)] dark:bg-[linear-gradient(to_bottom,#080F17_0%,rgba(8,15,23,0.30)_18%,transparent_52%,rgba(8,15,23,0.30)_84%,#080F17_100%)]" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Stylized Product Urban Map Illustration */}
          <div className="lg:col-span-6 p-4 rounded-2xl bg-[#FBFDFC]/90 dark:bg-[#101B27]/80 backdrop-blur-xl border border-[#C7D9CE] dark:border-[#26384B] shadow-md">
            <img
              src={hubMapSrc}
              alt="Stylized urban parking corridor map of Nagpur showing Ambazari and Futala sectors"
              loading="lazy"
              decoding="async"
              className="w-full aspect-video object-cover rounded-xl"
            />
            <div className="pt-3.5 px-1 flex items-center justify-between gap-2">
              <span className="font-aurora-display font-semibold text-[16px] text-[#172B21] dark:text-[#F4F8FC]">
                Nagpur Urban Corridors
              </span>
              <span className="font-aurora-mono text-[12px] text-[#006C4F] dark:text-[#10D6A0]">
                URBAN MOBILITY HUB
              </span>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col gap-4">
            <span className="inline-flex w-fit items-center px-4 py-1.5 rounded-full bg-brand-emerald/15 border border-[#006C4F]/30 dark:border-brand-emerald/40 font-aurora-body text-[12px] font-medium text-[#006C4F] dark:text-[#10D6A0]">
              Built for Nagpur
            </span>
            <h2 className="font-aurora-display font-bold text-[28px] leading-[34px] sm:text-[40px] sm:leading-[48px] tracking-[-0.02em] text-[#172B21] dark:text-[#F4F8FC] text-balance">
              Why SthalSync
            </h2>
            <p className="font-aurora-body text-[15px] leading-[24px] text-[#4D5E53] dark:text-[#AAB8C8] text-pretty">
              Designed around Nagpur&apos;s urban corridors, SthalSync brings together everyday parking discovery and structured administrative oversight in one calm interface.
            </p>
            <ul className="flex flex-col gap-2.5 pt-1">
              {WHY_ROWS.map(({ Icon, text, iconClass }) => (
                <li
                  key={text}
                  className="flex items-center gap-3.5 px-4 py-3.5 rounded-xl bg-[#FBFDFC]/85 dark:bg-[#101B27]/70 backdrop-blur-lg border border-[#C7D9CE] dark:border-[#26384B]"
                >
                  <Icon className={cn('w-5 h-5 shrink-0', iconClass)} aria-hidden="true" />
                  <span className="font-aurora-body text-[15px] text-[#172B21] dark:text-[#F4F8FC]">
                    {text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Platform Showcase — Seamless Regional Pench Forest & Peripheral Dragon Palace (Kamptee) Backdrop */}
      <section
        id="showcase"
        aria-label="Platform Showcase"
        className="relative overflow-hidden scroll-mt-20 lg:scroll-mt-24 py-12 lg:py-20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 -z-10 overflow-hidden heritage-mask"
        >
          <img
            src={bgPenchDragonRegional}
            alt=""
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover object-[56%_42%] opacity-[0.34] brightness-[1.18] contrast-[1.16] saturate-[1.22] dark:opacity-[0.28] dark:brightness-[1.18] dark:contrast-[1.12] dark:saturate-[1.15]"
          />
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,#F5FAF7_0%,rgba(245,250,247,0.36)_18%,rgba(245,250,247,0.16)_52%,rgba(245,250,247,0.36)_84%,#F5FAF7_100%)] dark:bg-[linear-gradient(to_bottom,#080F17_0%,rgba(8,15,23,0.30)_18%,transparent_52%,rgba(8,15,23,0.30)_84%,#080F17_100%)]" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8 lg:gap-10">
          <div className="flex flex-col items-center text-center gap-2">
            <h2 className="font-aurora-display font-bold text-[28px] leading-[34px] sm:text-[40px] sm:leading-[48px] tracking-[-0.02em] text-[#172B21] dark:text-[#F4F8FC]">
              Platform Showcase
            </h2>
            <p className="font-aurora-body text-[15px] leading-[22px] text-[#4D5E53] dark:text-[#AAB8C8] max-w-[60ch]">
              Illustrative workspace views across Explore, Driver Dashboard, Saved Locations, and Admin Operations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            <article className="p-6 rounded-2xl bg-[#FBFDFC]/90 dark:bg-[#101B27]/80 backdrop-blur-xl border border-[#006C4F]/30 dark:border-brand-emerald/35 shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-aurora-display font-semibold text-[17px] text-[#172B21] dark:text-[#F4F8FC]">
                  Explore Locations
                </span>
                <span className="font-aurora-mono text-[12px] text-[#006C4F] dark:text-[#10D6A0]">
                  ILLUSTRATIVE PREVIEW
                </span>
              </div>
              <div className="p-4 rounded-xl bg-[#EDF6F0]/90 dark:bg-[#142230] border border-[#C7D9CE] dark:border-[#26384B] flex flex-col gap-3">
                <div className="flex items-center justify-between pb-3 border-b border-[#C7D9CE] dark:border-[#26384B] gap-2">
                  <span className="font-aurora-body text-[12.5px] font-medium text-[#4D5E53] dark:text-[#AAB8C8]">
                    Sitabuldi Central Sector
                  </span>
                  <span className="font-aurora-mono text-[12px] text-[#006C4F] dark:text-[#10D6A0]">
                    4W · 2W · EV
                  </span>
                </div>
                <div className="flex items-center justify-between pb-3 border-b border-[#C7D9CE] dark:border-[#26384B] gap-2">
                  <span className="font-aurora-body text-[12.5px] font-medium text-[#4D5E53] dark:text-[#AAB8C8]">
                    Dharampeth Civic Corridor
                  </span>
                  <span className="font-aurora-mono text-[12px] text-[#1F6FB8] dark:text-[#35B8FF]">
                    Route Preview
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-aurora-body text-[12.5px] font-medium text-[#4D5E53] dark:text-[#AAB8C8]">
                    Civil Lines North
                  </span>
                  <span className="font-aurora-mono text-[12px] text-[#6D46B2] dark:text-[#A66CFF]">
                    Saved Access
                  </span>
                </div>
              </div>
            </article>

            <article className="p-6 rounded-2xl bg-[#FBFDFC]/90 dark:bg-[#101B27]/80 backdrop-blur-xl border border-[#1F6FB8]/30 dark:border-brand-blue/35 shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-aurora-display font-semibold text-[17px] text-[#172B21] dark:text-[#F4F8FC]">
                  Driver Dashboard &amp; Saved
                </span>
                <span className="font-aurora-mono text-[12px] text-[#1F6FB8] dark:text-[#35B8FF]">
                  DRIVER VIEW
                </span>
              </div>
              <div className="p-4 rounded-xl bg-[#EDF6F0]/90 dark:bg-[#142230] border border-[#C7D9CE] dark:border-[#26384B] flex flex-col gap-2.5 flex-1 justify-center">
                <div className="flex items-center justify-between">
                  <span className="font-aurora-body text-[14px] font-semibold text-[#172B21] dark:text-[#F4F8FC]">
                    Saved Locations &amp; Permits
                  </span>
                  <Bookmark
                    className="w-5 h-5 text-[#6D46B2] dark:text-[#A66CFF]"
                    aria-hidden="true"
                  />
                </div>
                <p className="font-aurora-body text-[14.5px] leading-[22px] text-[#4D5E53] dark:text-[#AAB8C8]">
                  Synchronized driver bookmark workspace, permit request tracking, and discrepancy reporting with one-tap Google Maps directions.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Driver Experience & Admin Experience */}
      <section
        aria-label="Driver and Admin experiences"
        className="relative py-6 lg:py-10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          <article className="h-full p-6 rounded-2xl bg-[#FBFDFC]/90 dark:bg-[#101B27]/80 backdrop-blur-xl border border-[#006C4F]/30 dark:border-brand-emerald/40 shadow-sm flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3.5">
                <span className="w-11 h-11 rounded-md bg-brand-emerald/15 border border-[#006C4F]/30 dark:border-brand-emerald/40 flex items-center justify-center text-[#006C4F] dark:text-[#10D6A0]">
                  <Compass className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-aurora-display font-semibold text-[20px] leading-[28px] text-[#172B21] dark:text-[#F4F8FC]">
                    Driver Experience
                  </h3>
                  <p className="font-aurora-body text-[12px] font-medium text-[#4D5E53] dark:text-[#AAB8C8]">
                    Urban commuter workflow
                  </p>
                </div>
              </div>
              <ul className="flex flex-col gap-1.5 font-aurora-body text-[15px] text-[#4D5E53] dark:text-[#AAB8C8]">
                <li>• Discover verified parking locations across Nagpur</li>
                <li>• Search and filter by 4W, 2W, or EV vehicle type</li>
                <li>• Save favourite locations synced to your account</li>
                <li>• Navigate directly with Google Maps directions</li>
              </ul>
            </div>
            <Link
              to="/explore"
              className="inline-flex w-fit items-center gap-2 font-aurora-body text-[14px] font-semibold text-[#006C4F] dark:text-[#10D6A0] hover:underline"
            >
              <span>Open Driver View</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </article>

          <article className="h-full p-6 rounded-2xl bg-[#FBFDFC]/90 dark:bg-[#101B27]/80 backdrop-blur-xl border border-[#9A5F12]/30 dark:border-brand-amber/40 shadow-sm flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3.5">
                <span className="w-11 h-11 rounded-md bg-brand-amber/15 border border-[#9A5F12]/30 dark:border-brand-amber/40 flex items-center justify-center text-[#9A5F12] dark:text-[#FFBD59]">
                  <SlidersHorizontal className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-aurora-display font-semibold text-[20px] leading-[28px] text-[#172B21] dark:text-[#F4F8FC]">
                    Admin Experience
                  </h3>
                  <p className="font-aurora-body text-[12px] font-medium text-[#4D5E53] dark:text-[#AAB8C8]">
                    Operational management tools
                  </p>
                </div>
              </div>
              <ul className="flex flex-col gap-1.5 font-aurora-body text-[15px] text-[#4D5E53] dark:text-[#AAB8C8]">
                <li>• Manage Nagpur parking inventory and capacities</li>
                <li>• Review legal verification and field observations</li>
                <li>• Audit citizen discrepancy reports responsibly</li>
                <li>• Access role-gated authority administration consoles</li>
              </ul>
            </div>
            <Link
              to="/login"
              className="inline-flex w-fit items-center gap-2 font-aurora-body text-[14px] font-semibold text-[#9A5F12] dark:text-[#FFBD59] hover:underline"
            >
              <span>Authority Sign In</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </article>
        </div>
      </section>

      {/* Contact CTA & Footer */}
      <section
        id="contact"
        aria-label="Contact SthalSync"
        className="relative scroll-mt-20 lg:scroll-mt-24 py-12 lg:py-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8">
          <div className="p-6 sm:p-8 lg:p-10 rounded-2xl bg-[#FBFDFC]/90 dark:bg-[#101B27]/85 backdrop-blur-xl border border-[#C7D9CE] dark:border-[#26384B] shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-xl flex flex-col gap-1.5">
              <span className="font-aurora-mono text-[12px] tracking-widest uppercase text-[#006C4F] dark:text-[#10D6A0]">
                City Deployment &amp; Support
              </span>
              <h2 className="font-aurora-display font-semibold text-[26px] sm:text-[32px] leading-tight text-[#172B21] dark:text-[#F4F8FC]">
                Ready to move smarter in Nagpur?
              </h2>
              <p className="font-aurora-body text-[15px] text-[#4D5E53] dark:text-[#AAB8C8]">
                Create a driver account or explore parking zones and operational workflows built for urban clarity.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href="mailto:contact@sthalsync.city"
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-[#C7D9CE] dark:border-[#26384B] bg-[#EDF6F0] dark:bg-[#142230] hover:border-[#006C4F] dark:hover:border-[#10D6A0] text-[#172B21] dark:text-[#F4F8FC] font-aurora-body text-[14px] font-semibold transition-colors"
              >
                <Mail
                  className="w-4 h-4 text-[#006C4F] dark:text-[#10D6A0]"
                  aria-hidden="true"
                />
                <span>contact@sthalsync.city</span>
              </a>
              <Link
                to="/explore"
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#006C4F] dark:bg-[#10D6A0] text-white dark:text-[#002B1E] font-aurora-body text-[14px] font-semibold hover:opacity-90 transition-opacity shadow-sm"
              >
                <span>Explore Parking</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <footer className="p-6 sm:p-8 rounded-2xl bg-[#FBFDFC]/90 dark:bg-[#101B27]/85 backdrop-blur-xl border border-[#C7D9CE] dark:border-[#26384B] shadow-sm flex flex-col gap-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex flex-col gap-2">
                <SthalSyncHorizontalLogo
                  subtitle="Smart Parking for Nagpur"
                  lightText={isDark}
                  compact
                />
                <p className="font-aurora-body text-[13px] text-[#4D5E53] dark:text-[#AAB8C8]">
                  Nagpur, Maharashtra, India • contact@sthalsync.city
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-aurora-body text-[13.5px] font-semibold text-[#4D5E53] dark:text-[#AAB8C8]">
                <Link
                  to="/explore"
                  className="hover:text-[#006C4F] dark:hover:text-[#10D6A0] transition-colors"
                >
                  Explore Map
                </Link>
                <Link
                  to="/saved"
                  className="hover:text-[#006C4F] dark:hover:text-[#10D6A0] transition-colors"
                >
                  Saved Locations
                </Link>
                <Link
                  to="/routes"
                  className="hover:text-[#006C4F] dark:hover:text-[#10D6A0] transition-colors"
                >
                  Routes
                </Link>
                <Link
                  to="/permits"
                  className="hover:text-[#006C4F] dark:hover:text-[#10D6A0] transition-colors"
                >
                  Permits
                </Link>
                <Link
                  to="/login"
                  className="hover:text-[#006C4F] dark:hover:text-[#10D6A0] transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="hover:text-[#006C4F] dark:hover:text-[#10D6A0] transition-colors"
                >
                  Register
                </Link>
              </div>
            </div>

            <div className="pt-4 border-t border-[#C7D9CE] dark:border-[#26384B] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 font-aurora-mono text-[11.5px] text-[#64756A] dark:text-[#7D8FA3]">
              <span>21.1458° N · 79.0882° E · NAGPUR, MAHARASHTRA</span>
              <span className="inline-flex items-center gap-1.5">
                <Flag
                  className="w-3.5 h-3.5 text-[#006C4F] dark:text-[#10D6A0]"
                  aria-hidden="true"
                />
                <span>Independent Nagpur urban mobility platform.</span>
              </span>
            </div>
          </footer>
        </div>
      </section>
    </>
  );
}
