import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import Shell from "../Shell";
import StaffManager from "./StaffManager";

export const dynamic = "force-dynamic";
export default async function StaffPage() {
  const me = await requireStaff(["owner"]);
  if (!me) redirect("/console");   // non-owners are bounced; the API enforces this independently
  const { data } = await db().from("maint_staff").select("id, display_name, email, username, role, status, totp_enabled, last_login_at").order("created_at");
  return (<Shell me={me.staff} active="staff"><h1>Staff and roles</h1><p className="sub">Only owners can manage staff. Role changes, suspensions, MFA resets and revocations require a fresh authenticator code and end the target&apos;s sessions.</p>
    <StaffManager people={data ?? []} meId={me.staff.id} /></Shell>);
}
