"use client";

import React, { useEffect, useState } from "react";
import { trackEvent } from "@/components/public/AnalyticsBeacon";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { X, ArrowUpRight, Sparkles } from "lucide-react";
import { CraveLogo } from "@/components/brand/CraveLogo";
import {
  BurgerDoodle,
  FriesDoodle,
  PizzaDoodle,
  ShakeDoodle,
} from "@/components/brand/FoodDoodles";
import type { NavigationLinkRecord } from "@/types/database";

import { hasHomeTarget, type HomeKey } from "@/lib/home-layout";

interface FloatingNavbarProps {
  visible: HomeKey[];
  navLinks: NavigationLinkRecord[];
  primaryRed?: string;
}

export function FloatingNavbar({
  visible,
  navLinks,
  primaryRed = "#D51519",
}: FloatingNavbarProps) {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (open) return;

    // Clamp mobile overscroll and ignore tiny reversals from a finger or trackpad.
    const position = () => Math.max(0, Math.min(window.scrollY,
      document.documentElement.scrollHeight - window.innerHeight));
    let anchor = position();
    const onScroll = () => {
      const y = position();
      if (y > 0 && Math.abs(y - anchor) < 8) return;
      setHidden(y > anchor);
      anchor = y;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [open]);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const showOrder = visible.includes("ordering");
  const overlayLinks = navLinks.filter(l => l.is_visible && hasHomeTarget(l.href, visible));

  return (
    <>
      <header
        data-hidden={hidden && !open}
        onFocusCapture={() => setHidden(false)}
        className="peer/navbar fixed top-3 sm:top-5 left-0 right-0 z-50 px-3 sm:px-6 pointer-events-none transition-transform duration-200 ease-out motion-reduce:transition-none data-[hidden=true]:-translate-y-[calc(100%+2rem)]"
      >
        <nav
          aria-label="Primary navigation"
          className="mx-auto max-w-[1320px] bg-[#000000] text-[#FFF9E7] rounded-xl sm:rounded-2xl px-4 sm:px-6 h-14 sm:h-[66px] flex items-center justify-between shadow-[0_8px_0_rgba(0,0,0,0.18)] border border-white/10 pointer-events-auto"
        >
          <Link
            href="/"
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF9E7] rounded-md"
            aria-label="The Crave Club Home"
          >
            <CraveLogo variant="nav" />
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-4">
            {showOrder && <Link
              href="/#order"
              className="hidden md:inline-flex items-center gap-1.5 font-display text-sm tracking-wide text-[#FFF9E7] hover:text-[#D51519] transition-colors px-3 py-1.5"
            >
              ORDER NOW
              <ArrowUpRight className="w-4 h-4" />
            </Link>}

            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              aria-controls="fullscreen-menu-overlay"
              className="font-display bg-[#FFF9E7] hover:bg-white text-base sm:text-lg tracking-wider px-5 sm:px-6 py-1.5 sm:py-2 rounded-md sm:rounded-lg cursor-pointer transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF9E7]"
              style={{ color: primaryRed }}
            >
              MENU
            </button>
          </div>
        </nav>
      </header>

      {/* Fullscreen Immersive Navigation Overlay */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="fullscreen-menu-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation menu"
            initial={{ opacity: 0, clipPath: "circle(0% at 92% 4%)" }}
            animate={{ opacity: 1, clipPath: "circle(150% at 92% 4%)" }}
            exit={{ opacity: 0, clipPath: "circle(0% at 92% 4%)" }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[70] flex flex-col justify-between overflow-y-auto px-5 sm:px-10 py-6"
            style={{ backgroundColor: "#000000", color: "#FFF9E7" }}
          >
            {/* Overlay Top Bar */}
            <div className="mx-auto w-full max-w-[1320px] flex items-center justify-between">
              <Link href="/" onClick={() => setOpen(false)}>
                <CraveLogo variant="nav" />
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="font-display inline-flex items-center gap-2 bg-[#FFF9E7] text-[#000000] px-4 py-2 rounded-lg text-base tracking-wider cursor-pointer hover:bg-[#D51519] hover:text-[#FFF9E7] transition-colors"
                aria-label="Close navigation menu"
              >
                CLOSE <X className="w-5 h-5" />
              </button>
            </div>

            {/* Links + Decorative Doodles */}
            <div className="mx-auto w-full max-w-[1320px] grid lg:grid-cols-12 gap-10 items-center my-8">
              <div className="lg:col-span-8 flex flex-col gap-2 sm:gap-3">
                {overlayLinks.map((link, idx) => (
                  <motion.div
                    key={link.id}
                    initial={{ opacity: 0, x: -32 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.08 + idx * 0.05, duration: 0.35 }}
                  >
                    <Link
                      href={link.href}
                      onClick={() => setOpen(false)}
                      className="group inline-flex items-baseline gap-3 sm:gap-4 font-display text-[#FFF9E7] hover:text-[#D51519] transition-colors leading-[0.95]"
                      style={{ fontSize: "clamp(2.5rem, 6.2vw, 5.2rem)" }}
                    >
                      <span className="text-sm sm:text-base font-sans font-bold text-[#D51519] tracking-widest">
                        0{idx + 1}
                      </span>
                      <span className="group-hover:translate-x-2 transition-transform">
                        {link.label}
                      </span>
                      {link.badge_text && (
                        <span className="font-sans text-[11px] sm:text-xs font-extrabold uppercase tracking-wider bg-[#D51519] text-[#FFF9E7] px-2.5 py-1 rounded-full self-center -rotate-3">
                          {link.badge_text}
                        </span>
                      )}
                    </Link>
                  </motion.div>
                ))}
              </div>

              <div className="hidden lg:flex lg:col-span-4 flex-col items-center justify-center gap-6 bg-[#D51519] text-[#FFF9E7] p-8 rounded-2xl border-2 border-[#FFF9E7] rotate-2">
                <div className="grid grid-cols-2 gap-4">
                  <BurgerDoodle className="w-16 h-16" />
                  <PizzaDoodle className="w-16 h-16" />
                  <FriesDoodle className="w-16 h-16" />
                  <ShakeDoodle className="w-16 h-16" />
                </div>
                <p className="font-display text-3xl text-center leading-none">
                  YOUR CRAVINGS. OUR OBSESSION.
                </p>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest">
                  <Sparkles className="w-4 h-4" />
                  Gurugram, Haryana
                </div>
                <Link
                  href="/menu"
                  onClick={() => setOpen(false)}
                  className="font-display w-full text-center bg-[#000000] text-[#FFF9E7] py-3 rounded-lg text-xl tracking-wide hover:bg-[#FFF9E7] hover:text-[#000000] transition-colors"
                >
                  EXPLORE FULL MENU
                </Link>
              </div>
            </div>

            {/* Overlay Footer */}
            <div className="mx-auto w-full max-w-[1320px] flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5 text-xs uppercase tracking-widest text-[#FFF9E7]/70">
              <span>Dine-in • Takeaway • Online Delivery</span>
              <div className="flex items-center gap-4">
                <a
                  href="/api/menu-pdf"
                  onClick={() => {
                    void trackEvent("pdf_download", "/navigation", "The-Crave-Club-Menu.pdf");
                    setOpen(false);
                  }}
                  className="hover:text-[#FFF9E7] underline underline-offset-4"
                >
                  Download PDF Menu
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
