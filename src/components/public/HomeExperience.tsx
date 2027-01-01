"use client";

import { PromotionBar, PromotionPopup } from "./Promotions";

import { visibleHomeKeys, type HomeKey } from "@/lib/home-layout";
import React, { useEffect, useRef } from "react";
import { homePhoto, placements } from "@/lib/media";
import Link from "next/link";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  ArrowUpRight,
  Download,
  ExternalLink,
  MapPin,
  Clock,
  Phone,
  Sparkles,
  Star,
} from "lucide-react";
import { CraveLogo } from "@/components/brand/CraveLogo";
import { StorefrontIllustration } from "@/components/brand/StorefrontIllustration";
import {
  BurgerDoodle,
  DietaryDot,
  FriesDoodle,
  HandArrow,
  PizzaDoodle,
  ScallopDivider,
  ShakeDoodle,
  StarburstBadge,
} from "@/components/brand/FoodDoodles";
import { FloatingNavbar } from "@/components/public/FloatingNavbar";
import { SiteFooter } from "@/components/public/SiteFooter";
import { StickyMobileBar } from "@/components/public/StickyMobileBar";
import { AnalyticsBeacon, trackEvent } from "@/components/public/AnalyticsBeacon";
import { buildWhatsAppUrl, formatINR, isSafeExternalUrl } from "@/lib/format";
import type { PublicSitePayload } from "@/types/database";

gsap.registerPlugin(ScrollTrigger);

export function HomeExperience({ data }: { data: PublicSitePayload }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { brand, store, categories, menuItems, combos, orderingPlatforms, promotions, reviews, sections, navLinks } =
    data;

  const primaryRed = brand.primary_red || "#D51519";
  const warmCream = brand.warm_cream || "#FFF9E7";

  const signatureItems = menuItems.filter((i) => i.is_signature).slice(0, 4);
  const displayCategories = categories.filter((c) => !c.is_signature_collection && c.slug !== "the-crave-box").slice(0, 10);
  const visible = visibleHomeKeys(sections);
  const showOrder = visible.includes("ordering");
  const layoutKey = visible.join(",");
  const visibleMap = new Map(sections.map((s) => [s.section_key, s]));

  const photos = placements.map(slot => homePhoto(visibleMap.get(slot.section), slot));
  const heroContent = (visibleMap.get("hero")?.published_content ?? {}) as Record<string, string>;
  const marqueeContent = (visibleMap.get("marquee")?.published_content ?? {}) as Record<string, string>;
  const catContent = (visibleMap.get("categories")?.published_content ?? {}) as Record<string, string>;
  const sigContent = (visibleMap.get("signatures")?.published_content ?? {}) as Record<string, string>;
  const comboContent = (visibleMap.get("combos")?.published_content ?? {}) as Record<string, string>;
  const aboutContent = (visibleMap.get("about")?.published_content ?? {}) as Record<string, string>;
  const reviewContent = (visibleMap.get("reviews")?.published_content ?? {}) as Record<string, string>;
  const orderContent = (visibleMap.get("ordering")?.published_content ?? {}) as Record<string, string>;
  const locContent = (visibleMap.get("location")?.published_content ?? {}) as Record<string, string>;

  const announcement = <PromotionBar promotions={promotions} placement="announcement" />;

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      // Subtle storefront parallax
      if (rootRef.current?.querySelector("#hero")) gsap.to(".hero-storefront-parallax", {
        y: -28,
        ease: "none",
        scrollTrigger: {
          trigger: "#hero",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      // Scroll-triggered reveal for editorial cards
      gsap.utils.toArray<HTMLElement>(".gsap-reveal").forEach((el) => {
        gsap.fromTo(
          el,
          { y: 36, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            ease: "power3.out",
            scrollTrigger: {
              trigger: el,
              start: "top 86%",
              once: true,
            },
          }
        );
      });
    }, rootRef);

    return () => ctx.revert();
  }, [layoutKey]);

  const marqueeText =
    marqueeContent.text || "BIG BITES. BOLD FLAVOURS. ZERO BORING FOOD.";

  const blocks: Record<HomeKey, () => React.ReactNode> = {
    hero: () => (
      <section
        id="hero"
        className="relative pt-24 sm:pt-28 md:pt-32 flex flex-col justify-between overflow-hidden"
        style={{ backgroundColor: primaryRed }}
      >
        <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-8 flex flex-col items-center text-center relative z-10">
          {visible[0] === "hero" && announcement}
          {/* Announcement badge — only shown in pre-launch mode, disappears when live */}
          {store.launch_status === "pre_launch" && store.announcement_text && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="mb-4 inline-flex items-center gap-2 bg-[#000000] text-[#FFF9E7] text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.14em] px-4 py-1.5 rounded-full"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#D51519]" />
              COMING SOON • {store.city.toUpperCase()}
            </motion.div>
          )}

          {/* Massive Cream Wordmark */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <CraveLogo variant="hero" />
          </motion.div>

          {/* Official Tagline */}
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.5 }}
            className="font-display text-[#FFF9E7] tracking-[0.04em] mt-2 sm:mt-3"
            style={{ fontSize: "clamp(1.1rem, 2.7vw, 2.15rem)" }}
          >
            {heroContent.tagline || brand.tagline}
          </motion.p>

          {/* Primary CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28, duration: 0.5 }}
            className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mt-5 sm:mt-6 relative z-20"
          >
            <Link
              href="/menu"
              className="font-display inline-flex items-center gap-2 bg-[#000000] text-[#FFF9E7] hover:bg-[#FFF9E7] hover:text-[#000000] px-6 sm:px-8 py-3 sm:py-3.5 rounded-xl text-lg sm:text-xl tracking-wide transition-all poster-shadow-cream active:translate-y-0.5"
            >
              {heroContent.primary_cta || "EXPLORE MENU"}
              <ArrowRight className="w-5 h-5" />
            </Link>
            {showOrder && <Link
              href="/#order"
              className="font-display inline-flex items-center gap-2 bg-[#FFF9E7] text-[#D51519] hover:bg-[#000000] hover:text-[#FFF9E7] px-6 sm:px-8 py-3 sm:py-3.5 rounded-xl text-lg sm:text-xl tracking-wide transition-all poster-shadow-black active:translate-y-0.5"
            >
              {heroContent.secondary_cta || "ORDER NOW"}
              <ArrowUpRight className="w-5 h-5" />
            </Link>}
          </motion.div>

          {/* Original Retro Hand-Drawn Storefront Illustration */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.36, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="hero-storefront-parallax w-full max-w-[820px] -mt-2 sm:-mt-5 -mb-5 sm:-mb-9 relative z-10 pointer-events-none"
          >
            <StorefrontIllustration signText="CRAVE CLUB" />
          </motion.div>
        </div>

        {/* Scalloped Cream Transition */}
        <ScallopDivider fill={warmCream} bg={primaryRed} className="relative z-20" />
      </section>
    ),

    marquee: () => (
      <section id="marquee"
        className="py-5 sm:py-7 border-b-4 border-[#000000] overflow-hidden"
        style={{ backgroundColor: warmCream }}
      >
        <div className="animate-marquee items-center gap-6 sm:gap-10">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="flex items-center gap-6 sm:gap-10 shrink-0 pr-6 sm:pr-10">
              <span
                className="font-display text-[#000000] whitespace-nowrap tracking-tight"
                style={{ fontSize: "clamp(2.2rem, 5.2vw, 4.4rem)" }}
              >
                {marqueeText}
              </span>
              <BurgerDoodle className="w-10 h-10 sm:w-14 sm:h-14 shrink-0" />
              <PizzaDoodle className="w-10 h-10 sm:w-14 sm:h-14 shrink-0" />
              <FriesDoodle className="w-10 h-10 sm:w-14 sm:h-14 shrink-0" />
              <ShakeDoodle className="w-10 h-10 sm:w-14 sm:h-14 shrink-0" />
            </div>
          ))}
        </div>
      </section>
    ),

    categories: () => (
      <section id="categories" style={{ backgroundColor: primaryRed }} className="relative text-[#FFF9E7]">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-8 pt-14 sm:pt-20 pb-16 sm:pb-24">
          <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 gsap-reveal">
            <p className="font-sans text-xs sm:text-sm font-extrabold uppercase tracking-[0.2em] text-[#FFF9E7]/90 mb-3">
              EXPLORE THE CLUB
            </p>
            <h2
              className="font-display text-[#FFF9E7] uppercase leading-[0.88]"
              style={{ fontSize: "clamp(2.8rem, 7.2vw, 6.2rem)" }}
            >
              {catContent.heading || "READY FOR A FLAVOR ADVENTURE?"}
            </h2>
            <p className="mt-4 text-base sm:text-lg text-[#FFF9E7]/90 font-medium max-w-xl mx-auto">
              {catContent.subheading || "Dive into bold tastes and playful bites crafted just for you."}
            </p>
            <div className="mt-6">
              <Link
                href="/menu"
                className="font-display inline-flex items-center gap-2 bg-[#000000] text-[#FFF9E7] px-6 py-3 rounded-xl text-lg tracking-wider hover:bg-[#FFF9E7] hover:text-[#000000] transition-colors"
              >
                DISCOVER ALL 12 CLUBS <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Unconventional Editorial Staggered Food Category Layout */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6">
            {displayCategories.map((cat, idx) => {
              const tilt = idx % 3 === 0 ? "-rotate-2" : idx % 3 === 1 ? "rotate-2" : "-rotate-1";
              return (
                <Link
                  key={cat.id}
                  href={`/menu?category=${cat.slug}`}
                  className={`gsap-reveal group relative flex flex-col items-center text-center bg-[#FFF9E7] text-[#000000] p-3.5 sm:p-4 rounded-2xl border-[3px] border-[#000000] poster-shadow-black transition-transform duration-300 hover:rotate-0 hover:-translate-y-2 ${tilt}`}
                >
                  <div className="w-full aspect-square rounded-xl overflow-hidden bg-white border-2 border-[#000000]/10 mb-3 flex items-center justify-center p-1.5">
                    {cat.image_url && (
                      <img
                        src={cat.image_url}
                        alt={cat.name}
                        className="w-full h-full object-contain food-cutout transition-transform duration-300 group-hover:scale-110"
                      />
                    )}
                  </div>
                  <span className="font-display text-lg sm:text-xl leading-none text-[#000000] group-hover:text-[#D51519] transition-colors">
                    {cat.name.replace("The ", "")}
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#D51519] mt-1">
                    {cat.tagline}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Bottom Scallop Back to Cream */}
        <ScallopDivider fill={warmCream} bg={primaryRed} />
      </section>
    ),

    signatures: () => (
      <>
      <section id="signatures" className="py-16 sm:py-24 relative paper-grain" style={{ backgroundColor: warmCream }}>
        <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 sm:mb-16 gsap-reveal">
            <div>
              <span className="inline-block bg-[#D51519] text-[#FFF9E7] font-display text-sm tracking-widest px-3 py-1 rounded-md -rotate-2 mb-3">
                CLUB EXCLUSIVES
              </span>
              <h2
                className="font-display text-[#000000] leading-[0.88]"
                style={{ fontSize: "clamp(2.8rem, 6.8vw, 5.8rem)" }}
              >
                {sigContent.heading || "NOT JUST FOOD. AN OBSESSION."}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <HandArrow className="hidden md:block w-16 h-10 -scale-x-100" color="#D51519" />
              <Link
                href="/menu?category=the-club-exclusives"
                className="font-display bg-[#000000] text-[#FFF9E7] hover:bg-[#D51519] px-5 py-3 rounded-xl text-base sm:text-lg tracking-wide transition-colors"
              >
                SEE ALL SIGNATURES
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-10">
            {signatureItems.map((item, idx) => {
              const isEven = idx % 2 === 0;
              return (
                <div
                  key={item.id}
                  className={`gsap-reveal relative rounded-3xl border-[3px] border-[#000000] p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6 poster-shadow-black transition-transform hover:-translate-y-1 ${
                    isEven ? "bg-[#000000] text-[#FFF9E7]" : "bg-[#D51519] text-[#FFF9E7]"
                  }`}
                >
                  {/* Floating Price Sticker */}
                  <StarburstBadge
                    text={formatINR(item.promo_price_paise ?? item.price_paise)}
                    bg={isEven ? "#D51519" : "#000000"}
                    color="#FFF9E7"
                    className="w-20 h-20 sm:w-24 sm:h-24 absolute -top-5 -right-4 sm:-right-6 z-20"
                  />

                  <div className="w-44 h-44 sm:w-52 sm:h-52 shrink-0 rounded-2xl bg-[#FFF9E7] border-[3px] border-[#000000] flex items-center justify-center p-2 overflow-hidden -rotate-2">
                    {item.image_url && (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-full h-full object-contain food-cutout"
                      />
                    )}
                  </div>

                  <div className="flex flex-col text-center sm:text-left">
                    <div className="flex items-center justify-center sm:justify-start gap-2 mb-2">
                      <DietaryDot dietary={item.dietary} />
                      <span className="text-[11px] font-extrabold uppercase tracking-widest opacity-85">
                        SIGNATURE #{idx + 1}
                      </span>
                    </div>
                    <h3 className="font-display text-3xl sm:text-4xl leading-[0.92] mb-2">
                      {item.name}
                    </h3>
                    <p className="text-sm text-[#FFF9E7]/85 leading-relaxed mb-4">
                      {item.short_description}
                    </p>
                    <Link
                      href={`/menu?q=${encodeURIComponent(item.name)}`}
                      className="font-display self-center sm:self-start inline-flex items-center gap-2 bg-[#FFF9E7] text-[#000000] hover:opacity-90 px-4 py-2 rounded-lg text-sm tracking-wide"
                    >
                      VIEW IN MENU <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Checkerboard Strip */}
      <div className="h-7 checkerboard-red-cream border-y-[3px] border-[#000000]" aria-hidden="true" />
      </>
    ),

    collage: () => (
      <section id="collage" className="py-16 sm:py-24 relative overflow-hidden" style={{ backgroundColor: warmCream }}>
        {/* Double Crossing Red Ribbon Tickers inspired by reference right panel */}
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 pointer-events-none select-none z-0">
          <div className="bg-[#D51519] text-[#FFF9E7] py-2 -rotate-2 overflow-hidden border-y-2 border-[#000000]">
            <div className="animate-marquee-fast font-display text-2xl sm:text-4xl tracking-wider whitespace-nowrap gap-8">
              {Array.from({ length: 8 }).map((_, i) => (
                <span key={i} className="pr-8">
                  CRAVINGS WELCOME HERE • GOOD FOOD. GOOD MOOD. • JOIN THE CLUB •
                </span>
              ))}
            </div>
          </div>
          <div className="bg-[#000000] text-[#FFF9E7] py-2 rotate-1 overflow-hidden border-y-2 border-[#000000] mt-2">
            <div className="animate-marquee-reverse font-display text-xl sm:text-3xl tracking-wider whitespace-nowrap gap-8">
              {Array.from({ length: 8 }).map((_, i) => (
                <span key={i} className="pr-8">
                  BURGER • PIZZA • MOMOS • FRIES • PASTA • SHAKES • COOLERS •
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-[1100px] px-4 sm:px-8 relative z-10 text-center">
          <p className="font-display text-[#000000] text-lg sm:text-xl tracking-widest mb-4">
            GOOD FOOD. GOOD MOOD.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6 items-center my-6">
            <div className="bg-[#FFF9E7] border-[3px] border-[#000000] p-3 rounded-2xl poster-shadow-black -rotate-3 animate-float">
              <img src={photos[0].src} alt={photos[0].alt} className="w-full aspect-square object-contain food-cutout" />
            </div>
            <div className="bg-[#FFF9E7] border-[3px] border-[#000000] p-3 rounded-2xl poster-shadow-red rotate-2 hidden sm:block">
              <img src={photos[1].src} alt={photos[1].alt} className="w-full aspect-square object-contain food-cutout" />
            </div>
            <div className="bg-[#FFF9E7] border-[3px] border-[#000000] p-3 rounded-2xl poster-shadow-black rotate-3 animate-float">
              <img src={photos[2].src} alt={photos[2].alt} className="w-full aspect-square object-contain food-cutout" />
            </div>
          </div>
          <p className="inline-block bg-[#000000] text-[#FFF9E7] font-display text-3xl sm:text-5xl px-6 py-3 rounded-xl rotate-1 poster-shadow-red mt-4">
            JOIN THE CLUB.
          </p>
        </div>
      </section>
    ),

    combos: () => (
      <section id="crave-box" className="py-16 sm:py-24 bg-[#000000] text-[#FFF9E7] relative">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
          <div className="text-center mb-12 sm:mb-16 gsap-reveal">
            <span className="inline-block bg-[#D51519] text-[#FFF9E7] font-display text-sm tracking-widest px-4 py-1 rounded-full mb-3">
              THE CRAVE BOX
            </span>
            <h2
              className="font-display text-[#FFF9E7] leading-[0.88]"
              style={{ fontSize: "clamp(2.8rem, 7vw, 6rem)" }}
            >
              {comboContent.heading || "MORE FOOD. MORE MOOD."}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#FFF9E7]/75 max-w-xl mx-auto">
              Combo boxes stacked with crowd favourites — built for solo binges, date nights and squad feasts.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {combos.map((combo, idx) => (
              <div
                key={combo.id}
                className="gsap-reveal bg-[#FFF9E7] text-[#000000] rounded-2xl border-[3px] border-[#D51519] p-5 flex flex-col justify-between poster-shadow-red hover:-translate-y-1 transition-transform"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-dashed border-[#000000]/25">
                    <span className="font-sans text-[11px] font-extrabold uppercase tracking-wider bg-[#000000] text-[#FFF9E7] px-2.5 py-0.5 rounded-full">
                      {combo.badge_text || `BOX 0${idx + 1}`}
                    </span>
                    <DietaryDot dietary={combo.dietary} />
                  </div>
                  <div className="flex items-start justify-between gap-3 mt-4">
                    <h3 className="font-display text-2xl sm:text-3xl leading-[0.95]">
                      {combo.name}
                    </h3>
                    <span className="font-display text-2xl sm:text-3xl text-[#D51519] shrink-0">
                      {formatINR(combo.promo_price_paise ?? combo.price_paise)}
                    </span>
                  </div>
                  <p className="text-sm text-[#000000]/80 mt-2.5 leading-relaxed">
                    {combo.description}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t-2 border-dashed border-[#000000]/25 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-[#000000]/55">
                    RECEIPT #{String(idx + 101)}
                  </span>
                  <Link
                    href="/menu?category=the-crave-box"
                    className="font-display text-sm text-[#D51519] hover:text-[#000000] inline-flex items-center gap-1"
                  >
                    VIEW DETAILS <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    ),

    about: () => (
      <section id="about" className="py-16 sm:py-24 relative paper-grain" style={{ backgroundColor: warmCream }}>
        <div className="mx-auto max-w-[1160px] px-4 sm:px-8 grid md:grid-cols-12 gap-10 items-center">
          <div className="md:col-span-7 gsap-reveal">
            <span className="inline-block bg-[#000000] text-[#FFF9E7] font-display text-xs tracking-widest px-3 py-1 rounded-md mb-4">
              OUR OBSESSION
            </span>
            <h2
              className="font-display text-[#D51519] leading-[0.88] mb-6"
              style={{ fontSize: "clamp(2.6rem, 6vw, 5rem)" }}
            >
              {aboutContent.heading || "LIFE'S TOO SHORT FOR BORING FOOD."}
            </h2>
            <p className="text-base sm:text-xl font-medium leading-relaxed text-[#000000]/90 max-w-2xl">
              {aboutContent.body ||
                "The Crave Club is built for people who take their cravings seriously. From crispy burgers and cheesy pizzas to loaded fries, refreshing coolers and indulgent shakes, we're here to make every bite worth coming back for."}
            </p>
            <p className="font-display text-2xl sm:text-3xl text-[#000000] mt-5">
              {brand.tagline}
            </p>
          </div>
          <div className="md:col-span-5 gsap-reveal flex justify-center">
            <div className="bg-[#D51519] border-[4px] border-[#000000] rounded-3xl p-6 poster-shadow-black rotate-2 max-w-xs w-full text-center text-[#FFF9E7]">
              <img
                src={photos[3].src} alt={photos[3].alt}
                className="w-48 h-48 mx-auto object-contain bg-[#FFF9E7] rounded-2xl p-2 border-[3px] border-[#000000] food-cutout -rotate-3 mb-4"
              />
              <p className="font-display text-3xl leading-none">
                DINE-IN • TAKEAWAY • DELIVERY
              </p>
              <p className="text-xs uppercase tracking-widest font-bold mt-2 opacity-85">
                {store.city}, {store.state}
              </p>
            </div>
          </div>
        </div>
      </section>
    ),

    reviews: () => (
      <section id="reviews" className="py-16 sm:py-24 border-t-4 border-[#000000]" style={{ backgroundColor: warmCream }}>
        <div className="mx-auto max-w-[1100px] px-4 sm:px-8 text-center">
          <h2
            className="font-display text-[#000000] leading-[0.9] mb-12 gsap-reveal"
            style={{ fontSize: "clamp(2.4rem, 5.5vw, 4.4rem)" }}
          >
            {reviewContent.heading || "REAL TALK FROM REAL FOODIES"}
          </h2>

          {reviews.length === 0 ? (
            <div className="relative flex flex-wrap justify-center items-center py-6 gap-4 sm:gap-0">
              <div className="w-60 sm:w-64 bg-[#000000] text-[#FFF9E7] p-6 rounded-2xl border-2 border-[#000000] -rotate-6 sm:-mr-6 z-10 poster-shadow-red">
                <p className="font-display text-2xl leading-tight">
                  REAL REVIEWS ONLY.
                </p>
                <p className="text-xs text-[#FFF9E7]/75 mt-2">
                  No fake ratings. No made-up quotes.
                </p>
              </div>
              <div className="w-72 sm:w-80 bg-[#D51519] text-[#FFF9E7] p-8 rounded-2xl border-[3px] border-[#000000] rotate-2 z-20 poster-shadow-black">
                <div className="flex justify-center gap-1 mb-3 opacity-90">
                  <Sparkles className="w-5 h-5" />
                </div>
                <p className="font-display text-3xl sm:text-4xl leading-[0.92]">
                  {reviewContent.empty_message || "THE CLUB IS JUST GETTING STARTED."}
                </p>
                <p className="text-xs uppercase tracking-widest font-bold mt-3 opacity-90">
                  BE OUR FIRST STORY IN GURUGRAM
                </p>
              </div>
              <div className="w-60 sm:w-64 bg-[#000000] text-[#FFF9E7] p-6 rounded-2xl border-2 border-[#000000] rotate-6 sm:-ml-6 z-10 poster-shadow-red">
                <p className="font-display text-2xl leading-tight">
                  FIRST BITE. HONEST HYPE.
                </p>
                <p className="text-xs text-[#FFF9E7]/75 mt-2">
                  Reviews appear here once verified by our team.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap justify-center items-stretch gap-5">
              {reviews.map((rev, idx) => (
                <div
                  key={rev.id}
                  className={`w-full sm:w-72 p-6 rounded-2xl border-[3px] border-[#000000] text-left text-[#FFF9E7] poster-shadow-black ${
                    rev.card_theme === "black" ? "bg-[#000000]" : "bg-[#D51519]"
                  } ${idx % 2 === 0 ? "-rotate-2" : "rotate-2"}`}
                >
                  {rev.rating && (
                    <div className="flex items-center gap-0.5 mb-2">
                      {Array.from({ length: rev.rating }).map((_, s) => (
                        <Star key={s} className="w-4 h-4 fill-[#FFF9E7] text-[#FFF9E7]" />
                      ))}
                    </div>
                  )}
                  <p className="text-sm font-semibold leading-relaxed mb-4">“{rev.quote}”</p>
                  <p className="font-display text-lg tracking-wide">{rev.customer_name}</p>
                  {rev.source && (
                    <p className="text-[10px] uppercase tracking-widest opacity-75">{rev.source}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    ),

    ordering: () => (
      <section
        id="order"
        style={{ backgroundColor: primaryRed }}
        className="text-[#FFF9E7] py-16 sm:py-24 relative"
      >
        <div className="mx-auto max-w-[1160px] px-4 sm:px-8 text-center">
          <h2
            className="font-display text-[#FFF9E7] leading-[0.86] gsap-reveal"
            style={{ fontSize: "clamp(3.2rem, 8.5vw, 7.2rem)" }}
          >
            {orderContent.heading || "HUNGRY YET?"}
          </h2>
          <p className="mt-4 text-base sm:text-xl font-semibold max-w-xl mx-auto text-[#FFF9E7]/90">
            Order directly on your favourite platform or download our complete menu to browse offline.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 max-w-3xl mx-auto mt-10">
            {orderingPlatforms.map((platform) => {
              const targetUrl =
                platform.platform_key === "whatsapp"
                  ? buildWhatsAppUrl(platform.whatsapp_number, platform.message_template)
                  : isSafeExternalUrl(platform.url)
                  ? platform.url
                  : null;
              const active = platform.is_enabled && Boolean(targetUrl);

              if (active && targetUrl) {
                return (
                  <a
                    key={platform.id}
                    href={targetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      const evt =
                        platform.platform_key === "swiggy"
                          ? "swiggy_click"
                          : platform.platform_key === "zomato"
                          ? "zomato_click"
                          : "whatsapp_click";
                      void trackEvent(evt, "/#order", platform.display_name);
                    }}
                    className="font-display bg-[#000000] text-[#FFF9E7] hover:bg-[#FFF9E7] hover:text-[#000000] p-5 rounded-2xl border-[3px] border-[#000000] poster-shadow-cream flex flex-col items-center justify-center gap-1.5 transition-colors"
                  >
                    <span className="text-2xl tracking-wide flex items-center gap-2">
                      {platform.display_name} <ExternalLink className="w-4 h-4" />
                    </span>
                    <span className="font-sans text-[11px] font-bold uppercase tracking-widest opacity-80">
                      {platform.button_label}
                    </span>
                  </a>
                );
              }

              return (
                <div
                  key={platform.id}
                  aria-disabled="true"
                  className="bg-[#000000]/35 text-[#FFF9E7]/85 p-5 rounded-2xl border-2 border-dashed border-[#FFF9E7]/45 flex flex-col items-center justify-center gap-1.5 select-none"
                >
                  <span className="font-display text-2xl tracking-wide">
                    {platform.display_name}
                  </span>
                  <span className="font-sans text-[11px] font-extrabold uppercase tracking-widest bg-[#FFF9E7] text-[#D51519] px-2.5 py-0.5 rounded-full">
                    COMING SOON
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/menu"
              className="font-display bg-[#FFF9E7] text-[#000000] hover:bg-[#000000] hover:text-[#FFF9E7] px-6 py-3 rounded-xl text-lg transition-colors poster-shadow-black"
            >
              EXPLORE FULL MENU
            </Link>
            <a
              href="/api/menu-pdf"
              onClick={() => void trackEvent("pdf_download", "/#order", "The-Crave-Club-Menu.pdf")}
              className="font-display inline-flex items-center gap-2 bg-[#000000] text-[#FFF9E7] hover:bg-[#FFF9E7] hover:text-[#000000] px-6 py-3 rounded-xl text-lg transition-colors"
            >
              <Download className="w-4 h-4" /> DOWNLOAD MENU PDF
            </a>
          </div>
        </div>
      </section>
    ),

    location: () => (
      <section id="find-us" className="py-16 sm:py-24" style={{ backgroundColor: warmCream }}>
        <div className="mx-auto max-w-[1200px] px-4 sm:px-8 grid md:grid-cols-12 gap-10 items-center">
          <div className="md:col-span-6 gsap-reveal">
            <div className="bg-[#D51519] p-4 sm:p-6 rounded-3xl border-[3px] border-[#000000] poster-shadow-black">
              <StorefrontIllustration signText="CRAVE CLUB" />
            </div>
          </div>

          <div className="md:col-span-6 space-y-5 gsap-reveal">
            <span className="inline-block bg-[#D51519] text-[#FFF9E7] font-display text-xs tracking-widest px-3 py-1 rounded-md">
              {store.city}, {store.state}
            </span>
            <h2
              className="font-display text-[#000000] leading-[0.9]"
              style={{ fontSize: "clamp(2.5rem, 5.5vw, 4.4rem)" }}
            >
              {locContent.heading &&
              !(store.launch_status === "live" && locContent.heading === "COMING SOON TO GURUGRAM.")
                ? locContent.heading
                : store.launch_status === "live"
                ? `VISIT US IN ${store.city.toUpperCase()}.`
                : `COMING SOON TO ${store.city.toUpperCase()}.`}
            </h2>

            <div className="space-y-3 text-sm sm:text-base font-medium text-[#000000]/85 pt-2">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#D51519] shrink-0 mt-0.5" />
                <span>
                  {store.address_line
                    ? `${store.address_line}, ${store.city}, ${store.state}${store.pin_code ? ` - ${store.pin_code}` : ""}`
                    : "Exact café address will be announced right before launch."}
                </span>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#D51519] shrink-0 mt-0.5" />
                <span>
                  {Object.keys(store.opening_hours ?? {}).length > 0
                    ? Object.entries(store.opening_hours)
                        .map(([day, hrs]) => `${day}: ${hrs}`)
                        .join(" • ")
                    : "Opening hours to be confirmed soon."}
                </span>
              </div>
              {store.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-[#D51519] shrink-0" />
                  <a href={`tel:${store.phone}`} className="underline underline-offset-4">
                    {store.phone}
                  </a>
                </div>
              )}
            </div>

            {store.google_maps_url && isSafeExternalUrl(store.google_maps_url) && (
              <a
                href={store.google_maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-display inline-flex items-center gap-2 bg-[#000000] text-[#FFF9E7] px-5 py-3 rounded-xl text-base hover:bg-[#D51519] transition-colors"
              >
                GET DIRECTIONS <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>
      </section>
    ),
  };

  // Promotions have their own publishing schedule, independent of the marquee.
  const promoAfter = visible.includes("marquee") ? "marquee" : visible[0];
  const banner = <PromotionBar promotions={promotions} placement="homepage" />;

  return (
    <div
      ref={rootRef}
      className="min-h-screen w-full overflow-x-clip"
      style={{ backgroundColor: warmCream, color: "#000000" }}
    >
      <AnalyticsBeacon eventType="page_view" path="/" label="home" />
      <FloatingNavbar visible={visible} navLinks={navLinks} primaryRed={primaryRed} />
      {visible[0] !== "hero" && <div aria-hidden="true" className="h-24 sm:h-28" />}
      {visible[0] !== "hero" && announcement}
      <PromotionPopup promotions={promotions} />
      {!promoAfter && banner}
      {visible.map(key => (
        <React.Fragment key={key}>
          {blocks[key]()}
          {key === promoAfter && banner}
        </React.Fragment>
      ))}
      <SiteFooter visible={visible} brand={brand} store={store} />
      <StickyMobileBar showOrder={showOrder} />
    </div>
  );
}
