import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { SETTINGS } from "@/lib/modules/core";
import Shell from "../Shell";
import SettingsForm from "./SettingsForm";

export const dynamic = "force-dynamic";

export default async function Settings() {
  const me = await requireStaff();
  if (!me) redirect("/login");
  const { data } = await db().from("maint_settings").select("key, value");
  const vals = Object.fromEntries(SETTINGS.map((s) => [s.key, (data ?? []).find((d) => d.key === s.key)?.value ?? s.default]));
  return (<Shell me={me.staff} active="settings">
    <h1>Settings</h1>
    <p className="sub">Operational settings that running code reads. Each change is audited and needs a fresh authenticator code. Only owners can change them.</p>
    <SettingsForm items={SETTINGS.map((s) => ({ key: s.key, label: s.label, help: s.help, value: vals[s.key] }))} canEdit={me.staff.role === "owner"} />
  </Shell>);
}
