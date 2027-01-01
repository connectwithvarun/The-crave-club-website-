import test from "node:test";
import assert from "node:assert/strict";
import { validateChange, version } from "../src/lib/team.ts";

const member = {
  id: "ab", is_active: true, updated_at: "v1",
  grants: [{ id: "1", role: "staff" }, { id: "2", role: "manager" }],
};
const valid = [
  { action: "grant", role: "owner" },
  { action: "revoke", role: "manager" },
  { action: "replace", previous: "staff", role: "owner" },
  { action: "disable" },
];

test("an owner cannot change their own roles or disable their account", () => {
  for (const change of valid) assert.equal(validateChange("AB", member, change), null);
});

test("allow explicit changes to another account and preserve unrelated grants", () => {
  for (const change of valid) assert.deepEqual(validateChange("owner", member, change), change);
  const disabled = { ...member, is_active: false };
  assert.deepEqual(validateChange("owner", disabled, { action: "enable" }), { action: "enable" });
  assert.equal(validateChange("owner", disabled, { action: "disable" }), null);
  assert.equal(member.grants.length, 2);
});

test("invalid roles, duplicates, absent grants and invalid actions are rejected", () => {
  for (const change of [
    { action: "grant", role: "superuser" }, { action: "enable" },
    { action: "grant", role: "staff" }, { action: "revoke", role: "owner" },
    { action: "replace", previous: "manager", role: "staff" },
    { action: "replace", previous: "owner", role: "owner" },
    null, { action: "delete" },
  ]) assert.equal(validateChange("owner", member, change), null);
});

test("stale profile, role change or re-grant invalidates the edit, query order does not", () => {
  const initial = version(member);
  assert.equal(initial, version({ ...member, grants: [...member.grants].reverse() }));
  for (const differences of [
    { updated_at: "v2" }, { grants: [] },
    { grants: [member.grants[0], { id: "2", role: "owner" }] },
    { grants: [member.grants[0], { id: "3", role: "manager" }] },
  ]) assert.notEqual(initial, version({ ...member, ...differences }));
});
