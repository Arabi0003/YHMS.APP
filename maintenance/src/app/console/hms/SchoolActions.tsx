"use client";
import { useGuarded } from "../Reverify";
export default function SchoolActions({ id, status, name }: { id: string; status: string; name: string }) {
  const { guarded, prompt, msg } = useGuarded(); const next = status === "active" ? "inactive" : "active";
  return (<div>{prompt}<button className="ghost mini" onClick={() => window.confirm(`${next === "inactive" ? "Deactivate" : "Activate"} “${name}”? ${next === "inactive" ? "Its administrators and teachers will be refused by the HMS API immediately." : ""} This is audited.`) &&
    guarded(`/api/hms/schools/${id}`, { method: "PATCH", body: JSON.stringify({ status: next }) }, () => window.location.reload())}>{next === "inactive" ? "Deactivate" : "Activate"}</button>
    <div className="err" role="alert">{msg}</div></div>);
}
