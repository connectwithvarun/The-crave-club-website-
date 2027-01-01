import type { createClient } from "@/lib/supabase/server";

const menuTables = [
  "categories", "menu_items", "menu_item_variants", "addon_groups", "addons", "combos",
] as const;

// Explicit CMS scope. Account tables, authentication, logs and analytics stay out.
const cmsTables = [
  ...menuTables, "menu_item_addons", "combo_items", "media_assets", "website_pages",
  "website_sections", "navigation_links", "brand_settings", "store_settings",
  "ordering_platforms", "promotions", "reviews", "seo_settings", "pdf_menu_settings",
  "pdf_menu_versions", "content_revisions",
] as const;

type Database = Awaited<ReturnType<typeof createClient>>;
type Table = typeof cmsTables[number];
type Row = Record<string, unknown> & { id: string };

async function readTable(db: Database, table: Table): Promise<Row[]> {
  const rows: Row[] = [];
  const seen = new Set<string>();
  let total: number | undefined;
  do {
    const { data, count, error } = await db.from(table)
      .select("*", { count: "exact" })
      .order("id")
      .range(rows.length, rows.length + 499);
    if (error || !data || count == null) throw new Error("Cannot read " + table);
    total ??= count;
    if (count !== total || (!data.length && rows.length < total)) {
      throw new Error("Incomplete read of " + table);
    }
    for (const row of data) {
      if (!row.id || seen.has(row.id)) throw new Error("Invalid row in " + table);
      seen.add(row.id);
      rows.push(row);
    }
  } while (rows.length < total);
  if (rows.length !== total) throw new Error("Count mismatch in " + table);
  return rows;
}

function cell(value: unknown) {
  const text = String(value ?? "");
  // Prevent spreadsheet applications from evaluating product names as formulas.
  const safe = /^\s*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

function price(paise: unknown) {
  if (typeof paise !== "number" || !Number.isSafeInteger(paise)) throw new Error("Invalid menu price");
  return (paise / 100).toFixed(2);
}

function menuCsv(tables: Record<typeof menuTables[number], Row[]>) {
  const categories = new Map(tables.categories.map(row => [row.id, row.name]));
  const items = new Map(tables.menu_items.map(row => [row.id, row]));
  const groups = new Map(tables.addon_groups.map(row => [row.id, row.name]));
  const lines = [
    "Name,Category ID,Price (INR),Dietary,Signature,Available,Type,ID,Category,Status,Promo Price (INR),Parent ID,Parent,Group",
  ];
  function add(row: Row, type: string, parent?: Row) {
    const product = parent ?? row;
    const category = String(product.category_id ?? "");
    lines.push([
      row.name, category, price(row.price_paise), row.dietary ?? product.dietary,
      product.is_signature ? "yes" : "no", row.is_available ? "yes" : "no",
      type, row.id, categories.get(category), product.deleted_at ? "archived" : product.status,
      row.promo_price_paise == null ? "" : price(row.promo_price_paise),
      parent?.id ?? row.addon_group_id, parent?.name, row.group_name ?? groups.get(String(row.addon_group_id)),
    ].map(cell).join(","));
  }
  for (const row of tables.menu_items) add(row, "Item");
  for (const row of tables.menu_item_variants) add(row, "Variant", items.get(String(row.menu_item_id)));
  for (const row of tables.combos) add(row, "Combo");
  for (const row of tables.addons) add(row, "Add-on");
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}

export async function buildExport(db: Database, format: "json" | "csv") {
  const names = format === "csv" ? menuTables : cmsTables;
  const tables = Object.fromEntries(await Promise.all(names.map(async name =>
    [name, await readTable(db, name)] as const
  )));
  if (format === "csv") return menuCsv(tables as Record<typeof menuTables[number], Row[]>);
  return JSON.stringify({
    version: 1,
    exportedAt: new Date().toISOString(),
    source: "supabase",
    counts: Object.fromEntries(names.map(name => [name, tables[name].length])),
    tables,
  }, null, 2);
}
