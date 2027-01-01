import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { canAccessAdminPage, canManageMenu } from "../src/lib/admin-access.ts";

const root = "src/app/admin";
const pages = readdirSync(root, { recursive: true })
  .map(file => file.replaceAll("\\", "/"))
  .filter(file => file.endsWith("page.tsx") && file !== "login/page.tsx");

for (const file of pages) {
  const path = ("/admin/" + file).replace("/page.tsx", "");
  test(path, () => {
    const source = readFileSync(root + "/" + file, "utf8");
    assert.ok(source.includes('await requireAdminPage("' + path + '")'));
    assert.equal(canAccessAdminPage([], path), false);
    assert.equal(canAccessAdminPage(["owner"], path), true);
    assert.equal(canAccessAdminPage(["manager"], path),
      !["/admin/settings", "/admin/backup", "/admin/users"].includes(path));
    assert.equal(canAccessAdminPage(["staff"], path),
      ["/admin", "/admin/menu", "/admin/menu/items"].includes(path));
  });
}

test("unknown routes and role combinations", () => {
  assert.equal(canAccessAdminPage(["owner"], "/admin/unknown"), false);
  assert.equal(canAccessAdminPage(["manager", "owner"], "/admin/users"), true);
  assert.equal(canManageMenu(["staff"]), false);
  assert.equal(canManageMenu(["staff", "manager"]), true);
  assert.equal(canManageMenu(["owner"]), true);
});
