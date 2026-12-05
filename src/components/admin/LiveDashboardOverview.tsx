"use client";
import { HifzProgressChart } from "@/components/admin/HifzProgressChart";
import { MurajaahActivityChart } from "@/components/admin/MurajaahActivityChart";
import { JuzStabilityHeatmap } from "@/components/admin/JuzStabilityHeatmap";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle, Building2, GraduationCap, RefreshCw, ShieldCheck,
  Users, BookOpen, CalendarCheck, ClipboardList, FileBarChart
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api-client";

type Props = {
  locale: string;
  onOpenModule: (key: "students" | "teachers" | "parents" | "admins" | "schools" | "classes" | "attendance" | "assignments" | "reports") => void;
};

type DailyPoint = { label: string; students: number; teachers: number };

/* ---------- main component ---------- */
export default function LiveDashboardOverview({ locale, onOpenModule }: Props) {
  const ar = locale === "ar";
  const db = getSupabaseBrowserClient();

  const [studentCount, setStudentCount] = useState<number | null>(null);
  const [teacherCount, setTeacherCount] = useState<number | null>(null);
  const [parentCount, setParentCount] = useState<number | null>(null);
  const [schoolCount, setSchoolCount] = useState<number | null>(null);
  const [adminCount, setAdminCount] = useState<number | null>(null);
  const [classCount, setClassCount] = useState<number | null>(null);
  const [trend, setTrend] = useState<DailyPoint[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [analyticsData, setAnalyticsData] = useState<{ timeSeries: any[]; juzStability: Record<number, any> }>({
    timeSeries: [],
    juzStability: {},
  });

  useEffect(() => {
    async function loadCharts() {
      try {
        const res = await apiFetch("/api/admin/analytics/charts?days=14");
        const json = await res.json();
        if (json.ok) {
          setAnalyticsData({
            timeSeries: json.timeSeries || [],
            juzStability: json.juzStability || {},
          });
        }
      } catch (err) {
        console.error("Failed to load chart analytics", err);
      }
    }
    loadCharts();
  }, []);

  /* race-condition guard: incrementing sequence number */
  const seqRef = useRef(0);

  const text = ar ? {
    eyebrow: "\u0628\u064A\u0627\u0646\u0627\u062A \u0645\u0628\u0627\u0634\u0631\u0629 \u0645\u0646 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A",
    title: "\u0646\u0638\u0631\u0629 \u0639\u0627\u0645\u0629 \u0639\u0644\u0649 \u0644\u0648\u062D\u0629 \u0627\u0644\u062A\u062D\u0643\u0645",
    description: "\u062A\u0639\u0631\u0636 \u0647\u0630\u0647 \u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u0623\u0631\u0642\u0627\u0645 \u0627\u0644\u062D\u0642\u064A\u0642\u064A\u0629 \u0645\u0646 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0641\u0642\u0637.",
    students: "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0637\u0644\u0627\u0628",
    studentsNote: "\u0633\u062C\u0644\u0627\u062A \u0627\u0644\u0637\u0644\u0627\u0628 \u063A\u064A\u0631 \u0627\u0644\u0645\u0624\u0631\u0634\u0641\u0629",
    teachers: "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0645\u0639\u0644\u0645\u064A\u0646",
    teachersNote: "\u0633\u062C\u0644\u0627\u062A \u0627\u0644\u0645\u0639\u0644\u0645\u064A\u0646 \u063A\u064A\u0631 \u0627\u0644\u0645\u0624\u0631\u0634\u0641\u0629",
    parentsNote: "\u0633\u062C\u0644\u0627\u062A \u0623\u0648\u0644\u064A\u0627\u0621 \u0627\u0644\u0623\u0645\u0648\u0631 \u063A\u064A\u0631 \u0627\u0644\u0645\u0624\u0631\u0634\u0641\u0629",
    notConnected: "\u063A\u064A\u0631 \u0645\u062A\u0635\u0644",
    refresh: "\u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A",
    retry: "\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629",
    quick: "\u0627\u0644\u0648\u0635\u0648\u0644 \u0627\u0644\u0633\u0631\u064A\u0639",
    addStudent: "\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0637\u0644\u0627\u0628",
    schools: "\u0627\u0644\u0645\u062F\u0627\u0631\u0633",
    schoolsNote: "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0645\u062F\u0627\u0631\u0633 \u0627\u0644\u0645\u0633\u062C\u0644\u0629",
    admins: "\u0627\u0644\u0645\u0633\u0624\u0648\u0644\u0648\u0646",
    adminsNote: "\u0627\u0644\u0645\u0633\u0624\u0648\u0644\u0648\u0646 \u0627\u0644\u0646\u0634\u0637\u0648\u0646",
    parents: "\u0623\u0648\u0644\u064A\u0627\u0621 \u0627\u0644\u0623\u0645\u0648\u0631",
    classes: "\u0627\u0644\u0641\u0635\u0648\u0644 \u0648\u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0627\u062A",
    classesNote: "\u0627\u0644\u0641\u0635\u0648\u0644 \u0627\u0644\u0646\u0634\u0637\u0629",
    attendance: "\u0627\u0644\u062D\u0636\u0648\u0631",
    assignments: "\u0627\u0644\u0648\u0627\u062C\u0628\u0627\u062A",
    reports: "\u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631",
    live: "\u0628\u064A\u0627\u0646\u0627\u062A \u0645\u0628\u0627\u0634\u0631\u0629",
    loading: "\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u062D\u0645\u064A\u0644...",
    errorTitle: "\u062A\u0639\u0630\u0631 \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A",
    chartTitle: "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0637\u0644\u0627\u0628 \u0648\u0627\u0644\u0645\u0639\u0644\u0645\u064A\u0646 \u062E\u0644\u0627\u0644 \u0622\u062E\u0631 7 \u0623\u064A\u0627\u0645",
    chartNote: "\u0627\u0644\u0623\u0639\u062F\u0627\u062F \u062A\u0645\u062B\u0644 \u0627\u0644\u0633\u062C\u0644\u0627\u062A \u0627\u0644\u0645\u0646\u0634\u0623\u0629 \u0641\u064A \u0643\u0644 \u064A\u0648\u0645.",
    updated: "\u0622\u062E\u0631 \u062A\u062D\u062F\u064A\u062B",
    noTrend: "\u0644\u0627 \u062A\u0648\u062C\u062F \u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0641\u064A \u0627\u0644\u0641\u062A\u0631\u0629 \u0627\u0644\u0645\u062D\u062F\u062F\u0629.",
    studentsSeries: "\u0627\u0644\u0637\u0644\u0627\u0628",
    teachersSeries: "\u0627\u0644\u0645\u0639\u0644\u0645\u0648\u0646",
    countError: "\u062A\u0639\u0630\u0631 \u062A\u062D\u0645\u064A\u0644 \u0628\u0639\u0636 \u0623\u0631\u0642\u0627\u0645 \u0644\u0648\u062D\u0629 \u0627\u0644\u062A\u062D\u0643\u0645.",
    dbMissing: "\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u063A\u064A\u0631 \u0645\u0643\u062A\u0645\u0644\u0629.",
    schoolNotFound: "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0633\u062C\u0644 \u0627\u0644\u0645\u062F\u0631\u0633\u0629."
  } : {
    eyebrow: "LIVE DATABASE DATA",
    title: "Dashboard overview",
    description: "This page displays real database figures only. Unconnected modules do not show sample numbers.",
    students: "Total students",
    studentsNote: "Non-archived student records",
    teachers: "Total teachers",
    teachersNote: "Non-archived teacher records",
    parentsNote: "Non-archived parent records",
    notConnected: "Not connected",
    refresh: "Refresh data",
    retry: "Try again",
    quick: "Quick access",
    addStudent: "Manage students",
    schools: "Schools",
    schoolsNote: "Total registered schools",
    admins: "Administrators",
    adminsNote: "Active administrators",
    parents: "Parents",
    classes: "Classes & groups",
    classesNote: "Active classes",
    attendance: "Attendance",
    assignments: "Assignments",
    reports: "Reports",
    live: "Live data",
    loading: "Loading...",
    errorTitle: "Unable to load dashboard data",
    chartTitle: "Student and teacher registrations \u2014 last 7 days",
    chartNote: "Counts represent records created on each day.",
    updated: "Last updated",
    noTrend: "No registrations were found in this period.",
    studentsSeries: "Students",
    teachersSeries: "Teachers",
    countError: "Some dashboard figures could not be loaded.",
    dbMissing: "Database configuration is missing.",
    schoolNotFound: "The configured school record was not found."
  };

  /* ---------- data loader with race-condition guard ---------- */
  const load = useCallback(async (showSpinner = true) => {
    const seq = ++seqRef.current;
    if (showSpinner) setLoading(true);
    setError("");

    if (!db) {
      setError(ar ? text.dbMissing : "Database configuration is missing.");
      setStudentCount(null); setTeacherCount(null); setParentCount(null);
      setSchoolCount(null); setAdminCount(null); setClassCount(null);
      setTrend([]); setLoading(false);
      return;
    }

    try {
      const { data: school, error: schoolErr } = await db
        .from("schools").select("id").eq("code", "YHMS-001").maybeSingle();
      if (seq !== seqRef.current) return;
      if (schoolErr) throw schoolErr;
      if (!school) throw new Error(ar ? text.schoolNotFound : "The configured school record was not found.");

      const [sR, tR, pR, scR, aR, clR, sdR, tdR] = await Promise.all([
        db.from("students").select("id", { count: "exact", head: true }).eq("school_id", school.id).is("archived_at", null),
        db.from("teachers").select("id", { count: "exact", head: true }).eq("school_id", school.id).is("archived_at", null),
        db.from("parents").select("id", { count: "exact", head: true }).eq("school_id", school.id).is("archived_at", null),
        db.from("schools").select("id", { count: "exact", head: true }),
        db.from("administrator_profiles").select("user_id", { count: "exact", head: true }).eq("status", "active"),
        db.from("classes").select("id", { count: "exact", head: true }).eq("school_id", school.id).is("archived_at", null),
        db.from("students").select("created_at").eq("school_id", school.id).is("archived_at", null).gte("created_at", new Date(Date.now() - 6 * 86400000).toISOString()),
        db.from("teachers").select("created_at").eq("school_id", school.id).is("archived_at", null).gte("created_at", new Date(Date.now() - 6 * 86400000).toISOString()),
      ]);
      if (seq !== seqRef.current) return;

      if (sR.error) throw sR.error;
      if (tR.error) throw tR.error;
      if (pR.error) throw pR.error;

      setStudentCount(sR.count ?? 0);
      setTeacherCount(tR.count ?? 0);
      setParentCount(pR.count ?? 0);
      setSchoolCount(scR.count ?? 0);
      setAdminCount(aR.count ?? 0);
      setClassCount(clR.error ? null : (clR.count ?? 0));

      const days: DailyPoint[] = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i));
        return { label: new Intl.DateTimeFormat(ar ? "ar" : "en", { weekday: "short", day: "numeric" }).format(d), students: 0, teachers: 0 };
      });
      const dayKey = (v: string) => { const d = new Date(v); return d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate(); };
      const dateKeys = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i)); return dayKey(d.toISOString()); });
      for (const r of sdR.data ?? []) { if (!r.created_at) continue; const k = dayKey(r.created_at); const idx = dateKeys.indexOf(k); if (idx >= 0) days[idx].students++; }
      for (const r of tdR.data ?? []) { if (!r.created_at) continue; const k = dayKey(r.created_at); const idx = dateKeys.indexOf(k); if (idx >= 0) days[idx].teachers++; }
      setTrend(days);

      if (sdR.error || tdR.error) setError(text.countError);
      setLastUpdated(new Date());
    } catch (e) {
      if (seq !== seqRef.current) return;
      console.error("loadDashboardOverview:", e);
      setError(e instanceof Error ? e.message : text.countError);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, [db, ar, text.countError, text.dbMissing, text.schoolNotFound]);

  /* ---------- realtime + polling ---------- */
  useEffect(() => {
    queueMicrotask(() => { void load(); });
    if (!db) return;

    const channel = db.channel("yhms-dashboard-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "students" }, () => { void load(false); })
      .on("postgres_changes", { event: "*", schema: "public", table: "teachers" }, () => { void load(false); })
      .on("postgres_changes", { event: "*", schema: "public", table: "parents" }, () => { void load(false); })
      .on("postgres_changes", { event: "*", schema: "public", table: "classes" }, () => { void load(false); })
      .subscribe();

    const timer = window.setInterval(() => { void load(false); }, 30000);
    const onFocus = () => { void load(false); };
    window.addEventListener("focus", onFocus);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      void db.removeChannel(channel);
    };
  }, [db, load]);

  /* ---------- card definitions ---------- */
  const connectedKeys = new Set(["students", "teachers", "parents", "schools", "admins", "classes"]);

  const cards = [
    { key: "students" as const, label: text.students, note: text.studentsNote, icon: GraduationCap, count: studentCount },
    { key: "teachers" as const, label: text.teachers, note: text.teachersNote, icon: Users, count: teacherCount },
    { key: "parents" as const, label: text.parents, note: text.parentsNote, icon: Users, count: parentCount },
    { key: "schools" as const, label: text.schools, note: text.schoolsNote, icon: Building2, count: schoolCount },
    { key: "admins" as const, label: text.admins, note: text.adminsNote, icon: ShieldCheck, count: adminCount },
    { key: "classes" as const, label: text.classes, note: text.classesNote, icon: BookOpen, count: classCount },
    { key: "attendance" as const, label: text.attendance, note: text.notConnected, icon: CalendarCheck, count: null },
    { key: "assignments" as const, label: text.assignments, note: text.notConnected, icon: ClipboardList, count: null },
    { key: "reports" as const, label: text.reports, note: text.notConnected, icon: FileBarChart, count: null },
  ];

  const maxValue = Math.max(1, ...trend.flatMap((p) => [p.students, p.teachers]));

  /* ---------- render ---------- */
  return (
    <section dir={ar ? "rtl" : "ltr"} className="space-y-7">
      {/* header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-blue-600">{text.eyebrow}</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{text.title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{text.description}</p>
          {lastUpdated && (
            <p className="mt-2 text-xs text-slate-400">
              {text.updated}: {lastUpdated.toLocaleTimeString(ar ? "ar" : "en", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
            </p>
          )}
        </div>
        <button type="button" onClick={() => { void load(); }} disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50">
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> {text.refresh}
        </button>
      </div>

      {/* error banner */}
      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="font-bold">{text.errorTitle}</p>
            <p className="mt-1 break-words">{error}</p>
            <button type="button" onClick={() => { void load(); }} className="mt-2 font-bold underline">{text.retry}</button>
          </div>
        </div>
      )}

      {/* KPI cards â€” 9 cards, 3-column grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card, i) => {
          const Icon = card.icon;
          const connected = card.count !== null;
          return (
            <button type="button" key={card.key}
              onClick={() => { if (connectedKeys.has(card.key)) onOpenModule(card.key as Parameters<typeof onOpenModule>[0]); }}
              style={{ "--card-index": i } as React.CSSProperties}
              className={`yhms-glass-card yhms-card-animate rounded-2xl border p-5 text-start shadow-lg shadow-slate-900/[0.03] backdrop-blur-xl transition duration-200 ${
                connected
                  ? "cursor-pointer border-white/90 bg-white/70 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-white/90 hover:shadow-xl hover:shadow-blue-900/[0.07] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200"
                  : "cursor-default border-white/70 bg-white/50"
              }`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-500">{card.label}</p>
                  <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
                    {card.count === null ? "\u2014" : card.count}
                  </p>
                </div>
                <span className={`rounded-xl p-3 ${connected ? "bg-gradient-to-br from-blue-100/90 to-red-100/70 text-blue-800" : "bg-white/70 text-slate-500"}`}>
                  <Icon size={21} />
                </span>
              </div>
              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <span className="text-xs text-slate-400">{card.note}</span>
                {connected && !loading && <span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">{text.live}</span>}
              </div>
            </button>
          );
        })}
      </div>

      {/* 7-day trend chart */}
      <section className="yhms-glass-panel rounded-2xl border border-white/80 bg-white/65 p-5 shadow-xl shadow-slate-900/[0.04] backdrop-blur-xl sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900">{text.chartTitle}</h2>
            <p className="mt-1 text-xs text-slate-500">{text.chartNote}</p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs">
            <span className="inline-flex items-center gap-2 text-slate-600"><span className="h-2.5 w-2.5 rounded-full bg-blue-600" />{text.studentsSeries}</span>
            <span className="inline-flex items-center gap-2 text-slate-600"><span className="h-2.5 w-2.5 rounded-full bg-rose-500" />{text.teachersSeries}</span>
          </div>
        </div>
        {trend.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">{loading ? text.loading : text.noTrend}</p>
        ) : (
          <div className="mt-6 grid grid-cols-7 gap-2 sm:gap-4" role="img" aria-label={text.chartTitle}>
            {trend.map((point, index) => (
              <div key={point.label + "-" + index} className="flex min-w-0 flex-col items-center gap-2">
                <div className="flex h-40 w-full items-end justify-center gap-1 rounded-lg bg-slate-50/70 px-1 pt-2">
                  <div title={text.studentsSeries + ": " + point.students}
                    className="w-1/3 max-w-5 rounded-t-md bg-blue-600 transition-all duration-500"
                    style={{ height: (point.students === 0 ? 2 : Math.max(5, (point.students / maxValue) * 100)) + "%" }} />
                  <div title={text.teachersSeries + ": " + point.teachers}
                    className="w-1/3 max-w-5 rounded-t-md bg-rose-500 transition-all duration-500"
                    style={{ height: (point.teachers === 0 ? 2 : Math.max(5, (point.teachers / maxValue) * 100)) + "%" }} />
                </div>
                <span className="text-center text-[10px] text-slate-500">{point.label}</span>
                <span className="text-[10px] font-semibold text-slate-600">{point.students} / {point.teachers}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* quick access */}
      <section className="yhms-glass-panel rounded-2xl border border-white/80 bg-white/65 p-5 shadow-xl shadow-slate-900/[0.04] backdrop-blur-xl sm:p-6">
        <h2 className="font-bold text-slate-900">{text.quick}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <button type="button" onClick={() => onOpenModule("students")}
            className="flex items-center gap-3 rounded-xl border border-blue-200/60 bg-white/55 p-4 text-start shadow-sm transition hover:border-blue-300 hover:bg-white/90 hover:shadow-md">
            <GraduationCap size={20} className="text-blue-700" />
            <span className="text-sm font-semibold text-slate-700">{text.addStudent}</span>
          </button>
          <button type="button" onClick={() => onOpenModule("teachers")}
            className="flex items-center gap-3 rounded-xl border border-white/80 bg-white/50 p-4 text-start shadow-sm transition hover:border-blue-200 hover:bg-white/85 hover:shadow-md">
            <Users size={20} className="text-slate-600" />
            <span className="text-sm font-semibold text-slate-700">{text.teachers}</span>
          </button>
          <button type="button" onClick={() => onOpenModule("attendance")}
            className="flex items-center gap-3 rounded-xl border border-white/80 bg-white/50 p-4 text-start shadow-sm transition hover:border-blue-200 hover:bg-white/85 hover:shadow-md">
            <CalendarCheck size={20} className="text-slate-600" />
            <span className="text-sm font-semibold text-slate-700">{text.attendance}</span>
          </button>
          <button type="button" onClick={() => onOpenModule("reports")}
            className="flex items-center gap-3 rounded-xl border border-white/80 bg-white/50 p-4 text-start shadow-sm transition hover:border-blue-200 hover:bg-white/85 hover:shadow-md">
            <FileBarChart size={20} className="text-slate-600" />
            <span className="text-sm font-semibold text-slate-700">{text.reports}</span>
          </button>
        </div>
      </section>
    </section>
  );
}
