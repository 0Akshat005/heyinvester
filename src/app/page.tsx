import HeroSection from '@/components/home/HeroSection';
import VideoIntroSection from '@/components/home/VideoIntroSection';
import AvailableProperties from '@/components/home/AvailableProperties';
import UpcomingProjectsSection from '@/components/home/UpcomingProjectsSection';
import ExploreCorridors from '@/components/home/ExploreCorridors';
import WhyHeyInvestor from '@/components/home/WhyHeyInvestor';
import AdvisoryTrustSection from '@/components/home/AdvisoryTrustSection';
import TestimonialsSection from '@/components/home/TestimonialsSection';
import FinalCtaSection from '@/components/home/FinalCtaSection';
import { getSiteSettings } from "@/actions/settings";
import { getPublicHeroSlides, getUpcomingProjects } from "@/lib/public-data";

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [slides, settings, upcomingProjects] = await Promise.all([
    getPublicHeroSlides(),
    getSiteSettings(),
    getUpcomingProjects(),
  ]);

  return (
    <>
      {/* 01 Full-Screen Cinematic Hero */}
      <HeroSection slides={slides} interval={settings.heroSliderInterval ?? 2500} />

      {/* NEW: SECTION - WHY CHOOSE US (VIDEO INTRO) */}
      <VideoIntroSection />

      {/* NEW: SECTION 1 — AVAILABLE PROPERTIES */}
      <AvailableProperties />

      {/* SECTION 2 — UPCOMING PROJECTS (DYNAMIC MULTI-PROJECT) */}
      {upcomingProjects.length > 0 && (
        <UpcomingProjectsSection
          projects={upcomingProjects}
          whatsappNumber={settings.whatsapp}
        />
      )}

      {/* TESTIMONIALS SECTION (HORIZONTAL SCROLL GOOGLE REVIEWS) */}
      <TestimonialsSection />

      {/* NEW: SECTION 3 — EXPLORE BY CORRIDOR */}
      <ExploreCorridors />

      {/* 09 Leadership & Advisory Trust */}
      <AdvisoryTrustSection />

      {/* NEW: SECTION 4 — WHY HEY INVESTOR */}
      <WhyHeyInvestor />

      {/* 10 Final Luxury CTA */}
      <FinalCtaSection />
    </>
  );
}
