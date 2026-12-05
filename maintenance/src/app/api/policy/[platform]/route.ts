import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { audit, clientIp, forbidden, json, needsReverify, requireStaff, reverifyRequired } from "@/lib/auth";
import { validatePolicy } from "@/lib/modules/core";

/** Set the minimum / latest app version served to Android and iOS clients. Owner or developer, step-up required. */
export async function PUT(req: NextRequest, ctx: { params: Promise<{ platform: string }> }) {
  const r = await requireStaff();
  if (!r) return forbidden();
  const { platform } = await ctx.params;
  if (platform !== "android" && platform !== "ios") return json({ ok: false, error: "Unknown platform." }, 404);
  if (!["owner", "developer"].includes(r.staff.role)) {
    await audit("policy.update_denied", { staffId: r.staff.id, ip: clientIp(req), target: platform, outcome: "denied", severity: "warning" });
    return json({ ok: false, error: "Your role cannot change version policy." }, 403);
  }
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json({ ok: false, error: "Invalid request." }, 400); }
  const str = (k: string) => (typeof b[k] === "string" ? (b[k] as string).trim() : "");
  const latest = str("latest_version"), min = str("min_supported_version"), url = str("update_url"), message = str("message");
  const bad = validatePolicy(latest, min);
  if (bad) return json({ ok: false, error: bad }, 400);
  if (url && !/^https:\/\/[^\s<>"]+$/i.test(url)) return json({ ok: false, error: "Update URL must be an https link." }, 400);
  if (url.length > 300 || message.length > 300 || /[<>]/.test(message)) return json({ ok: false, error: "Message or URL is invalid or too long." }, 400);
  if (needsReverify(r)) return reverifyRequired();
  const { error } = await db().from("maint_app_policies").upsert({ platform, latest_version: latest, min_supported_version: min,
    update_url: url || null, message: message || null, updated_by: r.staff.id, updated_at: new Date().toISOString() });
  if (error) return json({ ok: false, error: "Could not save." }, 500);
  await audit("policy.updated", { staffId: r.staff.id, ip: clientIp(req), target: platform, outcome: "success", severity: "warning", details: { latest, min } });
  return json({ ok: true });
}
