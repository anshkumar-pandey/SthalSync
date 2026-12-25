import nagpurHeroNight from '@/assets/nagpur-hero-night.jpg';
import bgZeroMileSitabuldi from '@/assets/landing/bg_zero_mile_sitabuldi.jpg';
import bgAmbazariKasturchand from '@/assets/landing/bg_ambazari_kasturchand.jpg';
import bgFutalaLake from '@/assets/landing/bg_futala_lake.jpg';
import bgPenchDragonRegional from '@/assets/landing/bg_pench_dragon_regional.jpg';
import { cn } from '@/utils/cn';

export type HeritagePreset =
  | 'auth-login'
  | 'auth-register'
  | 'auth-verify'
  | 'driver-explore'
  | 'driver-saved'
  | 'driver-routes'
  | 'driver-permits'
  | 'admin-overview'
  | 'admin-inventory'
  | 'admin-reports'
  | 'admin-analytics'
  | 'admin-governance';

interface HeritagePresetConfig {
  imageSrc: string;
  objectPosition: string;
  imageOpacityClass: string;
  accentPosition: 'balanced' | 'left' | 'top';
  showContours?: boolean;
  showJali?: boolean;
}

const PRESET_MAP: Record<HeritagePreset, HeritagePresetConfig> = {
  'auth-login': {
    imageSrc: nagpurHeroNight,
    objectPosition: 'object-[68%_44%]',
    imageOpacityClass:
      'opacity-[0.20] brightness-[1.28] contrast-[1.08] saturate-[1.08] dark:opacity-[0.24] dark:brightness-[0.95] dark:contrast-[1.08]',
    accentPosition: 'balanced',
    showContours: true,
  },
  'auth-register': {
    imageSrc: bgZeroMileSitabuldi,
    objectPosition: 'object-[42%_52%]',
    imageOpacityClass:
      'opacity-[0.22] brightness-[1.24] contrast-[1.10] saturate-[1.14] dark:opacity-[0.22] dark:brightness-[0.92] dark:contrast-[1.12]',
    accentPosition: 'left',
    showContours: true,
  },
  'auth-verify': {
    imageSrc: nagpurHeroNight,
    objectPosition: 'object-center',
    imageOpacityClass:
      'opacity-[0.18] brightness-[1.26] contrast-[1.08] dark:opacity-[0.20] dark:brightness-[0.92]',
    accentPosition: 'balanced',
    showContours: true,
  },
  'driver-explore': {
    imageSrc: bgZeroMileSitabuldi,
    objectPosition: 'object-[50%_70%]',
    imageOpacityClass:
      'opacity-[0.44] brightness-[1.03] contrast-[1.12] saturate-[1.12] dark:opacity-[0.36] dark:brightness-[0.90] dark:contrast-[1.08]',
    accentPosition: 'top',
    showContours: true,
  },
  'driver-saved': {
    imageSrc: bgAmbazariKasturchand,
    objectPosition: 'object-[25%_55%]',
    imageOpacityClass:
      'opacity-[0.16] brightness-[1.22] contrast-[1.08] dark:opacity-[0.18] dark:brightness-[0.90]',
    accentPosition: 'left',
    showContours: true,
  },
  'driver-routes': {
    imageSrc: bgFutalaLake,
    objectPosition: 'object-[50%_68%]',
    imageOpacityClass:
      'opacity-[0.34] brightness-[1.08] contrast-[1.08] saturate-[1.10] dark:opacity-[0.36] dark:brightness-[0.90] dark:contrast-[1.08]',
    accentPosition: 'left',
    showContours: true,
  },
  'driver-permits': {
    imageSrc: bgPenchDragonRegional,
    objectPosition: 'object-[56%_45%]',
    imageOpacityClass:
      'opacity-[0.18] brightness-[1.22] contrast-[1.08] dark:opacity-[0.18] dark:brightness-[0.88]',
    accentPosition: 'balanced',
    showJali: true,
  },
  'admin-overview': {
    imageSrc: bgZeroMileSitabuldi,
    objectPosition: 'object-[64%_42%]',
    imageOpacityClass:
      'opacity-[0.14] brightness-[1.24] contrast-[1.06] dark:opacity-[0.16] dark:brightness-[0.88]',
    accentPosition: 'top',
    showContours: true,
  },
  'admin-inventory': {
    imageSrc: bgPenchDragonRegional,
    objectPosition: 'object-[52%_48%]',
    imageOpacityClass:
      'opacity-[0.14] brightness-[1.24] contrast-[1.06] dark:opacity-[0.15] dark:brightness-[0.88]',
    accentPosition: 'balanced',
    showJali: true,
  },
  'admin-reports': {
    imageSrc: bgFutalaLake,
    objectPosition: 'object-[58%_54%]',
    imageOpacityClass:
      'opacity-[0.15] brightness-[1.22] contrast-[1.08] dark:opacity-[0.16] dark:brightness-[0.88]',
    accentPosition: 'balanced',
    showContours: true,
  },
  'admin-analytics': {
    imageSrc: bgAmbazariKasturchand,
    objectPosition: 'object-[54%_48%]',
    imageOpacityClass:
      'opacity-[0.14] brightness-[1.22] contrast-[1.08] dark:opacity-[0.16] dark:brightness-[0.88]',
    accentPosition: 'balanced',
    showContours: true,
  },
  'admin-governance': {
    imageSrc: bgZeroMileSitabuldi,
    objectPosition: 'object-[58%_45%]',
    imageOpacityClass:
      'opacity-[0.15] brightness-[1.22] contrast-[1.08] dark:opacity-[0.17] dark:brightness-[0.88]',
    accentPosition: 'balanced',
    showJali: true,
  },
};

export interface HeritageAmbientBackgroundProps {
  preset: HeritagePreset;
  /** 'fixed' fills viewport behind glass chrome; 'contained' fills nearest relative parent without touching sibling map containers. */
  placement?: 'fixed' | 'contained';
  /** 'radial' uses a soft viewport radial wash; 'panel' matches the vertical Stitch heritage-panel fade. */
  scrimMode?: 'radial' | 'panel';
  className?: string;
}

/**
 * Seamless Nagpur Heritage Ambient Background System.
 * Renders feathered environmental landmark imagery, radial Aurora lighting, and subtle Nag River / Chitnavis Wada motifs
 * with zero framed cards or map obstructions.
 */
export function HeritageAmbientBackground({
  preset,
  placement = 'fixed',
  scrimMode = 'radial',
  className,
}: HeritageAmbientBackgroundProps) {
  const cfg = PRESET_MAP[preset];

  return (
    <div
      aria-hidden="true"
      data-heritage-preset={preset}
      className={cn(
        'pointer-events-none select-none overflow-hidden z-0',
        placement === 'fixed' ? 'fixed inset-0' : 'absolute inset-0',
        className
      )}
    >
      {/* Feathered Environmental Landmark Layer (seamless, never framed) */}
      <div
        className={cn(
          'absolute inset-0',
          scrimMode === 'panel' ? 'heritage-panel-mask' : 'heritage-ambient-feather'
        )}
      >
        <img
          src={cfg.imageSrc}
          alt=""
          loading="lazy"
          decoding="async"
          className={cn('w-full h-full object-cover', cfg.objectPosition, cfg.imageOpacityClass)}
        />
        <div
          className={cn(
            'absolute inset-0',
            scrimMode === 'panel'
              ? 'bg-gradient-to-b from-[#FBFDFC]/85 via-[#FBFDFC]/45 to-[#EFF7F1]/70 dark:from-[#080F17]/90 dark:via-[#101B27]/55 dark:to-[#080F17]/85'
              : 'bg-[radial-gradient(ellipse_at_center,rgba(245,250,247,0.34)_0%,rgba(245,250,247,0.72)_62%,#F5FAF7_100%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(8,15,23,0.36)_0%,rgba(8,15,23,0.74)_62%,#080F17_100%)]'
          )}
        />
      </div>

      {/* Multicolour Aurora Ambient Washes */}
      <div className="absolute -top-32 -left-24 w-[320px] h-[320px] lg:w-[480px] lg:h-[480px] rounded-full bg-brand-emerald/[0.11] dark:bg-brand-emerald/[0.10] blur-3xl" />
      <div
        className={cn(
          'hidden sm:block absolute rounded-full bg-brand-blue/[0.10] dark:bg-brand-blue/[0.10] blur-3xl',
          cfg.accentPosition === 'left'
            ? 'bottom-0 left-1/4 w-[340px] h-[340px]'
            : 'top-12 -right-28 w-[340px] h-[340px] lg:w-[440px] lg:h-[440px]'
        )}
      />
      <div className="hidden lg:block absolute bottom-[-10%] left-[38%] w-[420px] h-[420px] rounded-full bg-brand-violet/[0.08] dark:bg-brand-violet/[0.08] blur-3xl" />
      <div className="absolute top-[45%] -left-20 w-[260px] h-[260px] rounded-full bg-brand-amber/[0.07] dark:bg-brand-amber/[0.06] blur-3xl" />

      {/* Subtle Nag River Contours */}
      {cfg.showContours && (
        <svg
          className="w-full h-full opacity-[0.14] dark:opacity-[0.11]"
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M-60 220 C 260 110, 520 330, 840 220 C 1100 135, 1300 280, 1500 175"
            className="stroke-[#006C4F] dark:stroke-[#10D6A0]"
            strokeWidth="1.6"
            strokeDasharray="9 7"
          />
          <path
            d="M-60 695 C 290 590, 590 770, 940 645 C 1200 555, 1340 700, 1500 615"
            className="stroke-[#1F6FB8] dark:stroke-[#35B8FF]"
            strokeWidth="1.4"
          />
        </svg>
      )}

      {/* Subtle Chitnavis Wada Geometric Lattice Watermark */}
      {cfg.showJali && (
        <svg
          className="w-full h-full opacity-[0.07] dark:opacity-[0.06]"
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="none"
        >
          <defs>
            <pattern id="ss-jali-lattice" width="84" height="84" patternUnits="userSpaceOnUse">
              <path
                d="M42 6 L78 42 L42 78 L6 42 Z"
                className="stroke-[#006C4F] dark:stroke-[#10D6A0]"
                strokeWidth="0.9"
              />
              <circle cx="42" cy="42" r="9" className="stroke-[#9A5F12] dark:stroke-[#FFBD59]" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="1440" height="900" fill="url(#ss-jali-lattice)" />
        </svg>
      )}
    </div>
  );
}
