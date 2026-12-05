import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { audit, clientIp, forbidden, json, needsReverify, requireStaff, reverifyRequired } from "@/lib/auth";
import { moduleById, planAction } from "@/lib/modules/core";
import { isUuidLike } from "@/lib/ids";

/** Run a workflow action. The server decides role, current state, required input and the exact column patch. */
export async function POST(req: NextRequest, ctx: { params: Promise<{ module: string; id: string }> }) {
  const r = await requireStaff();
  if (!r) return forbidden();
  const { module, id } = await ctx.params;
  const mod = moduleById(module);
  if (!mod || !isUuidLike(id)) return json({ ok: false, error: "Not found." }, 404);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ ok: false, error: "Invalid request." }, 400); }
  const actionId = typeof body.action === "string" ? body.action : "";
  const ip = clientIp(req);

  const { data: row } = await db().from(mod.table).select("*").eq("id", id).maybeSingle();
  if (!row) return json({ ok: false, error: "Not found." }, 404);
  const plan = planAction(mod, actionId, row, r.staff.role, r.staff.id, body);
  if (!plan.ok) {
    if (plan.status === 403) await audit(`${mod.id}.${actionId}_denied`, { staffId: r.staff.id, ip, target: id, outcome: "denied", severity: "warning" });
    return json({ ok: false, error: plan.error }, plan.status);
  }
  if (plan.action.reverify && needsReverify(r)) return reverifyRequired();

  // Compare-and-set on status so two people cannot both apply a transition.
  const { data: upd, error } = await db().from(mod.table).update(plan.patch).eq("id", id).eq("status", row.status).select("id");
  if (error) return json({ ok: false, error: "Could not save." }, 500);
  if (!upd?.length) return json({ ok: false, error: "This record changed. Reload and try again." }, 409);
  await audit(`${mod.id}.${actionId}`, { staffId: r.staff.id, ip, target: id, outcome: "success",
    severity: plan.action.danger || plan.action.reverify ? "warning" : "info", details: { from: row.status, to: plan.action.to } });
  return json({ ok: true });
}
