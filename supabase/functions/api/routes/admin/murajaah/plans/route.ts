import { NextRequest, NextResponse } from "../../../../shim/next-server.ts";
import { createClient } from "@supabase/supabase-js";

function getSupabase(req: NextRequest) {
  // Runs as the signed-in user (bearer token) so Row Level Security still applies.
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { headers: { Authorization: req.headers.get("authorization") ?? "" } },
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    },
  );
}

export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabase(req);
    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get("student_id");
    const status = searchParams.get("status") || "active";

    let query = supabase
      .from("murajaah_plans")
      .select("*, student:students(id, first_name, last_name, admission_number)");

    if (studentId) {
      query = query.eq("student_id", studentId);
    }
    if (status && status !== "all") {
      query = query.eq("status", status);
    }

    const { data, error } = await query.order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(data);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = getSupabase(req);
    const body = await req.json();

    const {
      student_id,
      school_id,
      assigned_by_teacher_id,
      plan_name,
      target_type,
      start_surah,
      start_ayah,
      end_surah,
      end_ayah,
      daily_portion_pages,
      frequency_per_week,
      start_date,
      end_date,
      notes,
    } = body;

    if (!student_id || !start_surah || !start_ayah || !end_surah || !end_ayah) {
      return NextResponse.json(
        { error: "Missing required fields: student_id, start_surah, start_ayah, end_surah, end_ayah" },
        { status: 400 }
      );
    }

    // Resolve school_id if omitted
    let effectiveSchoolId = school_id;
    if (!effectiveSchoolId) {
      const { data: student } = await supabase
        .from("students")
        .select("school_id")
        .eq("id", student_id)
        .single();
      effectiveSchoolId = student?.school_id;
    }

    const { data, error } = await supabase
      .from("murajaah_plans")
      .insert({
        student_id,
        school_id: effectiveSchoolId,
        assigned_by_teacher_id: assigned_by_teacher_id || null,
        plan_name: plan_name || "Daily Revision Plan",
        target_type: target_type || "surah",
        start_surah,
        start_ayah,
        end_surah,
        end_ayah,
        daily_portion_pages: daily_portion_pages || 1.0,
        frequency_per_week: frequency_per_week || 5,
        start_date: start_date || new Date().toISOString().split("T")[0],
        end_date: end_date || null,
        notes: notes || null,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(data, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}