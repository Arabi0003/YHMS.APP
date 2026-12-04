// Terminal bootstrap + authenticator enrolment for the FIRST owner.
// Run from maintenance/:   set -a; . ./.env.local; set +a; node scripts/enroll-owner.ts
//
// "Proof of ownership": this only works for someone who holds the server-side SUPABASE_SECRET_KEY and
// MAINT_ENC_KEY (i.e. controls the infrastructure) and only while NO owner has completed enrolment.
// Knowing the owner's email alone grants nothing. Nothing is written to files; the secret and recovery codes
// are printed to THIS terminal only, so clear your scrollback afterwards.
import { createClient } from "@supabase/supabase-js";
import { ask, need } from "./_prompt.ts";
import { encryptSecret, generateRecoveryCodes, hashPassword, hashRecoveryCode, passwordPolicyError } from "../src/lib/crypto.ts";
import { generateTotpSecret, otpauthUri, verifyTotp } from "../src/lib/totp.ts";

need("NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SECRET_KEY", "MAINT_ENC_KEY");
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const email = (process.env.OWNER_EMAIL ?? "yalerimahifzmanagementsystem@gmail.com").trim().toLowerCase();
const audit = (event: string, severity: "info" | "warning" | "critical", outcome = "success") =>
  sb.from("maint_audit_events").insert({ event, severity, outcome, details: { via: "terminal", email }, correlation_id: crypto.randomUUID() });

const { data: owners } = await sb.from("maint_staff").select("id, email, totp_enabled").eq("role", "owner");
if (owners?.some((o) => o.totp_enabled)) {
  console.error("An owner with MFA already exists. Refusing. (Lost authenticator? Use an owner's recovery code, or the break-glass reset-mfa procedure in SECURITY.md.)");
  process.exit(1);
}
let id = owners?.find((o) => o.email === email)?.id as string | undefined;
if ((owners?.length ?? 0) > 0 && !id) { console.error("An owner exists under a different email and has not finished enrolment. Refusing to create another."); process.exit(1); }

if (!id) {
  console.log(`Creating the initial owner for ${email}`);
  const username = (await ask("Username [owner]: ")).toLowerCase() || "owner";
  const name = (await ask("Display name: ")) || "Owner";
  const p1 = await ask("Choose a password (hidden): ", true), p2 = await ask("Repeat password (hidden): ", true);
  const problem = p1 !== p2 ? "Passwords do not match." : passwordPolicyError(p1);
  if (problem) { console.error(problem); process.exit(1); }
  const { data, error } = await sb.from("maint_staff").insert({ email, username, display_name: name, role: "owner", password_hash: await hashPassword(p1) }).select("id").single();
  if (error || !data) { console.error("Could not create owner:", error?.message); process.exit(1); }
  id = data.id; await audit("owner.created", "critical");
}

const secret = generateTotpSecret();
await sb.from("maint_staff").update({ totp_pending_secret_enc: encryptSecret(secret) }).eq("id", id);
const uri = otpauthUri("HIFZ-MAINTENANCE", email, secret);
console.log("\nScan this QR code with Google Authenticator or Microsoft Authenticator:\n");
try {
  const QR = (await import("qrcode")).default ?? (await import("qrcode"));
  console.log(await QR.toString(uri, { type: "terminal", small: true }));
} catch { console.log("(QR rendering unavailable: run `npm install` in maintenance/. Use the manual key below.)"); }
console.log(`Manual setup key : ${secret}`);
console.log(`Account / issuer : ${email} / HIFZ-MAINTENANCE   (time-based, 6 digits, 30 s)\n`);

for (let i = 1; i <= 5; i++) {
  const code = await ask(`Enter the 6-digit code from the app (${i}/5): `);
  const step = verifyTotp(secret, code);
  if (step === null) { console.log("Wrong code."); await audit("mfa.enroll_code_wrong", "warning", "failure"); continue; }
  const codes = generateRecoveryCodes();
  await sb.from("maint_recovery_codes").delete().eq("staff_id", id);
  await sb.from("maint_recovery_codes").insert(codes.map((c) => ({ staff_id: id, code_hash: hashRecoveryCode(c) })));
  await sb.from("maint_staff").update({ totp_secret_enc: encryptSecret(secret), totp_pending_secret_enc: null, totp_enabled: true, last_totp_step: step }).eq("id", id);
  await audit("mfa.enrolled", "critical");
  console.log("\nMFA is ACTIVE. Recovery codes (each works once; shown only now - store them offline):\n");
  codes.forEach((c) => console.log("  " + c));
  console.log("\nNow clear this terminal's scrollback. Sign in at the maintenance app with your email and password.");
  process.exit(0);
}
console.error("Too many wrong codes. Re-run to start a fresh enrolment."); process.exit(1);
