"use client";

import { FormEvent, Fragment, useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  ShieldCheck, UserPlus, Search, RefreshCw, AlertTriangle,
  KeyRound, Mail, Trash2, Ban, ChevronDown, ChevronUp,
  LoaderCircle, CheckCircle2, XCircle, PauseCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";

/* ── Types ──────────────────────────────────────────────────────── */

type Permission = { permission_key: string; school_id: string | null };

type Administrator = {
  user_id: string;
  display_name: string | null;
  email: string | null;
  status: "active" | "suspended" | "disabled";
  suspended_until: string | null;
  must_change_password: boolean;
  notes: string | null;
  created_at: string;
  permissions: Permission[];
};

type Preset = "full" | "readonly" | "custom";

/* ── Permission modules (matches migration 007) ─────────────────── */

const PERM_MODULES: { key: string; actions: string[]; labelKey: string }[] = [
  { key: "students", actions: ["read", "create", "update", "delete"], labelKey: "moduleStudents" },
  { key: "teachers", actions: ["read", "create", "update", "delete"], labelKey: "moduleTeachers" },
  { key: "classes", actions: ["read", "create", "update", "delete"], labelKey: "moduleClasses" },
  { key: "groups", actions: ["read", "create", "update", "delete"], labelKey: "moduleGroups" },
  { key: "parents", actions: ["read", "create", "update", "delete"], labelKey: "moduleParents" },
  { key: "notifications", actions: ["read", "update"], labelKey: "moduleNotifications" },
  { key: "schools", actions: ["read", "update"], labelKey: "moduleSchools" },
];

const ALL_KEYS = PERM_MODULES.flatMap((m) => m.actions.map((a) => `${m.key}.${a}`));
const READ_KEYS = PERM_MODULES.map((m) => `${m.key}.read`);

/* ── Component ──────────────────────────────────────────────────── */

export default function AdminsManagement({ locale }: { locale: string }) {
  const t = useTranslations("Admin");
  const ar = locale === "ar";

  const [admins, setAdmins] = useState<Administrator[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");

  /* Create form */
  const [showCreate, setShowCreate] = useState(false);
  const [cEmail, setCEmail] = useState("");
  const [cName, setCName] = useState("");
  const [cPw, setCPw] = useState("");
  const [cPreset, setCPreset] = useState<Preset>("full");
  const [cCustom, setCCustom] = useState<string[]>([]);

  /* Row expansion */
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [permEditId, setPermEditId] = useState<string | null>(null);
  const [permSel, setPermSel] = useState<string[]>([]);
  const [tempPwId, setTempPwId] = useState<string | null>(null);
  const [tempPwVal, setTempPwVal] = useState("");

  /* Confirm dialog */
  const [confirm, setConfirm] = useState<{
    title: string; message: string; onConfirm: () => void;
  } | null>(null);

  /* ── Load ── */

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch("/api/admin/administrators", { cache: "no-store", credentials: "same-origin" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Load failed");
      setAdmins(data.administrators ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { queueMicrotask(() => void load()); }, [load]);

  /* ── API helpers ── */

  async function patch(userId: string, action: string, extra: Record<string, unknown> = {}) {
    setSaving(true); setError(""); setNotice("");
    try {
      const res = await apiFetch("/api/admin/administrators", {
        method: "PATCH", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action, ...extra }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed");
      setNotice(data.message || "Done");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Action failed"); }
    finally { setSaving(false); }
  }

  async function del(userId: string, hard: boolean) {
    setSaving(true); setError(""); setNotice("");
    try {
      const p = new URLSearchParams({ userId });
      if (hard) p.set("hard", "true");
      const res = await apiFetch(`/api/admin/administrators?${p}`, { method: "DELETE", credentials: "same-origin" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      setNotice(data.message || "Done");
      setExpandedId(null);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Delete failed"); }
    finally { setSaving(false); }
  }

  /* ── Create ── */

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSaving(true); setError(""); setNotice("");
    const permissions = cPreset === "full" ? ALL_KEYS : cPreset === "readonly" ? READ_KEYS : cCustom;
    try {
      const res = await apiFetch("/api/admin/administrators", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cEmail, displayName: cName, temporaryPassword: cPw, permissions }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Create failed");
      setNotice(t("adminCreated"));
      setCEmail(""); setCName(""); setCPw(""); setCPreset("full"); setCCustom([]);
      setShowCreate(false);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Create failed"); }
    finally { setSaving(false); }
  }

  /* ── Permission edit ── */

  function openPermEdit(a: Administrator) {
    setPermEditId(a.user_id);
    setPermSel(a.permissions.map((p) => p.permission_key));
    setExpandedId(null);
  }

  async function savePerms() {
    if (!permEditId) return;
    await patch(permEditId, "assign_permissions", { permissions: permSel });
    setPermEditId(null);
  }

  function togglePerm(key: string) {
    setPermSel((p) => p.includes(key) ? p.filter((k) => k !== key) : [...p, key]);
  }

  /* ── Confirm helper ── */

  function ask(title: string, message: string, onConfirm: () => void) {
    setConfirm({ title, message, onConfirm });
  }

  /* ── Derived ── */

  const filtered = admins.filter((a) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (a.display_name ?? "").toLowerCase().includes(q) ||
      (a.email ?? "").toLowerCase().includes(q) ||
      a.user_id.includes(q);
  });

  const activeN = admins.filter((a) => a.status === "active").length;

  const badge: Record<string, string> = {
    active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    suspended: "bg-amber-50 text-amber-700 ring-amber-200",
    disabled: "bg-slate-100 text-slate-500 ring-slate-200",
  };

  const statusText: Record<string, string> = {
    active: t("active"), suspended: t("suspended"), disabled: t("disabled"),
  };

  const actionLabel: Record<string, string> = {
    read: t("read"), create: t("create"), update: t("update"), delete: t("delete"),
  };

  /* ── Render ── */

  return (
    <section className="space-y-6">

      {/* ── Header ── */}
      <div className="yhms-glass-panel overflow-hidden rounded-3xl border border-white/80 bg-white/70 shadow-xl shadow-slate-900/[0.04]">
        <div className="flex flex-col gap-5 border-b border-slate-100 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-blue-700">
              <ShieldCheck size={13} /> {t("admins")}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{t("adminManagement")}</h1>
          </div>
          <button type="button" onClick={() => { setShowCreate(!showCreate); setError(""); setNotice(""); }}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700">
            <UserPlus size={16} /> {showCreate ? t("cancel") : t("createAdmin")}
          </button>
        </div>
        <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-3 sm:p-8">
          {[
            { label: t("totalAdmins"), value: admins.length, c: "text-blue-700" },
            { label: t("active"), value: activeN, c: "text-emerald-700" },
            { label: `${t("suspended")} / ${t("disabled")}`, value: admins.length - activeN, c: "text-amber-700" },
          ].map((s) => (
            <div key={s.label} className="yhms-glass-card rounded-2xl border border-white/80 bg-white/70 p-5">
              <p className="text-sm font-medium text-slate-500">{s.label}</p>
              <p className={`mt-1 text-3xl font-bold tracking-tight ${s.c}`}>{s.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Notices ── */}
      {error && <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">{error}</div>}
      {notice && <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-800">{notice}</div>}

      {/* ── Create Form ── */}
      {showCreate && (
        <form onSubmit={handleCreate} className="yhms-glass-panel space-y-5 rounded-3xl border border-white/80 bg-white/70 p-6 shadow-xl shadow-slate-900/[0.04] sm:p-8">
          <h2 className="text-xl font-bold text-slate-900">{t("createAdmin")}</h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <label className="block text-sm font-semibold text-slate-700">
              {t("displayName")}
              <input required maxLength={120} value={cName} onChange={(e) => setCName(e.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white/80 px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              {t("emailAddress")}
              <input required type="email" maxLength={254} value={cEmail} onChange={(e) => setCEmail(e.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white/80 px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
            </label>
            <label className="block text-sm font-semibold text-slate-700 md:col-span-2">
              {t("tempPassword")}
              <input required type="password" minLength={12} maxLength={128} value={cPw} onChange={(e) => setCPw(e.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white/80 px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
            </label>
          </div>
          <div>
            <p className="mb-3 text-sm font-semibold text-slate-700">{t("permissions")}</p>
            <div className="flex flex-wrap gap-3">
              {(["full", "readonly", "custom"] as Preset[]).map((v) => (
                <button key={v} type="button" onClick={() => setCPreset(v)}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${cPreset === v ? "bg-blue-600 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>
                  {v === "full" ? t("fullAccess") : v === "readonly" ? t("readOnly") : t("custom")}
                </button>
              ))}
            </div>
            {cPreset === "custom" && (
              <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 rounded-2xl border border-slate-200 bg-white/80 p-4 sm:grid-cols-3 lg:grid-cols-4">
                {PERM_MODULES.map((m) => m.actions.map((a) => {
                  const key = `${m.key}.${a}`;
                  return (
                    <label key={key} className="flex items-center gap-2 text-xs text-slate-700">
                      <input type="checkbox" checked={cCustom.includes(key)}
                        onChange={() => setCCustom((p) => p.includes(key) ? p.filter((k) => k !== key) : [...p, key])}
                        className="rounded border-slate-300 accent-blue-600" />
                      <span className="font-medium">{t(m.labelKey as any)}</span>
                      <span className="text-slate-400">· {actionLabel[a]}</span>
                    </label>
                  );
                }))}
              </div>
            )}
          </div>
          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setShowCreate(false)}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50">{t("cancel")}</button>
            <button type="submit" disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
              {saving && <LoaderCircle size={14} className="animate-spin" />} {t("createAdmin")}
            </button>
          </div>
        </form>
      )}

      {/* ── Table ── */}
      <div className="yhms-glass-panel overflow-hidden rounded-3xl border border-white/80 bg-white/70 shadow-xl shadow-slate-900/[0.04]">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-sm flex-1">
            <Search size={16} className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${ar ? "right-3" : "left-3"}`} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("searchAdmins")}
              className={`h-10 w-full rounded-xl border border-slate-200 bg-white/80 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 ${ar ? "pr-10 pl-4" : "pl-10 pr-4"}`} />
          </div>
          <button type="button" onClick={() => void load()} disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
        </div>

        {loading ? (
          <div className="space-y-4 p-6">{[1, 2, 3].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}</div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <ShieldCheck size={40} className="mx-auto mb-4 text-blue-300" />
            <h3 className="font-semibold text-slate-900">{t("noAdmins")}</h3>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-sm">
              <thead className="bg-slate-50/80 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className={`px-6 py-4 font-semibold ${ar ? "text-right" : "text-left"}`}>{t("displayName")}</th>
                  <th className={`px-6 py-4 font-semibold ${ar ? "text-right" : "text-left"}`}>{t("status")}</th>
                  <th className={`px-6 py-4 font-semibold ${ar ? "text-right" : "text-left"}`}>{t("permissions")}</th>
                  <th className={`px-6 py-4 font-semibold ${ar ? "text-right" : "text-left"}`}>{t("createdAt")}</th>
                  <th className="px-6 py-4 font-semibold">{t("actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((a) => (
                  <Fragment key={a.user_id}>
                    <tr className="transition hover:bg-slate-50/50">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-rose-500 text-sm font-bold text-white">
                            {(a.display_name || "A").trim().charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{a.display_name || "—"}</p>
                            <p className="text-xs text-slate-400">{a.email || a.user_id.slice(0, 8) + "..."}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${badge[a.status]}`}>
                          {statusText[a.status]}
                        </span>
                        {a.must_change_password && <p className="mt-1 text-[10px] text-amber-600">{t("mustChangePassword")}</p>}
                      </td>
                      <td className="px-6 py-4 font-semibold text-slate-700">{a.permissions.length}</td>
                      <td className="px-6 py-4 text-slate-500">{new Date(a.created_at).toLocaleDateString(ar ? "ar-SA" : "en-US")}</td>
                      <td className="px-6 py-4">
                        <button type="button" onClick={() => { setExpandedId(expandedId === a.user_id ? null : a.user_id); setPermEditId(null); setTempPwId(null); }}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                          {expandedId === a.user_id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </button>
                      </td>
                    </tr>

                    {/* ── Expanded actions ── */}
                    {expandedId === a.user_id && (
                      <tr><td colSpan={5} className="bg-slate-50/60 px-6 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          {/* Status */}
                          {a.status !== "active" && (
                            <button type="button" disabled={saving} onClick={() => void patch(a.user_id, "activate")}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50">
                              <CheckCircle2 size={13} /> {t("activate")}
                            </button>
                          )}
                          {a.status === "active" && (
                            <button type="button" disabled={saving} onClick={() => ask(t("deactivate"), t("irreversible"), () => { void patch(a.user_id, "deactivate"); setConfirm(null); })}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-100 disabled:opacity-50">
                              <PauseCircle size={13} /> {t("deactivate")}
                            </button>
                          )}
                          {a.status === "active" && (
                            <button type="button" disabled={saving} onClick={() => ask(t("suspend"), t("irreversible"), () => { void patch(a.user_id, "suspend"); setConfirm(null); })}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-700 hover:bg-orange-100 disabled:opacity-50">
                              <Ban size={13} /> {t("suspend")}
                            </button>
                          )}

                          <span className="mx-1 h-5 w-px bg-slate-200" />

                          {/* Password */}
                          <button type="button" disabled={saving} onClick={() => void patch(a.user_id, "reset_password_email")}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50">
                            <Mail size={13} /> {t("sendResetEmail")}
                          </button>
                          <button type="button" onClick={() => { setTempPwId(tempPwId === a.user_id ? null : a.user_id); setTempPwVal(""); }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-100">
                            <KeyRound size={13} /> {t("setTempPassword")}
                          </button>

                          <span className="mx-1 h-5 w-px bg-slate-200" />

                          {/* Permissions */}
                          <button type="button" onClick={() => openPermEdit(a)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200">
                            <ShieldCheck size={13} /> {t("permissions")}
                          </button>

                          <span className="mx-1 h-5 w-px bg-slate-200" />

                          {/* Destructive */}
                          <button type="button" disabled={saving} onClick={() => ask(t("softDelete"), t("irreversible"), () => { void del(a.user_id, false); setConfirm(null); })}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50">
                            <XCircle size={13} /> {t("softDelete")}
                          </button>
                          <button type="button" disabled={saving} onClick={() => ask(t("hardDelete"), `${t("confirmHardDelete")} ${t("irreversible")}`, () => { void del(a.user_id, true); setConfirm(null); })}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50">
                            <Trash2 size={13} /> {t("hardDelete")}
                          </button>
                        </div>

                        {/* Temp password inline */}
                        {tempPwId === a.user_id && (
                          <div className="mt-4 flex items-end gap-3 rounded-xl border border-violet-200 bg-white p-4">
                            <label className="flex-1 text-sm font-semibold text-slate-700">
                              {t("tempPassword")}
                              <input type="password" minLength={12} maxLength={128} value={tempPwVal} onChange={(e) => setTempPwVal(e.target.value)}
                                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/10" />
                            </label>
                            <button type="button" disabled={saving || tempPwVal.length < 12} onClick={() => void handleTempPw()}
                              className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50">
                              {t("save")}
                            </button>
                            <button type="button" onClick={() => setTempPwId(null)}
                              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">
                              {t("cancel")}
                            </button>
                          </div>
                        )}
                      </td></tr>
                    )}

                    {/* ── Permission editor ── */}
                    {permEditId === a.user_id && (
                      <tr><td colSpan={5} className="bg-blue-50/40 px-6 py-5">
                        <p className="mb-3 text-sm font-bold text-slate-800">{t("permissions")}</p>
                        <div className="mb-3 flex gap-2">
                          <button type="button" onClick={() => setPermSel([...ALL_KEYS])}
                            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700">{t("fullAccess")}</button>
                          <button type="button" onClick={() => setPermSel([...READ_KEYS])}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">{t("readOnly")}</button>
                          <button type="button" onClick={() => setPermSel([])}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">{t("cancel")}</button>
                        </div>
                        <div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3 lg:grid-cols-4">
                          {PERM_MODULES.map((m) => m.actions.map((act) => {
                            const key = `${m.key}.${act}`;
                            return (
                              <label key={key} className="flex items-center gap-2 text-xs text-slate-700">
                                <input type="checkbox" checked={permSel.includes(key)} onChange={() => togglePerm(key)}
                                  className="rounded border-slate-300 accent-blue-600" />
                                <span className="font-medium">{t(m.labelKey as any)}</span>
                                <span className="text-slate-400">· {actionLabel[act]}</span>
                              </label>
                            );
                          }))}
                        </div>
                        <div className="mt-4 flex gap-3">
                          <button type="button" disabled={saving} onClick={() => void savePerms()}
                            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                            {saving ? <LoaderCircle size={14} className="animate-spin" /> : t("saveChanges")}
                          </button>
                          <button type="button" onClick={() => setPermEditId(null)}
                            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">{t("discardChanges")}</button>
                        </div>
                      </td></tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Confirm Dialog ── */}
      {confirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center gap-3">
              <AlertTriangle size={22} className="text-red-500" />
              <h3 className="text-lg font-bold text-slate-900">{confirm.title}</h3>
            </div>
            <p className="mb-6 text-sm text-slate-600">{confirm.message}</p>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setConfirm(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">{t("cancel")}</button>
              <button type="button" onClick={confirm.onConfirm}
                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700">{t("confirmAction")}</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );

  /* ── Temp password handler (declared after JSX for hoisting) ── */
  async function handleTempPw() {
    if (!tempPwId || tempPwVal.length < 12) return;
    await patch(tempPwId, "set_temp_password", { temporaryPassword: tempPwVal });
    setTempPwId(null);
    setTempPwVal("");
  }
}