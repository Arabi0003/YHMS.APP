"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  BookOpen,
  Search,
  Layers,
  FileText,
  Bookmark,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles
} from "lucide-react";
import {
  CANONICAL_SURAHS,
  getSurahMeta,
  formatQuranReference,
  toArabicNumerals,
  parseQuranQuery,
  QuranRangeResolution
} from "@/lib/quran-engine";
import { apiFetch } from "@/lib/api-client";

export type SelectionMode = "range" | "page" | "division" | "search";
export type DivisionType = "juz" | "hizb" | "rub";

export interface QuranSelectorProps {
  initialSurahStart?: number;
  initialAyahStart?: number;
  initialSurahEnd?: number;
  initialAyahEnd?: number;
  initialMushafCode?: string;
  locale?: string;
  onChange?: (resolution: QuranRangeResolution) => void;
  showPreview?: boolean;
  className?: string;
}

export function QuranSelector({
  initialSurahStart = 1,
  initialAyahStart = 1,
  initialSurahEnd = 1,
  initialAyahEnd = 7,
  initialMushafCode = "qpc_v1",
  locale = "en",
  onChange,
  showPreview = true,
  className = ""
}: QuranSelectorProps) {
  const isAr = locale === "ar";

  const [mode, setMode] = useState<SelectionMode>("range");

  // Mode 1: Range controls
  const [surahStart, setSurahStart] = useState<number>(initialSurahStart);
  const [ayahStart, setAyahStart] = useState<number>(initialAyahStart);
  const [surahEnd, setSurahEnd] = useState<number>(initialSurahEnd);
  const [ayahEnd, setAyahEnd] = useState<number>(initialAyahEnd);

  // Mode 2: Page controls
  const [pageStart, setPageStart] = useState<number>(1);
  const [pageEnd, setPageEnd] = useState<number>(1);

  // Mode 3: Division controls
  const [divisionType, setDivisionType] = useState<DivisionType>("juz");
  const [divisionValue, setDivisionValue] = useState<number>(1);

  // Mode 4: Search
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Resolution state
  const [resolution, setResolution] = useState<QuranRangeResolution | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Use ref for onChange to decouple it from useEffect re-triggers
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Surah metadata helpers
  const startSurahMeta = getSurahMeta(surahStart);
  const endSurahMeta = getSurahMeta(surahEnd);

  // Resolve range via server API
  const resolveSelection = useCallback(
    async (payload: Record<string, any>) => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch("/api/admin/quran/resolve", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, mushafCode: initialMushafCode })
        });
        const json = await res.json();

        if (!res.ok || !json.ok) {
          setError(json.error || "Resolution error");
          setResolution(null);
        } else {
          const resData: QuranRangeResolution = json.data;
          setResolution(resData);
          if (onChangeRef.current) {
            onChangeRef.current(resData);
          }

          // Sync range fields if resolved from page/division/search
          if (resData.is_valid && payload.mode !== "range") {
            if (resData.surah_start !== undefined) setSurahStart(resData.surah_start);
            if (resData.ayah_start !== undefined) setAyahStart(resData.ayah_start);
            if (resData.surah_end !== undefined) setSurahEnd(resData.surah_end);
            if (resData.ayah_end !== undefined) setAyahEnd(resData.ayah_end);
          }
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Resolution network error";
        setError(msg);
        setResolution(null);
      } finally {
        setLoading(false);
      }
    },
    [initialMushafCode]
  );

  // Auto-trigger resolution on state change
  useEffect(() => {
    if (mode === "range") {
      resolveSelection({
        mode: "range",
        surahStart,
        ayahStart,
        surahEnd,
        ayahEnd
      });
    }
  }, [mode, surahStart, ayahStart, surahEnd, ayahEnd, resolveSelection]);

  useEffect(() => {
    if (mode === "page") {
      resolveSelection({
        mode: "page",
        pageStart,
        pageEnd
      });
    }
  }, [mode, pageStart, pageEnd, resolveSelection]);

  useEffect(() => {
    if (mode === "division") {
      resolveSelection({
        mode: divisionType,
        [`${divisionType}Number`]: divisionValue
      });
    }
  }, [mode, divisionType, divisionValue, resolveSelection]);

  // Handle Surah Start change
  const handleSurahStartChange = (sNum: number) => {
    setSurahStart(sNum);
    setAyahStart(1);
    if (sNum > surahEnd) {
      setSurahEnd(sNum);
      const meta = getSurahMeta(sNum);
      setAyahEnd(meta ? meta.verses : 1);
    }
  };

  // Handle Surah End change
  const handleSurahEndChange = (sNum: number) => {
    setSurahEnd(sNum);
    const meta = getSurahMeta(sNum);
    const maxVerses = meta ? meta.verses : 1;
    if (sNum === surahStart && ayahEnd < ayahStart) {
      setAyahEnd(maxVerses);
    }
  };

  // Quick lookup search handler
  const handleSearch = () => {
    if (!searchQuery.trim()) return;
    const parsed = parseQuranQuery(searchQuery);
    if (parsed) {
      setMode("range");
      if (parsed.surahStart !== undefined) setSurahStart(parsed.surahStart);
      if (parsed.ayahStart !== undefined) setAyahStart(parsed.ayahStart);
      if (parsed.surahEnd !== undefined) setSurahEnd(parsed.surahEnd);
      if (parsed.ayahEnd !== undefined) setAyahEnd(parsed.ayahEnd);
    } else {
      setError(isAr ? "تعذر فهم نتيجة البحث" : "Could not parse query reference");
    }
  };

  return (
    <div className={`space-y-4 rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/90 ${className}`}>
      {/* Selector Mode Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setMode("range")}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            mode === "range"
              ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <BookOpen className="h-3.5 w-3.5 text-emerald-600" />
          {isAr ? "السورة والأية" : "Surah / Ayah"}
        </button>

        <button
          type="button"
          onClick={() => setMode("page")}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            mode === "page"
              ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <FileText className="h-3.5 w-3.5 text-blue-600" />
          {isAr ? "الصفحات (1-604)" : "Page (1-604)"}
        </button>

        <button
          type="button"
          onClick={() => setMode("division")}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            mode === "division"
              ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <Layers className="h-3.5 w-3.5 text-violet-600" />
          {isAr ? "الأجزاء والأحزاب" : "Juz / Hizb / Rub'"}
        </button>

        <button
          type="button"
          onClick={() => setMode("search")}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            mode === "search"
              ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <Search className="h-3.5 w-3.5 text-amber-600" />
          {isAr ? "بحث سريع" : "Quick Lookup"}
        </button>
      </div>

      {/* Mode 1: Surah / Ayah Range */}
      {mode === "range" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Start Point */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              {isAr ? "من (بداية المقطع):" : "From (Start):"}
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-slate-500">{isAr ? "السورة" : "Surah"}</label>
                <select
                  value={surahStart}
                  onChange={(e) => handleSurahStartChange(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {CANONICAL_SURAHS.map((s) => (
                    <option key={s.number} value={s.number}>
                      {s.number}. {isAr ? s.name_ar : s.name_en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-500">{isAr ? "الآية" : "Ayah"}</label>
                <select
                  value={ayahStart}
                  onChange={(e) => setAyahStart(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {Array.from({ length: startSurahMeta?.verses || 1 }, (_, i) => i + 1).map((aNum) => (
                    <option key={aNum} value={aNum}>
                      {isAr ? `آية ${aNum}` : `Ayah ${aNum}`}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* End Point */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              {isAr ? "إلى (نهاية المقطع):" : "To (End):"}
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-slate-500">{isAr ? "السورة" : "Surah"}</label>
                <select
                  value={surahEnd}
                  onChange={(e) => handleSurahEndChange(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {CANONICAL_SURAHS.filter((s) => s.number >= surahStart).map((s) => (
                    <option key={s.number} value={s.number}>
                      {s.number}. {isAr ? s.name_ar : s.name_en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-500">{isAr ? "الآية" : "Ayah"}</label>
                <select
                  value={ayahEnd}
                  onChange={(e) => setAyahEnd(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {Array.from({ length: endSurahMeta?.verses || 1 }, (_, i) => i + 1)
                    .filter((aNum) => (surahStart === surahEnd ? aNum >= ayahStart : true))
                    .map((aNum) => (
                      <option key={aNum} value={aNum}>
                        {isAr ? `آية ${aNum}` : `Ayah ${aNum}`}
                      </option>
                    ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mode 2: Page Selector */}
      {mode === "page" && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? "من صفحة" : "Start Page (1-604)"}
            </label>
            <input
              type="number"
              min={1}
              max={604}
              value={pageStart}
              onChange={(e) => {
                const val = Math.max(1, Math.min(604, Number(e.target.value) || 1));
                setPageStart(val);
                if (val > pageEnd) setPageEnd(val);
              }}
              className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? "إلى صفحة" : "End Page (1-604)"}
            </label>
            <input
              type="number"
              min={pageStart}
              max={604}
              value={pageEnd}
              onChange={(e) => {
                const val = Math.max(pageStart, Math.min(604, Number(e.target.value) || pageStart));
                setPageEnd(val);
              }}
              className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>
      )}

      {/* Mode 3: Division Selector */}
      {mode === "division" && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? "نوع التقسيم" : "Division Type"}
            </label>
            <select
              value={divisionType}
              onChange={(e) => {
                setDivisionType(e.target.value as DivisionType);
                setDivisionValue(1);
              }}
              className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="juz">{isAr ? "جزء (1 - 30)" : "Juz (1 - 30)"}</option>
              <option value="hizb">{isAr ? "حزب (1 - 60)" : "Hizb (1 - 60)"}</option>
              <option value="rub">{isAr ? "ربع (1 - 240)" : "Rub' (1 - 240)"}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? "الرقم" : "Number"}
            </label>
            <input
              type="number"
              min={1}
              max={divisionType === "juz" ? 30 : divisionType === "hizb" ? 60 : 240}
              value={divisionValue}
              onChange={(e) => {
                const max = divisionType === "juz" ? 30 : divisionType === "hizb" ? 60 : 240;
                setDivisionValue(Math.max(1, Math.min(max, Number(e.target.value) || 1)));
              }}
              className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>
      )}

      {/* Mode 4: Quick Lookup */}
      {mode === "search" && (
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder={isAr ? "مثال: 2:255 أو البقرة 255 أو ص 50" : "e.g., 2:255 or Yasin 1-12 or p.50"}
            className="flex-1 rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="button"
            onClick={handleSearch}
            className="rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-amber-700"
          >
            {isAr ? "تحليل" : "Lookup"}
          </button>
        </div>
      )}

      {/* Resolution Output / Summary */}
      <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
        {loading ? (
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
            <span>{isAr ? "جاري المطابقة بالرسم العثماني..." : "Resolving canonical range..."}</span>
          </div>
        ) : error ? (
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-600">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : resolution ? (
          <div className="flex flex-col gap-1 text-xs">
            <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white">
              <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                {formatQuranReference(resolution.surah_start, resolution.ayah_start, resolution.surah_end, resolution.ayah_end, (locale === "ar" ? "ar" : "en"))}
              </span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                {resolution.total_ayahs} {isAr ? "آية" : "Ayahs"}
              </span>
            </div>

            <div className="flex flex-wrap gap-3 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              <span>
                {isAr ? "الصفحات:" : "Pages:"}{" "}
                <strong className="text-slate-700 dark:text-slate-200">
                  {resolution.page_start === resolution.page_end
                    ? resolution.page_start
                    : `${resolution.page_start} - ${resolution.page_end}`}
                </strong>
              </span>
              <span>
                {isAr ? "الأجزاء:" : "Juz:"}{" "}
                <strong className="text-slate-700 dark:text-slate-200">
                  {resolution.juz_start === resolution.juz_end
                    ? resolution.juz_start
                    : `${resolution.juz_start} - ${resolution.juz_end}`}
                </strong>
              </span>
              <span>
                {isAr ? "الأحزاب:" : "Hizb:"}{" "}
                <strong className="text-slate-700 dark:text-slate-200">
                  {resolution.hizb_start === resolution.hizb_end
                    ? resolution.hizb_start
                    : `${resolution.hizb_start} - ${resolution.hizb_end}`}
                </strong>
              </span>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}