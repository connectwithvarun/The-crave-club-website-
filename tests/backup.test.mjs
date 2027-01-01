import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

// Only replace the session and database. Exercise real permissions, route and serialization.
const hooks = registerHooks({
  resolve(name, context, next) {
    if (name === "@/lib/auth" || name === "@/lib/supabase/server") {
      const code = "export const getAdminSession = () => globalThis.backupSession; export const createClient = () => globalThis.backupDb;";
      return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(code) };
    }
    if (name.startsWith("@/lib/")) {
      return next(new URL("../src/" + name.slice(2) + ".ts", import.meta.url).href, context);
    }
    return next(name, context);
  },
});
const { GET } = await import("../src/app/api/admin/backup/route.ts");
hooks.deregister();

const request = format => GET(new Request("http://localhost/api/admin/backup?format=" + format));
function database(tables, failure) {
  globalThis.backupSession = { roles: ["owner"] };
  globalThis.backupDb = {
    from(name) {
      const rows = tables[name] ?? [];
      return {
        select() { return this; },
        order() { return this; },
        range(start, end) {
          if (name === "reviews" && failure) return failure(start);
          return { data: rows.slice(start, end + 1), count: rows.length };
        },
      };
    },
  };
}

test("backup endpoint rejects unauthorized and invalid format requests", async () => {
  for (const roles of [null, ["manager"], ["staff"], []]) {
    globalThis.backupSession = roles && { roles };
    for (const format of ["csv", "json"]) {
      const response = await request(format);
      assert.equal(response.status, roles ? 403 : 401);
      assert.equal(response.headers.has("Content-Disposition"), false);
    }
  }
  database({});
  assert.equal((await request("profiles")).status, 400);
});

test("JSON reads current CMS records including hidden content across pages", async () => {
  const rows = {
    menu_items: [{ id: "1", status: "draft", price_paise: 12345 }, { id: "2", status: "archived" }],
    reviews: Array.from({length: 1001}, (_, i) => ({id: String(i), is_approved: false})),
    promotions: [{ id: "3", is_active: false }],
    website_sections: [{ id: "4", is_visible: false }],
    menu_item_addons: [{ id: "5", menu_item_id: "1" }],
  };
  database({ ...rows, profiles: [{ id: "private" }], user_roles: [{ id: "private" }] });
  const response = await request("json");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("Content-Disposition"), /attachment.*cms-backup.json/);
  assert.match(response.headers.get("Cache-Control"), /no-store/);
  const backup = await response.json();
  assert.equal(Object.keys(backup.tables).length, 21);
  assert.equal(backup.counts.reviews, 1001);
  for (const [name, data] of Object.entries(rows)) assert.deepEqual(backup.tables[name], data);
  for (const name of ["profiles", "user_roles", "audit_logs", "analytics_events"]) {
    assert.equal(name in backup.tables, false);
  }
  rows.menu_items[0].price_paise = 20000;
  assert.equal((await (await request("json")).json()).tables.menu_items[0].price_paise, 20000);
});

test("CSV retains INR precision, quoted names, status and associated records", async () => {
  database({
    menu_items: [{id:"1", name:'Toast, "Special"', category_id:"cat", price_paise:12345, promo_price_paise:0, status:"draft"}],
    categories: [{id:"cat", name:"Café"}],
    addons: [{id:"a", name:"=1+1", price_paise:200}],
    combos: [{id:"c", name:"Combo", price_paise:500}],
    menu_item_variants: [{id:"v", menu_item_id:"1", name:"Large", price_paise:800}],
  });
  const response = await request("csv");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("Content-Disposition"), /attachment.*menu.csv/);
  const csv = await response.text();
  assert.ok(csv.includes('"Toast, ""Special"""'));
  assert.ok(csv.includes('"123.45"'));
  assert.ok(csv.includes('"Café","draft","0.00"'));
  assert.ok(csv.includes("'=1+1"));
  assert.ok(csv.includes('"Variant"'));
  assert.ok(csv.includes('"Combo"'));
  assert.equal(csv.trim().split("\r\n").length, 5);
  database({});
  assert.equal((await (await request("csv")).text()).trim().split("\r\n").length, 1);
});

test("never offer partial or duplicated downloads on database failure", async () => {
  for (const failure of [
    () => ({ error: { message: "private" } }),
    () => ({ count: 2, data: [] }),
    () => ({ count: 2, data: [{id:"a"},{id:"a"}] }),
    start => ({ count: start ? 1 : 2, data: [{id:String(start)}] }),
  ]) {
    database({}, failure);
    const response = await request("json");
    assert.equal(response.status, 503);
    assert.equal(response.headers.has("Content-Disposition"), false);
    assert.doesNotMatch(await response.text(), /private/);
  }
});
