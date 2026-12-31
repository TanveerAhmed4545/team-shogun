"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { motion, animate, useMotionValue, useTransform, type MotionValue } from "framer-motion";
import { finishIntro, isIntroDone } from "@/lib/intro";

// The cut runs from (0%, 62%) to (100%, 38%) of the screen
const HALVES = [
  { clip: "polygon(0 0, 100% 0, 100% 38%, 0 62%)", away: { x: "6%", y: "-105%" } },
  { clip: "polygon(0 62%, 100% 38%, 100% 100%, 0 100%)", away: { x: "-6%", y: "105%" } },
];

type Phase = "charge" | "slash" | "open" | "gone";

function Emblem({ label, barScale }: { label: MotionValue<string>; barScale: MotionValue<number> }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_center,#0a1a14_0%,#030605_60%)]">
      <motion.span
        initial={{ opacity: 0, scale: 1.15, filter: "blur(10px)" }}
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        transition={{ duration: 0.7 }}
        className="text-7xl md:text-9xl font-black text-emerald-400"
        lang="ja"
      >
        将軍
      </motion.span>
      <span className="mt-6 text-[11px] font-black uppercase tracking-[0.6em] text-white/70">Team Shogun</span>
      <div className="mt-10 h-px w-48 bg-white/10 overflow-hidden">
        <motion.div style={{ scaleX: barScale }} className="h-full w-full origin-left bg-emerald-400" />
      </div>
      <motion.span className="mt-4 font-mono text-[10px] tracking-[0.3em] text-white/40 tabular-nums">{label}</motion.span>
    </div>
  );
}

/** A katana, tip pointing right */
function Katana() {
  return (
    <svg viewBox="0 0 600 60" className="block w-full h-auto drop-shadow-[0_0_14px_rgba(52,245,176,0.9)]">
      <defs>
        <linearGradient id="blade-steel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#c9d6da" />
          <stop offset="1" stopColor="#6d8088" />
        </linearGradient>
      </defs>
      {/* blade */}
      <path d="M150 24 C300 22 450 18 598 8 C570 28 520 36 150 36 Z" fill="url(#blade-steel)" />
      <path d="M150 32 C320 32 480 28 570 20" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="1" fill="none" />
      {/* collar and guard */}
      <rect x="138" y="22" width="14" height="16" fill="#b48a45" />
      <ellipse cx="134" cy="30" rx="6" ry="24" fill="#b48a45" />
      {/* wrapped handle */}
      <rect x="14" y="22" width="114" height="16" rx="3" fill="#101614" />
      {[24, 42, 60, 78, 96].map((x) => (
        <path key={x} d={`M${x} 30 l9 -8 l9 8 l-9 8 Z`} fill="#34f5b0" fillOpacity="0.55" />
      ))}
      <rect x="4" y="21" width="12" height="18" rx="3" fill="#b48a45" />
    </svg>
  );
}

export default function LoadingScreen() {
  const [phase, setPhase] = useState<Phase>("gone");
  const [angle, setAngle] = useState(0);
  const progress = useMotionValue(0);
  const label = useTransform(progress, (v) => String(Math.round(v)).padStart(3, "0"));
  const barScale = useTransform(progress, [0, 100], [0, 1]);

  // Plays on every full page load, but not when navigating back to the home page inside the app
  useLayoutEffect(() => {
    if (isIntroDone()) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishIntro();
      return;
    }
    setAngle(Math.atan2(-0.24 * window.innerHeight, window.innerWidth) * (180 / Math.PI));
    setPhase("charge");
  }, []);

  useEffect(() => {
    if (phase === "charge") {
      const controls = animate(progress, 100, {
        duration: 1.3,
        ease: [0.65, 0, 0.35, 1],
        onComplete: () => setPhase("slash"),
      });
      return () => controls.stop();
    }
    if (phase === "slash") {
      const timer = setTimeout(() => setPhase("open"), 520);
      return () => clearTimeout(timer);
    }
    if (phase === "open") {
      finishIntro();
      const timer = setTimeout(() => setPhase("gone"), 1100);
      return () => clearTimeout(timer);
    }
  }, [phase, progress]);

  useEffect(() => {
    const skip = () => setPhase((p) => (p === "charge" || p === "slash" ? "open" : p));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && skip();
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", skip);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", skip);
    };
  }, []);

  if (phase === "gone") return null;
  const cut = phase !== "charge";
  const open = phase === "open";

  return (
    <div
      className={`fixed inset-0 z-[9999] overflow-hidden select-none ${open ? "pointer-events-none" : "cursor-pointer"}`}
      role="status"
      aria-label="Loading Team Shogun"
    >
      {HALVES.map((half) => (
        <motion.div
          key={half.clip}
          className="absolute inset-0"
          animate={open ? half.away : { x: "0%", y: "0%" }}
          transition={{ duration: 1, ease: [0.76, 0, 0.24, 1] }}
        >
          <div className="absolute inset-0" style={{ clipPath: half.clip }}>
            <Emblem label={label} barScale={barScale} />
          </div>
          {/* glowing edge that travels with each half */}
          {cut && (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible">
              <motion.line
                x1="0" y1="62" x2="100" y2="38"
                stroke="#b8ffe4" strokeWidth="2" vectorEffect="non-scaling-stroke"
                style={{ filter: "drop-shadow(0 0 10px #34f5b0)" }}
                initial={{ clipPath: "inset(-50% 100% -50% 0%)" }}
                animate={{ clipPath: "inset(-50% 0% -50% 0%)" }}
                transition={{ duration: 0.28, delay: 0.08, ease: [0.7, 0, 0.3, 1] }}
              />
            </svg>
          )}
        </motion.div>
      ))}

      {cut && !open && (
        <>
          <motion.div
            className="absolute w-[70vw] max-w-[760px]"
            style={{ x: "-50%", y: "-50%", rotate: angle }}
            initial={{ left: "-40%", top: "71.6%" }}
            animate={{ left: "140%", top: "28.4%" }}
            transition={{ duration: 0.48, ease: [0.6, 0, 0.4, 1] }}
          >
            <Katana />
          </motion.div>
          <motion.div
            className="absolute inset-0 bg-emerald-100 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.35, 0] }}
            transition={{ duration: 0.3, delay: 0.24 }}
          />
        </>
      )}
    </div>
  );
}
