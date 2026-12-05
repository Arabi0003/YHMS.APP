import test from "node:test";
import assert from "node:assert/strict";
import { MODULES, moduleById, validateFields, planAction, compareSemver, validatePolicy } from "../src/lib/modules/core.ts";

const rel = moduleById("releases")!;
test("module definitions are internally consistent", () => {
  for (const m of MODULES) {
    assert.match(m.table, /^maint_[a-z_]+$/); assert.ok(m.description.length > 30);
    const statuses = new Set([m.initialStatus, ...m.actions.flatMap((a) => [a.to, ...a.from])]);
    for (const a of m.actions) { assert.ok(a.roles.length && a.from.length, `${m.id}.${a.id}`); assert.ok(!a.roles.includes("auditor" as never), "auditors are read-only"); }
    assert.ok(statuses.has(m.initialStatus));
    for (const f of m.fields) if (f.type === "select") assert.ok(f.options?.length, `${m.id}.${f.name}`);
    assert.ok(!m.createRoles.includes("auditor" as never));
  }
  assert.deepEqual(MODULES.map((m) => m.id), ["releases", "deployments", "incidents", "tasks", "windows", "backups", "announcements", "changes", "access_reviews", "runbooks", "issues"]);
});
test("validateFields: required, types, whitelist, normalisation", () => {
  const ok = validateFields(rel.fields, { platform: "android", version: "1.2.3", channel: "stable", title: " First ", notes: "", evil: "x", status: "released" });
  assert.ok(ok.ok); if (ok.ok) { assert.equal(ok.values.title, "First"); assert.equal(ok.values.notes, null); assert.ok(!("evil" in ok.values)); assert.ok(!("status" in ok.values)); }
  for (const bad of [{ platform: "web", version: "1.2.3", channel: "stable", title: "x" }, { platform: "ios", version: "1.2", channel: "stable", title: "x" },
    { platform: "ios", version: "1.2.3", channel: "stable", title: "" }, { platform: "ios", version: "1.2.3", channel: "stable", title: "x".repeat(121) }, { platform: "ios", version: "v1.2.3", channel: "stable", title: "x" }])
    assert.equal(validateFields(rel.fields, bad).ok, false);
  const inc = moduleById("incidents")!; assert.equal(validateFields(inc.fields, { title: "t", severity: "catastrophic" }).ok, false);
  const bk = moduleById("backups")!;
  assert.equal(validateFields(bk.fields, { kind: "manual_dump", taken_at: "not a date" }).ok, false);
  assert.equal(validateFields(bk.fields, { kind: "manual_dump", taken_at: "2026-12-01T10:00:00Z", size_mb: -5 }).ok, false);
  const good = validateFields(bk.fields, { kind: "manual_dump", taken_at: "2026-12-01T10:00:00Z", size_mb: "12.5" }); assert.ok(good.ok && good.values.size_mb === 12.5);
  const t = moduleById("tasks")!; assert.equal(validateFields(t.fields, { title: "x", assignee: "not-a-uuid" }).ok, false); assert.equal(validateFields(t.fields, { title: "x", due_date: "2026-02-30x" }).ok, false);
});
test("release workflow: only allowed roles and states", () => {
  const p = (a: string, status: string, role: any, input = {}) => planAction(rel, a, { status }, role, "u1", input, new Date("2026-12-05T00:00:00Z"));
  assert.ok(p("submit", "draft", "developer").ok);
  assert.equal(p("approve", "pending_approval", "developer").ok, false);       // developers cannot approve
  assert.equal(p("approve", "pending_approval", "maintenance_admin").ok, false);
  const ap = p("approve", "pending_approval", "owner"); assert.ok(ap.ok && ap.patch.status === "approved" && ap.patch.approved_by === "u1" && ap.patch.approved_at === "2026-12-05T00:00:00.000Z");
  assert.equal(p("approve", "draft", "owner").ok, false);                       // cannot skip submission
  assert.equal(p("publish", "pending_approval", "owner").ok, false);            // cannot publish unapproved
  assert.ok(p("publish", "approved", "developer").ok);
  assert.equal(p("rollback", "approved", "owner").ok, false);                   // only released releases roll back
  assert.equal(p("rollback", "released", "owner").ok, false);                   // reason required
  const rb = p("rollback", "released", "owner", { rollback_reason: "crash on login" }); assert.ok(rb.ok && rb.patch.rollback_reason === "crash on login" && rb.patch.status === "rolled_back");
  assert.equal(p("rollback", "released", "developer", { rollback_reason: "x" }).ok, false);
  assert.equal(p("submit", "released", "owner").ok, false);
  assert.equal(p("explode", "draft", "owner").ok, false);
  assert.equal(p("submit", "draft", "auditor").ok, false);
});
test("planAction cannot be used to smuggle other columns", () => {
  const r = planAction(rel, "rollback", { status: "released" }, "owner", "u1", { rollback_reason: "ok", approved_by: "attacker", status: "draft" });
  assert.ok(r.ok); if (r.ok) { assert.equal(r.patch.status, "rolled_back"); assert.notEqual(r.patch.approved_by, "attacker"); }
});
test("incident, task, backup, deployment transitions", () => {
  const inc = moduleById("incidents")!, bk = moduleById("backups")!, dep = moduleById("deployments")!;
  assert.equal(planAction(inc, "resolve", { status: "open" }, "maintenance_admin", "u", {}).ok, false);   // resolution required
  assert.ok(planAction(inc, "resolve", { status: "investigating" }, "maintenance_admin", "u", { resolution: "fixed" }).ok);
  assert.equal(planAction(inc, "reopen", { status: "resolved" }, "maintenance_admin", "u", {}).ok, false);
  assert.ok(planAction(inc, "reopen", { status: "resolved" }, "developer", "u", {}).ok);
  const v = planAction(bk, "verify", { status: "recorded" }, "maintenance_admin", "m1", {}); assert.ok(v.ok && v.patch.verified_by === "m1");
  assert.equal(planAction(bk, "verify", { status: "verified" }, "owner", "m1", {}).ok, false);
  assert.equal(planAction(bk, "verify", { status: "recorded" }, "developer", "m1", {}).ok, false);
  assert.equal(planAction(dep, "rolled_back", { status: "succeeded" }, "developer", "u", {}).ok, false);
  assert.ok(planAction(dep, "rolled_back", { status: "succeeded" }, "owner", "u", {}).ok);
});
test("semver comparison and app-version policy rules", () => {
  assert.equal(compareSemver("1.2.3", "1.2.3"), 0); assert.equal(compareSemver("1.2.3", "1.10.0"), -1); assert.equal(compareSemver("2.0.0", "1.99.99"), 1);
  assert.equal(compareSemver("1.0.0-beta.1", "1.0.0"), -1); assert.equal(compareSemver("1.0.0", "1.0.0-rc.1"), 1);
  assert.equal(validatePolicy("1.2.0", "1.0.0"), null); assert.equal(validatePolicy("1.2.0", "1.2.0"), null);
  assert.ok(validatePolicy("1.2.0", "1.3.0")); assert.ok(validatePolicy("1.2", "1.0.0")); assert.ok(validatePolicy("abc", "1.0.0"));
});

import { SETTINGS, validateSetting, backupAlert, versionDecision } from "../src/lib/modules/core.ts";
test("settings validation", () => {
  assert.deepEqual(validateSetting("backup_max_age_days", "14"), { ok: true, value: "14" });
  for (const bad of ["0", "366", "abc", "1.5", "-1", ""]) assert.equal(validateSetting("backup_max_age_days", bad).ok, false, bad);
  assert.equal(validateSetting("nope", "1").ok, false);
  assert.equal(validateSetting("public_status_message", "<script>").ok, false);
  assert.equal(validateSetting("public_status_message", "x".repeat(201)).ok, false);
  assert.deepEqual(validateSetting("public_status_message", "  All good  "), { ok: true, value: "All good" });
  assert.ok(SETTINGS.every((s) => validateSetting(s.key, s.default).ok));
});
test("backup staleness alert", () => {
  const now = new Date("2026-12-05T00:00:00Z");
  assert.equal(backupAlert(null, 7, now).level, "critical");
  assert.equal(backupAlert("2026-12-03T00:00:00Z", 7, now).level, "ok");
  assert.equal(backupAlert("2026-11-20T00:00:00Z", 7, now).level, "warning");
});
test("public version decision", () => {
  const p = { latest_version: "1.4.0", min_supported_version: "1.2.0", update_url: null, message: null };
  assert.deepEqual([versionDecision(p, "1.4.0").updateAvailable, versionDecision(p, "1.4.0").forceUpdate], [false, false]);
  assert.deepEqual([versionDecision(p, "1.3.0").updateAvailable, versionDecision(p, "1.3.0").forceUpdate], [true, false]);
  assert.deepEqual([versionDecision(p, "1.1.9").updateAvailable, versionDecision(p, "1.1.9").forceUpdate], [true, true]);
  assert.equal(versionDecision(p, "garbage").forceUpdate, null); assert.equal(versionDecision(p, null).updateAvailable, null);
});

test("governance modules: approvals, reviews, runbooks, issues", () => {
  const ch = moduleById("changes")!, ar = moduleById("access_reviews")!, an = moduleById("announcements")!, rb = moduleById("runbooks")!, is = moduleById("issues")!;
  assert.equal(planAction(ch, "approve", { status: "submitted" }, "developer", "u", {}).ok, false);
  assert.ok(planAction(ch, "approve", { status: "submitted" }, "owner", "o1", {}).ok);
  assert.equal(planAction(ch, "implement", { status: "submitted" }, "developer", "u", {}).ok, false);
  assert.ok(planAction(ch, "implement", { status: "approved" }, "developer", "u", {}).ok);
  assert.equal(planAction(ar, "complete", { status: "open" }, "owner", "o1", {}).ok, false);
  const done = planAction(ar, "complete", { status: "open" }, "owner", "o1", { findings: "All roles correct" });
  assert.ok(done.ok && done.patch.reviewer === "o1");
  assert.equal(planAction(ar, "complete", { status: "open" }, "maintenance_admin", "m", { findings: "x" }).ok, false);
  assert.equal(planAction(an, "publish", { status: "published" }, "owner", "o", {}).ok, false);
  assert.ok(planAction(an, "publish", { status: "draft" }, "maintenance_admin", "m", {}).ok);
  assert.equal(planAction(rb, "activate", { status: "draft" }, "maintenance_admin", "m", {}).ok, false);
  assert.ok(planAction(is, "workaround", { status: "open" }, "developer", "d", { workaround: "restart" }).ok);
  assert.equal(planAction(is, "workaround", { status: "fixed" }, "developer", "d", { workaround: "x" }).ok, false);
});
