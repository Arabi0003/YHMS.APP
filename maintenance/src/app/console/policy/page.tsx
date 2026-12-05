import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import Shell from "../Shell";
import PolicyForm from "./PolicyForm";

export const dynamic = "force-dynamic";

export default async function Policy() {
  const me = await requireStaff();
  if (!me) redirect("/login");
  const { data } = await db().from("maint_app_policies").select("*");
  const by = (p: string) => (data ?? []).find((x) => x.platform === p) ?? null;
  const can = ["owner", "developer"].includes(me.staff.role);
  return (<Shell me={me.staff} active="policy">
    <h1>App version policy</h1>
    <p className="sub">The minimum and latest versions that mobile apps are told about. Apps call <code>/api/public/app-version?platform=android&amp;version=1.0.0</code> and receive whether an update is available or required. Until a mobile build exists, this only publishes the policy.</p>
    {(["android", "ios"] as const).map((p) => (<section key={p}><h2 style={{ margin: "18px 0 8px" }}>{p === "ios" ? "iOS" : "Android"}</h2>
      <PolicyForm platform={p} initial={by(p)} canEdit={can} /></section>))}
  </Shell>);
}
