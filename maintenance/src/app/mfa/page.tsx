"use client";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

function Mfa() {
  const mode = useSearchParams().get("mode") === "enroll" ? "enroll" : "verify";
  const [qr, setQr] = useState(""); const [secret, setSecret] = useState("");
  const [code, setCode] = useState(""); const [useRecovery, setUseRecovery] = useState(false);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const [recovery, setRecovery] = useState<string[] | null>(null);

  useEffect(() => {
    if (mode !== "enroll") return;
    (async () => {
      const r = await fetch("/api/auth/mfa/enroll", { method: "POST" });
      if (r.status === 401) { window.location.href = "/login"; return; }
      const d = await r.json();
      if (!d.ok) { setErr(d.error ?? "Could not start enrolment."); return; }
      setSecret(d.secret);
      try { const QR = await import("qrcode"); setQr(await QR.toDataURL(d.otpauthUri, { margin: 1, width: 220 })); } catch { /* manual key still works */ }
    })();
  }, [mode]);

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const r = await fetch("/api/auth/mfa/verify", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(useRecovery ? { recoveryCode: code } : { code }) });
      const d = await r.json();
      if (!r.ok || !d.ok) { setErr(d.error ?? "Verification failed."); return; }
      if (d.recoveryCodes) setRecovery(d.recoveryCodes); else window.location.href = "/console";
    } catch { setErr("Network error."); } finally { setBusy(false); }
  }

  if (recovery) return (
    <div className="center"><div className="card">
      <div className="brand"><i /> Hifz-Maintenance</div>
      <h1>Save your recovery codes</h1>
      <p className="sub">Each code works once if you lose your authenticator. They are shown only now. Store them offline.</p>
      <div className="codes">{recovery.map((c) => <span key={c}>{c}</span>)}</div>
      <button onClick={() => (window.location.href = "/console")}>I have saved them</button>
    </div></div>
  );

  return (
    <div className="center"><form className="card" onSubmit={submit}>
      <div className="brand"><i /> Hifz-Maintenance</div>
      <h1>{mode === "enroll" ? "Set up two-factor authentication" : "Two-factor verification"}</h1>
      {mode === "enroll" ? (<>
        <p className="sub">Scan with Google Authenticator or Microsoft Authenticator, then enter the 6-digit code.</p>
        {qr && <img src={qr} alt="Authenticator QR code" width={220} height={220} style={{ display: "block", margin: "0 auto 10px", borderRadius: 8 }} />}
        {secret && <><label>Or enter this key manually</label><div className="secret">{secret}</div></>}
      </>) : <p className="sub">{useRecovery ? "Enter one of your recovery codes." : "Enter the 6-digit code from your authenticator app."}</p>}
      <label htmlFor="c">{useRecovery ? "Recovery code" : "6-digit code"}</label>
      <input id="c" className={useRecovery ? "" : "code"} inputMode={useRecovery ? "text" : "numeric"} autoComplete="one-time-code"
        maxLength={useRecovery ? 16 : 7} value={code} onChange={(e) => setCode(e.target.value)} required />
      <div className="err" role="alert">{err}</div>
      <button disabled={busy}>{busy ? "Verifying…" : "Verify"}</button>
      {mode === "verify" && <button type="button" className="ghost" onClick={() => { setUseRecovery(!useRecovery); setCode(""); setErr(""); }}>
        {useRecovery ? "Use authenticator code" : "Use a recovery code"}</button>}
    </form></div>
  );
}
export default function Page() { return <Suspense><Mfa /></Suspense>; }
