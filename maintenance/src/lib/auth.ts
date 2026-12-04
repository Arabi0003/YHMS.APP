import "server-only";
import { cookies, headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { db } from "./db";
import { randomToken, sha256Hex } from "./crypto";
import { isFresh } from "./policy";

export type Role = "owner" | "developer" | "maintenance_admin" | "auditor";
export type Staff = {
  id: string; username: string; email: string; display_name: string; role: Role;
  totp_enabled: boolean; status: string; must_change_password: boolean;
};
export const COOKIE = "hm_session";
const ABSOLUTE_MS = 12 * 3600_000;   // hard session lifetime
const IDLE_MS = 30 * 60_000;         // idle timeout
export const MAX_FAILS_PER_ID = 5, MAX_FAILS_PER_IP = 20, WINDOW_MIN = 15;

export function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

/** Never pass passwords, OTPs, recovery codes or secrets in `details`. */
export async function audit(event: string, o: {
  staffId?: string | null; ip?: string; severity?: "info" | "warning" | "critical"; details?: Record<string, unknown>;
  target?: string; outcome?: "success" | "failure" | "denied"; correlationId?: string;
} = {}) {
  await db().from("maint_audit_events").insert({
    staff_id: o.staffId ?? null, event, severity: o.severity ?? "info", ip: o.ip ?? null, details: o.details ?? {},
    target: o.target ?? null, outcome: o.outcome ?? "success", correlation_id: o.correlationId ?? crypto.randomUUID(),
  });
}

export async function isRateLimited(identifier: string, ip: string): Promise<boolean> {
  const since = new Date(Date.now() - WINDOW_MIN * 60_000).toISOString();
  const [a, b] = await Promise.all([
    db().from("maint_login_attempts").select("id", { count: "exact", head: true }).eq("identifier", identifier).eq("success", false).gte("created_at", since),
    db().from("maint_login_attempts").select("id", { count: "exact", head: true }).eq("ip", ip).eq("success", false).gte("created_at", since),
  ]);
  return (a.count ?? 0) >= MAX_FAILS_PER_ID || (b.count ?? 0) >= MAX_FAILS_PER_IP;
}
export async function recordAttempt(identifier: string, ip: string, kind: "password" | "totp" | "recovery", success: boolean) {
  await db().from("maint_login_attempts").insert({ identifier, ip, kind, success });
}

export async function createSession(staffId: string, req: NextRequest, res: NextResponse) {
  const token = randomToken();
  await db().from("maint_sessions").insert({
    staff_id: staffId, token_hash: sha256Hex(token), mfa_verified: false, ip: clientIp(req),
    user_agent: (req.headers.get("user-agent") ?? "").slice(0, 300),
    expires_at: new Date(Date.now() + ABSOLUTE_MS).toISOString(),
  });
  res.cookies.set(COOKIE, token, {
    httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: ABSOLUTE_MS / 1000,
  });
}

export type Resolved = { staff: Staff; sessionId: string; mfaVerified: boolean; reverifiedAt: string | null };

export async function resolveSession(token: string | undefined): Promise<Resolved | null> {
  if (!token) return null;
  const { data: s } = await db().from("maint_sessions").select("id, staff_id, mfa_verified, expires_at, last_seen_at, revoked_at, reverified_at")
    .eq("token_hash", sha256Hex(token)).maybeSingle();
  if (!s || s.revoked_at) return null;
  const now = Date.now();
  if (new Date(s.expires_at).getTime() < now || new Date(s.last_seen_at).getTime() + IDLE_MS < now) return null;
  const { data: staff } = await db().from("maint_staff")
    .select("id, username, email, display_name, role, totp_enabled, status, must_change_password").eq("id", s.staff_id).maybeSingle();
  if (!staff || staff.status !== "active") return null;
  await db().from("maint_sessions").update({ last_seen_at: new Date().toISOString() }).eq("id", s.id);
  return { staff: staff as Staff, sessionId: s.id, mfaVerified: s.mfa_verified, reverifiedAt: s.reverified_at ?? null };
}

export async function revokeSession(sessionId: string) {
  await db().from("maint_sessions").update({ revoked_at: new Date().toISOString() }).eq("id", sessionId);
}

/** Server-side gate for pages and API routes. Requires a fully MFA-verified session and an allowed role. */
export async function requireStaff(allowed?: Role[], opts: { allowMustChange?: boolean } = {}): Promise<Resolved | null> {
  const r = await resolveSession((await cookies()).get(COOKIE)?.value);
  if (!r || !r.mfaVerified) return null;
  if (allowed && !allowed.includes(r.staff.role)) return null;
  if (r.staff.must_change_password && !opts.allowMustChange) return null;
  return r;
}

/** Sensitive operations need a TOTP re-verification within the last 5 minutes. */
export const needsReverify = (r: Resolved) => !isFresh(r.reverifiedAt);
export const reverifyRequired = () => json({ ok: false, error: "Re-verification required.", code: "REVERIFY" }, 403);
export const forbidden = () => json({ ok: false, error: "Forbidden." }, 403);

/** For the half-authenticated MFA step (password OK, MFA pending). */
export async function requirePending(req: NextRequest): Promise<Resolved | null> {
  const r = await resolveSession(req.cookies.get(COOKIE)?.value);
  return r && !r.mfaVerified ? r : null;
}

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
export async function currentIpFromHeaders() { return (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown"; }
