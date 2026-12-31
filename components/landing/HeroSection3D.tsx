"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  useMotionTemplate,
} from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { ChevronRight, ArrowUpRight, Menu, X, Sparkles, Briefcase } from "lucide-react";
import MagneticButton from "@/components/landing/MagneticButton";
import { cinematic, hoverSpring, luxuryEase } from "@/lib/animations";
import { useIntroDone } from "@/lib/intro";

export default function HeroSection3D() {
  const { data: session } = useSession();
  const shouldReduceMotion = useReducedMotion();
  const { scrollY } = useScroll();

  const navBlur = useTransform(scrollY, [0, 80], [0, 20]);
  const navBorderOpacity = useTransform(scrollY, [0, 80], [0, 1]);
  const navBgOpacity = useTransform(scrollY, [0, 80], [0, 0.9]);

  const navBackdrop = useMotionTemplate`blur(${navBlur}px)`;

  const ready = useIntroDone();
  const heroY = useTransform(scrollY, [0, 700], [0, -120]);
  const heroOpacity = useTransform(scrollY, [100, 600], [1, 0]);
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 28 },
    animate: ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 28 },
    transition: { duration: 1, delay, ease: luxuryEase },
  });

  const [showHeader, setShowHeader] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => setHasLoaded(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hasLoaded) return;
    return scrollY.on("change", (latest) => {
      if (latest < 50) {
        setShowHeader(true);
      } else {
        const diff = latest - lastScrollY.current;
        if (diff > 15) {
          setShowHeader(false);
        } else if (diff < -15) {
          setShowHeader(true);
        }
      }
      lastScrollY.current = latest;
    });
  }, [scrollY, hasLoaded]);

  return (
    <>
      <motion.header
        initial={{ y: -80, opacity: 0 }}
        animate={
          !hasLoaded
            ? { y: 0, opacity: 1 }
            : showHeader
            ? { y: 0, opacity: 1 }
            : { y: -100, opacity: 0 }
        }
        transition={
          !hasLoaded
            ? { ...cinematic, delay: 0.05 }
            : { duration: 0.3, ease: "easeInOut" }
        }
        style={{
          backdropFilter: navBackdrop,
        }}
        className="fixed top-0 z-50 w-full"
      >
        <motion.div
          style={{ opacity: navBgOpacity }}
          className="absolute inset-0 bg-background pointer-events-none -z-10"
        />
        <motion.div
          style={{ opacity: navBorderOpacity }}
          className="absolute bottom-0 left-0 right-0 h-[1px] bg-border pointer-events-none -z-10"
        />
        <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-3 md:py-4 flex items-center justify-between relative z-10">
          <Link href="/" className="flex items-center space-x-2 md:space-x-3 group">
            <motion.div
              whileHover={{ scale: shouldReduceMotion ? 1 : 1.05 }}
              whileTap={{ scale: shouldReduceMotion ? 1 : 0.96 }}
              transition={hoverSpring}
              className="relative w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl overflow-hidden shadow-lg shadow-emerald-500/25 shrink-0"
            >
              <Image src="/shogun-logo.png" alt="Shogun Logo" fill className="object-cover" />
              <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
            </motion.div>
            <span className="text-base md:text-lg font-black tracking-wider text-foreground font-sans">
              SHOGUN<span className="text-emerald-500">.</span>
            </span>
            <span className="hidden lg:inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              AGENCY
            </span>
          </Link>

          <nav className="hidden md:flex items-center space-x-6 lg:space-x-10 text-[10px] font-black uppercase tracking-[0.18em] text-foreground/50">
            {["Services", "Process", "Platforms", "Work", "Contact"].map((item) => (
              <Link
                key={item}
                href={`#${item.toLowerCase()}`}
                className="nav-link-underline hover:text-emerald-400 transition-colors duration-200"
              >
                {item}
              </Link>
            ))}
          </nav>

          <div className="flex items-center space-x-2 md:space-x-4 shrink-0">
            {session ? (
              <MagneticButton strength={0.25}>
                <Link
                  href="/dashboard"
                  className="btn-shimmer bg-emerald-500 hover:bg-emerald-400 text-black px-3.5 py-1.5 md:px-6 md:py-2.5 rounded-lg md:rounded-xl text-[10px] md:text-xs font-black uppercase tracking-wider transition-colors duration-200 inline-flex items-center gap-1 md:gap-1.5 whitespace-nowrap"
                >
                  Dashboard <ArrowUpRight className="w-3 h-3 md:w-3.5 md:h-3.5 stroke-[2.5]" />
                </Link>
              </MagneticButton>
            ) : (
              <Link
                href="/login"
                className="text-[10px] md:text-xs font-black uppercase tracking-wider text-foreground/60 hover:text-foreground transition-colors duration-200 whitespace-nowrap hidden sm:inline-block"
              >
                Login
              </Link>
            )}

            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg bg-white/5 hover:bg-white/10 text-foreground border border-white/10 transition-colors"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="md:hidden absolute top-full left-0 right-0 bg-background/95 backdrop-blur-2xl border-b border-border p-6 shadow-2xl flex flex-col gap-4 z-50"
          >
            <div className="flex flex-col space-y-3">
              {["Services", "Process", "Platforms", "Work", "Contact"].map((item) => (
                <Link
                  key={item}
                  href={`#${item.toLowerCase()}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-sm font-black uppercase tracking-[0.2em] text-foreground/70 hover:text-emerald-400 transition-colors py-2 border-b border-white/5"
                >
                  {item}
                </Link>
              ))}
            </div>
            {!session && (
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-2 text-center text-xs font-black uppercase tracking-wider py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black transition-colors"
              >
                Login to Dashboard
              </Link>
            )}
          </motion.div>
        )}
      </motion.header>

      <section className="relative w-full min-h-[100svh] flex items-end md:items-center pointer-events-none">
        {/* Keeps the headline readable over the 3D scene */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent md:bg-gradient-to-r md:from-black/70 md:via-black/20" />

        <motion.div
          style={shouldReduceMotion ? undefined : { y: heroY, opacity: heroOpacity }}
          className="relative z-10 w-full max-w-7xl mx-auto px-6 lg:px-8 pt-28 pb-28 md:pb-20"
        >
          <motion.div {...rise(0)} className="flex items-center gap-4">
            <span lang="ja" className="shrink-0 whitespace-nowrap text-emerald-400 text-lg font-black">将軍</span>
            <span className="h-px w-12 shrink-0 bg-emerald-400/50" />
            <p className="text-[10px] md:text-xs tracking-[0.35em] text-white/80 uppercase font-medium">
              A New Dimension of Quality
            </p>
          </motion.div>

          <h1
            aria-label="Shogun"
            className="mt-5 flex text-[clamp(4rem,12vw,11.5rem)] font-black uppercase leading-[0.9] tracking-[-0.05em] text-white"
          >
            {"SHOGUN".split("").map((letter, i) => (
              <span key={i} aria-hidden="true" className="inline-block overflow-hidden pr-[0.02em] pb-[0.04em]">
                <motion.span
                  className="inline-block bg-gradient-to-b from-white via-white to-emerald-200/70 bg-clip-text text-transparent pr-[0.02em]"
                  initial={{ y: "110%" }}
                  animate={{ y: ready ? "0%" : "110%" }}
                  transition={{ duration: 1.2, delay: 0.1 + i * 0.07, ease: luxuryEase }}
                >
                  {letter}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p {...rise(0.55)} className="mt-6 max-w-[34ch] text-xl md:text-3xl font-light leading-snug tracking-tight text-white/85">
            Premium digital products on <span className="text-emerald-400 font-medium">Shopify, Squarespace, React</span>{" "}&amp; more.
          </motion.p>

          <motion.div {...rise(0.7)} className="mt-9 flex flex-wrap items-center gap-3 md:gap-4 pointer-events-auto">
            <MagneticButton strength={0.2}>
              <Link
                href="#work"
                className="btn-shimmer px-8 py-4 rounded-full bg-emerald-400 hover:bg-emerald-300 text-black text-xs font-black uppercase tracking-[0.15em] transition-colors shadow-[0_0_50px_-8px_rgba(52,245,176,0.7)] inline-flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Explore Work
              </Link>
            </MagneticButton>
            <MagneticButton strength={0.2}>
              <Link
                href="#contact"
                className="px-8 py-4 rounded-full bg-white/[0.04] hover:bg-white/[0.1] text-white border border-white/15 hover:border-emerald-400/50 text-xs font-black uppercase tracking-[0.15em] transition-colors inline-flex items-center gap-2 backdrop-blur-md"
              >
                <Briefcase className="w-4 h-4 text-emerald-400" />
                Get In Touch
              </Link>
            </MagneticButton>
          </motion.div>

          <motion.dl {...rise(0.85)} className="mt-14 flex divide-x divide-white/10">
            {[
              { value: "547+", label: "Projects Delivered" },
              { value: "5.0★", label: "Fiverr Rating" },
              { value: "6", label: "Specialisations" },
            ].map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse px-4 md:px-8 first:pl-0">
                <dt className="mt-1 text-[9px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-white/45">{stat.label}</dt>
                <dd className="text-2xl md:text-4xl font-black tracking-tight text-white tabular-nums">{stat.value}</dd>
              </div>
            ))}
          </motion.dl>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: ready ? 1 : 0 }}
          transition={{ duration: 1, delay: 1.4 }}
          className="hidden md:flex absolute bottom-8 right-10 z-10 flex-col items-center gap-3"
        >
          <span className="text-[9px] uppercase tracking-[0.4em] text-white/50 [writing-mode:vertical-rl]">Scroll</span>
          <span className="relative h-14 w-px overflow-hidden bg-white/10">
            <motion.span
              className="absolute inset-x-0 h-1/2 bg-emerald-400"
              animate={shouldReduceMotion ? undefined : { y: ["-100%", "200%"] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            />
          </span>
        </motion.div>
      </section>
    </>
  );
}
