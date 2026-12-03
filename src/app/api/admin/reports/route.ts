import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const classId = searchParams.get("classId");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const search = searchParams.get("search") || "";

    const admin = getSupabaseAdminClient();

    // Fetch School YHMS-001
    const { data: school } = await admin
      .from("schools")
      .select("id, name, code")
      .eq("code", "YHMS-001")
      .maybeSingle();

    if (!school) {
      return NextResponse.json({ ok: false, error: "School YHMS-001 not found" }, { status: 404 });
    }

    // 1. Fetch Students
    let studentsQuery = admin
      .from("students")
      .select("id, first_name, last_name, other_names, gender, status, class_name")
      .eq("school_id", school.id)
      .eq("status", "active")
      .order("first_name", { ascending: true });

    if (classId) {
      studentsQuery = studentsQuery.eq("class_name", classId);
    }

    const { data: rawStudents, error: studentsErr } = await studentsQuery;
    // Fetch classes map
    const { data: allClasses } = await admin.from("classes").select("id, name");
    const classMap: Record<string, string> = {};
    (allClasses || []).forEach((c: any) => { classMap[c.id] = c.name; });
    if (studentsErr) throw studentsErr;

    let filteredStudents = rawStudents || [];
    if (search.trim()) {
      const q = search.toLowerCase();
      filteredStudents = filteredStudents.filter(
        (s: any) => `${s.first_name} ${s.last_name}`.toLowerCase().includes(q)
      );
    }

    const studentIds = filteredStudents.map((s: any) => s.id);

    // If no active students
    if (studentIds.length === 0) {
      return NextResponse.json({
        ok: true,
        school: { id: school.id, name: school.name, code: school.code },
        summary: {
          totalStudents: 0,
          totalHifzPages: 0,
          totalMurajaahAyahs: 0,
          averageHifzScore: 0,
          averageMurajaahScore: 0,
          riskBreakdown: { high: 0, medium: 0, low: 0, clear: 0 },
        },
        students: [],
      });
    }

    // 2. Fetch Hifz Daily Records
    let hifzRecordsQuery = admin
      .from("hifz_daily_records")
      .select("student_id, pages_covered, ayahs_presented_count, performance_rating, record_date")
      .in("student_id", studentIds);

    if (dateFrom) hifzRecordsQuery = hifzRecordsQuery.gte("record_date", dateFrom);
    if (dateTo) hifzRecordsQuery = hifzRecordsQuery.lte("record_date", dateTo);

    const { data: hifzRecords } = await hifzRecordsQuery;

    // 3. Fetch Muraja'ah Daily Records
    let murajaahRecordsQuery = admin
      .from("murajaah_daily_records")
      .select("student_id, total_ayahs, quality_rating, mistakes_count, is_passed, record_date")
      .in("student_id", studentIds);

    if (dateFrom) murajaahRecordsQuery = murajaahRecordsQuery.gte("record_date", dateFrom);
    if (dateTo) murajaahRecordsQuery = murajaahRecordsQuery.lte("record_date", dateTo);

    const { data: murajaahRecords } = await murajaahRecordsQuery;

    // 4. Fetch Active Hifz Targets
    const { data: hifzTargets } = await admin
      .from("hifz_targets")
      .select("student_id, target_type, status, start_page, end_page")
      .in("student_id", studentIds)
      .eq("status", "active");

    // 5. Fetch Active Muraja'ah Plans
    const { data: murajaahPlans } = await admin
      .from("murajaah_plans")
      .select("student_id, plan_type, status, daily_target_pages")
      .in("student_id", studentIds)
      .eq("status", "active");

    // 6. Fetch Juz Stability
    const { data: juzStability } = await admin
      .from("student_murajaah_stability")
      .select("student_id, juz_number, stability_state")
      .in("student_id", studentIds);

    // 7. Fetch Smart Risk Assessments
    const { data: riskAssessments } = await admin
      .from("student_risk_assessments")
      .select("student_id, risk_level, risk_score, risk_flags")
      .in("student_id", studentIds);

    // Maps for aggregation
    const hifzMap: Record<string, { totalPages: number; totalAyahs: number; totalRating: number; recordCount: number }> = {};
    const murajaahMap: Record<string, { totalAyahs: number; totalRating: number; mistakes: number; recordCount: number }> = {};
    const targetMap: Record<string, any> = {};
    const planMap: Record<string, any> = {};
    const stabilityMap: Record<string, { weak: number; moderate: number; strong: number }> = {};
    const riskMap: Record<string, any> = {};

    studentIds.forEach((id: string) => {
      hifzMap[id] = { totalPages: 0, totalAyahs: 0, totalRating: 0, recordCount: 0 };
      murajaahMap[id] = { totalAyahs: 0, totalRating: 0, mistakes: 0, recordCount: 0 };
      stabilityMap[id] = { weak: 0, moderate: 0, strong: 0 };
    });

    (hifzRecords || []).forEach((r: any) => {
      if (hifzMap[r.student_id]) {
        hifzMap[r.student_id].totalPages += Number(r.pages_covered || 0);
        hifzMap[r.student_id].totalAyahs += Number(r.ayahs_presented_count || 0);
        if (r.performance_rating) {
          hifzMap[r.student_id].totalRating += Number(r.performance_rating);
          hifzMap[r.student_id].recordCount += 1;
        }
      }
    });

    (murajaahRecords || []).forEach((r: any) => {
      if (murajaahMap[r.student_id]) {
        murajaahMap[r.student_id].totalAyahs += Number(r.total_ayahs || 0);
        murajaahMap[r.student_id].mistakes += Number(r.mistakes_count || 0);
        if (r.quality_rating) {
          murajaahMap[r.student_id].totalRating += Number(r.quality_rating);
          murajaahMap[r.student_id].recordCount += 1;
        }
      }
    });

    (hifzTargets || []).forEach((t: any) => {
      targetMap[t.student_id] = t;
    });

    (murajaahPlans || []).forEach((p: any) => {
      planMap[p.student_id] = p;
    });

    (juzStability || []).forEach((s: any) => {
      if (stabilityMap[s.student_id]) {
        if (s.stability_state === "weak" || s.stability_state === "critical") stabilityMap[s.student_id].weak += 1;
        else if (s.stability_state === "moderate") stabilityMap[s.student_id].moderate += 1;
        else stabilityMap[s.student_id].strong += 1;
      }
    });

    (riskAssessments || []).forEach((rk: any) => {
      riskMap[rk.student_id] = rk;
    });

    let globalHifzPages = 0;
    let globalMurajaahAyahs = 0;
    let globalHifzScoreSum = 0;
    let globalHifzCount = 0;
    let globalMurajaahScoreSum = 0;
    let globalMurajaahCount = 0;

    const riskBreakdown = { high: 0, medium: 0, low: 0, clear: 0 };

    const studentReports = filteredStudents.map((s: any) => {
      const hData = hifzMap[s.id] || { totalPages: 0, totalAyahs: 0, totalRating: 0, recordCount: 0 };
      const mData = murajaahMap[s.id] || { totalAyahs: 0, totalRating: 0, mistakes: 0, recordCount: 0 };
      const sData = stabilityMap[s.id] || { weak: 0, moderate: 0, strong: 0 };
      const rData = riskMap[s.id] || { risk_level: "low", risk_score: 0, risk_flags: [] };

      globalHifzPages += hData.totalPages;
      globalMurajaahAyahs += mData.totalAyahs;

      if (hData.recordCount > 0) {
        globalHifzScoreSum += hData.totalRating;
        globalHifzCount += hData.recordCount;
      }

      if (mData.recordCount > 0) {
        globalMurajaahScoreSum += mData.totalRating;
        globalMurajaahCount += mData.recordCount;
      }

      const level = (rData.risk_level || "low").toLowerCase();
      if (level === "high") riskBreakdown.high += 1;
      else if (level === "medium") riskBreakdown.medium += 1;
      else if (level === "low") riskBreakdown.low += 1;
      else riskBreakdown.clear += 1;

      return {
        id: s.id,
        fullName: [s.first_name, s.other_names, s.last_name].filter(Boolean).join(" "),
        gender: s.gender,
        className: s.class_name || "Unassigned",
        hifz: {
          totalPages: Number(hData.totalPages.toFixed(1)),
          totalAyahs: hData.totalAyahs,
          avgRating: hData.recordCount > 0 ? Number((hData.totalRating / hData.recordCount).toFixed(1)) : null,
          activeTarget: targetMap[s.id] ? `${targetMap[s.id].target_type.toUpperCase()} (p.${targetMap[s.id].start_page}-${targetMap[s.id].end_page})` : "None",
        },
        murajaah: {
          totalAyahs: mData.totalAyahs,
          mistakes: mData.mistakes,
          avgRating: mData.recordCount > 0 ? Number((mData.totalRating / mData.recordCount).toFixed(1)) : null,
          weakJuzCount: sData.weak,
          activePlan: planMap[s.id] ? `${planMap[s.id].plan_type.toUpperCase()} (${planMap[s.id].daily_target_pages} p/day)` : "None",
        },
        risk: {
          level: rData.risk_level || "low",
          score: rData.risk_score || 0,
          flagsCount: (rData.risk_flags || []).length,
        },
      };
    });

    return NextResponse.json({
      ok: true,
      school: { id: school.id, name: school.name, code: school.code },
      summary: {
        totalStudents: filteredStudents.length,
        totalHifzPages: Number(globalHifzPages.toFixed(1)),
        totalMurajaahAyahs: globalMurajaahAyahs,
        averageHifzScore: globalHifzCount > 0 ? Number((globalHifzScoreSum / globalHifzCount).toFixed(1)) : 0,
        averageMurajaahScore: globalMurajaahCount > 0 ? Number((globalMurajaahScoreSum / globalMurajaahCount).toFixed(1)) : 0,
        riskBreakdown,
      },
      students: studentReports,
    });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || "Internal server error" }, { status: 500 });
  }
}
