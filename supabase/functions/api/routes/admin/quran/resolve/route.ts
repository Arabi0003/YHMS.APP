import { NextRequest, NextResponse } from "../../../../shim/next-server.ts";
import { requireSchoolAccess } from "../../../../lib/auth/school-guard.ts";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireSchoolAccess(req, { write: true });
    if (!auth.ok) return auth.response;
    const { admin, school } = auth;
    const body = await req.json();
    const {
      mode = "range", // "range" | "page" | "juz" | "hizb" | "rub"
      surahStart,
      ayahStart,
      surahEnd,
      ayahEnd,
      pageStart,
      pageEnd,
      juzNumber,
      hizbNumber,
      rubNumber,
      mushafCode = "madinah_qpc_604"
    } = body;


    // 1. PAGE SELECTION MODE
    if (mode === "page" && pageStart && pageEnd) {
      // Find min/max surah and ayah for the selected page range
      const { data: pageAyahs, error: pErr } = await admin
        .from("quran_ayah_pages")
        .select("surah_number, ayah_number, page_number")
        .gte("page_number", pageStart)
        .lte("page_number", pageEnd)
        .order("surah_number", { ascending: true })
        .order("ayah_number", { ascending: true });

      if (pErr || !pageAyahs || pageAyahs.length === 0) {
        return NextResponse.json(
          { ok: false, error: "Invalid page range or no ayahs found" },
          { status: 400 }
        );
      }

      const first = pageAyahs[0];
      const last = pageAyahs[pageAyahs.length - 1];

      const { data: resData, error: rpcErr } = await admin.rpc("yhms_quran_resolve_range", {
        p_surah_start: first.surah_number,
        p_ayah_start: first.ayah_number,
        p_surah_end: last.surah_number,
        p_ayah_end: last.ayah_number,
        p_mushaf_code: mushafCode
      });

      if (rpcErr || !resData?.[0]) {
        return NextResponse.json({ ok: false, error: rpcErr?.message || "Resolution failed" }, { status: 500 });
      }

      return NextResponse.json({ ok: true, data: resData[0] });
    }

    // 2. JUZ SELECTION MODE
    if (mode === "juz" && juzNumber) {
      const { data: juzAyahs, error: jErr } = await admin
        .from("quran_ayahs")
        .select("surah_number, ayah_number")
        .eq("juz_number", juzNumber)
        .order("global_index", { ascending: true });

      if (jErr || !juzAyahs || juzAyahs.length === 0) {
        return NextResponse.json({ ok: false, error: "Invalid Juz number" }, { status: 400 });
      }

      const first = juzAyahs[0];
      const last = juzAyahs[juzAyahs.length - 1];

      const { data: resData, error: rpcErr } = await admin.rpc("yhms_quran_resolve_range", {
        p_surah_start: first.surah_number,
        p_ayah_start: first.ayah_number,
        p_surah_end: last.surah_number,
        p_ayah_end: last.ayah_number,
        p_mushaf_code: mushafCode
      });

      if (rpcErr || !resData?.[0]) {
        return NextResponse.json({ ok: false, error: rpcErr?.message || "Resolution failed" }, { status: 500 });
      }

      return NextResponse.json({ ok: true, data: resData[0] });
    }

    // 3. HIZB SELECTION MODE
    if (mode === "hizb" && hizbNumber) {
      const { data: hizbAyahs, error: hErr } = await admin
        .from("quran_ayahs")
        .select("surah_number, ayah_number")
        .eq("hizb_number", hizbNumber)
        .order("global_index", { ascending: true });

      if (hErr || !hizbAyahs || hizbAyahs.length === 0) {
        return NextResponse.json({ ok: false, error: "Invalid Hizb number" }, { status: 400 });
      }

      const first = hizbAyahs[0];
      const last = hizbAyahs[hizbAyahs.length - 1];

      const { data: resData, error: rpcErr } = await admin.rpc("yhms_quran_resolve_range", {
        p_surah_start: first.surah_number,
        p_ayah_start: first.ayah_number,
        p_surah_end: last.surah_number,
        p_ayah_end: last.ayah_number,
        p_mushaf_code: mushafCode
      });

      if (rpcErr || !resData?.[0]) {
        return NextResponse.json({ ok: false, error: rpcErr?.message || "Resolution failed" }, { status: 500 });
      }

      return NextResponse.json({ ok: true, data: resData[0] });
    }

    // 4. RUB' SELECTION MODE
    if (mode === "rub" && rubNumber) {
      const { data: rubAyahs, error: rErr } = await admin
        .from("quran_ayahs")
        .select("surah_number, ayah_number")
        .eq("rub_number", rubNumber)
        .order("global_index", { ascending: true });

      if (rErr || !rubAyahs || rubAyahs.length === 0) {
        return NextResponse.json({ ok: false, error: "Invalid Rub' number" }, { status: 400 });
      }

      const first = rubAyahs[0];
      const last = rubAyahs[rubAyahs.length - 1];

      const { data: resData, error: rpcErr } = await admin.rpc("yhms_quran_resolve_range", {
        p_surah_start: first.surah_number,
        p_ayah_start: first.ayah_number,
        p_surah_end: last.surah_number,
        p_ayah_end: last.ayah_number,
        p_mushaf_code: mushafCode
      });

      if (rpcErr || !resData?.[0]) {
        return NextResponse.json({ ok: false, error: rpcErr?.message || "Resolution failed" }, { status: 500 });
      }

      return NextResponse.json({ ok: true, data: resData[0] });
    }

    // 5. DEFAULT RANGE MODE (SURAH & AYAH)
    if (!surahStart || !ayahStart || !surahEnd || !ayahEnd) {
      return NextResponse.json(
        { ok: false, error: "Missing required range parameters (surahStart, ayahStart, surahEnd, ayahEnd)" },
        { status: 400 }
      );
    }

    const { data: resData, error: rpcErr } = await admin.rpc("yhms_quran_resolve_range", {
      p_surah_start: Number(surahStart),
      p_ayah_start: Number(ayahStart),
      p_surah_end: Number(surahEnd),
      p_ayah_end: Number(ayahEnd),
      p_mushaf_code: mushafCode
    });

    if (rpcErr || !resData?.[0]) {
      return NextResponse.json({ ok: false, error: rpcErr?.message || "Resolution failed" }, { status: 500 });
    }

    return NextResponse.json({ ok: true, data: resData[0] });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || "Internal server error" }, { status: 500 });
  }
}