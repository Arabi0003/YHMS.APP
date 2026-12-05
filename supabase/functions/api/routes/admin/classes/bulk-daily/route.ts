import { NextRequest, NextResponse } from "../../../../shim/next-server.ts";
import { requireSchoolAccess, allInSchool, forbiddenRef } from "../../../../lib/auth/school-guard.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireSchoolAccess(req, { write: true });
    if (!auth.ok) return auth.response;
    const { admin, school } = auth;
    const body = await req.json();
    const { classId, teacherId, recordDate, hifzEntries, murajaahEntries } = body;

    if (!classId) {
      return NextResponse.json({ ok: false, error: "classId required" }, { status: 400 });
    }

    const dateStr = recordDate || new Date().toISOString().split("T")[0];

    const entryStudentIds = [...(Array.isArray(hifzEntries) ? hifzEntries : []), ...(Array.isArray(murajaahEntries) ? murajaahEntries : [])]
      .map((e: any) => e?.studentId);
    const refsOk =
      (await allInSchool(admin, "classes", [classId], school.id)) &&
      (await allInSchool(admin, "teachers", [teacherId], school.id)) &&
      (await allInSchool(admin, "students", entryStudentIds, school.id));
    if (!refsOk) return forbiddenRef();


    let hifzSavedCount = 0;
    let murajaahSavedCount = 0;

    // Process Hifz entries (New Memorisation)
    if (Array.isArray(hifzEntries) && hifzEntries.length > 0) {
      const preparedHifz = hifzEntries
        .filter((entry: any) => entry.studentId && entry.startSurah && entry.endSurah)
        .map((entry: any) => ({
          school_id: school.id,
          student_id: entry.studentId,
          teacher_id: teacherId || null,
          class_id: classId,
          record_date: dateStr,
          session_period: "main",
          presented_start_surah: entry.startSurah,
          presented_start_ayah: entry.startAyah,
          presented_end_surah: entry.endSurah,
          presented_end_ayah: entry.endAyah,
          pages_covered: entry.pagesCovered || 0,
          ayahs_presented_count: entry.ayahsPresentedCount || 0,
          portion_attempted: true,
          portion_presented: true,
          teacher_comments: entry.comments || null,
        }));

      if (preparedHifz.length > 0) {
        const { data: hRes, error: hErr } = await admin
          .from("hifz_daily_records")
          .upsert(preparedHifz, { onConflict: "student_id,record_date,session_period" })
          .select();

        if (hErr) {
          console.error("[BulkDaily] Hifz upsert error:", hErr.message);
        } else {
          hifzSavedCount = hRes?.length || 0;
        }
      }
    }

    // Process Muraja'ah entries (Revision) - COMPLETELY SEPARATE TABLE
    if (Array.isArray(murajaahEntries) && murajaahEntries.length > 0) {
      const preparedMurajaah = murajaahEntries
        .filter((entry: any) => entry.studentId && entry.startSurah && entry.endSurah)
        .map((entry: any) => ({
          school_id: school.id,
          student_id: entry.studentId,
          teacher_id: teacherId || null,
          record_date: dateStr,
          start_surah: entry.startSurah,
          start_ayah: entry.startAyah,
          end_surah: entry.endSurah,
          end_ayah: entry.endAyah,
          total_ayahs: entry.totalAyahs || 1,
          mistakes_count: entry.mistakesCount || 0,
          hesitations_count: entry.hesitationsCount || 0,
          quality_rating: entry.qualityRating || "good",
          stability_impact: entry.qualityRating === "excellent" ? "stable" : entry.qualityRating === "needs_review" ? "weak" : "neutral",
          teacher_notes: entry.notes || null,
          is_passed: entry.isPassed ?? true,
        }));

      if (preparedMurajaah.length > 0) {
        const { data: mRes, error: mErr } = await admin
          .from("murajaah_daily_records")
          .insert(preparedMurajaah)
          .select();

        if (mErr) {
          console.error("[BulkDaily] Murajaah insert error:", mErr.message);
        } else {
          murajaahSavedCount = mRes?.length || 0;
        }
      }
    }

    return NextResponse.json({
      ok: true,
      hifzSaved: hifzSavedCount,
      murajaahSaved: murajaahSavedCount,
      message: `Bulk entry saved: ${hifzSavedCount} Hifz records, ${murajaahSavedCount} Muraja'ah records.`,
    });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || "Internal server error" }, { status: 500 });
  }
}
