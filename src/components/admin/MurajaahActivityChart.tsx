"use client";

import { RefreshCw, AlertCircle } from "lucide-react";

interface TimeSeriesPoint {
  date: string;
  murajaahAyahs: number;
  mistakes: number;
}

export function MurajaahActivityChart({ data = [], locale = "en" }: { data: TimeSeriesPoint[]; locale?: string }) {
  const isAr = locale === "ar";
  const maxAyahs = Math.max(...data.map((d) => d.murajaahAyahs), 1);

  return (
    <div className="bg-white rounded-xl border border-indigo-100 p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
            <RefreshCw className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-slate-900 text-sm">
              {isAr ? "نشاط المراجعة اليومية (الآيات والأخطاء)" : "Daily Revision Volume & Mistakes"}
            </h4>
            <p className="text-xs text-slate-500">
              {isAr ? "عدد الآيات المراجعة ومؤشر الأخطاء" : "Ayahs revised vs mistakes recorded"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 text-xs font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full">
          <span>Muraja'ah Track</span>
        </div>
      </div>

      {/* Custom Dual Bar Chart */}
      <div className="h-40 flex items-end gap-2 pt-4 px-2">
        {data.map((pt, idx) => {
          const heightPct = Math.round((pt.murajaahAyahs / maxAyahs) * 100);
          const dayLabel = pt.date.slice(5);

          return (
            <div key={idx} className="flex-1 flex flex-col items-center gap-1 group relative">
              <div className="w-full bg-slate-100 rounded-t-sm h-32 flex items-end overflow-hidden">
                <div
                  style={{ height: `${heightPct}%` }}
                  className="w-full bg-indigo-500 group-hover:bg-indigo-600 transition-all rounded-t-sm relative"
                >
                  {pt.mistakes > 0 && (
                    <div className="absolute top-1 right-1/2 translate-x-1/2 text-rose-300">
                      <AlertCircle className="w-3 h-3" />
                    </div>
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
