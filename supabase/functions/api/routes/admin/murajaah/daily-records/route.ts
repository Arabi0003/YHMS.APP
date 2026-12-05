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

    let query = supabase
      .from("murajaah_daily_records")
      .select("*, student:students(id, first_name, last_name)")
      .order("record_date", { ascending: false });

    if (studentId) {
      query = query.eq("student_id", studentId);
    }

    const { data, error } = await query.limit(50);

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
      plan_id,
      teacher_id,
      school_id,
      record_date,
      start_surah,
      start_ayah,
      end_surah,
      end_ayah,
      total_ayahs,
      mistakes_count,
      hesitations_count,
      quality_rating,
      stability_impact,
      teacher_notes,
      is_passed,
    } = body;

    if (!student_id || !start_surah || !start_ayah || !end_surah || !end_ayah) {
      return NextResponse.json(
        { error: "Missing required recitation range parameters" },
        { status: 400 }
      );
    }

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
      .from("murajaah_daily_records")
      .insert({
        student_id,
        plan_id: plan_id || null,
        teacher_id: teacher_id || null,
        school_id: effectiveSchoolId,
        record_date: record_date || new Date().toISOString().split("T")[0],
        start_surah,
        start_ayah,
        end_surah,
        end_ayah,
        total_ayahs: total_ayahs || 1,
        mistakes_count: mistakes_count || 0,
        hesitations_count: hesitations_count || 0,
        quality_rating: quality_rating || "good",
        stability_impact: stability_impact || "stable",
        teacher_notes: teacher_notes || null,
        is_passed: is_passed ?? true,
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