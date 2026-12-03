"use client";

import { useCallback, useEffect, useState, type FormEvent, Fragment } from "react";
import {
  Search, Plus, RefreshCw, Pencil, X, Users, UserCheck, UserX,
  AlertCircle, CheckCircle2, ChevronDown, ChevronUp, BookOpen,
  UsersRound, History, Link2, Unlink, Eye, LoaderCircle,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

/* ── Types ──────────────────────────────────────────────────────── */

type Teacher = {
  id: string; school_id: string; staff_number: string;
  first_name: string; last_name: string; other_names: string | null;
  email: string | null; phone: string | null; gender: string | null;
  date_of_birth: string | null; joining_date: string | null;
  qualification: string | null; specialization: string | null;
  address: string | null; notes: string | null;
  status: "active" | "inactive"; created_at: string;
};

type TeacherForm = {
  staff_number: string; first_name: string; last_name: string;
  other_names: string; email: string; phone: string; gender: string;
  date_of_birth: string; joining_date: string; qualification: string;
  specialization: string; address: string; notes: string;
  status: "active" | "inactive";
};

type ClassRecord = { id: string; name: string; code: string | null; status: string };
type GroupRecord = { id: string; name: string; code: string | null; status: string };

type ClassAssignment = {
  id: string; class_id: string; assignment_role: string;
  status: string; assigned_at: string; ended_at: string | null;
  classes?: { name: string; code: string | null } | null;
};

type GroupAssignment = {
  id: string; group_id: string; assignment_role: string;
  status: string; assigned_at: string; ended_at: string | null;
  school_groups?: { name: string; code: string | null } | null;
};

const SCHOOL_CODE = "YHMS-001";

const emptyForm: TeacherForm = {
  staff_number: "", first_name: "", last_name: "", other_names: "",
  email: "", phone: "", gender: "", date_of_birth: "", joining_date: "",
  qualification: "", specialization: "", address: "", notes: "", status: "active",
};

/* ── Component ──────────────────────────────────────────────────── */

export default function TeachersManagement({ locale = "en" }: { locale?: string }) {
  const ar = locale === "ar";
  const supabase = getSupabaseBrowserClient();

  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<ClassRecord[]>([]);
  const [groups, setGroups] = useState<GroupRecord[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [form, setForm] = useState<TeacherForm>(emptyForm);
  const [schoolId, setSchoolId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  /* Expansion state */
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [classAssignments, setClassAssignments] = useState<Record<string, ClassAssignment[]>>({});
  const [groupAssignments, setGroupAssignments] = useState<Record<string, GroupAssignment[]>>({});
  const [assignLoading, setAssignLoading] = useState(false);
  const [assignClassId, setAssignClassId] = useState("");
  const [assignGroupId, setAssignGroupId] = useState("");

  const msg = {
    title: ar ? "\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0645\u0639\u0644\u0645\u064A\u0646" : "Teachers Management",
    subtitle: ar ? "\u0625\u062F\u0627\u0631\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0639\u0644\u0645\u064A\u0646 \u0648\u062D\u0633\u0627\u0628\u0627\u062A\u0647\u0645 \u0627\u0644\u0648\u0638\u064A\u0641\u064A\u0629." : "Manage teacher records and employment details.",
    add: ar ? "\u0625\u0636\u0627\u0641\u0629 \u0645\u0639\u0644\u0645" : "Register Teacher",
    search: ar ? "\u0627\u0628\u062D\u062B \u0628\u0627\u0644\u0627\u0633\u0645 \u0623\u0648 \u0627\u0644\u0631\u0642\u0645 \u0627\u0644\u0648\u0638\u064A\u0641\u064A..." : "Search name, staff number or phone...",
    all: ar ? "\u062C\u0645\u064A\u0639 \u0627\u0644\u062D\u0627\u0644\u0627\u062A" : "All statuses",
    active: ar ? "\u0646\u0634\u0637" : "Active",
    inactive: ar ? "\u063A\u064A\u0631 \u0646\u0634\u0637" : "Inactive",
    total: ar ? "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0645\u0639\u0644\u0645\u064A\u0646" : "Total teachers",
    activeTotal: ar ? "\u0627\u0644\u0645\u0639\u0644\u0645\u0648\u0646 \u0627\u0644\u0646\u0634\u0637\u0648\u0646" : "Active teachers",
    inactiveTotal: ar ? "\u0627\u0644\u0645\u0639\u0644\u0645\u0648\u0646 \u063A\u064A\u0631 \u0627\u0644\u0646\u0634\u0637\u064A\u0646" : "Inactive teachers",
    staffNo: ar ? "\u0627\u0644\u0631\u0642\u0645 \u0627\u0644\u0648\u0638\u064A\u0641\u064A" : "Staff number",
    first: ar ? "\u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u0623\u0648\u0644" : "First name",
    last: ar ? "\u0627\u0633\u0645 \u0627\u0644\u0639\u0627\u0626\u0644\u0629" : "Last name",
    other: ar ? "\u0627\u0644\u0623\u0633\u0645\u0627\u0621 \u0627\u0644\u0623\u062E\u0631\u0649" : "Other names",
    email: ar ? "\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A" : "Email",
    phone: ar ? "\u0631\u0642\u0645 \u0627\u0644\u0647\u0627\u062A\u0641" : "Phone number",
    gender: ar ? "\u0627\u0644\u062C\u0646\u0633" : "Gender",
    male: ar ? "\u0630\u0643\u0631" : "Male",
    female: ar ? "\u0623\u0646\u062B\u0649" : "Female",
    dob: ar ? "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0645\u064A\u0644\u0627\u062F" : "Date of birth",
    joining: ar ? "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0627\u0644\u062A\u062D\u0627\u0642" : "Joining date",
    qualification: ar ? "\u0627\u0644\u0645\u0624\u0647\u0644 \u0627\u0644\u0639\u0644\u0645\u064A" : "Qualification",
    specialization: ar ? "\u0627\u0644\u062A\u062E\u0635\u0635" : "Specialization",
    address: ar ? "\u0627\u0644\u0639\u0646\u0648\u0627\u0646" : "Address",
    notes: ar ? "\u0645\u0644\u0627\u062D\u0638\u0627\u062A" : "Notes",
    save: ar ? "\u062D\u0641\u0638 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A" : "Save teacher",
    saving: ar ? "\u062C\u0627\u0631\u064D \u0627\u0644\u062D\u0641\u0638..." : "Saving...",
    cancel: ar ? "\u0625\u0644\u063A\u0627\u0621" : "Cancel",
    edit: ar ? "\u062A\u0639\u062F\u064A\u0644" : "Edit",
    changeStatus: ar ? "\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u062D\u0627\u0644\u0629" : "Change status",
    noRecords: ar ? "\u0644\u0627 \u062A\u0648\u062C\u062F \u0633\u062C\u0644\u0627\u062A \u0644\u0644\u0645\u0639\u0644\u0645\u064A\u0646." : "No teacher records found.",
    loading: ar ? "\u062C\u0627\u0631\u064D \u062A\u062D\u0645\u064A\u0644 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0639\u0644\u0645\u064A\u0646..." : "Loading teacher records...",
    retry: ar ? "\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629" : "Retry",
    required: ar ? "\u064A\u0631\u062C\u0649 \u062A\u0639\u0628\u0626\u0629 \u0627\u0644\u0631\u0642\u0645 \u0627\u0644\u0648\u0638\u064A\u0641\u064A \u0648\u0627\u0644\u0627\u0633\u0645." : "Staff number, first name and last name are required.",
    registered: ar ? "\u062A\u0645 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0645\u0639\u0644\u0645 \u0628\u0646\u062C\u0627\u062D." : "Teacher registered successfully.",
    updated: ar ? "\u062A\u0645 \u062A\u062D\u062F\u064A\u062B \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0639\u0644\u0645." : "Teacher details updated successfully.",
    statusSaved: ar ? "\u062A\u0645 \u062A\u062D\u062F\u064A\u062B \u062D\u0627\u0644\u0629 \u0627\u0644\u0645\u0639\u0644\u0645." : "Teacher status updated.",
    configError: ar ? "\u062A\u0639\u0630\u0631 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A." : "Unable to connect to Supabase.",
    schoolError: ar ? "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0627\u0644\u0645\u062F\u0631\u0633\u0629." : `School ${SCHOOL_CODE} not found.`,
    loadError: ar ? "\u062A\u0639\u0630\u0631 \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0645\u0639\u0644\u0645\u064A\u0646." : "Could not load teachers.",
    saveError: ar ? "\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A." : "Could not save teacher.",
    duplicate: ar ? "\u0627\u0644\u0631\u0642\u0645 \u0627\u0644\u0648\u0638\u064A\u0641\u064A \u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0627\u0644\u0641\u0639\u0644." : "Staff number already in use.",
    empty: "\u2014",
    classes: ar ? "\u0627\u0644\u0641\u0635\u0648\u0644" : "Classes",
    groups: ar ? "\u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0627\u062A" : "Groups",
    movements: ar ? "\u0633\u062C\u0644 \u0627\u0644\u062D\u0631\u0643\u0627\u062A" : "Movement History",
    assignClass: ar ? "\u062A\u0639\u064A\u064A\u0646 \u0641\u064A \u0641\u0635\u0644" : "Assign to Class",
    assignGroup: ar ? "\u062A\u0639\u064A\u064A\u0646 \u0641\u064A \u0645\u062C\u0645\u0648\u0639\u0629" : "Assign to Group",
    unassign: ar ? "\u0625\u0632\u0627\u0644\u0629" : "Remove",
    noClasses: ar ? "\u0644\u0627 \u062A\u0648\u062C\u062F \u0641\u0635\u0648\u0644 \u0645\u062A\u0627\u062D\u0629." : "No classes available.",
    noGroups: ar ? "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u062C\u0645\u0648\u0639\u0627\u062A \u0645\u062A\u0627\u062D\u0629." : "No groups available.",
    noAssignments: ar ? "\u0644\u0627 \u062A\u0648\u062C\u062F \u062A\u0639\u064A\u064A\u0646\u0627\u062A \u062D\u0627\u0644\u064A\u0629." : "No current assignments.",
    noMovements: ar ? "\u0644\u0627 \u064A\u0648\u062C\u062F \u0633\u062C\u0644 \u062D\u0631\u0643\u0627\u062A." : "No movement history.",
    assignedAt: ar ? "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u062A\u0639\u064A\u064A\u0646" : "Assigned",
    endedAt: ar ? "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0627\u0646\u062A\u0647\u0627\u0621" : "Ended",
    role: ar ? "\u0627\u0644\u062F\u0648\u0631" : "Role",
    monitoring: ar ? "\u0645\u0631\u0627\u0642\u0628\u0629 \u0627\u0644\u0645\u0639\u0644\u0645" : "Teacher Monitoring",
    currentLoad: ar ? "\u0627\u0644\u0639\u0628\u0621 \u0627\u0644\u062D\u0627\u0644\u064A" : "Current Load",
  };

  /* ── Data Loading ── */

  const loadAll = useCallback(async () => {
    if (!supabase) { setError(msg.configError); setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const { data: school, error: se } = await supabase.from("schools").select("id").eq("code", SCHOOL_CODE).maybeSingle();
      if (se) throw se;
      if (!school) { setSchoolId(null); setTeachers([]); setError(msg.schoolError); return; }
      setSchoolId(school.id);

      const [tRes, cRes, gRes] = await Promise.all([
        supabase.from("teachers").select("id,school_id,staff_number,first_name,last_name,other_names,email,phone,gender,date_of_birth,joining_date,qualification,specialization,address,notes,status,created_at").eq("school_id", school.id).is("archived_at", null).order("created_at", { ascending: false }),
        supabase.from("classes").select("id,name,code,status").eq("school_id", school.id).is("archived_at", null).eq("status", "active").order("name"),
        supabase.from("school_groups").select("id,name,code,status").eq("school_id", school.id).is("archived_at", null).eq("status", "active").order("name"),
      ]);

      if (tRes.error) throw tRes.error;
      setTeachers((tRes.data ?? []) as Teacher[]);
      setClasses((cRes.data ?? []) as ClassRecord[]);
      setGroups((gRes.data ?? []) as GroupRecord[]);
    } catch (e) {
      console.error("loadAll:", e);
      setError(msg.loadError);
    } finally { setLoading(false); }
  }, [supabase, ar]);

  useEffect(() => { queueMicrotask(() => void loadAll()); }, [loadAll]);

  async function loadAssignments(teacherId: string) {
    if (!supabase) return;
    const [ca, ga] = await Promise.all([
      supabase.from("teacher_class_assignments").select("id,class_id,assignment_role,status,assigned_at,ended_at,classes(name,code)").eq("teacher_id", teacherId).order("assigned_at", { ascending: false }),
      supabase.from("teacher_group_assignments").select("id,group_id,assignment_role,status,assigned_at,ended_at,school_groups(name,code)").eq("teacher_id", teacherId).order("assigned_at", { ascending: false }),
    ]);
    setClassAssignments((p) => ({ ...p, [teacherId]: (ca.data ?? []) as ClassAssignment[] }));
    setGroupAssignments((p) => ({ ...p, [teacherId]: (ga.data ?? []) as GroupAssignment[] }));
  }

  function toggleExpand(teacherId: string) {
    if (expandedId === teacherId) { setExpandedId(null); return; }
    setExpandedId(teacherId);
    if (!classAssignments[teacherId]) void loadAssignments(teacherId);
  }

  /* ── Assignment Handlers ── */

  async function assignToClass(teacherId: string) {
    if (!assignClassId || !schoolId || !supabase) return;
    setAssignLoading(true);
    const { error: e } = await supabase.from("teacher_class_assignments").insert({
      school_id: schoolId, teacher_id: teacherId, class_id: assignClassId,
      assignment_role: "teacher", status: "active",
      assigned_by: (await supabase.auth.getUser()).data.user?.id ?? null,
    });
    if (e) { setError(ar ? "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u0639\u064A\u064A\u0646." : "Assignment failed: " + e.message); }
    else { setSuccess(ar ? "\u062A\u0645 \u0627\u0644\u062A\u0639\u064A\u064A\u0646." : "Teacher assigned to class."); setAssignClassId(""); void loadAssignments(teacherId); }
    setAssignLoading(false);
  }

  async function assignToGroup(teacherId: string) {
    if (!assignGroupId || !schoolId || !supabase) return;
    setAssignLoading(true);
    const { error: e } = await supabase.from("teacher_group_assignments").insert({
      school_id: schoolId, teacher_id: teacherId, group_id: assignGroupId,
      assignment_role: "teacher", status: "active",
      assigned_by: (await supabase.auth.getUser()).data.user?.id ?? null,
    });
    if (e) { setError(ar ? "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u0639\u064A\u064A\u0646." : "Assignment failed: " + e.message); }
    else { setSuccess(ar ? "\u062A\u0645 \u0627\u0644\u062A\u0639\u064A\u064A\u0646." : "Teacher assigned to group."); setAssignGroupId(""); void loadAssignments(teacherId); }
    setAssignLoading(false);
  }

  async function unassignClass(assignmentId: string, teacherId: string) {
    if (!supabase) return;
    const { error: e } = await supabase.from("teacher_class_assignments").update({ status: "inactive", ended_at: new Date().toISOString() }).eq("id", assignmentId);
    if (e) setError("Unassign failed."); else void loadAssignments(teacherId);
  }

  async function unassignGroup(assignmentId: string, teacherId: string) {
    if (!supabase) return;
    const { error: e } = await supabase.from("teacher_group_assignments").update({ status: "inactive", ended_at: new Date().toISOString() }).eq("id", assignmentId);
    if (e) setError("Unassign failed."); else void loadAssignments(teacherId);
  }

  /* ── Existing CRUD ── */

  const visibleTeachers = teachers.filter((t) => {
    const q = search.trim().toLowerCase();
    const match = !q || [t.staff_number, t.first_name, t.last_name, t.other_names ?? "", t.email ?? "", t.phone ?? ""].some((v) => v.toLowerCase().includes(q));
    return match && (statusFilter === "all" || t.status === statusFilter);
  });

  const activeCount = teachers.filter((t) => t.status === "active").length;

  function openCreate() { setEditing(null); setForm(emptyForm); setError(""); setSuccess(""); setModalOpen(true); }
  function openEdit(t: Teacher) {
    setEditing(t);
    setForm({ staff_number: t.staff_number, first_name: t.first_name, last_name: t.last_name, other_names: t.other_names ?? "", email: t.email ?? "", phone: t.phone ?? "", gender: t.gender ?? "", date_of_birth: t.date_of_birth ?? "", joining_date: t.joining_date ?? "", qualification: t.qualification ?? "", specialization: t.specialization ?? "", address: t.address ?? "", notes: t.notes ?? "", status: t.status });
    setError(""); setSuccess(""); setModalOpen(true);
  }
  function setField<K extends keyof TeacherForm>(k: K, v: TeacherForm[K]) { setForm((c) => ({ ...c, [k]: v })); }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !schoolId) { setError(msg.configError); return; }
    if (!form.staff_number.trim() || !form.first_name.trim() || !form.last_name.trim()) { setError(msg.required); return; }
    setSaving(true); setError(""); setSuccess("");
    const payload = { school_id: schoolId, staff_number: form.staff_number.trim(), first_name: form.first_name.trim(), last_name: form.last_name.trim(), other_names: form.other_names.trim() || null, email: form.email.trim() || null, phone: form.phone.trim() || null, gender: form.gender || null, date_of_birth: form.date_of_birth || null, joining_date: form.joining_date || null, qualification: form.qualification.trim() || null, specialization: form.specialization.trim() || null, address: form.address.trim() || null, notes: form.notes.trim() || null, status: form.status };
    try {
      let result;
      if (editing) { result = await supabase.from("teachers").update(payload).eq("id", editing.id).eq("school_id", schoolId).select("id").single(); }
      else { const { data: u } = await supabase.auth.getUser(); result = await supabase.from("teachers").insert({ ...payload, created_by: u.user?.id ?? null }).select("id").single(); }
      if (result.error) { if (result.error.code === "23505") setError(msg.duplicate); else { console.error("save:", result.error); setError(msg.saveError); } return; }
      setSuccess(editing ? msg.updated : msg.registered); setModalOpen(false); await loadAll();
    } catch { setError(msg.saveError); } finally { setSaving(false); }
  }

  async function toggleStatus(t: Teacher) {
    if (!supabase) return;
    const next = t.status === "active" ? "inactive" : "active";
    if (!window.confirm(ar ? `\u062A\u063A\u064A\u064A\u0631 \u062D\u0627\u0644\u0629 ${t.first_name} \u0625\u0644\u0649 ${next}؟` : `Change ${t.first_name} to ${next}?`)) return;
    const { error: e } = await supabase.from("teachers").update({ status: next }).eq("id", t.id).eq("school_id", t.school_id);
    if (e) setError(msg.saveError); else { setSuccess(msg.statusSaved); await loadAll(); }
  }

  const inputClass = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

  /* ── Render ── */

  return (
    <section dir={ar ? "rtl" : "ltr"} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{msg.title}</h1>
          <p className="mt-1 text-sm text-slate-500">{msg.subtitle}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => void loadAll()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"><RefreshCw size={16} className={loading ? "animate-spin" : ""} />{msg.retry}</button>
          <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-800"><Plus size={17} />{msg.add}</button>
        </div>
      </div>

      {error && !modalOpen && <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><AlertCircle size={18} className="mt-0.5 shrink-0" /><span>{error}</span></div>}
      {success && <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"><CheckCircle2 size={18} className="mt-0.5 shrink-0" /><span>{success}</span></div>}

      <div className="grid gap-4 sm:grid-cols-3">
        {[{ label: msg.total, value: teachers.length, icon: Users, c: "blue" }, { label: msg.activeTotal, value: activeCount, icon: UserCheck, c: "emerald" }, { label: msg.inactiveTotal, value: teachers.length - activeCount, icon: UserX, c: "amber" }].map((s) => { const I = s.icon; return (<div key={s.label} className="yhms-glass-card rounded-2xl border border-white/80 bg-white/70 p-5"><div className="flex items-center justify-between"><p className="text-sm font-medium text-slate-500">{s.label}</p><span className={`rounded-xl bg-${s.c}-50 p-2.5 text-${s.c}-600`}><I size={20} /></span></div><p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">{s.value}</p></div>); })}
      </div>

      <div className="yhms-glass-panel overflow-hidden rounded-2xl border border-white/80 bg-white/70 shadow-xl shadow-slate-900/[0.04]">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-lg">
            <Search size={17} className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${ar ? "right-3" : "left-3"}`} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={msg.search} className={`${inputClass} mt-0 ${ar ? "pr-10" : "pl-10"}`} />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"><option value="all">{msg.all}</option><option value="active">{msg.active}</option><option value="inactive">{msg.inactive}</option></select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-16 text-sm text-slate-500"><RefreshCw size={18} className="animate-spin" />{msg.loading}</div>
        ) : visibleTeachers.length === 0 ? (
          <div className="flex flex-col items-center p-16 text-center"><Users size={32} className="text-slate-300" /><p className="mt-4 text-sm font-semibold text-slate-700">{msg.noRecords}</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-start text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">{msg.staffNo}</th>
                  <th className="px-5 py-4">{msg.first}</th>
                  <th className="px-5 py-4">{msg.phone}</th>
                  <th className="px-5 py-4">{msg.specialization}</th>
                  <th className="px-5 py-4">{msg.changeStatus}</th>
                  <th className="px-5 py-4">{msg.edit}</th>
                  <th className="px-5 py-4">{msg.monitoring}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleTeachers.map((t) => {
                  const ca = classAssignments[t.id] ?? [];
                  const activeClasses = ca.filter((a) => a.status === "active" && !a.ended_at).length;
                  const ga = groupAssignments[t.id] ?? [];
                  const activeGroups = ga.filter((a) => a.status === "active" && !a.ended_at).length;
                  return (
                    <Fragment key={t.id}>
                      <tr className="transition hover:bg-slate-50/80">
                        <td className="px-5 py-4 font-semibold text-slate-700">{t.staff_number}</td>
                        <td className="px-5 py-4"><p className="font-semibold text-slate-800">{[t.first_name, t.other_names, t.last_name].filter(Boolean).join(" ")}</p><p className="mt-0.5 text-xs text-slate-400">{t.qualification || msg.empty}</p></td>
                        <td className="px-5 py-4 text-slate-600">{t.phone || msg.empty}</td>
                        <td className="px-5 py-4 text-slate-600">{t.specialization || msg.empty}</td>
                        <td className="px-5 py-4"><button type="button" onClick={() => void toggleStatus(t)} className={`rounded-full px-3 py-1 text-xs font-bold ${t.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{t.status === "active" ? msg.active : msg.inactive}</button></td>
                        <td className="px-5 py-4"><button type="button" onClick={() => openEdit(t)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50"><Pencil size={14} />{msg.edit}</button></td>
                        <td className="px-5 py-4">
                          <button type="button" onClick={() => toggleExpand(t.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50">
                            <Eye size={14} />{expandedId === t.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            {activeClasses > 0 && <span className="rounded-full bg-blue-100 px-1.5 text-[10px] font-bold text-blue-700">{activeClasses} {msg.classes}</span>}
                            {activeGroups > 0 && <span className="rounded-full bg-violet-100 px-1.5 text-[10px] font-bold text-violet-700">{activeGroups} {msg.groups}</span>}
                          </button>
                        </td>
                      </tr>

                      {/* ── Expanded: Assignments + Monitoring ── */}
                      {expandedId === t.id && (
                        <tr><td colSpan={7} className="bg-slate-50/60 px-5 py-5">
                          <div className="grid gap-6 lg:grid-cols-3">

                            {/* Classes */}
                            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800"><BookOpen size={15} className="text-blue-600" />{msg.classes}</h3>
                              {ca.filter((a) => a.status === "active" && !a.ended_at).length === 0 ? <p className="text-xs text-slate-400">{msg.noAssignments}</p> : (
                                <div className="space-y-2">
                                  {ca.filter((a) => a.status === "active" && !a.ended_at).map((a) => (
                                    <div key={a.id} className="flex items-center justify-between rounded-lg bg-blue-50 px-3 py-2 text-xs">
                                      <span className="font-semibold text-blue-800">{a.classes?.name ?? a.class_id.slice(0, 8)}</span>
                                      <button type="button" onClick={() => void unassignClass(a.id, t.id)} className="text-red-500 hover:text-red-700"><Unlink size={13} /></button>
                                    </div>
                                  ))}
                                </div>
                              )}
                              <div className="mt-3 flex gap-2">
                                <select value={assignClassId} onChange={(e) => setAssignClassId(e.target.value)} className="flex-1 rounded-lg border border-slate-200 px-2 py-1.5 text-xs outline-none focus:border-blue-500">
                                  <option value="">{msg.assignClass}</option>
                                  {classes.filter((c) => !ca.some((a) => a.class_id === c.id && a.status === "active" && !a.ended_at)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                                <button type="button" disabled={!assignClassId || assignLoading} onClick={() => void assignToClass(t.id)} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                                  {assignLoading ? <LoaderCircle size={12} className="animate-spin" /> : <Link2 size={12} />}
                                </button>
                              </div>
                            </div>

                            {/* Groups */}
                            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800"><UsersRound size={15} className="text-violet-600" />{msg.groups}</h3>
                              {ga.filter((a) => a.status === "active" && !a.ended_at).length === 0 ? <p className="text-xs text-slate-400">{msg.noAssignments}</p> : (
                                <div className="space-y-2">
                                  {ga.filter((a) => a.status === "active" && !a.ended_at).map((a) => (
                                    <div key={a.id} className="flex items-center justify-between rounded-lg bg-violet-50 px-3 py-2 text-xs">
                                      <span className="font-semibold text-violet-800">{a.school_groups?.name ?? a.group_id.slice(0, 8)}</span>
                                      <button type="button" onClick={() => void unassignGroup(a.id, t.id)} className="text-red-500 hover:text-red-700"><Unlink size={13} /></button>
                                    </div>
                                  ))}
                                </div>
                              )}
                              <div className="mt-3 flex gap-2">
                                <select value={assignGroupId} onChange={(e) => setAssignGroupId(e.target.value)} className="flex-1 rounded-lg border border-slate-200 px-2 py-1.5 text-xs outline-none focus:border-violet-500">
                                  <option value="">{msg.assignGroup}</option>
                                  {groups.filter((g) => !ga.some((a) => a.group_id === g.id && a.status === "active" && !a.ended_at)).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                                </select>
                                <button type="button" disabled={!assignGroupId || assignLoading} onClick={() => void assignToGroup(t.id)} className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-50">
                                  {assignLoading ? <LoaderCircle size={12} className="animate-spin" /> : <Link2 size={12} />}
                                </button>
                              </div>
                            </div>

                            {/* Movement History */}
                            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800"><History size={15} className="text-amber-600" />{msg.movements}</h3>
                              {[...ca, ...ga].length === 0 ? <p className="text-xs text-slate-400">{msg.noMovements}</p> : (
                                <div className="max-h-48 space-y-2 overflow-y-auto">
                                  {[...ca.map((a) => ({ ...a, type: msg.classes, name: a.classes?.name ?? a.class_id.slice(0, 8) })), ...ga.map((a) => ({ ...a, type: msg.groups, name: a.school_groups?.name ?? a.group_id.slice(0, 8) }))].sort((a, b) => new Date(b.assigned_at).getTime() - new Date(a.assigned_at).getTime()).map((m) => (
                                    <div key={m.id} className={`rounded-lg px-3 py-2 text-xs ${m.ended_at ? "bg-slate-50 text-slate-500" : "bg-emerald-50 text-emerald-800"}`}>
                                      <div className="flex items-center justify-between">
                                        <span className="font-semibold">{m.name}</span>
                                        <span className="rounded-full bg-slate-200/60 px-1.5 text-[10px]">{m.type}</span>
                                      </div>
                                      <div className="mt-1 flex gap-3 text-[10px] text-slate-400">
                                        <span>{msg.assignedAt}: {new Date(m.assigned_at).toLocaleDateString(ar ? "ar-SA" : "en-US")}</span>
                                        {m.ended_at && <span>{msg.endedAt}: {new Date(m.ended_at).toLocaleDateString(ar ? "ar-SA" : "en-US")}</span>}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </td></tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {!loading && <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">{visibleTeachers.length} / {teachers.length}</div>}
      </div>

      {/* ── Create/Edit Modal (preserved) ── */}
      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm sm:items-center">
          <div role="dialog" aria-modal="true" className="my-4 w-full max-w-3xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
              <div><h2 className="text-lg font-extrabold text-slate-900">{editing ? msg.edit : msg.add}</h2><p className="mt-1 text-xs text-slate-500">{msg.subtitle}</p></div>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-7">
              {error && <div role="alert" className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"><AlertCircle size={17} className="shrink-0" /><span>{error}</span></div>}
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="text-xs font-bold text-slate-600">{msg.staffNo} *<input required value={form.staff_number} onChange={(e) => setField("staff_number", e.target.value)} className={inputClass} /></label>
                <label className="text-xs font-bold text-slate-600">{msg.first} *<input required value={form.first_name} onChange={(e) => setField("first_name", e.target.value)} className={inputClass} /></label>
                <label className="text-xs font-bold text-slate-600">{msg.last} *<input required value={form.last_name} onChange={(e) => setField("last_name", e.target.value)} className={inputClass} /></label>
                <label className="text-xs font-bold text-slate-600">{msg.other}<input value={form.other_names} onChange={(e) => setField("other_names", e.target.value)} className={inputClass} /></label>
                <label className="text-xs font-bold text-slate-600">{msg.phone}<input type="tel" value={form.phone} onChange={(e) => setField("phone", e.target.value)} className={inputClass} /></label>
                <label className="text-xs font-bold text-slate-600">{msg.email}<input type="email" value={form.email} onChange={(e) => setField("email", e.target.value)} className={inputClass} /></label>
                <label className="text-xs font-bold text-slate-600">{msg.gender}<select value={form.gender} onChange={(e) => setField("gender", e.target.value)} className={inputClass}><option value="">{"\u2014"}</option><option value="male">{msg.male}</option><option value="female">{msg.female}</option></select></label>
                <label className="text-xs font-bold text-slate-600">{msg.dob}<input type="date" value={form.date_of_birth} onChange={(e) => setField("date_of_birth", e.target.value)} className={inputClass} /></label>
                <label className="text-xs font-bold text-slate-600">{msg.joining}<input type="date" value={form.joining_date} onChange={(e) => setField("joining_date", e.target.value)} className={inputClass} /></label>
                <label className="text-xs font-bold text-slate-600">{msg.qualification}<input value={form.qualification} onChange={(e) => setField("qualification", e.target.value)} className={inputClass} /></label>
                <label className="text-xs font-bold text-slate-600 sm:col-span-2">{msg.specialization}<input value={form.specialization} onChange={(e) => setField("specialization", e.target.value)} className={inputClass} /></label>
                <label className="text-xs font-bold text-slate-600 sm:col-span-3">{msg.address}<input value={form.address} onChange={(e) => setField("address", e.target.value)} className={inputClass} /></label>
                <label className="text-xs font-bold text-slate-600 sm:col-span-3">{msg.notes}<textarea rows={3} value={form.notes} onChange={(e) => setField("notes", e.target.value)} className={inputClass} /></label>
                <label className="text-xs font-bold text-slate-600">{msg.changeStatus}<select value={form.status} onChange={(e) => setField("status", e.target.value as TeacherForm["status"])} className={inputClass}><option value="active">{msg.active}</option><option value="inactive">{msg.inactive}</option></select></label>
              </div>
              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">{msg.cancel}</button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60">{saving && <RefreshCw size={15} className="animate-spin" />}{saving ? msg.saving : msg.save}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}