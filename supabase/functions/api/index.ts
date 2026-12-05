// HMS API as a single Supabase Edge Function. Deploy with verify_jwt = false (see supabase/config.toml):
// every handler authorizes the caller itself via its bearer token, and browsers' CORS preflights carry no token.
import "./shim/env.ts";
import { allowedOrigins, handle } from "./router.ts";
import { ROUTES } from "./routes.gen.ts";

declare const Deno: { serve(h: (req: Request) => Response | Promise<Response>): void };
Deno.serve((req) => handle(req, ROUTES, allowedOrigins(process.env.ALLOWED_ORIGINS)));
