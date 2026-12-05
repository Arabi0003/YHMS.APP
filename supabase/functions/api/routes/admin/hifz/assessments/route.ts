import { NextRequest, NextResponse } from "../../../../shim/next-server.ts";
import { requireSchoolAccess, allInSchool, forbiddenRef } from "../../../../lib/auth/school-guard.ts";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireSchoolAccess(req, { write: true });
    if (!auth.ok) return auth.response;
    const { admin, school } = auth;
    const body = await req.json();
    const {
      dailyRecordId,
      studentId,
      teacherId,
      memorisationAccuracy = 100,
      sequenceAccuracy = 100,
      fluencyScore = 100,
      tajweedScore = 100,
      makharijScore = 100,
      overallScore = 100,
      omittedAyahsCount = 0,
      substitutedWordsCount = 0,
      repeatedAyahsCount = 0,
      hesitationsCount = 0,
      result = "verified",
      gradeLabel,
      writtenFeedback
    } = body;

    if (!dailyRecordId || !studentId) {
      return NextResponse.json({ ok: false, error: "dailyRecordId and studentId are required" }, { status: 400 });
    }



    // 1. Fetch daily record to get presented range
    const { data: dailyRec, error: recErr } = await admin
      .from("hifz_daily_records")
      .select("*")
      .eq("id", dailyRecordId)
      .single();

    if (recErr || !dailyRec || dailyRec.school_id !== school.id) {
      return NextResponse.json({ ok: false, error: "Daily record not found" }, { status: 404 });
    }
    if (dailyRec.student_id !== studentId) {
      return NextResponse.json({ ok: false, error: "studentId does not match the daily record" }, { status: 400 });
    }
    if (!(await allInSchool(admin, "teachers", [teacherId], school.id))) return forbiddenRef();

    // 2. Insert assessment
    const isVerified = result === "verified";

    const { data: assessment, error: aErr } = await admin
      .from("hifz_assessments")
      .insert({
        school_id: school.id,
        daily_record_id: dailyRecordId,
        student_id: studentId,
        evaluator_teacher_id: teacherId || dailyRec.teacher_id,
        memorisation_accuracy: memorisationAccuracy,
        sequence_accuracy: sequenceAccuracy,
        fluency_score: fluencyScore,
        tajweed_score: tajweedScore,
        makharij_score: makharijScore,
        overall_score: overallScore,
        omitted_ayahs_count: omittedAyahsCount,
        substituted_words_count: substitutedWordsCount,
        repeated_ayahs_count: repeatedAyahsCount,
        hesitations_count: hesitationsCount,
        result: result,
        grade_label: gradeLabel || null,
        written_feedback: writtenFeedback || null
      })
      .select()
      .single();

    if (aErr) {
      return NextResponse.json({ ok: false, error: aErr.message }, { status: 500 });
    }

    // 3. Update daily record flags
    await admin
      .from("hifz_daily_records")
      .update({
        portion_assessed: true,
        portion_verified_memorised: isVerified
      })
      .eq("id", dailyRecordId);

    // 4. If verified, append to student_hifz_progress ledger
    if (isVerified && dailyRec.presented_start_surah && dailyRec.presented_start_ayah) {
      const pStartSurah = dailyRec.presented_start_surah;
      const pStartAyah = dailyRec.presented_start_ayah;
      const pEndSurah = dailyRec.presented_end_surah || pStartSurah;
      const pEndAyah = dailyRec.presented_end_ayah || pStartAyah;

      const { data: rangeRes } = await admin.rpc("yhms_quran_resolve_range", {
        p_surah_start: pStartSurah,
        p_ayah_start: pStartAyah,
        p_surah_end: pEndSurah,
        p_ayah_end: pEndAyah,
        p_mushaf_code: "madinah_qpc_604"
      });

      if (rangeRes?.[0]?.is_valid) {
        const r = rangeRes[0];
        await admin.from("student_hifz_progress").insert({
          school_id: school.id,
          student_id: studentId,
          start_surah: r.surah_start,
          start_ayah: r.ayah_start,
          end_surah: r.surah_end,
          end_ayah: r.ayah_end,
          total_ayahs: r.total_ayahs,
          page_start: r.page_start,
          page_end: r.page_end,
          juz_start: r.juz_start,
          juz_end: r.juz_end,
          verified_by_teacher_id: teacherId || dailyRec.teacher_id,
          source_assessment_id: assessment.id,
          status: "active"
        });
      }
    }

    return NextResponse.json({ ok: true, assessment });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || "Internal server error" }, { status: 500 });
  }
}