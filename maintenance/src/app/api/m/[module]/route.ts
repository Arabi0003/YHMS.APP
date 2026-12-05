import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { audit, clientIp, forbidden, json, needsReverify, requireStaff, reverifyRequired } from "@/lib/auth";
import { moduleById, validateFields } from "@/lib/modules/core";

/** List records (any signed-in staff, including auditors) or create one (role-gated, server-validated). */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ module: string }> }) {
  const r = await requireStaff();
  if (!r) return forbidden();
  const mod = moduleById((await ctx.params).module);
  if (!mod) return json({ ok: false, error: "Unknown module." }, 404);
  const { data, error } = await db().from(mod.table).select("*").order(mod.orderBy, { ascending: false }).limit(200);
  if (error) return json({ ok: false, error: "Could not load." }, 500);
  return json({ ok: true, rows: data });
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ module: string }> }) {
  const r = await requireStaff();
  if (!r) return forbidden();
  const mod = moduleById((await ctx.params).module);
  if (!mod) return json({ ok: false, error: "Unknown module." }, 404);
  const ip = clientIp(req);
  if (!mod.createRoles.includes(r.staff.role)) {
    await audit(`${mod.id}.create_denied`, { staffId: r.staff.id, ip, outcome: "denied", severity: "warning" });
    return json({ ok: false, error: "Your role cannot create these records." }, 403);
  }
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ ok: false, error: "Invalid request." }, 400); }
  const v = validateFields(mod.fields, body ?? {});
  if (!v.ok) return json({ ok: false, error: v.error }, 400);
  const values = v.values;

  // Cross-record rules that need the database.
  if (mod.id === "windows" && Date.parse(String(values.ends_at)) <= Date.parse(String(values.starts_at))) return json({ ok: false, error: "End must be after start." }, 400);
  if (mod.id === "deployments") {
    const { data: rel } = await db().from("maint_releases").select("id, status").eq("id", String(values.release_id)).maybeSingle();
    if (!rel) return json({ ok: false, error: "Release not found." }, 404);
    if (values.environment === "production" && !["approved", "released"].includes(rel.status)) return json({ ok: false, error: "Production deployments need an approved or released release." }, 409);
  }
  if (mod.id === "tasks" && values.assignee) {
    const { data: s } = await db().from("maint_staff").select("id").eq("id", String(values.assignee)).eq("status", "active").maybeSingle();
    if (!s) return json({ ok: false, error: "Assignee not found." }, 404);
  }
  if (mod.createReverify && needsReverify(r)) return reverifyRequired();

  const { data, error } = await db().from(mod.table).insert({ ...values, status: mod.initialStatus, created_by: r.staff.id }).select("id").single();
  if (error) return json({ ok: false, error: error.code === "23505" ? "That record already exists." : "Could not save." }, error.code === "23505" ? 409 : 500);
  await audit(`${mod.id}.created`, { staffId: r.staff.id, ip, target: data.id, outcome: "success", severity: mod.id === "deployments" && values.environment === "production" ? "warning" : "info" });
  return json({ ok: true, id: data.id });
}
