"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  UserRound, Plus, Search, Pencil, Archive, RefreshCw,
  Users, Phone, Mail, Link2, X, CheckCircle2, AlertCircle,
} from "lucide-react";

type Locale = string;
type ParentRecord = {
  id: string;
  school_id: string;
  parent_number: string;
  first_name: string;
  last_name: string;
  other_names: string | null;
  email: string | null;
  phone: string;
  alternate_phone: string | null;
  occupation: string | null;
  address: string | null;
  relationship_notes: string | null;
  user_id: string | null;
  status: "active" | "inactive";
  created_at: string;
  archived_at: string | null;
};
type StudentRecord = {
  id: string;
  admission_number: string;
  first_name: string;
  last_name: string;
  other_names: string | null;
  class_name: string | null;
};
type ParentLink = {
  id: string;
  parent_id: string;
  student_id: string;
  relationship: string;
  is_primary: boolean;
  status: string;
};
type ParentForm = {
  parent_number: string;
  first_name: string;
  last_name: string;
  other_names: string;
  email: string;
  phone: string;
  alternate_phone: string;
  occupation: string;
  address: string;
  relationship_notes: string;
  status: "active" | "inactive";
};

const emptyForm: ParentForm = {
  parent_number: "", first_name: "", last_name: "", other_names: "",
  email: "", phone: "", alternate_phone: "", occupation: "",
  address: "", relationship_notes: "", status: "active",
};

export default function ParentsManagement({ locale }: { locale: Locale }) {
  const db = getSupabaseBrowserClient();
  const ar = locale === "ar";
  const [parents, setParents] = useState<ParentRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [links, setLinks] = useState<ParentLink[]>([]);
  const [schoolId, setSchoolId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState<ParentRecord | null>(null);
  const [modal, setModal] = useState(false);
  const [linkModal, setLinkModal] = useState<ParentRecord | null>(null);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [relationship, setRelationship] = useState("guardian");
  const [primary, setPrimary] = useState(false);
  const [form, setForm] = useState<ParentForm>(emptyForm);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const msg = {
    title: ar ? "إدارة أولياء الأمور" : "Parents Management",
    subtitle: ar ? "إدارة بيانات أولياء الأمور وربطهم بالطلاب" : "Manage guardians and securely link them to students.",
    add: ar ? "إضافة ولي أمر" : "Register parent",
    search: ar ? "ابحث بالاسم أو الرقم أو الهاتف..." : "Search name, number or phone...",
    all: ar ? "الكل" : "All records",
    active: ar ? "نشط" : "Active",
    inactive: ar ? "غير نشط" : "Inactive",
    number: ar ? "رقم ولي الأمر *" : "Parent number *",
    first: ar ? "الاسم الأول *" : "First name *",
    last: ar ? "اسم العائلة *" : "Last name *",
    other: ar ? "أسماء أخرى" : "Other names",
    phone: ar ? "رقم الهاتف *" : "Phone number *",
    altPhone: ar ? "هاتف بديل" : "Alternate phone",
    email: ar ? "البريد الإلكتروني" : "Email",
    occupation: ar ? "المهنة" : "Occupation",
    address: ar ? "العنوان" : "Address",
    notes: ar ? "ملاحظات" : "Notes",
    status: ar ? "الحالة" : "Status",
    save: ar ? "حفظ البيانات" : "Save parent",
    cancel: ar ? "إلغاء" : "Cancel",
    edit: ar ? "تعديل" : "Edit",
    archive: ar ? "أرشفة" : "Archive",
    link: ar ? "ربط طالب" : "Link child",
    children: ar ? "الأبناء المرتبطون" : "Linked children",
    noChildren: ar ? "لا يوجد أبناء مرتبطون" : "No linked children yet",
    chooseChild: ar ? "اختر طالباً" : "Choose a student",
    relationship: ar ? "صلة القرابة" : "Relationship",
    primary: ar ? "ولي الأمر الأساسي" : "Primary guardian",
    linkChild: ar ? "ربط الطالب" : "Link student",
    father: ar ? "الأب" : "Father",
    mother: ar ? "الأم" : "Mother",
    guardian: ar ? "ولي أمر" : "Guardian",
    grandparent: ar ? "جد أو جدة" : "Grandparent",
    otherRel: ar ? "أخرى" : "Other",
    total: ar ? "إجمالي أولياء الأمور" : "Total parents",
    linked: ar ? "روابط الأبناء" : "Child links",
    empty: ar ? "لم يتم العثور على أولياء أمور" : "No parents found",
    saved: ar ? "تم حفظ بيانات ولي الأمر." : "Parent saved successfully.",
    linkedOk: ar ? "تم ربط الطالب بنجاح." : "Student linked successfully.",
    archived: ar ? "تمت أرشفة ولي الأمر." : "Parent archived successfully.",
    loadError: ar ? "تعذر تحميل البيانات." : "Could not load records.",
    saveError: ar ? "تعذر حفظ البيانات." : "Could not save the parent.",
    linkError: ar ? "تعذر ربط الطالب. تحقق من عدم وجود رابط سابق." : "Could not link student. Check whether the link already exists.",
    confirmArchive: ar ? "هل تريد أرشفة ولي الأمر؟" : "Archive this parent record?",
    account: ar ? "الحساب" : "Account",
    noAccount: ar ? "غير مرتبط" : "Not linked",
    refresh: ar ? "تحديث" : "Refresh",
  };

  const load = useCallback(async () => {
    if (!db) {
      setError(msg.loadError);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    const { data: school, error: schoolError } = await db
      .from("schools").select("id").eq("code", "YHMS-001").maybeSingle();
    if (schoolError || !school) {
      setError(msg.loadError);
      setLoading(false);
      return;
    }
    setSchoolId(school.id);

    const [parentResult, studentResult, linkResult] = await Promise.all([
      db.from("parents")
        .select("*")
        .eq("school_id", school.id)
        .is("archived_at", null)
        .order("created_at", { ascending: false }),
      db.from("students")
        .select("id, admission_number, first_name, last_name, other_names, class_name")
        .eq("school_id", school.id)
        .is("archived_at", null)
        .eq("status", "active")
        .order("last_name"),
      db.from("parent_student_links")
        .select("id, parent_id, student_id, relationship, is_primary, status")
        .eq("school_id", school.id)
        .eq("status", "active"),
    ]);

    if (parentResult.error || studentResult.error || linkResult.error) {
      setError(
        parentResult.error?.message ||
        studentResult.error?.message ||
        linkResult.error?.message ||
        msg.loadError
      );
    } else {
      setParents((parentResult.data ?? []) as ParentRecord[]);
      setStudents((studentResult.data ?? []) as StudentRecord[]);
      setLinks((linkResult.data ?? []) as ParentLink[]);
    }
    setLoading(false);
  }, [db, ar]);

  useEffect(() => { queueMicrotask(() => { void load(); }); }, [load]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return parents.filter((p) => {
      const matchesFilter = filter === "all" || p.status === filter;
      const name = [p.first_name, p.last_name, p.other_names].filter(Boolean).join(" ").toLowerCase();
      const matchesSearch = !q || name.includes(q) ||
        p.parent_number.toLowerCase().includes(q) || p.phone.toLowerCase().includes(q) ||
        (p.email ?? "").toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [parents, search, filter]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setNotice("");
    setModal(true);
  }

  function openEdit(p: ParentRecord) {
    setEditing(p);
    setForm({
      parent_number: p.parent_number,
      first_name: p.first_name,
      last_name: p.last_name,
      other_names: p.other_names ?? "",
      email: p.email ?? "",
      phone: p.phone,
      alternate_phone: p.alternate_phone ?? "",
      occupation: p.occupation ?? "",
      address: p.address ?? "",
      relationship_notes: p.relationship_notes ?? "",
      status: p.status,
    });
    setError("");
    setNotice("");
    setModal(true);
  }

  async function saveParent(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db || !schoolId) return;
    setSaving(true);
    setError("");
    setNotice("");
    const { data: authData } = await db.auth.getUser();
    const payload = {
      ...form,
      school_id: schoolId,
      parent_number: form.parent_number.trim(),
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      other_names: form.other_names.trim() || null,
      email: form.email.trim() || null,
      phone: form.phone.trim(),
      alternate_phone: form.alternate_phone.trim() || null,
      occupation: form.occupation.trim() || null,
      address: form.address.trim() || null,
      relationship_notes: form.relationship_notes.trim() || null,
    };
    const result = editing
      ? await db.from("parents").update(payload).eq("id", editing.id).eq("school_id", schoolId).select("id").single()
      : await db.from("parents").insert({
          ...payload, created_by: authData.user?.id ?? null,
        }).select("id").single();

    if (result.error) {
      setError(result.error.message || msg.saveError);
    } else {
      setModal(false);
      setNotice(msg.saved);
      await load();
      setNotice(msg.saved);
    }
    setSaving(false);
  }

  async function archiveParent(p: ParentRecord) {
    if (!db || !window.confirm(msg.confirmArchive)) return;
    setError("");
    const { error: updateError } = await db.from("parents")
      .update({ archived_at: new Date().toISOString(), status: "inactive" })
      .eq("id", p.id).eq("school_id", schoolId);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setNotice(msg.archived);
    await load();
    setNotice(msg.archived);
  }

  async function linkChild(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db || !linkModal || !schoolId || !selectedStudent) return;
    setSaving(true);
    setError("");
    const { data: authData } = await db.auth.getUser();
    const { error: insertError } = await db.from("parent_student_links").insert({
      school_id: schoolId,
      parent_id: linkModal.id,
      student_id: selectedStudent,
      relationship,
      is_primary: primary,
      created_by: authData.user?.id ?? null,
      status: "active",
    });
    if (insertError) {
      setError(insertError.message || msg.linkError);
    } else {
      setLinkModal(null);
      setSelectedStudent("");
      setPrimary(false);
      setNotice(msg.linkedOk);
      await load();
      setNotice(msg.linkedOk);
    }
    setSaving(false);
  }

  async function unlinkChild(link: ParentLink) {
    if (!db) return;
    const { error: updateError } = await db.from("parent_student_links")
      .update({ status: "inactive" }).eq("id", link.id).eq("school_id", schoolId);
    if (updateError) setError(updateError.message);
    else {
      await load();
      setNotice(ar ? "تم إلغاء ربط الطالب." : "Student link removed.");
    }
  }

  const inputClass = "mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100";
  const labelClass = "block text-xs font-semibold text-slate-600";
  const field = (key: keyof ParentForm, label: string, required = false, type = "text") => (
    <label className={labelClass} key={key}>
      {label}{required ? " *" : ""}
      <input className={inputClass} type={type} required={required}
        value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
      />
    </label>
  );

  return (
    <section className="space-y-6" dir={ar ? "rtl" : "ltr"}>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">YHMS / {msg.title}</p>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">{msg.title}</h1>
          <p className="mt-2 text-sm text-slate-500">{msg.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <RefreshCw size={16} />{msg.refresh}
          </button>
          <button onClick={openCreate} className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-900/15 hover:bg-blue-800">
            <Plus size={17} />{msg.add}
          </button>
        </div>
      </div>

      {notice && <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><CheckCircle2 size={17}/>{notice}<button className="ms-auto" onClick={() => setNotice("")} aria-label="Dismiss"><X size={16}/></button></div>}
      {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"><AlertCircle size={17} className="mt-0.5 shrink-0"/><span className="break-words">{error}</span></div>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="yhms-glass-panel rounded-2xl border border-white/80 bg-white/70 p-5 shadow-sm">
          <div className="flex items-center justify-between"><span className="text-sm text-slate-500">{msg.total}</span><UserRound className="text-blue-700" size={20}/></div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">{loading ? "—" : parents.length}</p>
        </div>
        <div className="yhms-glass-panel rounded-2xl border border-white/80 bg-white/70 p-5 shadow-sm">
          <div className="flex items-center justify-between"><span className="text-sm text-slate-500">{msg.linked}</span><Link2 className="text-violet-700" size={20}/></div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">{loading ? "—" : links.length}</p>
        </div>
        <div className="yhms-glass-panel rounded-2xl border border-white/80 bg-white/70 p-5 shadow-sm">
          <div className="flex items-center justify-between"><span className="text-sm text-slate-500">{msg.active}</span><Users className="text-emerald-700" size={20}/></div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">{loading ? "—" : parents.filter((p) => p.status === "active").length}</p>
        </div>
      </div>

      <div className="yhms-glass-panel rounded-2xl border border-white/80 bg-white/65 p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search size={17} className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${ar ? "right-3" : "left-3"}`}/>
            <input className={`${inputClass} mt-0 ${ar ? "pr-10" : "pl-10"}`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={msg.search}/>
          </div>
          <select className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">{msg.all}</option><option value="active">{msg.active}</option><option value="inactive">{msg.inactive}</option>
          </select>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-start text-sm">
            <thead><tr className="border-b border-slate-200 text-xs text-slate-500">
              <th className="px-3 py-3 text-start">{msg.first}</th>
              <th className="px-3 py-3 text-start">{msg.number}</th>
              <th className="px-3 py-3 text-start">{msg.phone}</th>
              <th className="px-3 py-3 text-start">{msg.children}</th>
              <th className="px-3 py-3 text-start">{msg.status}</th>
              <th className="px-3 py-3 text-end">{ar ? "الإجراءات" : "Actions"}</th>
            </tr></thead>
            <tbody>
              {visible.map((p) => {
                const childLinks = links.filter((l) => l.parent_id === p.id);
                return <tr key={p.id} className="border-b border-slate-100 last:border-0 hover:bg-blue-50/40">
                  <td className="px-3 py-4">
                    <p className="font-bold text-slate-800">{[p.first_name, p.other_names, p.last_name].filter(Boolean).join(" ")}</p>
                    {p.email && <p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><Mail size={12}/>{p.email}</p>}
                  </td>
                  <td className="px-3 py-4 font-mono text-xs">{p.parent_number}</td>
                  <td className="px-3 py-4"><span className="flex items-center gap-1.5"><Phone size={13} className="text-slate-400"/>{p.phone}</span></td>
                  <td className="px-3 py-4">
                    <button onClick={() => { setLinkModal(p); setSelectedStudent(""); setError(""); }} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-50 px-2.5 py-1.5 text-xs font-bold text-violet-700 hover:bg-violet-100"><Link2 size={13}/>{childLinks.length} · {msg.link}</button>
                    {childLinks.length > 0 && <div className="mt-2 space-y-1">{childLinks.map((l) => {
                      const s = students.find((st) => st.id === l.student_id);
                      return <div key={l.id} className="flex items-center gap-2 text-xs text-slate-600">
                        <span>{s ? `${s.first_name} ${s.last_name}` : (ar ? "طالب مرتبط" : "Linked student")}{l.is_primary ? " ★" : ""}</span>
                        <button onClick={() => void unlinkChild(l)} className="text-red-500 hover:text-red-700" title={ar ? "إلغاء الربط" : "Remove link"}><X size={12}/></button>
                      </div>;
                    })}</div>}
                  </td>
                  <td className="px-3 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${p.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{p.status === "active" ? msg.active : msg.inactive}</span></td>
                  <td className="px-3 py-4"><div className="flex justify-end gap-1">
                    <button onClick={() => openEdit(p)} className="rounded-lg p-2 text-blue-700 hover:bg-blue-50" title={msg.edit}><Pencil size={16}/></button>
                    <button onClick={() => void archiveParent(p)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" title={msg.archive}><Archive size={16}/></button>
                  </div></td>
                </tr>;
              })}
            </tbody>
          </table>
          {!loading && visible.length === 0 && <div className="py-14 text-center text-sm text-slate-500"><UserRound size={28} className="mx-auto mb-3 text-slate-300"/>{msg.empty}</div>}
          {loading && <div className="py-12 text-center text-sm text-slate-500">{ar ? "جارٍ تحميل البيانات..." : "Loading parent records..."}</div>}
        </div>
      </div>

      {modal && <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6">
        <form onSubmit={saveParent} className="my-auto max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/70 bg-white p-5 shadow-2xl sm:p-7">
          <div className="mb-6 flex items-start justify-between gap-3">
            <div><h2 className="text-xl font-extrabold text-slate-900">{editing ? msg.edit : msg.add}</h2><p className="mt-1 text-xs text-slate-500">{msg.subtitle}</p></div>
            <button type="button" onClick={() => setModal(false)} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100" aria-label={msg.cancel}><X size={19}/></button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("parent_number", msg.number, true)}
            {field("phone", msg.phone, true, "tel")}
            {field("first_name", msg.first, true)}
            {field("last_name", msg.last, true)}
            {field("other_names", msg.other)}
            {field("email", msg.email, false, "email")}
            {field("alternate_phone", msg.altPhone, false, "tel")}
            {field("occupation", msg.occupation)}
            {field("address", msg.address)}
            {field("relationship_notes", msg.notes)}
            <label className={labelClass}>{msg.status}
              <select className={inputClass} value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ParentForm["status"] }))}>
                <option value="active">{msg.active}</option><option value="inactive">{msg.inactive}</option>
              </select>
            </label>
          </div>
          <div className="mt-6 flex flex-col-reverse justify-end gap-2 sm:flex-row">
            <button type="button" onClick={() => setModal(false)} className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600">{msg.cancel}</button>
            <button disabled={saving} className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">{saving ? (ar ? "جارٍ الحفظ..." : "Saving...") : msg.save}</button>
          </div>
        </form>
      </div>}

      {linkModal && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
        <form onSubmit={linkChild} className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
          <div className="mb-5 flex items-start justify-between">
            <div><h2 className="text-xl font-extrabold">{msg.link}</h2><p className="mt-1 text-sm text-slate-500">{linkModal.first_name} {linkModal.last_name}</p></div>
            <button type="button" onClick={() => setLinkModal(null)} className="rounded-xl p-2 hover:bg-slate-100" aria-label={msg.cancel}><X size={18}/></button>
          </div>
          <label className={labelClass}>{msg.chooseChild}
            <select required className={inputClass} value={selectedStudent} onChange={(e) => setSelectedStudent(e.target.value)}>
              <option value="">{msg.chooseChild}</option>
              {students.filter((s) => !links.some((l) => l.parent_id === linkModal.id && l.student_id === s.id && l.status === "active")).map((s) =>
                <option key={s.id} value={s.id}>{s.admission_number} — {s.first_name} {s.last_name}{s.class_name ? ` (${s.class_name})` : ""}</option>
              )}
            </select>
          </label>
          <label className={`${labelClass} mt-4`}>{msg.relationship}
            <select className={inputClass} value={relationship} onChange={(e) => setRelationship(e.target.value)}>
              <option value="father">{msg.father}</option><option value="mother">{msg.mother}</option><option value="guardian">{msg.guardian}</option><option value="grandparent">{msg.grandparent}</option><option value="other">{msg.otherRel}</option>
            </select>
          </label>
          <label className="mt-4 flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={primary} onChange={(e) => setPrimary(e.target.checked)}/>{msg.primary}</label>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={() => setLinkModal(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm">{msg.cancel}</button>
            <button disabled={saving || !selectedStudent} className="rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{saving ? "…" : msg.linkChild}</button>
          </div>
        </form>
      </div>}
    </section>
  );
}