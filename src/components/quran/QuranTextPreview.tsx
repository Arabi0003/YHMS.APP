"use client";

import React, { useEffect, useState } from "react";
import { BookOpen, Loader2, AlertCircle } from "lucide-react";
import { formatQuranReference, toArabicNumerals } from "@/lib/quran-engine";
import { apiFetch } from "@/lib/api-client";

interface QuranAyahItem {
  id: string;
  surah_number: number;
  ayah_number: number;
  ayah_key: string;
  global_index: number;
  text_uthmani: string;
  juz_number: number;
  hizb_number: number;
  rub_number: number;
  sajdah: boolean;
}

interface QuranTextPreviewProps {
  surahStart?: number;
  ayahStart?: number;
  surahEnd?: number;
  ayahEnd?: number;
  locale?: string;
  maxAyahs?: number;
  showTitle?: boolean;
  className?: string;
}

export function QuranTextPreview({
  surahStart,
  ayahStart,
  surahEnd,
  ayahEnd,
  locale = "en",
  maxAyahs = 100,
  showTitle = true,
  className = ""
}: QuranTextPreviewProps) {
  const [ayahs, setAyahs] = useState<QuranAyahItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const isAr = locale === "ar";

  useEffect(() => {
    if (!surahStart || !ayahStart) {
      setAyahs([]);
      setError(null);
      return;
    }

    const fetchAyahs = async () => {
      setLoading(true);
      setError(null);
      try {
        const sEnd = surahEnd || surahStart;
        const aEnd = ayahEnd || ayahStart;
        const res = await apiFetch(
          `/api/admin/quran/ayahs?surahStart=${surahStart}&ayahStart=${ayahStart}&surahEnd=${sEnd}&ayahEnd=${aEnd}&limit=${maxAyahs}`
        );
        const json = await res.json();

        if (!res.ok || !json.ok) {
          setError(json.error || "Failed to load Qur'an text");
          setAyahs([]);
        } else {
          setAyahs(json.ayahs || []);
        }
      } catch (err: any) {
        setError(err.message || "Network error loading Qur'an text");
        setAyahs([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAyahs();
  }, [surahStart, ayahStart, surahEnd, ayahEnd, maxAyahs]);

  if (!surahStart || !ayahStart) {
    return (
      <div className={`rounded-2xl border border-white/80 bg-white/70 p-6 text-center backdrop-blur-xl ${className}`}>
        <BookOpen className="mx-auto h-8 w-8 text-slate-400" />
        <p className="mt-2 text-sm text-slate-500">
          {isAr ? "اختر النطاق القرآني لعرض النص الكريم" : "Select a Qur'anic range to preview Uthmani text"}
        </p>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden rounded-2xl border border-white/80 bg-white/80 shadow-sm backdrop-blur-xl ${className}`}>
      {showTitle && (
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-4 py-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-blue-600" />
            <span className="text-xs font-semibold text-slate-800">
              {formatQuranReference(surahStart, ayahStart, surahEnd, ayahEnd, isAr ? "ar" : "en")}
            </span>
          </div>
          {ayahs.length > 0 && (
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-medium text-blue-700">
              {isAr ? `${toArabicNumerals(ayahs.length)} آيات` : `${ayahs.length} Ayahs`}
            </span>
          )}
        </div>
      )}

      <div className="p-5">
        {loading && (
          <div className="flex items-center justify-center py-8 text-blue-600">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="ms-2 text-xs font-medium text-slate-600">
              {isAr ? "جاري تحميل النص القرآني..." : "Loading Qur'anic text..."}
            </span>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && ayahs.length > 0 && (
          <div
            dir="rtl"
            className="text-right font-serif text-xl leading-[2.6] text-slate-900 sm:text-2xl sm:leading-[2.8]"
            style={{ fontFamily: "'Amiri', 'Traditional Arabic', 'Scheherazade New', serif" }}
          >
            {ayahs.map((ayah) => (
              <span key={ayah.id} className="inline">
                <span>{ayah.text_uthmani}</span>{" "}
                <span className="inline-flex items-center justify-center px-1 text-blue-700 font-sans text-base font-bold">
                  ﴿{toArabicNumerals(ayah.ayah_number)}﴾
                </span>{" "}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}