"use client";

import React, { useRef } from "react";
import { motion, transform, useScroll, useTransform, type MotionValue } from "framer-motion";

// The samurai behind this section is driven by TURN_KEYS in ThreeBackground.
// The fade ranges below match the moments where he holds still there.
const STOPS = [
  {
    kanji: "兜",
    part: "Kabuto · Helmet",
    title: "We plan first.",
    text: "Every project starts with the goal, the audience and the structure.",
    at: [0, 0.01, 0.25, 0.33],
    opacity: [1, 1, 1, 0],
  },
  {
    kanji: "胴",
    part: "Dō · Armour",
    title: "We build it solid.",
    text: "Clean code that is checked on phones and desktops, and holds up after launch.",
    at: [0.33, 0.42, 0.58, 0.66],
    opacity: [0, 1, 1, 0],
  },
  {
    kanji: "刀",
    part: "Katana",
    title: "We finish sharp.",
    text: "Motion, speed and small details are refined before anything ships.",
    at: [0.66, 0.74, 0.9, 0.97],
    opacity: [0, 1, 1, 0],
  },
];

function Stop({ progress, stop }: { progress: MotionValue<number>; stop: (typeof STOPS)[number] }) {
  // Computed in JavaScript: framer's native scroll-timeline shortcut did not follow these ranges
  const opacity = useTransform(progress, (value) => transform(value, stop.at, stop.opacity));
  const y = useTransform(opacity, (value) => (1 - value) * 24);

  return (
    <motion.div style={{ opacity, y }} className="col-start-1 row-start-1 max-w-md">
      <div className="flex items-center gap-4">
        <span className="shrink-0 whitespace-nowrap text-4xl text-emerald-400">{stop.kanji}</span>
        <span className="text-[11px] font-mono uppercase tracking-[0.3em] text-white/50">{stop.part}</span>
      </div>
      <h2 className="mt-5 text-3xl sm:text-5xl font-black tracking-tight text-white">{stop.title}</h2>
      <p className="mt-4 text-base sm:text-lg leading-relaxed text-white/60">{stop.text}</p>
    </motion.div>
  );
}

export default function TurntableSection() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  return (
    <section ref={ref} aria-label="The samurai from every side" className="relative h-[420vh]">
      <div className="sticky top-0 h-[100dvh] overflow-hidden">
        {/* keeps the text readable where it sits over the figure on phones */}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black via-black/70 to-transparent md:hidden" />
        <div className="relative mx-auto flex h-full max-w-7xl items-end px-6 pb-16 md:items-center md:pb-0 lg:px-8">
          <div className="grid [text-shadow:0_2px_24px_rgb(0_0_0/0.9)]">
            {STOPS.map((stop) => (
              <Stop key={stop.part} progress={scrollYProgress} stop={stop} />
            ))}
          </div>
        </div>
        <p className="absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-mono uppercase tracking-[0.3em] text-white/40">
          Drag to turn
        </p>
      </div>
    </section>
  );
}
