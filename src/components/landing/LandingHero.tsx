import { Link } from 'react-router-dom';
import { ArrowRight, Car, MapPin, PlayCircle } from 'lucide-react';
import nagpurHeroNight from '@/assets/nagpur-hero-night.jpg';

interface LandingHeroProps {
  onSeeHowItWorks: () => void;
}

export function LandingHero({ onSeeHowItWorks }: LandingHeroProps) {
  return (
    <section
      id="home"
      aria-label="SthalSync Nagpur urban parking hero"
      className="relative overflow-hidden bg-[#061310]"
    >
      {/* Subtle Emerald Atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_42%,rgba(47,226,155,0.14),transparent_60%)]"
      />

      {/* Right-aligned Nagpur Night Architectural Scene blended seamlessly into #061310 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 lg:inset-y-0 lg:right-0 lg:left-[30%]"
      >
        <img
          src={nagpurHeroNight}
          alt=""
          className="w-full h-full object-cover object-[70%_center] opacity-80 lg:opacity-100"
        />
        {/* Left/Bottom/Top feathered edge masks matching reference composition */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#061310] via-[#061310]/70 lg:via-[#061310]/20 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#061310] via-transparent to-[#061310]/65" />
        <div className="absolute inset-0 bg-[#061310]/25 lg:bg-transparent" />
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 pt-10 pb-10 lg:pt-14 lg:pb-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
        {/* Left Typography & CTAs */}
        <div className="min-w-0 lg:col-span-6 flex flex-col items-start gap-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-emerald-400/35 bg-[#081F1A]/85 backdrop-blur-sm">
            <MapPin className="w-3.5 h-3.5 text-[#2FE29B]" aria-hidden="true" />
            <span className="font-body text-[12px] sm:text-[13px] font-semibold tracking-wide text-[#D7EDE5]">
              Smart Urban Mobility • Nagpur
            </span>
          </div>

          <h1 className="font-title font-extrabold text-[34px] sm:text-[50px] xl:text-[56px] leading-[1.08] tracking-[-0.025em] text-white">
            Find. Park. Move.
            <br />
            Smarter in <span className="text-[#2FE29B]">Nagpur.</span>
          </h1>

          <p className="font-body text-[14.5px] sm:text-[16.5px] leading-[1.6] text-[#B5CAC2] w-full max-w-[490px]">
            SthalSync is a city-focused parking management platform that helps drivers find verified parking, plan routes, manage permits, and report discrepancies — all in one place.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1 w-full">
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 rounded-lg bg-[#2FE29B] hover:bg-[#49EBAA] text-[#041510] font-body text-[14px] sm:text-[15px] font-bold shadow-[0_8px_28px_rgba(47,226,155,0.28)] transition-all duration-150"
            >
              <Car className="w-4 h-4" aria-hidden="true" />
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={onSeeHowItWorks}
              className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 rounded-lg border border-white/25 bg-[#0A1D19]/80 hover:border-[#2FE29B]/60 hover:bg-[#0D2721] text-white font-body text-[14px] sm:text-[15px] font-semibold backdrop-blur-sm transition-colors duration-150"
            >
              <PlayCircle className="w-4 h-4 text-[#2FE29B]" aria-hidden="true" />
              <span>See How It Works</span>
            </button>
          </div>
        </div>

        {/* Right Hero Visual Anchor: Tilted Translucent Glass Smartphone Map Preview */}
        <div className="min-w-0 lg:col-span-6 flex justify-center lg:justify-start lg:pl-6 pt-2 lg:pt-4">
          <div
            aria-label="Illustrative SthalSync mobile route and parking preview"
            className="relative w-[228px] sm:w-[250px] lg:w-[264px] rounded-[28px] border border-[#2FE29B]/40 bg-[#071B17]/88 backdrop-blur-md p-3 shadow-[0_24px_64px_rgba(0,0,0,0.72),0_0_48px_rgba(47,226,155,0.18)] lg:-rotate-[6deg] transition-transform duration-300"
          >
            {/* Subtle speaker pill */}
            <div className="mx-auto w-14 h-1 rounded-full bg-white/20 mb-2.5" />

            {/* Stylized Map Canvas (Illustrative Preview Only) */}
            <div className="relative h-[268px] sm:h-[290px] rounded-[20px] border border-emerald-400/20 bg-[#051411] overflow-hidden flex flex-col justify-between p-3">
              {/* Background Street Grid SVG */}
              <svg
                viewBox="0 0 220 260"
                className="absolute inset-0 w-full h-full opacity-85"
                fill="none"
                aria-hidden="true"
              >
                <defs>
                  <radialGradient id="ssHeroPinGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#2FE29B" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#2FE29B" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Urban block grid */}
                <g stroke="#2FE29B" strokeOpacity="0.14" strokeWidth="1.2">
                  <path d="M0 42 H220 M0 98 H220 M0 154 H220 M0 210 H220" />
                  <path d="M36 0 V260 M92 0 V260 M148 0 V260 M192 0 V260" />
                  <path d="M10 230 L210 25" strokeOpacity="0.1" />
                </g>

                {/* Glow behind destination pin */}
                <circle cx="152" cy="70" r="46" fill="url(#ssHeroPinGlow)" />

                {/* Emerald navigation route path */}
                <path
                  d="M72 184 L84 136 L138 122 L152 74"
                  stroke="#2FE29B"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M72 184 L84 136 L138 122 L152 74"
                  stroke="#D1FAE5"
                  strokeWidth="1.5"
                  strokeDasharray="6 6"
                  strokeLinecap="round"
                  className="motion-safe:animate-[routeDash_1.8s_linear_infinite]"
                />

                {/* Origin Node */}
                <circle cx="72" cy="184" r="6" fill="#2FE29B" />
                <circle cx="72" cy="184" r="11" stroke="#2FE29B" strokeOpacity="0.45" strokeWidth="1.5" />

                {/* Parking Pin */}
                <path
                  d="M152 28 C140.4 28 131 37.2 131 48.6 C131 62 147.6 74.6 152 77.6 C156.4 74.6 173 62 173 48.6 C173 37.2 163.6 28 152 28 Z"
                  fill="#2FE29B"
                />
                <circle cx="152" cy="48.5" r="11.5" fill="#06221B" />
                <text
                  x="152"
                  y="53"
                  textAnchor="middle"
                  fill="#2FE29B"
                  fontSize="13"
                  fontWeight="800"
                  fontFamily="Raleway, sans-serif"
                >
                  P
                </text>
              </svg>

              {/* Top Right Preview Tag */}
              <div className="relative z-10 flex justify-between items-center">
                <span className="font-mono text-[9.5px] tracking-wider px-2 py-0.5 rounded bg-[#081D18]/90 border border-emerald-400/25 text-[#9FD5C0]">
                  ILLUSTRATIVE PREVIEW
                </span>
              </div>

              {/* Bottom Floating Card inside Smartphone */}
              <div className="relative z-10 rounded-xl border border-[#2FE29B]/30 bg-[#0A221D]/92 backdrop-blur-md p-2.5 flex flex-col gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#12372E] border border-[#2FE29B]/30 text-[#2FE29B] flex items-center justify-center shrink-0">
                    <Car className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-body text-[12.5px] font-bold text-white leading-tight truncate">
                      Nearby Parking
                    </p>
                    <p className="font-body text-[10.5px] text-[#9EB7AE] leading-tight truncate">
                      Nagpur Corridor · Sample
                    </p>
                  </div>
                </div>
                <div className="rounded-md bg-[#0E2E26] border border-[#2FE29B]/25 px-2.5 py-1 flex items-center justify-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2FE29B]" />
                  <span className="font-mono text-[10px] font-semibold text-[#6EE7B7]">
                    Illustrative Status View
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
