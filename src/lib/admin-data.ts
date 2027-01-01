import { createClient } from "@/lib/supabase/server";
import type { CategoryRecord, ComboRecord, MenuItemRecord, OrderingPlatformRecord, PromotionRecord, ReviewRecord, WebsiteSectionRecord } from "@/types/database";

// Called from authorized server pages. Editors also need disabled and hidden rows.
export async function getOrderingPlatforms(): Promise<OrderingPlatformRecord[]> {
  const db = await createClient();
  const { data, error } = await db.from("ordering_platforms").select("*").order("display_order");
  if (error || !data) throw new Error("Ordering settings unavailable");
  return data;
}

export async function getHomepageSections(): Promise<WebsiteSectionRecord[]> {
  const db = await createClient();
  const { data, error } = await db.from("website_sections")
    .select("*,website_pages!inner(slug)")
    .eq("website_pages.slug", "home")
    .order("display_order");
  if (error || !data) throw new Error("Homepage settings unavailable");
  return data;
}

type AdminLists = {
  categories: CategoryRecord;
  menu_items: MenuItemRecord;
  combos: ComboRecord;
  promotions: PromotionRecord;
  reviews: ReviewRecord;
};

// Keep public visibility filters out of the editor queries. Supabase still
// checks the signed-in user's permissions for every read.
export async function getAdminList<K extends keyof AdminLists>(table: K): Promise<AdminLists[K][]> {
  const db = await createClient();
  const rows: AdminLists[K][] = [];
  const pageSize = 500;
  for (;;) {
    const { data, error } = await db.from(table).select("*")
      .order("display_order").order("id").range(rows.length, rows.length + pageSize - 1);
    if (error || !data) throw new Error("Could not load " + table);
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}

export async function getAdminMenu() {
  const [categories, menuItems] = await Promise.all([
    getAdminList("categories"),
    getAdminList("menu_items"),
  ]);
  return { categories, menuItems };
}
