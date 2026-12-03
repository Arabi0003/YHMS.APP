import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAdminClient } from "@/lib/supabase/admin-server";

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
    const cookieStore = await cookies();

    const sessionClient = createServerClient(url, publishableKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Route handlers may not permit cookie updates in every context.
            // Authorization still depends on the verified user returned below.
          }
        },
      },
    });

    const {
      data: { user },
      error: userError,
    } = await sessionClient.auth.getUser();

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
