"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen, Users, Building2, Plus, Search, Pencil, Trash2, X, Check,
  LoaderCircle, AlertTriangle, ChevronLeft, ChevronRight, GraduationCap,
  UserPlus, Calendar, Globe, ArrowLeft, Eye, UserCheck, Clock,
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";

/* ── Types ────────────────────────────────────────────────────── */
interface ClassItem {
  id: string; name: string; code: string | null; description: string | null;
  status: string; studentCount: number; teacherCount: number;
  created_at: string; updated_at: string;
}
interface GroupItem {
  id: string; name: string; code: string | null; description: string | null;
  status: string; memberCount: number; class_id: string | null;
  created_at: string; updated_at: string;
}
interface Enrolment {
  id: string; student_id: string; status: string; enrolled_at: string;
  students?: { id: string; first_name: string; last_name: string; admission_number: string; status: string };
}
interface Student {
  id: string; first_name: string; last_name: string; admission_number: string; status: string;
}

const COLOR_MAP: Record<string, string> = {
  emerald: "text-emerald-700",
  blue: "text-blue-700",
  violet: "text-violet-700",
  amber: "text-amber-700",
  rose: "text-rose-700",
  indigo: "text-indigo-700",
  teal: "text-teal-700",
  sky: "text-sky-700",
};

type View = "landing" | "classes" | "class-detail" | "groups" | "group-detail";

/* ── Translations ─────────────────────────────────────────────── */
const copy: Record<string, Record<string, string>> = {
  en: {
    landingTitle: "Classes & Groups",
    landingDesc: "Manage your Hifz programme classes and online learning groups.",
    classesCard: "Classes",
    classesDesc: "Manage physical Hifz classes, assigned teachers, enrolled students, and class activities.",
    groupsCard: "Groups",
    groupsDesc: "Manage online learning groups, parent participation, group membership, and virtual Hifz activities.",
    totalClasses: "Total Classes", activeClasses: "Active Classes", totalStudents: "Enrolled Students",
    totalTeachers: "Assigned Teachers", acceptingClasses: "Accepting Students",
    totalGroups: "Total Groups", activeGroups: "Active Groups", totalMembers: "Group Members",
    searchClasses: "Search classes...", searchGroups: "Search groups...",
    createClass: "Create Class", createGroup: "Create Group",
    name: "Name", code: "Code", description: "Description", status: "Status",
    active: "Active", inactive: "Inactive", students: "Students", teachers: "Teachers",
    members: "Members", actions: "Actions", edit: "Edit", delete: "Delete",
    save: "Save", cancel: "Cancel", view: "View",
    confirmDeleteClass: "Archive this class?", confirmDeleteGroup: "Archive this group?",
    noClasses: "No classes found.", noGroups: "No groups found.",
    classCreated: "Class created.", classUpdated: "Class updated.", classDeleted: "Class archived.",
    groupCreated: "Group created.", groupUpdated: "Group updated.", groupDeleted: "Group archived.",
    error: "An error occurred.", loading: "Loading...",
    back: "Back", classDetail: "Class Details", groupDetail: "Group Details",
    enrolledStudents: "Enrolled Students", registerStudent: "Register Student",
    studentName: "Student Name", admissionNo: "Admission No.", enrolledAt: "Enrolled",
    noStudents: "No students enrolled yet.", selectStudent: "Select a student...",
    studentRegistered: "Student enrolled successfully.", studentRemoved: "Student unenrolled.",
    confirmUnenrol: "Unenrol this student?",
    groupMembers: "Group Members", addMember: "Add Member", memberType: "Member Type",
    parent: "Parent", student: "Student", teacher: "Teacher",
    pending: "Pending", approved: "Approved", rejected: "Rejected", removed: "Removed",
    approve: "Approve", reject: "Reject", remove: "Remove",
    memberAdded: "Member added.", memberApproved: "Member approved.", memberRemoved: "Member removed.",
    noMembers: "No members yet.",
    createdAt: "Created",
  },
  ar: {
    landingTitle: "\u0627\u0644\u0641\u0635\u0648\u0644 \u0648\u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0627\u062A",
    landingDesc: "\u0625\u062F\u0627\u0631\u0629 \u0641\u0635\u0648\u0644 \u0628\u0631\u0646\u0627\u0645\u062C \u0627\u0644\u062D\u0641\u0638 \u0648\u0645\u062C\u0645\u0648\u0639\u0627\u062A \u0627\u0644\u062A\u0639\u0644\u0645 \u0639\u0646 \u0628\u0639\u062F.",
    classesCard: "\u0627\u0644\u0641\u0635\u0648\u0644",
    classesDesc: "\u0625\u062F\u0627\u0631\u0629 \u0641\u0635\u0648\u0644 \u0627\u0644\u062D\u0641\u0638 \u0648\u0627\u0644\u0645\u0639\u0644\u0645\u064A\u0646 \u0627\u0644\u0645\u0643\u0644\u0641\u064A\u0646 \u0648\u0627\u0644\u0637\u0644\u0627\u0628 \u0627\u0644\u0645\u0633\u062C\u0644\u064A\u0646.",
    groupsCard: "\u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0627\u062A",
    groupsDesc: "\u0625\u062F\u0627\u0631\u0629 \u0645\u062C\u0645\u0648\u0639\u0627\u062A \u0627\u0644\u062A\u0639\u0644\u0645 \u0639\u0646 \u0628\u0639\u062F \u0648\u0645\u0634\u0627\u0631\u0643\u0629 \u0623\u0648\u0644\u064A\u0627\u0621 \u0627\u0644\u0623\u0645\u0648\u0631.",
    totalClasses: "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0641\u0635\u0648\u0644", activeClasses: "\u0627\u0644\u0641\u0635\u0648\u0644 \u0627\u0644\u0646\u0634\u0637\u0629", totalStudents: "\u0627\u0644\u0637\u0644\u0627\u0628 \u0627\u0644\u0645\u0633\u062C\u0644\u0648\u0646",
    totalTeachers: "\u0627\u0644\u0645\u0639\u0644\u0645\u0648\u0646 \u0627\u0644\u0645\u0643\u0644\u0641\u0648\u0646", acceptingClasses: "\u062A\u0642\u0628\u0644 \u0637\u0644\u0627\u0628\u0627\u064B",
    totalGroups: "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0627\u062A", activeGroups: "\u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0627\u062A \u0627\u0644\u0646\u0634\u0637\u0629", totalMembers: "\u0623\u0639\u0636\u0627\u0621 \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0627\u062A",
    searchClasses: "\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u0641\u0635\u0648\u0644...", searchGroups: "\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0627\u062A...",
    createClass: "\u0625\u0646\u0634\u0627\u0621 \u0641\u0635\u0644", createGroup: "\u0625\u0646\u0634\u0627\u0621 \u0645\u062C\u0645\u0648\u0639\u0629",
    name: "\u0627\u0644\u0627\u0633\u0645", code: "\u0627\u0644\u0631\u0645\u0632", description: "\u0627\u0644\u0648\u0635\u0641", status: "\u0627\u0644\u062D\u0627\u0644\u0629",
    active: "\u0646\u0634\u0637", inactive: "\u063A\u064A\u0631 \u0646\u0634\u0637", students: "\u0627\u0644\u0637\u0644\u0627\u0628", teachers: "\u0627\u0644\u0645\u0639\u0644\u0645\u0648\u0646",
    members: "\u0627\u0644\u0623\u0639\u0636\u0627\u0621", actions: "\u0625\u062C\u0631\u0627\u0621\u0627\u062A", edit: "\u062A\u0639\u062F\u064A\u0644", delete: "\u062D\u0630\u0641",
    save: "\u062D\u0641\u0638", cancel: "\u0625\u0644\u063A\u0627\u0621", view: "\u0639\u0631\u0636",
    confirmDeleteClass: "\u0623\u0631\u0634\u0641\u0629 \u0647\u0630\u0627 \u0627\u0644\u0641\u0635\u0644\u061F", confirmDeleteGroup: "\u0623\u0631\u0634\u0641\u0629 \u0647\u0630\u0647 \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629\u061F",
    noClasses: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0641\u0635\u0648\u0644.", noGroups: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u062C\u0645\u0648\u0639\u0627\u062A.",
    classCreated: "\u062A\u0645 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0641\u0635\u0644.", classUpdated: "\u062A\u0645 \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0641\u0635\u0644.", classDeleted: "\u062A\u0645 \u0623\u0631\u0634\u0641\u0629 \u0627\u0644\u0641\u0635\u0644.",
    groupCreated: "\u062A\u0645 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629.", groupUpdated: "\u062A\u0645 \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629.", groupDeleted: "\u062A\u0645 \u0623\u0631\u0634\u0641\u0629 \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629.",
    error: "\u062D\u062F\u062B \u062E\u0637\u0623.", loading: "\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u062D\u0645\u064A\u0644...",
    back: "\u0631\u062C\u0648\u0639", classDetail: "\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u0641\u0635\u0644", groupDetail: "\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629",
    enrolledStudents: "\u0627\u0644\u0637\u0644\u0627\u0628 \u0627\u0644\u0645\u0633\u062C\u0644\u0648\u0646", registerStudent: "\u062A\u0633\u062C\u064A\u0644 \u0637\u0627\u0644\u0628",
    studentName: "\u0627\u0633\u0645 \u0627\u0644\u0637\u0627\u0644\u0628", admissionNo: "\u0631\u0642\u0645 \u0627\u0644\u0642\u0628\u0648\u0644", enrolledAt: "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u062A\u0633\u062C\u064A\u0644",
    noStudents: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0637\u0644\u0627\u0628 \u0645\u0633\u062C\u0644\u0648\u0646.", selectStudent: "\u0627\u062E\u062A\u0631 \u0637\u0627\u0644\u0628\u0627\u064B...",
    studentRegistered: "\u062A\u0645 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0637\u0627\u0644\u0628.", studentRemoved: "\u062A\u0645 \u0625\u0644\u063A\u0627\u0621 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0637\u0627\u0644\u0628.",
    confirmUnenrol: "\u0625\u0644\u063A\u0627\u0621 \u062A\u0633\u062C\u064A\u0644 \u0647\u0630\u0627 \u0627\u0644\u0637\u0627\u0644\u0628\u061F",
    groupMembers: "\u0623\u0639\u0636\u0627\u0621 \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629", addMember: "\u0625\u0636\u0627\u0641\u0629 \u0639\u0636\u0648", memberType: "\u0646\u0648\u0639 \u0627\u0644\u0639\u0636\u0648",
    parent: "\u0648\u0644\u064A \u0623\u0645\u0631", student: "\u0637\u0627\u0644\u0628", teacher: "\u0645\u0639\u0644\u0645",
    pending: "\u0642\u064A\u062F \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629", approved: "\u0645\u0648\u0627\u0641\u0642", rejected: "\u0645\u0631\u0641\u0648\u0636", removed: "\u0645\u062D\u0630\u0648\u0641",
    approve: "\u0645\u0648\u0627\u0641\u0642\u0629", reject: "\u0631\u0641\u0636", remove: "\u0625\u0632\u0627\u0644\u0629",
    memberAdded: "\u062A\u0645 \u0625\u0636\u0627\u0641\u0629 \u0627\u0644\u0639\u0636\u0648.", memberApproved: "\u062A\u0645 \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629.", memberRemoved: "\u062A\u0645 \u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u0639\u0636\u0648.",
    noMembers: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0623\u0639\u0636\u0627\u0621.",
    createdAt: "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0625\u0646\u0634\u0627\u0621",
  },
};

/* ── Skeleton ─────────────────────────────────────────────────── */
const S = ({ className = "" }: { className?: string }) => (
  <div className={`yhms-skeleton rounded-lg ${className}`} />
);

function LandingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2"><S className="h-8 w-64" /><S className="h-4 w-96" /></div>
      <div className="grid gap-6 md:grid-cols-2">
        {[1, 2].map((i) => (
          <div key={i} className="rounded-2xl border border-white/80 bg-white/60 p-8 backdrop-blur-xl">
            <S className="mb-4 h-12 w-12 rounded-2xl" />
            <S className="mb-2 h-6 w-32" />
            <S className="mb-4 h-4 w-full" />
            <div className="flex gap-4"><S className="h-8 w-16" /><S className="h-4 w-20" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2"><S className="h-7 w-48" /><S className="h-4 w-72" /></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-2xl border border-white/80 bg-white/60 p-5 backdrop-blur-xl">
            <S className="mb-2 h-3 w-20" /><S className="h-8 w-12" />
          </div>
        ))}
      </div>
      <S className="h-10 w-full rounded-xl" />
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl border border-white/80 bg-white/60 p-5 backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <div className="space-y-2"><S className="h-5 w-40" /><S className="h-3 w-24" /></div>
              <S className="h-8 w-20 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <S className="h-6 w-24" />
      <div className="rounded-2xl border border-white/80 bg-white/60 p-6 backdrop-blur-xl">
        <S className="mb-3 h-7 w-48" /><S className="h-4 w-72" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl border border-white/80 bg-white/60 p-5 backdrop-blur-xl">
            <S className="mb-2 h-3 w-20" /><S className="h-8 w-12" />
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-white/80 bg-white/60 p-6 backdrop-blur-xl">
        <S className="mb-4 h-5 w-40" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3 border-b border-slate-50 py-3">
            <S className="h-8 w-8 rounded-full" />
            <div className="flex-1 space-y-1"><S className="h-4 w-32" /><S className="h-3 w-20" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Main Component ───────────────────────────────────────────── */
export default function ClassesGroupsModule({ locale }: { locale: string }) {
  const ar = locale === "ar";
  const t = copy[ar ? "ar" : "en"];
  const BackIcon = ar ? ChevronRight : ChevronLeft;

  const [view, setView] = useState<View>("landing");
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [groups, setGroups] = useState<GroupItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<{ msg: string; type: "ok" | "err" } | null>(null);

  // Detail state
  const [selectedClass, setSelectedClass] = useState<ClassItem | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<GroupItem | null>(null);
  const [enrolments, setEnrolments] = useState<Enrolment[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);

  // Modal state
  const [modal, setModal] = useState<"createClass" | "editClass" | "createGroup" | "editGroup" | "enrolStudent" | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ id: "", name: "", code: "", description: "", status: "active" });
  const [selectedStudentId, setSelectedStudentId] = useState("");

  const showToast = useCallback((msg: string, type: "ok" | "err") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  /* ── Data loaders ── */
  const loadClasses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/api/admin/classes");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setClasses(json.classes ?? []);
    } catch { showToast(t.error, "err"); }
    finally { setLoading(false); }
  }, [showToast, t.error]);

  const loadGroups = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/api/admin/groups");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setGroups(json.groups ?? []);
    } catch { showToast(t.error, "err"); }
    finally { setLoading(false); }
  }, [showToast, t.error]);

  const loadEnrolments = useCallback(async (classId: string) => {
    try {
      const [eRes, sRes] = await Promise.all([
        apiFetch(`/api/admin/class-enrolments?classId=${classId}`),
        apiFetch("/api/admin/students"),
      ]);
      const eJson = await eRes.json();
      if (eRes.ok) setEnrolments(eJson.enrolments ?? []);
      if (sRes.ok) {
        const sJson = await sRes.json();
        setAllStudents(sJson.students ?? []);
      }
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    if (view === "classes" || view === "landing") loadClasses();
    if (view === "groups" || view === "landing") loadGroups();
  }, [view, loadClasses, loadGroups]);

  /* ── Stats ── */
  const classStats = useMemo(() => ({
    total: classes.length,
    active: classes.filter((c) => c.status === "active").length,
    students: classes.reduce((s, c) => s + c.studentCount, 0),
    teachers: classes.reduce((s, c) => s + c.teacherCount, 0),
  }), [classes]);

  const groupStats = useMemo(() => ({
    total: groups.length,
    active: groups.filter((g) => g.status === "active").length,
    members: groups.reduce((s, g) => s + g.memberCount, 0),
  }), [groups]);

  const filteredClasses = useMemo(() => {
    const q = search.toLowerCase();
    return q ? classes.filter((c) => c.name.toLowerCase().includes(q) || (c.code ?? "").toLowerCase().includes(q)) : classes;
  }, [classes, search]);

  const filteredGroups = useMemo(() => {
    const q = search.toLowerCase();
    return q ? groups.filter((g) => g.name.toLowerCase().includes(q) || (g.code ?? "").toLowerCase().includes(q)) : groups;
  }, [groups, search]);

  /* ── Handlers ── */
  const openClassDetail = async (c: ClassItem) => {
    setSelectedClass(c);
    setView("class-detail");
    await loadEnrolments(c.id);
  };

  const openGroupDetail = (g: GroupItem) => {
    setSelectedGroup(g);
    setView("group-detail");
  };

  const handleSaveClass = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const method = modal === "createClass" ? "POST" : "PATCH";
      const body = modal === "createClass"
        ? { name: form.name, code: form.code, description: form.description }
        : { id: form.id, name: form.name, code: form.code, description: form.description, status: form.status };
      const res = await apiFetch("/api/admin/classes", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error();
      showToast(modal === "createClass" ? t.classCreated : t.classUpdated, "ok");
      setModal(null);
      loadClasses();
    } catch { showToast(t.error, "err"); }
    finally { setSaving(false); }
  };

  const handleSaveGroup = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const method = modal === "createGroup" ? "POST" : "PATCH";
      const body = modal === "createGroup"
        ? { name: form.name, code: form.code, description: form.description }
        : { id: form.id, name: form.name, code: form.code, description: form.description, status: form.status };
      const res = await apiFetch("/api/admin/groups", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error();
      showToast(modal === "createGroup" ? t.groupCreated : t.groupUpdated, "ok");
      setModal(null);
      loadGroups();
    } catch { showToast(t.error, "err"); }
    finally { setSaving(false); }
  };

  const handleDeleteClass = async (id: string) => {
    if (!confirm(t.confirmDeleteClass)) return;
    try {
      await apiFetch(`/api/admin/classes?id=${id}`, { method: "DELETE" });
      showToast(t.classDeleted, "ok");
      loadClasses();
    } catch { showToast(t.error, "err"); }
  };

  const handleDeleteGroup = async (id: string) => {
    if (!confirm(t.confirmDeleteGroup)) return;
    try {
      await apiFetch(`/api/admin/groups?id=${id}`, { method: "DELETE" });
      showToast(t.groupDeleted, "ok");
      loadGroups();
    } catch { showToast(t.error, "err"); }
  };

  const handleEnrolStudent = async () => {
    if (!selectedStudentId || !selectedClass) return;
    setSaving(true);
    try {
      const res = await apiFetch("/api/admin/class-enrolments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: selectedStudentId, classId: selectedClass.id }),
      });
      if (!res.ok) throw new Error();
      showToast(t.studentRegistered, "ok");
      setModal(null);
      setSelectedStudentId("");
      loadEnrolments(selectedClass.id);
      loadClasses();
    } catch { showToast(t.error, "err"); }
    finally { setSaving(false); }
  };

  const handleUnenrol = async (enrolId: string) => {
    if (!confirm(t.confirmUnenrol)) return;
    try {
      await apiFetch(`/api/admin/class-enrolments?id=${enrolId}`, { method: "DELETE" });
      showToast(t.studentRemoved, "ok");
      if (selectedClass) loadEnrolments(selectedClass.id);
      loadClasses();
    } catch { showToast(t.error, "err"); }
  };

  /* ── Render ── */
  if (loading && view === "landing") return <LandingSkeleton />;

  return (
    <div className={`space-y-6 ${ar ? "font-[El_Messiri]" : ""}`}>
      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 z-50 flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white shadow-xl ${toast.type === "ok" ? "bg-emerald-600" : "bg-red-600"} ${ar ? "left-6" : "right-6"}`}>
          {toast.type === "ok" ? <Check size={16} /> : <AlertTriangle size={16} />}
          {toast.msg}
        </div>
      )}

      {/* ═══ LANDING ═══ */}
      {view === "landing" && (
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-800">{t.landingTitle}</h2>
            <p className="mt-1 text-sm text-slate-500">{t.landingDesc}</p>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            {/* Classes Card */}
            <button onClick={() => setView("classes")}
              className="group rounded-2xl border border-white/80 bg-white/65 p-8 text-start shadow-xl shadow-slate-900/[0.04] backdrop-blur-xl transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-2xl hover:shadow-blue-900/[0.08]">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-blue-800 text-white shadow-lg shadow-blue-900/30">
                <BookOpen size={28} />
              </div>
              <h3 className="text-xl font-extrabold text-slate-800">{t.classesCard}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">{t.classesDesc}</p>
              <div className="mt-6 flex gap-6 border-t border-slate-100 pt-4">
                <div><p className="text-2xl font-extrabold text-blue-700">{classStats.total}</p><p className="text-xs text-slate-400">{t.totalClasses}</p></div>
                <div><p className="text-2xl font-extrabold text-emerald-600">{classStats.students}</p><p className="text-xs text-slate-400">{t.totalStudents}</p></div>
              </div>
            </button>
            {/* Groups Card */}
            <button onClick={() => setView("groups")}
              className="group rounded-2xl border border-white/80 bg-white/65 p-8 text-start shadow-xl shadow-slate-900/[0.04] backdrop-blur-xl transition hover:-translate-y-1 hover:border-red-300 hover:shadow-2xl hover:shadow-red-900/[0.08]">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-red-500 to-red-700 text-white shadow-lg shadow-red-900/30">
                <Globe size={28} />
              </div>
              <h3 className="text-xl font-extrabold text-slate-800">{t.groupsCard}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">{t.groupsDesc}</p>
              <div className="mt-6 flex gap-6 border-t border-slate-100 pt-4">
                <div><p className="text-2xl font-extrabold text-red-600">{groupStats.total}</p><p className="text-xs text-slate-400">{t.totalGroups}</p></div>
                <div><p className="text-2xl font-extrabold text-emerald-600">{groupStats.members}</p><p className="text-xs text-slate-400">{t.totalMembers}</p></div>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* ═══ CLASSES LIST ═══ */}
      {view === "classes" && (
        <div className="space-y-6">
          <button onClick={() => { setView("landing"); setSearch(""); }} className="flex items-center gap-2 text-xs font-bold text-blue-700 hover:text-red-600">
            <BackIcon size={16} />{t.back}
          </button>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-2xl font-extrabold text-slate-800">{t.classesCard}</h2>
            <button onClick={() => { setForm({ id: "", name: "", code: "", description: "", status: "active" }); setModal("createClass"); }}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-900/20 hover:bg-blue-800">
              <Plus size={16} />{t.createClass}
            </button>
          </div>
          {/* Stats */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: t.totalClasses, value: classStats.total, color: "blue" },
              { label: t.activeClasses, value: classStats.active, color: "emerald" },
              { label: t.totalStudents, value: classStats.students, color: "violet" },
              { label: t.totalTeachers, value: classStats.teachers, color: "amber" },
            ].map((s, i) => (
              <div key={i} className="rounded-2xl border border-white/80 bg-white/65 p-5 shadow-sm backdrop-blur-xl">
                <p className="text-xs font-bold text-slate-500">{s.label}</p>
                <p className={`mt-2 text-3xl font-extrabold ${COLOR_MAP[s.color] ?? "text-slate-700"}`}>{s.value}</p>
              </div>
            ))}
          </div>
          {/* Search */}
          <div className="relative">
            <Search size={16} className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${ar ? "right-3" : "left-3"}`} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.searchClasses}
              className={`w-full rounded-xl border border-slate-200 bg-white/80 py-2.5 text-sm backdrop-blur-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100 ${ar ? "pr-10 pl-4" : "pl-10 pr-4"}`} />
          </div>
          {/* Class cards */}
          {loading ? <ListSkeleton /> : filteredClasses.length === 0 ? (
            <div className="rounded-2xl border border-white/80 bg-white/65 p-12 text-center backdrop-blur-xl">
              <BookOpen size={32} className="mx-auto mb-3 text-slate-300" />
              <p className="text-slate-400">{t.noClasses}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredClasses.map((c) => (
                <div key={c.id} className="flex flex-col gap-3 rounded-2xl border border-white/80 bg-white/65 p-5 shadow-sm backdrop-blur-xl transition hover:shadow-md sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-slate-800">{c.name}</h3>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${c.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{c.status === "active" ? t.active : t.inactive}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{c.code ?? "\u2014"} &middot; {c.studentCount} {t.students} &middot; {c.teacherCount} {t.teachers}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openClassDetail(c)} className="rounded-lg p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-700" title={t.view}><Eye size={15} /></button>
                    <button onClick={() => { setForm({ id: c.id, name: c.name, code: c.code ?? "", description: c.description ?? "", status: c.status }); setModal("editClass"); }} className="rounded-lg p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-700" title={t.edit}><Pencil size={15} /></button>
                    <button onClick={() => handleDeleteClass(c.id)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" title={t.delete}><Trash2 size={15} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ═══ CLASS DETAIL ═══ */}
      {view === "class-detail" && selectedClass && (
        <div className="space-y-6">
          <button onClick={() => setView("classes")} className="flex items-center gap-2 text-xs font-bold text-blue-700 hover:text-red-600">
            <BackIcon size={16} />{t.back}
          </button>
          <div className="rounded-2xl border border-white/80 bg-white/65 p-6 shadow-xl backdrop-blur-xl">
            <h2 className="text-2xl font-extrabold text-slate-800">{selectedClass.name}</h2>
            <p className="mt-1 text-sm text-slate-500">{selectedClass.code ?? "\u2014"} &middot; {selectedClass.description ?? ""}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/80 bg-white/65 p-5 backdrop-blur-xl">
              <p className="text-xs font-bold text-slate-500">{t.enrolledStudents}</p>
              <p className="mt-2 text-3xl font-extrabold text-blue-700">{enrolments.filter((e) => e.status === "active").length}</p>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/65 p-5 backdrop-blur-xl">
              <p className="text-xs font-bold text-slate-500">{t.status}</p>
              <p className={`mt-2 text-lg font-extrabold ${selectedClass.status === "active" ? "text-emerald-600" : "text-slate-500"}`}>{selectedClass.status === "active" ? t.active : t.inactive}</p>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/65 p-5 backdrop-blur-xl">
              <p className="text-xs font-bold text-slate-500">{t.createdAt}</p>
              <p className="mt-2 text-sm font-semibold text-slate-700">{new Date(selectedClass.created_at).toLocaleDateString(ar ? "ar" : "en")}</p>
            </div>
          </div>
          {/* Student list */}
          <div className="rounded-2xl border border-white/80 bg-white/65 p-6 shadow-xl backdrop-blur-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-bold text-slate-800">{t.enrolledStudents}</h3>
              <button onClick={() => { setSelectedStudentId(""); setModal("enrolStudent"); }}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800">
                <UserPlus size={14} />{t.registerStudent}
              </button>
            </div>
            {enrolments.filter((e) => e.status === "active").length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">{t.noStudents}</p>
            ) : (
              <div className="divide-y divide-slate-50">
                {enrolments.filter((e) => e.status === "active").map((e) => (
                  <div key={e.id} className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                        {e.students?.first_name?.[0] ?? "?"}{e.students?.last_name?.[0] ?? ""}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{e.students?.first_name} {e.students?.last_name}</p>
                        <p className="text-xs text-slate-400">{e.students?.admission_number}</p>
                      </div>
                    </div>
                    <button onClick={() => handleUnenrol(e.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" title={t.remove}><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══ GROUPS LIST ═══ */}
      {view === "groups" && (
        <div className="space-y-6">
          <button onClick={() => { setView("landing"); setSearch(""); }} className="flex items-center gap-2 text-xs font-bold text-blue-700 hover:text-red-600">
            <BackIcon size={16} />{t.back}
          </button>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-2xl font-extrabold text-slate-800">{t.groupsCard}</h2>
            <button onClick={() => { setForm({ id: "", name: "", code: "", description: "", status: "active" }); setModal("createGroup"); }}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-red-900/20 hover:bg-red-700">
              <Plus size={16} />{t.createGroup}
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[
              { label: t.totalGroups, value: groupStats.total, color: "red" },
              { label: t.activeGroups, value: groupStats.active, color: "emerald" },
              { label: t.totalMembers, value: groupStats.members, color: "violet" },
            ].map((s, i) => (
              <div key={i} className="rounded-2xl border border-white/80 bg-white/65 p-5 shadow-sm backdrop-blur-xl">
                <p className="text-xs font-bold text-slate-500">{s.label}</p>
                <p className={`mt-2 text-3xl font-extrabold ${COLOR_MAP[s.color] ?? "text-slate-700"}`}>{s.value}</p>
              </div>
            ))}
          </div>
          <div className="relative">
            <Search size={16} className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${ar ? "right-3" : "left-3"}`} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.searchGroups}
              className={`w-full rounded-xl border border-slate-200 bg-white/80 py-2.5 text-sm backdrop-blur-sm focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-100 ${ar ? "pr-10 pl-4" : "pl-10 pr-4"}`} />
          </div>
          {loading ? <ListSkeleton /> : filteredGroups.length === 0 ? (
            <div className="rounded-2xl border border-white/80 bg-white/65 p-12 text-center backdrop-blur-xl">
              <Globe size={32} className="mx-auto mb-3 text-slate-300" />
              <p className="text-slate-400">{t.noGroups}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredGroups.map((g) => (
                <div key={g.id} className="flex flex-col gap-3 rounded-2xl border border-white/80 bg-white/65 p-5 shadow-sm backdrop-blur-xl transition hover:shadow-md sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-slate-800">{g.name}</h3>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${g.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{g.status === "active" ? t.active : t.inactive}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{g.code ?? "\u2014"} &middot; {g.memberCount} {t.members}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openGroupDetail(g)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" title={t.view}><Eye size={15} /></button>
                    <button onClick={() => { setForm({ id: g.id, name: g.name, code: g.code ?? "", description: g.description ?? "", status: g.status }); setModal("editGroup"); }} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" title={t.edit}><Pencil size={15} /></button>
                    <button onClick={() => handleDeleteGroup(g.id)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" title={t.delete}><Trash2 size={15} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ═══ GROUP DETAIL ═══ */}
      {view === "group-detail" && selectedGroup && (
        <div className="space-y-6">
          <button onClick={() => setView("groups")} className="flex items-center gap-2 text-xs font-bold text-blue-700 hover:text-red-600">
            <BackIcon size={16} />{t.back}
          </button>
          <div className="rounded-2xl border border-white/80 bg-white/65 p-6 shadow-xl backdrop-blur-xl">
            <h2 className="text-2xl font-extrabold text-slate-800">{selectedGroup.name}</h2>
            <p className="mt-1 text-sm text-slate-500">{selectedGroup.code ?? "\u2014"} &middot; {selectedGroup.description ?? ""}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/80 bg-white/65 p-5 backdrop-blur-xl">
              <p className="text-xs font-bold text-slate-500">{t.members}</p>
              <p className="mt-2 text-3xl font-extrabold text-red-600">{selectedGroup.memberCount}</p>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/65 p-5 backdrop-blur-xl">
              <p className="text-xs font-bold text-slate-500">{t.status}</p>
              <p className={`mt-2 text-lg font-extrabold ${selectedGroup.status === "active" ? "text-emerald-600" : "text-slate-500"}`}>{selectedGroup.status === "active" ? t.active : t.inactive}</p>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/65 p-5 backdrop-blur-xl">
              <p className="text-xs font-bold text-slate-500">{t.createdAt}</p>
              <p className="mt-2 text-sm font-semibold text-slate-700">{new Date(selectedGroup.created_at).toLocaleDateString(ar ? "ar" : "en")}</p>
            </div>
          </div>
          <div className="rounded-2xl border border-white/80 bg-white/65 p-6 shadow-xl backdrop-blur-xl">
            <h3 className="mb-4 font-bold text-slate-800">{t.groupMembers}</h3>
            <p className="py-8 text-center text-sm text-slate-400">{t.noMembers}</p>
          </div>
        </div>
      )}

      {/* ═══ MODALS ═══ */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm" onClick={() => setModal(null)}>
          <div className={`w-full max-w-lg rounded-2xl border border-white/80 bg-white/95 p-6 shadow-2xl backdrop-blur-xl ${ar ? "font-[El_Messiri]" : ""}`} onClick={(e) => e.stopPropagation()}>
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-800">
                {modal === "createClass" ? t.createClass : modal === "editClass" ? t.edit : modal === "createGroup" ? t.createGroup : modal === "editGroup" ? t.edit : t.registerStudent}
              </h3>
              <button onClick={() => setModal(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            {modal === "enrolStudent" ? (
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">{t.selectStudent}</label>
                  <select value={selectedStudentId} onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100">
                    <option value="">{t.selectStudent}</option>
                    {allStudents.filter((s) => s.status === "active").map((s) => (
                      <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.admission_number})</option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">{t.name} *</label>
                  <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">{t.code}</label>
                  <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">{t.description}</label>
                  <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100" />
                </div>
                {(modal === "editClass" || modal === "editGroup") && (
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">{t.status}</label>
                    <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100">
                      <option value="active">{t.active}</option>
                      <option value="inactive">{t.inactive}</option>
                    </select>
                  </div>
                )}
              </div>
            )}
            <div className={`mt-6 flex gap-3 ${ar ? "flex-row-reverse" : ""}`}>
              <button onClick={modal === "enrolStudent" ? handleEnrolStudent : modal.includes("Class") ? handleSaveClass : handleSaveGroup} disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-blue-800 disabled:opacity-60">
                {saving && <LoaderCircle size={14} className="animate-spin" />}{t.save}
              </button>
              <button onClick={() => setModal(null)} className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50">{t.cancel}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}