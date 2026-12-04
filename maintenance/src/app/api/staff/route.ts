import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { audit, clientIp, forbidden, json, needsReverify, requireStaff, reverifyRequired } from "@/lib/auth";
import { hashPassword, passwordPolicyError } from "@/lib/crypto";
import { checkCreate } from "@/lib/policy";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, USER = /^[a-z0-9._-]{3,32}$/;

/** Create a staff account (owner only, requires fresh re-verification). Account must change password and enrol MFA on first login. */
export async function POST(req: NextRequest) {
  const r = await requireStaff(["owner"]);
  if (!r) return forbidden();
  let b: { email?: unknown; username?: unknown; displayName?: unknown; role?: unknown; temporaryPassword?: unknown };
  try { b = await req.json(); } catch { return json({ ok: false, error: "Invalid request." }, 400); }
  const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
  const username = typeof b.username === "string" ? b.username.trim().toLowerCase() : "";
  const displayName = typeof b.displayName === "string" ? b.displayName.trim().slice(0, 80) : "";
  const pw = typeof b.temporaryPassword === "string" ? b.temporaryPassword : "";
  if (!EMAIL.test(email) || !USER.test(username) || !displayName) return json({ ok: false, error: "Valid email, username (3-32 of a-z 0-9 . _ -) and name are required." }, 400);
  const v = checkCreate(r.staff.role, String(b.role));
  if (!v.ok) { await audit("staff.create_denied", { staffId: r.staff.id, ip: clientIp(req), outcome: "denied", severity: "warning" }); return json({ ok: false, error: v.reason }, 403); }
  const pwProblem = passwordPolicyError(pw);
  if (pwProblem) return json({ ok: false, error: pwProblem }, 400);
  if (needsReverify(r)) return reverifyRequired();

  const { data, error } = await db().from("maint_staff").insert({
    email, username, display_name: displayName, role: b.role, password_hash: await hashPassword(pw),
    must_change_password: true, created_by: r.staff.id,
  }).select("id").single();
  if (error) return json({ ok: false, error: error.code === "23505" ? "Email or username already exists." : "Could not create account." }, error.code === "23505" ? 409 : 500);
  await audit("staff.created", { staffId: r.staff.id, ip: clientIp(req), target: data.id, severity: "warning", details: { role: b.role } });
  return json({ ok: true, id: data.id });
}
