"use client";

import React, { useState, useEffect } from "react";
import { BookMarked, PlusCircle, History } from "lucide-react";
import { HifzTargetManager } from "@/components/hifz/HifzTargetManager";
import { HifzDailyEntry } from "@/components/hifz/HifzDailyEntry";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface Student {
  id: string;
  first_name: string;
  last_name: string;
}

export default function HifzManagementModule({ locale = "en" }: { locale?: string }) {
  const isAr = locale === "ar";
  const [activeTab, setActiveTab] = useState<"targets" | "daily">("targets");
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
              <BookMarked className="h-6 w-6 text-emerald-600" />
              {isAr ? "إدارة الحفظ الجديد (جديد الحفظ)" : "Hifz Management (New Memorization)"}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {isAr
                ? "متابعة وتوثيق خطط وأهداف الحفظ الجديد والسرد اليومي مستقل تماماً عن المراجعة."
                : "Manage new memorization targets, log daily classroom readings, and conduct assessments."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("targets")}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                activeTab === "targets"
                  ? "bg-emerald-600 text-white shadow-md"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              <PlusCircle className="h-4 w-4" />
              {isAr ? "أهداف وخطط الحفظ" : "Targets & Plans"}
            </button>
            <button
              onClick={() => setActiveTab("daily")}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                activeTab === "daily"
                  ? "bg-emerald-600 text-white shadow-md"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              <History className="h-4 w-4" />
              {isAr ? "السرد اليومي" : "Daily Entry"}
            </button>
          </div>
        </div>
      </div>

      {activeTab === "targets" ? (
        <HifzTargetManager locale={locale} />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3 bg-white p-4 rounded-xl border border-slate-200 dark:border-slate-800 dark:bg-slate-900">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              {isAr ? "اختر الطالب للسرد اليومي:" : "Select Student for Daily Recitation:"}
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
            <HifzDailyEntry
              studentId={selectedStudentId}
              studentName={studentFullName}
              locale={locale}
            />
          ) : (
            <div className="p-8 text-center text-slate-500">
              {isAr ? "يرجى اختيار طالب لتسجيل السرد اليومي." : "Please select a student."}
            </div>
          )}
        </div>
      )}
    </div>
  );
}