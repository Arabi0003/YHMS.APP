import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// Public, read-only status for apps and a status page. Exposes no staff, incident text or internals.
const H = { "Cache-Control": "public, max-age=30", "Access-Control-Allow-Origin": "*", "X-Content-Type-Options": "nosniff" };
export async function GET() {
  try {
    const sb = db(), now = new Date().toISOString();
    const [mode, windows, msg, notes] = await Promise.all([
      sb.from("maint_feature_state").select("enabled").eq("feature_id", "hms.maintenance_mode").maybeSingle(),
      sb.from("maint_windows").select("title, notes, starts_at, ends_at").eq("status", "scheduled").gt("ends_at", now).order("starts_at").limit(5),
      sb.from("maint_settings").select("value").eq("key", "public_status_message").maybeSingle(),
      sb.from("maint_announcements").select("title, body, severity, audience, published_at").eq("status", "published").order("published_at", { ascending: false }).limit(5),
    ]);
    const list = windows.data ?? [];
    const active = list.find((w) => w.starts_at <= now && w.ends_at > now) ?? null;
    return NextResponse.json({ ok: true, maintenanceMode: !!mode.data?.enabled || !!active, message: msg.data?.value || null, activeWindow: active, upcomingWindows: list.filter((w) => w.starts_at > now), announcements: notes.data ?? [], generatedAt: now }, { headers: H });
  } catch { return NextResponse.json({ ok: false, error: "Unavailable." }, { status: 503, headers: { ...H, "Cache-Control": "no-store" } }); }
}
