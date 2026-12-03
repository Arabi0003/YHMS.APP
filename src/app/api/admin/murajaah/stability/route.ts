import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

function getSupabase(req: NextRequest) {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll().map((c) => ({ name: c.name, value: c.value }));
        },
        setAll() {},
      },
    }
  );
}

export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabase(req);
    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get("student_id");

    if (!studentId) {
      return NextResponse.json({ error: "student_id is required" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("student_murajaah_stability")
      .select("*")
      .eq("student_id", studentId)
      .order("juz_number", { ascending: true, nullsFirst: false });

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

    const { student_id, juz_number, surah_number, stability_state, retention_score } = body;

    if (!student_id || (!juz_number && !surah_number)) {
      return NextResponse.json(
        { error: "student_id and either juz_number or surah_number are required" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("student_murajaah_stability")
      .upsert(
        {
          student_id,
          juz_number: juz_number || null,
          surah_number: surah_number || null,
          stability_state: stability_state || "stable",
          retention_score: retention_score ?? 100.0,
          last_revised_at: new Date().toISOString(),
        },
        { onConflict: "student_id,juz_number,surah_number" }
      )
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(data);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}