"use client";

import React from "react";
import Link from "next/link";
import { UtensilsCrossed, Download, ShoppingBag } from "lucide-react";
import { trackEvent } from "@/components/public/AnalyticsBeacon";

export function StickyMobileBar({ showOrder }: { showOrder: boolean }) {
  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#000000] border-t-2 border-[#D51519] px-2 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
      <div className={showOrder ? "grid grid-cols-3 gap-1.5" : "grid grid-cols-2 gap-1.5"}>
        <Link
          href="/menu"
          className="flex flex-col items-center justify-center gap-0.5 py-2 rounded-lg bg-[#FFF9E7] text-[#000000] font-display text-xs tracking-wider"
        >
          <UtensilsCrossed className="w-4 h-4 text-[#D51519]" />
          VIEW MENU
        </Link>
        <a
          href="/api/menu-pdf"
          onClick={() => void trackEvent("pdf_download", "/mobile-bar", "The-Crave-Club-Menu.pdf")}
          className="flex flex-col items-center justify-center gap-0.5 py-2 rounded-lg bg-[#1a1a1a] text-[#FFF9E7] border border-white/15 font-display text-xs tracking-wider"
        >
          <Download className="w-4 h-4 text-[#FFF9E7]" />
          PDF MENU
        </a>
        {showOrder && <Link
          href="/#order"
          className="flex flex-col items-center justify-center gap-0.5 py-2 rounded-lg bg-[#D51519] text-[#FFF9E7] font-display text-xs tracking-wider"
        >
          <ShoppingBag className="w-4 h-4" />
          ORDER NOW
        </Link>}
      </div>
    </div>
  );
}
