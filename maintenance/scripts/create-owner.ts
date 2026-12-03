// Bootstrap the first OWNER account. No password is stored in code or Git.
// Usage (from maintenance/):  OWNER_EMAIL=... OWNER_USERNAME=... OWNER_NAME="..." node scripts/create-owner.ts
// The password is read interactively (hidden), or from OWNER_PASSWORD for automation.
import { createClient } from "@supabase/supabase-js";
import { hashPassword, passwordPolicyError } from "../src/lib/crypto.ts";

async function ask(prompt: string): Promise<string> {
  process.stdout.write(prompt);
  const stdin = process.stdin; stdin.setRawMode?.(true); stdin.resume(); stdin.setEncoding("utf8");
  let s = "";
  return new Promise((res) => stdin.on("data", function on(ch: string) {
    for (const c of ch) {
      if (c === "\r" || c === "\n") { stdin.setRawMode?.(false); stdin.pause(); stdin.off("data", on); process.stdout.write("\n"); return res(s); }
      if (c === "\u0003") process.exit(1);
      if (c === "\u007f") s = s.slice(0, -1); else s += c;
    }
  }));
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY;
const email = process.env.OWNER_EMAIL?.trim().toLowerCase(), username = process.env.OWNER_USERNAME?.trim().toLowerCase();
const name = process.env.OWNER_NAME?.trim();
if (!url || !key || !email || !username || !name) { console.error("Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, OWNER_EMAIL, OWNER_USERNAME, OWNER_NAME."); process.exit(1); }

const sb = createClient(url, key, { auth: { persistSession: false } });
const { count } = await sb.from("maint_staff").select("id", { count: "exact", head: true }).eq("role", "owner");
if ((count ?? 0) > 0) { console.error("An owner already exists. Refusing to create another."); process.exit(1); }

const password = process.env.OWNER_PASSWORD ?? (await ask("Owner password (hidden): "));
const problem = passwordPolicyError(password);
if (problem) { console.error(problem); process.exit(1); }

const { error } = await sb.from("maint_staff").insert({
  email, username, display_name: name, role: "owner", password_hash: await hashPassword(password),
});
if (error) { console.error("Failed:", error.message); process.exit(1); }
await sb.from("maint_audit_events").insert({ event: "owner.created", severity: "critical", details: { email } });
console.log("Owner created. Log in at the maintenance app; you will be required to enrol an authenticator.");
