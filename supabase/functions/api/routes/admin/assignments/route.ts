import { NextResponse } from "../../../shim/next-server.ts";
import { requireSuperAdmin } from "../../../lib/supabase/require-super-admin.ts";
import { logAudit } from "../../../lib/audit.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getSchoolId(admin: ReturnType<typeof import("../../../lib/supabase/admin-server.ts").getSupabaseAdminClient>): Promise<string | null> {
  const { data } = await admin.from("schools").select("id").eq("code", "YHMS-001").maybeSingle();
  return data?.id ?? null;
}

// GET /api/admin/assignments?category=&status=&search=&limit=&page=
export async function GET(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;
    const schoolId = await getSchoolId(auth.admin);
    if (!schoolId) return NextResponse.json({ error: "School not found." }, { status: 404 });

    const url = new URL(request.url);
    const category = url.searchParams.get("category");
    const status = url.searchParams.get("status");
    const search = url.searchParams.get("search");
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "50", 10), 100);
    const page = Math.max(parseInt(url.searchParams.get("page") || "1", 10), 1);
    const offset = (page - 1) * limit;

    let query = auth.admin
      .from("assignments")
      .select("*, assignment_recipients(*, classes(id, name), school_groups(id, name), students(id, first_name, last_name)), assignment_submissions(id, status)", { count: "exact" })
      .eq("school_id", schoolId)
      .order("created_at", { ascending: false });

    if (category) query = query.eq("category", category);
    if (status) query = query.eq("status", status);
    if (search) query = query.ilike("title", `%${search}%`);

    query = query.range(offset, offset + limit - 1);

    const { data, count, error } = await query;
    if (error) throw error;

    return NextResponse.json({
      assignments: data ?? [],
      pagination: {
        page,
        limit,
        total: count ?? 0,
        totalPages: Math.ceil((count ?? 0) / limit),
      },
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to load assignments.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// POST /api/admin/assignments — create assignment with recipients
export async function POST(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;
    const schoolId = await getSchoolId(auth.admin);
    if (!schoolId) return NextResponse.json({ error: "School not found." }, { status: 404 });

    const body = await request.json();
    const {
      title, description, category, status,
      surah_number, surah_name_ar, surah_name_en,
      ayah_start, ayah_end, juz_number, hizb_number, rub_number, page_start, page_end,
      target_repetitions, expected_duration_minutes, due_date, grace_period_days,
      recipients
    } = body;

    if (!title || !due_date) {
      return NextResponse.json({ error: "Title and due date are required." }, { status: 400 });
    }

    const { data: assignment, error: assignErr } = await auth.admin
      .from("assignments")
      .insert({
        school_id: schoolId,
        title,
        description: description || null,
        category: category || "new_hifz",
        status: status || "published",
        surah_number: surah_number || null,
        surah_name_ar: surah_name_ar || null,
        surah_name_en: surah_name_en || null,
        ayah_start: ayah_start || null,
        ayah_end: ayah_end || null,
        juz_number: juz_number || null,
        hizb_number: hizb_number || null,
        rub_number: rub_number || null,
        page_start: page_start || null,
        page_end: page_end || null,
        target_repetitions: target_repetitions || 1,
        expected_duration_minutes: expected_duration_minutes || null,
        due_date,
        grace_period_days: grace_period_days || 0,
        created_by: auth.user.id,
      })
      .select()
      .single();

    if (assignErr) throw assignErr;

    // Insert Recipient records if provided
    if (recipients && Array.isArray(recipients) && recipients.length > 0) {
      const recipientRows = recipients.map((r: { target_type: string; target_class_id?: string; target_group_id?: string; target_student_id?: string; individual_target_notes?: string }) => ({
        school_id: schoolId,
        assignment_id: assignment.id,
        target_type: r.target_type,
        target_class_id: r.target_class_id || null,
        target_group_id: r.target_group_id || null,
        target_student_id: r.target_student_id || null,
        individual_target_notes: r.individual_target_notes || null,
      }));

      const { error: recErr } = await auth.admin
        .from("assignment_recipients")
        .insert(recipientRows);

      if (recErr) console.error("[Assignment Recipients Error]", recErr);
    }

    await logAudit({
      school_id: schoolId,
      user_id: auth.user.id,
      user_name: auth.user.email ?? "Administrator",
      module: "assignments",
      action: "create",
      target_type: "assignment",
      target_id: assignment.id,
      description: `Created assignment: ${title} (${category || "new_hifz"})`,
      description_ar: `تم إنشاء واجب جديد: ${title}`,
      metadata: { assignmentId: assignment.id, title, category },
    });

    return NextResponse.json({ assignment });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to create assignment.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// PATCH /api/admin/assignments — update assignment
export async function PATCH(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;
    const schoolId = await getSchoolId(auth.admin);

    const body = await request.json();
    const { id, title, description, category, status, due_date } = body;

    if (!id) return NextResponse.json({ error: "Assignment id is required." }, { status: 400 });

    const updates: Record<string, unknown> = {};
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (category !== undefined) updates.category = category;
    if (status !== undefined) updates.status = status;
    if (due_date !== undefined) updates.due_date = due_date;

    const { data, error } = await auth.admin
      .from("assignments")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    if (schoolId) {
      await logAudit({
        school_id: schoolId,
        user_id: auth.user.id,
        user_name: auth.user.email ?? "Administrator",
        module: "assignments",
        action: "update",
        target_type: "assignment",
        target_id: id,
        description: `Updated assignment: ${id}`,
        description_ar: `تم تحديث الواجب: ${id}`,
        metadata: updates,
      });
    }

    return NextResponse.json({ assignment: data });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to update assignment.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// DELETE /api/admin/assignments — archive or delete assignment
export async function DELETE(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;
    const schoolId = await getSchoolId(auth.admin);

    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Assignment id required." }, { status: 400 });

    const { error } = await auth.admin
      .from("assignments")
      .delete()
      .eq("id", id);

    if (error) throw error;

    if (schoolId) {
      await logAudit({
        school_id: schoolId,
        user_id: auth.user.id,
        user_name: auth.user.email ?? "Administrator",
        module: "assignments",
        action: "delete",
        target_type: "assignment",
        target_id: id,
        description: `Deleted assignment ID ${id}`,
        description_ar: `تم حذف الواجب رقم ${id}`,
        metadata: { id },
      });
    }

    return NextResponse.json({ success: true });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to delete assignment.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}