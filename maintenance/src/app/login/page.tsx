"use client";
import { FormEvent, useState } from "react";

export default function Login() {
  const [identifier, setIdentifier] = useState(""); const [password, setPassword] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ identifier, password }) });
      const d = await r.json();
      if (!r.ok || !d.ok) { setErr(d.error ?? "Sign-in failed."); return; }
      window.location.href = `/mfa?mode=${d.next}`;
    } catch { setErr("Network error."); } finally { setBusy(false); }
  }
  return (
    <div className="center"><form className="card" onSubmit={submit}>
      <div className="brand"><i /> Hifz-Maintenance</div>
      <h1>Restricted access</h1><p className="sub">Authorised maintenance staff only. All activity is logged.</p>
      <label htmlFor="id">Email or username</label>
      <input id="id" autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required />
      <label htmlFor="pw">Password</label>
      <input id="pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      <div className="err" role="alert">{err}</div>
      <button disabled={busy}>{busy ? "Checking…" : "Continue"}</button>
    </form></div>
  );
}
