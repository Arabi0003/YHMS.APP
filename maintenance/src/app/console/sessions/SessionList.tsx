"use client";
import { useGuarded } from "../Reverify";
type S = { id: string; staffId: string; ip: string | null; device: string; createdAt: string; lastSeenAt: string; current: boolean };
export default function SessionList({ sessions, owner }: { sessions: S[]; owner: boolean }) {
  const { guarded, prompt, msg } = useGuarded(); const reload = () => window.location.reload();
  return (<>{prompt}<div className="err" role="alert">{msg}</div>
    <div className="tablewrap"><table><thead><tr><th>Device</th><th>IP</th><th>Signed in</th><th>Last active</th><th></th></tr></thead><tbody>
      {sessions.map((s) => (<tr key={s.id}><td>{s.device}{s.current && <> <span className="pill ok">this session</span></>}</td><td>{s.ip ?? "—"}</td>
        <td>{new Date(s.createdAt).toLocaleString()}</td><td>{new Date(s.lastSeenAt).toLocaleString()}</td>
        <td>{!s.current && <button className="ghost" style={{ margin: 0, width: "auto", padding: "4px 10px" }} onClick={() => guarded(`/api/sessions/${s.id}`, { method: "DELETE" }, reload)}>Revoke</button>}</td></tr>))}
      {!sessions.length && <tr><td colSpan={5}>No active sessions.</td></tr>}
    </tbody></table></div>
    <button className="ghost" style={{ maxWidth: 320 }} onClick={() => window.confirm("Sign out all your other devices?") && guarded("/api/sessions", { method: "POST", body: "{}" }, reload)}>Sign out all my other sessions</button>
    {owner && <p className="sub" style={{ marginTop: 14 }}>Owners also see every staff session below and can revoke any of them.</p>}
  </>);
}
