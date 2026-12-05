import { NextResponse } from "../../../shim/next-server.ts";
import { requireSuperAdmin } from "../../../lib/supabase/require-super-admin.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getSchoolId(admin: ReturnType<typeof import("../../../lib/supabase/admin-server.ts").getSupabaseAdminClient>): Promise<string | null> {
  const { data } = await admin.from("schools").select("id").eq("code", "YHMS-001").maybeSingle();
  return data?.id ?? null;
}

export async function GET(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const schoolId = await getSchoolId(auth.admin);
    if (!schoolId) return NextResponse.json({ error: "School not found." }, { status: 404 });

    const url = new URL(request.url);
    const sp = url.searchParams;
    const page  = Math.max(1, parseInt(sp.get("page")  || "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(sp.get("limit") || "50", 10)));
    const mod   = sp.get("module");
    const act   = sp.get("action");
    const uid   = sp.get("user_id");
    const from  = sp.get("date_from");
    const to    = sp.get("date_to");
    const q     = sp.get("search");

    let query = auth.admin
      .from("audit_logs")
      .select("*", { count: "exact" })
      .eq("school_id", schoolId)
      .order("created_at", { ascending: false });

    if (mod)  query = query.eq("module", mod);
    if (act)  query = query.eq("action", act);
    if (uid)  query = query.eq("user_id", uid);
    if (from) query = query.gte("created_at", from);
    if (to)   query = query.lte("created_at", to);
    if (q) {
      query = query.or(
        `description.ilike.%${q}%,user_name.ilike.%${q}%,target_type.ilike.%${q}%`
      );
    }

    const start = (page - 1) * limit;
    const { data, error, count } = await query.range(start, start + limit - 1);

    if (error) {
      console.error("[Audit API] Query failed:", error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      logs: data ?? [],
      pagination: {
        page,
        limit,
        total: count ?? 0,
        totalPages: Math.ceil((count ?? 0) / limit),
      },
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Internal server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

const IMMUTABLE = NextResponse.json(
  { error: "Method not allowed — audit logs are immutable." },
  { status: 405 },
);
export async function POST()   { return IMMUTABLE; }
export async function PUT()    { return IMMUTABLE; }
export async function DELETE() { return IMMUTABLE; }