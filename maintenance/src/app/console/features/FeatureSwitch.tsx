"use client";
import { useGuarded } from "../Reverify";
export default function FeatureSwitch({ id, enabled, blocked }: { id: string; enabled: boolean; blocked: string | null }) {
  const { guarded, prompt, msg } = useGuarded();
  if (blocked) return <small style={{ color: "var(--mute)" }}>{blocked}</small>;
  return (<div>{prompt}
    <button className={enabled ? "" : "ghost"} style={{ margin: 0, width: "auto", padding: "5px 14px", minHeight: 34 }} role="switch" aria-checked={enabled}
      onClick={() => window.confirm(`${enabled ? "Disable" : "Enable"} ${id}? This takes effect in the live HMS within about 15 seconds and is audited.`) &&
        guarded(`/api/features/${id}`, { method: "PATCH", body: JSON.stringify({ enabled: !enabled }) }, () => window.location.reload())}>
      {enabled ? "On" : "Off"}</button><div className="err" role="alert">{msg}</div></div>);
}
