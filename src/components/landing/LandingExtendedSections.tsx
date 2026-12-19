import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Flag,
  Layers,
  Mail,
  MapPinned,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { SthalSyncHorizontalLogo } from '@/assets/SthalSyncBrandMark';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Discover Parking',
    detail:
      'Browse registered Nagpur parking facilities filtered by 4W, 2W, or EV vehicle type and locality.',
  },
  {
    step: '02',
    title: 'Check Available Information',
    detail:
      'Inspect authoritative legal verification status, latest observed capacity, confidence score, and freshness.',
  },
  {
    step: '03',
    title: 'Navigate',
    detail:
      'Compute OpenStreetMap driving approaches inside Nagpur or launch turn-by-turn external directions.',
  },
  {
    step: '04',
    title: 'Park',
    detail:
      'Follow posted municipal curb signage and permitted operating schedules at the facility.',
  },
  {
    step: '05',
    title: 'Report Discrepancies',
    detail:
      'Queue bay mismatches, road closures, or signage issues for municipal verification without faking live status.',
  },
];

const WHY_POINTS = [
  {
    icon: MapPinned,
    title: 'Nagpur-Focused Cartography',
    body: 'Geographically constrained to Nagpur, Maharashtra coordinates, local wards, and city-specific parking categories.',
  },
  {
    icon: ShieldCheck,
    title: 'Authority-Led Verification',
    body: 'Legal permission and operational availability are governed independently by verified personnel — citizen reports never override restricted zones.',
  },
  {
    icon: Layers,
    title: 'Transparent Data Freshness',
    body: 'Availability confidence is kept separate from bay status, and expired or missing telemetry resolves explicitly to UNKNOWN.',
  },
  {
    icon: Compass,
    title: 'Open-Source & Zero Paid APIs',
    body: 'Engineered cleanly with React, FastAPI, PostgreSQL/PostGIS, Leaflet, OpenStreetMap, and OSRM with zero proprietary mapping lock-in.',
  },
];

export function LandingExtendedSections() {
  return (
    <>
      {/* How It Works */}
      <section
        id="how-it-works"
        aria-label="How SthalSync works"
        className="border-t border-emerald-400/12 bg-[#071613] py-16 lg:py-20"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 flex flex-col gap-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <span className="font-mono text-[12px] tracking-widest uppercase text-[#2FE29B] block mb-2">
                Operational Workflow
              </span>
              <h2 className="font-title text-[28px] sm:text-[34px] font-extrabold text-white tracking-tight">
                How It Works
              </h2>
              <p className="font-body text-[15px] text-[#A8BFB7] mt-2 leading-relaxed">
                From locating a legal bay to reporting field changes, every step preserves clarity between verified authority records and driver observations.
              </p>
            </div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-emerald-400/30 bg-[#0A201B] hover:border-[#2FE29B] text-white font-body text-[14px] font-semibold w-fit transition-colors"
            >
              <span>Open Nagpur Map</span>
              <ArrowRight className="w-4 h-4 text-[#2FE29B]" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-emerald-400/20 bg-[#091D19] p-5 flex flex-col gap-2.5 hover:border-[#2FE29B]/45 transition-colors"
              >
                <span className="font-mono text-[12px] font-semibold text-[#2FE29B]">
                  STEP {item.step}
                </span>
                <h3 className="font-title text-[16px] font-bold text-white">
                  {item.title}
                </h3>
                <p className="font-body text-[13.5px] leading-relaxed text-[#9DB4AC]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-[#2FE29B]/25 bg-[#0A211C]/75 px-5 py-4 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#2FE29B] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="font-body text-[13.5px] text-[#C2D6CE] leading-relaxed">
              <strong className="text-white">Telemetry Integrity Rule:</strong> Availability is subject to verified and sufficiently fresh backend observations. Locations lacking recent verified updates display as <code className="font-mono text-[#6EE7B7]">UNKNOWN</code> rather than assuming open bays.
            </p>
          </div>
        </div>
      </section>

      {/* Why SthalSync */}
      <section
        id="why-sthalsync"
        aria-label="Why SthalSync"
        className="border-t border-emerald-400/12 bg-[#061310] py-16 lg:py-20"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 flex flex-col gap-4">
            <span className="font-mono text-[12px] tracking-widest uppercase text-[#2FE29B]">
              Why SthalSync
            </span>
            <h2 className="font-title text-[28px] sm:text-[34px] font-extrabold text-white tracking-tight">
              Built for Transparent Urban Mobility in Nagpur
            </h2>
            <p className="font-body text-[15px] text-[#A8BFB7] leading-relaxed">
              Instead of guessing kerbside legality or relying on unverified crowd claims, SthalSync separates driver convenience from municipal authority verification while staying 100% open-source and budget-neutral.
            </p>
            <ul className="flex flex-col gap-2.5 pt-2">
              {[
                'Saved parking locations synchronized cleanly to driver accounts',
                'Municipal permit categories and application status tracking',
                'Role-separated console for verified Nagpur operations staff',
              ].map((line) => (
                <li
                  key={line}
                  className="flex items-center gap-2.5 font-body text-[14px] text-[#D2E6DE]"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#2FE29B] shrink-0" aria-hidden="true" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {WHY_POINTS.map(({ icon: Icon, title, body }) => (
              <article
                key={title}
                className="rounded-xl border border-emerald-400/20 bg-[#081A16] p-5 flex flex-col gap-2.5"
              >
                <div className="w-10 h-10 rounded-lg border border-[#2FE29B]/25 bg-[#0C2620] text-[#2FE29B] flex items-center justify-center">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-title text-[16px] font-bold text-white">
                  {title}
                </h3>
                <p className="font-body text-[13.5px] leading-relaxed text-[#9DB4AC]">
                  {body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section
        id="contact"
        aria-label="Contact SthalSync"
        className="border-t border-emerald-400/12 bg-[#071613] py-14 lg:py-16"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="rounded-2xl border border-[#2FE29B]/25 bg-[linear-gradient(135deg,#0A211C_0%,#071613_100%)] p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="max-w-xl flex flex-col gap-2">
              <span className="font-mono text-[12px] tracking-widest uppercase text-[#2FE29B]">
                City Deployment &amp; Support
              </span>
              <h2 className="font-title text-[26px] sm:text-[30px] font-extrabold text-white">
                Ready to Navigate Nagpur Smarter?
              </h2>
              <p className="font-body text-[14.5px] text-[#A8BFB7] leading-relaxed">
                Create a driver account to save locations, queue discrepancy reports, and track Nagpur parking permits — or coordinate municipal operations onboarding.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href="mailto:contact@sthalsync.city"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-emerald-400/30 bg-[#081A16] hover:border-[#2FE29B] text-white font-body text-[14px] font-semibold transition-colors"
              >
                <Mail className="w-4 h-4 text-[#2FE29B]" aria-hidden="true" />
                <span>contact@sthalsync.city</span>
              </a>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#2FE29B] hover:bg-[#49EBAA] text-[#041510] font-body text-[14px] font-bold transition-colors"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-emerald-400/15 bg-[#050F0D] py-10">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex flex-col gap-2">
            <SthalSyncHorizontalLogo subtitle="Smart Parking for Nagpur" lightText compact />
            <p className="font-body text-[12.5px] text-[#849E95]">
              Independent urban mobility software scoped to Nagpur, Maharashtra. Does not imply official government endorsement.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-body text-[13.5px] font-semibold text-[#A2B8B0]">
            <Link to="/explore" className="hover:text-[#2FE29B] transition-colors">
              Explore Map
            </Link>
            <Link to="/saved" className="hover:text-[#2FE29B] transition-colors">
              Saved Locations
            </Link>
            <Link to="/routes" className="hover:text-[#2FE29B] transition-colors">
              Routes
            </Link>
            <Link to="/permits" className="hover:text-[#2FE29B] transition-colors">
              Permits
            </Link>
            <Link to="/login" className="hover:text-[#2FE29B] transition-colors">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-[#2FE29B] transition-colors">
              Register
            </Link>
          </div>
        </div>

        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 mt-6 pt-5 border-t border-emerald-400/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 font-mono text-[11px] text-[#738C83]">
          <span>21.1458° N · 79.0882° E · NAGPUR, MAHARASHTRA</span>
          <span className="inline-flex items-center gap-1.5">
            <Flag className="w-3.5 h-3.5 text-[#2FE29B]" aria-hidden="true" />
            OPEN-SOURCE ARCHITECTURE · ZERO PAID APIS
          </span>
        </div>
      </footer>
    </>
  );
}
