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
    const groupId = searchParams.get("groupId");
    const status = searchParams.get("status") || "active";



    let query = admin
      .from("hifz_targets")
      .select(`
        *,
        student:students(id, first_name, last_name, admission_number),
        teacher:teachers(id, first_name, last_name, staff_number)
      `)
      .eq("school_id", school.id)
      .is("archived_at", null)
      .order("created_at", { ascending: false });

    if (studentId) query = query.eq("student_id", studentId);
    if (classId) query = query.eq("class_id", classId);
    if (groupId) query = query.eq("group_id", groupId);
    if (status && status !== "all") query = query.eq("status", status);

    const { data: targets, error } = await query;

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, targets });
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
      studentIds, // Array of student UUIDs or single ID
      teacherId,
      classId,
      groupId,
      surahStart,
      ayahStart,
      surahEnd,
      ayahEnd,
      targetMode = "fixed_range",
      dailyAyahQuantity,
      dailyPageQuantity,
      quantityLabel,
      frequency = "daily",
      startDate,
      dueDate,
      notes
    } = body;



    const sIds: string[] = Array.isArray(studentIds) ? studentIds : studentIds ? [studentIds] : [];
    if (sIds.length === 0) {
      return NextResponse.json({ ok: false, error: "At least one student must be assigned" }, { status: 400 });
    }

    const refsOk =
      (await allInSchool(admin, "students", sIds, school.id)) &&
      (await allInSchool(admin, "teachers", [teacherId], school.id)) &&
      (await allInSchool(admin, "classes", [classId], school.id));
    if (!refsOk) return forbiddenRef();
    if (groupId) {
      const { data: grp } = await admin.from("school_groups").select("id").eq("id", groupId).eq("school_id", school.id).maybeSingle();
      if (!grp) return forbiddenRef();
    }

    // 1. Resolve Qur'anic range using yhms_quran_resolve_range
    const { data: rangeRes, error: rpcErr } = await admin.rpc("yhms_quran_resolve_range", {
      p_surah_start: Number(surahStart),
      p_ayah_start: Number(ayahStart),
      p_surah_end: Number(surahEnd),
      p_ayah_end: Number(ayahEnd),
      p_mushaf_code: "madinah_qpc_604"
    });

    if (rpcErr || !rangeRes?.[0] || !rangeRes[0].is_valid) {
      return NextResponse.json(
        { ok: false, error: rangeRes?.[0]?.error_message || rpcErr?.message || "Invalid Qur'anic range" },
        { status: 400 }
      );
    }

    const range = rangeRes[0];

    // 2. Prepare target records for each student
    const recordsToInsert = sIds.map((sId) => ({
      school_id: school.id,
      student_id: sId,
      teacher_id: teacherId || null,
      class_id: classId || null,
      group_id: groupId || null,
      start_surah: range.surah_start,
      start_ayah: range.ayah_start,
      end_surah: range.surah_end,
      end_ayah: range.ayah_end,
      page_start: range.page_start,
      page_end: range.page_end,
      juz_start: range.juz_start,
      juz_end: range.juz_end,
      total_ayahs: range.total_ayahs,
      target_mode: targetMode,
      daily_ayah_quantity: dailyAyahQuantity || null,
      daily_page_quantity: dailyPageQuantity || null,
      quantity_label: quantityLabel || null,
      frequency: frequency,
      start_date: startDate || new Date().toISOString().split("T")[0],
      due_date: dueDate,
      notes: notes || null,
      status: "active"
    }));

    const { data: created, error: insertErr } = await admin
      .from("hifz_targets")
      .insert(recordsToInsert)
      .select();

    if (insertErr) {
      return NextResponse.json({ ok: false, error: insertErr.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, count: created.length, targets: created });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || "Internal server error" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const auth = await requireSchoolAccess(req, { write: true });
    if (!auth.ok) return auth.response;
    const { admin, school } = auth;
    const body = await req.json();
    const { id, reason, ...rawUpdates } = body;
    // Never allow ownership/identity fields to be rewritten through this endpoint.
    const {
      school_id: _s, student_id: _st, id: _i, created_at: _c, created_by: _cb,
      ...updates
    } = rawUpdates as Record<string, unknown>;
    void _s; void _st; void _i; void _c; void _cb;

    if (!id || !reason) {
      return NextResponse.json({ ok: false, error: "Target ID and adjustment reason are required" }, { status: 400 });
    }


    // 1. Get previous snapshot
    const { data: previous, error: fetchErr } = await admin
      .from("hifz_targets")
      .select("*")
      .eq("id", id)
      .eq("school_id", school.id)
      .single();

    if (fetchErr || !previous) {
      return NextResponse.json({ ok: false, error: "Target not found" }, { status: 404 });
    }

    // 2. Perform update
    const { data: updated, error: updateErr } = await admin
      .from("hifz_targets")
      .update(updates)
      .eq("id", id)
      .eq("school_id", school.id)
      .select()
      .single();

    if (updateErr) {
      return NextResponse.json({ ok: false, error: updateErr.message }, { status: 500 });
    }

    // 3. Write immutable adjustment record
    await admin.from("hifz_target_adjustments").insert({
      school_id: previous.school_id,
      target_id: id,
      previous_snapshot: previous,
      new_snapshot: updated,
      reason: reason
    });

    return NextResponse.json({ ok: true, target: updated });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || "Internal server error" }, { status: 500 });
  }
}