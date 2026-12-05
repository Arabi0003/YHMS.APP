"use client";

import React, { useState } from "react";
import { Repeat, Save, Loader2, AlertCircle, CheckCircle } from "lucide-react";
import { QuranSelector } from "@/components/quran/QuranSelector";
import { QuranTextPreview } from "@/components/quran/QuranTextPreview";
import { QuranRangeResolution } from "@/lib/quran-engine";
import { apiFetch } from "@/lib/api-client";

interface MurajaahDailyEntryProps {
  studentId: string;
  studentName?: string;
  locale?: string;
  onSuccess?: () => void;
}

export function MurajaahDailyEntry({
  studentId,
  studentName = "",
  locale = "en",
  onSuccess,
}: MurajaahDailyEntryProps) {
  const isAr = locale === "ar";
  const [range, setRange] = useState<QuranRangeResolution | null>(null);
  const [mistakes, setMistakes] = useState<number>(0);
  const [hesitations, setHesitations] = useState<number>(0);
  const [quality, setQuality] = useState<string>("good");
  const [stabilityImpact, setStabilityImpact] = useState<string>("stable");
  const [notes, setNotes] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!range) {
      setMessage({
        type: "error",
        text: isAr ? "يرجى تحديد نطاق المراجعة القرآني" : "Please select a Quran revision range",
      });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const res = await apiFetch("/api/admin/murajaah/daily-records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_id: studentId,
          record_date: new Date().toISOString().split("T")[0],
          start_surah: range.surah_start,
          start_ayah: range.ayah_start,
          end_surah: range.surah_end,
          end_ayah: range.ayah_end,
          total_ayahs: range.total_ayahs,
          mistakes_count: mistakes,
          hesitations_count: hesitations,
          quality_rating: quality,
          stability_impact: stabilityImpact,
          teacher_notes: notes,
          is_passed: mistakes <= 3,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to log daily Muraja'ah");

      setMessage({
        type: "success",
        text: isAr
          ? "تم توثيق جلسة المراجعة اليومية بنجاح وتسجيل مستوى الثبات."
          : "Daily Muraja'ah recitation logged and stability recorded successfully.",
      });

      setMistakes(0);
      setHesitations(0);
      setNotes("");
      if (onSuccess) onSuccess();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error logging record";
      setMessage({ type: "error", text: msg });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-2 border-b pb-4">
        <Repeat className="h-6 w-6 text-indigo-600" />
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {isAr ? "تسجيل المراجعة اليومية (المراجعة)" : "Log Daily Muraja'ah Recitation"}
          </h2>
          {studentName && (
            <p className="text-xs text-slate-500">
              {isAr ? `الطالب: ${studentName}` : `Student: ${studentName}`}
            </p>
          )}
        </div>
      </div>

      {message && (
        <div
          className={`flex items-center gap-2 rounded-xl p-4 text-xs font-semibold ${
            message.type === "success"
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
              : "bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300"
          }`}
        >
          {message.type === "success" ? (
            <CheckCircle className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
            {isAr ? "تحديد المقطع المراجع" : "Select Revised Quran Range"}
          </label>
          <QuranSelector
            locale={locale}
            onChange={(res: QuranRangeResolution) => setRange(res)}
          />
        </div>

        {range && (
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 dark:border-indigo-900/40 dark:bg-indigo-950/20">
            <h4 className="text-xs font-bold text-indigo-800 dark:text-indigo-300 mb-2">
              {isAr ? "معاينة المقطع المراجع" : "Revised Quran Text Preview"}
            </h4>
            <QuranTextPreview
              surahStart={range.surah_start}
              ayahStart={range.ayah_start}
              surahEnd={range.surah_end}
              ayahEnd={range.ayah_end}
              locale={locale}
            />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {isAr ? "تقييم الجودة" : "Quality Rating"}
            </label>
            <select
              value={quality}
              onChange={(e) => setQuality(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="excellent">{isAr ? "ممتاز (Excellent)" : "Excellent"}</option>
              <option value="good">{isAr ? "جيد جداً (Good)" : "Good"}</option>
              <option value="acceptable">{isAr ? "مقبول (Acceptable)" : "Acceptable"}</option>
              <option value="needs_work">{isAr ? "يحتاج تحسين (Needs Work)" : "Needs Work"}</option>
              <option value="poor">{isAr ? "ضعيف (Poor)" : "Poor"}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {isAr ? "مستوى الثبات المقدر" : "Stability State Impact"}
            </label>
            <select
              value={stabilityImpact}
              onChange={(e) => setStabilityImpact(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="strong">{isAr ? "قوي جداً (Strong)" : "Strong"}</option>
              <option value="stable">{isAr ? "ثابت (Stable)" : "Stable"}</option>
              <option value="shaky">{isAr ? "مهزوز / متذبذب (Shaky)" : "Shaky"}</option>
              <option value="critical">{isAr ? "ضعيف حرج (Critical)" : "Critical"}</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {isAr ? "الأخطاء الجلية" : "Mistakes Count"}
            </label>
            <input
              type="number"
              min={0}
              value={mistakes}
              onChange={(e) => setMistakes(parseInt(e.target.value) || 0)}
              className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {isAr ? "التوقفات والتأتأة" : "Hesitations Count"}
            </label>
            <input
              type="number"
              min={0}
              value={hesitations}
              onChange={(e) => setHesitations(parseInt(e.target.value) || 0)}
              className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            {isAr ? "ملاحظات المحفظ" : "Teacher Notes"}
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <button
          type="submit"
          disabled={loading || !range}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 font-semibold text-white shadow-md hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
          {isAr ? "حفظ توثيق المراجعة" : "Save Revision Record"}
        </button>
      </form>
    </div>
  );
}