"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarCheck, Check, X, Clock, ShieldAlert, Plus, Search,
  ChevronLeft, ChevronRight, Loader2, AlertTriangle, Save,
  BarChart3, ClipboardList, Users,
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";

/* ── Types ─────────────────────────────────────────────── */
interface ClassItem {
  id: string; name: string; code: string | null;
}
interface StudentItem {
  id: string; first_name: string; last_name: string; admission_number: string;
}
interface AttendanceRecord {
  id: string; student_id: string; status: string; notes: string | null;
  students?: { id: string; first_name: string; last_name: string; admission_number: string };
  classes?: { id: string; name: string };
  attendance_date: string;
}
interface Stats {
  present: number; absent: number; late: number; excused: number;
  total: number; percentage: number;
}

type StatusKey = "present" | "absent" | "late" | "excused";
const STATUSES: StatusKey[] = ["present", "absent", "late", "excused"];

/* ── Skeleton (defined outside render) ─────────────────── */
function Sk({ className = "" }: { className?: string }) {
  return <div className={`yhms-skeleton rounded-lg ${className}`} />;
}

function AttendanceSkeleton() {
  return (
    <div className="space-y-6">
      <Sk className="h-8 w-56" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-white/80 bg-white/60 p-5 backdrop-blur-xl">
            <Sk className="h-3.5 w-20" />
            <Sk className="mt-3 h-9 w-14" />
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-white/80 bg-white/60 p-6 backdrop-blur-xl">
        <Sk className="mb-4 h-5 w-40" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-slate-100 py-3">
            <Sk className="h-8 w-8 rounded-full" />
            <Sk className="h-4 w-40" />
            <Sk className="h-4 w-16" />
            <Sk className="ml-auto h-8 w-24 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Main Component ────────────────────────────────────── */
export default function AttendanceManagement({ locale }: { locale: string }) {
  const ar = locale === "ar";

  const t = ar ? {
    title: "\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062D\u0636\u0648\u0631",
    dashboard: "\u0644\u0648\u062D\u0629 \u0627\u0644\u062D\u0636\u0648\u0631",
    record: "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062D\u0636\u0648\u0631",
    history: "\u0633\u062C\u0644 \u0627\u0644\u062D\u0636\u0648\u0631",
    present: "\u062D\u0627\u0636\u0631", absent: "\u063A\u0627\u0626\u0628",
    late: "\u0645\u062A\u0623\u062E\u0631", excused: "\u0645\u0639\u0630\u0648\u0631",
    total: "\u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A",
    percentage: "\u0646\u0633\u0628\u0629 \u0627\u0644\u062D\u0636\u0648\u0631",
    selectClass: "\u0627\u062E\u062A\u0631 \u0641\u0635\u0644\u0627\u064B...",
    selectDate: "\u0627\u0644\u062A\u0627\u0631\u064A\u062E",
    save: "\u062D\u0641\u0638 \u0627\u0644\u062D\u0636\u0648\u0631",
    saved: "\u062A\u0645 \u062D\u0641\u0638 \u0627\u0644\u062D\u0636\u0648\u0631 \u0628\u0646\u062C\u0627\u062D.",
    noStudents: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0637\u0644\u0627\u0628 \u0645\u0633\u062C\u0644\u0648\u0646 \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u0641\u0635\u0644.",
    noRecords: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0633\u062C\u0644\u0627\u062A \u062D\u0636\u0648\u0631.",
    studentName: "\u0627\u0633\u0645 \u0627\u0644\u0637\u0627\u0644\u0628",
    admissionNo: "\u0631\u0642\u0645 \u0627\u0644\u0642\u0628\u0648\u0644",
    status: "\u0627\u0644\u062D\u0627\u0644\u0629",
    notes: "\u0645\u0644\u0627\u062D\u0638\u0627\u062A",
    className: "\u0627\u0644\u0641\u0635\u0644",
    date: "\u0627\u0644\u062A\u0627\u0631\u064A\u062E",
    loading: "\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u062D\u0645\u064A\u0644...",
    error: "\u062D\u062F\u062B \u062E\u0637\u0623 \u0641\u064A \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A.",
    search: "\u0628\u062D\u062B...",
    allClasses: "\u062C\u0645\u064A\u0639 \u0627\u0644\u0641\u0635\u0648\u0644",
    allStatuses: "\u062C\u0645\u064A\u0639 \u0627\u0644\u062D\u0627\u0644\u0627\u062A",
    today: "\u0627\u0644\u064A\u0648\u0645",
  } : {
    title: "Attendance Management",
    dashboard: "Dashboard",
    record: "Record Attendance",
    history: "History",
    present: "Present", absent: "Absent",
    late: "Late", excused: "Excused",
    total: "Total",
    percentage: "Attendance %",
    selectClass: "Select a class...",
    selectDate: "Date",
    save: "Save Attendance",
    saved: "Attendance saved successfully.",
    noStudents: "No students enrolled in this class.",
    noRecords: "No attendance records found.",
    studentName: "Student Name",
    admissionNo: "Admission No.",
    status: "Status",
    notes: "Notes",
    className: "Class",
    date: "Date",
    loading: "Loading...",
    error: "Failed to load data.",
    search: "Search...",
    allClasses: "All classes",
    allStatuses: "All statuses",
    today: "Today",
  };

  /* ── State ─────────────────────────────────────────────── */
  const [view, setView] = useState<"dashboard" | "record" | "history">("dashboard");
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [marks, setMarks] = useState<Record<string, StatusKey>>({});
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "ok" | "err" } | null>(null);

  const showToast = useCallback((msg: string, type: "ok" | "err") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  /* ── Data loaders ──────────────────────────────────────── */
  const loadClasses = useCallback(async () => {
    try {
      const res = await apiFetch("/api/admin/classes");
      if (!res.ok) return;
      const json = await res.json();
      setClasses(json.classes ?? []);
    } catch { /* silent */ }
  }, []);

  const loadStudents = useCallback(async (classId: string) => {
    if (!classId) { setStudents([]); return; }
    try {
      const res = await apiFetch(`/api/admin/class-enrolments?classId=${classId}`);
      if (!res.ok) return;
      const json = await res.json();
      const enrolled = (json.enrolments ?? [])
        .filter((e: { status: string; students: StudentItem | null }) => e.status === "active" && e.students)
        .map((e: { students: StudentItem }) => e.students);
      setStudents(enrolled);
      // Pre-fill marks from existing records
      const attRes = await apiFetch(`/api/admin/attendance?classId=${classId}&date=${selectedDate}`);
      if (attRes.ok) {
        const attJson = await attRes.json();
        const m: Record<string, StatusKey> = {};
        const n: Record<string, string> = {};
        for (const r of attJson.records ?? []) {
          m[r.student_id] = r.status as StatusKey;
          if (r.notes) n[r.student_id] = r.notes;
        }
        setMarks(m);
        setNotesMap(n);
      }
    } catch { /* silent */ }
  }, [selectedDate]);

  const loadStats = useCallback(async () => {
    try {
      const res = await apiFetch(`/api/admin/attendance/stats?date=${selectedDate}`);
      if (!res.ok) return;
      const json = await res.json();
      setStats(json);
    } catch { /* silent */ }
  }, [selectedDate]);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedClass) params.set("classId", selectedClass);
      params.set("from", (() => { const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString().split("T")[0]; })());
      params.set("to", selectedDate);
      const res = await apiFetch(`/api/admin/attendance?${params}`);
      if (!res.ok) throw new Error();
      const json = await res.json();
      setRecords(json.records ?? []);
    } catch { showToast(t.error, "err"); }
    finally { setLoading(false); }
  }, [selectedClass, selectedDate, showToast, t.error]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on view change
  useEffect(() => {
    loadClasses();
    loadStats();
    if (view === "record" && selectedClass) loadStudents(selectedClass);
    if (view === "history") loadHistory();
  }, [view, selectedClass, selectedDate, loadClasses, loadStats, loadStudents, loadHistory]);

  /* ── Save handler ──────────────────────────────────────── */
  const saveAttendance = async () => {
    if (!selectedClass || students.length === 0) return;
    setSaving(true);
    try {
      const recs = students.map((s) => ({
        studentId: s.id,
        status: marks[s.id] ?? "present",
        notes: notesMap[s.id] || undefined,
      }));
      const res = await apiFetch("/api/admin/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ classId: selectedClass, date: selectedDate, records: recs }),
      });
      if (!res.ok) throw new Error();
      showToast(t.saved, "ok");
      loadStats();
    } catch { showToast(t.error, "err"); }
    finally { setSaving(false); }
  };

  /* ── Status badge helper ───────────────────────────────── */
  const statusColor = (s: string) => {
    if (s === "present") return "bg-emerald-100 text-emerald-700";
    if (s === "absent") return "bg-red-100 text-red-700";
    if (s === "late") return "bg-amber-100 text-amber-700";
    if (s === "excused") return "bg-blue-100 text-blue-700";
    return "bg-slate-100 text-slate-600";
  };

  const statusIcon = (s: string) => {
    if (s === "present") return <Check size={14} />;
    if (s === "absent") return <X size={14} />;
    if (s === "late") return <Clock size={14} />;
    return <ShieldAlert size={14} />;
  };

  /* ── Render ────────────────────────────────────────────── */
  if (loading && view === "history") return <AttendanceSkeleton />;

  return (
    <section dir={ar ? "rtl" : "ltr"} className="space-y-6">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 z-50 rounded-xl px-5 py-3 text-sm font-bold shadow-xl ${toast.type === "ok" ? "bg-emerald-600 text-white" : "bg-red-600 text-white"}`}
          style={ar ? { left: 24 } : { right: 24 }}>
          {toast.msg}
        </div>
      )}

      {/* Header + tabs */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{t.title}</h1>
        <div className="flex gap-2 rounded-xl border border-white/80 bg-white/60 p-1 backdrop-blur-xl">
          {(["dashboard", "record", "history"] as const).map((v) => (
            <button key={v} onClick={() => setView(v)}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition ${view === v ? "bg-blue-700 text-white shadow-md" : "text-slate-600 hover:bg-white/80"}`}>
              {v === "dashboard" ? t.dashboard : v === "record" ? t.record : t.history}
            </button>
          ))}
        </div>
      </div>

      {/* ─── DASHBOARD VIEW ────────────────────────────── */}
      {view === "dashboard" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[
              { label: t.total, value: stats?.total ?? 0, color: "text-slate-800", icon: Users },
              { label: t.present, value: stats?.present ?? 0, color: "text-emerald-700", icon: Check },
              { label: t.absent, value: stats?.absent ?? 0, color: "text-red-700", icon: X },
              { label: t.late, value: stats?.late ?? 0, color: "text-amber-700", icon: Clock },
              { label: t.excused, value: stats?.excused ?? 0, color: "text-blue-700", icon: ShieldAlert },
              { label: t.percentage, value: `${stats?.percentage ?? 0}%`, color: "text-violet-700", icon: BarChart3 },
            ].map((c) => (
              <div key={c.label} className="yhms-glass-card rounded-2xl border border-white/90 bg-white/70 p-5 shadow-lg backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-500">{c.label}</p>
                  <span className="rounded-xl bg-gradient-to-br from-blue-100/90 to-red-100/70 p-2.5 text-blue-800"><c.icon size={18} /></span>
                </div>
                <p className={`mt-3 text-3xl font-extrabold ${c.color}`}>{c.value}</p>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-white/80 bg-white/65 p-6 shadow-xl backdrop-blur-xl">
            <p className="text-sm text-slate-500">{t.today}: {selectedDate}</p>
            <p className="mt-2 text-xs text-slate-400">{ar ? "\u0627\u0646\u062A\u0642\u0644 \u0625\u0644\u0649 \u00AB\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062D\u0636\u0648\u0631\u00BB \u0644\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062D\u0636\u0648\u0631 \u0644\u0641\u0635\u0644 \u0645\u0639\u064A\u0646." : "Switch to \u201CRecord Attendance\u201D to take attendance for a specific class."}</p>
          </div>
        </div>
      )}

      {/* ─── RECORD VIEW ───────────────────────────────── */}
      {view === "record" && (
        <div className="space-y-6">
          {/* Selectors */}
          <div className="flex flex-wrap gap-3">
            <select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}
              className="rounded-xl border border-white/80 bg-white/70 px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm backdrop-blur-xl">
              <option value="">{t.selectClass}</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-xl border border-white/80 bg-white/70 px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm backdrop-blur-xl" />
          </div>

          {/* Student list */}
          {selectedClass && (
            <div className="rounded-2xl border border-white/80 bg-white/65 p-5 shadow-xl backdrop-blur-xl">
              {students.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">{t.noStudents}</p>
              ) : (
                <>
                  <div className="mb-4 flex items-center justify-between">
                    <p className="text-sm font-bold text-slate-700">{students.length} {t.total}</p>
                    <button onClick={saveAttendance} disabled={saving}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-xs font-bold text-white shadow-md hover:bg-blue-800 disabled:opacity-50">
                      {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                      {t.save}
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {students.map((s) => {
                      const current = marks[s.id] ?? "present";
                      return (
                        <div key={s.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:gap-4">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-slate-800">{s.first_name} {s.last_name}</p>
                            <p className="text-xs text-slate-400">{s.admission_number}</p>
                          </div>
                          <div className="flex gap-1.5">
                            {STATUSES.map((st) => (
                              <button key={st} onClick={() => setMarks((prev) => ({ ...prev, [s.id]: st }))}
                                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${current === st ? statusColor(st) + " ring-2 ring-offset-1 ring-slate-300" : "bg-slate-50 text-slate-500 hover:bg-slate-100"}`}>
                                {statusIcon(st)} {t[st]}
                              </button>
                            ))}
                          </div>
                          <input type="text" placeholder={t.notes}
                            value={notesMap[s.id] ?? ""}
                            onChange={(e) => setNotesMap((prev) => ({ ...prev, [s.id]: e.target.value }))}
                            className="w-full rounded-lg border border-slate-200 bg-white/80 px-3 py-1.5 text-xs text-slate-600 sm:w-40" />
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* ─── HISTORY VIEW ──────────────────────────────── */}
      {view === "history" && (
        <div className="space-y-6">
          {/* Filters */}
          <div className="flex flex-wrap gap-3">
            <select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}
              className="rounded-xl border border-white/80 bg-white/70 px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm backdrop-blur-xl">
              <option value="">{t.allClasses}</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-xl border border-white/80 bg-white/70 px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm backdrop-blur-xl" />
          </div>

          {/* Records table */}
          <div className="overflow-hidden rounded-2xl border border-white/80 bg-white/65 shadow-xl backdrop-blur-xl">
            {records.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-400">{t.noRecords}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-white/50">
                      <th className={`px-4 py-3 text-start text-xs font-bold text-slate-500 ${ar ? "text-right" : ""}`}>{t.studentName}</th>
                      <th className={`px-4 py-3 text-start text-xs font-bold text-slate-500 ${ar ? "text-right" : ""}`}>{t.className}</th>
                      <th className={`px-4 py-3 text-start text-xs font-bold text-slate-500 ${ar ? "text-right" : ""}`}>{t.date}</th>
                      <th className={`px-4 py-3 text-start text-xs font-bold text-slate-500 ${ar ? "text-right" : ""}`}>{t.status}</th>
                      <th className={`px-4 py-3 text-start text-xs font-bold text-slate-500 ${ar ? "text-right" : ""}`}>{t.notes}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {records.map((r) => (
                      <tr key={r.id} className="hover:bg-white/40">
                        <td className="px-4 py-3 font-semibold text-slate-800">
                          {r.students ? `${r.students.first_name} ${r.students.last_name}` : r.student_id}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{r.classes?.name ?? "\u2014"}</td>
                        <td className="px-4 py-3 text-slate-500">{r.attendance_date}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${statusColor(r.status)}`}>
                            {statusIcon(r.status)} {t[r.status as StatusKey] ?? r.status}
                          </span>
                        </td>
                        <td className="max-w-[200px] truncate px-4 py-3 text-xs text-slate-400">{r.notes ?? "\u2014"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}