import { NextRequest, NextResponse } from "../../../../shim/next-server.ts";
import { requireSuperAdmin } from "../../../../lib/supabase/require-super-admin.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const admin = auth.admin;

    // 1. Schools statistics
    const { data: schools } = await admin
      .from("schools")
      .select("id, name, code, status, created_at");

    const totalSchools = schools?.length || 0;
    const activeSchools = schools?.filter((s) => s.status === "active").length || 0;
    const pendingSchools = schools?.filter((s) => s.status === "pending").length || 0;

    // 2. Organization-wide users breakdown
    const { count: totalStudents } = await admin
      .from("students")
      .select("id", { count: "exact", head: true });

    const { count: totalTeachers } = await admin
      .from("teachers")
      .select("id", { count: "exact", head: true });

    const { count: totalParents } = await admin
      .from("parents")
      .select("id", { count: "exact", head: true });

    const { count: totalClasses } = await admin
      .from("classes")
      .select("id", { count: "exact", head: true });

    // 3. Overall Academic Performance Ledger Summary
    const { data: hifzAgg } = await admin
      .from("hifz_daily_records")
      .select("pages_covered, ayahs_presented_count");

    let totalHifzPages = 0;
    let totalHifzAyahs = 0;
    (hifzAgg || []).forEach((r: any) => {
      totalHifzPages += Number(r.pages_covered || 0);
      totalHifzAyahs += Number(r.ayahs_presented_count || 0);
    });

    const { data: murajaahAgg } = await admin
      .from("murajaah_daily_records")
      .select("total_ayahs, mistakes_count");

    let totalMurajaahAyahs = 0;
    let totalMurajaahMistakes = 0;
    (murajaahAgg || []).forEach((r: any) => {
      totalMurajaahAyahs += Number(r.total_ayahs || 0);
      totalMurajaahMistakes += Number(r.mistakes_count || 0);
    });

    // 4. System Security & Audit alerts count
    const { count: openAlertsCount } = await admin
      .from("yhms_system_alerts")
      .select("id", { count: "exact", head: true })
      .eq("status", "open");

    return NextResponse.json({
      ok: true,
      organization: {
        totalSchools,
        activeSchools,
        pendingSchools,
        totalStudents: totalStudents || 0,
        totalTeachers: totalTeachers || 0,
        totalParents: totalParents || 0,
        totalClasses: totalClasses || 0,
      },
      academicPerformance: {
        totalHifzPages: Number(totalHifzPages.toFixed(1)),
        totalHifzAyahs,
        totalMurajaahAyahs,
        totalMurajaahMistakes,
      },
      alerts: {
        openAlertsCount: openAlertsCount || 0,
      },
      schoolsList: schools || [],
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err.message || "Internal server error" },
      { status: 500 }
    );
  }
}