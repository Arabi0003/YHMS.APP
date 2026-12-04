// Break-glass password reset for a maintenance account (email-based recovery is NOT available until SMTP is configured).
// Requires the server-side SUPABASE_SECRET_KEY. Forces a password change at next sign-in, revokes all sessions, audits as critical.
// Usage (from maintenance/):  set -a; . ./.env.local; set +a; node scripts/reset-password.ts someone@example.com
import { createClient } from "@supabase/supabase-js";
import { ask, need } from "./_prompt.ts";
import { hashPassword, passwordPolicyError } from "../src/lib/crypto.ts";

need("NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SECRET_KEY");
const email = process.argv[2]?.trim().toLowerCase();
if (!email) { console.error("Usage: node scripts/reset-password.ts <email>"); process.exit(1); }
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const { data: u } = await sb.from("maint_staff").select("id, status").eq("email", email).maybeSingle();
if (!u || u.status === "revoked") { console.error("No resettable account with that email."); process.exit(1); }
const p1 = await ask("New temporary password (hidden): ", true), p2 = await ask("Repeat (hidden): ", true);
const problem = p1 !== p2 ? "Passwords do not match." : passwordPolicyError(p1);
if (problem) { console.error(problem); process.exit(1); }
await sb.from("maint_staff").update({ password_hash: await hashPassword(p1), must_change_password: true, updated_at: new Date().toISOString() }).eq("id", u.id);
await sb.from("maint_sessions").update({ revoked_at: new Date().toISOString() }).eq("staff_id", u.id).is("revoked_at", null);
await sb.from("maint_audit_events").insert({ staff_id: u.id, event: "password.reset_breakglass", severity: "critical", outcome: "success", target: u.id, details: { via: "terminal" }, correlation_id: crypto.randomUUID() });
console.log("Password reset. The user must change it at next sign-in; all their sessions were revoked.");
