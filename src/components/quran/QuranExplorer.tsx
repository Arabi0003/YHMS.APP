"use client";

import React, { useState } from "react";
import { BookOpen, Sparkles, Compass, CheckCircle2, Bookmark, Info } from "lucide-react";
import { QuranSelector } from "./QuranSelector";
import { QuranRangeResolution } from "@/lib/quran-engine";

interface QuranExplorerProps {
  locale?: string;
  className?: string;
}

export function QuranExplorer({ locale = "en", className = "" }: QuranExplorerProps) {
  const isAr = locale === "ar";
  const [selectedRange, setSelectedRange] = useState<QuranRangeResolution | null>(null);

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-white/80 bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-800 p-6 text-white shadow-xl">
        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-100 backdrop-blur-md">
              <Compass className="h-3.5 w-3.5 text-blue-200" />
              <span>{isAr ? "محرّك القرآن الكريم الرقمي" : "Digital Qur'an Engine"}</span>
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {isAr ? "مستكشف القرآن الكريـم" : "Qur'an Reference Explorer"}
            </h2>
            <p className="mt-1 text-xs text-blue-100 sm:text-sm">
              {isAr
                ? "تحديد واستكشاف الآيات والسور والأجزاء والصفحات بدقة متناهية وفق مصحف المدينة النبوية"
                : "Explore Surahs, Ayahs, Juz, and Pages with 100% verified Uthmani script accuracy."}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 rounded-2xl bg-white/10 p-3 backdrop-blur-md">
            <Sparkles className="h-6 w-6 text-amber-300" />
            <div className="text-right sm:text-left">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-blue-200">
                {isAr ? "مصحف المرجعية" : "Mushaf Edition"}
              </span>
              <span className="text-xs font-bold text-white">
                {isAr ? "مصحف المدينة (604 صفحة)" : "Madinah QPC (604 Pages)"}
              </span>
            </div>
          </div>
        </div>

        {/* Decorative background shapes */}
        <div className="absolute -bottom-10 -right-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -top-10 -left-10 h-40 w-40 rounded-full bg-indigo-500/20 blur-2xl" />
      </div>

      {/* Main Selector & Preview Interface */}
      <div className="grid grid-cols-1 gap-6">
        <QuranSelector
          initialSurahStart={1}
          initialAyahStart={1}
          initialSurahEnd={1}
          initialAyahEnd={7}
          locale={locale}
          onChange={(res) => setSelectedRange(res)}
          showPreview={true}
        />
      </div>

      {/* Footer Info Box */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/40 p-4 text-xs text-slate-600">
        <Info className="h-5 w-5 shrink-0 text-blue-600 mt-0.5" />
        <p>
          {isAr
            ? "تنبيه: البيانات القرآنية الواردة في هذا المستكشف معتمدة وموثقة 100% من مجمع الملك فهد لطباعة المصحف الشريف وتنproject Tanzil.net. يُمنع تحرير النص القرآني يدوياً في النظام."
            : "Note: All Qur'anic text and structural boundaries are 100% verified against King Fahd Glorious Qur'an Printing Complex and Tanzil.net. Manual text edits are strictly restricted."}
        </p>
      </div>
    </div>
  );
}