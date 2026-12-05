"use client";

import { useState, useEffect, useCallback } from "react";
import {
  FileBarChart,
  Download,
  Printer,
  Search,
  Filter,
  BookMarked,
  Repeat,
  ShieldAlert,
  GraduationCap,
  Award,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  RefreshCw
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";

interface Props {
  locale: string;
}

interface StudentReport {
  id: string;
  fullName: string;
  gender: string;
  className: string;
  hifz: {
    totalPages: number;
    totalAyahs: number;
    avgRating: number | null;
    activeTarget: string;
  };
  murajaah: {
    totalAyahs: number;
    mistakes: number;
    avgRating: number | null;
    weakJuzCount: number;
    activePlan: string;
  };
  risk: {
    level: string;
    score: number;
    flagsCount: number;
  };
}

interface ClassOption {
  id: string;
  name: string;
}

export default function ReportsCentre({ locale }: Props) {
  const isAr = locale === "ar";

  const [activeTab, setActiveTab] = useState<"executive" | "hifz" | "murajaah" | "risk">("executive");
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>("");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [data, setData] = useState<{
    summary: {
      totalStudents: number;
      totalHifzPages: number;
      totalMurajaahAyahs: number;
      averageHifzScore: number;
      averageMurajaahScore: number;
      riskBreakdown: { high: number; medium: number; low: number; clear: number };
    };
    students: StudentReport[];
  } | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  // Load Classes Filter Options
  useEffect(() => {
    async function loadClasses() {
      try {
        const res = await apiFetch("/api/admin/classes");
        const json = await res.json();
        if (json.ok && Array.isArray(json.classes)) {
          setClasses(json.classes.map((c: any) => ({ id: c.id, name: c.name })));
        }
      } catch (e) {
        console.error("Failed to load classes", e);
      }
    }
    loadClasses();
  }, []);

  // Fetch Report Data
  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (selectedClass) params.set("classId", selectedClass);
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);
      if (searchQuery) params.set("search", searchQuery);

      const res = await apiFetch(`/api/admin/reports?${params.toString()}`);
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || "Failed to fetch reports");

      setData(json);
    } catch (e: any) {
      setError(e.message || "Error loading report data");
    } finally {
      setLoading(false);
    }
  }, [selectedClass, dateFrom, dateTo, searchQuery]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  // CSV Export Handler
  const exportToCSV = () => {
    if (!data || !data.students) return;

    let csvContent = "\uFEFF"; // UTF-8 BOM for Excel Arabic support

    if (activeTab === "hifz") {
      csvContent += isAr
        ? "الطالب,الفصل,إجمالي الصفحات,إجمالي الآيات,متوسط التقييم,الهدف الحالي\n"
        : "Student,Class,Total Pages,Total Ayahs,Average Rating,Active Target\n";
      data.students.forEach((s) => {
        csvContent += `"${s.fullName}","${s.className}",${s.hifz.totalPages},${s.hifz.totalAyahs},${s.hifz.avgRating || "-"},"${s.hifz.activeTarget}"\n`;
      });
    } else if (activeTab === "murajaah") {
      csvContent += isAr
        ? "الطالب,الفصل,آيات المراجعة,الأخطاء,متوسط التقييم,الأجزاء الضعيفة,الخطة الحالية\n"
        : "Student,Class,Revised Ayahs,Mistakes,Average Rating,Weak Juz Count,Active Plan\n";
      data.students.forEach((s) => {
        csvContent += `"${s.fullName}","${s.className}",${s.murajaah.totalAyahs},${s.murajaah.mistakes},${s.murajaah.avgRating || "-"},${s.murajaah.weakJuzCount},"${s.murajaah.activePlan}"\n`;
      });
    } else if (activeTab === "risk") {
      csvContent += isAr
        ? "الطالب,الفصل,مستوى المخاطرة,درجة المخاطرة,عدد التنبيهات\n"
        : "Student,Class,Risk Level,Risk Score,Flags Count\n";
      data.students.forEach((s) => {
        csvContent += `"${s.fullName}","${s.className}","${s.risk.level.toUpperCase()}",${s.risk.score},${s.risk.flagsCount}\n`;
      });
    } else {
      // Executive Comprehensive
      csvContent += isAr
        ? "الطالب,الفصل,صفحات الحفظ,آيات المراجعة,تقييم الحفظ,تقييم المراجعة,مستوى المخاطرة\n"
        : "Student,Class,Hifz Pages,Murajaah Ayahs,Hifz Rating,Murajaah Rating,Risk Level\n";
      data.students.forEach((s) => {
        csvContent += `"${s.fullName}","${s.className}",${s.hifz.totalPages},${s.murajaah.totalAyahs},${s.hifz.avgRating || "-"},${s.murajaah.avgRating || "-"},"${s.risk.level.toUpperCase()}"\n`;
      });
    }

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `YHMS_Report_${activeTab}_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 print:p-0 print:bg-white">
      {/* Printable Header */}
      <div className="hidden print:block mb-6 border-b pb-4 text-center">
        <h1 className="text-2xl font-bold text-slate-900">
          {isAr ? "مركز التقارير والتحليلات - نظام الهداية للحفظ والمراجعة" : "Reports & Analytics Centre - Al-Hidayah Hifz Management"}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {isAr ? `تاريخ التقرير: ${new Date().toLocaleDateString("ar-SA")}` : `Report Date: ${new Date().toLocaleDateString()}`}
        </p>
      </div>

      {/* Top Header & Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-md shadow-blue-500/20">
              <FileBarChart size={22} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {isAr ? "مركز التقارير والتحليلات الشاملة" : "Reports & Analytics Centre"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? "تقارير منفصلة ومفصلة للحفظ الجديد والمراجعة اليومية والتنبؤ الذكي"
                  : "Isolated, detailed analytics for New Hifz, Muraja'ah Revision, and Smart Risk Assessment"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportToCSV}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download size={14} className="text-emerald-600" />
            {isAr ? "تصدير CSV / Excel" : "Export CSV"}
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700"
          >
            <Printer size={14} />
            {isAr ? "طباعة / PDF" : "Print / PDF"}
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      {data?.summary && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 print:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{isAr ? "إجمالي الطلاب" : "Active Students"}</span>
              <GraduationCap size={18} className="text-blue-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">{data.summary.totalStudents}</p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{isAr ? "صفحات الحفظ" : "Hifz Pages"}</span>
              <BookMarked size={18} className="text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">{data.summary.totalHifzPages}</p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{isAr ? "آيات المراجعة" : "Revised Ayahs"}</span>
              <Repeat size={18} className="text-indigo-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">{data.summary.totalMurajaahAyahs}</p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{isAr ? "معدل الحفظ" : "Avg Hifz Rating"}</span>
              <Award size={18} className="text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">{data.summary.averageHifzScore || "-"}</p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{isAr ? "معدل المراجعة" : "Avg Revision"}</span>
              <CheckCircle2 size={18} className="text-cyan-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">{data.summary.averageMurajaahScore || "-"}</p>
          </div>

          <div className="rounded-2xl border border-red-200/80 bg-red-50/50 p-4 shadow-sm dark:border-red-900/40 dark:bg-red-950/20">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-red-600 dark:text-red-400">{isAr ? "عالي المخاطر" : "High Risk"}</span>
              <ShieldAlert size={18} className="text-red-600 dark:text-red-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-red-700 dark:text-red-400">{data.summary.riskBreakdown.high}</p>
          </div>
        </div>
      )}

      {/* Tabs & Filters Bar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 print:hidden space-y-4">
        {/* Module Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          <button
            onClick={() => setActiveTab("executive")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === "executive"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            {isAr ? "الملخص التنفيذي" : "Executive Overview"}
          </button>
          <button
            onClick={() => setActiveTab("hifz")}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === "hifz"
                ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            <BookMarked size={14} />
            {isAr ? "تقرير الحفظ الجديد (Hifz)" : "Hifz Track Report"}
          </button>
          <button
            onClick={() => setActiveTab("murajaah")}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === "murajaah"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            <Repeat size={14} />
            {isAr ? "تقرير المراجعة (Muraja'ah)" : "Muraja'ah Track Report"}
          </button>
          <button
            onClick={() => setActiveTab("risk")}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === "risk"
                ? "bg-rose-600 text-white shadow-md shadow-rose-600/20"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            <ShieldAlert size={14} />
            {isAr ? "تقرير المخاطر والتنبيها " : "Risk Assessment Report"}
          </button>
        </div>

        {/* Filter Controls */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-2.5 text-slate-400 rtl:right-3 rtl:left-auto" />
            <input
              type="text"
              placeholder={isAr ? "بحث باسم الطالب..." : "Search student name..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none rtl:pr-9 rtl:pl-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-xs text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">{isAr ? "جميع الفصول" : "All Classes"}</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-xs text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-xs text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Main Data Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400">
            <RefreshCw size={24} className="animate-spin text-blue-600 mb-2" />
            <p className="text-xs">{isAr ? "جاري تحميل بيانات التقرير..." : "Loading report data..."}</p>
          </div>
        ) : error ? (
          <div className="p-6 text-center text-xs text-red-600">
            <AlertTriangle size={24} className="mx-auto mb-2 text-red-500" />
            {error}
          </div>
        ) : !data || data.students.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            {isAr ? "لا توجد سجلات مطابقة للفلاتر المحددة." : "No records match the selected filters."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs text-slate-700 dark:text-slate-300">
              <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 text-start font-semibold">{isAr ? "الطالب" : "Student"}</th>
                  <th className="px-4 py-3 text-start font-semibold">{isAr ? "الفصل" : "Class"}</th>

                  {activeTab === "hifz" && (
                    <>
                      <th className="px-4 py-3 text-start font-semibold">{isAr ? "الصفحات المنجزة" : "Hifz Pages"}</th>
                      <th className="px-4 py-3 text-start font-semibold">{isAr ? "عدد الآيات" : "Ayahs"}</th>
                      <th className="px-4 py-3 text-start font-semibold">{isAr ? "متوسط التقييم" : "Avg Score"}</th>
                      <th className="px-4 py-3 text-start font-semibold">{isAr ? "الهدف النشط" : "Active Target"}</th>
                    </>
                  )}

                  {activeTab === "murajaah" && (
                    <>
                      <th className="px-4 py-3 text-start font-semibold">{isAr ? "آيات المراجعة" : "Revised Ayahs"}</th>
                      <th className="px-4 py-3 text-start font-semibold">{isAr ? "الأخطاء" : "Mistakes"}</th>
                      <th className="px-4 py-3 text-start font-semibold">{isAr ? "متوسط التقييم" : "Avg Score"}</th>
                      <th className="px-4 py-3 text-start font-semibold">{isAr ? "أجزاء تحتاج تثبيت" : "Weak Juz"}</th>
                      <th className="px-4 py-3 text-start font-semibold">{isAr ? "خطة المراجعة" : "Active Plan"}</th>
                    </>
                  )}

                  {activeTab === "risk" && (
                    <>
                      <th className="px-4 py-3 text-start font-semibold">{isAr ? "مستوى المخاطرة" : "Risk Level"}</th>
                      <th className="px-4 py-3 text-start font-semibold">{isAr ? "درجة المخاطرة" : "Risk Score"}</th>
                      <th className="px-4 py-3 text-start font-semibold">{isAr ? "التنبيها  النشطة" : "Active Flags"}</th>
                    </>
                  )}

                  {activeTab === "executive" && (
                    <>
                      <th className="px-4 py-3 text-start font-semibold">{isAr ? "صفحات الحفظ" : "Hifz Pages"}</th>
                      <th className="px-4 py-3 text-start font-semibold">{isAr ? "آيات المراجعة" : "Muraja'ah Ayahs"}</th>
                      <th className="px-4 py-3 text-start font-semibold">{isAr ? "تقييم الحفظ" : "Hifz Score"}</th>
                      <th className="px-4 py-3 text-start font-semibold">{isAr ? "تقييم المراجعة" : "Revision Score"}</th>
                      <th className="px-4 py-3 text-start font-semibold">{isAr ? "حالة المخاطرة" : "Risk Category"}</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.students.map((st) => (
                  <tr key={st.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                      {st.fullName}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{st.className}</td>

                    {activeTab === "hifz" && (
                      <>
                        <td className="px-4 py-3 font-bold text-emerald-600">{st.hifz.totalPages}</td>
                        <td className="px-4 py-3">{st.hifz.totalAyahs}</td>
                        <td className="px-4 py-3 font-medium">{st.hifz.avgRating ? `${st.hifz.avgRating} / 5` : "-"}</td>
                        <td className="px-4 py-3 text-slate-500">{st.hifz.activeTarget}</td>
                      </>
                    )}

                    {activeTab === "murajaah" && (
                      <>
                        <td className="px-4 py-3 font-bold text-indigo-600">{st.murajaah.totalAyahs}</td>
                        <td className="px-4 py-3 text-rose-600 font-semibold">{st.murajaah.mistakes}</td>
                        <td className="px-4 py-3 font-medium">{st.murajaah.avgRating ? `${st.murajaah.avgRating} / 5` : "-"}</td>
                        <td className="px-4 py-3">
                          {st.murajaah.weakJuzCount > 0 ? (
                            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                              {st.murajaah.weakJuzCount} {isAr ? "أجزاء" : "Juz"}
                            </span>
                          ) : (
                            <span className="text-slate-400">0</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-500">{st.murajaah.activePlan}</td>
                      </>
                    )}

                    {activeTab === "risk" && (
                      <>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              st.risk.level === "high"
                                ? "bg-red-100 text-red-700"
                                : st.risk.level === "medium"
                                ? "bg-amber-100 text-amber-700"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {st.risk.level.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold">{st.risk.score} / 100</td>
                        <td className="px-4 py-3 text-slate-500">{st.risk.flagsCount}</td>
                      </>
                    )}

                    {activeTab === "executive" && (
                      <>
                        <td className="px-4 py-3 font-semibold text-emerald-600">{st.hifz.totalPages}</td>
                        <td className="px-4 py-3 font-semibold text-indigo-600">{st.murajaah.totalAyahs}</td>
                        <td className="px-4 py-3">{st.hifz.avgRating ? `${st.hifz.avgRating} / 5` : "-"}</td>
                        <td className="px-4 py-3">{st.murajaah.avgRating ? `${st.murajaah.avgRating} / 5` : "-"}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              st.risk.level === "high"
                                ? "bg-red-100 text-red-700"
                                : st.risk.level === "medium"
                                ? "bg-amber-100 text-amber-700"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {st.risk.level.toUpperCase()}
                          </span>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}