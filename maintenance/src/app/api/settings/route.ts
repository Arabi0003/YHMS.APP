import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { audit, clientIp, forbidden, json, needsReverify, requireStaff, reverifyRequired } from "@/lib/auth";
import { validateSetting } from "@/lib/modules/core";

/** Update one operational setting. Owner only; step-up required. */
export async function PUT(req: NextRequest) {
  const r = await requireStaff();
  if (!r) return forbidden();
  if (r.staff.role !== "owner") return json({ ok: false, error: "Only an owner can change settings." }, 403);
  let b: { key?: unknown; value?: unknown };
  try { b = await req.json(); } catch { return json({ ok: false, error: "Invalid request." }, 400); }
  const v = validateSetting(String(b.key ?? ""), b.value);
  if (!v.ok) return json({ ok: false, error: v.error }, 400);
  if (needsReverify(r)) return reverifyRequired();
  const { error } = await db().from("maint_settings").upsert({ key: String(b.key), value: v.value, updated_by: r.staff.id, updated_at: new Date().toISOString() });
  if (error) return json({ ok: false, error: "Could not save." }, 500);
  await audit("settings.updated", { staffId: r.staff.id, ip: clientIp(req), target: String(b.key), outcome: "success", severity: "warning" });
  return json({ ok: true });
}
