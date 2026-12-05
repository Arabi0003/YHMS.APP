import { NextRequest, NextResponse } from "../../../../shim/next-server.ts";
import { requireSchoolAccess, allInSchool, forbiddenRef } from "../../../../lib/auth/school-guard.ts";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireSchoolAccess(req, { write: false });
    if (!auth.ok) return auth.response;
    const { admin, school } = auth;
    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get("studentId");
    const classId = searchParams.get("classId");
    const recordDate = searchParams.get("date") || new Date().toISOString().split("T")[0];



    let query = admin
      .from("hifz_daily_records")
      .select(`
        *,
        student:students(id, first_name, last_name, admission_number),
        teacher:teachers(id, first_name, last_name, staff_number),
        target:hifz_targets(*),
        assessment:hifz_assessments(*)
      `)
      .eq("school_id", school.id)
      .order("recorded_at", { ascending: false });

    if (studentId) query = query.eq("student_id", studentId);
    if (classId) query = query.eq("class_id", classId);
    if (recordDate) query = query.eq("record_date", recordDate);

    const { data: records, error } = await query;

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, records });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireSchoolAccess(req, { write: true });
    if (!auth.ok) return auth.response;
    const { admin, school } = auth;
    const body = await req.json();
    const {
      records // Array of daily record objects for bulk or single classroom save
    } = body;

    if (!Array.isArray(records) || records.length === 0) {
      return NextResponse.json({ ok: false, error: "Records array is required" }, { status: 400 });
    }



    const refsOk =
      (await allInSchool(admin, "students", records.map((r: any) => r.studentId), school.id)) &&
      (await allInSchool(admin, "teachers", records.map((r: any) => r.teacherId), school.id)) &&
      (await allInSchool(admin, "classes", records.map((r: any) => r.classId), school.id)) &&
      (await allInSchool(admin, "hifz_targets", records.map((r: any) => r.targetId), school.id));
    if (!refsOk) return forbiddenRef();

    const preparedRecords = records.map((rec: any) => ({
      school_id: school.id,
      student_id: rec.studentId,
      teacher_id: rec.teacherId || null,
      class_id: rec.classId || null,
      target_id: rec.targetId || null,
      record_date: rec.recordDate || new Date().toISOString().split("T")[0],
      session_period: rec.sessionPeriod || "main",
      assigned_start_surah: rec.assignedStartSurah || null,
      assigned_start_ayah: rec.assignedStartAyah || null,
      assigned_end_surah: rec.assignedEndSurah || null,
      assigned_end_ayah: rec.assignedEndAyah || null,
      presented_start_surah: rec.presentedStartSurah || null,
      presented_start_ayah: rec.presentedStartAyah || null,
      presented_end_surah: rec.presentedEndSurah || null,
      presented_end_ayah: rec.presentedEndAyah || null,
      pages_covered: rec.pagesCovered || 0,
      ayahs_presented_count: rec.ayahsPresentedCount || 0,
      portion_attempted: Boolean(rec.portionAttempted),
      portion_presented: Boolean(rec.portionPresented),
      portion_assessed: Boolean(rec.portionAssessed),
      portion_verified_memorised: false, // Only set true via teacher assessment
      teacher_comments: rec.teacherComments || null,
      follow_up_action: rec.followUpAction || null
    }));

    const { data: saved, error } = await admin
      .from("hifz_daily_records")
      .upsert(preparedRecords, { onConflict: "student_id,record_date,session_period" })
      .select();

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, count: saved.length, records: saved });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || "Internal server error" }, { status: 500 });
  }
}