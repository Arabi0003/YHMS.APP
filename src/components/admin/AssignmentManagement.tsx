"use client";

import { useState, useEffect, useCallback } from "react";
import { SURAHS, formatQuranRef } from "@/lib/quran";
import { apiFetch } from "@/lib/api-client";

interface Assignment {
  id: string;
  title: string;
  description: string | null;
  category: string;
  status: string;
  surah_number: number | null;
  surah_name_ar: string | null;
  surah_name_en: string | null;
  ayah_start: number | null;
  ayah_end: number | null;
  juz_number: number | null;
  target_repetitions: number;
  due_date: string;
  created_at: string;
  assignment_recipients: Array<{
    id: string;
    target_type: string;
    classes?: { id: string; name: string };
    school_groups?: { id: string; name: string };
    students?: { id: string; first_name: string; last_name: string };
  }>;
  assignment_submissions: Array<{ id: string; status: string }>;
}

interface Submission {
  id: string;
  student_id: string;
  status: string;
  surah_number: number | null;
  ayah_start: number | null;
  ayah_end: number | null;
  repetitions_completed: number;
  student_notes: string | null;
  submitted_at: string;
  students: { id: string; first_name: string; last_name: string; admission_number: string };
  assignments: { id: string; title: string; category: string; surah_name_ar: string; surah_name_en: string };
  assignment_assessments: Array<{
    result: string;
    overall_score: number;
    written_feedback: string | null;
  }>;
}

const EN = {
  title: "Assignment Management",
  subtitle: "Manage Qur'an Hifz, Muraja'ah, and academic tasks",
  newAssignment: "New Assignment",
  allCategories: "All Categories",
  allStatuses: "All Statuses",
  searchPlaceholder: "Search assignment title...",
  total: "Total Assignments",
  published: "Published",
  pendingReviews: "Awaiting Review",
  passed: "Passed",
  createTitle: "Create Hifz & Academic Assignment",
  assignTitle: "Title",
  assignCategory: "Category",
  quranDetails: "Qur'an Reference (Optional for Academic)",
  surah: "Surah",
  ayahStart: "Start Ayah",
  ayahEnd: "End Ayah",
  repetitions: "Target Repetitions",
  dueDate: "Due Date",
  assignTo: "Assign To",
  targetType: "Target Type",
  allStudents: "All Students in School",
  byClass: "Specific Class",
  byGroup: "Specific Group",
  byStudent: "Individual Student",
  savePublish: "Publish Assignment",
  saveDraft: "Save Draft",
  cancel: "Cancel",
  submissionsTab: "Submissions Review Queue",
  assignmentsTab: "Assignments List",
  reviewSubmission: "Evaluate Recitation",
  result: "Evaluation Result",
  accuracy: "Memorisation Accuracy (%)",
  fluency: "Fluency (%)",
  tajweed: "Tajweed & Makharij (%)",
  feedback: "Teacher Feedback",
  saveAssessment: "Submit Evaluation",
  noAssignments: "No assignments found matching criteria.",
  noSubmissions: "No student submissions awaiting review.",
};

const AR = {
  title: "\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0648\u0627\u062C\u0628\u0627\u062A",
  subtitle: "\u0625\u062F\u0627\u0631\u0629 \u0648\u0627\u062C\u0628\u0627\u062A \u0627\u0644\u062d\u0641\u0638 \u0648\u0627\u0644\u0645\u0631\u0627\u062c\u0639\u0629 \u0648\u0627\u0644\u0645\u0647\u0627\u0645 \u0627\u0644\u0623\u0643\u0627\u062f\u064a\u0645\u064a\u0629",
  newAssignment: "\u0648\u0627\u062c\u0628 \u062c\u062f\u064a\u062f",
  allCategories: "\u062c\u0645\u064a\u0639 \u0627\u0644\u062a\u0635\u0646\u064a\u0641\u0627\u062a",
  allStatuses: "\u062c\u0645\u064a\u0639 \u0627\u0644\u062d\u0627\u0644\u0627\u062a",
  searchPlaceholder: "\u0627\u0644\u0628\u062d\u062b \u0639\u0646 \u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0648\u0627\u062c\u0628\u2026",
  total: "\u0625\u062c\u0645\u0627\u0644\u064a \u0627\u0644\u0648\u0627\u062c\u0628\u0627\u062a",
  published: "\u0627\u0644\u0645\u0646\u0634\u0648\u0631\u0629",
  pendingReviews: "\u0641\u064a \u0627\u0646\u062a\u0638\u0627\u0631 \u0627\u0644\u062a\u0642\u064a\u064a\u0645",
  passed: "\u0627\u0644\u0645\u062c\u062a\u0627\u0632\u0629",
  createTitle: "\u0625\u0646\u0634\u0627\u0621 \u0648\u0627\u062c\u0628 \u062d\u0641\u0638 \u0623\u0648 \u0645\u0631\u0627\u062c\u0639\u0629 \u062c\u062f\u064a\u062f",
  assignTitle: "\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0648\u0627\u062c\u0628",
  assignCategory: "\u0627\u0644\u062a\u0635\u0646\u064a\u0641",
  quranDetails: "\u062a\u0641\u0627\u0635\u064a\u0644 \u0627\u0644\u0642\u0631\u0622\u0646 \u0627\u0644\u0643\u0631\u064a\u0645 (\u0627\u062e\u062a\u064a\u0627\u0631\u064a)",
  surah: "\u0627\u0644\u0633\u0648\u0631\u0629",
  ayahStart: "\u0645\u0646 \u0622\u064a\u0629",
  ayahEnd: "\u0625\u0644\u0649 \u0622\u064a\u0629",
  repetitions: "\u0639\u062f\u062f \u0627\u0644\u062a\u0643\u0631\u0627\u0631\u0627\u062a \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629",
  dueDate: "\u062a\u0627\u0631\u064a\u062e \u0627\u0644\u0627\u0633\u062a\u0644\u0627\u0645",
  assignTo: "\u062a\u0639\u064a\u064a\u0646 \u0625\u0644\u0649",
  targetType: "\u0646\u0648\u0639 \u0627\u0644\u0647\u062f\u0641",
  allStudents: "\u062c\u0645\u064a\u0639 \u0637\u0644\u0627\u0628 \u0627\u0644\u0645\u062f\u0631\u0633\u0629",
  byClass: "\u0641\u0635\u0644 \u0645\u062d\u062f\u062f",
  byGroup: "\u0645\u062c\u0645\u0648\u0639\u0629 \u0645\u062d\u062f\u062f\u0629",
  byStudent: "\u0637\u0627\u0644\u0628 \u0645\u0641\u0631\u062f",
  savePublish: "\u0646\u0634\u0631 \u0627\u0644\u0648\u0627\u062c\u0628",
  saveDraft: "\u062d\u0641\u0638 \u0643\u0645\u0633\u0648\u062f\u0629",
  cancel: "\u0625\u0644\u063a\u0627\u0621",
  submissionsTab: "\u0637\u0627\u0628\u0648\u0631 \u062a\u0642\u064a\u064a\u0645 \u0627\u0644\u062a\u0633\u0644\u064a\u0645\u0627\u062a",
  assignmentsTab: "\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0648\u0627\u062c\u0628\u0627\u062a",
  reviewSubmission: "\u062a\u0642\u064a\u064a\u0645 \u0627\u0644\u062a\u0633\u0645\u064a\u0639",
  result: "\u0646\u062a\u064a\u062c\u0629 \u0627\u0644\u062a\u0642\u064a\u064a\u0645",
  accuracy: "\u062f\u0642\u0629 \u0627\u0644\u062d\u0641\u0638 (%)",
  fluency: "\u0627\u0644\u0637\u0644\u0627\u0642\u0629 (%)",
  tajweed: "\u0627\u0644\u062a\u062c\u0648\u064a\u062f \u0648\u0627\u0644\u0645\u062e\u0627\u0631\u062c (%)",
  feedback: "\u0645\u0644\u0627\u062d\u0638\u0627\u062a \u0627\u0644\u0645\u0639\u0644\u0645",
  saveAssessment: "\u062d\u0641\u0638 \u0627\u0644\u062a\u0642\u064a\u064a\u0645",
  noAssignments: "\u0644\u0645 \u064a\u062a\u0645 \u0627\u0644\u0639\u062b\u0648\u0631 \u0639\u0644\u0649 \u0648\u0627\u062c\u0628\u0627\u062a \u062a\u0637\u0627\u0628\u0642 \u0627\u0644\u0628\u062d\u062b.",
  noSubmissions: "\u0644\u0627 \u062a\u0648\u062c\u062f \u062a\u0633\u0644\u064a\u0645\u0627\u062a \u0628\u0627\u0646\u062a\u0638\u0627\u0631 \u0627\u0644\u062a\u0642\u064a\u064a\u0645.",
};

const CATEGORIES = [
  { key: "new_hifz", en: "New Hifz", ar: "\u062d\u0641\u0638 \u062c\u062f\u064a\u062f" },
  { key: "murajaah", en: "Muraja'ah (Revision)", ar: "\u0645\u0631\u0627\u062c\u0639\u0629" },
  { key: "recent_revision", en: "Recent Revision", ar: "\u0645\u0631\u0627\u062c\u0639\u0629 \u0642\u0631\u064a\u0628\u0629" },
  { key: "distant_revision", en: "Distant Revision", ar: "\u0645\u0631\u0627\u062c\u0639\u0629 \u0628\u0639\u064a\u062f\u0629" },
  { key: "tilawah", en: "Tilawah (Recitation)", ar: "\u062a\u0644\u0627\u0648\u0629" },
  { key: "tajweed", en: "Tajweed Practice", ar: "\u062a\u062c\u0648\u064a\u062f" },
  { key: "hifz_assessment", en: "Hifz Assessment", ar: "\u0627\u062e\u062a\u0628\u0627\u0631 \u062d\u0641\u0638" },
  { key: "custom", en: "Custom Assignment", ar: "\u0648\u0627\u062c\u0628 \u0645\u062e\u0635\u0635" },
];

export default function AssignmentManagement({ locale = "en" }: { locale?: string }) {
  const [activeTab, setActiveTab] = useState<"assignments" | "submissions">("assignments");
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [filterCat, setFilterCat] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  // Create Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("new_hifz");
  const [selectedSurah, setSelectedSurah] = useState<number | "">(1);
  const [ayahStart, setAyahStart] = useState<number | "">(1);
  const [ayahEnd, setAyahEnd] = useState<number | "">(7);
  const [repetitions, setRepetitions] = useState<number>(3);
  const [dueDate, setDueDate] = useState("");
  const [targetType, setTargetType] = useState<"all" | "class" | "group" | "student">("all");

  // Review Modal state
  const [activeSub, setActiveSub] = useState<Submission | null>(null);
  const [evalResult, setEvalResult] = useState("passed");
  const [accuracy, setAccuracy] = useState(95);
  const [fluency, setFluency] = useState(90);
  const [tajweed, setTajweed] = useState(90);
  const [feedback, setFeedback] = useState("");

  const t = locale === "ar" ? AR : EN;
  const rtl = locale === "ar";

  const fetchAssignments = useCallback(async () => {
    try {
      const sp = new URLSearchParams();
      if (filterCat) sp.set("category", filterCat);
      if (filterStatus) sp.set("status", filterStatus);
      if (searchTerm) sp.set("search", searchTerm);
      const res = await apiFetch(`/api/admin/assignments?${sp}`);
      if (res.ok) {
        const data = await res.json();
        setAssignments(data.assignments || []);
      }
    } catch (e) {
      console.error("[Assignments Fetch Error]", e);
    } finally {
      setLoading(false);
    }
  }, [filterCat, filterStatus, searchTerm]);

  const fetchSubmissions = useCallback(async () => {
    try {
      const res = await apiFetch(`/api/admin/assignments/submissions?status=submitted`);
      if (res.ok) {
        const data = await res.json();
        setSubmissions(data.submissions || []);
      }
    } catch (e) {
      console.error("[Submissions Fetch Error]", e);
    }
  }, []);

  useEffect(() => {
    fetchAssignments();
    fetchSubmissions();
  }, [fetchAssignments, fetchSubmissions]);

  // Handle Surah change to reset Ayah ranges automatically
  const handleSurahChange = (sId: number) => {
    setSelectedSurah(sId);
    const surah = SURAHS.find((s) => s.id === sId);
    if (surah) {
      setAyahStart(1);
      setAyahEnd(Math.min(10, surah.verses));
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !dueDate) return;

    const surahObj = SURAHS.find((s) => s.id === Number(selectedSurah));

    try {
      const res = await apiFetch("/api/admin/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          category,
          status: "published",
          surah_number: selectedSurah || null,
          surah_name_ar: surahObj?.name_ar || null,
          surah_name_en: surahObj?.name_en || null,
          ayah_start: ayahStart || null,
          ayah_end: ayahEnd || null,
          target_repetitions: repetitions,
          due_date: new Date(dueDate).toISOString(),
          recipients: [{ target_type: targetType }],
        }),
      });

      if (res.ok) {
        setShowCreateModal(false);
        setTitle("");
        setDescription("");
        fetchAssignments();
      }
    } catch (err) {
      console.error("[Create Assignment Error]", err);
    }
  };

  const handleSaveAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSub) return;

    try {
      const overall = Math.round((Number(accuracy) + Number(fluency) + Number(tajweed)) / 3);
      const res = await apiFetch("/api/admin/assignments/submissions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submission_id: activeSub.id,
          result: evalResult,
          memorisation_accuracy: accuracy,
          fluency_score: fluency,
          tajweed_score: tajweed,
          overall_score: overall,
          written_feedback: feedback,
        }),
      });

      if (res.ok) {
        setActiveSub(null);
        fetchSubmissions();
        fetchAssignments();
      }
    } catch (err) {
      console.error("[Assessment Save Error]", err);
    }
  };

  const currentSurahObj = SURAHS.find((s) => s.id === Number(selectedSurah));

  return (
    <section dir={rtl ? "rtl" : "ltr"} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{t.title}</h1>
          <p className="mt-1 text-sm text-slate-500">{t.subtitle}</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center justify-center rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-blue-800"
        >
          + {t.newAssignment}
        </button>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl">
          <p className="text-xs font-semibold text-slate-500">{t.total}</p>
          <p className="mt-1 text-2xl font-black text-slate-900">{assignments.length}</p>
        </div>
        <div className="rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl">
          <p className="text-xs font-semibold text-slate-500">{t.published}</p>
          <p className="mt-1 text-2xl font-black text-emerald-600">
            {assignments.filter((a) => a.status === "published").length}
          </p>
        </div>
        <div className="rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl">
          <p className="text-xs font-semibold text-slate-500">{t.pendingReviews}</p>
          <p className="mt-1 text-2xl font-black text-amber-600">{submissions.length}</p>
        </div>
        <div className="rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl">
          <p className="text-xs font-semibold text-slate-500">{t.passed}</p>
          <p className="mt-1 text-2xl font-black text-blue-600">
            {assignments.reduce((acc, a) => acc + (a.assignment_submissions?.filter((s) => s.status === "passed").length || 0), 0)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 rounded-xl border border-white/80 bg-white/60 p-1 backdrop-blur-xl">
        <button
          onClick={() => setActiveTab("assignments")}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
            activeTab === "assignments" ? "bg-blue-700 text-white shadow-md" : "text-slate-600 hover:bg-white/80"
          }`}
        >
          {t.assignmentsTab}
        </button>
        <button
          onClick={() => setActiveTab("submissions")}
          className={`relative rounded-lg px-4 py-2 text-xs font-bold transition ${
            activeTab === "submissions" ? "bg-blue-700 text-white shadow-md" : "text-slate-600 hover:bg-white/80"
          }`}
        >
          {t.submissionsTab}
          {submissions.length > 0 && (
            <span className="ml-2 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] text-white">
              {submissions.length}
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: Assignments List */}
      {activeTab === "assignments" && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col gap-3 rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl sm:flex-row">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-blue-400"
            />
            <select
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none"
            >
              <option value="">{t.allCategories}</option>
              {CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>{rtl ? c.ar : c.en}</option>
              ))}
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none"
            >
              <option value="">{t.allStatuses}</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          {/* Cards List */}
          {loading ? (
            <div className="py-12 text-center text-slate-400">Loading assignments...</div>
          ) : assignments.length === 0 ? (
            <div className="rounded-2xl border border-white/80 bg-white/60 py-12 text-center text-slate-400">
              {t.noAssignments}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {assignments.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-white/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl transition hover:shadow-md"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                        {CATEGORIES.find((c) => c.key === item.category)?.[rtl ? "ar" : "en"] || item.category}
                      </span>
                      <span className="text-xs text-slate-400">
                        Due: {new Date(item.due_date).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                    {item.surah_number && (
                      <div className="inline-block rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">
                        📖 {formatQuranRef(item.surah_number, item.ayah_start, item.ayah_end, locale === "ar" ? "ar" : "en")}
                        {item.target_repetitions > 1 && ` • ${item.target_repetitions}x Repetitions`}
                      </div>
                    )}
                    {item.description && (
                      <p className="line-clamp-2 text-xs text-slate-600">{item.description}</p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <span>
                      Recipients: {item.assignment_recipients?.[0]?.target_type || "All"}
                    </span>
                    <span className="font-semibold text-blue-700">
                      Submissions: {item.assignment_submissions?.length || 0}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Submissions Queue */}
      {activeTab === "submissions" && (
        <div className="space-y-4">
          {submissions.length === 0 ? (
            <div className="rounded-2xl border border-white/80 bg-white/60 py-12 text-center text-slate-400">
              {t.noSubmissions}
            </div>
          ) : (
            <div className="space-y-3">
              {submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="flex flex-col gap-4 rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">
                        {sub.students?.first_name} {sub.students?.last_name}
                      </span>
                      <span className="text-xs text-slate-400">({sub.students?.admission_number})</span>
                    </div>
                    <p className="text-xs text-slate-600 font-medium">{sub.assignments?.title}</p>
                    {sub.surah_number && (
                      <p className="text-xs text-amber-700 font-medium">
                        📖 {formatQuranRef(sub.surah_number, sub.ayah_start, sub.ayah_end, locale === "ar" ? "ar" : "en")}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      setActiveSub(sub);
                      setEvalResult("passed");
                      setAccuracy(95);
                      setFluency(90);
                      setTajweed(90);
                      setFeedback("");
                    }}
                    className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-md transition hover:bg-blue-800"
                  >
                    {t.reviewSubmission}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal: Create Assignment */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/90 bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-slate-900">{t.createTitle}</h2>
            <form onSubmit={handleCreateAssignment} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">{t.assignTitle}</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">{t.assignCategory}</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.key} value={c.key}>{rtl ? c.ar : c.en}</option>
                  ))}
                </select>
              </div>

              {/* Qur'an Reference Picker */}
              <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3 space-y-3">
                <p className="text-xs font-bold text-slate-800">{t.quranDetails}</p>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">{t.surah}</label>
                  <select
                    value={selectedSurah}
                    onChange={(e) => handleSurahChange(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none"
                  >
                    <option value="">-- None --</option>
                    {SURAHS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.id}. {s.name_ar} ({s.name_en}) - {s.verses} Ayahs
                      </option>
                    ))}
                  </select>
                </div>

                {selectedSurah && currentSurahObj && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600">{t.ayahStart}</label>
                      <input
                        type="number"
                        min={1}
                        max={currentSurahObj.verses}
                        value={ayahStart}
                        onChange={(e) => setAyahStart(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600">{t.ayahEnd}</label>
                      <input
                        type="number"
                        min={1}
                        max={currentSurahObj.verses}
                        value={ayahEnd}
                        onChange={(e) => setAyahEnd(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">{t.repetitions}</label>
                  <input
                    type="number"
                    min={1}
                    value={repetitions}
                    onChange={(e) => setRepetitions(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">{t.dueDate}</label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">{t.targetType}</label>
                <select
                  value={targetType}
                  onChange={(e) => setTargetType(e.target.value as "all" | "class" | "group" | "student")}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
                >
                  <option value="all">{t.allStudents}</option>
                  <option value="class">{t.byClass}</option>
                  <option value="group">{t.byGroup}</option>
                  <option value="student">{t.byStudent}</option>
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-blue-700 py-2.5 text-xs font-bold text-white shadow-md hover:bg-blue-800"
                >
                  {t.savePublish}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  {t.cancel}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Evaluate Submission */}
      {activeSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/90 bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-slate-900">{t.reviewSubmission}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeSub.students?.first_name} {activeSub.students?.last_name} — {activeSub.assignments?.title}
            </p>

            <form onSubmit={handleSaveAssessment} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">{t.result}</label>
                <select
                  value={evalResult}
                  onChange={(e) => setEvalResult(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
                >
                  <option value="passed">Passed (ممتاز / ناجح)</option>
                  <option value="needs_improvement">Needs Improvement (يحتاج تحسين)</option>
                  <option value="repeat_required">Resubmission Required (إعادة التسميع)</option>
                </select>
              </div>

              <div className="space-y-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">{t.accuracy}</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={accuracy}
                    onChange={(e) => setAccuracy(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">{t.fluency}</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={fluency}
                    onChange={(e) => setFluency(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">{t.tajweed}</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={tajweed}
                    onChange={(e) => setTajweed(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">{t.feedback}</label>
                <textarea
                  rows={3}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
                  placeholder="Notes for student/parents..."
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-blue-700 py-2.5 text-xs font-bold text-white shadow-md hover:bg-blue-800"
                >
                  {t.saveAssessment}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSub(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  {t.cancel}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}