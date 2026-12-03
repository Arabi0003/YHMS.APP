import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import LogoutButton from "./LogoutButton";

export const dynamic = "force-dynamic";
const ROLE_LABEL = { owner: "Owner", developer: "Developer", maintenance_admin: "Maintenance administrator", auditor: "Auditor" } as const;

export default async function Console() {
  const me = await requireStaff();
  if (!me) redirect("/login");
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
  const people = staff.data ?? [];
  const nameOf = (id: string | null) => people.find((p) => p.id === id)?.username ?? "—";
  const canSeeStaff = me.staff.role === "owner";

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand"><i /> Hifz-Maintenance</div>
        <nav style={{ marginTop: 18 }}><a className="on" href="/console">Overview</a></nav>
        <div className="who"><b style={{ color: "var(--ink)" }}>{me.staff.display_name}</b><br />{ROLE_LABEL[me.staff.role]}<LogoutButton /></div>
      </aside>
      <main>
        <h1>Overview</h1>
        <div className="grid">
          <div className="stat"><small>HMS database</small><b><span className={`pill ${hms.ok ? "ok" : "bad"}`}>{hms.ok ? "Reachable" : "Unreachable"}</span></b><small>{hms.ok ? `${hms.ms} ms · ${hms.schools} school(s)` : "check credentials"}</small></div>
          <div className="stat"><small>Active staff sessions</small><b>{sessions.count ?? 0}</b></div>
          <div className="stat"><small>Failed sign-ins (24 h)</small><b>{fails.count ?? 0}</b></div>
          <div className="stat"><small>Staff accounts</small><b>{people.length}</b></div>
        </div>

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
      </main>
    </div>
  );
}
