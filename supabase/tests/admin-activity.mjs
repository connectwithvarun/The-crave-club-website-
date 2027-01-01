// Standalone PostgreSQL integration checks. No live client or environment credentials.
import { createRequire } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";

const { PGlite } = createRequire(import.meta.url)("@electric-sql/pglite");

test("admin audit triggers and permissions", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role authenticated; create role anon;
      create schema auth; create schema storage;
      create table storage.objects(id uuid default gen_random_uuid(), bucket_id text, name text);
      grant usage on schema storage to authenticated;
      grant insert on storage.objects to authenticated;
      create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb);
      create function auth.uid() returns uuid language sql as
        $$select nullif(current_setting('test.uid', true),'')::uuid$$;
      grant usage on schema auth to authenticated,anon;
    `);
    const sql = name => readFileSync("supabase/migrations/" + name,"utf8")
      .replace('create extension if not exists "pgcrypto";',"").split("-- STORAGE BUCKET")[0];
    for (const name of readdirSync("supabase/migrations").sort()) {
      if (!name.startsWith("0005")) await db.exec(sql(name));
    }
    const ids = {};
    for (const role of ["owner","manager","staff"]) {
      ids[role] = crypto.randomUUID();
      await db.exec(`insert into auth.users values ('${ids[role]}','${role}@example.test','{}');
        insert into user_roles(user_id,role) values ('${ids[role]}','${role}')`);
    }
    await db.exec(`
      insert into categories(name,slug) values ('Test','test');
      insert into menu_items(name,slug,category_id,price_paise) select 'Burger','burger',id,10000 from categories;
      insert into audit_logs(action,entity_type) values ('legacy','test');
    `);
    const migration = sql("0005_admin_activity.sql");
    await db.exec(migration);
    await db.exec(migration);
    const logs = async () => (await db.query("select * from audit_logs order by created_at")).rows;
    const as = role => db.exec(`reset role;set test.uid='${ids[role] || ""}'; set role ${role === "anon" ? "anon" : "authenticated"}`);
    await as("owner");
    assert.deepEqual((await logs()).map(row => row.action),["legacy"]);
    await db.exec("update menu_items set price_paise=14900");
    let rows = await logs();
    assert.equal(rows.length,2);
    assert.equal(rows[1].actor_email,"owner@example.test");
    assert.deepEqual(rows[1].details.changes.price_paise,[10000,14900]);
    await db.exec("update menu_items set price_paise=14900");
    await db.exec("begin; update menu_items set price_paise=20000; rollback;");
    await db.exec("insert into analytics_events(event_type) values ('page_view')");
    assert.equal((await logs()).length,2);
    await as("staff");
    await db.exec("update menu_items set is_available=false");
    await assert.rejects(db.exec("update menu_items set price_paise=9"), {code:"42501"});
    assert.equal((await logs()).length,0);
    await as("manager");
    rows = await logs();
    assert.equal(rows.length,3);
    assert.equal(rows[2].actor_id,ids.staff);
    assert.equal(rows[2].action,"marked sold out");
    await db.exec(`insert into reviews(customer_name,quote) values ('Private person','Private text');
      update reviews set is_approved=true;
      delete from reviews;
      insert into storage.objects(bucket_id,name) values ('crave-media','menu.pdf'),('other','not-logged.pdf')`);
    rows = await logs();
    assert.deepEqual(rows.slice(3).map(row=>row.action).sort(),["approved","created","deleted","uploaded"]);
    assert.doesNotMatch(JSON.stringify(rows), /Private|not-logged/);
    await as("owner");
    await db.exec(`delete from user_roles where user_id='${ids.staff}'`);
    assert.equal((await logs()).at(-1).action,"revoked");
    for (const query of ["insert into audit_logs(action,entity_type) values ('fake','x')",
      "delete from audit_logs","update audit_logs set action='fake'"]) {
      await assert.rejects(db.exec(query),{code:"42501"});
    }
    await as("anon");
    assert.equal((await logs()).length,0);
  } finally {
    await db.close();
  }
});
