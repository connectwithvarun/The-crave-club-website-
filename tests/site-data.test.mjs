import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

// Exercise the real loaders with a local Supabase stand-in. Never read credentials.
const hooks = registerHooks({
  resolve(name, context, next) {
    if (name !== "@/lib/supabase/server") return next(name, context);
    const code = `
      export const createClient = () => globalThis.testDatabase;
      export const isSupabaseServerConfigured = () => !!globalThis.testDatabase;
    `;
    return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(code) };
  },
});
const { getPublicSiteData } = await import("../src/lib/data.ts");
const { getAdminList, getAdminMenu, getHomepageSections, getOrderingPlatforms } = await import("../src/lib/admin-data.ts");
hooks.deregister();

function database(rows = {}, failed = "") {
  globalThis.testDatabase = {
    from(table) {
      const result = table === failed
        ? { error: { code: "offline" }, data: null }
        : { error: null, data: rows[table] ?? [] };
      return {
        select() { return this; },
        eq(column, value) {
          if (column !== "website_pages.slug" && Array.isArray(result.data)) {
            result.data = result.data.filter(row => row[column] === value);
          }
          return this;
        },
        is(column, value) {
          if (Array.isArray(result.data)) result.data = result.data.filter(row => (row[column] ?? null) === value);
          return this;
        },
        single() { return { ...result, data: rows[table] === undefined ? {} : rows[table] }; },
        order() { return this; },
        range(from, to) { return { ...result, data: result.data?.slice(from, to + 1) }; },
        then(resolve) { resolve(result); },
      };
    },
  };
}

test("missing configuration never publishes sample data", async () => {
  delete globalThis.testDatabase;
  await assert.rejects(getPublicSiteData(), /not configured/);
});

test("empty categories stay empty and exclude orphaned menu items", async () => {
  database({ menu_items: [{ category_id: "hidden", status: "published" }] });
  const data = await getPublicSiteData();
  assert.equal(data.dataSource, "supabase");
  for (const key of ["categories", "menuItems", "reviews", "promotions", "orderingPlatforms", "sections"]) {
    assert.deepEqual(data[key], []);
  }
});

test("fresh reads use current prices and do not reuse earlier results on errors", async () => {
  for (const price of [14900, 17900]) {
    database({ categories: [{ id: "food", status: "published", is_enabled: true }], menu_items: [{ category_id: "food", status: "published", price_paise: price }] });
    assert.equal((await getPublicSiteData()).menuItems[0].price_paise, price);
  }
  for (const table of ["categories", "menu_items", "ordering_platforms", "website_sections"]) {
    database({}, table);
    await assert.rejects(getPublicSiteData(), /offline/);
  }
  database({ store_settings: null });
  await assert.rejects(getPublicSiteData(), /missing response/);
});

test("editor reads hidden sections and disabled platforms, and rejects failed reads", async () => {
  const rows = {
    website_sections: [{ id: "saved", is_visible: false }],
    ordering_platforms: [{ id: "saved", is_enabled: false }],
  };
  database(rows);
  assert.deepEqual(await getHomepageSections(), rows.website_sections);
  assert.deepEqual(await getOrderingPlatforms(), rows.ordering_platforms);
  assert.deepEqual((await getPublicSiteData()).sections, []);
  database({}, "website_sections");
  await assert.rejects(getHomepageSections());
  database({}, "ordering_platforms");
  await assert.rejects(getOrderingPlatforms());
});


test("reopening admin lists retains non-public records while public lists exclude them", async () => {
  const live = { status: "published", is_active: true };
  const rows = {
    categories: [
      { id: "food", status: "published", is_enabled: true },
      { id: "hidden", status: "published", is_enabled: false },
    ],
    menu_items: [
      { id: "visible", category_id: "food", status: "published", is_available: false },
      { id: "draft", category_id: "food", status: "draft" },
      { id: "archived", category_id: "food", status: "archived", deleted_at: "2026-01-01" },
      { id: "other", category_id: "hidden", status: "published" },
    ],
    promotions: [
      { ...live, id: "live" },
      { ...live, id: "paused", is_active: false },
      { ...live, id: "future", starts_at: "2099-01-01" },
      { ...live, id: "expired", ends_at: "2020-01-01" },
      { ...live, id: "draft", status: "draft" },
    ],
    reviews: [{ id: "approved", is_approved: true }, { id: "pending", is_approved: false }],
    combos: [{ id: "draft", status: "draft" }],
  };
  database(rows);
  for (let attempt = 0; attempt < 2; attempt++) {
    const menu = await getAdminMenu();
    assert.deepEqual(menu.menuItems, rows.menu_items);
    assert.deepEqual(menu.categories, rows.categories);
    for (const table of ["combos", "promotions", "reviews"]) {
      assert.deepEqual(await getAdminList(table), rows[table]);
    }
    const site = await getPublicSiteData();
    assert.deepEqual(site.menuItems.map(i => i.id), ["visible"]);
    assert.deepEqual(site.promotions.map(i => i.id), ["live"]);
    assert.deepEqual(site.reviews.map(i => i.id), ["approved"]);
    assert.deepEqual(site.combos, []);
  }
  rows.menu_items[2] = { ...rows.menu_items[2], status: "draft", deleted_at: null };
  assert.equal((await getAdminMenu()).menuItems[2].status, "draft");
  assert.equal((await getPublicSiteData()).menuItems.length, 1);
  rows.reviews[1].is_approved = true;
  assert.equal((await getPublicSiteData()).reviews.length, 2);
});

test("admin pagination and failed reads", async () => {
  const reviews = Array.from({ length: 1003 }, (_, id) => ({ id }));
  database({ reviews });
  assert.deepEqual(await getAdminList("reviews"), reviews);
  for (const table of ["menu_items", "categories", "promotions", "reviews", "combos"]) {
    database({}, table);
    await assert.rejects(getAdminList(table), /Could not load/);
  }
});

test("editing offers preserves timestamps and identifies scheduled and expired records", async () => {
  const { localInput, savedTimestamp, offerStatus } = await import("../src/lib/offer-schedule.ts");
  const time = "2026-06-11T12:15:30.123+00:00";
  assert.equal(savedTimestamp(localInput(time), time), time);
  assert.equal(savedTimestamp("", time), null);
  const now = Date.parse(time);
  const promo = { status: "published", is_active: true, starts_at: time };
  assert.equal(offerStatus(promo, now - 1), "scheduled");
  assert.equal(offerStatus(promo, now), "live");
  assert.equal(offerStatus({ ...promo, ends_at: time }, now + 1), "expired");
  assert.equal(offerStatus({ ...promo, is_active: false }, now), "paused");
  assert.equal(offerStatus({ ...promo, status: "draft" }, now), "draft");
});
