import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { audit, clientIp, forbidden, json, needsReverify, requireStaff, reverifyRequired } from "@/lib/auth";
import { isUuidLike } from "@/lib/ids";

/** Activate / deactivate a school. The HMS API refuses inactive schools (school-guard). */
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const r = await requireStaff(["owner", "developer", "maintenance_admin"]);
  if (!r) return forbidden();
  const { id } = await ctx.params;
  if (!isUuidLike(id)) return json({ ok: false, error: "Invalid id." }, 400);
  let b: { status?: unknown };
  try { b = await req.json(); } catch { return json({ ok: false, error: "Invalid request." }, 400); }
  if (b.status !== "active" && b.status !== "inactive") return json({ ok: false, error: "status must be active or inactive." }, 400);
  if (needsReverify(r)) return reverifyRequired();
  const sb = db();
  const { data: s } = await sb.from("schools").select("id, status, name").eq("id", id).maybeSingle();
  if (!s) return json({ ok: false, error: "School not found." }, 404);
  if (s.status === b.status) return json({ ok: false, error: `School is already ${s.status}.` }, 409);
  const { error } = await sb.from("schools").update({ status: b.status, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return json({ ok: false, error: "Could not update school." }, 500);
  await audit("hms.school.status", { staffId: r.staff.id, ip: clientIp(req), target: id, severity: "critical", details: { from: s.status, to: b.status, name: s.name } });
  return json({ ok: true });
}
