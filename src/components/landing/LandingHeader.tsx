import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import { SthalSyncHorizontalLogo } from '@/assets/SthalSyncBrandMark';

interface LandingHeaderProps {
  activeSection: string;
  onNavigateSection: (sectionId: string) => void;
}

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'why-sthalsync', label: 'Why SthalSync' },
  { id: 'contact', label: 'Contact' },
];

export function LandingHeader({
  activeSection,
  onNavigateSection,
}: LandingHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (sectionId: string) => {
    setMobileMenuOpen(false);
    onNavigateSection(sectionId);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-emerald-400/15 bg-[#061310]/85 backdrop-blur-md">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 h-20 flex items-center justify-between gap-4">
        {/* Left Brand Lockup */}
        <Link
          to="/"
          onClick={() => handleLinkClick('home')}
          aria-label="SthalSync — Smart Parking for Nagpur"
          className="shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2FE29B] rounded"
        >
          <SthalSyncHorizontalLogo subtitle="Smart Parking for Nagpur" lightText />
        </Link>

        {/* Center Navigation (Desktop) */}
        <nav
          aria-label="Primary landing navigation"
          className="hidden lg:flex items-center gap-7"
        >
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
                className={`relative py-2 font-body text-[14px] font-semibold transition-colors duration-150 ${
                  active
                    ? 'text-white'
                    : 'text-[#A6BEB6] hover:text-white'
                }`}
              >
                {item.label}
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-[#2FE29B]"
                  />
                ) : null}
              </a>
            );
          })}
        </nav>

        {/* Right Actions (Desktop) */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          <Link
            to="/login"
            className="px-5 py-2.5 rounded-lg border border-emerald-400/30 bg-[#0A1F1A]/90 hover:border-[#2FE29B]/70 hover:bg-[#0E2922] text-white font-body text-[14px] font-semibold transition-colors duration-150"
          >
            Sign In
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2FE29B] hover:bg-[#49EBAA] text-[#041510] font-body text-[14px] font-bold shadow-[0_0_24px_rgba(47,226,155,0.22)] transition-all duration-150"
          >
            <span>Get Started</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="lg:hidden w-10 h-10 rounded-lg border border-emerald-400/30 bg-[#0A1F1A] text-white flex items-center justify-center hover:border-[#2FE29B]"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileMenuOpen ? (
        <div className="lg:hidden border-t border-emerald-400/15 bg-[#071814] px-5 py-4 flex flex-col gap-3">
          <nav aria-label="Mobile landing navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.id);
                }}
                className={`px-3 py-2.5 rounded-lg font-body text-[15px] font-semibold transition-colors ${
                  activeSection === item.id
                    ? 'bg-[#0E2B23] text-[#2FE29B]'
                    : 'text-[#C2D6CE] hover:bg-[#0B221C] hover:text-white'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-emerald-400/15">
            <Link
              to="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2.5 rounded-lg border border-emerald-400/30 bg-[#0A1F1A] text-white font-body text-[14px] font-semibold text-center"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2.5 rounded-lg bg-[#2FE29B] text-[#041510] font-body text-[14px] font-bold text-center inline-flex items-center justify-center gap-1.5"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
