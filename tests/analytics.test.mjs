import { registerHooks } from "node:module";
import assert from "node:assert/strict";
import test from "node:test";

// Keep every simulated event in memory, away from the configured Supabase instance.
const hooks = registerHooks({
  resolve(name, context, next) {
    if (name === "next/server") return next("next/server.js", context);
    if (name !== "@/lib/supabase/server") return next(name, context);
    const code = `
      export const createClient = () => globalThis.analyticsDb;
      export const isSupabaseServerConfigured = () => Boolean(globalThis.analyticsDb);
    `;
    return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(code) };
  },
});
const { getEventCounts } = await import("../src/lib/analytics.ts");
const { POST } = await import("../src/app/api/analytics/route.ts");
hooks.deregister();

function database(events, failure) {
  globalThis.analyticsDb = {
    from(table) {
      assert.equal(table, "analytics_events");
      return {
        select(field, options) {
          assert.equal(field, "id");
          assert.deepEqual(options, { count: "exact", head: true });
          return this;
        },
        eq(field, type) {
          assert.equal(field, "event_type");
          if (failure && type === "menu_view") return failure();
          return { count: events.filter(e => e === type).length, error: null };
        },
        insert(row) {
          if (failure) return failure();
          events.push(row.event_type);
          return { error: null };
        },
      };
    },
  };
}

const send = body => POST(new Request("http://localhost/api/analytics", {
  method: "POST", body: typeof body === "string" ? body : JSON.stringify(body),
}));

test("exact all-time counts keep homepage, menu, PDF and platform events separate", async () => {
  const events = Array(1501).fill("page_view");
  database(events);
  assert.equal((await getEventCounts()).menu_view, 0);
  for (const event_type of ["menu_view", "menu_view", "pdf_download", "swiggy_click", "whatsapp_click", "category_click"]) {
    const response = await send({ event_type, path: "/menu" });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).recorded, true);
  }
  assert.deepEqual(await getEventCounts(), {
    page_view: 1501, menu_view: 2, pdf_download: 1,
    swiggy_click: 1, zomato_click: 0, whatsapp_click: 1,
  });
});

test("missing, failed and thrown database responses never report zero traffic or success", async () => {
  for (const failure of [
    () => ({ error: { message: "private" } }),
    () => { throw new Error("offline"); },
  ]) {
    database([], failure);
    assert.equal(await getEventCounts(), null);
    const result = await send({event_type:"pdf_download"});
    assert.equal(result.status, 503);
    assert.deepEqual(await result.json(), {recorded:false});
  }
  database([], () => ({count:null, error:null}));
  assert.equal(await getEventCounts(), null);
  delete globalThis.analyticsDb;
  assert.equal((await send({event_type:"page_view"})).status, 503);
});

test("invalid payloads never create analytics events", async () => {
  const events = [];
  database(events);
  for (const body of ["{", {event_type:"other"}, {event_type:"page_view", label:"x".repeat(121)}]) {
    const response = await send(body);
    assert.equal(response.status, 400);
    assert.equal((await response.json()).recorded, false);
  }
  assert.equal(events.length, 0);
});
