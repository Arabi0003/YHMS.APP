import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { audit, clientIp, json, requirePending } from "@/lib/auth";
import { encryptSecret } from "@/lib/crypto";
import { generateTotpSecret, otpauthUri } from "@/lib/totp";

/** Starts (or restarts) authenticator enrolment for a password-verified, not-yet-enrolled account. */
export async function POST(req: NextRequest) {
  const r = await requirePending(req);
  if (!r) return json({ ok: false, error: "Not authenticated." }, 401);
  if (r.staff.totp_enabled) return json({ ok: false, error: "MFA is already enabled." }, 409);

  const secret = generateTotpSecret();
  await db().from("maint_staff").update({ totp_pending_secret_enc: encryptSecret(secret), updated_at: new Date().toISOString() }).eq("id", r.staff.id);
  await audit("mfa.enroll_started", { staffId: r.staff.id, ip: clientIp(req) });
  // The secret is shown once so it can be scanned/typed into the authenticator app.
  return json({ ok: true, secret, otpauthUri: otpauthUri("HIFZ-MAINTENANCE", r.staff.email, secret) });
}
