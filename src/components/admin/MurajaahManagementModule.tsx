"use client";

import React, { useState, useEffect } from "react";
import { Repeat, PlusCircle, History, ShieldCheck } from "lucide-react";
import { MurajaahPlanManager } from "@/components/murajaah/MurajaahPlanManager";
import { MurajaahDailyEntry } from "@/components/murajaah/MurajaahDailyEntry";
import { MurajaahStabilityGrid } from "@/components/murajaah/MurajaahStabilityGrid";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface Student {
  id: string;
  first_name: string;
  last_name: string;
}

export default function MurajaahManagementModule({ locale = "en" }: { locale?: string }) {
  const isAr = locale === "ar";
  const [activeTab, setActiveTab] = useState<"plans" | "daily" | "stability">("plans");
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const supabase = getSupabaseBrowserClient();

  useEffect(() => {
    async function fetchStudents() {
      try {
        const { data, error } = await supabase
          .from("students")
          .select("id, first_name, last_name")
          .order("first_name");

        if (!error && data && data.length > 0) {
          setStudents(data);
          setSelectedStudentId(data[0].id);
        }
      } catch (err) {
        console.error("Error loading students:", err);
      }
    }

    fetchStudents();
  }, [supabase]);

  const selectedStudent = students.find((s) => s.id === selectedStudentId);
  const studentFullName = selectedStudent
    ? `${selectedStudent.first_name} ${selectedStudent.last_name}`
    : "";

  return (
    <div className="space-y-6">
      <div className="yhms-glass-panel rounded-2xl border border-white/80 bg-white/65 p-6 shadow-xl backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Repeat className="h-6 w-6 text-indigo-600" />
              {isAr ? "إدارة المراجعة والتثبيت (المراجعة)" : "Muraja'ah Management (Revision Engine)"}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {isAr
                ? "نظام مستقل لمتابعة المراجعة الدورية وتوثيق خطط التثبيت ومصفوفة ثبات الأجزاء."
                : "Completely separate revision planning, daily repetition logs, and stability state matrix."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActiveTab("plans")}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                activeTab === "plans"
                  ? "bg-indigo-600 text-white shadow-md"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              <PlusCircle className="h-4 w-4" />
              {isAr ? "خطط المراجعة" : "Revision Plans"}
            </button>
            <button
              onClick={() => setActiveTab("daily")}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                activeTab === "daily"
                  ? "bg-indigo-600 text-white shadow-md"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              <History className="h-4 w-4" />
              {isAr ? "السرد اليومي" : "Daily Entry"}
            </button>
            <button
              onClick={() => setActiveTab("stability")}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                activeTab === "stability"
                  ? "bg-indigo-600 text-white shadow-md"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              {isAr ? "مصفوفة الثبات" : "Stability Matrix"}
            </button>
          </div>
        </div>
      </div>

      {activeTab === "plans" ? (
        <MurajaahPlanManager locale={locale} />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3 bg-white p-4 rounded-xl border border-slate-200 dark:border-slate-800 dark:bg-slate-900">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              {isAr ? "اختر الطالب للمراجعة:" : "Select Student for Muraja'ah:"}
            </label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.first_name} {s.last_name}
                </option>
              ))}
            </select>
          </div>

          {selectedStudentId ? (
            activeTab === "daily" ? (
              <MurajaahDailyEntry
                studentId={selectedStudentId}
                studentName={studentFullName}
                locale={locale}
              />
            ) : (
              <MurajaahStabilityGrid
                studentId={selectedStudentId}
                locale={locale}
              />
            )
          ) : (
            <div className="p-8 text-center text-slate-500">
              {isAr ? "يرجى اختيار طالب لتوثيق المراجعة." : "Please select a student."}
            </div>
          )}
        </div>
      )}
    </div>
  );
}