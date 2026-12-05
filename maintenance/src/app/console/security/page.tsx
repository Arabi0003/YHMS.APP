import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import Shell from "../Shell";
import ExportButton from "./ExportButton";

export const dynamic = "force-dynamic";
const LEVELS = ["critical", "warning", "info"];

export default async function Security({ searchParams }: { searchParams: Promise<{ level?: string }> }) {
  const me = await requireStaff();
  if (!me) redirect("/login");
  const { level } = await searchParams;
  const sb = db(), since = new Date(Date.now() - 24 * 3600_000).toISOString();
  let q = sb.from("maint_audit_events").select("id, event, severity, outcome, target, ip, created_at, staff_id, correlation_id").order("id", { ascending: false }).limit(100);
  if (level && LEVELS.includes(level)) q = q.eq("severity", level);
  const [{ data: ev }, { data: staff }, fails, newIps, crit, locked] = await Promise.all([
    q, sb.from("maint_staff").select("id, username"),
    sb.from("maint_login_attempts").select("id", { count: "exact", head: true }).eq("success", false).gte("created_at", since),
    sb.from("maint_audit_events").select("id", { count: "exact", head: true }).eq("event", "login.new_ip").gte("created_at", since),
    sb.from("maint_audit_events").select("id", { count: "exact", head: true }).eq("severity", "critical").gte("created_at", since),
    sb.from("maint_audit_events").select("id", { count: "exact", head: true }).like("event", "%rate_limited").gte("created_at", since),
  ]);
  const name = (id: string | null) => staff?.find((s) => s.id === id)?.username ?? "—";
  return (<Shell me={me.staff} active="security">
    <h1>Security and audit</h1>
    <p className="sub">Append-only history of maintenance activity. Secrets, passwords, one-time codes and recovery codes are never recorded.</p>
    <div className="grid">
      <div className="stat"><small>Failed sign-ins (24 h)</small><b>{fails.count ?? 0}</b></div>
      <div className="stat"><small>New-IP sign-ins (24 h)</small><b>{newIps.count ?? 0}</b></div>
      <div className="stat"><small>Rate-limit lockouts (24 h)</small><b>{locked.count ?? 0}</b></div>
      <div className="stat accent"><small>Critical events (24 h)</small><b>{crit.count ?? 0}</b></div>
    </div>
    {["owner", "auditor"].includes(me.staff.role) && <ExportButton />}
    <div className="tabs"><a href="/console/security" className={!level ? "on" : ""}>All</a>{LEVELS.map((l) => <a key={l} href={`/console/security?level=${l}`} className={level === l ? "on" : ""}>{l}</a>)}</div>
    <div className="tablewrap"><table><thead><tr><th>When</th><th>Event</th><th>Level</th><th>Outcome</th><th>Actor</th><th>Target</th><th>IP</th><th>Ref</th></tr></thead><tbody>
      {(ev ?? []).map((e) => (<tr key={e.id}><td>{new Date(e.created_at).toLocaleString()}</td><td>{e.event}</td><td><span className={`pill ${e.severity}`}>{e.severity}</span></td>
        <td>{e.outcome ?? "—"}</td><td>{name(e.staff_id)}</td><td style={{ fontFamily: "var(--mono)", fontSize: ".72rem" }}>{e.target ? String(e.target).slice(0, 8) : "—"}</td><td>{e.ip ?? "—"}</td>
        <td style={{ fontFamily: "var(--mono)", fontSize: ".72rem" }}>{e.correlation_id ? String(e.correlation_id).slice(0, 8) : "—"}</td></tr>))}
      {!ev?.length && <tr><td colSpan={8}>No events recorded.</td></tr>}
    </tbody></table></div>
  </Shell>);
}
