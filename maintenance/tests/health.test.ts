import test from "node:test";
import assert from "node:assert/strict";
import { summarize } from "../src/lib/health-core.ts";
test("summarize health", () => {
  assert.equal(summarize([]).overall, "unknown");
  assert.equal(summarize([{ status: "not_configured" }]).overall, "unknown");
  assert.equal(summarize([{ status: "ok" }, { status: "not_configured" }]).overall, "healthy");
  assert.equal(summarize([{ status: "ok" }, { status: "fail" }]).overall, "degraded");
  assert.equal(summarize([{ status: "fail" }, { status: "not_configured" }]).overall, "down");
  assert.deepEqual(summarize([{ status: "ok" }, { status: "fail" }, { status: "not_configured" }]), { overall: "degraded", ok: 1, fail: 1, notConfigured: 1 });
});
