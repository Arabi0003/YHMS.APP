"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import DashboardSkeleton from "@/components/admin/DashboardSkeleton";
import StudentsManagement from "@/components/admin/StudentsManagement";
import TeachersManagement from "@/components/admin/TeachersManagement";
import ParentsManagement from "@/components/admin/ParentsManagement";
import AdminsManagement from "@/components/admin/AdminsManagement";
import SchoolsManagement from "@/components/admin/SchoolsManagement";
import ClassesGroupsModule from "@/components/admin/ClassesGroupsModule";
import AttendanceManagement from "@/components/admin/AttendanceManagement";
import AssignmentManagement from "@/components/admin/AssignmentManagement";
import LiveDashboardOverview from "@/components/admin/LiveDashboardOverview";
import NotificationsManagement from "@/components/admin/NotificationsManagement";
import SupportManagement from "@/components/admin/SupportManagement";
import AuditLogManagement from "@/components/admin/AuditLogManagement";
import HifzManagementModule from "@/components/admin/HifzManagementModule";
import MurajaahManagementModule from "@/components/admin/MurajaahManagementModule";
import { BulkClassroomEntry } from "@/components/admin/BulkClassroomEntry";
import ReportsCentre from "@/components/admin/ReportsCentre";
import SuperAdminCommandCentre from "@/components/admin/SuperAdminCommandCentre";
import {
  Activity, Bell, Repeat, BookOpen, Layers, Building2, CalendarCheck, ChevronDown,
  ChevronLeft, ChevronRight, ClipboardList, FileBarChart, GraduationCap,
  Headphones, LayoutDashboard, LogOut, Menu, Moon, Search, Settings,
  ShieldCheck, Users, UserRound, X, BookMarked, Clock3, TrendingUp,
  CircleHelp, Languages, PanelLeftClose, PanelLeftOpen, Sparkles, Camera, LoaderCircle,
} from "lucide-react";

const supabase = getSupabaseBrowserClient();

type ModuleKey =
    | "super_command" | "overview" | "students" | "teachers" | "parents" | "admins" | "schools"
  | "classes" | "assignments" | "hifz" | "murajaah" | "bulk_entry" | "attendance" | "reports"
  | "support" | "notifications" | "audit" | "settings";

const navigation: { key: ModuleKey; icon: typeof LayoutDashboard; group: "main" | "manage" | "system" }[] = [
  { key: "super_command", icon: ShieldCheck, group: "main" },
  { key: "overview", icon: LayoutDashboard, group: "main" },
  { key: "students", icon: GraduationCap, group: "manage" },
  { key: "teachers", icon: Users, group: "manage" },
  { key: "parents", icon: UserRound, group: "manage" },
  { key: "admins", icon: ShieldCheck, group: "manage" },
  { key: "schools", icon: Building2, group: "manage" },
  { key: "classes", icon: BookOpen, group: "manage" },
  { key: "assignments", icon: ClipboardList, group: "manage" },
  { key: "hifz", icon: BookMarked, group: "manage" },
  { key: "murajaah", icon: Repeat, group: "manage" },
  { key: "bulk_entry", icon: Layers, group: "manage" },
  { key: "attendance", icon: CalendarCheck, group: "manage" },
  { key: "reports", icon: FileBarChart, group: "manage" },
  { key: "support", icon: Headphones, group: "system" },
  { key: "audit", icon: ShieldCheck, group: "system" },
  { key: "notifications", icon: Bell, group: "system" },
  { key: "settings", icon: Settings, group: "system" },
];

const labels: Record<string, Record<string, string>> = {
  en: {
    brand: "Yalerima Hifz", subtitle: "Management System",
      super_command: "Super Admin Centre", overview: "Overview", students: "Students", teachers: "Teachers",
    parents: "Parents", admins: "Administrators", schools: "Schools", classes: "Classes & Groups",
    assignments: "Assignments", hifz: "Hifz Management", murajaah: "Muraja'ah Revision", bulk_entry: "Bulk Classroom Entry", attendance: "Attendance",
    reports: "Reports & Analytics", support: "Support Requests",
    notifications: "Notifications", audit: "Audit Log", settings: "Settings",
    main: "WORKSPACE", manage: "MANAGEMENT", system: "SYSTEM",
    welcome: "Assalamu Alaikum", heading: "Dashboard overview",
    description: "Here is what's happening across your Hifz programme.",
    search: "Search anything...", studentsTotal: "Total students",
    teachersTotal: "Teachers", parentsTotal: "Parents",
    pending: "Pending registrations", activity: "Recent activity",
    viewAll: "View all", quick: "Quick actions", addStudent: "Add student",
    attendanceAction: "Record attendance", newAssignment: "New assignment",
    reportAction: "View reports", progress: "Hifz progress",
    weekly: "Weekly learning activity", demo: "DEMO DATA",
    demoText: "Sample figures are shown until the database modules are connected.",
    profile: "Super Administrator", role: "System administrator",
    profileMenu: "Profile", logout: "Sign out", language: "Arabic",
    totalAdmins: "Administrators", classesCount: "Active classes",
    completion: "Completion rate", today: "Today's attendance",
    studentsDesc: "Learners registered in the programme",
    teachersDesc: "Teaching staff", parentsDesc: "Linked family accounts",
    pendingDesc: "Awaiting administrator review", module: "Management module",
    moduleText: "This section is ready for its next step.",
    moduleHint: "Connect the database to replace demo content with live records.",
    back: "Back to overview", noResults: "No modules match your search.",
    quran: "Quran learning", memorized: "Memorized this week",
    revisions: "Revision sessions", supportOpen: "Open requests",
    recent1: "New student registration received",
    recent2: "Weekly Hifz report prepared",
    recent3: "Attendance marked for Al-Furqan group",
    todayLabel: "Today", yesterday: "Yesterday", justNow: "Just now",
    greeting: "A trusted space for Quran memorisation and learning",
    signedOut: "Signing out...", authError: "Unable to verify your account.",
  },
  ar: {
    brand: "\u0646\u0638\u0627\u0645 \u064a\u0627\u0644\u064a\u0631\u064a\u0645\u0627 \u0644\u062D\u0641\u0638 \u0627\u0644\u0642\u0631\u0622\u0646", subtitle: "\u0646\u0638\u0627\u0645 \u0627\u0644\u0625\u062F\u0627\u0631\u0629",
      super_command: "\u0645\u0631\u0643\u0632 \u0627\u0644\u0642\u064A\u0627\u062F\u0629 \u0627\u0644\u0639\u0627\u0645\u0629", overview: "\u0646\u0638\u0631\u0629 \u0639\u0627\u0645\u0629", students: "\u0627\u0644\u0637\u0644\u0627\u0628", teachers: "\u0627\u0644\u0645\u0639\u0644\u0645\u0648\u0646",
    parents: "\u0623\u0648\u0644\u064A\u0627\u0621 \u0627\u0644\u0623\u0645\u0648\u0631", admins: "\u0627\u0644\u0645\u0633\u0624\u0648\u0644\u0648\u0646", schools: "\u0627\u0644\u0645\u062F\u0627\u0631\u0633", classes: "\u0627\u0644\u0641\u0635\u0648\u0644 \u0648\u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0627\u062A",
    assignments: "\u0627\u0644\u0648\u0627\u062C\u0628\u0627\u062A", hifz: "\u062C\u062F\u062F \u0627\u0644\u062D\u0641\u0638", murajaah: "\u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629 \u0648\u0627\u0644\u062A\u062B\u0628\u064A\u062A", attendance: "\u0627\u0644\u062D\u0636\u0648\u0631",
    reports: "\u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631 \u0648\u0627\u0644\u062A\u062D\u0644\u064A\u0644\u0627\u062A", support: "\u0637\u0644\u0628\u0627\u062A \u0627\u0644\u062F\u0639\u0645",
    notifications: "\u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A", audit: "\u0633\u062C\u0644 \u0627\u0644\u062A\u062F\u0642\u064A\u0642", settings: "\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A",
    main: "\u0645\u0633\u0627\u062D\u0629 \u0627\u0644\u0639\u0645\u0644", manage: "\u0627\u0644\u0625\u062F\u0627\u0631\u0629", system: "\u0627\u0644\u0646\u0638\u0627\u0645",
    welcome: "\u0627\u0644\u0633\u0644\u0627\u0645 \u0639\u0644\u064A\u0643\u0645", heading: "\u0646\u0638\u0631\u0629 \u0639\u0627\u0645\u0629 \u0639\u0644\u0649 \u0644\u0648\u062D\u0629 \u0627\u0644\u062A\u062D\u0643\u0645",
    description: "\u0625\u0644\u064A\u0643 \u0622\u062E\u0631 \u0627\u0644\u0645\u0633\u062A\u062C\u062F\u0627\u062A \u0641\u064A \u0628\u0631\u0646\u0627\u0645\u062C \u062D\u0641\u0638 \u0627\u0644\u0642\u0631\u0622\u0646 \u0627\u0644\u0643\u0631\u064A\u0645.",
    search: "\u0627\u0628\u062D\u062B \u0639\u0646 \u0623\u064A \u0634\u064A\u0621...", studentsTotal: "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0637\u0644\u0627\u0628",
    teachersTotal: "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0645\u0639\u0644\u0645\u064A\u0646", parentsTotal: "\u0623\u0648\u0644\u064A\u0627\u0621 \u0627\u0644\u0623\u0645\u0648\u0631",
    pending: "\u0627\u0644\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0627\u0644\u0645\u0639\u0644\u0642\u0629", activity: "\u0627\u0644\u0646\u0634\u0627\u0637 \u0627\u0644\u0623\u062E\u064A\u0631",
    viewAll: "\u0639\u0631\u0636 \u0627\u0644\u0643\u0644", quick: "\u0625\u062C\u0631\u0627\u0621\u0627\u062A \u0633\u0631\u064A\u0639\u0629", addStudent: "\u0625\u0636\u0627\u0641\u0629 \u0637\u0627\u0644\u0628",
    attendanceAction: "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062D\u0636\u0648\u0631", newAssignment: "\u0648\u0627\u062C\u0628 \u062C\u062F\u064A\u062F",
    reportAction: "\u0639\u0631\u0636 \u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631", progress: "\u062A\u0642\u062F\u0645 \u0627\u0644\u062D\u0641\u0638",
    weekly: "\u0646\u0634\u0627\u0637 \u0627\u0644\u062A\u0639\u0644\u0645 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A", demo: "\u0628\u064A\u0627\u0646\u0627\u062A \u062A\u062C\u0631\u064A\u0628\u064A\u0629",
    demoText: "\u0642\u062F \u062A\u0643\u0648\u0646 \u0628\u0639\u0636 \u0627\u0644\u0623\u0631\u0642\u0627\u0645 \u0627\u0644\u0645\u0639\u0631\u0648\u0636\u0629 \u062A\u062C\u0631\u064A\u0628\u064A\u0629 \u0625\u0644\u0649 \u062D\u064A\u0646 \u0627\u0643\u062A\u0645\u0627\u0644 \u0631\u0628\u0637 \u0648\u062D\u062F\u0627\u062A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A.",
    profile: "\u0627\u0644\u0645\u0633\u0624\u0648\u0644 \u0627\u0644\u0623\u0639\u0644\u0649", role: "\u0645\u0633\u0624\u0648\u0644 \u0627\u0644\u0646\u0638\u0627\u0645",
    profileMenu: "\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0634\u062E\u0635\u064A", logout: "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062E\u0631\u0648\u062C", language: "English",
    totalAdmins: "\u0627\u0644\u0645\u0633\u0624\u0648\u0644\u0648\u0646", classesCount: "\u0627\u0644\u0641\u0635\u0648\u0644 \u0627\u0644\u0646\u0634\u0637\u0629",
    completion: "\u0645\u0639\u062F\u0644 \u0627\u0644\u0625\u0646\u062C\u0627\u0632", today: "\u062D\u0636\u0648\u0631 \u0627\u0644\u064A\u0648\u0645",
    studentsDesc: "\u0627\u0644\u0637\u0644\u0627\u0628 \u0627\u0644\u0645\u0633\u062C\u0644\u0648\u0646 \u0641\u064A \u0627\u0644\u0628\u0631\u0646\u0627\u0645\u062C",
    teachersDesc: "\u0627\u0644\u0647\u064A\u0626\u0629 \u0627\u0644\u062A\u0639\u0644\u064A\u0645\u064A\u0629", parentsDesc: "\u062D\u0633\u0627\u0628\u0627\u062A \u0623\u0648\u0644\u064A\u0627\u0621 \u0627\u0644\u0623\u0645\u0648\u0631 \u0627\u0644\u0645\u0631\u062A\u0628\u0637\u0629",
    pendingDesc: "\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u0645\u0633\u0624\u0648\u0644", module: "\u0648\u062D\u062F\u0629 \u0627\u0644\u0625\u062F\u0627\u0631\u0629",
    moduleText: "\u0647\u0630\u0627 \u0627\u0644\u0642\u0633\u0645 \u062C\u0627\u0647\u0632 \u0644\u0644\u062E\u0637\u0648\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629.",
    moduleHint: "\u0627\u0631\u0628\u0637 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0644\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u062C\u0631\u064A\u0628\u064A\u0629 \u0628\u0633\u062C\u0644\u0627\u062A \u0641\u0639\u0644\u064A\u0629.",
    back: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0625\u0644\u0649 \u0627\u0644\u0646\u0638\u0631\u0629 \u0627\u0644\u0639\u0627\u0645\u0629", noResults: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0648\u062D\u062F\u0627\u062A \u062A\u0637\u0627\u0628\u0642 \u0627\u0644\u0628\u062D\u062B.",
    quran: "\u062A\u0639\u0644\u0645 \u0627\u0644\u0642\u0631\u0622\u0646", memorized: "\u0627\u0644\u062D\u0641\u0638 \u062E\u0644\u0627\u0644 \u0647\u0630\u0627 \u0627\u0644\u0623\u0633\u0628\u0648\u0639",
    revisions: "\u062C\u0644\u0633\u0627\u062A \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629", supportOpen: "\u0637\u0644\u0628\u0627\u062A \u0627\u0644\u062F\u0639\u0645 \u0627\u0644\u0645\u0641\u062A\u0648\u062D\u0629",
    recent1: "\u062A\u0645 \u0627\u0633\u062A\u0644\u0627\u0645 \u062A\u0633\u062C\u064A\u0644 \u0637\u0627\u0644\u0628 \u062C\u062F\u064A\u062F",
    recent2: "\u062A\u0645 \u0625\u0639\u062F\u0627\u062F \u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u062D\u0641\u0638 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A",
    recent3: "\u062A\u0645 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062D\u0636\u0648\u0631 \u0644\u0645\u062C\u0645\u0648\u0639\u0629 \u0627\u0644\u0641\u0631\u0642\u0627\u0646",
    todayLabel: "\u0627\u0644\u064A\u0648\u0645", yesterday: "\u0623\u0645\u0633", justNow: "\u0627\u0644\u0622\u0646",
    greeting: "\u0628\u064A\u0626\u0629 \u0645\u0648\u062B\u0648\u0642\u0629 \u0644\u062D\u0641\u0638 \u0627\u0644\u0642\u0631\u0622\u0646 \u0627\u0644\u0643\u0631\u064A\u0645 \u0648\u062A\u0639\u0644\u0645\u0647",
    signedOut: "\u062C\u0627\u0631\u064D \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062E\u0631\u0648\u062C...", authError: "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062D\u0633\u0627\u0628\u0643."
  },
};

const demoActivity = [
  { key: "recent1", time: "justNow", color: "bg-blue-500", icon: GraduationCap },
  { key: "recent2", time: "todayLabel", color: "bg-emerald-500", icon: BookMarked },
  { key: "recent3", time: "yesterday", color: "bg-violet-500", icon: CalendarCheck },
];

export default function AdminDashboard() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const ar = locale === "ar";
  const t = labels[ar ? "ar" : "en"];
  const searchParams = useSearchParams();
    const validTabs: ModuleKey[] = ["super_command","overview","students","teachers","parents","admins","schools","classes","assignments","hifz","murajaah","bulk_entry","attendance","reports","support","notifications","audit","settings"];
  const tabParam = searchParams.get("tab") as ModuleKey | null;
  const [active, setActive] = useState<ModuleKey>(tabParam && validTabs.includes(tabParam) ? tabParam : "overview");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarMessage, setAvatarMessage] = useState("");
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [email, setEmail] = useState("");
  const [checking, setChecking] = useState(true);
  const [authError, setAuthError] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useEffect(() => {
    if (!supabase) return;

    let alive = true;
    let schoolId = "";

    async function loadUnread() {
      const school = await supabase
        .from("schools")
        .select("id")
        .eq("code", "YHMS-001")
        .maybeSingle();

      if (!alive || school.error || !school.data) return;
      schoolId = school.data.id;

      const result = await supabase
        .from("dashboard_notifications")
        .select("id", { count: "exact", head: true })
        .eq("school_id", schoolId)
        .is("read_at", null);

      if (alive && !result.error) setUnreadNotifications(result.count ?? 0);
    }

    void loadUnread();

    const channel = supabase
      .channel("yhms-dashboard-unread-count")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "dashboard_notifications" },
        () => { void loadUnread(); }
      )
      .subscribe();

    return () => {
      alive = false;
      void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    async function verify() {
      if (!supabase) {
        if (alive) { setAuthError(true); setChecking(false); }
        return;
      }
      const { data, error } = await supabase.auth.getUser();
      if (!alive) return;
      if (error || !data.user) {
        router.replace("/login");
        return;
      }
      const { data: role, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id)
        .maybeSingle();
      if (!alive) return;
      if (roleError || role?.role !== "super_admin") {
        await supabase.auth.signOut();
        router.replace("/login");
        return;
      }
      setEmail(data.user.email ?? "");
      const savedAvatarPath = data.user.user_metadata?.avatar_path;
      if (typeof savedAvatarPath === "string" && savedAvatarPath.startsWith(`${data.user.id}/`)) {
        const { data: signedAvatar } = await supabase.storage.from("avatars").createSignedUrl(savedAvatarPath, 3600);
        if (alive && signedAvatar?.signedUrl) setAvatarUrl(signedAvatar.signedUrl);
      }
      if (alive) setChecking(false);
    }
    void verify();
    return () => { alive = false; };
  }, [locale, router]);

  async function uploadAvatar(file: File) {
    if (!supabase) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setAvatarMessage(ar ? "\u064A\u0631\u062C\u0649 \u0627\u062E\u062A\u064A\u0627\u0631 \u0635\u0648\u0631\u0629 JPG \u0623\u0648 PNG \u0623\u0648 WebP." : "Choose a JPG, PNG, or WebP image.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setAvatarMessage(ar ? "\u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u062A\u062C\u0627\u0648\u0632 \u062D\u062C\u0645 \u0627\u0644\u0635\u0648\u0631\u0629 2 \u0645\u064A\u062C\u0627\u0628\u0627\u064A\u062A." : "The image must be 2 MB or smaller.");
      return;
    }

    setAvatarBusy(true);
    setAvatarMessage("");

    try {
      const { data: userResult, error: userError } = await supabase.auth.getUser();
      if (userError || !userResult.user) throw new Error("Your session could not be verified.");

      const user = userResult.user;
      const extension = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
      const objectPath = `${user.id}/profile.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(objectPath, file, { upsert: true, contentType: file.type });

      if (uploadError) throw uploadError;

      const { error: metadataError } = await supabase.auth.updateUser({
        data: { avatar_path: objectPath },
      });

      if (metadataError) throw metadataError;

      const { data: signed, error: signedError } = await supabase.storage
        .from("avatars")
        .createSignedUrl(objectPath, 3600);

      if (signedError || !signed?.signedUrl) throw signedError ?? new Error("Could not display the uploaded image.");

      setAvatarUrl(signed.signedUrl);
      setAvatarMessage(ar ? "\u062A\u0645 \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0634\u062E\u0635\u064A\u0629." : "Profile picture updated.");
    } catch (error) {
      console.error("Avatar upload failed:", error);
      setAvatarMessage(ar ? "\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0635\u0648\u0631\u0629. \u064A\u0631\u062C\u0649 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649." : "Could not update the picture. Please try again.");
    } finally {
      setAvatarBusy(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  }
  const filtered = useMemo(() => navigation.filter((item) => {
    const title = (t[item.key] || item.key).toLowerCase();
    return title.includes(search.toLowerCase());
  }), [search, t]);

  const grouped = (group: "main" | "manage" | "system") =>
    filtered.filter((item) => item.group === group);

  const openModule = (key: ModuleKey) => {
    setActive(key);
    setMobileOpen(false);
    router.replace(`${pathname}?tab=${key}`);
  };

  async function signOut() {
    setSigningOut(true);
    if (supabase) await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  if (checking) {
    return <DashboardSkeleton locale={locale} />;
  }

  if (authError) {
    return <main className="flex min-h-screen items-center justify-center p-6 text-center text-red-700">{t.authError}</main>;
  }

  const NavButton = ({ item }: { item: typeof navigation[number] }) => {
    const Icon = item.icon;
    const selected = active === item.key;
    return (
      <button key={item.key} onClick={() => openModule(item.key)} title={collapsed ? t[item.key] : undefined}
        className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-sm transition ${selected ? "bg-blue-600 text-white shadow-md shadow-blue-950/15" : "text-slate-600 hover:bg-blue-50 hover:text-blue-800"}`}>
        <Icon size={18} className="shrink-0" />
        {!collapsed && <span className="min-w-0 flex-1 truncate">{t[item.key]}</span>}
        {!collapsed && selected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
      </button>
    );
  };

  const stats = [
    { label: t.studentsTotal, value: "1,248", change: "+12.8%", note: t.studentsDesc, icon: GraduationCap, tone: "blue" },
    { label: t.teachersTotal, value: "64", change: "+4.2%", note: t.teachersDesc, icon: Users, tone: "red" },
    { label: t.parentsTotal, value: "986", change: "+8.1%", note: t.parentsDesc, icon: UserRound, tone: "violet" },
    { label: t.pending, value: "18", change: t.todayLabel, note: t.pendingDesc, icon: Clock3, tone: "amber" },
  ];

  return (
    <div dir={ar ? "rtl" : "ltr"} lang={ar ? "ar" : "en"} className="yhms-glass-shell min-h-screen text-slate-900">
      {mobileOpen && <button aria-label={ar ? "\u0625\u063A\u0644\u0627\u0642 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u062A\u0646\u0642\u0644" : "Close navigation"} onClick={() => setMobileOpen(false)} className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" />}
      <aside className={`fixed inset-y-0 z-50 yhms-glass-sidebar flex flex-col border-slate-200/70 bg-white/75 backdrop-blur-2xl transition-all duration-200 ${ar ? "right-0 border-l" : "left-0 border-r"} ${mobileOpen ? "translate-x-0" : ar ? "translate-x-full lg:translate-x-0" : "-translate-x-full lg:translate-x-0"} ${collapsed ? "w-[min(84vw,76px)] lg:w-[76px]" : "w-[min(84vw,264px)] lg:w-[264px]"}`}>
        <div className="flex h-[76px] items-center gap-3 border-b border-white/70 px-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-700 to-red-600 text-white shadow-lg shadow-blue-900/20"><BookOpen size={23} /></div>
          {!collapsed && <div className="min-w-0 flex-1"><p className="truncate text-sm font-extrabold tracking-tight">{t.brand}</p><p className="mt-0.5 text-[11px] text-slate-500">{t.subtitle}</p></div>}
          <button onClick={() => setMobileOpen(false)} className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 lg:hidden" aria-label={ar ? "\u0625\u063A\u0644\u0627\u0642" : "Close"}><X size={18} /></button>
        </div>
        <div className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
          {(["main", "manage", "system"] as const).map((group) => (
            <section key={group}>
              {!collapsed && <p className="mb-2 px-3 text-[10px] font-bold tracking-[0.16em] text-slate-400">{t[group]}</p>}
              <div className="space-y-1">{grouped(group).map((item) => <NavButton key={item.key} item={item} />)}</div>
            </section>
          ))}
          {filtered.length === 0 && <p className="px-3 text-xs text-slate-500">{t.noResults}</p>}
        </div>
        <div className="border-t border-slate-100 p-3">
          <div className={`mb-3 flex items-center gap-3 rounded-xl bg-blue-50 p-3 ${collapsed ? "justify-center" : ""}`}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-blue-700 text-xs font-bold text-white">{avatarUrl ? <img src={avatarUrl} alt="Profile" className="h-full w-full object-cover" /> : "YH"}</div>
            {!collapsed && <div className="min-w-0"><p className="truncate text-xs font-bold text-slate-800">{t.profile}</p><p className="truncate text-[10px] text-slate-500">{t.role}</p></div>}
          </div>
          <button onClick={() => void signOut()} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-red-600 transition hover:bg-red-50"><LogOut size={18} />{!collapsed && (signingOut ? t.signedOut : t.logout)}</button>
        </div>
      </aside>

      <div className={`min-h-screen min-w-0 w-full overflow-x-clip transition-all duration-200 ${ar ? (collapsed ? "lg:mr-[76px] lg:w-[calc(100%-76px)]" : "lg:mr-[264px] lg:w-[calc(100%-264px)]") : (collapsed ? "lg:ml-[76px] lg:w-[calc(100%-76px)]" : "lg:ml-[264px] lg:w-[calc(100%-264px)]")}`}>
        <header className="sticky top-0 z-30 flex h-[76px] items-center gap-3 yhms-glass-header border-b border-white/70 bg-white/65 px-4 backdrop-blur-2xl sm:px-6 xl:px-8">
          <button onClick={() => setMobileOpen(true)} className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label={ar ? "\u0641\u062A\u062D \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u062A\u0646\u0642\u0644" : "Open navigation"}><Menu size={21} /></button>
          <button onClick={() => setCollapsed(!collapsed)} className="hidden rounded-xl p-2 text-slate-500 hover:bg-slate-100 lg:block" aria-label={ar ? "\u062A\u0628\u062F\u064A\u0644 \u0627\u0644\u0634\u0631\u064A\u0637 \u0627\u0644\u062C\u0627\u0646\u0628\u064A" : "Toggle sidebar"}>{collapsed ? <PanelLeftOpen size={20}/> : <PanelLeftClose size={20} />}</button>
          <div className="relative min-w-0 max-w-md flex-1">
            <Search size={17} className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${ar ? "right-3" : "left-3"}`} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.search} className={`h-10 w-full rounded-xl border border-white/80 bg-white/65 text-sm outline-none shadow-inner shadow-blue-950/[0.02] transition focus:border-blue-300 focus:bg-white/90 focus:ring-4 focus:ring-blue-100/70 ${ar ? "pr-10 pl-4" : "pl-10 pr-4"}`} />
            {search && <button onClick={() => setSearch("")} className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${ar ? "left-3" : "right-3"}`} aria-label="Clear search"><X size={15} /></button>}
          </div>
          <div className="flex-1 sm:hidden" />
          <div className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200/80 bg-white/90 p-1 shadow-sm" role="group" aria-label="Choose language">
            <Link href={pathname} locale="en" lang="en" dir="ltr" aria-label="Switch to English" aria-current={!ar ? "page" : undefined} className={`inline-flex h-9 min-w-10 items-center justify-center rounded-lg px-2 sm:px-3 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${!ar ? "bg-blue-700 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"}`}>
              EN
            </Link>
            <Link href={pathname} locale="ar" lang="ar" dir="rtl" aria-label="Switch to Arabic" aria-current={ar ? "page" : undefined} className={`inline-flex h-9 min-w-10 items-center justify-center rounded-lg px-2 sm:px-3 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${ar ? "bg-blue-700 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"}`}>
              <span>{"\u0639\u0631\u0628\u064A"}</span>
            </Link>
          </div>
          <button className="relative rounded-xl p-2.5 text-slate-500 transition hover:bg-blue-50 hover:text-blue-700" aria-label={t.notifications} onClick={() => openModule("notifications")}><Bell size={19} />{unreadNotifications > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[10px] font-bold text-white">{unreadNotifications > 99 ? "99+" : unreadNotifications}</span>}</button>
          <div className="relative">
            <button onClick={() => setProfileOpen(!profileOpen)} className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-slate-100">
              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-blue-700 to-red-600 text-xs font-bold text-white">{avatarUrl ? <img src={avatarUrl} alt="Profile" className="h-full w-full object-cover" /> : "YA"}</div>
              <span className="hidden max-w-[150px] truncate text-xs font-semibold text-slate-700 xl:block">{email || t.profile}</span>
              <ChevronDown size={15} className="hidden text-slate-400 sm:block" />
            </button>
            {profileOpen && <div className={`absolute top-12 z-50 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl ${ar ? "left-0" : "right-0"}`}><p className="truncate px-3 py-2 text-xs text-slate-500">{email}</p><input ref={avatarInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadAvatar(file); }} /><button type="button" disabled={avatarBusy} onClick={() => avatarInputRef.current?.click()} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-slate-700 hover:bg-blue-50 disabled:opacity-60">{avatarBusy ? <LoaderCircle size={16} className="animate-spin" /> : <Camera size={16} />}{avatarBusy ? (ar ? "\u062C\u0627\u0631\u064D \u0627\u0644\u0631\u0641\u0639..." : "Uploading...") : (ar ? "\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0634\u062E\u0635\u064A\u0629" : "Change profile picture")}</button>{avatarMessage && <p role="status" className="px-3 py-2 text-xs text-slate-600">{avatarMessage}</p>}<button onClick={() => void signOut()} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-red-600 hover:bg-red-50"><LogOut size={16} />{t.logout}</button></div>}
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] p-4 sm:p-6 xl:p-8">
          {active === "super_command" ? (
            <SuperAdminCommandCentre locale={locale} />
          ) : active === "overview" ? (
            <LiveDashboardOverview locale={locale} onOpenModule={openModule} />
          ) : active === "students" ? (
            <StudentsManagement locale={locale} />
          ) : active === "teachers" ? (
            <TeachersManagement locale={locale} />
          ) : active === "parents" ? (
            <ParentsManagement locale={locale} />
          ) : active === "admins" ? (
            <AdminsManagement locale={locale} />
          ) : active === "schools" ? (
            <SchoolsManagement locale={locale} />
          ) : active === "classes" ? (
            <ClassesGroupsModule locale={locale} />
          ) : active === "assignments" ? (
            <AssignmentManagement locale={(locale === "ar" ? "ar" : "en")} />
          ) : active === "bulk_entry" ? (
            <BulkClassroomEntry />
          ) : active === "murajaah" ? (
            <MurajaahManagementModule locale={locale} />
          ) : active === "hifz" ? (
            <HifzManagementModule locale={locale} />
          ) : active === "attendance" ? (
            <AttendanceManagement locale={locale} />
          ) : active === "reports" ? (
            <ReportsCentre locale={locale} />
          ) : active === "support" ? (
            <SupportManagement locale={(locale === "ar" ? "ar" : "en")} />
          ) : active === "notifications" ? (
            <NotificationsManagement locale={locale} />
          ) : active === "audit" ? (
            <AuditLogManagement />
          ) : (
            <section className="yhms-glass-panel rounded-2xl border border-white/80 bg-white/65 p-6 shadow-xl shadow-slate-900/[0.04] backdrop-blur-xl sm:p-10">
              <button onClick={() => openModule("overview")} className="mb-8 flex items-center gap-2 text-xs font-bold text-blue-700 hover:text-red-600">{ar ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}{t.back}</button>
              <div className="mx-auto flex max-w-xl flex-col items-center py-8 text-center">
                <div className="mb-5 rounded-2xl bg-gradient-to-br from-blue-700 to-red-600 p-4 text-white shadow-lg shadow-blue-900/20">{(() => { const Icon = navigation.find((item) => item.key === active)?.icon ?? LayoutDashboard; return <Icon size={30} />; })()}</div>
                <span className="mb-3 rounded-full bg-blue-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-blue-700">{t.module}</span>
                <h1 className="text-2xl font-extrabold text-slate-900">{t[active]}</h1>
                <p className="mt-3 text-sm text-slate-500">{t.moduleText}</p>
                <p className="mt-2 max-w-md text-xs leading-6 text-slate-400">{t.moduleHint}</p>
                <div className="mt-7 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-start text-xs text-amber-800"><Moon size={17} className="shrink-0" /><span>{t.demoText}</span></div>
              </div>
            </section>
          )}

          <footer className="flex flex-col items-center justify-between gap-2 px-2 py-8 text-center text-[10px] text-slate-400 sm:flex-row sm:text-start"><span>{"\u00A9"} {new Date().getFullYear()} Yalerima Hifz Management System</span><span>Powered by Yalerima Technologies Limited</span></footer>
        </main>
      </div>
    </div>
  );
}
