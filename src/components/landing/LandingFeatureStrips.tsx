import {
  AlertTriangle,
  Building2,
  CarFront,
  FileBadge2,
  Leaf,
  Navigation,
  ShieldCheck,
  SquareParking,
} from 'lucide-react';

const CORE_FEATURES = [
  {
    icon: SquareParking,
    title: 'Find Parking',
    description: 'Discover verified parking locations across Nagpur.',
  },
  {
    icon: Navigation,
    title: 'Plan Routes',
    description: 'Get the best route to your parking spot.',
  },
  {
    icon: FileBadge2,
    title: 'Manage Permits',
    description: 'Apply and track parking permits.',
  },
  {
    icon: AlertTriangle,
    title: 'Report Issues',
    description: 'Report discrepancies for quick action.',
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
    subtitle: 'Designed for municipal operations',
  },
  {
    icon: Leaf,
    title: 'Zero Paid APIs',
    subtitle: 'Built with open and free tools',
  },
];

export function LandingFeatureStrips() {
  return (
    <section
      id="features"
      aria-label="SthalSync core capabilities and platform pillars"
      className="bg-[#061310] pb-12 pt-2"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 flex flex-col gap-9">
        {/* 4-Column Core Feature Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
          {CORE_FEATURES.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="group flex items-start gap-3.5 rounded-xl p-2 transition-colors duration-150 hover:bg-white/[0.02]"
            >
              <div className="w-11 h-11 shrink-0 rounded-xl border border-[#2FE29B]/30 bg-[#0A211C]/90 text-[#2FE29B] flex items-center justify-center shadow-[0_0_20px_rgba(47,226,155,0.08)] group-hover:border-[#2FE29B]/60 transition-colors">
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-title text-[16px] font-bold text-white leading-snug">
                  {title}
                </h2>
                <p className="font-body text-[13.5px] leading-[1.45] text-[#A2B8B0] mt-1">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Wide Bordered Bottom Information Strip */}
        <div className="rounded-xl border border-[#2FE29B]/28 bg-[#081A16]/85 backdrop-blur-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-[#2FE29B]/15">
          {PLATFORM_PILLARS.map(({ icon: Icon, title, subtitle }) => (
            <div
              key={title}
              className="px-6 py-4 flex items-center gap-3.5"
            >
              <div className="w-10 h-10 shrink-0 rounded-lg border border-[#2FE29B]/25 bg-[#0B241E] text-[#2FE29B] flex items-center justify-center">
                <Icon className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="font-title text-[15px] font-bold text-white leading-tight">
                  {title}
                </h3>
                <p className="font-body text-[12.5px] text-[#9EB5AD] mt-0.5 leading-snug">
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
