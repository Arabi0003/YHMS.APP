import { createClient } from "@supabase/supabase-js";
import { bearerToken } from "../../shim/context.ts";
import { NextResponse } from "../../shim/next-server.ts";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAdminClient } from "./admin-server.ts";

type AuthorizedContext = {
  ok: true;
  user: User;
  admin: ReturnType<typeof getSupabaseAdminClient>;
};

type RejectedContext = {
  ok: false;
  response: NextResponse;
};

export async function requireSuperAdmin(): Promise<
  AuthorizedContext | RejectedContext
> {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL;

  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication service is not configured." },
        { status: 500 },
      ),
    };
  }

  try {
    const token = bearerToken();
    if (!token) {
      return {
        ok: false,
        response: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
      };
    }

    // Queries run as the signed-in user (bearer token); Supabase Auth verifies the token below.
    const sessionClient = createClient(url, publishableKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    const {
      data: { user },
      error: userError,
    } = await sessionClient.auth.getUser(token);

    if (userError || !user) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Authentication required." },
          { status: 401 },
        ),
      };
    }

    const { data: roleRecord, error: roleError } = await sessionClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (roleError) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Unable to verify administrator permissions." },
          { status: 500 },
        ),
      };
    }

    if (roleRecord?.role !== "super_admin") {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Super administrator access required." },
          { status: 403 },
        ),
      };
    }

    return {
      ok: true,
      user,
      admin: getSupabaseAdminClient(),
    };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Unable to authorize this request." },
        { status: 500 },
      ),
    };
  }
}
