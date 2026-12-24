import { useCallback, useEffect, useState } from 'react';
import { LandingAmbientBackdrop } from '@/components/landing/LandingAmbientBackdrop';
import { LandingExtendedSections } from '@/components/landing/LandingExtendedSections';
import { LandingFeatureStrips } from '@/components/landing/LandingFeatureStrips';
import { LandingHeader } from '@/components/landing/LandingHeader';
import { LandingHero } from '@/components/landing/LandingHero';
import { cn } from '@/utils/cn';

const SECTION_IDS = ['home', 'features', 'how-it-works', 'why-sthalsync', 'contact'] as const;

export function LandingPage() {
  const [activeSection, setActiveSection] = useState<string>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const scrollToSection = useCallback((sectionId: string) => {
    setActiveSection(sectionId);
    if (sectionId === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observers: IntersectionObserver[] = [];

    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setActiveSection(id);
            }
          });
        },
        { rootMargin: '-35% 0px -50% 0px', threshold: 0 }
      );
      obs.observe(el);
      observers.push(obs);
    });

    return () => {
      observers.forEach((obs) => obs.disconnect());
    };
  }, []);

  return (
    <div className="relative min-h-screen w-full bg-[#F5FAF7] dark:bg-[#080F17] text-[#172B21] dark:text-[#F4F8FC] font-aurora-body antialiased overflow-x-clip selection:bg-brand-emerald/25 transition-colors duration-200">
      <LandingAmbientBackdrop />

      <LandingHeader
        activeSection={activeSection}
        onNavigateSection={scrollToSection}
        onMobileMenuOpenChange={setMobileMenuOpen}
      />

      <main
        className={cn(
          'relative z-10 transition-opacity duration-200',
          mobileMenuOpen && 'lg:opacity-100 opacity-35'
        )}
      >
        <LandingHero onSeeHowItWorks={() => scrollToSection('how-it-works')} />
        <LandingFeatureStrips />
        <LandingExtendedSections />
      </main>
    </div>
  );
}
