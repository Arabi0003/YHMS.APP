// Pure helper (unit-tested): where the HMS API lives. Same-origin "/api/..." calls from the old server build are mapped
// onto the Supabase Edge Function "api".
export function apiBase(env: { NEXT_PUBLIC_API_BASE_URL?: string; NEXT_PUBLIC_SUPABASE_URL?: string }): string {
  const explicit = env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const supa = env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
  return supa ? `${supa}/functions/v1/api` : "";
}

/** "/api/admin/classes?x=1" -> "<base>/admin/classes?x=1". Anything that is not an /api/ path is returned unchanged. */
export function buildApiUrl(base: string, path: string): string {
  if (!path.startsWith("/api/")) return path;
  if (!base) throw new Error("API base URL is not configured (NEXT_PUBLIC_SUPABASE_URL).");
  return base + path.slice("/api".length);
}
