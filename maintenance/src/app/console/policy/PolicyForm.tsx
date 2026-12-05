"use client";
import { FormEvent, useState } from "react";
import { useGuarded } from "../Reverify";

type P = { latest_version: string; min_supported_version: string; update_url: string | null; message: string | null; updated_at?: string } | null;
export default function PolicyForm({ platform, initial, canEdit }: { platform: string; initial: P; canEdit: boolean }) {
  const { guarded, prompt, msg } = useGuarded();
  const [f, setF] = useState({ latest_version: initial?.latest_version ?? "", min_supported_version: initial?.min_supported_version ?? "", update_url: initial?.update_url ?? "", message: initial?.message ?? "" });
  const [saved, setSaved] = useState(false);
  const set = (k: string) => (e: { target: { value: string } }) => { setSaved(false); setF((s) => ({ ...s, [k]: e.target.value })); };
  const submit = (e: FormEvent) => { e.preventDefault(); guarded(`/api/policy/${platform}`, { method: "PUT", body: JSON.stringify(f) }, () => setSaved(true)); };
  return (<form className="formcard" onSubmit={submit}>
    {prompt}
    <label htmlFor={`${platform}l`}>Latest version</label><input id={`${platform}l`} value={f.latest_version} onChange={set("latest_version")} placeholder="1.2.0" disabled={!canEdit} required />
    <label htmlFor={`${platform}m`}>Minimum supported version (older apps must update)</label><input id={`${platform}m`} value={f.min_supported_version} onChange={set("min_supported_version")} placeholder="1.0.0" disabled={!canEdit} required />
    <label htmlFor={`${platform}u`}>Update link (https)</label><input id={`${platform}u`} value={f.update_url} onChange={set("update_url")} placeholder="https://…" disabled={!canEdit} />
    <label htmlFor={`${platform}t`}>Message shown to users</label><input id={`${platform}t`} value={f.message} onChange={set("message")} maxLength={300} disabled={!canEdit} />
    <div className="err" role="alert">{msg}</div>{saved && <div className="note">Saved.</div>}
    {canEdit ? <button style={{ width: "auto", padding: "10px 22px" }}>Save policy</button> : <small style={{ color: "var(--mute)" }}>Owners and developers can change this.</small>}
  </form>);
}
