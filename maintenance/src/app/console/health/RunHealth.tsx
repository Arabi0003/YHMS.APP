"use client";
import { useState } from "react";
export default function RunHealth({ canRun }: { canRun: boolean }) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  if (!canRun) return <p className="sub">Auditors can view results but not run checks.</p>;
  return (<div><button disabled={busy} style={{ maxWidth: 260 }} onClick={async () => {
    setBusy(true); setErr("");
    try { const r = await fetch("/api/health", { method: "POST" }); if (!r.ok) throw new Error(); window.location.reload(); }
    catch { setErr("Could not run the checks."); setBusy(false); }
  }}>{busy ? "Running checks…" : "Run checks now"}</button><div className="err" role="alert">{err}</div></div>);
}
