import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { audit, clientIp, forbidden, json, needsReverify, requireStaff, reverifyRequired } from "@/lib/auth";
import { canRevokeSession } from "@/lib/policy";
import { isUuidLike } from "@/lib/ids";

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const r = await requireStaff();
  if (!r) return forbidden();
  const { id } = await ctx.params;
  if (!isUuidLike(id)) return json({ ok: false, error: "Invalid id." }, 400);
  const { data: s } = await db().from("maint_sessions").select("id, staff_id").eq("id", id).is("revoked_at", null).maybeSingle();
  if (!s) return json({ ok: false, error: "Not found." }, 404);
  if (!canRevokeSession({ id: r.staff.id, role: r.staff.role }, s.staff_id)) return forbidden();
  if (s.staff_id !== r.staff.id && needsReverify(r)) return reverifyRequired();
  await db().from("maint_sessions").update({ revoked_at: new Date().toISOString() }).eq("id", id);
  await audit("session.revoked", { staffId: r.staff.id, ip: clientIp(req), target: s.staff_id, severity: "warning", details: { sessionId: id } });
  return json({ ok: true });
}
