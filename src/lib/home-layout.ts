import type { WebsiteSectionRecord } from "@/types/database";

const anchors = {
  hero: "hero",
  marquee: "marquee",
  categories: "categories",
  signatures: "signatures",
  collage: "collage",
  combos: "crave-box",
  about: "about",
  reviews: "reviews",
  ordering: "order",
  location: "find-us",
} as const;

export type HomeKey = keyof typeof anchors;

export function visibleHomeKeys(sections: WebsiteSectionRecord[]) {
  return sections.filter(s => s.is_visible)
    .sort((a, b) => a.display_order - b.display_order)
    .map(s => s.section_key)
    .filter((key): key is HomeKey => Object.hasOwn(anchors, key));
}

export function hasHomeTarget(href: string, visible: HomeKey[]) {
  if (!href.startsWith("/#") && !href.startsWith("#")) return true;
  const anchor = href.slice(href.indexOf("#") + 1);
  const key = (Object.keys(anchors) as HomeKey[]).find(k => anchors[k] === anchor);
  return !key || visible.includes(key);
}

export function moveSection(sections: WebsiteSectionRecord[], index: number, direction: -1 | 1) {
  const target = index + direction;
  if (!sections[index] || !sections[target]) return sections;
  const next = [...sections];
  [next[index], next[target]] = [next[target], next[index]];
  return next.map((section, i) => ({ ...section, display_order: i + 1 }));
}

type LayoutRow = Pick<WebsiteSectionRecord, "id" | "display_order" | "is_visible">;

function matches(a: LayoutRow, b?: LayoutRow) {
  return a.display_order === b?.display_order && a.is_visible === b?.is_visible;
}

export async function publishLayout(
  db: ReturnType<typeof import("@/lib/supabase/client").createClient>,
  previous: WebsiteSectionRecord[],
  next: WebsiteSectionRecord[]
) {
  const pageId = previous[0]?.page_id;
  const byId = new Map(previous.map(row => [row.id, row]));
  const changes = next.filter(row => !matches(row, byId.get(row.id)));
  if (!changes.length) return false;

  async function verify(expected: LayoutRow[]) {
    const { data, error } = await db.from("website_sections")
      .select("id,display_order,is_visible").eq("page_id", pageId);
    if (error || !data || data.length !== expected.length ||
        expected.some(row => !matches(row, data.find(saved => saved.id === row.id)))) {
      throw new Error("Homepage layout changed");
    }
  }

  await verify(previous);
  const published_at = new Date().toISOString();
  for (const row of changes) {
    const old = byId.get(row.id);
    if (!old || row.page_id !== pageId) throw new Error("Invalid section");
    const { error, data } = await db.from("website_sections")
      .update({ is_visible: row.is_visible, display_order: row.display_order, published_at })
      .eq("id", row.id).eq("page_id", pageId)
      .eq("display_order", old.display_order).eq("is_visible", old.is_visible)
      .select("id").single();
    if (error || !data) throw new Error("Publish failed");
  }
  await verify(next);
  return true;
}
