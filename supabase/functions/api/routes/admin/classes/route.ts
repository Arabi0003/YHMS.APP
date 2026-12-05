import { NextResponse } from "../../../shim/next-server.ts";
import { requireSuperAdmin } from "../../../lib/supabase/require-super-admin.ts";
import { logAudit } from "../../../lib/audit.ts";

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

    const schoolId = await getSchoolId(auth.admin);
    if (!schoolId) return NextResponse.json({ error: "School not found." }, { status: 404 });

    const url = new URL(request.url);
    const classId = url.searchParams.get("id");

    if (classId) {
      const { data: cls, error } = await auth.admin
        .from("classes")
        .select("*, teacher_class_assignments(teacher_id, assignment_role, status, teachers(id, first_name, last_name))")
        .eq("id", classId)
        .eq("school_id", schoolId)
        .is("archived_at", null)
        .single();

      if (error || !cls) return NextResponse.json({ error: "Class not found." }, { status: 404 });

      const { count: studentCount } = await auth.admin
        .from("student_class_enrolments")
        .select("id", { count: "exact", head: true })
        .eq("class_id", classId)
        .eq("status", "active");

      return NextResponse.json({ class: cls, studentCount: studentCount ?? 0 });
    }

    const { data, error } = await auth.admin
      .from("classes")
      .select("id, school_id, name, code, description, status, created_at, updated_at")
      .eq("school_id", schoolId)
      .is("archived_at", null)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[Classes] GET failed:", error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const classIds = (data ?? []).map((c: any) => c.id);
    const enrolmentCounts: Record<string, number> = {};
    const teacherCounts: Record<string, number> = {};

    if (classIds.length > 0) {
      const { data: enrols } = await auth.admin
        .from("student_class_enrolments")
        .select("class_id")
        .in("class_id", classIds)
        .eq("status", "active");

      for (const e of enrols ?? []) {
        enrolmentCounts[e.class_id] = (enrolmentCounts[e.class_id] ?? 0) + 1;
      }

      const { data: tca } = await auth.admin
        .from("teacher_class_assignments")
        .select("class_id")
        .in("class_id", classIds)
        .eq("status", "active");

      for (const t of tca ?? []) {
        teacherCounts[t.class_id] = (teacherCounts[t.class_id] ?? 0) + 1;
      }
    }

    return NextResponse.json({
      classes: (data ?? []).map((c: any) => ({
        ...c,
        studentCount: enrolmentCounts[c.id] ?? 0,
        teacherCount: teacherCounts[c.id] ?? 0,
      })),
    });
  } catch (e: any) {
    console.error("[Classes] GET unhandled:", e?.message);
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
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const code = typeof body.code === "string" ? body.code.trim() : null;
    const description = typeof body.description === "string" ? body.description.trim() : null;

    if (!name) return NextResponse.json({ error: "Class name is required." }, { status: 400 });

    const { data, error } = await auth.admin
      .from("classes")
      .insert({ school_id: schoolId, name, code, description, status: "active", created_by: auth.user.id })
      .select()
      .single();

    if (error) {
      console.error("[Classes] POST failed:", error.message, error.details);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logAudit({
      school_id: schoolId,
      user_id: auth.user.id,
      user_name: auth.user.email ?? "Administrator",
      module: "classes",
      action: "create",
      target_type: "class",
      target_id: data.id,
      description: `Created class "${name}" (${code || "No code"})`,
      description_ar: `\u062a\u0645 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0641\u0635\u0644 "${name}"`,
      metadata: { name, code, description },
    });

    return NextResponse.json({ class: data }, { status: 201 });
  } catch (e: any) {
    console.error("[Classes] POST unhandled:", e?.message);
    return NextResponse.json({ error: "Internal error." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const schoolId = await getSchoolId(auth.admin);

    const body = await request.json();
    const id = typeof body.id === "string" ? body.id : "";
    if (!id) return NextResponse.json({ error: "id required." }, { status: 400 });

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (typeof body.name === "string") updates.name = body.name.trim();
    if (typeof body.code === "string") updates.code = body.code.trim() || null;
    if (typeof body.description === "string") updates.description = body.description.trim() || null;
    if (typeof body.status === "string") updates.status = body.status;

    const { data, error } = await auth.admin
      .from("classes")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("[Classes] PATCH failed:", error.message);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (schoolId) {
      await logAudit({
        school_id: schoolId,
        user_id: auth.user.id,
        user_name: auth.user.email ?? "Administrator",
        module: "classes",
        action: "update",
        target_type: "class",
        target_id: id,
        description: `Updated class "${data.name || id}"`,
        description_ar: `\u062a\u0645 \u062a\u062d\u062f\u064a\u062b \u0627\u0644\u0641\u0635\u0644 "${data.name || id}"`,
        metadata: updates,
      });
    }

    return NextResponse.json({ class: data });
  } catch (e: any) {
    console.error("[Classes] PATCH unhandled:", e?.message);
    return NextResponse.json({ error: "Internal error." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const schoolId = await getSchoolId(auth.admin);

    const url = new URL(request.url);
    const id = url.searchParams.get("id") ?? "";
    if (!id) return NextResponse.json({ error: "id required." }, { status: 400 });

    const { error } = await auth.admin
      .from("classes")
      .update({ archived_at: new Date().toISOString(), status: "inactive" })
      .eq("id", id);

    if (error) {
      console.error("[Classes] DELETE failed:", error.message);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (schoolId) {
      await logAudit({
        school_id: schoolId,
        user_id: auth.user.id,
        user_name: auth.user.email ?? "Administrator",
        module: "classes",
        action: "delete",
        target_type: "class",
        target_id: id,
        description: `Archived class ID ${id}`,
        description_ar: `\u062a\u0645 \u0623\u0631\u0634\u0641\u0629 \u0627\u0644\u0641\u0635\u0644 ${id}`,
      });
    }

    return NextResponse.json({ message: "Class archived." });
  } catch (e: any) {
    console.error("[Classes] DELETE unhandled:", e?.message);
    return NextResponse.json({ error: "Internal error." }, { status: 500 });
  }
}