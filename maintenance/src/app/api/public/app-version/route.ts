import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { versionDecision } from "@/lib/modules/core";

// Public, read-only, unauthenticated by design: mobile apps call this before login to learn whether to update.
// Returns only version numbers, an https update link and an optional short message.
const H = { "Cache-Control": "public, max-age=60", "Access-Control-Allow-Origin": "*", "X-Content-Type-Options": "nosniff" };
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams.get("platform");
  if (p !== "android" && p !== "ios") return NextResponse.json({ ok: false, error: "platform must be android or ios" }, { status: 400, headers: H });
  const v = req.nextUrl.searchParams.get("version");
  try {
    const { data } = await db().from("maint_app_policies").select("latest_version, min_supported_version, update_url, message").eq("platform", p).maybeSingle();
    if (!data) return NextResponse.json({ ok: false, error: "No version policy has been published for this platform." }, { status: 404, headers: H });
    return NextResponse.json({ ok: true, platform: p, ...versionDecision(data, v) }, { headers: H });
  } catch { return NextResponse.json({ ok: false, error: "Unavailable." }, { status: 503, headers: { ...H, "Cache-Control": "no-store" } }); }
}
