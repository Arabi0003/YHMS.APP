import { NextRequest, NextResponse } from "../../../../shim/next-server.ts";
import { requireSchoolAccess, allInSchool, forbiddenRef, isUuid } from "../../../../lib/auth/school-guard.ts";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireSchoolAccess(req, { write: false });
    if (!auth.ok) return auth.response;
    const { admin, school } = auth;

    const studentId = new URL(req.url).searchParams.get("studentId");
    if (!studentId || !isUuid(studentId)) {
      return NextResponse.json({ ok: false, error: "A valid studentId is required" }, { status: 400 });
    }
    if (!(await allInSchool(admin, "students", [studentId], school.id))) return forbiddenRef();

    const { data: progress, error } = await admin
      .from("student_hifz_progress")
      .select(`
        *,
        verified_by:teachers(id, first_name, last_name)
      `)
      .eq("student_id", studentId)
      .eq("status", "active")
      .order("verified_at", { ascending: false });

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    const rows = progress ?? [];
    const totalAyahsVerified = rows.reduce((acc: number, p: { total_ayahs?: number }) => acc + (p.total_ayahs || 0), 0);

    return NextResponse.json({ ok: true, count: rows.length, totalAyahsVerified, progress: rows });
  } catch (err: unknown) {
    return NextResponse.json({ ok: false, error: err instanceof Error ? err.message : "Internal server error" }, { status: 500 });
  }
}
