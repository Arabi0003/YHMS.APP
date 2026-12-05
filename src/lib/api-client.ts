import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { apiBase, buildApiUrl } from "@/lib/api-url";

/**
 * fetch() for the HMS API. Sends the signed-in user's Supabase access token as a bearer token; the Edge Function
 * verifies it with Supabase Auth on every request. No privileged key is ever present in the browser.
 */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const url = buildApiUrl(
    apiBase({
      NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    }),
    path,
  );
  const { data } = await getSupabaseBrowserClient().auth.getSession();
  const headers = new Headers(init.headers);
  if (data.session?.access_token) headers.set("Authorization", `Bearer ${data.session.access_token}`);
  return fetch(url, { ...init, headers, cache: "no-store" });
}
