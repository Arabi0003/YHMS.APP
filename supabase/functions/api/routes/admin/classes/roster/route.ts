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
    const classId = searchParams.get("classId");
    const dateStr = searchParams.get("date") || new Date().toISOString().split("T")[0];

    if (!classId) {
      return NextResponse.json({ ok: false, error: "classId parameter required" }, { status: 400 });
    }


    if (!(await allInSchool(admin, "classes", [classId], school.id))) return forbiddenRef();

    // Call RPC or join directly
    const { data: roster, error } = await admin.rpc("yhms_get_class_roster", {
      p_class_id: classId,
      p_date: dateStr,
    });

    if (error) {
      // Fallback query if RPC not yet run in database
      const { data: enrolments, error: enrolErr } = await admin
        .from("student_class_enrolments")
        .select(`
          student:students (
            id, first_name, last_name, admission_number
          )
        `)
        .eq("class_id", classId)
        .eq("status", "active");

      if (enrolErr) {
        return NextResponse.json({ ok: false, error: enrolErr.message }, { status: 500 });
      }

      const students = (enrolments || [])
        .map((e: any) => e.student)
        .filter(Boolean)
        .sort((a: any, b: any) => a.first_name.localeCompare(b.first_name));

      const studentIds = students.map((s: any) => s.id);

      let hifzRecords: any[] = [];
      let murajaahRecords: any[] = [];

      if (studentIds.length > 0) {
        const { data: hData } = await admin
          .from("hifz_daily_records")
          .select("*")
          .in("student_id", studentIds)
          .eq("record_date", dateStr);
        hifzRecords = hData || [];

        const { data: mData } = await admin
          .from("murajaah_daily_records")
          .select("*")
          .in("student_id", studentIds)
          .eq("record_date", dateStr);
        murajaahRecords = mData || [];
      }

      const combined = students.map((st: any) => {
        const hifz = hifzRecords.find((h) => h.student_id === st.id);
        const murajaah = murajaahRecords.find((m) => m.student_id === st.id);
        return {
          student_id: st.id,
          first_name: st.first_name,
          last_name: st.last_name,
          admission_number: st.admission_number,
          hifz_record_id: hifz?.id || null,
          hifz_presented: Boolean(hifz?.portion_presented),
          hifz_pages: hifz?.pages_covered || 0,
          hifz_start_surah: hifz?.presented_start_surah || null,
          hifz_start_ayah: hifz?.presented_start_ayah || null,
          hifz_end_surah: hifz?.presented_end_surah || null,
          hifz_end_ayah: hifz?.presented_end_ayah || null,
          murajaah_record_id: murajaah?.id || null,
          murajaah_passed: Boolean(murajaah?.is_passed),
          murajaah_start_surah: murajaah?.start_surah || null,
          murajaah_start_ayah: murajaah?.start_ayah || null,
          murajaah_end_surah: murajaah?.end_surah || null,
          murajaah_end_ayah: murajaah?.end_ayah || null,
          murajaah_quality: murajaah?.quality_rating || null,
          murajaah_mistakes: murajaah?.mistakes_count || 0,
          murajaah_hesitations: murajaah?.hesitations_count || 0,
        };
      });

      return NextResponse.json({ ok: true, roster: combined });
    }

    return NextResponse.json({ ok: true, roster });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || "Internal error" }, { status: 500 });
  }
}
