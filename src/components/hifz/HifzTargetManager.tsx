"use client";

import React, { useState, useEffect } from "react";
import {
  Target,
  Plus,
  Users,
  User,
  Calendar,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Edit2,
  Sparkles,
  Search,
  Filter
} from "lucide-react";
import { QuranSelector } from "@/components/quran/QuranSelector";
import { formatQuranReference, QuranRangeResolution } from "@/lib/quran-engine";
import { apiFetch } from "@/lib/api-client";

interface HifzTargetItem {
  id: string;
  student_id: string;
  student?: { id: string; first_name: string; last_name: string; admission_number: string };
  teacher?: { id: string; first_name: string; last_name: string };
  start_surah: number;
  start_ayah: number;
  end_surah: number;
  end_ayah: number;
  total_ayahs: number;
  page_start: number;
  page_end: number;
  target_mode: string;
  frequency: string;
  start_date: string;
  due_date: string;
  status: string;
  notes?: string;
  created_at: string;
}

interface StudentOption {
  id: string;
  first_name: string;
  last_name: string;
  admission_number: string;
}

interface ClassOption {
  id: string;
  name: string;
  code?: string;
}

interface HifzTargetManagerProps {
  locale?: string;
  className?: string;
}

export function HifzTargetManager({ locale = "en", className = "" }: HifzTargetManagerProps) {
  const isAr = locale === "ar";

  const [targets, setTargets] = useState<HifzTargetItem[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [showModal, setShowModal] = useState<boolean>(false);

  // Form State
  const [assignType, setAssignType] = useState<"individual" | "class">("individual");
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [quranResolution, setQuranResolution] = useState<QuranRangeResolution | null>(null);
  const [targetMode, setTargetMode] = useState<string>("fixed_range");
  const [frequency, setFrequency] = useState<string>("daily");
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [dueDate, setDueDate] = useState<string>(
    new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0]
  );
  const [notes, setNotes] = useState<string>("");

  // Load targets, students, and classes
  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [tRes, sRes, cRes] = await Promise.all([
        apiFetch("/api/admin/hifz/targets?status=active"),
        apiFetch("/api/admin/students"),
        apiFetch("/api/admin/classes")
      ]);

      const tJson = await tRes.json();
      const sJson = await sRes.json();
      const cJson = await cRes.json();

      if (tJson.ok) setTargets(tJson.targets || []);
      if (sJson.students) setStudents(sJson.students || []);
      if (cJson.classes) setClasses(cJson.classes || []);
    } catch (err: any) {
      setError(err.message || "Failed to load targets data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quranResolution || !quranResolution.is_valid) {
      setError(isAr ? "يرجى تحديد نطاق قرآني صحيح" : "Please select a valid Qur'anic range");
      return;
    }

    let targetStudentIds: string[] = [];
    if (assignType === "individual") {
      if (!selectedStudentId) {
        setError(isAr ? "يرجى اختيار طالب" : "Please select a student");
        return;
      }
      targetStudentIds = [selectedStudentId];
    } else {
      if (!selectedClassId) {
        setError(isAr ? "يرجى اختيار صف دراسي" : "Please select a class");
        return;
      }
      // Fetch students in selected class
      const enrolRes = await apiFetch(`/api/admin/students?classId=${selectedClassId}`);
      const enrolJson = await enrolRes.json();
      targetStudentIds = (enrolJson.students || []).map((s: any) => s.id);

      if (targetStudentIds.length === 0) {
        setError(isAr ? "لا يوجد طلاب مسجلون في هذا الصف" : "No active students found in selected class");
        return;
      }
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await apiFetch("/api/admin/hifz/targets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentIds: targetStudentIds,
          classId: assignType === "class" ? selectedClassId : undefined,
          surahStart: quranResolution.surah_start,
          ayahStart: quranResolution.ayah_start,
          surahEnd: quranResolution.surah_end,
          ayahEnd: quranResolution.ayah_end,
          targetMode,
          frequency,
          startDate,
          dueDate,
          notes
        })
      });

      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "Failed to assign target");
      } else {
        setSuccess(
          isAr
            ? `تم تعيين هدف الحفظ بنجاح لـ ${json.count} طالب`
            : `Hifz target assigned successfully for ${json.count} student(s)`
        );
        setShowModal(false);
        fetchData();
      }
    } catch (err: any) {
      setError(err.message || "Network error assigning target");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Top Header Card */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-white/80 bg-white/80 p-6 shadow-sm backdrop-blur-xl sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            <Target className="h-3.5 w-3.5" />
            <span>{isAr ? "إدارة أهداف الحفظ الجديد" : "New Hifz Targets"}</span>
          </div>
          <h2 className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
            {isAr ? "تحديد وأهداف الحفظ الفردية والجماعية" : "Student Hifz Target Management"}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {isAr
              ? "تعيين أهداف الحفظ للطلاب حسب إمكانيات كل طالب بشكل منفصل عن المراجعة"
              : "Assign custom Hifz targets per student or class using verified Qur'an references."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white shadow-md transition-all hover:bg-blue-800"
        >
          <Plus className="h-4 w-4" />
          <span>{isAr ? "تعيين هدف حفظ جديد" : "Assign New Target"}</span>
        </button>
      </div>

      {/* Notifications */}
      {success && (
        <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 border border-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-2xl bg-red-50 p-4 text-xs font-semibold text-red-800 border border-red-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Active Targets List */}
      <div className="overflow-hidden rounded-3xl border border-white/80 bg-white/80 shadow-sm backdrop-blur-xl">
        <div className="border-b border-slate-100 bg-slate-50/50 px-6 py-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            {isAr ? "أهداف الحفظ النشطة حالياً" : "Active Hifz Targets"} ({targets.length})
          </h3>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-12 text-blue-600">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="ms-2 text-xs font-medium text-slate-600">
              {isAr ? "جاري تحميل أهداف الحفظ..." : "Loading active targets..."}
            </span>
          </div>
        )}

        {!loading && targets.length === 0 && (
          <div className="p-8 text-center">
            <Target className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm text-slate-500">
              {isAr ? "لا توجد أهداف حفظ نشطة حالياً. قم بتعيين هدف جديد للبدء." : "No active Hifz targets found. Click 'Assign New Target' to begin."}
            </p>
          </div>
        )}

        {!loading && targets.length > 0 && (
          <div className="divide-y divide-slate-100">
            {targets.map((target) => (
              <div key={target.id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center hover:bg-slate-50/50 transition-all">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-blue-600" />
                    <span className="text-sm font-bold text-slate-900">
                      {target.student ? `${target.student.first_name} ${target.student.last_name}` : "Unknown Student"}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-mono text-slate-600">
                      {target.student?.admission_number}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-blue-800">
                      {formatQuranReference(
                        target.start_surah,
                        target.start_ayah,
                        target.end_surah,
                        target.end_ayah,
                        isAr ? "ar" : "en"
                      )}
                    </span>
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                      {isAr ? `${target.total_ayahs} آية` : `${target.total_ayahs} Ayahs`}
                    </span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-500">
                      {isAr ? `صفحة ${target.page_start} - ${target.page_end}` : `Pages ${target.page_start} - ${target.page_end}`}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs">
                  <div className="text-right sm:text-left">
                    <span className="block text-[10px] font-medium text-slate-400">
                      {isAr ? "تاريخ الاستحقاق" : "Due Date"}
                    </span>
                    <span className="font-semibold text-slate-700">{target.due_date}</span>
                  </div>

                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-800 capitalize">
                    {target.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CREATE TARGET MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="my-8 w-full max-w-3xl rounded-3xl border border-white/80 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {isAr ? "تعيين هدف حفظ جديد" : "Assign New Hifz Target"}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTarget} className="mt-5 space-y-5">
              {/* Assignment Mode: Individual vs Class */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setAssignType("individual")}
                  className={`flex items-center justify-center gap-2 rounded-2xl p-3 text-xs font-semibold border transition-all ${
                    assignType === "individual"
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  <User className="h-4 w-4" />
                  <span>{isAr ? "طالب فردي" : "Individual Student"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAssignType("class")}
                  className={`flex items-center justify-center gap-2 rounded-2xl p-3 text-xs font-semibold border transition-all ${
                    assignType === "class"
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  <Users className="h-4 w-4" />
                  <span>{isAr ? "صف كامل" : "Entire Class"}</span>
                </button>
              </div>

              {/* Student or Class Dropdown */}
              {assignType === "individual" ? (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {isAr ? "اختر الطالب" : "Select Student"}
                  </label>
                  <select
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">{isAr ? "-- حدد الطالب --" : "-- Select Student --"}</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.first_name} {s.last_name} ({s.admission_number})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {isAr ? "اختر الصف الدراسي" : "Select Class"}
                  </label>
                  <select
                    value={selectedClassId}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">{isAr ? "-- حدد الصف --" : "-- Select Class --"}</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.code ? `(${c.code})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Quran Selector */}
              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-700">
                  {isAr ? "تحديد المقدار القرآني للحفظ" : "Qur'anic Portion Range"}
                </label>
                <QuranSelector
                  locale={locale}
                  onChange={(res) => setQuranResolution(res)}
                  showPreview={false}
                />
              </div>

              {/* Dates */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {isAr ? "تاريخ البداية" : "Start Date"}
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {isAr ? "تاريخ الاستحقاق" : "Due Date"}
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {isAr ? "ملاحظات وتوجيهات للمعلم والطالب" : "Notes / Guidelines"}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={isAr ? "ملاحظات إضافية..." : "Optional guidelines..."}
                  className="w-full rounded-2xl border border-slate-200 bg-white p-3 text-xs font-medium text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-2xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-2xl bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white shadow-md hover:bg-blue-800 disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{isAr ? "حفظ وتأكيد الهدف" : "Assign Hifz Target"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}