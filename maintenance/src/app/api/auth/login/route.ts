import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { audit, clientIp, createSession, isRateLimited, json, recordAttempt } from "@/lib/auth";
import { DUMMY_HASH, verifyPassword } from "@/lib/crypto";

export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  let body: { identifier?: unknown; password?: unknown };
  try { body = await req.json(); } catch { return json({ ok: false, error: "Invalid request." }, 400); }
  const identifier = typeof body.identifier === "string" ? body.identifier.trim().toLowerCase().slice(0, 200) : "";
  const password = typeof body.password === "string" ? body.password.slice(0, 500) : "";
  if (!identifier || !password) return json({ ok: false, error: "Invalid request." }, 400);

  if (await isRateLimited(identifier, ip)) {
    await audit("login.rate_limited", { ip, severity: "warning", details: { identifier } });
    return json({ ok: false, error: "Too many attempts. Try again later." }, 429);
  }

  // Exact match on lower-cased columns (staff are stored lower-cased). No wildcard/filter syntax from user input.
  const cols = "id, password_hash, status, totp_enabled";
  let { data: staff } = await db().from("maint_staff").select(cols).eq("email", identifier).maybeSingle();
  if (!staff) ({ data: staff } = await db().from("maint_staff").select(cols).eq("username", identifier).maybeSingle());

  // Always run one scrypt verification so response time doesn't reveal whether the account exists.
  const ok = await verifyPassword(password, staff?.password_hash ?? DUMMY_HASH);
  if (!staff || !ok || staff.status !== "active") {
    await recordAttempt(identifier, ip, "password", false);
    await audit("login.failed", { staffId: staff?.id, ip, severity: "warning" });
    return json({ ok: false, error: "Invalid credentials." }, 401);
  }

  await recordAttempt(identifier, ip, "password", true);
  // Suspicious-login signal: first sign-in from an IP this account has never used (only meaningful once it has history).
  const [{ count: prior }, { count: sameIp }] = await Promise.all([
    db().from("maint_sessions").select("id", { count: "exact", head: true }).eq("staff_id", staff.id),
    db().from("maint_sessions").select("id", { count: "exact", head: true }).eq("staff_id", staff.id).eq("ip", ip),
  ]);
  if ((prior ?? 0) > 0 && (sameIp ?? 0) === 0) await audit("login.new_ip", { staffId: staff.id, ip, severity: "warning", details: { note: "first sign-in from this IP" } });
  const res = json({ ok: true, next: staff.totp_enabled ? "verify" : "enroll" });
  await createSession(staff.id, req, res);
  await audit("login.password_ok", { staffId: staff.id, ip });
  return res;
}
