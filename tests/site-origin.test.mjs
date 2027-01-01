import test from "node:test";
import assert from "node:assert/strict";
import { resolveSiteOrigin } from "../src/lib/site-origin.ts";

const primary = "https://theecraveclub.netlify.app";
const previous = "https://the-crave-club-gurugram.netlify.app";

test("missing, stale and development addresses resolve to the verified production domain", () => {
  for (const value of [undefined, "", previous, "http://localhost:3000", "https://localhost",
    "http://127.0.0.1", "http://[::1]", "invalid", "https://your-domain.com",
    "https://deploy-preview-7--theecraveclub.netlify.app", "https://name:password@restaurant.in"]) {
    assert.equal(resolveSiteOrigin(undefined, value), primary);
  }
});

test("Netlify's primary URL takes precedence over stale configuration", () => {
  assert.equal(resolveSiteOrigin("http://theecraveclub.netlify.app/", previous), primary);
  assert.equal(resolveSiteOrigin("https://restaurant.in/", primary), "https://restaurant.in");
});

test("other hosts may configure a clean HTTPS origin without a trailing slash or query", () => {
  assert.equal(resolveSiteOrigin("", "https://Restaurant.in/menu?q=abc#test"), "https://restaurant.in");
});
