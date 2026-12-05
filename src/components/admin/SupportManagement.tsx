"use client";

import { useState, useEffect, useCallback } from "react";
import faqData from "@/data/support-faq.json";
import { apiFetch } from "@/lib/api-client";

interface SupportMessage {
  id: string;
  request_id: string;
  author_id: string | null;
  author_role: string;
  body: string;
  is_internal: boolean;
  created_at: string;
}

interface SupportRequest {
  id: string;
  reference: string;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  submitted_by: string | null;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  support_messages?: SupportMessage[];
}

interface FaqItem {
  id: string;
  category: string;
  question_en: string;
  question_ar: string;
  answer_en: string;
  answer_ar: string;
}

const CATEGORIES = [
  { key: "general", en: "General Enquiry", ar: "استفسار عام" },
  { key: "login_access", en: "Login & Access", ar: "تسجيل الدخول والوصول" },
  { key: "password_reset", en: "Password Reset", ar: "إعادة تعيين كلمة المرور" },
  { key: "student_management", en: "Student Management", ar: "إدارة الطلاب" },
  { key: "teacher_management", en: "Teacher Management", ar: "إدارة المعلمين" },
  { key: "classes_groups", en: "Classes & Groups", ar: "الفصول والمجموعات" },
  { key: "quran_hifz", en: "Qur'an Hifz Target", ar: "واجبات حفظ القرآن" },
  { key: "murajaah_revision", en: "Muraja'ah & Revision", ar: "المراجعة والتكرار" },
  { key: "attendance", en: "Attendance Issue", ar: "سجل الحضور والغياب" },
  { key: "assignments_submissions", en: "Assignments & Submissions", ar: "الواجبات والتسليمات" },
  { key: "recitation_audio", en: "Recitation & Audio", ar: "التسميع والصوتيات" },
  { key: "parent_portal", en: "Parent Portal", ar: "بوابة ولي الأمر" },
  { key: "student_portal", en: "Student Portal", ar: "بوابة الطالب" },
  { key: "technical", en: "Technical Issue", ar: "مشكلة تقنية" },
  { key: "data_correction", en: "Data Correction", ar: "تصحيح البيانات" },
  { key: "feedback", en: "Suggestions & Feedback", ar: "الاقتراحات والآراء" },
  { key: "other", en: "Other", ar: "أخرى" },
];

const STATUSES = [
  { key: "open", en: "Open", ar: "مفتوحة", bg: "bg-blue-100 text-blue-800" },
  { key: "in_progress", en: "In Progress", ar: "قيد المعالجة", bg: "bg-purple-100 text-purple-800" },
  { key: "waiting_user", en: "Waiting User Response", ar: "بانتظار رد المستخدم", bg: "bg-amber-100 text-amber-800" },
  { key: "resolved", en: "Resolved", ar: "تم الحل", bg: "bg-emerald-100 text-emerald-800" },
  { key: "closed", en: "Closed", ar: "مغلقة", bg: "bg-slate-100 text-slate-700" },
];

const PRIORITIES = [
  { key: "low", en: "Low", ar: "منخفضة", bg: "bg-slate-100 text-slate-600" },
  { key: "medium", en: "Normal", ar: "عادية", bg: "bg-blue-100 text-blue-700" },
  { key: "high", en: "High", ar: "عالية", bg: "bg-orange-100 text-orange-800" },
  { key: "urgent", en: "Urgent", ar: "عاجلة جداً", bg: "bg-red-100 text-red-800" },
];

const EN = {
  title: "Support Request Management",
  subtitle: "Helpdesk, ticket management, and technical support",
  newTicket: "Create Ticket",
  allTickets: "Tickets Queue",
  faqTab: "Knowledge Base & FAQ",
  total: "Total Tickets",
  open: "Open",
  inProgress: "In Progress",
  urgent: "Urgent",
  resolved: "Resolved",
  searchPlaceholder: "Search ticket subject or reference...",
  allCategories: "All Categories",
  allStatuses: "All Statuses",
  allPriorities: "All Priorities",
  createTitle: "Create Support Request",
  subject: "Subject",
  category: "Category",
  priority: "Priority",
  description: "Description",
  saveSubmit: "Submit Ticket",
  cancel: "Cancel",
  ticketDetails: "Ticket Workspace",
  reply: "Add Response",
  isInternalNote: "Internal Staff Note (Hidden from user)",
  sendReply: "Send Response",
  markResolved: "Mark Resolved",
  markInProgress: "Mark In Progress",
  noTickets: "No support tickets found.",
  noFaq: "No articles found.",
};

const AR = {
  title: "إدارة طلبات الدعم والمساندة",
  subtitle: "مركز المساعدة وتتبع التذاكر والدعم التقني",
  newTicket: "إنشاء تذكرة جديدة",
  allTickets: "طابور التذاكر",
  faqTab: "الأسئلة الشائعة والقاعدة المعرفية",
  total: "إجمالي التذاكر",
  open: "مفتوحة",
  inProgress: "قيد المعالجة",
  urgent: "عاجلة",
  resolved: "تم حلها",
  searchPlaceholder: "البحث برقم التذكرة أو الموضوع…",
  allCategories: "جميع التصنيفات",
  allStatuses: "جميع الحالات",
  allPriorities: "جميع الأولويات",
  createTitle: "تقديم طلب دعم جديد",
  subject: "موضوع الطلب",
  category: "التصنيف",
  priority: "الأولوية",
  description: "وصف المشكلة أو الاستفسار",
  saveSubmit: "إرسال التذكرة",
  cancel: "إلغاء",
  ticketDetails: "تفاصيل التذكرة والمحادثة",
  reply: "إضافة رد",
  isInternalNote: "ملاحظة داخلية للموظفين (مخفية عن المستخدم)",
  sendReply: "إرسال الرد",
  markResolved: "تحديد كمحاولة محلولة",
  markInProgress: "تحديد كقيد المعالجة",
  noTickets: "لم يتم العثور على تذاكر دعم.",
  noFaq: "لم يتم العثور على مقالات.",
};

export default function SupportManagement({ locale = "en" }: { locale?: string }) {
  const [activeTab, setActiveTab] = useState<"queue" | "faq">("queue");
  const [requests, setRequests] = useState<SupportRequest[]>([]);
  const [stats, setStats] = useState({ total: 0, open: 0, inProgress: 0, urgent: 0, resolved: 0 });
  const [loading, setLoading] = useState(true);

  // Filters
  const [filterCat, setFilterCat] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [faqSearch, setFaqSearch] = useState("");

  // Modals & Details
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [activeTicket, setActiveTicket] = useState<SupportRequest | null>(null);

  // Form states
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("general");
  const [priority, setPriority] = useState("medium");
  const [description, setDescription] = useState("");

  // Reply states
  const [replyMessage, setReplyMessage] = useState("");
  const [isInternal, setIsInternal] = useState(false);

  const t = locale === "ar" ? AR : EN;
  const rtl = locale === "ar";

  const fetchTickets = useCallback(async () => {
    try {
      const sp = new URLSearchParams();
      if (filterCat) sp.set("category", filterCat);
      if (filterStatus) sp.set("status", filterStatus);
      if (filterPriority) sp.set("priority", filterPriority);
      if (searchTerm) sp.set("search", searchTerm);
      const res = await apiFetch(`/api/admin/support?${sp}`);
      if (res.ok) {
        const data = await res.json();
        setRequests(data.requests || []);
        if (data.stats) setStats(data.stats);
      }
    } catch (e) {
      console.error("[Support Fetch Error]", e);
    } finally {
      setLoading(false);
    }
  }, [filterCat, filterStatus, filterPriority, searchTerm]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const fetchTicketDetail = async (id: string) => {
    try {
      const res = await apiFetch(`/api/admin/support?id=${id}`);
      if (res.ok) {
        const data = await res.json();
        setActiveTicket(data.request || null);
      }
    } catch (e) {
      console.error("[Support Detail Error]", e);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject || !description) return;

    try {
      const res = await apiFetch("/api/admin/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, description, category, priority }),
      });

      if (res.ok) {
        setShowCreateModal(false);
        setSubject("");
        setDescription("");
        fetchTickets();
      }
    } catch (err) {
      console.error("[Create Support Ticket Error]", err);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyMessage) return;

    try {
      const res = await apiFetch("/api/admin/support", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeTicket.id,
          message: replyMessage,
          isInternal,
        }),
      });

      if (res.ok) {
        setReplyMessage("");
        setIsInternal(false);
        fetchTicketDetail(activeTicket.id);
        fetchTickets();
      }
    } catch (err) {
      console.error("[Support Reply Error]", err);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!activeTicket) return;
    try {
      const res = await apiFetch("/api/admin/support", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: activeTicket.id, status: newStatus }),
      });

      if (res.ok) {
        fetchTicketDetail(activeTicket.id);
        fetchTickets();
      }
    } catch (err) {
      console.error("[Support Status Error]", err);
    }
  };

  const faqs: FaqItem[] = faqData as FaqItem[];
  const filteredFaqs = faqs.filter((f) =>
    rtl
      ? f.question_ar.includes(faqSearch) || f.answer_ar.includes(faqSearch)
      : f.question_en.toLowerCase().includes(faqSearch.toLowerCase()) || f.answer_en.toLowerCase().includes(faqSearch.toLowerCase())
  );

  return (
    <section dir={rtl ? "rtl" : "ltr"} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{t.title}</h1>
          <p className="mt-1 text-sm text-slate-500">{t.subtitle}</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center justify-center rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-blue-800"
        >
          + {t.newTicket}
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl">
          <p className="text-xs font-semibold text-slate-500">{t.total}</p>
          <p className="mt-1 text-2xl font-black text-slate-900">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl">
          <p className="text-xs font-semibold text-slate-500">{t.open}</p>
          <p className="mt-1 text-2xl font-black text-blue-600">{stats.open}</p>
        </div>
        <div className="rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl">
          <p className="text-xs font-semibold text-slate-500">{t.urgent}</p>
          <p className="mt-1 text-2xl font-black text-red-600">{stats.urgent}</p>
        </div>
        <div className="rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl">
          <p className="text-xs font-semibold text-slate-500">{t.resolved}</p>
          <p className="mt-1 text-2xl font-black text-emerald-600">{stats.resolved}</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 rounded-xl border border-white/80 bg-white/60 p-1 backdrop-blur-xl">
        <button
          onClick={() => setActiveTab("queue")}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
            activeTab === "queue" ? "bg-blue-700 text-white shadow-md" : "text-slate-600 hover:bg-white/80"
          }`}
        >
          {t.allTickets}
        </button>
        <button
          onClick={() => setActiveTab("faq")}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
            activeTab === "faq" ? "bg-blue-700 text-white shadow-md" : "text-slate-600 hover:bg-white/80"
          }`}
        >
          {t.faqTab}
        </button>
      </div>

      {/* TAB 1: Queue */}
      {activeTab === "queue" && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col gap-3 rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl sm:flex-row">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-blue-400"
            />
            <select
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none"
            >
              <option value="">{t.allCategories}</option>
              {CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>{rtl ? c.ar : c.en}</option>
              ))}
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none"
            >
              <option value="">{t.allStatuses}</option>
              {STATUSES.map((s) => (
                <option key={s.key} value={s.key}>{rtl ? s.ar : s.en}</option>
              ))}
            </select>
          </div>

          {/* List */}
          {loading ? (
            <div className="py-12 text-center text-slate-400">Loading tickets...</div>
          ) : requests.length === 0 ? (
            <div className="rounded-2xl border border-white/80 bg-white/60 py-12 text-center text-slate-400">
              {t.noTickets}
            </div>
          ) : (
            <div className="space-y-3">
              {requests.map((item) => {
                const stObj = STATUSES.find((s) => s.key === item.status);
                const prObj = PRIORITIES.find((p) => p.key === item.priority);
                const catObj = CATEGORIES.find((c) => c.key === item.category);

                return (
                  <div
                    key={item.id}
                    onClick={() => fetchTicketDetail(item.id)}
                    className="flex flex-col gap-3 rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl transition hover:bg-white/90 cursor-pointer sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-lg">
                          {item.reference}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${stObj?.bg || "bg-slate-100"}`}>
                          {stObj?.[rtl ? "ar" : "en"] || item.status}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${prObj?.bg || "bg-slate-100"}`}>
                          {prObj?.[rtl ? "ar" : "en"] || item.priority}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">{item.subject}</h3>
                      <p className="line-clamp-1 text-xs text-slate-500">{item.description}</p>
                    </div>

                    <div className="text-end text-xs text-slate-400 shrink-0">
                      <div>{catObj?.[rtl ? "ar" : "en"] || item.category}</div>
                      <div>{new Date(item.created_at).toLocaleDateString()}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FAQ Knowledge Base */}
      {activeTab === "faq" && (
        <div className="space-y-4">
          <input
            type="text"
            value={faqSearch}
            onChange={(e) => setFaqSearch(e.target.value)}
            placeholder="Search FAQ questions..."
            className="w-full rounded-2xl border border-white/80 bg-white/70 px-4 py-3 text-sm text-slate-800 placeholder-slate-400 outline-none backdrop-blur-xl"
          />

          {filteredFaqs.length === 0 ? (
            <div className="py-12 text-center text-slate-400">{t.noFaq}</div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredFaqs.map((faq) => (
                <div key={faq.id} className="rounded-2xl border border-white/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl">
                  <h3 className="text-sm font-bold text-slate-900">
                    ❓ {rtl ? faq.question_ar : faq.question_en}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {rtl ? faq.answer_ar : faq.answer_en}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal: Create Ticket */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/90 bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-slate-900">{t.createTitle}</h2>
            <form onSubmit={handleCreateTicket} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">{t.subject}</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">{t.category}</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.key} value={c.key}>{rtl ? c.ar : c.en}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">{t.priority}</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p.key} value={p.key}>{rtl ? p.ar : p.en}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">{t.description}</label>
                <textarea
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-blue-700 py-2.5 text-xs font-bold text-white shadow-md hover:bg-blue-800"
                >
                  {t.saveSubmit}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  {t.cancel}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Workspace Drawer: Ticket Conversation */}
      {activeTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/90 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="font-mono text-xs font-bold text-blue-700">{activeTicket.reference}</span>
                <h2 className="text-base font-bold text-slate-900">{activeTicket.subject}</h2>
              </div>
              <button
                onClick={() => setActiveTicket(null)}
                className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200"
              >
                ✕ Close
              </button>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4 text-xs text-slate-700 leading-relaxed">
              {activeTicket.description}
            </div>

            {/* Status Transition Action Bar */}
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                onClick={() => handleStatusChange("in_progress")}
                className="rounded-lg bg-purple-100 px-3 py-1 text-xs font-bold text-purple-800 hover:bg-purple-200"
              >
                {t.markInProgress}
              </button>
              <button
                onClick={() => handleStatusChange("resolved")}
                className="rounded-lg bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-200"
              >
                {t.markResolved}
              </button>
            </div>

            {/* Conversation History */}
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Conversation Timeline</h3>
              {activeTicket.support_messages?.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">No replies yet.</p>
              ) : (
                activeTicket.support_messages?.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-2xl p-3 text-xs ${
                      msg.is_internal
                        ? "border border-amber-200 bg-amber-50/80 text-amber-900"
                        : "border border-slate-100 bg-slate-50 text-slate-800"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1 font-semibold text-[10px]">
                      <span>{msg.author_role === "admin" ? "Staff / Admin" : "User"}</span>
                      {msg.is_internal && (
                        <span className="rounded bg-amber-200 px-1.5 py-0.5 text-[9px] text-amber-800 font-bold">
                          INTERNAL NOTE
                        </span>
                      )}
                      <span className="text-slate-400">{new Date(msg.created_at).toLocaleTimeString()}</span>
                    </div>
                    <p>{msg.body}</p>
                  </div>
                ))
              )}
            </div>

            {/* Reply Input Form */}
            <form onSubmit={handleSendReply} className="space-y-3 pt-3 border-t border-slate-100">
              <textarea
                rows={3}
                required
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder="Write your reply or staff note..."
                className="w-full rounded-2xl border border-slate-200 p-3 text-xs outline-none focus:border-blue-500"
              />
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                  <input
                    type="checkbox"
                    checked={isInternal}
                    onChange={(e) => setIsInternal(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  {t.isInternalNote}
                </label>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-blue-800"
                >
                  {t.sendReply}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}