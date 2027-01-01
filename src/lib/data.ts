import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import type {
  AddonGroupRecord,
  BrandSettingsRecord,
  CategoryRecord,
  ComboRecord,
  MenuItemRecord,
  NavigationLinkRecord,
  OrderingPlatformRecord,
  PromotionRecord,
  PublicSitePayload,
  ReviewRecord,
  StoreSettingsRecord,
  WebsiteSectionRecord,
} from "@/types/database";

export async function getPublicSiteData(): Promise<PublicSitePayload> {
  if (!isSupabaseServerConfigured()) {
    throw new Error("Supabase is not configured");
  }

  const supabase = await createClient();

  const results = await Promise.all([
    supabase.from("brand_settings").select("*").eq("singleton_key", "default").single(),
    supabase.from("store_settings").select("*").eq("singleton_key", "default").single(),
    supabase.from("categories").select("*").eq("status", "published").eq("is_enabled", true).is("deleted_at", null).order("display_order"),
    supabase.from("menu_items").select("*").eq("status", "published").is("deleted_at", null).order("display_order"),
    supabase.from("menu_item_variants").select("*").order("display_order"),
    supabase.from("addon_groups").select("*").order("display_order"),
    supabase.from("addons").select("*").order("display_order"),
    supabase.from("combos").select("*").eq("status", "published").is("deleted_at", null).order("display_order"),
    supabase.from("combo_items").select("*").order("display_order"),
    supabase.from("ordering_platforms").select("*").order("display_order"),
    supabase.from("promotions").select("*").eq("status", "published").eq("is_active", true).order("display_order"),
    supabase.from("reviews").select("*").eq("is_approved", true).order("display_order"),
    supabase.from("website_sections").select("*,website_pages!inner(slug)").eq("website_pages.slug", "home").eq("is_visible", true).order("display_order"),
    supabase.from("navigation_links").select("*").eq("is_visible", true).order("display_order"),
  ]);
  for (const result of results) {
    if (result.error || result.data == null) {
      throw new Error("Site data unavailable: " + (result.error?.code || "missing response"));
    }
  }
  const [
    brandRes,
    storeRes,
    categoriesRes,
    itemsRes,
    variantsRes,
    addonGroupsRes,
    addonsRes,
    combosRes,
    comboItemsRes,
    platformsRes,
    promotionsRes,
    reviewsRes,
    sectionsRes,
    navRes,
  ] = results;

  const variantsByItem = new Map<string, typeof variantsRes.data>();
  for (const v of variantsRes.data ?? []) {
    const list = variantsByItem.get(v.menu_item_id) ?? [];
    list.push(v);
    variantsByItem.set(v.menu_item_id, list);
  }

  const addonsByGroup = new Map<string, typeof addonsRes.data>();
  for (const a of addonsRes.data ?? []) {
    const list = addonsByGroup.get(a.addon_group_id) ?? [];
    list.push(a);
    addonsByGroup.set(a.addon_group_id, list);
  }

  const comboItemsByCombo = new Map<string, typeof comboItemsRes.data>();
  for (const ci of comboItemsRes.data ?? []) {
    const list = comboItemsByCombo.get(ci.combo_id) ?? [];
    list.push(ci);
    comboItemsByCombo.set(ci.combo_id, list);
  }

  const now = Date.now();
  const activePromos = (promotionsRes.data ?? []).filter((p) => {
    const started = !p.starts_at || new Date(p.starts_at).getTime() <= now;
    const notEnded = !p.ends_at || new Date(p.ends_at).getTime() >= now;
    return started && notEnded;
  });

  const categories = categoriesRes.data as CategoryRecord[];
  const visibleCategories = new Set(categories.map(category => category.id));
  const menuItems: MenuItemRecord[] = (itemsRes.data ?? []).filter(item => visibleCategories.has(item.category_id)).map((item) => ({
    ...item,
    variants: variantsByItem.get(item.id) ?? [],
  }));

  const addonGroups: AddonGroupRecord[] = (addonGroupsRes.data ?? []).map((g) => ({
    ...g,
    addons: addonsByGroup.get(g.id) ?? [],
  }));

  const combos: ComboRecord[] = (combosRes.data ?? []).map((c) => ({
    ...c,
    items: comboItemsByCombo.get(c.id) ?? [],
  }));

  return {
    dataSource: "supabase",
    brand: (brandRes.data as BrandSettingsRecord),
    store: (storeRes.data as StoreSettingsRecord),
    categories,
    menuItems,
    addonGroups,
    combos,
    orderingPlatforms: (platformsRes.data as OrderingPlatformRecord[]),
    promotions: activePromos as PromotionRecord[],
    reviews: (reviewsRes.data as ReviewRecord[]) ?? [],
    sections: (sectionsRes.data as WebsiteSectionRecord[]),
    navLinks: (navRes.data as NavigationLinkRecord[]),
  };
}

export function getSectionContent<T extends Record<string, unknown>>(
  sections: WebsiteSectionRecord[],
  key: string,
  fallback: T
): T {
  const sec = sections.find((s) => s.section_key === key);
  if (!sec || !sec.published_content) return fallback;
  return { ...fallback, ...(sec.published_content as Partial<T>) };
}
