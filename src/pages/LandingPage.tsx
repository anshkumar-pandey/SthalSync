import { useCallback, useState } from 'react';
import { LandingExtendedSections } from '@/components/landing/LandingExtendedSections';
import { LandingFeatureStrips } from '@/components/landing/LandingFeatureStrips';
import { LandingHeader } from '@/components/landing/LandingHeader';
import { LandingHero } from '@/components/landing/LandingHero';

export function LandingPage() {
  const [activeSection, setActiveSection] = useState<string>('home');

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

  return (
    <div className="min-h-screen w-full bg-[#061310] text-white antialiased overflow-x-clip selection:bg-[#2FE29B] selection:text-[#041510]">
      <LandingHeader
        activeSection={activeSection}
        onNavigateSection={scrollToSection}
      />

      <main>
        <LandingHero onSeeHowItWorks={() => scrollToSection('how-it-works')} />
        <LandingFeatureStrips />
        <LandingExtendedSections />
      </main>
    </div>
  );
}
