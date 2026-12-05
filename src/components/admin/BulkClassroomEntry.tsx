"use client";

import { useState, useEffect } from "react";
import { 
  Users, Calendar, Save, CheckCircle2, AlertCircle, BookOpen, RefreshCw, 
} from "lucide-react";
import { QuranSelector } from "@/components/quran/QuranSelector";
import { QuranRangeResolution } from "@/lib/quran-engine";
import { apiFetch } from "@/lib/api-client";

interface StudentRosterItem {
  student_id: string;
  first_name: string;
  last_name: string;
  admission_number: string;
  hifz_presented: boolean;
  hifz_pages: number;
  hifz_start_surah?: number;
  hifz_start_ayah?: number;
  hifz_end_surah?: number;
  hifz_end_ayah?: number;
  murajaah_passed: boolean;
  murajaah_start_surah?: number;
  murajaah_start_ayah?: number;
  murajaah_end_surah?: number;
  murajaah_end_ayah?: number;
  murajaah_quality?: string;
  murajaah_mistakes?: number;
}

interface ClassOption {
  id: string;
  name: string;
  code: string | null;
  studentCount: number;
}

export function BulkClassroomEntry() {
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [recordDate, setRecordDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [roster, setRoster] = useState<StudentRosterItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"hifz" | "murajaah">("hifz");
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Form states per student ID
  const [hifzData, setHifzData] = useState<Record<string, {
    startSurah: number; startAyah: number; endSurah: number; endAyah: number; pagesCovered: number; comments: string;
  }>>({});

  const [murajaahData, setMurajaahData] = useState<Record<string, {
    startSurah: number; startAyah: number; endSurah: number; endAyah: number; mistakesCount: number; qualityRating: string; notes: string;
  }>>({});

  // 1. Fetch available classes
  useEffect(() => {
    async function fetchClasses() {
      try {
        const res = await apiFetch("/api/admin/classes");
        const json = await res.json();
        if (json.classes && Array.isArray(json.classes)) {
          setClasses(json.classes);
          if (json.classes.length > 0) {
            setSelectedClassId(json.classes[0].id);
          }
        }
      } catch (err) {
        console.error("Failed to load classes", err);
      }
    }
    fetchClasses();
  }, []);

  // 2. Fetch roster when class or date changes
  useEffect(() => {
    if (!selectedClassId) return;

    async function fetchRoster() {
      setLoading(true);
      setStatusMessage(null);
      try {
        const res = await apiFetch(`/api/admin/classes/roster?classId=${selectedClassId}&date=${recordDate}`);
        const json = await res.json();
        if (json.ok && Array.isArray(json.roster)) {
          setRoster(json.roster);

          // Seed form states
          const initHifz: Record<string, any> = {};
          const initMurajaah: Record<string, any> = {};

          json.roster.forEach((item: StudentRosterItem) => {
            initHifz[item.student_id] = {
              startSurah: item.hifz_start_surah || 1,
              startAyah: item.hifz_start_ayah || 1,
              endSurah: item.hifz_end_surah || 1,
              endAyah: item.hifz_end_ayah || 7,
              pagesCovered: item.hifz_pages || 1,
              comments: "",
            };

            initMurajaah[item.student_id] = {
              startSurah: item.murajaah_start_surah || 67,
              startAyah: item.murajaah_start_ayah || 1,
              endSurah: item.murajaah_end_surah || 67,
              endAyah: item.murajaah_end_ayah || 30,
              mistakesCount: item.murajaah_mistakes || 0,
              qualityRating: item.murajaah_quality || "good",
              notes: "",
            };
          });

          setHifzData(initHifz);
          setMurajaahData(initMurajaah);
        }
      } catch (err) {
        console.error("Failed to load roster", err);
      } finally {
        setLoading(false);
      }
    }

    fetchRoster();
  }, [selectedClassId, recordDate]);

  // Handle Save
  const handleBatchSave = async () => {
    if (!selectedClassId || roster.length === 0) return;
    setSaving(true);
    setStatusMessage(null);

    const hifzPayload = roster.map((st) => {
      const h = hifzData[st.student_id] || {};
      return {
        studentId: st.student_id,
        startSurah: h.startSurah,
        startAyah: h.startAyah,
        endSurah: h.endSurah,
        endAyah: h.endAyah,
        pagesCovered: h.pagesCovered,
        comments: h.comments,
      };
    });

    const murajaahPayload = roster.map((st) => {
      const m = murajaahData[st.student_id] || {};
      return {
        studentId: st.student_id,
        startSurah: m.startSurah,
        startAyah: m.startAyah,
        endSurah: m.endSurah,
        endAyah: m.endAyah,
        mistakesCount: m.mistakesCount,
        qualityRating: m.qualityRating,
        notes: m.notes,
        isPassed: m.qualityRating !== "needs_review",
      };
    });

    try {
      const res = await apiFetch("/api/admin/classes/bulk-daily", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classId: selectedClassId,
          recordDate,
          hifzEntries: activeTab === "hifz" ? hifzPayload : [],
          murajaahEntries: activeTab === "murajaah" ? murajaahPayload : [],
        }),
      });

      const json = await res.json();
      if (json.ok) {
        setStatusMessage({ type: "success", text: json.message });
      } else {
        setStatusMessage({ type: "error", text: json.error || "Failed to save records." });
      }
    } catch (err: any) {
      setStatusMessage({ type: "error", text: err.message || "Network error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="bg-white rounded-xl shadow-sm border border-emerald-100 p-5 flex flex-wrap gap-4 items-center justify-between">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Select Class / الفصل</label>
            <div className="relative">
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="pl-9 pr-8 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 font-medium text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:bg-white"
              >
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.studentCount} Students)
                  </option>
                ))}
              </select>
              <Users className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Session Date / تاريخ الجلسة</label>
            <div className="relative">
              <input
                type="date"
                value={recordDate}
                onChange={(e) => setRecordDate(e.target.value)}
                className="pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 font-medium text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:bg-white"
              />
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            </div>
          </div>
        </div>

        <button
          onClick={handleBatchSave}
          disabled={saving || loading || roster.length === 0}
          className="flex items-center gap-2 bg-emerald-600 text-white px-5 py-2.5 rounded-lg font-medium shadow-sm hover:bg-emerald-700 disabled:opacity-50 transition-colors"
        >
          {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>Save Class Records ({roster.length})</span>
        </button>
      </div>

      {statusMessage && (
        <div className={`p-4 rounded-lg flex items-center gap-3 ${statusMessage.type === "success" ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-rose-50 text-rose-800 border border-rose-200"}`}>
          {statusMessage.type === "success" ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <AlertCircle className="w-5 h-5 text-rose-600" />}
          <span className="text-sm font-medium">{statusMessage.text}</span>
        </div>
      )}

      {/* Track Selection Switcher */}
      <div className="flex border-b border-slate-200 bg-slate-100 p-1.5 rounded-xl">
        <button
          onClick={() => setActiveTab("hifz")}
          className={`flex-1 py-3 px-4 rounded-lg font-semibold text-sm transition-all flex items-center justify-center gap-2 ${
            activeTab === "hifz"
              ? "bg-white text-emerald-700 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <BookOpen className="w-4 h-4 text-emerald-600" />
          <span>Hifz Daily Recitation (الحفظ الجديد)</span>
        </button>
        <button
          onClick={() => setActiveTab("murajaah")}
          className={`flex-1 py-3 px-4 rounded-lg font-semibold text-sm transition-all flex items-center justify-center gap-2 ${
            activeTab === "murajaah"
              ? "bg-white text-indigo-700 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <RefreshCw className="w-4 h-4 text-indigo-600" />
          <span>Muraja'ah Revision (المراجعة اليومية)</span>
        </button>
      </div>

      {/* Roster Entry List */}
      {loading ? (
        <div className="py-12 text-center text-slate-500 bg-white rounded-xl shadow-sm border border-slate-100">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-emerald-600 mb-2" />
          <p className="text-sm font-medium">Loading classroom roster...</p>
        </div>
      ) : roster.length === 0 ? (
        <div className="py-12 text-center text-slate-400 bg-white rounded-xl shadow-sm border border-slate-100">
          <Users className="w-8 h-8 mx-auto mb-2 text-slate-300" />
          <p className="text-sm font-medium">No active students enrolled in this class.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {roster.map((st, idx) => {
            const h = hifzData[st.student_id] || {};
            const m = murajaahData[st.student_id] || {};

            return (
              <div key={st.student_id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:border-slate-300 transition-colors">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-slate-100 text-slate-600 font-bold text-xs flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div>
                      <h4 className="font-semibold text-slate-900 text-base">
                        {st.first_name} {st.last_name}
                      </h4>
                      <span className="text-xs text-slate-500 font-mono">ID: {st.admission_number}</span>
                    </div>
                  </div>

                  {activeTab === "hifz" ? (
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${st.hifz_presented ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>
                      {st.hifz_presented ? "Logged Today" : "Not Logged"}
                    </span>
                  ) : (
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${st.murajaah_passed ? "bg-indigo-100 text-indigo-800" : "bg-slate-100 text-slate-600"}`}>
                      {st.murajaah_passed ? "Revision Logged" : "Not Logged"}
                    </span>
                  )}
                </div>

                {/* Hifz Input Fields */}
                {activeTab === "hifz" && (
                  <div className="space-y-4">
                    <QuranSelector
                      initialSurahStart={h.startSurah || 1}
                      initialAyahStart={h.startAyah || 1}
                      initialSurahEnd={h.endSurah || 1}
                      initialAyahEnd={h.endAyah || 7}
                      showPreview={false}
                      onChange={(sel: QuranRangeResolution) => {
                        setHifzData((prev) => ({
                          ...prev,
                          [st.student_id]: {
                            ...prev[st.student_id],
                            startSurah: sel.surah_start,
                            startAyah: sel.ayah_start,
                            endSurah: sel.surah_end,
                            endAyah: sel.ayah_end,
                          },
                        }));
                      }}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Pages Covered (الصفحات)</label>
                        <input
                          type="number"
                          step="0.25"
                          value={h.pagesCovered || 1}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) || 0;
                            setHifzData((prev) => ({
                              ...prev,
                              [st.student_id]: { ...prev[st.student_id], pagesCovered: val },
                            }));
                          }}
                          className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Teacher Notes (ملاحظات المعلم)</label>
                        <input
                          type="text"
                          placeholder="e.g. Excellent Tajweed, minor hesitation on v3"
                          value={h.comments || ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            setHifzData((prev) => ({
                              ...prev,
                              [st.student_id]: { ...prev[st.student_id], comments: val },
                            }));
                          }}
                          className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Muraja'ah Input Fields */}
                {activeTab === "murajaah" && (
                  <div className="space-y-4">
                    <QuranSelector
                      initialSurahStart={m.startSurah || 67}
                      initialAyahStart={m.startAyah || 1}
                      initialSurahEnd={m.endSurah || 67}
                      initialAyahEnd={m.endAyah || 30}
                      showPreview={false}
                      onChange={(sel: QuranRangeResolution) => {
                        setMurajaahData((prev) => ({
                          ...prev,
                          [st.student_id]: {
                            ...prev[st.student_id],
                            startSurah: sel.surah_start,
                            startAyah: sel.ayah_start,
                            endSurah: sel.surah_end,
                            endAyah: sel.ayah_end,
                          },
                        }));
                      }}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Quality Rating (التقييم)</label>
                        <select
                          value={m.qualityRating || "good"}
                          onChange={(e) => {
                            const val = e.target.value;
                            setMurajaahData((prev) => ({
                              ...prev,
                              [st.student_id]: { ...prev[st.student_id], qualityRating: val },
                            }));
                          }}
                          className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white font-medium"
                        >
                          <option value="excellent">Excellent (ممتاز)</option>
                          <option value="good">Good (جيد)</option>
                          <option value="needs_review">Needs Review (يحتاج مراجعة)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Mistakes Count (الأخطاء)</label>
                        <input
                          type="number"
                          min="0"
                          value={m.mistakesCount || 0}
                          onChange={(e) => {
                            const val = parseInt(e.target.value) || 0;
                            setMurajaahData((prev) => ({
                              ...prev,
                              [st.student_id]: { ...prev[st.student_id], mistakesCount: val },
                            }));
                          }}
                          className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Revision Notes (ملاحظات المراجعة)</label>
                        <input
                          type="text"
                          placeholder="e.g. Needs focus on Surah Mulk ayahs 10-15"
                          value={m.notes || ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            setMurajaahData((prev) => ({
                              ...prev,
                              [st.student_id]: { ...prev[st.student_id], notes: val },
                            }));
                          }}
                          className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
