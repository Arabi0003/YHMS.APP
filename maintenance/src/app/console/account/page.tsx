import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import Shell from "../Shell";
import AccountForms from "./AccountForms";

export const dynamic = "force-dynamic";
export default async function Account() {
  const me = await requireStaff(undefined, { allowMustChange: true });
  if (!me) redirect("/login");
  const forced = me.staff.must_change_password;
  return (<Shell me={me.staff} active="account"><h1>My account</h1>
    {forced && <p className="err" style={{ fontSize: "1rem" }}>You must set a new password before using the console.</p>}
    <p className="sub">{me.staff.email} · two-factor authentication is {me.staff.totp_enabled ? "on" : "off"}.</p><AccountForms forced={forced} /></Shell>);
}
