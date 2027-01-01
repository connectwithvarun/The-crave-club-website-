"use client";

import { trackEvent } from "@/components/public/AnalyticsBeacon";
import type { HomeKey } from "@/lib/home-layout";
import React from "react";
import Link from "next/link";
import { Instagram, Facebook, Youtube, MapPin, Phone, Mail } from "lucide-react";
import { CraveLogo } from "@/components/brand/CraveLogo";
import type { BrandSettingsRecord, StoreSettingsRecord } from "@/types/database";

export function SiteFooter({
  visible,
  brand,
  store,
}: {
  visible: HomeKey[];
  brand: BrandSettingsRecord;
  store: StoreSettingsRecord;
}) {
  return (
    <footer className="bg-[#000000] text-[#FFF9E7] pt-14 pb-28 md:pb-12 border-t-4 border-[#D51519]">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/15">
          <div className="md:col-span-5 space-y-4">
            <CraveLogo variant="nav" />
            <p className="font-display text-2xl sm:text-3xl text-[#FFF9E7] leading-tight">
              {brand.tagline}
            </p>
            <p className="text-sm text-[#FFF9E7]/70 max-w-sm leading-relaxed">
              Affordable-premium fast-food café in {store.city}, {store.state}. Big
              bites, bold flavours and zero boring food — dine-in, takeaway and online
              delivery.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="font-display text-lg tracking-wider text-[#D51519]">
              EXPLORE
            </h3>
            <ul className="space-y-2 text-sm text-[#FFF9E7]/85">
              <li><Link href="/" className="hover:text-[#D51519] transition-colors">Home</Link></li>
              <li><Link href="/menu" className="hover:text-[#D51519] transition-colors">Full Menu</Link></li>
              <li><Link href="/menu?category=the-club-exclusives" className="hover:text-[#D51519] transition-colors">Club Exclusives</Link></li>
              {visible.includes("combos") && <li><Link href="/#crave-box" className="hover:text-[#D51519] transition-colors">The Crave Box</Link></li>}
              {visible.includes("about") && <li><Link href="/#about" className="hover:text-[#D51519] transition-colors">About Us</Link></li>}
              <li><a href="/api/menu-pdf" onClick={() => void trackEvent("pdf_download", "/footer", "The-Crave-Club-Menu.pdf")} className="hover:text-[#D51519] transition-colors">Download PDF Menu</a></li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="font-display text-lg tracking-wider text-[#D51519]">
              CONNECT
            </h3>
            <ul className="space-y-2.5 text-sm text-[#FFF9E7]/85">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#D51519] shrink-0 mt-0.5" />
                <span>
                  {store.address_line
                    ? `${store.address_line}, ${store.city}, ${store.state}${store.pin_code ? ` - ${store.pin_code}` : ""}`
                    : `Coming Soon to ${store.city}, ${store.state}, India`}
                </span>
              </li>
              {store.phone && (
                <li className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#D51519] shrink-0" />
                  <a href={`tel:${store.phone}`} className="hover:text-[#D51519]">
                    {store.phone}
                  </a>
                </li>
              )}
              {store.email && (
                <li className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#D51519] shrink-0" />
                  <a href={`mailto:${store.email}`} className="hover:text-[#D51519]">
                    {store.email}
                  </a>
                </li>
              )}
            </ul>

            {(store.instagram_url || store.facebook_url || store.youtube_url) && (
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                {store.instagram_url && (
                  <a
                    href={store.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    title="Instagram"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FFF9E7]/10 hover:bg-[#D51519] text-xs font-bold transition-colors"
                  >
                    <Instagram className="w-4 h-4" />
                    Instagram
                  </a>
                )}
                {store.facebook_url && (
                  <a
                    href={store.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    title="Facebook"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FFF9E7]/10 hover:bg-[#D51519] text-xs font-bold transition-colors"
                  >
                    <Facebook className="w-4 h-4" />
                    Facebook
                  </a>
                )}
                {store.youtube_url && (
                  <a
                    href={store.youtube_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="YouTube"
                    title="YouTube"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FFF9E7]/10 hover:bg-[#D51519] text-xs font-bold transition-colors"
                  >
                    <Youtube className="w-4 h-4" />
                    YouTube
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#FFF9E7]/55">
          <p>© {new Date().getFullYear()} {brand.brand_name}. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span>All prices in INR (₹)</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
