import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.SUPABASE_URL || "";

// Server-side privileged key only. Never fall back to the public/anon key: with it,
// audit writes would silently fail (or, worse, appear to work under weaker policies).
const supabaseServiceKey =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "";

function getAdminClient() {
  if (!supabaseUrl || !supabaseServiceKey) {
    console.error("[Audit] Missing Supabase URL or Secret Key for server-side logging.");
    return null;
  }
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export interface AuditEvent {
  school_id: string;
  user_id?: string;
  user_name?: string;
  user_role?: string;
  module:
    | "auth" | "students" | "teachers" | "classes" | "groups"
    | "assignments" | "attendance" | "support" | "roles" | "system";
  action: "create" | "read" | "update" | "delete" | "login" | "logout" | "status_change";
  target_type?: string;
  target_id?: string;
  description?: string;
  description_ar?: string;
  metadata?: Record<string, unknown>;
  ip_address?: string;
}

const SENSITIVE_KEYS = [
  "password", "token", "secret", "api_key", "apikey",
  "authorization", "cookie", "session", "refresh_token",
];

function sanitize(obj?: Record<string, unknown>): Record<string, unknown> {
  if (!obj) return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (SENSITIVE_KEYS.some((s) => k.toLowerCase().includes(s))) continue;
    if (typeof v === "object" && v !== null && !Array.isArray(v)) {
      out[k] = sanitize(v as Record<string, unknown>);
    } else {
      out[k] = v;
    }
  }
  return out;
}

/**
 * Write an audit log entry. Uses the admin key so it bypasses RLS safely on the server.
 * Never throws — logging failures must not break the caller.
 */
export async function logAudit(event: AuditEvent): Promise<void> {
  try {
    const client = getAdminClient();
    if (!client) return;

    const { error } = await client.from("audit_logs").insert({
      school_id: event.school_id,
      user_id: event.user_id ?? null,
      user_name: event.user_name ?? null,
      user_role: event.user_role ?? "unknown",
      module: event.module,
      action: event.action,
      target_type: event.target_type ?? null,
      target_id: event.target_id ?? null,
      description: event.description ?? null,
      description_ar: event.description_ar ?? null,
      metadata: sanitize(event.metadata),
      ip_address: event.ip_address ?? null,
    });
    if (error) console.error("[Audit] insert error:", error.message);
  } catch (err) {
    console.error("[Audit] exception:", err);
  }
}