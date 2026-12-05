import { NextResponse } from "../../shim/next-server.ts";
import { search, detectLocale } from "../../lib/chatbot/engine.ts";
import { isFeatureEnabled } from "../../lib/features.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const rateMap = new Map<string, { count: number; reset: number }>();

export async function POST(request: Request) {
  try {
    if (!(await isFeatureEnabled("hms.chatbot.enabled"))) {
      return NextResponse.json({ error: "The help assistant is currently unavailable." }, { status: 503 });
    }
    const ip = request.headers.get("x-forwarded-for") ?? "unknown";
    const now = Date.now();
    const entry = rateMap.get(ip);
    if (entry && now < entry.reset) {
      if (entry.count >= 20) return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
      entry.count++;
    } else {
      rateMap.set(ip, { count: 1, reset: now + 60000 });
    }

    const body = await request.json();
    const message = (body.message ?? "").toString().trim().slice(0, 500);
    const locale = (body.locale ?? detectLocale(message)) as "en" | "ar";

    if (!message) return NextResponse.json({ error: "Message required." }, { status: 400 });

    const answer = search(message, locale);
    return NextResponse.json({ answer, locale });
  } catch {
    return NextResponse.json({ error: "Internal error." }, { status: 500 });
  }
}