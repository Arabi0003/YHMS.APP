"use client";
import { useState } from "react";

/** Calls `run`; if the server demands re-verification, asks for an authenticator code, then retries once. */
export function useGuarded() {
  const [need, setNeed] = useState<null | (() => Promise<void>)>(null);
  const [code, setCode] = useState(""); const [msg, setMsg] = useState("");
  async function call(url: string, init: RequestInit): Promise<{ ok: boolean; error?: string; [k: string]: unknown }> {
    const r = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init.headers ?? {}) } });
    return r.json();
  }
  async function guarded(url: string, init: RequestInit, done: (d: Record<string, unknown>) => void) {
    setMsg("");
    const attempt = async () => {
      const d = await call(url, init);
      if (d.code === "REVERIFY") { setNeed(() => attempt); return; }
      if (!d.ok) { setMsg(String(d.error ?? "Failed.")); return; }
      done(d);
    };
    await attempt();
  }
  const prompt = need ? (
    <form className="stat" style={{ maxWidth: 360, margin: "12px 0" }} onSubmit={async (e) => {
      e.preventDefault(); setMsg("");
      const d = await call("/api/auth/reverify", { method: "POST", body: JSON.stringify({ code }) });
      if (!d.ok) { setMsg(String(d.error)); return; }
      const retry = need; setNeed(null); setCode(""); await retry();
    }}>
      <small>Confirm it is you. Enter a fresh 6-digit authenticator code.</small>
      <input className="code" inputMode="numeric" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} aria-label="Authenticator code" required />
      <button>Confirm</button>
    </form>
  ) : null;
  return { guarded, prompt, msg, setMsg };
}
