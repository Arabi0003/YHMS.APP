"use client";

import React, { useState, useEffect } from "react";
import { Repeat, Plus, Loader2, Calendar, CheckCircle2, AlertCircle } from "lucide-react";
import { QuranSelector } from "@/components/quran/QuranSelector";
import { QuranRangeResolution } from "@/lib/quran-engine";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api-client";

interface MurajaahPlan {
  id: string;
  plan_name: string;
  target_type: string;
  start_surah: number;
  start_ayah: number;
  end_surah: number;
  end_ayah: number;
  daily_portion_pages: number;
  frequency_per_week: number;
  status: string;
  start_date: string;
  student?: { id: string; first_name: string; last_name: string };
}

interface StudentOption {
  id: string;
  first_name: string;
  last_name: string;
}

export function MurajaahPlanManager({ locale = "en" }: { locale?: string }) {
  const isAr = locale === "ar";
  const [plans, setPlans] = useState<MurajaahPlan[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [planName, setPlanName] = useState<string>("Weekly Revision");
  const [dailyPages, setDailyPortionPages] = useState<number>(1.0);
  const [frequency, setFrequency] = useState<number>(5);
  const [range, setRange] = useState<QuranRangeResolution | null>(null);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const supabase = getSupabaseBrowserClient();

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const { data: stData } = await supabase
          .from("students")
          .select("id, first_name, last_name")
          .order("first_name");

        if (stData && stData.length > 0) {
          setStudents(stData);
          setSelectedStudentId(stData[0].id);
        }

        const res = await apiFetch("/api/admin/murajaah/plans");
        if (res.ok) {
          const pData = await res.json();
          setPlans(pData);
        }
      } catch (err) {
        console.error("Error loading plans data:", err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [supabase]);

  async function handleCreatePlan(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedStudentId || !range) {
      setMessage({
        type: "error",
        text: isAr ? "يرجى اختيار طالب ونطاق مراجعة قرآني" : "Select a student and revision range",
      });
      return;
    }

    setCreating(true);
    setMessage(null);

    try {
      const res = await apiFetch("/api/admin/murajaah/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_id: selectedStudentId,
          plan_name: planName,
          target_type: "surah",
          start_surah: range.surah_start,
          start_ayah: range.ayah_start,
          end_surah: range.surah_end,
          end_ayah: range.ayah_end,
          daily_portion_pages: dailyPages,
          frequency_per_week: frequency,
          start_date: new Date().toISOString().split("T")[0],
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create plan");

      setMessage({
        type: "success",
        text: isAr ? "تم إنشاء خطة المراجعة بنجاح" : "Revision plan created successfully",
      });

      // Refresh list
      const fetchRes = await apiFetch("/api/admin/murajaah/plans");
      if (fetchRes.ok) {
        setPlans(await fetchRes.json());
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error creating plan";
      setMessage({ type: "error", text: msg });
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 border-b pb-4 mb-4">
          <Repeat className="h-6 w-6 text-indigo-600" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {isAr ? "إنشاء خطة مراجعة جديدة" : "Create New Muraja'ah Plan"}
          </h2>
        </div>

        {message && (
          <div
            className={`mb-4 flex items-center gap-2 rounded-xl p-3 text-xs font-semibold ${
              message.type === "success"
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
                : "bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        <form onSubmit={handleCreatePlan} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? "الطالب" : "Student"}
              </label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.first_name} {s.last_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? "اسم المخطط" : "Plan Name"}
              </label>
              <input
                type="text"
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? "المقدار اليومي (صفحات)" : "Daily Portion (Pages)"}
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={dailyPages}
                onChange={(e) => setDailyPortionPages(parseFloat(e.target.value) || 1.0)}
                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              {isAr ? "نطاق المراجعة المطلوب" : "Revision Range (Surah/Ayah Range)"}
            </label>
            <QuranSelector
              locale={locale}
              onChange={(res: QuranRangeResolution) => setRange(res)}
            />
          </div>

          <button
            type="submit"
            disabled={creating || !range}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-indigo-700 disabled:opacity-50"
          >
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {isAr ? "اعتماد خطة المراجعة" : "Create Revision Plan"}
          </button>
        </form>
      </div>

      {/* Plans List */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-md font-bold text-slate-900 dark:text-white mb-4">
          {isAr ? "خطط المراجعة القائمة" : "Active Revision Plans"}
        </h3>

        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
          </div>
        ) : plans.length === 0 ? (
          <p className="text-center py-8 text-xs text-slate-500">
            {isAr ? "لا توجد خطط مراجعة مسجلة حالياً." : "No revision plans found."}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {plans.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-slate-200 p-4 hover:border-indigo-300 dark:border-slate-800 dark:hover:border-indigo-800 transition"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-slate-900 dark:text-white text-sm">
                    {p.plan_name}
                  </span>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">
                    {p.status}
                  </span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
                  <p>
                    {isAr ? "الطالب: " : "Student: "}
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {p.student?.first_name} {p.student?.last_name}
                    </span>
                  </p>
                  <p>
                    {isAr ? "النطاق: سورة " : "Range: Surah "}
                    <span className="font-semibold">{p.start_surah}:{p.start_ayah}</span>
                    {isAr ? " إلى سورة " : " to Surah "}
                    <span className="font-semibold">{p.end_surah}:{p.end_ayah}</span>
                  </p>
                  <p className="flex items-center gap-1 text-slate-400">
                    <Calendar className="h-3.5 w-3.5" />
                    {isAr ? "المقدار: " : "Portion: "}{p.daily_portion_pages} {isAr ? "صفحات/يومياً" : "pages/day"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}