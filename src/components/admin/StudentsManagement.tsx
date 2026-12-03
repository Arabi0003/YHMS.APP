"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle, CheckCircle2, GraduationCap, LoaderCircle, Pencil,
  Plus, RefreshCw, Search, Users, X, Save
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { RiskAssessmentBadge } from "@/components/admin/RiskAssessmentBadge";

type Student = {
  id: string;
  school_id: string;
  admission_number: string;
  first_name: string;
  last_name: string;
  other_names: string | null;
  gender: string | null;
  date_of_birth: string | null;
  class_name: string | null;
  guardian_name: string | null;
  guardian_phone: string | null;
  guardian_email: string | null;
  address: string | null;
  status: string;
  notes: string | null;
  created_at: string;
};

type StudentForm = {
  admission_number: string;
  first_name: string;
  last_name: string;
  other_names: string;
  gender: string;
  date_of_birth: string;
  class_name: string;
  guardian_name: string;
  guardian_phone: string;
  guardian_email: string;
  address: string;
  status: string;
  notes: string;
};

const emptyForm: StudentForm = {
  admission_number: "", first_name: "", last_name: "", other_names: "",
  gender: "", date_of_birth: "", class_name: "", guardian_name: "",
  guardian_phone: "", guardian_email: "", address: "",
  status: "active", notes: ""
};

export default function StudentsManagement({ locale }: { locale: string }) {
  const ar = locale === "ar";
  const db = getSupabaseBrowserClient();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [schoolId, setSchoolId] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState<Student | null>(null);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState<StudentForm>(emptyForm);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const words = ar ? {
    title: "إدارة الطلاب", subtitle: "سجلات الطلاب المسجلة في قاعدة البيانات",
    add: "إضافة طالب", search: "ابحث بالاسم أو الرقم أو الفصل...",
    all: "جميع الحالات", active: "نشط", inactive: "غير نشط",
    graduated: "متخرج", withdrawn: "منسحب", total: "إجمالي الطلاب",
    shown: "السجلات المعروضة", admission: "رقم القيد", first: "الاسم الأول",
    last: "اسم العائلة", other: "أسماء أخرى", gender: "الجنس",
    male: "ذكر", female: "أنثى", dob: "تاريخ الميلاد", className: "الفصل",
    guardian: "اسم ولي الأمر", phone: "هاتف ولي الأمر", email: "البريد الإلكتروني",
    address: "العنوان", status: "الحالة", notes: "ملاحظات",
    save: "حفظ الطالب", cancel: "إلغاء", edit: "تعديل", loading: "جارٍ تحميل السجلات...",
    empty: "لا توجد سجلات طلاب مطابقة.", noData: "لا يوجد طلاب مسجلون بعد.",
    retry: "إعادة المحاولة", required: "رقم القيد والاسم الأول واسم العائلة مطلوبة.",
    saved: "تم حفظ سجل الطالب.", duplicate: "رقم القيد مستخدم بالفعل في هذه المدرسة.",
    failed: "تعذر إكمال العملية. تحقق من الاتصال والصلاحيات.",
    new: "طالب جديد", updated: "آخر تحديث عند الحفظ", refresh: "تحديث",
    database: "قاعدة البيانات", connected: "السجلات الحقيقية", allClasses: "كل الفصول"
  } : {
    title: "Students Management", subtitle: "Manage student records stored in your school database",
    add: "Add student", search: "Search name, admission number or class...",
    all: "All statuses", active: "Active", inactive: "Inactive",
    graduated: "Graduated", withdrawn: "Withdrawn", total: "Total students",
    shown: "Records displayed", admission: "Admission number", first: "First name",
    last: "Last name", other: "Other names", gender: "Gender",
    male: "Male", female: "Female", dob: "Date of birth", className: "Class",
    guardian: "Guardian name", phone: "Guardian phone", email: "Guardian email",
    address: "Address", status: "Status", notes: "Notes",
    save: "Save student", cancel: "Cancel", edit: "Edit", loading: "Loading student records...",
    empty: "No student records match your search.", noData: "No students registered yet.",
    retry: "Try again", required: "Admission number, first name and last name are required.",
    saved: "Student record saved successfully.", duplicate: "That admission number already exists in this school.",
    failed: "The operation failed. Check your connection and permissions.",
    new: "New student", updated: "Updated when saved", refresh: "Refresh",
    database: "Database", connected: "Live records", allClasses: "All classes"
  };

  const load = useCallback(async () => {
    if (!db) {
      setError("Supabase configuration is missing. Check your NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY environment variables.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { data: school, error: schoolError } = await db
        .from("schools").select("id").eq("code", "YHMS-001").maybeSingle();
      if (schoolError) throw schoolError;
      if (!school) throw new Error("School YHMS-001 was not found. Verify the seeded school record.");
      setSchoolId(school.id);

      const { data, error: studentError } = await db
        .from("students").select("*").eq("school_id", school.id)
        .order("created_at", { ascending: false });
      if (studentError) throw studentError;
      setStudents((data ?? []) as Student[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : words.failed);
    } finally {
      setLoading(false);
    }
  }, [db, words.failed]);

  useEffect(() => { queueMicrotask(() => { void load(); }); }, [load]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matches = !q || [
        s.admission_number, s.first_name, s.last_name, s.other_names, s.class_name
      ].some((v) => (v ?? "").toLowerCase().includes(q));
      return matches && (filter === "all" || s.status === filter);
    });
  }, [students, search, filter]);

  function startNew() {
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setNotice("");
    setModal(true);
  }

  function startEdit(s: Student) {
    setEditing(s);
    setForm({
      admission_number: s.admission_number ?? "",
      first_name: s.first_name ?? "",
      last_name: s.last_name ?? "",
      other_names: s.other_names ?? "",
      gender: s.gender ?? "",
      date_of_birth: s.date_of_birth ?? "",
      class_name: s.class_name ?? "",
      guardian_name: s.guardian_name ?? "",
      guardian_phone: s.guardian_phone ?? "",
      guardian_email: s.guardian_email ?? "",
      address: s.address ?? "",
      status: s.status ?? "active",
      notes: s.notes ?? ""
    });
    setError("");
    setNotice("");
    setModal(true);
  }

  function field<K extends keyof StudentForm>(key: K, value: StudentForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db || !schoolId) return;
    if (!form.admission_number.trim() || !form.first_name.trim() || !form.last_name.trim()) {
      setError(words.required);
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    const payload = {
      admission_number: form.admission_number.trim(),
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      other_names: form.other_names.trim() || null,
      gender: form.gender || null,
      date_of_birth: form.date_of_birth || null,
      class_name: form.class_name.trim() || null,
      guardian_name: form.guardian_name.trim() || null,
      guardian_phone: form.guardian_phone.trim() || null,
      guardian_email: form.guardian_email.trim() || null,
      address: form.address.trim() || null,
      status: form.status,
      notes: form.notes.trim() || null,
      updated_at: new Date().toISOString()
    };
    try {
      if (editing) {
        const { error: updateError } = await db.from("students")
          .update(payload).eq("id", editing.id).eq("school_id", schoolId);
        if (updateError) throw updateError;
      } else {
        const { data: authData } = await db.auth.getUser();
        const { error: insertError } = await db.from("students").insert({
          ...payload, school_id: schoolId, created_by: authData.user?.id ?? null
        });
        if (insertError) throw insertError;
      }
      setModal(false);
      setNotice(words.saved);
      await load();
    } catch (e) {
      const err = e as { code?: string; message?: string };
      setError(err.code === "23505" ? words.duplicate : (err.message || words.failed));
    } finally {
      setSaving(false);
    }
  }

  const inputClass = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";
  const labelClass = "block text-xs font-semibold text-slate-600";
  const statusLabel = (s: string) => ({
    active: words.active, inactive: words.inactive,
    graduated: words.graduated, withdrawn: words.withdrawn
  }[s] ?? s);

  return (
    <section dir={ar ? "rtl" : "ltr"} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700">
            <GraduationCap size={16} /> {words.database}
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold normal-case tracking-normal text-emerald-700">{words.connected}</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{words.title}</h1>
          <p className="mt-2 text-sm text-slate-500">{words.subtitle}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> {words.refresh}
          </button>
          <button type="button" onClick={startNew} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700">
            <Plus size={17} /> {words.add}
          </button>
        </div>
      </div>

      {notice && <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"><CheckCircle2 size={18} />{notice}</div>}
      {error && !modal && <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><AlertCircle size={18} className="mt-0.5 shrink-0" /><div className="min-w-0 flex-1"><p>{error}</p><button type="button" onClick={() => void load()} className="mt-2 font-bold underline">{words.retry}</button></div></div>}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">{words.total}</span>
            <span className="rounded-xl bg-blue-50 p-2.5 text-blue-700"><Users size={20}/></span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">{loading ? "—" : students.length}</p>
          <p className="mt-1 text-xs text-slate-400">{words.connected}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">{words.shown}</span>
            <span className="rounded-xl bg-indigo-50 p-2.5 text-indigo-700"><GraduationCap size={20}/></span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">{loading ? "—" : visible.length}</p>
          <p className="mt-1 text-xs text-slate-400">{words.allClasses}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="relative flex-1 sm:max-w-md">
            <Search size={17} className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${ar ? "right-3.5" : "left-3.5"}`} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={words.search} className={`${inputClass} mt-0 ${ar ? "pr-10" : "pl-10"}`} />
          </div>
          <select aria-label={words.status} value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none focus:border-blue-500">
            <option value="all">{words.all}</option>
            <option value="active">{words.active}</option>
            <option value="inactive">{words.inactive}</option>
            <option value="graduated">{words.graduated}</option>
            <option value="withdrawn">{words.withdrawn}</option>
          </select>
        </div>

        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-sm text-slate-500"><LoaderCircle size={28} className="animate-spin text-blue-600"/>{words.loading}</div>
        ) : error ? (
          <div className="flex min-h-48 items-center justify-center px-6 text-center text-sm text-slate-500">{words.failed}</div>
        ) : visible.length === 0 ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
            <span className="mb-4 rounded-2xl bg-slate-100 p-4 text-slate-500"><Users size={28}/></span>
            <h2 className="font-bold text-slate-800">{students.length === 0 ? words.noData : words.empty}</h2>
            <p className="mt-2 max-w-sm text-sm text-slate-500">{students.length === 0 ? words.subtitle : words.search}</p>
            {students.length === 0 && <button type="button" onClick={startNew} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white"><Plus size={16}/>{words.add}</button>}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-start text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4 text-start">{words.admission}</th>
                  <th className="px-5 py-4 text-start">{words.first}</th>
                  <th className="px-5 py-4 text-start">{words.className}</th>
                  <th className="px-5 py-4 text-start">{words.guardian}</th>
                  <th className="px-5 py-4 text-start">{words.status}</th>
                  <th className="px-5 py-4 text-start">{ar ? "\u0627\u0644\u0645\u062E\u0627\u0637\u0631\u0629 \u0627\u0644\u0630\u0643\u064A\u0629" : "Risk Level"}</th>
                  <th className="px-5 py-4 text-end">{words.edit}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((s) => (
                  <tr key={s.id} className="transition hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-blue-700">{s.admission_number}</td>
                    <td className="px-5 py-4"><p className="font-bold text-slate-800">{[s.first_name, s.other_names, s.last_name].filter(Boolean).join(" ")}</p>{s.gender && <p className="mt-1 text-xs capitalize text-slate-400">{s.gender.replaceAll("_", " ")}</p>}</td>
                    <td className="px-5 py-4 text-slate-600">{s.class_name || "—"}</td>
                    <td className="px-5 py-4"><p className="text-slate-700">{s.guardian_name || "—"}</p><p className="mt-1 text-xs text-slate-400">{s.guardian_phone || ""}</p></td>
                    <td className="px-5 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${s.status === "active" ? "bg-emerald-50 text-emerald-700" : s.status === "graduated" ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-600"}`}>{statusLabel(s.status)}</span></td>
                    <td className="px-5 py-4"><RiskAssessmentBadge status={s.status === "active" ? "on_track" : "needs_attention"} locale={locale} /></td>
                    <td className="px-5 py-4 text-end"><button type="button" aria-label={`${words.edit} ${s.first_name}`} onClick={() => startEdit(s)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-blue-700"><Pencil size={14}/>{words.edit}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && !error && visible.length > 0 && <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">{visible.length} / {students.length}</div>}
      </div>

      {modal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setModal(false); }}>
          <div role="dialog" aria-modal="true" aria-labelledby="student-form-title" className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-7">
              <div><h2 id="student-form-title" className="text-lg font-extrabold text-slate-900">{editing ? words.edit : words.new}</h2><p className="mt-1 text-xs text-slate-500">{words.subtitle}</p></div>
              <button type="button" disabled={saving} onClick={() => setModal(false)} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100" aria-label="Close"><X size={20}/></button>
            </div>
            <form onSubmit={save} className="space-y-6 p-5 sm:p-7">
              {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div>}
              <div><h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-blue-700">{words.admission}</h3><div className="grid gap-4 sm:grid-cols-3">
                <label className={labelClass}>{words.admission} *<input required maxLength={60} value={form.admission_number} onChange={(e) => field("admission_number",e.target.value)} className={inputClass}/></label>
                <label className={labelClass}>{words.first} *<input required maxLength={100} value={form.first_name} onChange={(e) => field("first_name",e.target.value)} className={inputClass}/></label>
                <label className={labelClass}>{words.last} *<input required maxLength={100} value={form.last_name} onChange={(e) => field("last_name",e.target.value)} className={inputClass}/></label>
                <label className={labelClass}>{words.other}<input maxLength={100} value={form.other_names} onChange={(e) => field("other_names",e.target.value)} className={inputClass}/></label>
                <label className={labelClass}>{words.gender}<select value={form.gender} onChange={(e) => field("gender",e.target.value)} className={inputClass}><option value="">—</option><option value="male">{words.male}</option><option value="female">{words.female}</option><option value="other">Other</option><option value="prefer_not_to_say">Prefer not to say</option></select></label>
                <label className={labelClass}>{words.dob}<input type="date" value={form.date_of_birth} onChange={(e) => field("date_of_birth",e.target.value)} className={inputClass}/></label>
                <label className={labelClass}>{words.className}<input maxLength={100} value={form.class_name} onChange={(e) => field("class_name",e.target.value)} className={inputClass}/></label>
                <label className={labelClass}>{words.status}<select value={form.status} onChange={(e) => field("status",e.target.value)} className={inputClass}><option value="active">{words.active}</option><option value="inactive">{words.inactive}</option><option value="graduated">{words.graduated}</option><option value="withdrawn">{words.withdrawn}</option></select></label>
              </div></div>
              <div><h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-blue-700">{words.guardian}</h3><div className="grid gap-4 sm:grid-cols-2">
                <label className={labelClass}>{words.guardian}<input maxLength={160} value={form.guardian_name} onChange={(e) => field("guardian_name",e.target.value)} className={inputClass}/></label>
                <label className={labelClass}>{words.phone}<input type="tel" maxLength={40} value={form.guardian_phone} onChange={(e) => field("guardian_phone",e.target.value)} className={inputClass}/></label>
                <label className={labelClass}>{words.email}<input type="email" maxLength={254} value={form.guardian_email} onChange={(e) => field("guardian_email",e.target.value)} className={inputClass}/></label>
                <label className={labelClass}>{words.address}<input maxLength={300} value={form.address} onChange={(e) => field("address",e.target.value)} className={inputClass}/></label>
              </div></div>
              <label className={labelClass}>{words.notes}<textarea rows={3} maxLength={2000} value={form.notes} onChange={(e) => field("notes",e.target.value)} className={inputClass}/></label>
              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button type="button" disabled={saving} onClick={() => setModal(false)} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50">{words.cancel}</button>
                <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-60">{saving ? <LoaderCircle size={17} className="animate-spin"/> : <Save size={17}/>} {words.save}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
