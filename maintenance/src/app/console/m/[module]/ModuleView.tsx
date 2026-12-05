"use client";
import { FormEvent, useState } from "react";
import { useGuarded } from "../../Reverify";
import type { Field, ModuleDef, Role } from "@/lib/modules/core";

type Row = Record<string, unknown> & { id: string; status: string };
const dt = (v: unknown) => (v ? new Date(String(v)).toLocaleString() : "—");

function Input({ f, value, onChange, staffOpts, relOpts }: { f: Field; value: string; onChange: (v: string) => void; staffOpts: [string, string][]; relOpts: [string, string][] }) {
  const common = { id: `f_${f.name}`, value, required: !!f.required, onChange: (e: { target: { value: string } }) => onChange(e.target.value) };
  const opts = f.type === "select" ? f.options! : f.type === "staff" ? staffOpts : f.type === "release" ? relOpts : null;
  return (<div>
    <label htmlFor={`f_${f.name}`}>{f.label}{f.required ? " *" : ""}</label>
    {opts ? <select {...common}><option value="">{f.required ? "Choose…" : "None"}</option>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      : f.type === "textarea" ? <textarea {...common} maxLength={f.max} />
      : <input {...common} maxLength={f.max} type={f.type === "datetime" ? "datetime-local" : f.type === "date" ? "date" : f.type === "number" ? "number" : "text"} step={f.type === "number" ? "any" : undefined} min={f.min} />}
  </div>);
}

export default function ModuleView({ def, rows, role, staffNames, relNames, staffOpts, relOpts }: {
  def: ModuleDef; rows: Row[]; role: Role; staffNames: Record<string, string>; relNames: Record<string, string>; staffOpts: [string, string][]; relOpts: [string, string][];
}) {
  const { guarded, prompt, msg } = useGuarded();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<{ row: Row; action: string } | null>(null);
  const [extra, setExtra] = useState<Record<string, string>>({});
  const canCreate = def.createRoles.includes(role);
  const reload = () => window.location.reload();

  const create = (e: FormEvent) => {
    e.preventDefault();
    const body = { ...form };
    for (const f of def.fields) if (f.type === "datetime" && body[f.name]) body[f.name] = new Date(body[f.name]).toISOString();
    guarded(`/api/m/${def.id}`, { method: "POST", body: JSON.stringify(body) }, reload);
  };
  const run = (row: Row, actionId: string, input: Record<string, string> = {}) => {
    const a = def.actions.find((x) => x.id === actionId)!;
    if (a.confirm && !window.confirm(a.confirm + " This is audited.")) return;
    guarded(`/api/m/${def.id}/${row.id}`, { method: "POST", body: JSON.stringify({ action: actionId, ...input }) }, reload);
  };
  const click = (row: Row, actionId: string) => {
    const a = def.actions.find((x) => x.id === actionId)!;
    if (a.input?.length) { setPending({ row, action: actionId }); setExtra({}); } else run(row, actionId);
  };
  const cell = (r: Row, c: ModuleDef["columns"][number]) => {
    const v = r[c.key];
    switch (c.kind) {
      case "status": return v ? <span className={`pill ${String(v)}`}>{String(v).replace(/_/g, " ")}</span> : "—";
      case "datetime": return dt(v);
      case "date": return v ? String(v) : "—";
      case "staff": return v ? staffNames[String(v)] ?? "—" : "—";
      case "release": return v ? relNames[String(v)] ?? "—" : "—";
      case "long": return v ? <span title={String(v)}>{String(v).slice(0, 70)}{String(v).length > 70 ? "…" : ""}</span> : "—";
      default: return v === null || v === undefined || v === "" ? "—" : String(v);
    }
  };
  const pendingDef = pending ? def.actions.find((a) => a.id === pending.action)! : null;

  return (<>
    {prompt}
    <div className="err" role="alert">{msg}</div>
    {role === "auditor" && <div className="note">Auditors have read-only access.</div>}
    {canCreate && !open && <button style={{ width: "auto", padding: "10px 20px", marginTop: 0 }} onClick={() => setOpen(true)}>+ {def.createLabel}</button>}
    {canCreate && open && (<form className="formcard" onSubmit={create}>
      {def.fields.map((f) => <Input key={f.name} f={f} value={form[f.name] ?? ""} onChange={(v) => setForm((s) => ({ ...s, [f.name]: v }))} staffOpts={staffOpts} relOpts={relOpts} />)}
      <div className="rowact"><button style={{ width: "auto", padding: "10px 22px" }}>Save</button><button type="button" className="ghost" style={{ width: "auto", padding: "10px 22px" }} onClick={() => setOpen(false)}>Cancel</button></div>
    </form>)}
    {pending && pendingDef && (<form className="formcard" onSubmit={(e) => { e.preventDefault(); const { row, action } = pending; setPending(null); run(row, action, extra); }}>
      <b>{pendingDef.label}</b>
      {pendingDef.input!.map((f) => <Input key={f.name} f={f} value={extra[f.name] ?? ""} onChange={(v) => setExtra((s) => ({ ...s, [f.name]: v }))} staffOpts={[]} relOpts={[]} />)}
      <div className="rowact"><button style={{ width: "auto", padding: "10px 22px" }}>Confirm</button><button type="button" className="ghost" style={{ width: "auto", padding: "10px 22px" }} onClick={() => setPending(null)}>Cancel</button></div>
    </form>)}
    <div className="tablewrap" style={{ marginTop: 16 }}><table><thead><tr>{def.columns.map((c) => <th key={c.key}>{c.label}</th>)}<th>Actions</th></tr></thead><tbody>
      {rows.map((r) => { const acts = def.actions.filter((a) => a.roles.includes(role) && a.from.includes(r.status));
        return (<tr key={r.id}>{def.columns.map((c) => <td key={c.key}>{cell(r, c)}</td>)}
          <td><div className="rowact">{acts.length ? acts.map((a) => <button key={a.id} className={a.danger ? "ghost mini" : "mini"} style={a.danger ? { color: "var(--bad)" } : undefined} onClick={() => click(r, a.id)}>{a.label}</button>) : <small style={{ color: "var(--mute)" }}>—</small>}</div></td></tr>); })}
      {!rows.length && <tr><td colSpan={def.columns.length + 1}>{def.emptyText}</td></tr>}
    </tbody></table></div>
  </>);
}
