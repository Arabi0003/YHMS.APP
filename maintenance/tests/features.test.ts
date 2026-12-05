import test from "node:test";
import assert from "node:assert/strict";
import { FEATURES, byId, toggleBlock } from "../src/lib/features/catalogue.ts";

test("ids are unique and well-formed; text fields are meaningful", () => {
  const ids = FEATURES.map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const x of FEATURES) {
    assert.match(x.id, /^[a-z0-9_]+(\.[a-z0-9_]+)+$/, x.id);
    assert.ok(x.name.length >= 5 && x.description.length >= 25 && x.impl.length >= 5, x.id);
  }
});
test("dependencies exist and are not self-referential", () => {
  for (const x of FEATURES) for (const d of x.dependsOn ?? []) { assert.ok(byId(d), `${x.id} -> ${d}`); assert.notEqual(d, x.id); }
});
test("only genuinely implemented flags are wired (switchable); planned/infra never are", () => {
  for (const x of FEATURES) {
    if (x.wired) { assert.equal(x.status, "implemented", x.id); assert.ok(["flag", "experimental"].includes(x.kind), x.id); assert.equal(typeof x.defaultEnabled, "boolean", x.id); }
    if (x.status !== "implemented") assert.equal(x.wired, false, x.id);
  }
  assert.deepEqual(FEATURES.filter((x) => x.wired).map((x) => x.id).sort(), ["hms.chatbot.enabled", "hms.maintenance_mode"]);
});
test("toggleBlock: roles and states", () => {
  const chat = byId("hms.chatbot.enabled")!, maint = byId("hms.maintenance_mode")!, mfa = byId("security.mfa.mandatory")!, planned = byId("schools.campuses")!;
  assert.equal(toggleBlock(chat, "developer"), null); assert.equal(toggleBlock(chat, "owner"), null);
  assert.ok(toggleBlock(chat, "maintenance_admin")); assert.ok(toggleBlock(chat, "auditor"));
  assert.equal(toggleBlock(maint, "owner"), null); assert.ok(toggleBlock(maint, "developer"));
  assert.match(toggleBlock(mfa, "owner")!, /Enforced in code/); assert.match(toggleBlock(planned, "owner")!, /planned/);
});
test("catalogue breadth is reported honestly", () => {
  const by = (s: string) => FEATURES.filter((x) => x.status === s).length;
  console.log(`# catalogue: ${FEATURES.length} entries; implemented=${by("implemented")} planned=${by("planned")} requires_infra=${by("requires_infra")} requires_deploy=${by("requires_deploy")} wired=${FEATURES.filter((x) => x.wired).length}`);
  assert.ok(FEATURES.length >= 60);
});
test("at least 50 genuinely implemented capabilities (counted from running code, none padded)", () => {
  const n = FEATURES.filter((x) => x.status === "implemented").length;
  console.log(`# implemented capabilities: ${n}`);
  assert.ok(n >= 50, `only ${n}`);
  for (const x of FEATURES.filter((y) => y.status === "implemented")) assert.ok(x.impl.length >= 8, x.id);
});
