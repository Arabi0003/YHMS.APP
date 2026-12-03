"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck, RefreshCw, UserRound, GraduationCap, Users } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type NotificationRecord = {
  id: string;
  event_type: string;
  entity_type: string;
  entity_id: string;
  title: string;
  message: string;
  created_at: string;
  read_at: string | null;
};

export default function NotificationsManagement({ locale }: { locale: string }) {
  const ar = locale === "ar";
  const db = getSupabaseBrowserClient();
  const [items, setItems] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [schoolId, setSchoolId] = useState("");

  const load = useCallback(async (showLoading = true) => {
    if (!db) {
      setError(ar ? "إعدادات قاعدة البيانات غير مكتملة." : "Database configuration is missing.");
      setLoading(false);
      return;
    }

    if (showLoading) setLoading(true);
    setError("");

    const school = await db
      .from("schools")
      .select("id")
      .eq("code", "YHMS-001")
      .maybeSingle();

    if (school.error || !school.data) {
      setError(ar ? "تعذر العثور على سجل المدرسة." : "Unable to load the school record.");
      setLoading(false);
      return;
    }

    setSchoolId(school.data.id);

    const result = await db
      .from("dashboard_notifications")
      .select("id,event_type,entity_type,entity_id,title,message,created_at,read_at")
      .eq("school_id", school.data.id)
      .order("created_at", { ascending: false })
      .limit(100);

    if (result.error) {
      setError(result.error.message);
      setLoading(false);
      return;
    }

    setItems((result.data ?? []) as NotificationRecord[]);
    setLoading(false);
  }, [db, ar]);

  useEffect(() => {
    queueMicrotask(() => { void load(); });

    if (!db) return;

    const channel = db
      .channel("yhms-dashboard-notifications")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "dashboard_notifications" },
        () => { void load(false); }
      )
      .subscribe();

    return () => { void db.removeChannel(channel); };
  }, [db, load]);

  async function markRead(id: string) {
    if (!db) return;

    const timestamp = new Date().toISOString();
    const result = await db
      .from("dashboard_notifications")
      .update({ read_at: timestamp })
      .eq("id", id)
      .is("read_at", null);

    if (result.error) {
      setError(result.error.message);
      return;
    }

    setItems((current) =>
      current.map((item) => item.id === id ? { ...item, read_at: timestamp } : item)
    );
  }

  async function markAllRead() {
    if (!db || !schoolId) return;

    const timestamp = new Date().toISOString();
    const result = await db
      .from("dashboard_notifications")
      .update({ read_at: timestamp })
      .eq("school_id", schoolId)
      .is("read_at", null);

    if (result.error) {
      setError(result.error.message);
      return;
    }

    setItems((current) =>
      current.map((item) => item.read_at ? item : { ...item, read_at: timestamp })
    );
  }

  const unread = items.filter((item) => !item.read_at).length;
  const title = (item: NotificationRecord) => {
    if (ar) {
      if (item.event_type === "student_registered") return "تم تسجيل طالب جديد";
      if (item.event_type === "teacher_registered") return "تم تسجيل معلم جديد";
      if (item.event_type === "parent_registered") return "تم تسجيل ولي أمر جديد";
    }
    return item.title;
  };

  const IconFor = ({ type }: { type: string }) => {
    if (type === "students") return <GraduationCap size={19} />;
    if (type === "teachers") return <Users size={19} />;
    if (type === "parents") return <UserRound size={19} />;
    return <Bell size={19} />;
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-blue-700">
            {ar ? "إشعارات مباشرة" : "Live notifications"}
          </p>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
            {ar ? "الإشعارات" : "Notifications"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {ar ? `${unread} إشعار غير مقروء` : `${unread} unread notification${unread === 1 ? "" : "s"}`}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={16} />{ar ? "تحديث" : "Refresh"}
          </button>
          <button
            type="button"
            onClick={() => void markAllRead()}
            disabled={unread === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            <CheckCheck size={16} />{ar ? "قراءة الكل" : "Mark all read"}
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <p className="p-8 text-sm text-slate-500">{ar ? "جارٍ تحميل الإشعارات..." : "Loading notifications..."}</p>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <span className="rounded-2xl bg-blue-50 p-4 text-blue-700"><Bell size={25} /></span>
            <h2 className="mt-4 font-bold text-slate-900">{ar ? "لا توجد إشعارات بعد" : "No notifications yet"}</h2>
            <p className="mt-2 max-w-md text-sm text-slate-500">
              {ar ? "ستظهر هنا إشعارات التسجيل الجديدة تلقائياً." : "New student, teacher, and parent registrations will appear here automatically."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((item) => (
              <li key={item.id} className={`flex gap-4 p-5 ${item.read_at ? "" : "bg-blue-50/60"}`}>
                <span className="mt-1 rounded-xl bg-white p-3 text-blue-700 shadow-sm">
                  <IconFor type={item.entity_type} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-slate-900">{title(item)}</h2>
                    {!item.read_at && <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700">{ar ? "جديد" : "NEW"}</span>}
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{item.message}</p>
                  <time className="mt-2 block text-xs text-slate-400" dateTime={item.created_at}>
                    {new Intl.DateTimeFormat(ar ? "ar" : "en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.created_at))}
                  </time>
                </div>
                {!item.read_at && (
                  <button
                    type="button"
                    onClick={() => void markRead(item.id)}
                    className="shrink-0 self-center rounded-lg px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
                  >
                    {ar ? "تمت القراءة" : "Mark read"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
