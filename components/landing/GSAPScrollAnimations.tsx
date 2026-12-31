"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const BLOCKS = [
  "service-card", "process-step", "process-image", "platform-card", "project-card",
  "showcase-image", "showcase-chip", "metrics-card", "footer-col",
  "cta-badge", "cta-title", "cta-sub", "cta-buttons",
].map((name) => `[data-gsap='${name}']`).join(",");

/**
 * The single owner of scroll reveals on the landing page (elements opt in with data-gsap),
 * plus the pointer spotlight on `.spotlight` cards.
 */
export default function GSAPScrollAnimations() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const headingParts = "[data-gsap='section-heading'] > *";
      gsap.set(headingParts, { y: 44, autoAlpha: 0, filter: "blur(10px)" });
      gsap.set(BLOCKS, { y: 56, autoAlpha: 0 });

      const reveal = (targets: string, vars: gsap.TweenVars) =>
        ScrollTrigger.batch(targets, {
          start: "top 90%",
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, {
              y: 0,
              autoAlpha: 1,
              duration: 1.1,
              ease: "expo.out",
              stagger: 0.09,
              overwrite: true,
              ...vars,
            }),
        });

      reveal(headingParts, { filter: "blur(0px)", clearProps: "transform,opacity,visibility,filter" });
      reveal(BLOCKS, { clearProps: "transform,opacity,visibility" });
    });

    const handlePointer = (e: PointerEvent) => {
      const card = (e.target as Element).closest?.<HTMLElement>(".spotlight");
      if (!card) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - box.left}px`);
      card.style.setProperty("--my", `${e.clientY - box.top}px`);
    };
    document.addEventListener("pointermove", handlePointer, { passive: true });

    return () => {
      media.revert();
      document.removeEventListener("pointermove", handlePointer);
    };
  }, []);

  return null;
}
