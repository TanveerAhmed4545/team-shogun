import React from "react";
import LoadingScreen from "@/components/landing/LoadingScreen";
import ScrollProgress from "@/components/landing/ScrollProgress";
import GSAPScrollAnimations from "@/components/landing/GSAPScrollAnimations";
import PageWrapper from "@/components/landing/PageWrapper";
import HeroSection3D from "@/components/landing/HeroSection3D";
import PlatformSection, { PlatformMarquee } from "@/components/landing/PlatformSection";
import BentoGridSection from "@/components/landing/BentoGridSection";
import ProcessSection from "@/components/landing/ProcessSection";
import ProjectsSection from "@/components/landing/ProjectsSection";
import ShowcaseSection from "@/components/landing/ShowcaseSection";
import MetricsSection from "@/components/landing/MetricsSection";
import TestimonialsSection from "@/components/landing/TestimonialsSection";
import FAQSection from "@/components/landing/FAQSection";
import InteractiveCTA from "@/components/landing/InteractiveCTA";
import FooterSection from "@/components/landing/FooterSection";
import ThreeBackground from "@/components/landing/ThreeBackground";
import TurntableSection from "@/components/landing/TurntableSection";

export const metadata = {
  title: "Team Shogun | Premium Digital Solutions",
  description: "Six specialisations. One agency. Built to an ultra-premium visual and technical standard.",
};

export default function Home() {
  return (
    <PageWrapper>
      {/* ─── Cinematic Loader, Scroll Progress & GSAP Controller ─── */}
      <LoadingScreen />
      <ScrollProgress />
      <GSAPScrollAnimations />

      {/* THREE.JS BACKGROUND FIXED BEHIND EVERYTHING */}
      <ThreeBackground />

      {/* CONTENT: each data-stage block tells the 3D scene how to pose */}
      <div className="min-h-[100dvh] text-foreground selection:bg-emerald-500/30 overflow-x-clip relative font-sans">
        <div data-stage="hero" className="touch-pan-y">
          <HeroSection3D />
        </div>

        <div data-stage="turn" className="relative z-10 w-full touch-pan-y">
          <TurntableSection />
        </div>

        <div data-stage="marquee" className="relative z-10 w-full">
          <PlatformMarquee />
        </div>

        <div data-stage="services" className="relative z-10 w-full">
          <BentoGridSection />
        </div>

        <div data-stage="process" className="relative z-10 w-full">
          <ProcessSection />
        </div>

        <div data-stage="platforms" className="relative z-10 w-full">
          <PlatformSection />
        </div>

        <div data-stage="work" className="relative z-10 w-full">
          <ProjectsSection />
        </div>

        <div data-stage="showcase" className="relative z-10 w-full">
          <ShowcaseSection />
        </div>

        <div data-stage="metrics" className="relative z-10 w-full">
          <MetricsSection />
        </div>

        <div data-stage="testimonials" className="relative z-10 w-full">
          <TestimonialsSection />
        </div>

        <div data-stage="faq" className="relative z-10 w-full">
          <FAQSection />
        </div>

        <div data-stage="contact" className="relative z-10 w-full border-t border-white/5 bg-gradient-to-b from-transparent via-black/40 to-black">
          <InteractiveCTA />
          <FooterSection />
        </div>
      </div>
    </PageWrapper>
  );
}
