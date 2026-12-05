"use client";

import React, { useState } from "react";
import { Award, Loader2, X, CheckCircle, AlertTriangle } from "lucide-react";
import { apiFetch } from "@/lib/api-client";

interface HifzAssessmentModalProps {
  target: {
    id: string;
    student_id: string;
    studentName?: string;
    target_type?: string;
    target_description?: string;
  };
  isOpen: boolean;
  locale?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function HifzAssessmentModal({
  target,
  isOpen,
  locale = "en",
  onClose,
  onSuccess,
}: HifzAssessmentModalProps) {
  const isAr = locale === "ar";
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"pass" | "fail">("pass");
  const [score, setScore] = useState<number>(100);
  const [comments, setComments] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);

    try {
      const res = await apiFetch("/api/admin/hifz/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target_id: target.id,
          student_id: target.student_id,
          assessment_date: new Date().toISOString().split("T")[0],
          status,
          score,
          comments,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to record assessment");
      }

      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error recording assessment";
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
        <div className="flex items-center justify-between border-b pb-4">
          <div className="flex items-center gap-2">
            <Award className="h-6 w-6 text-amber-500" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {isAr ? "تقييم الحفظ النهائي" : "Formal Hifz Assessment"}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {errorMessage && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              {isAr ? "نتيجة الاختيار" : "Assessment Result"}
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as "pass" | "fail")}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="pass">{isAr ? "مجاز / ناجح (Pass)" : "Pass (Verified)"}</option>
              <option value="fail">{isAr ? "يعاد الاختبار (Needs Retest)" : "Needs Retest / Fail"}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              {isAr ? "الدرجة المستحقة (%)" : "Score (%)"}
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={score}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setScore(parseInt(e.target.value) || 0)
              }
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              {isAr ? "ملاحظات وتوجيهات المعلم" : "Teacher Feedback / Observations"}
            </label>
            <textarea
              rows={3}
              value={comments}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setComments(e.target.value)}
              placeholder={isAr ? "ملاحظات حول جودة التجويد والضبط والتأتأة..." : "Details on fluency, tajweed precision..."}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {isAr ? "إلغاء" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-md hover:bg-emerald-700 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle className="h-4 w-4" />
              )}
              {isAr ? "حفظ التقييم" : "Submit Assessment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}