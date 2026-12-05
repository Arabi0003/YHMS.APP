"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus, Search, Pencil, Trash2, X, Check,
  LoaderCircle, AlertTriangle, School,
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";

interface School {
  id: string;
  name: string;
  code: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
}

const copy: Record<string, Record<string, string>> = {
  en: {
    title: "Schools",
    subtitle: "Manage schools in the system",
    addSchool: "Add School",
    search: "Search schools...",
    name: "School Name",
    code: "Code",
    address: "Address",
    phone: "Phone",
    email: "Email",
    status: "Status",
    active: "Active",
    inactive: "Inactive",
    actions: "Actions",
    edit: "Edit",
    delete: "Delete",
    save: "Save",
    cancel: "Cancel",
    confirmDelete: "Are you sure you want to delete this school?",
    noSchools: "No schools found.",
    created: "School created successfully.",
    updated: "School updated successfully.",
    deleted: "School deleted successfully.",
    error: "An error occurred.",
    loading: "Loading schools...",
    nameReq: "Name is required.",
    codeReq: "Code is required.",
    createdAt: "Created",
  },
  ar: {
    title: "\u0627\u0644\u0645\u062F\u0627\u0631\u0633",
    subtitle: "\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0645\u062F\u0627\u0631\u0633 \u0641\u064A \u0627\u0644\u0646\u0638\u0627\u0645",
    addSchool: "\u0625\u0636\u0627\u0641\u0629 \u0645\u062F\u0631\u0633\u0629",
    search: "\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u0645\u062F\u0627\u0631\u0633...",
    name: "\u0627\u0633\u0645 \u0627\u0644\u0645\u062F\u0631\u0633\u0629",
    code: "\u0627\u0644\u0631\u0645\u0632",
    address: "\u0627\u0644\u0639\u0646\u0648\u0627\u0646",
    phone: "\u0627\u0644\u0647\u0627\u062A\u0641",
    email: "\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A",
    status: "\u0627\u0644\u062D\u0627\u0644\u0629",
    active: "\u0646\u0634\u0637",
    inactive: "\u063A\u064A\u0631 \u0646\u0634\u0637",
    actions: "\u0625\u062C\u0631\u0627\u0621\u0627\u062A",
    edit: "\u062A\u0639\u062F\u064A\u0644",
    delete: "\u062D\u0630\u0641",
    save: "\u062D\u0641\u0638",
    cancel: "\u0625\u0644\u063A\u0627\u0621",
    confirmDelete: "\u0647\u0644 \u0623\u0646\u062A \u0645\u062A\u0623\u0643\u062F \u0645\u0646 \u062D\u0630\u0641 \u0647\u0630\u0647 \u0627\u0644\u0645\u062F\u0631\u0633\u0629\u061F",
    noSchools: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u062F\u0627\u0631\u0633.",
    created: "\u062A\u0645 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0645\u062F\u0631\u0633\u0629 \u0628\u0646\u062C\u0627\u062D.",
    updated: "\u062A\u0645 \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0645\u062F\u0631\u0633\u0629 \u0628\u0646\u062C\u0627\u062D.",
    deleted: "\u062A\u0645 \u062D\u0630\u0641 \u0627\u0644\u0645\u062F\u0631\u0633\u0629 \u0628\u0646\u062C\u0627\u062D.",
    error: "\u062D\u062F\u062B \u062E\u0637\u0623.",
    loading: "\u062C\u0627\u0631\u064D \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0645\u062F\u0627\u0631\u0633...",
    nameReq: "\u0627\u0644\u0627\u0633\u0645 \u0645\u0637\u0644\u0648\u0628.",
    codeReq: "\u0627\u0644\u0631\u0645\u0632 \u0645\u0637\u0644\u0648\u0628.",
    createdAt: "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0625\u0646\u0634\u0627\u0621",
  },
};

export default function SchoolsManagement({ locale }: { locale: string }) {
  const ar = locale === "ar";
  const t = copy[ar ? "ar" : "en"];

  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<{ msg: string; type: "ok" | "err" } | null>(null);
  const [modal, setModal] = useState<"add" | "edit" | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    id: "", name: "", code: "", address: "", phone: "", email: "", status: "active" as "active" | "inactive",
  });

  const showToast = useCallback((msg: string, type: "ok" | "err") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch("/api/admin/schools");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setSchools(json.schools ?? []);
    } catch {
      showToast(t.error, "err");
    } finally {
      setLoading(false);
    }
  }, [showToast, t.error]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return schools;
    return schools.filter(
      (s) => s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q),
    );
  }, [schools, search]);

  const openAdd = () => {
    setForm({ id: "", name: "", code: "", address: "", phone: "", email: "", status: "active" });
    setModal("add");
  };

  const openEdit = (s: School) => {
    setForm({
      id: s.id, name: s.name, code: s.code,
      address: s.address ?? "", phone: s.phone ?? "",
      email: s.email ?? "", status: s.status,
    });
    setModal("edit");
  };

  const handleSave = async () => {
    if (!form.name.trim()) return showToast(t.nameReq, "err");
    if (!form.code.trim()) return showToast(t.codeReq, "err");
    setSaving(true);
    try {
      const url = "/api/admin/schools";
      const method = modal === "add" ? "POST" : "PATCH";
      const body = modal === "add"
        ? { name: form.name, code: form.code, address: form.address, phone: form.phone, email: form.email }
        : { id: form.id, name: form.name, code: form.code, address: form.address, phone: form.phone, email: form.email, status: form.status };
      const res = await apiFetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      showToast(modal === "add" ? t.created : t.updated, "ok");
      setModal(null);
      load();
    } catch (e: any) {
      showToast(e?.message ?? t.error, "err");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t.confirmDelete)) return;
    setDeleting(id);
    try {
      const res = await apiFetch(`/api/admin/schools?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      showToast(t.deleted, "ok");
      load();
    } catch {
      showToast(t.error, "err");
    } finally {
      setDeleting(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoaderCircle size={28} className="animate-spin text-blue-600" />
        <span className={`ms-3 text-sm text-slate-500 ${ar ? "font-[El_Messiri]" : ""}`}>{t.loading}</span>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${ar ? "font-[El_Messiri]" : ""}`}>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-800">{t.title}</h2>
          <p className="mt-1 text-sm text-slate-500">{t.subtitle}</p>
        </div>
        <button onClick={openAdd} className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-900/20 transition hover:bg-blue-800">
          <Plus size={16} />{t.addSchool}
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={16} className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${ar ? "right-3" : "left-3"}`} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.search}
          className={`w-full rounded-xl border border-slate-200 bg-white/80 py-2.5 text-sm backdrop-blur-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100 ${ar ? "pr-10 pl-4" : "pl-10 pr-4"}`}
        />
      </div>

      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 z-50 flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold shadow-xl ${toast.type === "ok" ? "bg-emerald-600 text-white" : "bg-red-600 text-white"} ${ar ? "left-6" : "right-6"}`}>
          {toast.type === "ok" ? <Check size={16} /> : <AlertTriangle size={16} />}
          {toast.msg}
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-white/80 bg-white/65 shadow-xl shadow-slate-900/[0.04] backdrop-blur-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80">
                <th className={`px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 ${ar ? "text-right" : "text-left"}`}>{t.name}</th>
                <th className={`px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 ${ar ? "text-right" : "text-left"}`}>{t.code}</th>
                <th className={`hidden px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 md:table-cell ${ar ? "text-right" : "text-left"}`}>{t.address}</th>
                <th className={`hidden px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 lg:table-cell ${ar ? "text-right" : "text-left"}`}>{t.phone}</th>
                <th className={`px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 ${ar ? "text-right" : "text-left"}`}>{t.status}</th>
                <th className={`px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 ${ar ? "text-right" : "text-left"}`}>{t.actions}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                    <School size={32} className="mx-auto mb-3 opacity-40" />
                    {t.noSchools}
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.id} className="border-b border-slate-50 transition hover:bg-blue-50/40">
                    <td className="px-4 py-3 font-semibold text-slate-800">{s.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{s.code}</td>
                    <td className="hidden px-4 py-3 text-slate-500 md:table-cell">{s.address ?? "\u2014"}</td>
                    <td className="hidden px-4 py-3 text-slate-500 lg:table-cell">{s.phone ?? "\u2014"}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${s.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                        {s.status === "active" ? t.active : t.inactive}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(s)} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-blue-50 hover:text-blue-700" title={t.edit}>
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => handleDelete(s.id)} disabled={deleting === s.id} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50" title={t.delete}>
                          {deleting === s.id ? <LoaderCircle size={14} className="animate-spin" /> : <Trash2 size={14} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm" onClick={() => setModal(null)}>
          <div className={`w-full max-w-lg rounded-2xl border border-white/80 bg-white/95 p-6 shadow-2xl backdrop-blur-xl ${ar ? "font-[El_Messiri]" : ""}`} onClick={(e) => e.stopPropagation()}>
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-800">{modal === "add" ? t.addSchool : t.edit}</h3>
              <button onClick={() => setModal(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">{t.name} *</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">{t.code} *</label>
                <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">{t.address}</label>
                <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">{t.phone}</label>
                  <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">{t.email}</label>
                  <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100" />
                </div>
              </div>
              {modal === "edit" && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">{t.status}</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as "active" | "inactive" })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100">
                    <option value="active">{t.active}</option>
                    <option value="inactive">{t.inactive}</option>
                  </select>
                </div>
              )}
            </div>
            <div className={`mt-6 flex gap-3 ${ar ? "flex-row-reverse" : ""}`}>
              <button onClick={handleSave} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white shadow transition hover:bg-blue-800 disabled:opacity-60">
                {saving && <LoaderCircle size={14} className="animate-spin" />}
                {t.save}
              </button>
              <button onClick={() => setModal(null)} className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50">{t.cancel}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}