export function LandingAmbientBackdrop() {
  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
      aria-hidden="true"
    >
      {/* Aurora Ambient Radial Washes — Emerald, Electric Blue, Warm Nagpur Orange, Soft Violet */}
      <div className="absolute -top-36 -left-32 w-[320px] h-[320px] lg:w-[560px] lg:h-[560px] rounded-full bg-brand-emerald/15 dark:bg-brand-emerald/[0.14] blur-3xl" />
      <div className="hidden sm:block absolute top-28 -right-40 w-[340px] h-[340px] lg:w-[520px] lg:h-[520px] rounded-full bg-brand-blue/15 dark:bg-brand-blue/[0.14] blur-3xl" />
      <div className="absolute top-[42%] -left-24 w-[280px] h-[280px] lg:w-[460px] lg:h-[460px] rounded-full bg-[#FF9F43]/[0.16] dark:bg-brand-amber/[0.11] blur-3xl" />
      <div className="hidden lg:block absolute bottom-0 left-1/3 w-[480px] h-[480px] rounded-full bg-brand-violet/[0.11] dark:bg-brand-violet/[0.10] blur-3xl" />

      {/* Subtle Flowing Nag River Contours & Nagpur Orange Botanical Halos */}
      <svg
        className="w-full h-full opacity-[0.20] dark:opacity-[0.14]"
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="none"
      >
        {/* Nag River winding stream pair */}
        <path
          d="M-80 230 C 260 120, 480 345, 820 235 C 1100 148, 1280 292, 1520 185"
          className="stroke-[#006C4F] dark:stroke-[#10D6A0]"
          strokeWidth="2.2"
          strokeDasharray="10 8"
        />
        <path
          d="M-80 246 C 260 136, 480 361, 820 251 C 1100 164, 1280 308, 1520 201"
          className="stroke-[#1F6FB8]/70 dark:stroke-[#35B8FF]/65"
          strokeWidth="1.2"
        />
        <path
          d="M-80 680 C 300 570, 560 765, 920 638 C 1180 545, 1340 695, 1520 605"
          className="stroke-[#1F6FB8] dark:stroke-[#35B8FF]"
          strokeWidth="1.8"
        />

        {/* Delicate Nagpur orange (santra) citrus & leaf watermark medallions */}
        <g transform="translate(155 445)">
          <circle r="30" className="stroke-[#D97706] dark:stroke-[#FFBD59]" strokeWidth="1.25" strokeDasharray="4 5" />
          <circle r="19" className="stroke-[#D97706]/80 dark:stroke-[#FFBD59]/75" strokeWidth="1" />
          <path d="M-19 0 H19 M0 -19 V19 M-13 -13 L13 13 M-13 13 L13 -13" className="stroke-[#D97706]/65 dark:stroke-[#FFBD59]/60" strokeWidth="0.9" />
          <path d="M4 -20 C 12 -32, 24 -30, 22 -18 C 14 -16, 8 -16, 4 -20 Z" className="stroke-[#006C4F] dark:stroke-[#10D6A0] fill-[#006C4F]/20 dark:fill-[#10D6A0]/20" strokeWidth="1.1" />
        </g>

        <g transform="translate(1265 615)">
          <circle r="24" className="stroke-[#D97706] dark:stroke-[#FFBD59]" strokeWidth="1.2" strokeDasharray="3 5" />
          <circle r="14" className="stroke-[#D97706]/80 dark:stroke-[#FFBD59]/75" strokeWidth="0.9" />
          <path d="M3 -15 C 10 -24, 19 -23, 18 -13 C 12 -11, 7 -11, 3 -15 Z" className="stroke-[#006C4F] dark:stroke-[#10D6A0] fill-[#006C4F]/20 dark:fill-[#10D6A0]/20" strokeWidth="1" />
        </g>
      </svg>
    </div>
  );
}
