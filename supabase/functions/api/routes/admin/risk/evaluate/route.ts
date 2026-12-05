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



    if (!(await allInSchool(admin, "students", [studentId], school.id)) ||
        !(await allInSchool(admin, "classes", [classId], school.id))) {
      return forbiddenRef();
    }

    if (studentId) {
      // Run on-demand evaluation
      const { data: evalResult, error: evalErr } = await admin.rpc("yhms_evaluate_student_risk", {
        p_student_id: studentId,
      });

      if (evalErr) {
        return NextResponse.json({ ok: false, error: evalErr.message }, { status: 500 });
      }

      return NextResponse.json({ ok: true, evaluation: evalResult });
    }

    let query = admin
      .from("student_risk_assessments")
      .select("*, student:students(id, first_name, last_name, admission_number)")
      .eq("school_id", school.id)
      .order("last_evaluated_at", { ascending: false });

    if (classId) {
      const { data: enrolments } = await admin
        .from("student_class_enrolments")
        .select("student_id")
        .eq("class_id", classId)
        .eq("status", "active");

      const studentIds = (enrolments || []).map((e: any) => e.student_id);
      query = query.in("student_id", studentIds);
    }

    const { data: assessments, error } = await query;

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, assessments });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || "Internal server error" }, { status: 500 });
  }
}
