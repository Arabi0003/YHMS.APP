// Per-request context so the (unchanged) route handlers and guards can reach the incoming request
// without Next.js request helpers. Authorization is a Supabase access token sent as "Authorization: Bearer <jwt>".
import { AsyncLocalStorage } from "node:async_hooks";

const store = new AsyncLocalStorage<Request>();

export function runWithRequest<T>(req: Request, fn: () => T): T {
  return store.run(req, fn);
}
export function currentRequest(): Request | undefined {
  return store.getStore();
}
/** The caller's access token, or null. Verified by Supabase Auth in the guards; never trusted as-is. */
export function bearerToken(req: Request | undefined = currentRequest()): string | null {
  const h = req?.headers.get("authorization") ?? "";
  const m = /^Bearer\s+([A-Za-z0-9._~+/-]+=*)$/i.exec(h.trim());
  return m ? m[1] : null;
}
