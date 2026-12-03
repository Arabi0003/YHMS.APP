"use client";

import { BookOpen, TrendingUp } from "lucide-react";

interface TimeSeriesPoint {
  date: string;
  hifzPages: number;
}

export function HifzProgressChart({ data = [], locale = "en" }: { data: TimeSeriesPoint[]; locale?: string }) {
  const isAr = locale === "ar";
  const maxPages = Math.max(...data.map((d) => d.hifzPages), 1);

  return (
    <div className="bg-white rounded-xl border border-emerald-100 p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-slate-900 text-sm">
              {isAr ? "معدل الحفظ الجديد (الصفحات اليومية)" : "New Memorisation Pace (Daily Pages)"}
            </h4>
            <p className="text-xs text-slate-500">
              {isAr ? "إجمالي الصفحات المسمعة يومياً" : "Daily pages recited and verified"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Hifz Track</span>
        </div>
      </div>

      {/* Custom Lightweight Bar Chart */}
      <div className="h-40 flex items-end gap-2 pt-4 px-2">
        {data.map((pt, idx) => {
          const heightPct = Math.round((pt.hifzPages / maxPages) * 100);
          const dayLabel = pt.date.slice(5);

          return (
            <div key={idx} className="flex-1 flex flex-col items-center gap-1 group relative">
              <div className="w-full bg-slate-100 rounded-t-sm h-32 flex items-end overflow-hidden">
                <div
                  style={{ height: `${heightPct}%` }}
                  className="w-full bg-emerald-500 group-hover:bg-emerald-600 transition-all rounded-t-sm relative"
                >
                  {pt.hifzPages > 0 && (
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow">
                      {pt.hifzPages} p
                    </span>
                  )}
                </div>
              </div>
              <span className="text-[10px] font-mono text-slate-400">{dayLabel}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
