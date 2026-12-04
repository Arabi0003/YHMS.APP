import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { audit, clientIp, forbidden, json, needsReverify, requireStaff, reverifyRequired } from "@/lib/auth";
import { describeDevice } from "@/lib/policy";
import { isUuidLike } from "@/lib/ids";

/** GET: own sessions (owners may pass ?all=1). Token hashes are never returned. */
export async function GET(req: NextRequest) {
  const r = await requireStaff();
  if (!r) return forbidden();
  const all = r.staff.role === "owner" && new URL(req.url).searchParams.get("all") === "1";
  let q = db().from("maint_sessions").select("id, staff_id, ip, user_agent, created_at, last_seen_at, expires_at, mfa_verified")
    .is("revoked_at", null).gt("expires_at", new Date().toISOString()).order("last_seen_at", { ascending: false }).limit(200);
  if (!all) q = q.eq("staff_id", r.staff.id);
  const { data } = await q;
  return json({ ok: true, sessions: (data ?? []).map((s) => ({ id: s.id, staffId: s.staff_id, ip: s.ip, device: describeDevice(s.user_agent), createdAt: s.created_at, lastSeenAt: s.last_seen_at, current: s.id === r.sessionId })) });
}

/** POST {staffId?, includeCurrent?}: revoke all sessions of self (default) or, for owners, of another account. */
export async function POST(req: NextRequest) {
  const r = await requireStaff();
  if (!r) return forbidden();
  let b: { staffId?: unknown; includeCurrent?: unknown } = {};
  try { b = await req.json(); } catch { /* defaults */ }
  const target = typeof b.staffId === "string" ? b.staffId : r.staff.id;
  if (!isUuidLike(target)) return json({ ok: false, error: "Invalid id." }, 400);
  if (target !== r.staff.id) {
    if (r.staff.role !== "owner") return forbidden();
    if (needsReverify(r)) return reverifyRequired();
  }
  let q = db().from("maint_sessions").update({ revoked_at: new Date().toISOString() }).eq("staff_id", target).is("revoked_at", null);
  if (target === r.staff.id && b.includeCurrent !== true) q = q.neq("id", r.sessionId);
  await q;
  await audit("session.revoke_all", { staffId: r.staff.id, ip: clientIp(req), target, severity: "warning" });
  return json({ ok: true });
}
