"use client";
import { useState } from "react";
import { useGuarded } from "../Reverify";

export default function SettingsForm({ items, canEdit }: { items: { key: string; label: string; help: string; value: string }[]; canEdit: boolean }) {
  const { guarded, prompt, msg } = useGuarded();
  const [v, setV] = useState(Object.fromEntries(items.map((i) => [i.key, i.value])));
  const [saved, setSaved] = useState("");
  return (<>{prompt}<div className="err" role="alert">{msg}</div>
    {items.map((i) => (<form key={i.key} className="formcard" onSubmit={(e) => { e.preventDefault(); setSaved(""); guarded("/api/settings", { method: "PUT", body: JSON.stringify({ key: i.key, value: v[i.key] }) }, () => setSaved(i.key)); }}>
      <label htmlFor={i.key}>{i.label}</label>
      <input id={i.key} value={v[i.key]} onChange={(e) => setV((s) => ({ ...s, [i.key]: e.target.value }))} disabled={!canEdit} />
      <small style={{ color: "var(--mute)" }}>{i.help}</small>
      {saved === i.key && <div className="note">Saved.</div>}
      {canEdit && <button style={{ width: "auto", padding: "10px 22px" }}>Save</button>}
    </form>))}</>);
}
