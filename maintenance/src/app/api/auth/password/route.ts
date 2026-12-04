import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { audit, clientIp, isRateLimited, json, recordAttempt, requireStaff } from "@/lib/auth";
import { hashPassword, passwordPolicyError, verifyPassword } from "@/lib/crypto";

/** Change own password. Revokes every OTHER session of this account. */
export async function POST(req: NextRequest) {
  const r = await requireStaff(undefined, { allowMustChange: true });
  if (!r) return json({ ok: false, error: "Not authenticated." }, 401);
  const ip = clientIp(req), ident = r.staff.username.toLowerCase();
  if (await isRateLimited(ident, ip)) return json({ ok: false, error: "Too many attempts. Try again later." }, 429);
  let body: { current?: unknown; next?: unknown };
  try { body = await req.json(); } catch { return json({ ok: false, error: "Invalid request." }, 400); }
  if (typeof body.current !== "string" || typeof body.next !== "string") return json({ ok: false, error: "Invalid request." }, 400);
  const problem = passwordPolicyError(body.next);
  if (problem) return json({ ok: false, error: problem }, 400);
  if (body.next === body.current) return json({ ok: false, error: "Choose a different password." }, 400);

  const sb = db();
  const { data: row } = await sb.from("maint_staff").select("password_hash").eq("id", r.staff.id).single();
  if (!row || !(await verifyPassword(body.current, row.password_hash))) {
    await recordAttempt(ident, ip, "password", false);
    await audit("password.change_failed", { staffId: r.staff.id, ip, severity: "warning", outcome: "failure" });
    return json({ ok: false, error: "Current password is incorrect." }, 401);
  }
  await sb.from("maint_staff").update({ password_hash: await hashPassword(body.next), must_change_password: false, updated_at: new Date().toISOString() }).eq("id", r.staff.id);
  await sb.from("maint_sessions").update({ revoked_at: new Date().toISOString() }).eq("staff_id", r.staff.id).neq("id", r.sessionId).is("revoked_at", null);
  await audit("password.changed", { staffId: r.staff.id, ip, target: r.staff.id, severity: "warning" });
  return json({ ok: true });
}
