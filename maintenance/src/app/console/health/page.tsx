import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { summarize } from "@/lib/health-core";
import Shell from "../Shell";
import RunHealth from "./RunHealth";

export const dynamic = "force-dynamic";
const NAMES: Record<string, string> = { database: "Database connectivity", auth_service: "Supabase Auth service", storage_service: "Supabase Storage service", hms_app: "HMS web application", migrations: "Migration presence", maintenance_app: "HIFZ-MAINTENANCE process" };
const LABEL = { ok: "Healthy", fail: "Failing", not_configured: "Not configured" } as const;

export default async function Health() {
  const me = await requireStaff();
  if (!me) redirect("/login");
  const { data: rows } = await db().from("maint_health_checks").select("id, check_id, status, latency_ms, detail, created_at").order("id", { ascending: false }).limit(120);
  const latest = new Map<string, NonNullable<typeof rows>[number]>();
  for (const r of rows ?? []) if (!latest.has(r.check_id)) latest.set(r.check_id, r);
  const cur = [...latest.values()];
  const sum = summarize(cur as { status: "ok" | "fail" | "not_configured" }[]);
  const canRun = me.staff.role !== "auditor";
  return (<Shell me={me.staff} active="health">
    <h1>System health</h1>
    <p className="sub">Real checks against the live services. Nothing here is simulated; results are stored and shown with the time they were taken.</p>
    <div className="grid">
      <div className="stat accent"><small>Overall</small><b style={{ textTransform: "capitalize" }}>{sum.overall}</b></div>
      <div className="stat"><small>Healthy</small><b>{sum.ok}</b></div>
      <div className="stat"><small>Failing</small><b>{sum.fail}</b></div>
      <div className="stat"><small>Not configured</small><b>{sum.notConfigured}</b></div>
    </div>
    <RunHealth canRun={canRun} />
    {cur.length === 0 ? <div className="note">No checks have been run yet. Press “Run checks now”.</div> :
      <div className="tablewrap"><table><thead><tr><th>Check</th><th>Status</th><th>Latency</th><th>Detail</th><th>Checked</th></tr></thead><tbody>
        {cur.map((c) => (<tr key={c.check_id}><td>{NAMES[c.check_id] ?? c.check_id}</td>
          <td><span className={`pill ${c.status === "ok" ? "ok" : c.status === "fail" ? "bad" : ""}`}><span className={`dot ${c.status === "ok" ? "" : c.status === "fail" ? "off" : "na"}`} />{LABEL[c.status as keyof typeof LABEL]}</span></td>
          <td>{c.latency_ms ?? "—"} ms</td><td>{c.detail}</td><td>{new Date(c.created_at).toLocaleString()}</td></tr>))}
      </tbody></table></div>}
    <div className="note">Not monitored yet (needs infrastructure): background jobs, Android/iOS release status, backups. See the Features page for what each depends on.</div>
  </Shell>);
}
