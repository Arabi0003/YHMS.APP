"use client";

import React, { useState, useEffect } from "react";
import { ShieldAlert, ShieldCheck, RefreshCw, Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/api-client";

interface StabilityItem {
  id: string;
  juz_number: number;
  stability_state: "strong" | "stable" | "shaky" | "weak" | "critical";
  last_revised_at: string | null;
  retention_score: number;
}

export function MurajaahStabilityGrid({
  studentId,
  locale = "en",
}: {
  studentId: string;
  locale?: string;
}) {
  const isAr = locale === "ar";
  const [items, setItems] = useState<StabilityItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadStability() {
      if (!studentId) return;
      setLoading(true);
      try {
        const res = await apiFetch(`/api/admin/murajaah/stability?student_id=${studentId}`);
        if (res.ok) {
          const data = await res.json();
          setItems(data);
        }
      } catch (err) {
        console.error("Error loading stability matrix:", err);
      } finally {
        setLoading(false);
      }
    }

    loadStability();
  }, [studentId]);

  const getStateBadge = (state: string) => {
    switch (state) {
      case "strong":
        return "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300";
      case "stable":
        return "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300";
      case "shaky":
        return "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300";
      case "critical":
      case "weak":
        return "bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300";
      default:
        return "bg-slate-100 text-slate-700 border-slate-300";
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
      <div className="flex items-center justify-between border-b pb-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-indigo-600" />
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            {isAr ? "مصفوفة ثبات المراجعة (30 جزءاً)" : "30-Juz Revision Stability Matrix"}
          </h3>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-5 md:grid-cols-6 gap-3">
          {Array.from({ length: 30 }, (_, i) => i + 1).map((juzNum) => {
            const found = items.find((it) => it.juz_number === juzNum);
            const state = found?.stability_state || "stable";
            return (
              <div
                key={juzNum}
                className={`rounded-xl border p-3 text-center transition ${getStateBadge(state)}`}
              >
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {isAr ? `جزء ${juzNum}` : `Juz ${juzNum}`}
                </div>
                <div className="mt-1 text-xs font-extrabold capitalize">
                  {state}
                </div>
                {found?.retention_score != null && (
                  <div className="mt-1 text-[10px] opacity-80">
                    {found.retention_score}%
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