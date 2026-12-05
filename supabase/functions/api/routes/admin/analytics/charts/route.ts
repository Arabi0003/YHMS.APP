import { NextRequest, NextResponse } from "../../../../shim/next-server.ts";
import { requireSchoolAccess, allInSchool, forbiddenRef } from "../../../../lib/auth/school-guard.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireSchoolAccess(req, { write: false });
    if (!auth.ok) return auth.response;
    const { admin, school } = auth;
    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get("studentId");
    const classId = searchParams.get("classId");
    const days = parseInt(searchParams.get("days") || "14", 10);



    if (!(await allInSchool(admin, "students", [studentId], school.id)) ||
        !(await allInSchool(admin, "classes", [classId], school.id))) {
      return forbiddenRef();
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const startDateStr = startDate.toISOString().split("T")[0];

    // 1. Fetch Hifz time series
    let hifzQuery = admin
      .from("hifz_daily_records")
      .select("record_date, pages_covered, ayahs_presented_count, portion_presented")
      .eq("school_id", school.id)
      .gte("record_date", startDateStr)
      .order("record_date", { ascending: true });

    if (studentId) hifzQuery = hifzQuery.eq("student_id", studentId);
    if (classId) hifzQuery = hifzQuery.eq("class_id", classId);

    const { data: hifzRecords } = await hifzQuery;

    // 2. Fetch Muraja'ah time series
    let murajaahQuery = admin
      .from("murajaah_daily_records")
      .select("record_date, total_ayahs, quality_rating, mistakes_count, is_passed")
      .eq("school_id", school.id)
      .gte("record_date", startDateStr)
      .order("record_date", { ascending: true });

    if (studentId) murajaahQuery = murajaahQuery.eq("student_id", studentId);

    const { data: murajaahRecords } = await murajaahQuery;

    // 3. Aggregate by Date
    const dateMap: Record<string, { date: string; hifzPages: number; murajaahAyahs: number; mistakes: number }> = {};

    for (let i = 0; i <= days; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      const ds = d.toISOString().split("T")[0];
      dateMap[ds] = { date: ds, hifzPages: 0, murajaahAyahs: 0, mistakes: 0 };
    }

    (hifzRecords || []).forEach((r) => {
      if (dateMap[r.record_date]) {
        dateMap[r.record_date].hifzPages += Number(r.pages_covered || 0);
      }
    });

    (murajaahRecords || []).forEach((r) => {
      if (dateMap[r.record_date]) {
        dateMap[r.record_date].murajaahAyahs += Number(r.total_ayahs || 0);
        dateMap[r.record_date].mistakes += Number(r.mistakes_count || 0);
      }
    });

    // 4. Fetch 30-Juz Stability Overview
    let stabilityQuery = admin.from("student_murajaah_stability").select("juz_number, stability_state");
    if (studentId) {
      stabilityQuery = stabilityQuery.eq("student_id", studentId);
    } else {
      // No school_id column on this table: restrict to the caller's school via its students.
      const { data: schoolStudents } = await admin.from("students").select("id").eq("school_id", school.id);
      stabilityQuery = stabilityQuery.in("student_id", (schoolStudents || []).map((s: any) => s.id));
    }

    const { data: stabilityData } = await stabilityQuery;

    const juzMap: Record<number, string> = {};
    for (let j = 1; j <= 30; j++) juzMap[j] = "stable";
    (stabilityData || []).forEach((s) => {
      if (s.juz_number) juzMap[s.juz_number] = s.stability_state || "stable";
    });

    return NextResponse.json({
      ok: true,
      timeSeries: Object.values(dateMap),
      juzStability: juzMap,
    });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || "Internal server error" }, { status: 500 });
  }
}
