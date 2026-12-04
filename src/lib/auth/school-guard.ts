import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAdminClient } from "@/lib/supabase/admin-server";
import { isFeatureEnabled } from "@/lib/features";

/**
 * Central server-side authentication + authorization guard for API routes that
 * use the privileged (service-role) database client.
 *
 * Rules:
 *  - The caller must have a valid Supabase session (verified with getUser()).
 *  - The caller's roles are read from public.user_roles using the verified user id.
 *  - super_admin: platform-wide. School is taken from ?schoolId=, falling back to the
 *    legacy default school (code YHMS-001) so the existing single-school UI keeps working.
 *  - school_admin / teacher: confined to the school(s) in their user_roles rows.
 *    A ?schoolId= value outside that set is rejected (403).
 *  - viewer: read-only (GET/HEAD) within their school.
 *  - Anyone else: 403.
 */

export type AppRole = "super_admin" | "school_admin" | "teacher" | "viewer";

type Admin = ReturnType<typeof getSupabaseAdminClient>;

export type GuardOk = {
  ok: true;
  user: User;
  role: AppRole;
  admin: Admin;
  school: { id: string };
  isSuperAdmin: boolean;
};

export type GuardFail = { ok: false; response: NextResponse };

const LEGACY_DEFAULT_SCHOOL_CODE = "YHMS-001";
const ROLE_PRIORITY: AppRole[] = ["super_admin", "school_admin", "teacher", "viewer"];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

function fail(status: number, error: string): GuardFail {
  return { ok: false, response: NextResponse.json({ ok: false, error }, { status }) };
}

async function getVerifiedUser(): Promise<User | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  const cookieStore = await cookies();
  const client = createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(list) {
        try {
          for (const { name, value, options } of list) cookieStore.set(name, value, options);
        } catch {
          // Route handlers may not allow cookie writes; authorization uses the verified user below.
        }
      },
    },
  });

  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  return error || !user ? null : user;
}

export async function requireSchoolAccess(
  req: NextRequest,
  opts: { write?: boolean; schoolScoped?: boolean } = {},
): Promise<GuardOk | GuardFail> {
  const write = opts.write ?? !["GET", "HEAD"].includes(req.method);
  const schoolScoped = opts.schoolScoped ?? true;

  let user: User | null;
  try {
    user = await getVerifiedUser();
  } catch {
    return fail(500, "Unable to authorize this request.");
  }
  if (!user) return fail(401, "Authentication required.");

  let admin: Admin;
  try {
    admin = getSupabaseAdminClient();
  } catch {
    return fail(500, "Server configuration error.");
  }

  const { data: roleRows, error: roleErr } = await admin
    .from("user_roles")
    .select("role, school_id")
    .eq("user_id", user.id);

  if (roleErr) return fail(500, "Unable to verify permissions.");

  const rows = (roleRows ?? []) as { role: AppRole; school_id: string | null }[];
  const role = ROLE_PRIORITY.find((r) => rows.some((x) => x.role === r));
  if (!role) return fail(403, "You do not have access to this resource.");
  if (write && role === "viewer") return fail(403, "Read-only account.");

  const isSuperAdmin = role === "super_admin";

  // Maintenance mode (switched from HIFZ-MAINTENANCE): only platform owners keep access.
  if (!isSuperAdmin && (await isFeatureEnabled("hms.maintenance_mode"))) {
    return fail(503, "The system is undergoing maintenance. Please try again shortly.");
  }

  // Reference data (e.g. Qur'an text) needs authentication but no school.
  if (!schoolScoped) {
    return { ok: true, user, role, admin, school: { id: "" }, isSuperAdmin };
  }

  const requested = new URL(req.url).searchParams.get("schoolId");
  if (requested && !isUuid(requested)) return fail(400, "Invalid schoolId.");

  if (isSuperAdmin) {
    if (requested) {
      const { data: s } = await admin.from("schools").select("id").eq("id", requested).maybeSingle();
      if (!s) return fail(404, "School not found.");
      return { ok: true, user, role, admin, school: { id: s.id }, isSuperAdmin };
    }
    const { data: s } = await admin
      .from("schools")
      .select("id")
      .eq("code", LEGACY_DEFAULT_SCHOOL_CODE)
      .maybeSingle();
    if (!s) return fail(400, "schoolId is required.");
    return { ok: true, user, role, admin, school: { id: s.id }, isSuperAdmin };
  }

  const allowed = Array.from(
    new Set(rows.filter((r) => r.role !== "super_admin" && r.school_id).map((r) => r.school_id as string)),
  );
  if (allowed.length === 0) return fail(403, "No school is assigned to your account.");

  let chosen: string;
  if (requested) {
    if (!allowed.includes(requested)) return fail(403, "You do not have access to this school.");
    chosen = requested;
  } else {
    if (allowed.length > 1) return fail(400, "schoolId is required.");
    chosen = allowed[0];
  }
  // Deactivated schools (set from HIFZ-MAINTENANCE or the HMS) are refused.
  const { data: sch } = await admin.from("schools").select("status").eq("id", chosen).maybeSingle();
  if (!sch || sch.status !== "active") return fail(403, "This school is inactive.");
  return { ok: true, user, role, admin, school: { id: chosen }, isSuperAdmin };
}

/**
 * True only if every id exists in `table` and belongs to `schoolId`.
 * Use before touching records referenced by client-supplied ids.
 */
export async function allInSchool(
  admin: Admin,
  table: "students" | "classes" | "teachers" | "hifz_targets" | "hifz_daily_records",
  ids: Array<string | null | undefined>,
  schoolId: string,
): Promise<boolean> {
  const unique = Array.from(new Set(ids.filter((v): v is string => !!v)));
  if (unique.length === 0) return true;
  if (!unique.every(isUuid)) return false;
  const { data, error } = await admin
    .from(table)
    .select("id")
    .eq("school_id", schoolId)
    .in("id", unique);
  return !error && (data?.length ?? 0) === unique.length;
}

export function forbiddenRef() {
  return fail(403, "One or more referenced records do not belong to your school.").response;
}
