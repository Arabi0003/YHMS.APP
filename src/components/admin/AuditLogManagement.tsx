"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api-client";

interface AuditLog {
  id: string;
  school_id: string;
  user_id: string | null;
  user_name: string | null;
  user_role: string | null;
  module: string;
  action: string;
  target_type: string | null;
  target_id: string | null;
  description: string | null;
  description_ar: string | null;
  metadata: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}
interface Pag { page: number; limit: number; total: number; totalPages: number }

const EN: Record<string, string> = {
  title: "Audit Log",
  subtitle: "Track all system activities and changes",
  liveFeed: "Live Feed",
  search: "Search & Filter",
  statistics: "Statistics",
  listening: "Listening for new events\u2026",
  noEvents: "No events recorded yet",
  noResults: "No results found",
  searchPlaceholder: "Search by description, user, or target\u2026",
  module: "Module", action: "Action", user: "User",
  dateFrom: "Date From", dateTo: "Date To",
  applyFilters: "Apply Filters", clearFilters: "Clear",
  time: "Time", target: "Target", description: "Description",
  page: "Page", of: "of",
  totalEvents: "Total Events", today: "Today", thisWeek: "This Week",
  byModule: "Events by Module", byAction: "Events by Action",
  topUsers: "Most Active Users", events: "events",
  allModules: "All Modules", allActions: "All Actions",
  auth: "Authentication", students: "Students", teachers: "Teachers",
  classes: "Classes", groups: "Groups", assignments: "Assignments",
  attendance: "Attendance", support: "Support", roles: "Roles", system: "System",
  create: "Create", read: "Read", update: "Update", delete: "Delete",
  login: "Login", logout: "Logout", status_change: "Status Change",
  systemUser: "System", unknown: "Unknown",
};
const AR: Record<string, string> = {
  title: "\u0633\u062c\u0644 \u0627\u0644\u062a\u062f\u0642\u064a\u0642",
  subtitle: "\u062a\u062a\u0628\u0639 \u062c\u0645\u064a\u0639 \u0623\u0646\u0634\u0637\u0629 \u0627\u0644\u0646\u0638\u0627\u0645 \u0648\u0627\u0644\u062a\u063a\u064a\u064a\u0631\u0627\u062a",
  liveFeed: "\u0627\u0644\u0628\u062b \u0627\u0644\u0645\u0628\u0627\u0634\u0631",
  search: "\u0627\u0644\u0628\u062d\u062b \u0648\u0627\u0644\u062a\u0635\u0641\u064a\u0629",
  statistics: "\u0627\u0644\u0625\u062d\u0635\u0627\u0626\u064a\u0627\u062a",
  listening: "\u0641\u064a \u0627\u0646\u062a\u0638\u0627\u0631 \u0623\u062d\u062f\u0627\u062b \u062c\u062f\u064a\u062f\u0629\u2026",
  noEvents: "\u0644\u0627 \u062a\u0648\u062c\u062f \u0623\u062d\u062f\u0627\u062b \u0645\u0633\u062c\u0644\u0629 \u0628\u0639\u062f",
  noResults: "\u0644\u0645 \u064a\u062a\u0645 \u0627\u0644\u0639\u062b\u0648\u0631 \u0639\u0644\u0649 \u0646\u062a\u0627\u0626\u062c",
  searchPlaceholder: "\u0627\u0644\u0628\u062d\u062b \u0628\u0627\u0644\u0648\u0635\u0641 \u0623\u0648 \u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645\u2026",
  module: "\u0627\u0644\u0648\u062d\u062f\u0629", action: "\u0627\u0644\u0625\u062c\u0631\u0627\u0621", user: "\u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645",
  dateFrom: "\u0645\u0646 \u062a\u0627\u0631\u064a\u062e", dateTo: "\u0625\u0644\u0649 \u062a\u0627\u0631\u064a\u062e",
  applyFilters: "\u062a\u0637\u0628\u064a\u0642", clearFilters: "\u0645\u0633\u062d",
  time: "\u0627\u0644\u0648\u0642\u062a", target: "\u0627\u0644\u0647\u062f\u0641", description: "\u0627\u0644\u0648\u0635\u0641",
  page: "\u0635\u0641\u062d\u0629", of: "\u0645\u0646",
  totalEvents: "\u0625\u062c\u0645\u0627\u0644\u064a \u0627\u0644\u0623\u062d\u062f\u0627\u062b",
  today: "\u0627\u0644\u064a\u0648\u0645", thisWeek: "\u0647\u0630\u0627 \u0627\u0644\u0623\u0633\u0628\u0648\u0639",
  byModule: "\u0627\u0644\u0623\u062d\u062f\u0627\u062b \u062d\u0633\u0628 \u0627\u0644\u0648\u062d\u062f\u0629",
  byAction: "\u0627\u0644\u0623\u062d\u062f\u0627\u062b \u062d\u0633\u0628 \u0627\u0644\u0625\u062c\u0631\u0627\u0621",
  topUsers: "\u0623\u0643\u062b\u0631 \u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645\u064a\u0646 \u0646\u0634\u0627\u0637\u0627\u064b",
  events: "\u0623\u062d\u062f\u0627\u062b",
  allModules: "\u062c\u0645\u064a\u0639 \u0627\u0644\u0648\u062d\u062f\u0627\u062a",
  allActions: "\u062c\u0645\u064a\u0639 \u0627\u0644\u0625\u062c\u0631\u0627\u0621\u0627\u062a",
  auth: "\u0627\u0644\u0645\u0635\u0627\u062f\u0642\u0629", students: "\u0627\u0644\u0637\u0644\u0627\u0628",
  teachers: "\u0627\u0644\u0645\u0639\u0644\u0645\u0648\u0646", classes: "\u0627\u0644\u0641\u0635\u0648\u0644",
  groups: "\u0627\u0644\u0645\u062c\u0645\u0648\u0639\u0627\u062a", assignments: "\u0627\u0644\u062a\u0639\u064a\u064a\u0646\u0627\u062a",
  attendance: "\u0627\u0644\u062d\u0636\u0648\u0631", support: "\u0627\u0644\u062f\u0639\u0645",
  roles: "\u0627\u0644\u0623\u062f\u0648\u0627\u0631", system: "\u0627\u0644\u0646\u0638\u0627\u0645",
  create: "\u0625\u0646\u0634\u0627\u0621", read: "\u0642\u0631\u0627\u0621\u0629",
  update: "\u062a\u062d\u062f\u064a\u062b", delete: "\u062d\u0630\u0641",
  login: "\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644",
  logout: "\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062e\u0631\u0648\u062c",
  status_change: "\u062a\u063a\u064a\u064a\u0631 \u0627\u0644\u062d\u0627\u0644\u0629",
  systemUser: "\u0627\u0644\u0646\u0638\u0627\u0645", unknown: "\u063a\u064a\u0631 \u0645\u0639\u0631\u0648\u0641",
};

const MODULES = ["auth","students","teachers","classes","groups","assignments","attendance","support","roles","system"];
const ACTIONS = ["create","read","update","delete","login","logout","status_change"];

const M_STYLE: Record<string, string> = {
  auth: "bg-purple-100 text-purple-800",
  students: "bg-blue-100 text-blue-800",
  teachers: "bg-green-100 text-green-800",
  classes: "bg-yellow-100 text-yellow-800",
  groups: "bg-orange-100 text-orange-800",
  assignments: "bg-pink-100 text-pink-800",
  attendance: "bg-cyan-100 text-cyan-800",
  support: "bg-indigo-100 text-indigo-800",
  roles: "bg-red-100 text-red-800",
  system: "bg-slate-100 text-slate-700",
};
const A_STYLE: Record<string, string> = {
  create: "bg-emerald-100 text-emerald-800",
  read: "bg-blue-100 text-blue-800",
  update: "bg-amber-100 text-amber-800",
  delete: "bg-red-100 text-red-800",
  login: "bg-emerald-100 text-emerald-700",
  logout: "bg-slate-100 text-slate-600",
  status_change: "bg-purple-100 text-purple-800",
};
const A_DOT: Record<string, string> = {
  create: "bg-emerald-500", read: "bg-blue-500", update: "bg-amber-500",
  delete: "bg-red-500", login: "bg-emerald-500", logout: "bg-slate-400",
  status_change: "bg-purple-500",
};
const BAR: Record<string, string> = {
  auth: "bg-purple-400", students: "bg-blue-400", teachers: "bg-green-400",
  classes: "bg-yellow-400", groups: "bg-orange-400", assignments: "bg-pink-400",
  attendance: "bg-cyan-400", support: "bg-indigo-400", roles: "bg-red-400", system: "bg-slate-400",
};

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString([], { month: "short", day: "numeric" });
const ago = (iso: string) => {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
};

function Skeleton() {
  return (
    <div className="space-y-4 animate-pulse" role="status" aria-label="Loading">
      <div className="flex gap-3">
        {[1, 2, 3].map((i) => <div key={i} className="h-10 w-28 rounded-xl bg-slate-200/60" />)}
      </div>
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex items-center gap-4 rounded-2xl border border-white/80 bg-white/60 p-4">
          <div className="h-8 w-8 rounded-full bg-slate-200/70" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-1/3 rounded bg-slate-200/70" />
            <div className="h-3 w-2/3 rounded bg-slate-200/50" />
          </div>
          <div className="h-6 w-16 rounded-full bg-slate-200/60" />
        </div>
      ))}
    </div>
  );
}

export default function AuditLogManagement() {
  const [locale, setLocale] = useState<"en" | "ar">("en");
  const [view, setView] = useState<"live" | "search" | "stats">("live");
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [sLogs, setSLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [sLoading, setSLoading] = useState(false);
  const [pag, setPag] = useState<Pag>({ page: 1, limit: 25, total: 0, totalPages: 0 });
  const [isLive, setIsLive] = useState(false);
  const [qTerm, setQTerm] = useState("");
  const [qMod, setQMod] = useState("");
  const [qAct, setQAct] = useState("");
  const [qFrom, setQFrom] = useState("");
  const [qTo, setQTo] = useState("");
  const chRef = useRef<RealtimeChannel | null>(null);
  const t = locale === "ar" ? AR : EN;
  const rtl = locale === "ar";

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.pathname.startsWith("/ar"))
      setLocale("ar");
  }, []);

  const fetchLogs = useCallback(async () => {
    try {
      const r = await apiFetch("/api/admin/audit?limit=50");
      if (!r.ok) throw new Error("fetch failed");
      const d = await r.json();
      setLogs(d.logs || []);
    } catch (e) { console.error("[Audit]", e); }
    finally { setLoading(false); }
  }, []);

  const fetchSearch = useCallback(async (p = 1) => {
    setSLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(p), limit: "25" });
      if (qTerm) sp.set("search", qTerm);
      if (qMod) sp.set("module", qMod);
      if (qAct) sp.set("action", qAct);
      if (qFrom) sp.set("date_from", qFrom);
      if (qTo) sp.set("date_to", qTo);
      const r = await apiFetch(`/api/admin/audit?${sp}`);
      if (!r.ok) throw new Error("fetch failed");
      const d = await r.json();
      setSLogs(d.logs || []);
      setPag(d.pagination || { page: 1, limit: 25, total: 0, totalPages: 0 });
    } catch (e) { console.error("[Audit]", e); }
    finally { setSLoading(false); }
  }, [qTerm, qMod, qAct, qFrom, qTo]);

  useEffect(() => {
    if (view !== "live") {
      if (chRef.current) {
        const sb = getSupabaseBrowserClient();
        sb.removeChannel(chRef.current);
        chRef.current = null;
        setIsLive(false);
      }
      return;
    }
    const sb = getSupabaseBrowserClient();
    const ch = sb
      .channel("audit_rt")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "audit_logs" },
        (payload: { new: AuditLog }) => {
          setLogs((prev) => [payload.new, ...prev].slice(0, 100));
        },
      )
      .subscribe((status: string) => {
        if (status === "SUBSCRIBED") setIsLive(true);
      });
    chRef.current = ch;
    return () => {
      sb.removeChannel(ch);
      chRef.current = null;
      setIsLive(false);
    };
  }, [view]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);
  useEffect(() => { if (view === "search") fetchSearch(1); }, [view]); // eslint-disable-line

  const stats = (() => {
    const now = new Date();
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(dayStart.getTime() - 7 * 86400000);
    const todayC = logs.filter((l) => new Date(l.created_at) >= dayStart).length;
    const weekC = logs.filter((l) => new Date(l.created_at) >= weekStart).length;
    const byM: Record<string, number> = {};
    const byA: Record<string, number> = {};
    const byU: Record<string, number> = {};
    logs.forEach((l) => {
      byM[l.module] = (byM[l.module] || 0) + 1;
      byA[l.action] = (byA[l.action] || 0) + 1;
      const n = l.user_name || t.systemUser;
      byU[n] = (byU[n] || 0) + 1;
    });
    const top = Object.entries(byU).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const maxM = Math.max(...Object.values(byM), 1);
    return { todayC, weekC, total: logs.length, byM, byA, top, maxM };
  })();

  if (loading) return <Skeleton />;

  return (
    <section dir={rtl ? "rtl" : "ltr"} className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{t.title}</h1>
          <p className="mt-1 text-sm text-slate-500">{t.subtitle}</p>
        </div>
        <div className="flex gap-2 rounded-xl border border-white/80 bg-white/60 p-1 backdrop-blur-xl">
          {(["live", "search", "stats"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                view === v ? "bg-blue-700 text-white shadow-md" : "text-slate-600 hover:bg-white/80"
              }`}
            >
              {v === "live" ? t.liveFeed : v === "search" ? t.search : t.statistics}
            </button>
          ))}
        </div>
      </div>

      {view === "live" && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span className={`inline-block h-2.5 w-2.5 rounded-full ${isLive ? "bg-emerald-500 animate-pulse" : "bg-slate-300"}`} />
            <span>{t.listening}</span>
          </div>
          <div className="max-h-[600px] space-y-2 overflow-y-auto pr-1">
            {logs.length === 0 ? (
              <div className="rounded-2xl border border-white/80 bg-white/60 py-12 text-center text-slate-400 backdrop-blur-xl">
                {t.noEvents}
              </div>
            ) : (
              logs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start gap-3 rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl transition hover:bg-white/90"
                >
                  <div className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${A_DOT[log.action] || "bg-slate-400"}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-800">{log.user_name || t.systemUser}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${M_STYLE[log.module] || "bg-slate-100 text-slate-700"}`}>
                        {t[log.module] || log.module}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${A_STYLE[log.action] || "bg-slate-100 text-slate-700"}`}>
                        {t[log.action] || log.action}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {rtl ? log.description_ar || log.description : log.description}
                    </p>
                  </div>
                  <div className="shrink-0 text-end">
                    <div className="text-xs font-medium text-slate-600">{fmtTime(log.created_at)}</div>
                    <div className="text-xs text-slate-400">{ago(log.created_at)}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {view === "search" && (
        <div className="space-y-4">
          <div className="space-y-3 rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl">
            <input
              type="text"
              value={qTerm}
              onChange={(e) => setQTerm(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <select value={qMod} onChange={(e) => setQMod(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-400">
                <option value="">{t.allModules}</option>
                {MODULES.map((m) => <option key={m} value={m}>{t[m] || m}</option>)}
              </select>
              <select value={qAct} onChange={(e) => setQAct(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-400">
                <option value="">{t.allActions}</option>
                {ACTIONS.map((a) => <option key={a} value={a}>{t[a] || a}</option>)}
              </select>
              <input type="date" value={qFrom} onChange={(e) => setQFrom(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-400" />
              <input type="date" value={qTo} onChange={(e) => setQTo(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-400" />
            </div>
            <div className="flex gap-2">
              <button onClick={() => fetchSearch(1)}
                className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-bold text-white shadow-md transition hover:bg-blue-800">
                {t.applyFilters}
              </button>
              <button onClick={() => { setQTerm(""); setQMod(""); setQAct(""); setQFrom(""); setQTo(""); }}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700">
                {t.clearFilters}
              </button>
            </div>
          </div>

          {sLoading ? (
            <Skeleton />
          ) : sLogs.length === 0 ? (
            <div className="rounded-2xl border border-white/80 bg-white/60 py-12 text-center text-slate-400">{t.noResults}</div>
          ) : (
            <>
              <div className="overflow-x-auto rounded-2xl border border-white/80 bg-white/70 shadow-sm backdrop-blur-xl">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100">
                      {["time", "user", "module", "action", "target", "description"].map((h) => (
                        <th key={h}
                          className={`px-4 py-3 font-semibold text-slate-500 ${h === "target" ? "hidden md:table-cell" : ""} ${h === "description" ? "hidden lg:table-cell" : ""} ${rtl ? "text-right" : "text-left"}`}>
                          {t[h]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sLogs.map((log) => (
                      <tr key={log.id} className="border-b border-slate-50 transition hover:bg-blue-50/40">
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          <div className="font-medium">{fmtDate(log.created_at)}</div>
                          <div className="text-xs text-slate-400">{fmtTime(log.created_at)}</div>
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-800">{log.user_name || t.systemUser}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${M_STYLE[log.module] || ""}`}>
                            {t[log.module] || log.module}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${A_STYLE[log.action] || ""}`}>
                            {t[log.action] || log.action}
                          </span>
                        </td>
                        <td className="hidden px-4 py-3 text-slate-500 md:table-cell">{log.target_type || "\u2014"}</td>
                        <td className="hidden max-w-xs truncate px-4 py-3 text-slate-500 lg:table-cell">
                          {rtl ? log.description_ar || log.description : log.description}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {pag.totalPages > 1 && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">
                    {t.page} {pag.page} {t.of} {pag.totalPages} ({pag.total})
                  </span>
                  <div className="flex gap-2">
                    <button onClick={() => fetchSearch(pag.page - 1)} disabled={pag.page <= 1}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-600 disabled:opacity-30 hover:bg-slate-50">
                      {rtl ? "\u2192" : "\u2190"}
                    </button>
                    <button onClick={() => fetchSearch(pag.page + 1)} disabled={pag.page >= pag.totalPages}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-600 disabled:opacity-30 hover:bg-slate-50">
                      {rtl ? "\u2190" : "\u2192"}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {view === "stats" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              { label: t.totalEvents, val: stats.total, color: "text-slate-800", from: "from-blue-100/90", to: "to-blue-50/70" },
              { label: t.today, val: stats.todayC, color: "text-emerald-700", from: "from-emerald-100/90", to: "to-emerald-50/70" },
              { label: t.thisWeek, val: stats.weekC, color: "text-violet-700", from: "from-violet-100/90", to: "to-violet-50/70" },
            ].map((c, i) => (
              <div key={i} className={`rounded-2xl border border-white/90 bg-gradient-to-br ${c.from} ${c.to} p-5 shadow-lg backdrop-blur-xl`}>
                <p className="text-sm font-medium text-slate-500">{c.label}</p>
                <p className={`mt-1 text-3xl font-bold ${c.color}`}>{c.val}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-white/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl">
            <h3 className="mb-4 font-semibold text-slate-800">{t.byModule}</h3>
            <div className="space-y-3">
              {MODULES.filter((m) => stats.byM[m]).map((m) => (
                <div key={m} className="flex items-center gap-3">
                  <span className="w-24 shrink-0 text-sm text-slate-600">{t[m] || m}</span>
                  <div className="h-6 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${BAR[m] || "bg-slate-400"}`}
                      style={{ width: `${(stats.byM[m] / stats.maxM) * 100}%`, transition: "width 0.5s ease" }}
                    />
                  </div>
                  <span className="w-8 text-end text-sm font-medium text-slate-500">{stats.byM[m]}</span>
                </div>
              ))}
              {Object.keys(stats.byM).length === 0 && (
                <div className="text-sm text-slate-400">{t.noEvents}</div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-white/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl">
            <h3 className="mb-4 font-semibold text-slate-800">{t.byAction}</h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {ACTIONS.filter((a) => stats.byA[a]).map((a) => (
                <div key={a} className={`rounded-xl border border-transparent p-3 text-center ${A_STYLE[a] || ""}`}>
                  <div className="text-lg font-bold">{stats.byA[a]}</div>
                  <div className="text-xs opacity-80">{t[a] || a}</div>
                </div>
              ))}
              {Object.keys(stats.byA).length === 0 && (
                <div className="col-span-full text-center text-sm text-slate-400">{t.noEvents}</div>
              )}
            </div>
          </div>

          {stats.top.length > 0 && (
            <div className="rounded-2xl border border-white/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl">
              <h3 className="mb-4 font-semibold text-slate-800">{t.topUsers}</h3>
              <div className="space-y-2">
                {stats.top.map(([name, count], i) => (
                  <div key={name} className="flex items-center justify-between border-b border-slate-100 py-2 last:border-0">
                    <div className="flex items-center gap-3">
                      <span className="w-5 text-sm text-slate-400">#{i + 1}</span>
                      <span className="text-sm font-medium text-slate-800">{name}</span>
                    </div>
                    <span className="text-sm text-slate-500">{count} {t.events}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}