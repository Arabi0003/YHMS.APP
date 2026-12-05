// MUST be the first import of index.ts. Maps Supabase's built-in function environment to the names the HMS code
// already reads. The service-role key exists only inside the function runtime; it is never sent to browsers.
declare const Deno: { env: { get(k: string): string | undefined } };
const g = globalThis as unknown as { process?: { env: Record<string, string | undefined> } };
g.process ??= { env: {} };
const env = g.process.env;
const url = Deno.env.get("SUPABASE_URL");
const anon = Deno.env.get("SUPABASE_ANON_KEY");
env.SUPABASE_URL = url;
env.NEXT_PUBLIC_SUPABASE_URL = url;
env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = anon;
env.NEXT_PUBLIC_SUPABASE_ANON_KEY = anon;
// Optional override (HMS_SECRET_KEY) lets you use a new-style secret key; otherwise the built-in service role key.
env.SUPABASE_SECRET_KEY = Deno.env.get("HMS_SECRET_KEY") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
env.ALLOWED_ORIGINS = Deno.env.get("ALLOWED_ORIGINS");
export {};
