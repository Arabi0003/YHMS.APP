import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { FEATURES, toggleBlock } from "@/lib/features/catalogue";
import Shell from "../Shell";
import FeatureSwitch from "./FeatureSwitch";

export const dynamic = "force-dynamic";
const STATUS = { implemented: ["Implemented", "ok"], planned: ["Planned", ""], requires_infra: ["Needs infrastructure", "warn"], requires_deploy: ["Needs deployment", "warn"] } as const;

export default async function Features({ searchParams }: { searchParams: Promise<{ cat?: string; status?: string }> }) {
  const me = await requireStaff();
  if (!me) redirect("/login");
  const sp = await searchParams;
  const { data } = await db().from("maint_feature_state").select("feature_id, enabled");
  const state = new Map((data ?? []).map((r) => [r.feature_id, r.enabled as boolean]));
  const cats = [...new Set(FEATURES.map((f) => f.category))].sort();
  const list = FEATURES.filter((f) => (!sp.cat || f.category === sp.cat) && (!sp.status || f.status === sp.status));
  const count = (s: string) => FEATURES.filter((f) => f.status === s).length;
  return (<Shell me={me.staff} active="features">
    <h1>Feature registry</h1>
    <p className="sub">{FEATURES.length} documented capabilities. Only controls that running code actually reads can be switched; everything else is labelled honestly as enforced, planned or blocked on infrastructure.</p>
    <div className="grid">
      <div className="stat accent"><small>Switchable now</small><b>{FEATURES.filter((f) => f.wired).length}</b></div>
      <div className="stat"><small>Implemented</small><b>{count("implemented")}</b></div>
      <div className="stat"><small>Planned</small><b>{count("planned")}</b></div>
      <div className="stat"><small>Needs infrastructure</small><b>{count("requires_infra") + count("requires_deploy")}</b></div>
    </div>
    <div className="tabs" aria-label="Filter by status">
      <a href="/console/features" className={!sp.cat && !sp.status ? "on" : ""}>All</a>
      {Object.entries(STATUS).map(([k, [l]]) => <a key={k} href={`/console/features?status=${k}`} className={sp.status === k ? "on" : ""}>{l}</a>)}
    </div>
    <div className="tabs" aria-label="Filter by category">{cats.map((c) => <a key={c} href={`/console/features?cat=${encodeURIComponent(c)}`} className={sp.cat === c ? "on" : ""}>{c}</a>)}</div>
    <div className="tablewrap"><table><thead><tr><th>Feature</th><th>Type</th><th>Status</th><th>Minimum role</th><th>Control</th></tr></thead><tbody>
      {list.map((f) => { const [sl, sc] = STATUS[f.status]; const enabled = state.get(f.id) ?? f.defaultEnabled ?? false;
        return (<tr key={f.id}><td><b>{f.name}</b><br /><small style={{ color: "var(--mute)" }}>{f.description}</small><br /><small style={{ color: "var(--mute)", fontFamily: "var(--mono)" }}>{f.id}</small>
          {f.dependsOn?.length ? <><br /><small style={{ color: "var(--mute)" }}>Depends on: {f.dependsOn.join(", ")}</small></> : null}
          <br /><small style={{ color: "var(--mute)" }}>Implementation: {f.impl}</small></td>
          <td>{f.kind}<br /><small style={{ color: "var(--mute)" }}>{f.scope}</small></td>
          <td><span className={`pill ${sc}`}>{sl}</span></td><td>{f.minRole.replace("_", " ")}</td>
          <td>{f.wired ? <FeatureSwitch id={f.id} enabled={enabled} blocked={toggleBlock(f, me.staff.role)} /> : <small style={{ color: "var(--mute)" }}>{toggleBlock(f, me.staff.role)}</small>}</td></tr>); })}
    </tbody></table></div>
  </Shell>);
}
