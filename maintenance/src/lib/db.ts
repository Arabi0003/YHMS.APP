import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Service-role client. Only the maintenance server may hold this key; it is never sent to browsers. */
export function db() {
  const url = process.env.MAINT_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Maintenance database configuration is missing.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}
