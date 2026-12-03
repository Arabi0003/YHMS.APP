import { NextRequest } from "next/server";
import { COOKIE, audit, clientIp, json, resolveSession, revokeSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const r = await resolveSession(req.cookies.get(COOKIE)?.value);
  if (r) { await revokeSession(r.sessionId); await audit("logout", { staffId: r.staff.id, ip: clientIp(req) }); }
  const res = json({ ok: true });
  res.cookies.set(COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
