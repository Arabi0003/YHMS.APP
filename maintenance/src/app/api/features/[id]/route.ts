import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { audit, clientIp, forbidden, json, needsReverify, requireStaff, reverifyRequired } from "@/lib/auth";
import { byId, toggleBlock } from "@/lib/features/catalogue";

/** Switch a WIRED feature on/off. Role, wiring and step-up are enforced server-side. */
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const r = await requireStaff();
  if (!r) return forbidden();
  const { id } = await ctx.params;
  const feature = byId(id);
  if (!feature) return json({ ok: false, error: "Unknown feature." }, 404);
  let b: { enabled?: unknown };
  try { b = await req.json(); } catch { return json({ ok: false, error: "Invalid request." }, 400); }
  if (typeof b.enabled !== "boolean") return json({ ok: false, error: "enabled must be true or false." }, 400);
  const blocked = toggleBlock(feature, r.staff.role);
  if (blocked) { await audit("feature.toggle_denied", { staffId: r.staff.id, ip: clientIp(req), target: id, outcome: "denied", severity: "warning", details: { reason: blocked } }); return json({ ok: false, error: blocked }, 403); }
  for (const dep of feature.dependsOn ?? []) {
    const { data } = await db().from("maint_feature_state").select("enabled").eq("feature_id", dep).maybeSingle();
    if (b.enabled && data && !data.enabled) return json({ ok: false, error: `Requires ${dep} to be enabled first.` }, 409);
  }
  if (needsReverify(r)) return reverifyRequired();

  const { data: prev } = await db().from("maint_feature_state").select("enabled").eq("feature_id", id).maybeSingle();
  const { error } = await db().from("maint_feature_state").upsert({ feature_id: id, enabled: b.enabled, updated_by: r.staff.id, updated_at: new Date().toISOString() });
  if (error) return json({ ok: false, error: "Could not save." }, 500);
  await audit("feature.changed", { staffId: r.staff.id, ip: clientIp(req), target: id, severity: id === "hms.maintenance_mode" ? "critical" : "warning",
    details: { from: prev?.enabled ?? feature.defaultEnabled, to: b.enabled } });
  return json({ ok: true });
}
