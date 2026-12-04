import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { describeDevice } from "@/lib/policy";
import Shell from "../Shell";
import SessionList from "./SessionList";

export const dynamic = "force-dynamic";
export default async function SessionsPage() {
  const me = await requireStaff();
  if (!me) redirect("/login");
  const owner = me.staff.role === "owner";
  let q = db().from("maint_sessions").select("id, staff_id, ip, user_agent, created_at, last_seen_at")
    .is("revoked_at", null).gt("expires_at", new Date().toISOString()).order("last_seen_at", { ascending: false }).limit(200);
  if (!owner) q = q.eq("staff_id", me.staff.id);
  const { data } = await q;
  const sessions = (data ?? []).map((s) => ({ id: s.id, staffId: s.staff_id, ip: s.ip, device: describeDevice(s.user_agent), createdAt: s.created_at, lastSeenAt: s.last_seen_at, current: s.id === me.sessionId }));
  return (<Shell me={me.staff} active="sessions"><h1>Sessions</h1><p className="sub">Active sign-ins. Sessions expire after 30 minutes idle or 12 hours.</p><SessionList sessions={sessions} owner={owner} /></Shell>);
}
