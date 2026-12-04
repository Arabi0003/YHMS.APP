import "server-only";
import { getSupabaseAdminClient } from "@/lib/supabase/admin-server";

/**
 * Reads runtime feature switches set from HIFZ-MAINTENANCE (table maint_feature_state).
 * ONLY ids listed in DEFAULTS are honoured here; each is consumed by real code (see references).
 * Fails safe: if the table is missing/unreachable the documented default applies.
 *  - hms.chatbot.enabled  -> src/app/api/chat/route.ts
 *  - hms.maintenance_mode -> src/lib/auth/school-guard.ts
 */
const DEFAULTS = { "hms.chatbot.enabled": true, "hms.maintenance_mode": false } as const;
export type FeatureId = keyof typeof DEFAULTS;

let cache: { at: number; values: Partial<Record<FeatureId, boolean>> } | null = null;
const TTL_MS = 15_000;

export async function isFeatureEnabled(id: FeatureId): Promise<boolean> {
  const now = Date.now();
  if (!cache || now - cache.at > TTL_MS) {
    const values: Partial<Record<FeatureId, boolean>> = {};
    try {
      const { data, error } = await getSupabaseAdminClient().from("maint_feature_state").select("feature_id, enabled").in("feature_id", Object.keys(DEFAULTS));
      if (!error) for (const r of data ?? []) values[r.feature_id as FeatureId] = !!r.enabled;
    } catch { /* keep defaults */ }
    cache = { at: now, values };
  }
  return cache.values[id] ?? DEFAULTS[id];
}
