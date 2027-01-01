import { registerHooks, createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import assert from "node:assert/strict";
import test from "node:test";

const require = createRequire(import.meta.url);
const hooks = registerHooks({
  resolve(name, context, next) {
    if (name === "gsap/ScrollTrigger") return next("gsap/dist/ScrollTrigger", context);
    if (name.startsWith("./") && context.parentURL?.endsWith(".tsx")) return next(name + ".tsx", context);
    if (!name.startsWith("@/")) return next(name, context);
    const ext = name.startsWith("@/components/") ? ".tsx" : ".ts";
    return {shortCircuit:true, url:new URL("../src/" + name.slice(2) + ext, import.meta.url).href};
  },
  load(url, context, next) {
    if (!url.includes("/src/") || !/\.tsx?$/.test(url)) return next(url, context);
    const source = readFileSync(fileURLToPath(url), "utf8");
    const result = ts.transpileModule(source, {compilerOptions: {
      module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
    }});
    return {shortCircuit:true, format:"commonjs", source:result.outputText};
  },
});
const { HomeExperience } = require("@/components/public/HomeExperience");
const { MenuExperience } = require("@/components/public/MenuExperience");
const { SEED_SITE_DATA: site } = require("@/lib/seed-data");
const { moveSection, publishLayout, hasHomeTarget } = require("@/lib/home-layout");
hooks.deregister();

const render = (sections, component = HomeExperience) =>
  renderToStaticMarkup(React.createElement(component, {data: {...site, sections}}));
const ids = html => Array.from(html.matchAll(/<section id="([^"]+)"/g), m => m[1]);
const expected = ["hero","marquee","categories","signatures","collage","crave-box","about","reviews","order","find-us"];

test("promotion placements, copy controls and custom links stay on their intended pages", () => {
  const promotions = ["announcement","homepage","menu","popup"].map(placement => ({
    id: placement, placement, title: placement + " special", promo_code: placement + "123",
    cta_label: "Shop " + placement, cta_url: "/menu?q=" + placement,
  }));
  function page(component, sections = site.sections) {
    return renderToStaticMarkup(React.createElement(component, {data: {...site, promotions, sections}}));
  }
  const home = page(HomeExperience);
  const menu = page(MenuExperience);
  assert.ok(home.indexOf("announcement special") < home.indexOf('id="marquee"'));
  assert.ok(home.indexOf("homepage special") > home.indexOf('id="marquee"'));
  assert.doesNotMatch(home, /menu123|popup123/);
  assert.doesNotMatch(menu, /announcement123|homepage123|popup123/);
  for (const [html, placements] of [[home, ["announcement","homepage"]], [page(HomeExperience, []), ["announcement","homepage"]], [menu, ["menu"]]]) {
    for (const key of placements) {
      assert.ok(html.includes("Copy promo code " + key + "123"));
      assert.ok(html.includes("Shop " + key));
      assert.ok(html.includes('href="/menu?q=' + key + '"'));
    }
  }
});

test("render follows saved positions, including reversed and missing sections", () => {
  assert.deepEqual(ids(render([...site.sections].reverse())), expected);
  const reversed = site.sections.map((row,i) => ({...row, display_order: 10-i}));
  assert.deepEqual(ids(render(reversed)), [...expected].reverse());
  for (const [index, row] of site.sections.entries()) {
    const hidden = site.sections.map(s => s.id === row.id ? {...s, is_visible:false} : s);
    assert.deepEqual(ids(render(hidden)), expected.filter((_,i) => i !== index));
  }
  assert.deepEqual(ids(render([])), []);
});

test("hidden destinations disappear from home and menu navigation", () => {
  for (const page of [HomeExperience, MenuExperience]) {
    const html = render([], page);
    assert.doesNotMatch(html, /href="\/#(about|order|crave-box|find-us)"/);
    assert.match(render(site.sections, page), /href="\/#order"/);
  }
  assert.equal(hasHomeTarget("/#find-us", []), false);
  assert.equal(hasHomeTarget("/menu", []), true);
});

function localDatabase(rows, fail = false) {
  const writes = [];
  return {
    writes,
    from(table) {
      assert.equal(table, "website_sections");
      const conditions = {};
      let patch;
      const matching = () => rows.filter(row => Object.entries(conditions).every(([k,v]) => row[k] === v));
      return {
        select() { return this; },
        eq(k,v) { conditions[k] = v; return this; },
        then(resolve) { resolve({data:matching()}); },
        update(fields) { patch = fields; return this; },
        single() {
          const [row] = matching();
          if (!row || fail) return {error:true};
          writes.push(row.id);
          Object.assign(row, patch);
          return {data:{id:row.id}};
        },
      };
    },
  };
}

test("publishing only writes changed sections and the new order survives a reload", async () => {
  const saved = structuredClone(site.sections);
  const db = localDatabase(saved);
  assert.equal(await publishLayout(db, site.sections, site.sections), false);
  assert.deepEqual(db.writes, []);
  const next = moveSection(site.sections, 1, 1);
  next[7].is_visible = false;
  assert.equal(await publishLayout(db, site.sections, next), true);
  assert.equal(db.writes.length, 3);
  assert.deepEqual(ids(render(saved)), ["hero","categories","marquee","signatures","collage","crave-box","about","order","find-us"]);
  for (const [i,row] of saved.entries()) {
    assert.deepEqual(row.published_content, site.sections[i].published_content);
    assert.deepEqual(row.draft_content, site.sections[i].draft_content);
  }
  await publishLayout(db, next, site.sections);
  assert.deepEqual(ids(render(saved)), expected);
});

test("stale layouts and failed writes do not report success", async () => {
  const next = moveSection(site.sections, 1, -1);
  const stale = localDatabase(structuredClone(next));
  await assert.rejects(publishLayout(stale, site.sections, next));
  assert.deepEqual(stale.writes, []);
  await assert.rejects(publishLayout(localDatabase(structuredClone(site.sections), true), site.sections, next));
});
