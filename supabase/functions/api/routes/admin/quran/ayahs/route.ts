import { NextRequest, NextResponse } from "../../../../shim/next-server.ts";
import { requireSchoolAccess } from "../../../../lib/auth/school-guard.ts";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireSchoolAccess(req, { write: false });
    if (!auth.ok) return auth.response;
    const { admin, school } = auth;
    const { searchParams } = new URL(req.url);
    const surahStart = Number(searchParams.get("surahStart"));
    const ayahStart = Number(searchParams.get("ayahStart"));
    const surahEnd = Number(searchParams.get("surahEnd") || surahStart);
    const ayahEnd = Number(searchParams.get("ayahEnd") || ayahStart);
    const limit = Number(searchParams.get("limit") || 100);

    if (!surahStart || !ayahStart) {
      return NextResponse.json(
        { ok: false, error: "Missing required parameters: surahStart and ayahStart" },
        { status: 400 }
      );
    }


    // 1. Get global start index
    const { data: startAyah, error: sErr } = await admin
      .from("quran_ayahs")
      .select("global_index")
      .eq("surah_number", surahStart)
      .eq("ayah_number", ayahStart)
      .single();

    if (sErr || !startAyah) {
      return NextResponse.json({ ok: false, error: "Invalid start position" }, { status: 400 });
    }

    // 2. Get global end index
    const { data: endAyah, error: eErr } = await admin
      .from("quran_ayahs")
      .select("global_index")
      .eq("surah_number", surahEnd)
      .eq("ayah_number", ayahEnd)
      .single();

    if (eErr || !endAyah) {
      return NextResponse.json({ ok: false, error: "Invalid end position" }, { status: 400 });
    }

    if (startAyah.global_index > endAyah.global_index) {
      return NextResponse.json({ ok: false, error: "Start position cannot be after end position" }, { status: 400 });
    }

    // 3. Fetch Ayahs range
    const { data: ayahs, error: fetchErr } = await admin
      .from("quran_ayahs")
      .select(`
        id,
        surah_number,
        ayah_number,
        ayah_key,
        global_index,
        text_uthmani,
        juz_number,
        hizb_number,
        rub_number,
        sajdah
      `)
      .gte("global_index", startAyah.global_index)
      .lte("global_index", endAyah.global_index)
      .order("global_index", { ascending: true })
      .limit(limit);

    if (fetchErr) {
      return NextResponse.json({ ok: false, error: fetchErr.message }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      count: ayahs.length,
      start_global: startAyah.global_index,
      end_global: endAyah.global_index,
      ayahs
    });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || "Internal server error" }, { status: 500 });
  }
}