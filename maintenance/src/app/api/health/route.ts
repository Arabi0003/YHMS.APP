import { db } from "@/lib/db";
import { audit, forbidden, json, requireStaff } from "@/lib/auth";
import { runHealth } from "@/lib/health";

/** Run all checks now and store the results. Auditors are read-only and cannot trigger runs. */
export async function POST() {
  const r = await requireStaff(["owner", "developer", "maintenance_admin"]);
  if (!r) return forbidden();
  const checks = await runHealth();
  await db().from("maint_health_checks").insert(checks.map((c) => ({ check_id: c.id, status: c.status, latency_ms: c.latencyMs, detail: c.detail, checked_by: r.staff.id })));
  await audit("health.run", { staffId: r.staff.id, details: { failed: checks.filter((c) => c.status === "fail").map((c) => c.id) } });
  return json({ ok: true, checks });
}
