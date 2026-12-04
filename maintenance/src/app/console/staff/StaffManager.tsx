"use client";
import { FormEvent, useState } from "react";
import { useGuarded } from "../Reverify";

type P = { id: string; display_name: string; email: string; username: string; role: string; status: string; totp_enabled: boolean; last_login_at: string | null };
const ROLES = [["owner", "Owner"], ["developer", "Developer"], ["maintenance_admin", "Maintenance administrator"], ["auditor", "Auditor"]];

export default function StaffManager({ people, meId }: { people: P[]; meId: string }) {
  const { guarded, prompt, msg, setMsg } = useGuarded();
  const [f, setF] = useState({ email: "", username: "", displayName: "", role: "auditor", temporaryPassword: "" });
  const reload = () => window.location.reload();
  const act = (id: string, action: string, role?: string) => {
    if (!window.confirm(`Confirm: ${action.replace("_", " ")}${role ? " → " + role : ""}? This is audited.`)) return;
    guarded(`/api/staff/${id}`, { method: "PATCH", body: JSON.stringify({ action, role }) }, reload);
  };
  const create = (e: FormEvent) => { e.preventDefault(); guarded("/api/staff", { method: "POST", body: JSON.stringify(f) }, reload); };

  return (<>
    {prompt}
    <div className="err" role="alert">{msg}</div>
    <div className="tablewrap"><table><thead><tr><th>User</th><th>Role</th><th>MFA</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      {people.map((p) => (<tr key={p.id}>
        <td>{p.display_name}<br /><small style={{ color: "var(--mute)" }}>{p.email}</small></td>
        <td>{p.id === meId ? p.role : <select aria-label={`Role for ${p.username}`} value={p.role} disabled={p.status === "revoked"} onChange={(e) => act(p.id, "set_role", e.target.value)}>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}</td>
        <td><span className={`pill ${p.totp_enabled ? "ok" : "warning"}`}>{p.totp_enabled ? "On" : "Pending"}</span></td>
        <td><span className={`pill ${p.status === "active" ? "ok" : "bad"}`}>{p.status}</span></td>
        <td>{p.id === meId ? <small>You</small> : p.status === "revoked" ? <small>Final</small> : <span style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {p.status === "active" ? <button className="ghost" style={{ margin: 0, width: "auto", padding: "4px 10px" }} onClick={() => act(p.id, "suspend")}>Suspend</button>
            : <button className="ghost" style={{ margin: 0, width: "auto", padding: "4px 10px" }} onClick={() => act(p.id, "reactivate")}>Reactivate</button>}
          <button className="ghost" style={{ margin: 0, width: "auto", padding: "4px 10px" }} onClick={() => act(p.id, "reset_mfa")}>Reset MFA</button>
          <button className="ghost" style={{ margin: 0, width: "auto", padding: "4px 10px", color: "var(--bad)" }} onClick={() => act(p.id, "revoke")}>Revoke</button>
        </span>}</td></tr>))}
    </tbody></table></div>

    <h2 style={{ margin: "26px 0 6px" }}>Add staff member</h2>
    <p className="sub">They must change this temporary password and enrol an authenticator on first sign-in.</p>
    <form onSubmit={create} style={{ maxWidth: 420 }}>
      <label htmlFor="n">Full name</label><input id="n" value={f.displayName} onChange={(e) => setF({ ...f, displayName: e.target.value })} required />
      <label htmlFor="e">Email</label><input id="e" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
      <label htmlFor="u">Username</label><input id="u" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} required />
      <label htmlFor="r">Role</label><select id="r" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      <label htmlFor="p">Temporary password (12+ chars, mixed case, digit)</label><input id="p" type="password" autoComplete="new-password" value={f.temporaryPassword} onChange={(e) => setF({ ...f, temporaryPassword: e.target.value })} required />
      <button onClick={() => setMsg("")}>Create account</button>
    </form>
  </>);
}
