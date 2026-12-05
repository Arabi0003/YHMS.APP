"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Building2,
  GraduationCap,
  Users,
  ShieldCheck,
  BookMarked,
  Repeat,
  ShieldAlert,
  Printer,
  Download,
  RefreshCw,
  Search,
  ChevronRight,
  ChevronLeft,
  Activity,
  AlertTriangle
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";

interface Props {
  locale: string;
}

export default function SuperAdminCommandCentre({ locale }: Props) {
  const isAr = locale === "ar";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<{
    organization: {
      totalSchools: number;
      activeSchools: number;
      pendingSchools: number;
      totalStudents: number;
      totalTeachers: number;
      totalParents: number;
      totalClasses: number;
    };
    academicPerformance: {
      totalHifzPages: number;
      totalHifzAyahs: number;
      totalMurajaahAyahs: number;
      totalMurajaahMistakes: number;
    };
    alerts: {
      openAlertsCount: number;
    };
    schoolsList: Array<{
      id: string;
      name: string;
      code: string;
      status: string;
      created_at: string;
    }>;
  } | null>(null);

  const [searchQuery, setSearchQuery] = useState("");

  const fetchSuperData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch("/api/admin/super/overview");
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || "Failed to load command centre data");
      setData(json);
    } catch (err: any) {
      setError(err.message || "Error loading super admin data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSuperData();
  }, [fetchSuperData]);

  const handlePrint = () => {
    window.print();
  };

  const exportCSV = () => {
    if (!data) return;
    let csv = "\uFEFF";
    csv += isAr
      ? "المدرسة,الكود,الحالة,تاريخ التسجيل\n"
      : "School Name,Code,Status,Created At\n";

    data.schoolsList.forEach((s) => {
      csv += `"${s.name}","${s.code}","${s.status}","${s.created_at}"\n`;
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `YHMS_Super_Admin_Schools_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  };

  const filteredSchools = (data?.schoolsList || []).filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 print:p-0 print:bg-white">
      {/* Printable Header */}
      <div className="hidden print:block border-b pb-4 text-center">
        <h1 className="text-2xl font-bold text-slate-900">
          {isAr ? "مركز قيادة المشرف العام - نظام الهداية للحفظ والمراجعة" : "Super Administrator Command Centre - YHMS Platform"}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {isAr ? `تاريخ التقرير: ${new Date().toLocaleDateString("ar-SA")}` : `Report Date: ${new Date().toLocaleDateString()}`}
        </p>
      </div>

      {/* Top Action Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-blue-700 text-white shadow-md shadow-indigo-600/20">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {isAr ? "مركز قيادة المشرف العام للمؤسسة" : "Super Administrator Command Centre"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAr ? "مراقبة شاملة لجميع المدارس المسجلة والأداء الأكاديمي والتنبيهات المبكرة" : "Institutional multi-school monitoring, global academic intelligence & system health"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchSuperData}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            {isAr ? "تحديث البيانات" : "Refresh"}
          </button>
          <button
            onClick={exportCSV}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <Download size={14} className="text-emerald-600" />
            {isAr ? "تصدير البيانات" : "Export CSV"}
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700"
          >
            <Printer size={14} />
            {isAr ? "طباعة التقرير الشامل" : "Print Global Dashboard"}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-slate-400">
          <RefreshCw size={28} className="animate-spin text-indigo-600 mb-2" />
          <p className="text-xs font-medium">{isAr ? "جاري تحميل بيانات المؤسسة..." : "Loading organization metrics..."}</p>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-xs text-rose-700">
          <AlertTriangle size={24} className="mx-auto mb-2 text-rose-600" />
          {error}
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* Executive Global KPI Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7 print:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{isAr ? "إجمالي المدارس" : "Total Schools"}</span>
                <Building2 size={16} className="text-indigo-600" />
              </div>
              <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">{data.organization.totalSchools}</p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{isAr ? "إجمالي الطلاب" : "Total Students"}</span>
                <GraduationCap size={16} className="text-blue-600" />
              </div>
              <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">{data.organization.totalStudents}</p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{isAr ? "المعلمون" : "Teachers"}</span>
                <Users size={16} className="text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">{data.organization.totalTeachers}</p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{isAr ? "أولياء الأمور" : "Parents"}</span>
                <Users size={16} className="text-purple-600" />
              </div>
              <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">{data.organization.totalParents}</p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{isAr ? "صفحات الحفظ" : "Hifz Pages"}</span>
                <BookMarked size={16} className="text-amber-500" />
              </div>
              <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">{data.academicPerformance.totalHifzPages}</p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{isAr ? "آيات المراجعة" : "Revised Ayahs"}</span>
                <Repeat size={16} className="text-cyan-600" />
              </div>
              <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">{data.academicPerformance.totalMurajaahAyahs}</p>
            </div>

            <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4 shadow-sm dark:border-amber-900/40 dark:bg-amber-950/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-700">{isAr ? "التنبيهات النشطة" : "Active Alerts"}</span>
                <ShieldAlert size={16} className="text-amber-600" />
              </div>
              <p className="mt-2 text-2xl font-black text-amber-800">{data.alerts.openAlertsCount}</p>
            </div>
          </div>

          {/* School Monitoring Table */}
          <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col sm:flex-row items-center justify-between border-b border-slate-100 p-4 dark:border-slate-800 gap-3">
              <div className="flex items-center gap-2">
                <Building2 size={18} className="text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? "سجل المدارس والمؤسسات المسجلة" : "Registered Institutions & School Roster"}
                </h3>
              </div>

              <div className="relative w-full sm:w-64">
                <Search size={14} className="absolute left-3 top-2.5 text-slate-400 rtl:right-3 rtl:left-auto" />
                <input
                  type="text"
                  placeholder={isAr ? "بحث بالاسم أو الكود..." : "Search school name or code..."}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none rtl:pr-8 rtl:pl-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs text-slate-700 dark:text-slate-300">
                <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 text-start font-semibold">{isAr ? "اسم المدرسة" : "School Name"}</th>
                    <th className="px-4 py-3 text-start font-semibold">{isAr ? "الكود" : "Code"}</th>
                    <th className="px-4 py-3 text-start font-semibold">{isAr ? "الحالة" : "Status"}</th>
                    <th className="px-4 py-3 text-start font-semibold">{isAr ? "تاريخ التسجيل" : "Registration Date"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredSchools.map((school) => (
                    <tr key={school.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{school.name}</td>
                      <td className="px-4 py-3 font-mono text-slate-500">{school.code}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          {school.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {new Date(school.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}