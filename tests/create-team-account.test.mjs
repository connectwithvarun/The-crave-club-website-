import test from "node:test";
import assert from "node:assert/strict";
import { handle } from "../supabase/functions/create-team-account/handler.ts";

const config = { url: "https://example.test", anon: "public", secret: "private" };
const account = { email: "Member@example.test", password: "test-only-password", role: "staff" };
async function run(input = account, { owner = true, active = true, duplicate = false, grant = true, auth = true } = {}) {
  const calls = [];
  const req = new Request(config.url, { method: "POST", headers: { authorization: "Bearer actor" }, body: JSON.stringify(input) });
  const response = await handle(req, config, async (url, options) => {
    const path = new URL(url).pathname;
    calls.push({ path, ...options });
    if (path === "/auth/v1/user") return Response.json({ id: "owner" }, { status: auth ? 200 : 401 });
    if (path === "/auth/v1/admin/users") return duplicate
      ? Response.json({ code: "email_exists" }, { status: 422 })
      : Response.json({ id: "new", email: "member@example.test" });
    if (options.method === "POST") return new Response(null, { status: grant ? 201 : 403 });
    return Response.json([{ role: owner ? "owner" : "manager", profiles: { is_active: active } }]);
  });
  const result = await response.json();
  assert.ok(!JSON.stringify(result).includes(account.password));
  return { calls, code: result.code };
}

for (const role of ["manager", "staff"]) test("creates a confirmed " + role + " and grants access as owner", async () => {
  const { calls, code } = await run({ ...account, role, granted_by: "ignored" });
  assert.equal(code, "created");
  assert.deepEqual(JSON.parse(calls[2].body), { email: "member@example.test", password: account.password, email_confirm: true });
  assert.equal(calls[2].headers.apikey, config.secret);
  assert.equal(calls[3].headers.authorization, "Bearer actor");
  assert.equal(calls[3].path, "/rest/v1/user_roles");
  assert.deepEqual(JSON.parse(calls[3].body), { user_id: "new", role, granted_by: "owner" });
});

test("blocked callers and invalid input never reach Auth creation", async () => {
  for (const options of [{ auth: false }, { active: false }, { owner: false }]) {
    assert.ok((await run(account, options)).calls.length <= 2);
  }
  for (const change of [{ role: "owner" }, { email: "bad" }, { password: "short" }, { password: "€".repeat(25) }]) {
    assert.equal((await run({ ...account, ...change })).calls.length, 2);
  }
});

test("duplicates are untouched and incomplete grants are reported", async () => {
  const duplicate = await run(account, { duplicate: true });
  assert.equal(duplicate.code, "duplicate");
  assert.equal(duplicate.calls.length, 3);
  assert.equal((await run(account, { grant: false })).code, "unassigned");
});
