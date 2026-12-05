import { NextResponse } from "../../../shim/next-server.ts";
import { requireSuperAdmin } from "../../../lib/supabase/require-super-admin.ts";
import { logAudit } from "../../../lib/audit.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getSchoolId(admin: ReturnType<typeof import("../../../lib/supabase/admin-server.ts").getSupabaseAdminClient>): Promise<string | null> {
  const { data } = await admin.from("schools").select("id").eq("code", "YHMS-001").maybeSingle();
  return data?.id ?? null;
}

// GET /api/admin/attendance?classId=&date=&from=&to=&studentId=&status=
export async function GET(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;
    const schoolId = await getSchoolId(auth.admin);
    if (!schoolId) return NextResponse.json({ error: "School not found." }, { status: 404 });

    const url = new URL(request.url);
    const classId = url.searchParams.get("classId");
    const date = url.searchParams.get("date");
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const studentId = url.searchParams.get("studentId");
    const status = url.searchParams.get("status");

    let query = auth.admin
      .from("attendance_records")
      .select("*, students(id, first_name, last_name, admission_number), classes(id, name), teachers(id, first_name, last_name)")
      .eq("school_id", schoolId)
      .order("attendance_date", { ascending: false })
      .limit(500);

    if (classId) query = query.eq("class_id", classId);
    if (date) query = query.eq("attendance_date", date);
    if (from) query = query.gte("attendance_date", from);
    if (to) query = query.lte("attendance_date", to);
    if (studentId) query = query.eq("student_id", studentId);
    if (status) query = query.eq("status", status);

    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json({ records: data ?? [] });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to load attendance.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// POST /api/admin/attendance — batch upsert
export async function POST(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;
    const schoolId = await getSchoolId(auth.admin);
    if (!schoolId) return NextResponse.json({ error: "School not found." }, { status: 404 });

    const body = await request.json();
    const { classId, date, sessionPeriod, records } = body as {
      classId: string; date: string; sessionPeriod?: string;
      records: { studentId: string; status: string; notes?: string }[];
    };

    if (!classId || !date || !records?.length) {
      return NextResponse.json({ error: "classId, date, and records are required." }, { status: 400 });
    }

    const rows = records.map((r) => ({
      school_id: schoolId,
      class_id: classId,
      student_id: r.studentId,
      attendance_date: date,
      session_period: sessionPeriod || null,
      status: r.status,
      notes: r.notes || null,
      recorded_by: auth.user.id,
    }));

    const { data, error } = await auth.admin
      .from("attendance_records")
      .upsert(rows, { onConflict: "student_id,class_id,attendance_date,session_period" })
      .select("id");

    if (error) throw error;

    await logAudit({
      school_id: schoolId,
      user_id: auth.user.id,
      user_name: auth.user.email ?? "Administrator",
      module: "attendance",
      action: "create",
      target_type: "class_attendance",
      target_id: classId,
      description: `Recorded ${data?.length ?? 0} attendance records for class ID ${classId} on ${date}`,
      description_ar: `\u062a\u0645 \u062a\u0633\u062c\u064a\u0644 \u062d\u0636\u0648\u0631 ${data?.length ?? 0} \u0637\u0627\u0644\u0628 \u0644\u0644\u0641\u0635\u0644 \u0628\u062a\u0627\u0631\u064a\u062e ${date}`,
      metadata: { classId, date, count: data?.length ?? 0 },
    });

    return NextResponse.json({ saved: data?.length ?? 0 });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to save attendance.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// PATCH /api/admin/attendance — update single record
export async function PATCH(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;
    const schoolId = await getSchoolId(auth.admin);

    const body = await request.json();
    const { id, status, notes } = body as { id: string; status?: string; notes?: string };
    if (!id) return NextResponse.json({ error: "Record id required." }, { status: 400 });

    const updates: Record<string, unknown> = {};
    if (status) updates.status = status;
    if (notes !== undefined) updates.notes = notes;

    const { data, error } = await auth.admin
      .from("attendance_records")
      .update(updates)
      .eq("id", id)
      .select("id")
      .single();

    if (error) throw error;

    if (schoolId) {
      await logAudit({
        school_id: schoolId,
        user_id: auth.user.id,
        user_name: auth.user.email ?? "Administrator",
        module: "attendance",
        action: "update",
        target_type: "attendance_record",
        target_id: id,
        description: `Updated attendance record ${id} to ${status || "modified"}`,
        description_ar: `\u062a\u0645 \u062a\u062d\u062f\u064a\u062b \u0633\u062c\u0644 \u0627\u0644\u062d\u0636\u0648\u0631 ${id}`,
        metadata: updates,
      });
    }

    return NextResponse.json({ updated: data?.id });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to update record.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}