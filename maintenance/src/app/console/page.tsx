import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import Shell from "./Shell";
import { backupAlert } from "@/lib/modules/core";

export const dynamic = "force-dynamic";
const ROLE_LABEL = { owner: "Owner", developer: "Developer", maintenance_admin: "Maintenance administrator", auditor: "Auditor" } as const;

export default async function Console() {
  const me = await requireStaff(undefined, { allowMustChange: true });
  if (!me) redirect("/login");
  if (me.staff.must_change_password) redirect("/console/account");
  const sb = db();
  const since = new Date(Date.now() - 24 * 3600_000).toISOString();

  // Everything below is read from the live database. Nothing is simulated.
  const [staff, sessions, fails, events, hms] = await Promise.all([
    sb.from("maint_staff").select("id, username, email, display_name, role, status, totp_enabled, last_login_at").order("created_at"),
    sb.from("maint_sessions").select("id", { count: "exact", head: true }).is("revoked_at", null).gt("expires_at", new Date().toISOString()),
    sb.from("maint_login_attempts").select("id", { count: "exact", head: true }).eq("success", false).gte("created_at", since),
    sb.from("maint_audit_events").select("id, event, severity, ip, created_at, staff_id").order("created_at", { ascending: false }).limit(15),
    (async () => { const t = Date.now(); const r = await sb.from("schools").select("id", { count: "exact", head: true }); return { ok: !r.error, ms: Date.now() - t, schools: r.count ?? 0 }; })(),
  ]);
  // Operations summary (live, from the maint_* operations tables; shows a notice if migration 025 is not applied yet).
  const ops = await Promise.all([
    sb.from("maint_incidents").select("id, severity", { count: "exact" }).neq("status", "resolved"),
    sb.from("maint_releases").select("id", { count: "exact", head: true }).eq("status", "pending_approval"),
    sb.from("maint_tasks").select("id", { count: "exact", head: true }).in("status", ["todo", "doing"]),
    sb.from("maint_windows").select("title, starts_at").eq("status", "scheduled").gt("ends_at", new Date().toISOString()).order("starts_at").limit(1),
    sb.from("maint_backups").select("taken_at").eq("status", "verified").order("taken_at", { ascending: false }).limit(1),
    sb.from("maint_settings").select("value").eq("key", "backup_max_age_days").maybeSingle(),
  ]);
  const opsReady = !ops.some((x) => x.error);
  const maxDays = Number(ops[5].data?.value ?? 7) || 7;
  const bAlert = opsReady ? backupAlert(ops[4].data?.[0]?.taken_at ?? null, maxDays) : null;
  const critical = (ops[0].data ?? []).filter((i) => i.severity === "critical").length;
  const people = staff.data ?? [];
  const nameOf = (id: string | null) => people.find((p) => p.id === id)?.username ?? "—";
  const canSeeStaff = me.staff.role === "owner";

  return (
    <Shell me={me.staff} active="overview">
        <h1>Overview</h1>
        <div className="grid">
          <div className="stat accent"><small>HMS database</small><b><span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}><span className={`dot ${hms.ok ? "" : "off"}`} />{hms.ok ? "Reachable" : "Unreachable"}</span></b><small>{hms.ok ? `${hms.ms} ms · ${hms.schools} school(s)` : "check credentials"}</small></div>
          <div className="stat"><small>Active staff sessions</small><b>{sessions.count ?? 0}</b></div>
          <div className="stat"><small>Failed sign-ins (24 h)</small><b>{fails.count ?? 0}</b></div>
          <div className="stat"><small>Staff accounts</small><b>{people.length}</b></div>
        </div>

        {!opsReady ? <div className="alert-warning">Operations tables are not available yet. Apply migration <code>database/025_maintenance_operations.sql</code> to enable releases, incidents, tasks, windows and backups.</div> : (<>
          {bAlert && bAlert.level !== "ok" && <div className={`alert-${bAlert.level}`} role="alert"><b>Backups:</b> {bAlert.message} <a href="/console/m/backups">Open backups</a></div>}
          {critical > 0 && <div className="alert-critical" role="alert"><b>{critical} critical incident(s) open.</b> <a href="/console/m/incidents">Review</a></div>}
          <h2 style={{ margin: "8px 0 0" }}>Operations</h2>
          <div className="grid">
            <a className="stat" href="/console/m/incidents"><small>Open incidents</small><b>{ops[0].count ?? 0}</b></a>
            <a className="stat" href="/console/m/releases"><small>Releases awaiting approval</small><b>{ops[1].count ?? 0}</b></a>
            <a className="stat" href="/console/m/tasks"><small>Open tasks</small><b>{ops[2].count ?? 0}</b></a>
            <a className="stat" href="/console/m/windows"><small>Next maintenance window</small><b style={{ fontSize: "1rem" }}>{ops[3].data?.[0] ? new Date(ops[3].data[0].starts_at).toLocaleString() : "None scheduled"}</b></a>
          </div></>)}

        {canSeeStaff && (<>
          <h2 style={{ margin: "8px 0 10px" }}>Staff</h2>
          <div className="tablewrap"><table><thead><tr><th>User</th><th>Role</th><th>MFA</th><th>Status</th><th>Last login</th></tr></thead><tbody>
            {people.map((p) => (<tr key={p.id}><td>{p.display_name}<br /><small style={{ color: "var(--mute)" }}>{p.email}</small></td><td>{ROLE_LABEL[p.role as keyof typeof ROLE_LABEL]}</td>
              <td><span className={`pill ${p.totp_enabled ? "ok" : "warning"}`}>{p.totp_enabled ? "On" : "Pending"}</span></td><td>{p.status}</td>
              <td>{p.last_login_at ? new Date(p.last_login_at).toLocaleString() : "—"}</td></tr>))}
          </tbody></table></div>
        </>)}

        <h2 style={{ margin: "26px 0 10px" }}>Recent security events</h2>
        <div className="tablewrap"><table><thead><tr><th>When</th><th>Event</th><th>Level</th><th>User</th><th>IP</th></tr></thead><tbody>
          {(events.data ?? []).map((e) => (<tr key={e.id}><td>{new Date(e.created_at).toLocaleString()}</td><td>{e.event}</td>
            <td><span className={`pill ${e.severity}`}>{e.severity}</span></td><td>{nameOf(e.staff_id)}</td><td>{e.ip ?? "—"}</td></tr>))}
          {!events.data?.length && <tr><td colSpan={5}>No events yet.</td></tr>}
        </tbody></table></div>
      </Shell>
  );
}
