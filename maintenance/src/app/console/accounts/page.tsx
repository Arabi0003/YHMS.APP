import { redirect } from "next/navigation";
import { requireStaff, audit } from "@/lib/auth";
import { db } from "@/lib/db";
import Shell from "../Shell";

export const dynamic = "force-dynamic";
const ROLE = { super_admin: "Super administrator", school_admin: "School administrator", teacher: "Teacher", viewer: "Viewer" } as Record<string, string>;

export default async function Accounts({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const me = await requireStaff(["owner", "maintenance_admin", "auditor"]);
  if (!me) redirect("/console");
  const { role } = await searchParams;
  const sb = db();
  const [roles, schools, users] = await Promise.all([
    sb.from("user_roles").select("user_id, role, school_id"),
    sb.from("schools").select("id, name"),
    sb.auth.admin.listUsers({ page: 1, perPage: 200 }),
  ]);
  await audit("hms.accounts_viewed", { staffId: me.staff.id, outcome: "success", severity: "info" });
  const byUser = new Map((users.data?.users ?? []).map((u) => [u.id, u]));
  const school = (id: string | null) => schools.data?.find((s) => s.id === id)?.name ?? "Platform";
  const all = roles.data ?? [];
  const list = all.filter((r) => !role || r.role === role);
  const count = (r: string) => all.filter((x) => x.role === r).length;
  return (<Shell me={me.staff} active="accounts">
    <h1>HMS accounts</h1>
    <p className="sub">Read-only view of every HMS account and role (super administrators, school administrators, teachers, viewers). Changing HMS roles is not built yet; do it in the HMS or Supabase.</p>
    <div className="grid">
      {Object.keys(ROLE).map((r) => <div className="stat" key={r}><small>{ROLE[r]}</small><b>{count(r)}</b></div>)}
    </div>
    <div className="tabs"><a href="/console/accounts" className={!role ? "on" : ""}>All</a>{Object.keys(ROLE).map((r) => <a key={r} href={`/console/accounts?role=${r}`} className={role === r ? "on" : ""}>{ROLE[r]}</a>)}</div>
    <div className="tablewrap"><table><thead><tr><th>Account</th><th>Role</th><th>School</th><th>Last sign-in</th><th>Status</th></tr></thead><tbody>
      {list.map((r, i) => { const u = byUser.get(r.user_id); const banned = !!u?.banned_until && new Date(u.banned_until) > new Date();
        return (<tr key={`${r.user_id}-${i}`}><td>{u?.email ?? <small style={{ color: "var(--mute)" }}>{r.user_id.slice(0, 8)}</small>}</td><td>{ROLE[r.role] ?? r.role}</td><td>{school(r.school_id)}</td>
          <td>{u?.last_sign_in_at ? new Date(u.last_sign_in_at).toLocaleString() : "Never"}</td><td><span className={`pill ${banned ? "bad" : "ok"}`}>{banned ? "Suspended" : "Active"}</span></td></tr>); })}
      {!list.length && <tr><td colSpan={5}>No accounts found.</td></tr>}
    </tbody></table></div>
  </Shell>);
}
