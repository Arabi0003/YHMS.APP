import { NextResponse } from "../../../../shim/next-server.ts";
import { requireSuperAdmin } from "../../../../lib/supabase/require-super-admin.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getSchoolId(admin: ReturnType<typeof import("../../../../lib/supabase/admin-server.ts").getSupabaseAdminClient>): Promise<string | null> {
  const { data } = await admin.from("schools").select("id").eq("code", "YHMS-001").maybeSingle();
  return data?.id ?? null;
}

// GET /api/admin/attendance/stats?date=
export async function GET(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;
    const schoolId = await getSchoolId(auth.admin);
    if (!schoolId) return NextResponse.json({ error: "School not found." }, { status: 404 });

    const url = new URL(request.url);
    const date = url.searchParams.get("date") ?? new Date().toISOString().split("T")[0];

    const { data, error } = await auth.admin
      .from("attendance_records")
      .select("status")
      .eq("school_id", schoolId)
      .eq("attendance_date", date);

    if (error) throw error;

    const counts = { present: 0, absent: 0, late: 0, excused: 0, total: 0 };
    for (const r of data ?? []) {
      counts.total++;
      if (r.status === "present") counts.present++;
      else if (r.status === "absent") counts.absent++;
      else if (r.status === "late") counts.late++;
      else if (r.status === "excused") counts.excused++;
    }
    counts.total = counts.present + counts.absent + counts.late + counts.excused;
    const percentage = counts.total > 0 ? Math.round(((counts.present + counts.late) / counts.total) * 100) : 0;

    return NextResponse.json({ date, ...counts, percentage });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to load stats.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}