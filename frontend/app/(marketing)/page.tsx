import { LandingHero } from "@/components/landing/landing-hero";
import { FeatureGrid } from "@/components/landing/features/feature-grid";
import { DemoSection } from "@/components/landing/demo/demo-section";
import { HowItWorks } from "@/components/landing/how-it-works";
import { TechStack } from "@/components/landing/tech-stack";
import { Cta } from "@/components/landing/cta";

export default function LandingPage() {
  return (
    <>
      <LandingHero />
      <FeatureGrid />
      <DemoSection />
      <HowItWorks />
      <TechStack />
      <Cta />
    </>
  );
}
