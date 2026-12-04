import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { audit, clientIp, isRateLimited, json, recordAttempt, requireStaff } from "@/lib/auth";
import { decryptSecret } from "@/lib/crypto";
import { verifyTotp } from "@/lib/totp";

/** Step-up: prove possession of the authenticator again before a sensitive operation. */
export async function POST(req: NextRequest) {
  const r = await requireStaff(undefined, { allowMustChange: true });
  if (!r) return json({ ok: false, error: "Not authenticated." }, 401);
  const ip = clientIp(req), ident = r.staff.username.toLowerCase();
  if (await isRateLimited(ident, ip)) return json({ ok: false, error: "Too many attempts. Try again later." }, 429);
  let body: { code?: unknown };
  try { body = await req.json(); } catch { return json({ ok: false, error: "Invalid request." }, 400); }
  const sb = db();
  const { data: row } = await sb.from("maint_staff").select("totp_secret_enc, last_totp_step").eq("id", r.staff.id).single();
  const step = row?.totp_secret_enc && typeof body.code === "string" ? verifyTotp(decryptSecret(row.totp_secret_enc), body.code) : null;
  if (step === null || (row?.last_totp_step != null && step <= Number(row.last_totp_step))) {
    await recordAttempt(ident, ip, "totp", false);
    await audit("reverify.failed", { staffId: r.staff.id, ip, severity: "warning", outcome: "failure" });
    return json({ ok: false, error: "Invalid code. A code can only be used once; wait for the next one." }, 401);
  }
  const { data: upd } = await sb.from("maint_staff").update({ last_totp_step: step }).eq("id", r.staff.id)
    .or(`last_totp_step.is.null,last_totp_step.lt.${step}`).select("id");
  if (!upd?.length) return json({ ok: false, error: "Invalid code." }, 401);
  await sb.from("maint_sessions").update({ reverified_at: new Date().toISOString() }).eq("id", r.sessionId);
  await recordAttempt(ident, ip, "totp", true);
  await audit("reverify.ok", { staffId: r.staff.id, ip });
  return json({ ok: true });
}
