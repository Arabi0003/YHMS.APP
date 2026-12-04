import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { CANON_TOTAL, verifySurahs } from "@/lib/quran-canon";
import Shell from "../Shell";

export const dynamic = "force-dynamic";
export default async function Quran() {
  const me = await requireStaff();
  if (!me) redirect("/login");
  const sb = db();
  const { data: surahs, error: e1 } = await sb.from("quran_surahs").select("number, ayah_count").order("number");
  // page through ayahs (key columns only) to count per surah; read-only, text is never fetched
  const totals: Record<number, number> = {}; let e2: string | null = null, from = 0;
  for (;;) {
    const { data, error } = await sb.from("quran_ayahs").select("surah_number").order("global_index").range(from, from + 999);
    if (error) { e2 = error.message; break; }
    for (const r of data ?? []) totals[r.surah_number] = (totals[r.surah_number] ?? 0) + 1;
    if (!data || data.length < 1000) break; from += 1000;
  }
  const readable = !e1 && !e2;
  const findings = readable ? verifySurahs(surahs ?? [], totals) : [];
  const errors = findings.filter((f) => f.level === "error");
  const stored = Object.values(totals).reduce((a, b) => a + b, 0);
  return (<Shell me={me.staff} active="quran">
    <h1>Qur&apos;an integrity</h1>
    <p className="sub">Read-only verification of the stored Qur&apos;an structure against the canonical 114 surahs and {CANON_TOTAL.toLocaleString()} ayahs. Qur&apos;an text is never modified from this screen; corrections will need owner approval with full versioning (planned).</p>
    {!readable ? <div className="note">Could not read the Qur&apos;an tables: {e1?.message ?? e2}. Check that migration 015 is applied and the seed script has run.</div> : <>
      <div className="grid">
        <div className="stat accent"><small>Result</small><b>{errors.length === 0 ? "Verified" : `${errors.length} issue(s)`}</b></div>
        <div className="stat"><small>Surahs stored</small><b>{surahs?.length ?? 0} / 114</b></div>
        <div className="stat"><small>Ayah rows stored</small><b>{stored.toLocaleString()} / {CANON_TOTAL.toLocaleString()}</b></div>
      </div>
      <div className="tablewrap"><table><thead><tr><th>Finding</th><th>Level</th></tr></thead><tbody>
        {findings.slice(0, 200).map((f, i) => <tr key={i}><td>{f.message}</td><td><span className={`pill ${f.level === "ok" ? "ok" : "bad"}`}>{f.level === "ok" ? "OK" : "Error"}</span></td></tr>)}
      </tbody></table></div></>}
  </Shell>);
}
