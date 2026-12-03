import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin-server";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get("studentId");

    if (!studentId) {
      return NextResponse.json({ ok: false, error: "studentId is required" }, { status: 400 });
    }

    const admin = getSupabaseAdminClient();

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

    // Compute total verified ayahs and pages
    const totalAyahsVerified = progress.reduce((acc, p) => acc + (p.total_ayahs || 0), 0);

    return NextResponse.json({
      ok: true,
      count: progress.length,
      totalAyahsVerified,
      progress
    });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || "Internal server error" }, { status: 500 });
  }
}