"use client";

import { PromotionBar, PromotionPopup } from "./Promotions";

import { visibleHomeKeys } from "@/lib/home-layout";
import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Download,
  ShoppingBag,
  Sparkles,
  X,
  FileText,
  Eye,
} from "lucide-react";
import { FloatingNavbar } from "@/components/public/FloatingNavbar";
import { SiteFooter } from "@/components/public/SiteFooter";
import { StickyMobileBar } from "@/components/public/StickyMobileBar";
import { DietaryDot, ScallopDivider } from "@/components/brand/FoodDoodles";
import { AnalyticsBeacon, trackEvent } from "@/components/public/AnalyticsBeacon";
import { formatINR } from "@/lib/format";
import type {
  DietaryType,
  MenuItemRecord,
  PublicSitePayload,
} from "@/types/database";

export function MenuExperience({
  data,
  initialCategory,
  initialQuery,
}: {
  data: PublicSitePayload;
  initialCategory?: string;
  initialQuery?: string;
}) {
  const { brand, store, categories, menuItems, addonGroups, combos, navLinks } = data;
  const visible = visibleHomeKeys(data.sections);
  const showOrder = visible.includes("ordering");
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || "all");
  const [dietFilter, setDietFilter] = useState<"all" | DietaryType>("all");
  const [query, setQuery] = useState<string>(initialQuery || "");
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [showPdfPreview, setShowPdfPreview] = useState(false);

  const visibleCategories = useMemo(() => categories.filter((c) => c.is_enabled), [categories]);

  const categoryById = useMemo(
    () => new Map(visibleCategories.map((c) => [c.id, c])),
    [visibleCategories]
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return menuItems.filter((item) => {
      const cat = categoryById.get(item.category_id);
      if (selectedCategory === "the-club-exclusives") {
        if (!item.is_signature) return false;
      } else if (selectedCategory === "the-crave-box") {
        return false; // combos rendered in combo block
      } else if (selectedCategory !== "all" && cat?.slug !== selectedCategory) {
        return false;
      }

      if (dietFilter !== "all") {
        const hasMatchingVariant = item.variants?.some((v) => v.dietary === dietFilter);
        if (item.dietary !== dietFilter && !hasMatchingVariant) return false;
      }

      if (q) {
        const haystack = `${item.name} ${item.short_description ?? ""} ${item.description ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [menuItems, selectedCategory, dietFilter, query, categoryById]);

  const filteredCombos = useMemo(() => {
    if (selectedCategory !== "all" && selectedCategory !== "the-crave-box") return [];
    const q = query.trim().toLowerCase();
    return combos.filter((combo) => {
      if (dietFilter !== "all" && combo.dietary !== dietFilter) return false;
      if (q) {
        const hay = `${combo.name} ${combo.description ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [combos, selectedCategory, dietFilter, query]);

  const getDisplayPrice = (item: MenuItemRecord): number => {
    const chosenId = selectedVariants[item.id];
    if (chosenId && item.variants) {
      const v = item.variants.find((x) => x.id === chosenId);
      if (v) return v.price_paise;
    }
    return item.promo_price_paise ?? item.price_paise;
  };

  const handleCategoryClick = (slug: string, name: string) => {
    setSelectedCategory(slug);
    void trackEvent("category_click", "/menu", name);
  };

  const burgerAddons = addonGroups.find((g) => g.name.toLowerCase().includes("meal"));
  const pastaAddons = addonGroups.find((g) => g.name.toLowerCase().includes("pasta"));

  return (
    <div className="min-h-screen bg-[#FFF9E7] text-[#000000] overflow-x-clip">
      <AnalyticsBeacon eventType="menu_view" path="/menu" label="menu" />
      <FloatingNavbar visible={visible} navLinks={navLinks} primaryRed={brand.primary_red} />

      {/* Header Banner */}
      <section className="pt-28 sm:pt-32 pb-8 bg-[#D51519] text-[#FFF9E7] relative">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-8 text-center">
          <span className="inline-block bg-[#000000] text-[#FFF9E7] font-display text-xs sm:text-sm tracking-widest px-3 py-1 rounded-full mb-3">
            {brand.brand_name} • {store.city}
          </span>
          <h1
            className="font-display text-[#FFF9E7] leading-[0.88]"
            style={{ fontSize: "clamp(2.8rem, 8.5vw, 6.8rem)" }}
          >
            WHAT ARE YOU CRAVING?
          </h1>
          <p className="mt-3 text-sm sm:text-base font-medium text-[#FFF9E7]/90 max-w-xl mx-auto">
            All prices in INR (₹). Toggle sizes & fillings right on each dish.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
            <a
              href="/api/menu-pdf"
              onClick={() => void trackEvent("pdf_download", "/menu", "The-Crave-Club-Menu.pdf")}
              className="font-display inline-flex items-center gap-2 bg-[#000000] text-[#FFF9E7] hover:bg-[#FFF9E7] hover:text-[#000000] px-5 py-2.5 rounded-xl text-base tracking-wide transition-colors"
            >
              <Download className="w-4 h-4" /> DOWNLOAD MENU PDF
            </a>
            <button
              type="button"
              onClick={() => setShowPdfPreview(true)}
              className="font-display inline-flex items-center gap-2 bg-[#FFF9E7] text-[#D51519] hover:bg-[#000000] hover:text-[#FFF9E7] px-5 py-2.5 rounded-xl text-base tracking-wide transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4" /> PREVIEW PDF
            </button>
            {showOrder && <Link
              href="/#order"
              className="font-display inline-flex items-center gap-2 bg-[#FFF9E7] text-[#000000] border-2 border-[#000000] hover:bg-[#000000] hover:text-[#FFF9E7] px-5 py-2.5 rounded-xl text-base tracking-wide transition-colors"
            >
              <ShoppingBag className="w-4 h-4" /> ORDER NOW
            </Link>}
          </div>
        </div>
        <div className="mt-8">
          <ScallopDivider fill="#FFF9E7" bg="#D51519" />
        </div>
      </section>

      <PromotionBar promotions={data.promotions} placement="menu" />
      <PromotionPopup promotions={data.promotions} />

      {/* Sticky Category Navigation + Search + Dietary Filters */}
      <div className="sticky top-[68px] sm:top-[82px] peer-data-[hidden=true]/navbar:top-0 transition-[top] duration-200 ease-out motion-reduce:transition-none z-30 bg-[#FFF9E7]/95 backdrop-blur-sm border-b-[3px] border-[#000000] py-3">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-8 space-y-3">
          {/* Search + Diet Filter Row */}
          <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#000000]/50 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search burgers, pizza, momos, shakes..."
                aria-label="Search menu items"
                className="w-full pl-9 pr-4 py-2 rounded-xl border-2 border-[#000000] bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#D51519]"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {(
                [
                  { id: "all", label: "ALL" },
                  { id: "veg", label: "VEG" },
                  { id: "non_veg", label: "NON-VEG" },
                ] as const
              ).map((chip) => {
                const active = dietFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setDietFilter(chip.id)}
                    className={`font-display text-xs sm:text-sm tracking-wider px-3.5 py-1.5 rounded-lg border-2 border-[#000000] cursor-pointer transition-colors inline-flex items-center gap-1.5 ${
                      active
                        ? "bg-[#D51519] text-[#FFF9E7]"
                        : "bg-white text-[#000000] hover:bg-[#000000] hover:text-[#FFF9E7]"
                    }`}
                  >
                    {chip.id === "veg" && <DietaryDot dietary="veg" />}
                    {chip.id === "non_veg" && <DietaryDot dietary="non_veg" />}
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Horizontal Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => handleCategoryClick("all", "All")}
              className={`font-display shrink-0 text-xs sm:text-sm tracking-wide px-4 py-1.5 rounded-full border-2 border-[#000000] cursor-pointer transition-colors ${
                selectedCategory === "all"
                  ? "bg-[#000000] text-[#FFF9E7]"
                  : "bg-[#FFF9E7] text-[#000000] hover:bg-[#D51519] hover:text-[#FFF9E7]"
              }`}
            >
              ALL CLUBS
            </button>
            {visibleCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryClick(cat.slug, cat.name)}
                className={`font-display shrink-0 text-xs sm:text-sm tracking-wide px-4 py-1.5 rounded-full border-2 border-[#000000] cursor-pointer transition-colors ${
                  selectedCategory === cat.slug
                    ? "bg-[#D51519] text-[#FFF9E7]"
                    : "bg-[#FFF9E7] text-[#000000] hover:bg-[#000000] hover:text-[#FFF9E7]"
                }`}
              >
                {cat.name.replace("The ", "")}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Menu Content */}
      <main className="mx-auto max-w-[1320px] px-4 sm:px-8 py-10 sm:py-14 space-y-14">
        {/* Menu Items Grid */}
        {filteredItems.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-3xl sm:text-4xl text-[#000000]">
                {selectedCategory === "all"
                  ? "ALL CRAVINGS"
                  : visibleCategories.find((c) => c.slug === selectedCategory)?.name || "MENU ITEMS"}
              </h2>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#000000]/60">
                {filteredItems.length} item{filteredItems.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {filteredItems.map((item) => {
                const cat = categoryById.get(item.category_id);
                const pricePaise = getDisplayPrice(item);
                const hasPromo = item.promo_price_paise !== null && item.promo_price_paise < item.price_paise;
                const activeVariantId =
                  selectedVariants[item.id] || item.variants?.find((v) => v.is_default)?.id || item.variants?.[0]?.id;

                return (
                  <article
                    key={item.id}
                    className={`relative bg-white rounded-2xl border-[3px] border-[#000000] p-4 flex flex-col justify-between transition-transform hover:-translate-y-1 poster-shadow-black ${
                      !item.is_available ? "opacity-65 grayscale-[30%]" : ""
                    }`}
                  >
                    <div>
                      {/* Top row badges */}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2">
                          <DietaryDot dietary={item.dietary} />
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#000000]/60">
                            {cat?.name.replace("The ", "")}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {item.is_signature && (
                            <span className="inline-flex items-center gap-1 bg-[#D51519] text-[#FFF9E7] text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full">
                              <Sparkles className="w-2.5 h-2.5" /> SIGNATURE
                            </span>
                          )}
                          {!item.is_available && (
                            <span className="bg-[#000000] text-[#FFF9E7] text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full">
                              SOLD OUT
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Image + Name */}
                      <div className="flex gap-3.5 items-start">
                        <div className="w-24 h-24 shrink-0 rounded-xl bg-[#FFF9E7] border-2 border-[#000000]/15 p-1 flex items-center justify-center overflow-hidden">
                          {item.image_url && (
                            <img
                              src={item.image_url}
                              alt={item.name}
                              className="w-full h-full object-contain food-cutout"
                            />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-display text-2xl leading-[0.95] text-[#000000]">
                            {item.name}
                          </h3>
                          <p className="text-xs text-[#000000]/75 mt-1.5 leading-relaxed line-clamp-3">
                            {item.short_description || item.description}
                          </p>
                        </div>
                      </div>

                      {/* Variants (Pizza sizes, Momo fillings, Burger patties) */}
                      {item.variants && item.variants.length > 0 && (
                        <div className="mt-4 pt-3 border-t border-dashed border-[#000000]/20">
                          <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#000000]/60 mb-2">
                            Select {item.variants[0].group_name}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {item.variants.map((v) => {
                              const isSelected = activeVariantId === v.id;
                              return (
                                <button
                                  key={v.id}
                                  type="button"
                                  disabled={!v.is_available}
                                  onClick={() =>
                                    setSelectedVariants((prev) => ({
                                      ...prev,
                                      [item.id]: v.id,
                                    }))
                                  }
                                  className={`text-xs font-bold px-2.5 py-1 rounded-lg border-2 cursor-pointer transition-colors ${
                                    isSelected
                                      ? "bg-[#D51519] text-[#FFF9E7] border-[#000000]"
                                      : "bg-[#FFF9E7] text-[#000000] border-[#000000]/30 hover:border-[#000000]"
                                  } disabled:opacity-40 disabled:cursor-not-allowed`}
                                >
                                  {v.name} • {formatINR(v.price_paise)}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Footer Price */}
                    <div className="mt-4 pt-3 border-t-2 border-[#000000]/10 flex items-center justify-between">
                      <div className="flex items-baseline gap-2">
                        <span className="font-display text-2xl text-[#D51519]">
                          {formatINR(pricePaise)}
                        </span>
                        {hasPromo && !selectedVariants[item.id] && (
                          <span className="text-xs line-through text-[#000000]/45 font-bold">
                            {formatINR(item.price_paise)}
                          </span>
                        )}
                      </div>
                      {item.portion_size && (
                        <span className="text-[11px] font-bold text-[#000000]/55">
                          {item.portion_size}
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Helpful Add-ons Legend */}
        {(burgerAddons || pastaAddons) && selectedCategory !== "the-crave-box" && (
          <section className="grid md:grid-cols-2 gap-5">
            {burgerAddons && (
              <div className="bg-[#000000] text-[#FFF9E7] rounded-2xl p-5 border-[3px] border-[#000000]">
                <h3 className="font-display text-2xl text-[#D51519] mb-1">
                  {burgerAddons.name}
                </h3>
                <p className="text-xs text-[#FFF9E7]/75 mb-3">{burgerAddons.description}</p>
                <div className="flex flex-wrap gap-2">
                  {(burgerAddons.addons ?? []).map((a) => (
                    <span key={a.id} className="inline-flex items-center gap-2 bg-[#FFF9E7] text-[#000000] text-xs font-bold px-3 py-1.5 rounded-lg">
                      <DietaryDot dietary={a.dietary} />
                      {a.name} (+{formatINR(a.price_paise)})
                    </span>
                  ))}
                </div>
              </div>
            )}
            {pastaAddons && (
              <div className="bg-[#D51519] text-[#FFF9E7] rounded-2xl p-5 border-[3px] border-[#000000]">
                <h3 className="font-display text-2xl text-[#FFF9E7] mb-1">
                  {pastaAddons.name}
                </h3>
                <p className="text-xs text-[#FFF9E7]/85 mb-3">{pastaAddons.description}</p>
                <div className="flex flex-wrap gap-2">
                  {(pastaAddons.addons ?? []).map((a) => (
                    <span key={a.id} className="inline-flex items-center gap-2 bg-[#FFF9E7] text-[#000000] text-xs font-bold px-3 py-1.5 rounded-lg">
                      <DietaryDot dietary={a.dietary} />
                      {a.name} (+{formatINR(a.price_paise)})
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Combos Section (The Crave Box) */}
        {filteredCombos.length > 0 && (
          <section id="combos">
            <div className="mb-6">
              <span className="inline-block bg-[#D51519] text-[#FFF9E7] font-display text-xs tracking-widest px-3 py-1 rounded-full mb-2">
                COMBO DEALS
              </span>
              <h2 className="font-display text-3xl sm:text-5xl text-[#000000]">
                THE CRAVE BOX — MORE FOOD. MORE MOOD.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredCombos.map((combo) => (
                <article
                  key={combo.id}
                  className="bg-[#000000] text-[#FFF9E7] rounded-2xl border-[3px] border-[#D51519] p-5 flex flex-col justify-between poster-shadow-red"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="bg-[#D51519] text-[#FFF9E7] text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                        {combo.badge_text || "COMBO"}
                      </span>
                      <DietaryDot dietary={combo.dietary} />
                    </div>
                    <h3 className="font-display text-2xl sm:text-3xl leading-[0.95]">
                      {combo.name}
                    </h3>
                    <p className="text-sm text-[#FFF9E7]/80 mt-2 leading-relaxed">
                      {combo.description}
                    </p>
                  </div>
                  <div className="mt-5 pt-3 border-t border-white/15 flex items-center justify-between">
                    <span className="font-display text-3xl text-[#FFF9E7]">
                      {formatINR(combo.promo_price_paise ?? combo.price_paise)}
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-[#D51519]">
                      {combo.is_available ? "AVAILABLE" : "SOLD OUT"}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Empty State */}
        {filteredItems.length === 0 && filteredCombos.length === 0 && (
          <div className="text-center py-16 bg-white rounded-3xl border-[3px] border-[#000000]">
            <p className="font-display text-3xl text-[#D51519] mb-2">
              NO CRAVINGS FOUND!
            </p>
            <p className="text-sm text-[#000000]/70 mb-4">
              Try clearing your search or switching category filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedCategory("all");
                setDietFilter("all");
              }}
              className="font-display bg-[#000000] text-[#FFF9E7] px-5 py-2 rounded-lg text-sm cursor-pointer"
            >
              RESET FILTERS
            </button>
          </div>
        )}
      </main>

      {/* Browser-Based PDF Preview Modal */}
      {showPdfPreview && (
        <div
          className="fixed inset-0 z-[80] bg-black/80 flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="PDF Menu Preview"
        >
          <div className="bg-[#FFF9E7] rounded-2xl border-[3px] border-[#000000] w-full max-w-4xl h-[86vh] flex flex-col overflow-hidden">
            <div className="bg-[#000000] text-[#FFF9E7] px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2 font-display text-lg">
                <FileText className="w-5 h-5 text-[#D51519]" />
                The-Crave-Club-Menu.pdf
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="/api/menu-pdf"
                  onClick={() => void trackEvent("pdf_download", "/menu/preview", "The-Crave-Club-Menu.pdf")}
                  className="font-display bg-[#D51519] text-[#FFF9E7] text-xs px-3 py-1.5 rounded-lg inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> DOWNLOAD
                </a>
                <button
                  type="button"
                  onClick={() => setShowPdfPreview(false)}
                  className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                  aria-label="Close preview"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <iframe
              src="/api/menu-pdf?inline=1"
              title="The Crave Club Menu PDF Preview"
              className="w-full flex-1 bg-white"
            />
          </div>
        </div>
      )}

      <SiteFooter visible={visible} brand={brand} store={store} />
      <StickyMobileBar showOrder={showOrder} />
    </div>
  );
}
