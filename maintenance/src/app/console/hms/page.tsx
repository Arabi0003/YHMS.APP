import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import Shell from "../Shell";
import SchoolActions from "./SchoolActions";

export const dynamic = "force-dynamic";
const sb = () => db();
async function count(table: string, f?: (q: any) => any): Promise<number | null> { // eslint-disable-line @typescript-eslint/no-explicit-any
  let q: any = sb().from(table).select("id", { count: "exact", head: true }); // eslint-disable-line @typescript-eslint/no-explicit-any
  if (f) q = f(q);
  const r = await q; return r.error ? null : (r.count ?? 0);
}
const n = (v: number | null) => (v === null ? "—" : v.toLocaleString());

export default async function Hms() {
  const me = await requireStaff();
  if (!me) redirect("/login");
  const since = new Date(Date.now() - 7 * 86400_000);
  const [schools, students, teachers, parents, classes, att7, hifz7, murajaah7, adm, tch, vw, sa, ...risk] = await Promise.all([
    count("schools"), count("students"), count("teachers"), count("parents"), count("classes"),
    count("attendance_records", (q) => q.gte("attendance_date", since.toISOString().slice(0, 10))),
    count("hifz_daily_records", (q) => q.gte("created_at", since.toISOString())),
    count("murajaah_daily_records", (q) => q.gte("created_at", since.toISOString())),
    count("user_roles", (q) => q.eq("role", "school_admin")), count("user_roles", (q) => q.eq("role", "teacher")),
    count("user_roles", (q) => q.eq("role", "viewer")), count("user_roles", (q) => q.eq("role", "super_admin")),
    ...["on_track", "needs_attention", "at_risk", "critical"].map((s) => count("student_risk_assessments", (q) => q.eq("overall_status", s))),
  ]);
  const { data: list } = await sb().from("schools").select("id, name, code, status, created_at").order("created_at").limit(100);
  const per = await Promise.all((list ?? []).map(async (s) => ({ ...s,
    students: await count("students", (q) => q.eq("school_id", s.id)), teachers: await count("teachers", (q) => q.eq("school_id", s.id)), classes: await count("classes", (q) => q.eq("school_id", s.id)) })));
  const canAct = me.staff.role !== "auditor";
  return (<Shell me={me.staff} active="hms">
    <h1>HMS management</h1>
    <p className="sub">Live figures from the Hifz Management System database. Counts only; no student or parent personal data is shown here. “—” means the table could not be read (for example a migration is not applied).</p>
    <div className="grid">
      <div className="stat accent"><small>Schools</small><b>{n(schools)}</b></div>
      <div className="stat"><small>Students</small><b>{n(students)}</b></div>
      <div className="stat"><small>Teachers</small><b>{n(teachers)}</b></div>
      <div className="stat"><small>Parents</small><b>{n(parents)}</b></div>
      <div className="stat"><small>Classes</small><b>{n(classes)}</b></div>
    </div>
    <h2 style={{ margin: "6px 0 8px" }}>Last 7 days</h2>
    <div className="grid">
      <div className="stat"><small>Attendance records</small><b>{n(att7)}</b></div>
      <div className="stat"><small>Hifz daily records</small><b>{n(hifz7)}</b></div>
      <div className="stat"><small>Murajaah daily records</small><b>{n(murajaah7)}</b></div>
    </div>
    <h2 style={{ margin: "6px 0 8px" }}>HMS accounts by role</h2>
    <div className="grid">
      <div className="stat"><small>Super administrators</small><b>{n(sa)}</b></div><div className="stat"><small>School administrators</small><b>{n(adm)}</b></div>
      <div className="stat"><small>Teachers</small><b>{n(tch)}</b></div><div className="stat"><small>Viewers</small><b>{n(vw)}</b></div>
    </div>
    <h2 style={{ margin: "6px 0 8px" }}>Risk assessment records by status</h2>
    <div className="grid">{["On track", "Needs attention", "At risk", "Critical"].map((l, i) => <div className="stat" key={l}><small>{l}</small><b>{n(risk[i])}</b></div>)}</div>
    <h2 style={{ margin: "6px 0 8px" }}>Schools</h2>
    {per.length === 0 ? <div className="note">No schools are registered yet.</div> :
      <div className="tablewrap"><table><thead><tr><th>School</th><th>Code</th><th>Students</th><th>Teachers</th><th>Classes</th><th>Status</th><th>{canAct ? "Action" : ""}</th></tr></thead><tbody>
        {per.map((s) => (<tr key={s.id}><td>{s.name}</td><td>{s.code}</td><td>{n(s.students)}</td><td>{n(s.teachers)}</td><td>{n(s.classes)}</td>
          <td><span className={`pill ${s.status === "active" ? "ok" : "bad"}`}>{s.status}</span></td><td>{canAct && <SchoolActions id={s.id} status={s.status} name={s.name} />}</td></tr>))}
      </tbody></table></div>}
    <div className="note">Campuses, subscriptions, announcements and uploads are not built in the HMS yet, so they have no controls here. See Features for their status.</div>
  </Shell>);
}
