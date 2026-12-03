"use client";

import { Layers } from "lucide-react";

export type StabilityState = "strong" | "stable" | "shaky" | "weak" | "critical";

interface JuzStabilityHeatmapProps {
  juzData?: Record<number, StabilityState>;
  locale?: string;
}

const STABILITY_COLORS: Record<StabilityState, { bg: string; border: string; text: string; labelEn: string; labelAr: string }> = {
  strong: { bg: "bg-emerald-500", border: "border-emerald-600", text: "text-white", labelEn: "Strong", labelAr: "قوي ممتاز" },
  stable: { bg: "bg-teal-400", border: "border-teal-500", text: "text-white", labelEn: "Stable", labelAr: "مستقر" },
  shaky: { bg: "bg-amber-400", border: "border-amber-500", text: "text-slate-900", labelEn: "Shaky", labelAr: "متذبذب" },
  weak: { bg: "bg-orange-500", border: "border-orange-600", text: "text-white", labelEn: "Weak", labelAr: "ضعيف" },
  critical: { bg: "bg-rose-600", border: "border-rose-700", text: "text-white", labelEn: "Critical", labelAr: "حالة حرجة" },
};

export function JuzStabilityHeatmap({ juzData = {}, locale = "en" }: JuzStabilityHeatmapProps) {
  const isAr = locale === "ar";

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-slate-100 rounded-lg text-slate-700">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-slate-900 text-sm">
              {isAr ? "خريطة تثبيت الأجزاء (30 جزءاً)" : "30-Juz Stability Breakdown"}
            </h4>
            <p className="text-xs text-slate-500">
              {isAr ? "مستوى التثبيت الفعلي لكل جزء" : "Visual retention status per Juz"}
            </p>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold">
          {Object.entries(STABILITY_COLORS).map(([key, cfg]) => (
            <div key={key} className="flex items-center gap-1">
              <span className={`w-2.5 h-2.5 rounded-sm ${cfg.bg}`} />
              <span className="text-slate-600">{isAr ? cfg.labelAr : cfg.labelEn}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 30 Juz Grid */}
      <div className="grid grid-cols-6 sm:grid-cols-10 gap-2 pt-2">
        {Array.from({ length: 30 }, (_, i) => i + 1).map((juzNum) => {
          const state = (juzData[juzNum] || "stable") as StabilityState;
          const cfg = STABILITY_COLORS[state] || STABILITY_COLORS.stable;

          return (
            <div
              key={juzNum}
              className={`h-12 rounded-lg border ${cfg.bg} ${cfg.border} ${cfg.text} flex flex-col items-center justify-center font-bold shadow-xs hover:scale-105 transition-transform cursor-pointer`}
              title={`Juz ${juzNum}: ${isAr ? cfg.labelAr : cfg.labelEn}`}
            >
              <span className="text-xs">Juz {juzNum}</span>
              <span className="text-[9px] opacity-85 font-normal">{isAr ? cfg.labelAr : cfg.labelEn}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
