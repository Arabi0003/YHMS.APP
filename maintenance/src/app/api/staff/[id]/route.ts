import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { audit, clientIp, forbidden, json, needsReverify, requireStaff, reverifyRequired } from "@/lib/auth";
import { checkStaffAction, type StaffAction } from "@/lib/policy";
import { isUuidLike } from "@/lib/ids";

const ACTIONS: StaffAction[] = ["set_role", "suspend", "reactivate", "revoke", "reset_mfa"];

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const r = await requireStaff(["owner"]);
  if (!r) return forbidden();
  const { id } = await ctx.params;
  if (!isUuidLike(id)) return json({ ok: false, error: "Invalid id." }, 400);
  let b: { action?: unknown; role?: unknown };
  try { b = await req.json(); } catch { return json({ ok: false, error: "Invalid request." }, 400); }
  const action = b.action as StaffAction;
  if (!ACTIONS.includes(action)) return json({ ok: false, error: "Unknown action." }, 400);

  const sb = db(), ip = clientIp(req);
  const { data: t } = await sb.from("maint_staff").select("id, role, status").eq("id", id).maybeSingle();
  if (!t) return json({ ok: false, error: "Not found." }, 404);
  const { count } = await sb.from("maint_staff").select("id", { count: "exact", head: true }).eq("role", "owner").eq("status", "active");

  const v = checkStaffAction({ actor: { id: r.staff.id, role: r.staff.role }, target: t as never, action, newRole: typeof b.role === "string" ? b.role : undefined, activeOwners: count ?? 0 });
  if (!v.ok) { await audit(`staff.${action}_denied`, { staffId: r.staff.id, ip, target: id, outcome: "denied", severity: "warning", details: { reason: v.reason } }); return json({ ok: false, error: v.reason }, 403); }
  if (needsReverify(r)) return reverifyRequired();

  const now = new Date().toISOString();
  const kill = () => sb.from("maint_sessions").update({ revoked_at: now }).eq("staff_id", id).is("revoked_at", null);
  if (action === "set_role") { await sb.from("maint_staff").update({ role: b.role, updated_at: now }).eq("id", id); await kill(); }
  if (action === "suspend") { await sb.from("maint_staff").update({ status: "suspended", updated_at: now }).eq("id", id); await kill(); }
  if (action === "reactivate") await sb.from("maint_staff").update({ status: "active", updated_at: now }).eq("id", id);
  if (action === "revoke") { await sb.from("maint_staff").update({ status: "revoked", updated_at: now }).eq("id", id); await kill(); }
  if (action === "reset_mfa") {
    await sb.from("maint_staff").update({ totp_secret_enc: null, totp_pending_secret_enc: null, totp_enabled: false, last_totp_step: null, updated_at: now }).eq("id", id);
    await sb.from("maint_recovery_codes").delete().eq("staff_id", id);
    await kill();
  }
  await audit(`staff.${action}`, { staffId: r.staff.id, ip, target: id, severity: "critical", details: action === "set_role" ? { from: t.role, to: b.role } : {} });
  return json({ ok: true });
}
