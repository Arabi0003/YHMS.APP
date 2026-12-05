import { NextResponse } from "../../../shim/next-server.ts";
import { requireSuperAdmin } from "../../../lib/supabase/require-super-admin.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getSchoolId(admin: any): Promise<string | null> {
  const { data } = await admin.from("schools").select("id").eq("code", "YHMS-001").maybeSingle();
  return data?.id ?? null;
}

export async function GET(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const url = new URL(request.url);
    const classId = url.searchParams.get("classId");
    if (!classId) return NextResponse.json({ error: "classId required." }, { status: 400 });

    const { data, error } = await auth.admin
      .from("student_class_enrolments")
      .select("id, student_id, class_id, status, enrolled_at, ended_at, notes, students(id, first_name, last_name, admission_number, status)")
      .eq("class_id", classId)
      .order("enrolled_at", { ascending: false });

    if (error) {
      console.error("[Enrolments] GET failed:", error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ enrolments: data ?? [] });
  } catch (e: any) {
    console.error("[Enrolments] GET unhandled:", e?.message);
    return NextResponse.json({ error: "Internal error." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const schoolId = await getSchoolId(auth.admin);
    if (!schoolId) return NextResponse.json({ error: "School not found." }, { status: 404 });

    const body = await request.json();
    const studentId = typeof body.studentId === "string" ? body.studentId : "";
    const classId = typeof body.classId === "string" ? body.classId : "";

    if (!studentId || !classId) {
      return NextResponse.json({ error: "studentId and classId are required." }, { status: 400 });
    }

    const { data, error } = await auth.admin
      .from("student_class_enrolments")
      .insert({
        school_id: schoolId,
        student_id: studentId,
        class_id: classId,
        status: "active",
        enrolled_by: auth.user.id,
      })
      .select()
      .single();

    if (error) {
      console.error("[Enrolments] POST failed:", error.message, error.details);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ enrolment: data }, { status: 201 });
  } catch (e: any) {
    console.error("[Enrolments] POST unhandled:", e?.message);
    return NextResponse.json({ error: "Internal error." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const url = new URL(request.url);
    const id = url.searchParams.get("id") ?? "";
    if (!id) return NextResponse.json({ error: "id required." }, { status: 400 });

    const { error } = await auth.admin
      .from("student_class_enrolments")
      .update({ status: "withdrawn", ended_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      console.error("[Enrolments] DELETE failed:", error.message);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ message: "Student unenrolled." });
  } catch (e: any) {
    console.error("[Enrolments] DELETE unhandled:", e?.message);
    return NextResponse.json({ error: "Internal error." }, { status: 500 });
  }
}