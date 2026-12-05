import { notFound, redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { moduleById } from "@/lib/modules/core";
import Shell from "../../Shell";
import ModuleView from "./ModuleView";

export const dynamic = "force-dynamic";

export default async function ModulePage({ params }: { params: Promise<{ module: string }> }) {
  const me = await requireStaff();
  if (!me) redirect("/login");
  const mod = moduleById((await params).module);
  if (!mod) notFound();
  const sb = db();
  const needsStaff = mod.fields.some((f) => f.type === "staff") || mod.columns.some((c) => c.kind === "staff");
  const needsRel = mod.fields.some((f) => f.type === "release") || mod.columns.some((c) => c.kind === "release");
  const [rows, staff, rels] = await Promise.all([
    sb.from(mod.table).select("*").order(mod.orderBy, { ascending: false }).limit(200),
    needsStaff ? sb.from("maint_staff").select("id, username, display_name, status") : Promise.resolve({ data: [] as { id: string; username: string; display_name: string; status: string }[] }),
    needsRel ? sb.from("maint_releases").select("id, platform, version, status") : Promise.resolve({ data: [] as { id: string; platform: string; version: string; status: string }[] }),
  ]);
  const staffOpts = (staff.data ?? []).filter((s) => s.status === "active").map((s) => [s.id, s.display_name || s.username] as [string, string]);
  const staffNames = Object.fromEntries((staff.data ?? []).map((s) => [s.id, s.display_name || s.username]));
  const relNames = Object.fromEntries((rels.data ?? []).map((x) => [x.id, `${x.platform} ${x.version}`]));
  const relOpts = (rels.data ?? []).map((x) => [x.id, `${x.platform} ${x.version} (${x.status})`] as [string, string]);
  return (<Shell me={me.staff} active={`m_${mod.id}`}>
    <h1>{mod.title}</h1>
    <p className="sub">{mod.description}</p>
    <ModuleView def={mod} rows={rows.data ?? []} role={me.staff.role} staffNames={staffNames} relNames={relNames} staffOpts={staffOpts} relOpts={relOpts} />
  </Shell>);
}
