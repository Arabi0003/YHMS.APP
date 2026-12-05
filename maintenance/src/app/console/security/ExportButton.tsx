"use client";
import { useGuarded } from "../Reverify";
export default function ExportButton() {
  const { guarded, prompt, msg } = useGuarded();
  return (<div>{prompt}
    <button className="ghost" style={{ width: "auto", padding: "8px 18px", margin: 0 }} onClick={() => guarded("/api/audit/export", { method: "GET" }, (d) => {
      const url = URL.createObjectURL(new Blob([String(d.csv)], { type: "text/csv" }));
      const a = document.createElement("a"); a.href = url; a.download = `audit-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(url);
    })}>Export audit (CSV)</button><div className="err" role="alert">{msg}</div></div>);
}
