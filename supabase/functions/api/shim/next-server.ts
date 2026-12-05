// Minimal stand-in for the Next.js response classes so the existing route handlers run unchanged on Supabase Edge Functions.
export type NextRequest = Request;

export class NextResponse extends Response {
  static override json(body: unknown, init?: ResponseInit): NextResponse {
    const headers = new Headers(init?.headers);
    if (!headers.has("content-type")) headers.set("content-type", "application/json");
    return new NextResponse(JSON.stringify(body), { ...init, headers });
  }
}
