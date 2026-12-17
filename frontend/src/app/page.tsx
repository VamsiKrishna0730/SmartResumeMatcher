import { FaqSection } from "@/components/features/landing/faq-section";
import { FeatureShowcase } from "@/components/features/landing/feature-showcase";
import { HowMiniWorks } from "@/components/features/landing/how-mini-works";
import { LandingHero } from "@/components/features/landing/landing-hero";
import { PrivacySection } from "@/components/features/landing/privacy-section";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicNavbar } from "@/components/layout/public-navbar";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-canvas text-foreground">
      <PublicNavbar />
      <main>
        <LandingHero />
        <HowMiniWorks />
        <FeatureShowcase />
        <PrivacySection />
        <FaqSection />
      </main>
      <PublicFooter />
    </div>
  );
}
