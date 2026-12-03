import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { audit, clientIp, isRateLimited, json, recordAttempt, requirePending } from "@/lib/auth";
import { decryptSecret, generateRecoveryCodes, hashRecoveryCode, normalizeRecoveryCode } from "@/lib/crypto";
import { verifyTotp } from "@/lib/totp";

export async function POST(req: NextRequest) {
  const r = await requirePending(req);
  if (!r) return json({ ok: false, error: "Not authenticated." }, 401);
  const ip = clientIp(req);
  const ident = r.staff.username.toLowerCase();
  if (await isRateLimited(ident, ip)) {
    await audit("mfa.rate_limited", { staffId: r.staff.id, ip, severity: "warning" });
    return json({ ok: false, error: "Too many attempts. Try again later." }, 429);
  }

  let body: { code?: unknown; recoveryCode?: unknown };
  try { body = await req.json(); } catch { return json({ ok: false, error: "Invalid request." }, 400); }
  const sb = db();

  const { data: row } = await sb.from("maint_staff").select("totp_secret_enc, totp_pending_secret_enc, totp_enabled, last_totp_step").eq("id", r.staff.id).single();
  if (!row) return json({ ok: false, error: "Not authenticated." }, 401);

  const finish = async (extra: Record<string, unknown> = {}) => {
    await sb.from("maint_sessions").update({ mfa_verified: true }).eq("id", r.sessionId);
    await sb.from("maint_staff").update({ last_login_at: new Date().toISOString() }).eq("id", r.staff.id);
    return json({ ok: true, ...extra });
  };

  // --- Recovery-code path (enrolled accounts only)
  if (typeof body.recoveryCode === "string" && row.totp_enabled) {
    const h = hashRecoveryCode(body.recoveryCode);
    const valid = normalizeRecoveryCode(body.recoveryCode).length === 10;
    const { data: hit } = valid
      ? await sb.from("maint_recovery_codes").select("id").eq("staff_id", r.staff.id).eq("code_hash", h).is("used_at", null).maybeSingle()
      : { data: null };
    if (!hit) {
      await recordAttempt(ident, ip, "recovery", false);
      await audit("mfa.recovery_failed", { staffId: r.staff.id, ip, severity: "warning" });
      return json({ ok: false, error: "Invalid code." }, 401);
    }
    // Atomic single-use: only succeeds if still unused.
    const { data: used } = await sb.from("maint_recovery_codes").update({ used_at: new Date().toISOString() }).eq("id", hit.id).is("used_at", null).select("id");
    if (!used?.length) return json({ ok: false, error: "Invalid code." }, 401);
    await recordAttempt(ident, ip, "recovery", true);
    const { count } = await sb.from("maint_recovery_codes").select("id", { count: "exact", head: true }).eq("staff_id", r.staff.id).is("used_at", null);
    await audit("mfa.recovery_used", { staffId: r.staff.id, ip, severity: "warning", details: { remaining: count ?? 0 } });
    return finish({ recoveryCodesRemaining: count ?? 0 });
  }

  const code = typeof body.code === "string" ? body.code : "";

  // --- Enrolment confirmation: proves the authenticator app holds the secret, then enables MFA.
  if (!row.totp_enabled) {
    if (!row.totp_pending_secret_enc) return json({ ok: false, error: "Start enrolment first." }, 409);
    const step = verifyTotp(decryptSecret(row.totp_pending_secret_enc), code);
    if (step === null) { await recordAttempt(ident, ip, "totp", false); return json({ ok: false, error: "Invalid code." }, 401); }
    const codes = generateRecoveryCodes();
    await sb.from("maint_recovery_codes").delete().eq("staff_id", r.staff.id);
    await sb.from("maint_recovery_codes").insert(codes.map((c) => ({ staff_id: r.staff.id, code_hash: hashRecoveryCode(c) })));
    await sb.from("maint_staff").update({
      totp_secret_enc: row.totp_pending_secret_enc, totp_pending_secret_enc: null, totp_enabled: true,
      last_totp_step: step, updated_at: new Date().toISOString(),
    }).eq("id", r.staff.id);
    await recordAttempt(ident, ip, "totp", true);
    await audit("mfa.enrolled", { staffId: r.staff.id, ip, severity: "warning" });
    return finish({ recoveryCodes: codes }); // shown once; only hashes are stored
  }

  // --- Normal login second factor
  const step = verifyTotp(decryptSecret(row.totp_secret_enc!), code);
  if (step === null || (row.last_totp_step !== null && step <= Number(row.last_totp_step))) {
    await recordAttempt(ident, ip, "totp", false);
    await audit("mfa.failed", { staffId: r.staff.id, ip, severity: "warning", details: { replay: step !== null } });
    return json({ ok: false, error: "Invalid code." }, 401);
  }
  // Replay protection: a time-step can only be used once (compare-and-set).
  const { data: upd } = await sb.from("maint_staff").update({ last_totp_step: step }).eq("id", r.staff.id)
    .or(`last_totp_step.is.null,last_totp_step.lt.${step}`).select("id");
  if (!upd?.length) return json({ ok: false, error: "Invalid code." }, 401);
  await recordAttempt(ident, ip, "totp", true);
  await audit("login.success", { staffId: r.staff.id, ip });
  return finish();
}
