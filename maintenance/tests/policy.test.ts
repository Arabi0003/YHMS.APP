import test from "node:test";
import assert from "node:assert/strict";
import { checkCreate, checkStaffAction, canRevokeSession, isFresh, describeDevice, REVERIFY_WINDOW_MS, type Role } from "../src/lib/policy.ts";

const owner = { id: "o1", role: "owner" as Role };
const T = (role: Role, status: "active" | "suspended" | "revoked" = "active", id = "t1") => ({ id, role, status });

test("only owners can create staff; unknown roles rejected", () => {
  for (const r of ["developer", "maintenance_admin", "auditor"] as Role[]) assert.equal(checkCreate(r, "auditor").ok, false);
  assert.equal(checkCreate("owner", "developer").ok, true);
  assert.equal(checkCreate("owner", "superuser").ok, false);
  assert.equal(checkCreate("owner", "").ok, false);
});
test("non-owners can never manage staff, including escalating themselves or others", () => {
  for (const role of ["developer", "maintenance_admin", "auditor"] as Role[])
    for (const action of ["set_role", "suspend", "reactivate", "revoke", "reset_mfa"] as const) {
      assert.equal(checkStaffAction({ actor: { id: "a", role }, target: T("auditor", "active", "b"), action, newRole: "owner", activeOwners: 1 }).ok, false);
      assert.equal(checkStaffAction({ actor: { id: "a", role }, target: T(role, "active", "a"), action, newRole: "owner", activeOwners: 1 }).ok, false);
    }
});
test("owner cannot act on own account", () => {
  for (const action of ["set_role", "suspend", "revoke", "reset_mfa", "reactivate"] as const)
    assert.equal(checkStaffAction({ actor: owner, target: T("owner", "active", "o1"), action, newRole: "developer", activeOwners: 2 }).ok, false);
});
test("set_role: valid change ok; same role, unknown role rejected", () => {
  assert.equal(checkStaffAction({ actor: owner, target: T("auditor"), action: "set_role", newRole: "developer", activeOwners: 1 }).ok, true);
  assert.equal(checkStaffAction({ actor: owner, target: T("auditor"), action: "set_role", newRole: "auditor", activeOwners: 1 }).ok, false);
  assert.equal(checkStaffAction({ actor: owner, target: T("auditor"), action: "set_role", newRole: "god", activeOwners: 1 }).ok, false);
});
test("last active owner is protected from demotion, suspension and revocation", () => {
  const t = T("owner", "active", "o2");
  assert.equal(checkStaffAction({ actor: owner, target: t, action: "set_role", newRole: "developer", activeOwners: 1 }).ok, false);
  assert.equal(checkStaffAction({ actor: owner, target: t, action: "suspend", activeOwners: 1 }).ok, false);
  assert.equal(checkStaffAction({ actor: owner, target: t, action: "revoke", activeOwners: 1 }).ok, false);
  assert.equal(checkStaffAction({ actor: owner, target: t, action: "suspend", activeOwners: 2 }).ok, true);
});
test("state transitions: suspend only active; reactivate only suspended; revoked is final", () => {
  assert.equal(checkStaffAction({ actor: owner, target: T("developer", "suspended"), action: "suspend", activeOwners: 1 }).ok, false);
  assert.equal(checkStaffAction({ actor: owner, target: T("developer", "active"), action: "reactivate", activeOwners: 1 }).ok, false);
  assert.equal(checkStaffAction({ actor: owner, target: T("developer", "suspended"), action: "reactivate", activeOwners: 1 }).ok, true);
  for (const action of ["set_role", "suspend", "reactivate", "revoke", "reset_mfa"] as const)
    assert.equal(checkStaffAction({ actor: owner, target: T("developer", "revoked"), action, newRole: "auditor", activeOwners: 1 }).ok, false);
});
test("session revocation: own always; others only by owner", () => {
  assert.ok(canRevokeSession({ id: "d", role: "developer" }, "d"));
  assert.ok(!canRevokeSession({ id: "d", role: "developer" }, "x"));
  assert.ok(!canRevokeSession({ id: "m", role: "maintenance_admin" }, "x"));
  assert.ok(canRevokeSession(owner, "x"));
});
test("re-verification freshness window", () => {
  const now = 1_700_000_000_000, iso = (ms: number) => new Date(ms).toISOString();
  assert.equal(isFresh(null, now), false); assert.equal(isFresh(undefined, now), false);
  assert.equal(isFresh(iso(now - 1000), now), true);
  assert.equal(isFresh(iso(now - REVERIFY_WINDOW_MS), now), true);
  assert.equal(isFresh(iso(now - REVERIFY_WINDOW_MS - 1), now), false);
  assert.equal(isFresh(iso(now + 60_000), now), false);   // future timestamps rejected
  assert.equal(isFresh("garbage", now), false);
});
test("device description", () => {
  assert.equal(describeDevice("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36 Edg/120"), "Edge on Windows");
  assert.equal(describeDevice("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36"), "Chrome on Android");
  assert.equal(describeDevice("Mozilla/5.0 (iPhone; CPU iPhone OS 17) AppleWebKit Version/17 Safari/604"), "Safari on iOS");
  assert.equal(describeDevice(null), "Unknown device");
});
