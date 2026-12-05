import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { audit, clientIp, forbidden, json, needsReverify, requireStaff, reverifyRequired } from "@/lib/auth";
import { toCsv } from "@/lib/csv";

/** Audit export (CSV text inside JSON). Owner and auditor only, step-up required, capped at 5000 newest events. */
export async function GET(req: NextRequest) {
  const r = await requireStaff(["owner", "auditor"]);
  if (!r) return forbidden();
  if (needsReverify(r)) return reverifyRequired();
  const { data, error } = await db().from("maint_audit_events").select("id, created_at, event, severity, outcome, staff_id, target, ip, correlation_id").order("id", { ascending: false }).limit(5000);
  if (error) return json({ ok: false, error: "Could not export." }, 500);
  await audit("audit.exported", { staffId: r.staff.id, ip: clientIp(req), outcome: "success", severity: "warning", details: { rows: data.length } });
  return json({ ok: true, rows: data.length, csv: toCsv(data, ["id", "created_at", "event", "severity", "outcome", "staff_id", "target", "ip", "correlation_id"]) });
}
