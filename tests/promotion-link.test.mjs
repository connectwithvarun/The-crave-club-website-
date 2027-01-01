import test from "node:test";
import assert from "node:assert/strict";
import { promotionLink } from "../src/lib/promotion-link.ts";

test("offer buttons preserve menu filters, section links and external destinations", () => {
  for (const value of ["/menu", "/menu?category=the-bun-club", "/#order", "#order", "https://example.org/offer?code=SAVE20"]) {
    assert.equal(promotionLink("  " + value + "  "), value);
  }
});

test("unsafe or incomplete destinations cannot become customer-facing buttons", () => {
  for (const value of [null, "", "  ", "javascript:alert(1)", "data:text/html,test", "//other.example", "/\\other.example", "https://", "https://user:pass@example.org", "menu"]) {
    assert.equal(promotionLink(value), null);
  }
});
