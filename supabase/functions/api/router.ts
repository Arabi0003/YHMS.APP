// Pure request router for the HMS Edge Function (no Deno APIs, unit-tested under Node).
import { runWithRequest } from "./shim/context.ts";

export type Handler = (req: Request) => Response | Promise<Response>;
export type RouteModule = Partial<Record<"GET" | "POST" | "PUT" | "PATCH" | "DELETE", Handler>>;
export type RouteTable = Record<string, RouteModule>;

export const DEFAULT_ORIGINS = [
  "https://yalerima-yhms.web.app",
  "https://yalerima-yhms.firebaseapp.com",
  "http://localhost:3000",
];

export function allowedOrigins(env?: string): string[] {
  const list = (env ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return list.length ? list : DEFAULT_ORIGINS;
}

/** "/functions/v1/api/admin/classes/" -> "admin/classes". Returns null when there is no /api/ segment. */
export function routeKey(pathname: string): string | null {
  const m = /\/api\/(.+?)\/?$/.exec(pathname);
  return m ? m[1] : null;
}

function withCors(res: Response, origin: string | null, origins: string[]): Response {
  const h = new Headers(res.headers);
  h.set("Vary", "Origin");
  h.set("Cache-Control", "no-store");
  h.set("X-Content-Type-Options", "nosniff");
  if (origin && origins.includes(origin)) {
    h.set("Access-Control-Allow-Origin", origin);
    h.set("Access-Control-Allow-Headers", "authorization, content-type, apikey, x-client-info");
    h.set("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
    h.set("Access-Control-Max-Age", "86400");
  }
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export async function handle(req: Request, routes: RouteTable, origins: string[]): Promise<Response> {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return withCors(new Response(null, { status: 204 }), origin, origins);

  const key = routeKey(new URL(req.url).pathname);
  const mod = key ? routes[key] : undefined;
  if (!mod) return withCors(json({ ok: false, error: "Not found." }, 404), origin, origins);
  const fn = mod[req.method as keyof RouteModule];
  if (!fn) return withCors(json({ ok: false, error: "Method not allowed." }, 405), origin, origins);

  try {
    const res = await runWithRequest(req, () => fn(req));
    return withCors(res, origin, origins);
  } catch (e) {
    console.error("[api] unhandled error", key, e instanceof Error ? e.message : "unknown");
    return withCors(json({ ok: false, error: "Server error." }, 500), origin, origins);
  }
}
