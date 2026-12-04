"use client";
import { FormEvent, useState } from "react";
export default function AccountForms({ forced }: { forced: boolean }) {
  const [cur, setCur] = useState(""); const [next, setNext] = useState(""); const [msg, setMsg] = useState(""); const [ok, setOk] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setMsg(""); setOk(false);
    const r = await fetch("/api/auth/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ current: cur, next }) });
    const d = await r.json();
    if (!d.ok) { setMsg(d.error ?? "Failed."); return; }
    setOk(true); setCur(""); setNext(""); if (forced) window.location.href = "/console";
  }
  return (<form onSubmit={submit} style={{ maxWidth: 420 }}>
    <label htmlFor="c">Current password</label><input id="c" type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} required />
    <label htmlFor="n">New password (12+ characters, upper, lower, digit)</label><input id="n" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required />
    <div className="err" role="alert">{msg}</div>{ok && <div style={{ color: "var(--ok)", marginTop: 8 }}>Password changed. Your other sessions were signed out.</div>}
    <button>Change password</button></form>);
}
