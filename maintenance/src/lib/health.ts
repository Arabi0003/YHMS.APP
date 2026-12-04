import "server-only";
import { db } from "./db";
import { summarize, type Check } from "./health-core";

export { summarize };
export type { Check };

async function timed(id: string, name: string, fn: () => Promise<{ status: Check["status"]; detail: string }>): Promise<Check> {
  const t = Date.now();
  try {
    const r = await Promise.race([fn(), new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timed out after 8s")), 8000))]);
    return { id, name, ...r, latencyMs: Date.now() - t };
  } catch (e) {
    return { id, name, status: "fail", detail: (e as Error).message.slice(0, 200), latencyMs: Date.now() - t };
  }
}

// Sentinel table (or column) per migration: presence means that migration was applied.
const MIGRATION_SENTINELS: [string, string, string][] = [
  ["001", "schools", "id"], ["002", "teachers", "id"], ["003", "parents", "id"], ["008", "user_roles", "id"],
  ["010", "attendance_records", "id"], ["015", "quran_ayahs", "id"], ["016", "hifz_targets", "id"],
  ["017", "murajaah_plans", "id"], ["019", "student_risk_assessments", "id"], ["020", "yhms_audit_logs", "id"],
  ["022", "maint_staff", "id"], ["023", "maint_sessions", "reverified_at"], ["024", "maint_feature_state", "feature_id"],
];

export async function runHealth(): Promise<Check[]> {
  const sb = db();
  const url = process.env.MAINT_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anon = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
  const hms = process.env.HMS_BASE_URL;

  return Promise.all([
    timed("database", "Database connectivity", async () => {
      const r = await sb.from("schools").select("id", { count: "exact", head: true });
      return r.error ? { status: "fail", detail: r.error.message } : { status: "ok", detail: `${r.count ?? 0} school record(s) readable` };
    }),
    timed("auth_service", "Supabase Auth service", async () => {
      if (!url || !anon) return { status: "not_configured", detail: "NEXT_PUBLIC_SUPABASE_URL / PUBLISHABLE_KEY not set" };
      const r = await fetch(`${url}/auth/v1/health`, { headers: { apikey: anon } });
      return r.ok ? { status: "ok", detail: `HTTP ${r.status}` } : { status: "fail", detail: `HTTP ${r.status}` };
    }),
    timed("storage_service", "Supabase Storage service", async () => {
      const r = await sb.storage.listBuckets();
      return r.error ? { status: "fail", detail: r.error.message } : { status: "ok", detail: `${r.data.length} bucket(s)` };
    }),
    timed("hms_app", "HMS web application", async () => {
      if (!hms) return { status: "not_configured", detail: "Set HMS_BASE_URL to monitor the HMS site" };
      const r = await fetch(hms, { redirect: "manual" });
      return r.status < 500 ? { status: "ok", detail: `HTTP ${r.status}` } : { status: "fail", detail: `HTTP ${r.status}` };
    }),
    timed("migrations", "Migration presence", async () => {
      const missing: string[] = [];
      await Promise.all(MIGRATION_SENTINELS.map(async ([m, table, col]) => {
        const r = await sb.from(table).select(col, { head: true, count: "exact" }).limit(1);
        if (r.error) missing.push(m);
      }));
      missing.sort();
      return missing.length ? { status: "fail", detail: `Not detected: ${missing.join(", ")} (apply on staging first)` }
        : { status: "ok", detail: `All ${MIGRATION_SENTINELS.length} tracked migrations detected` };
    }),
    timed("maintenance_app", "HIFZ-MAINTENANCE process", async () => ({
      status: "ok", detail: `Node ${process.version}, up ${Math.round(process.uptime())}s, ${Math.round(process.memoryUsage().rss / 1048576)} MB RSS`,
    })),
  ]);
}
