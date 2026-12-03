"use client";

import { useState } from "react";
import { ShieldCheck, AlertTriangle, AlertOctagon, Info, X } from "lucide-react";

export type RiskStatus = "on_track" | "needs_attention" | "at_risk" | "critical";

export interface RiskAssessmentBadgeProps {
  status: RiskStatus;
  hifzGapDays?: number;
  murajaahGapDays?: number;
  reasonsEn?: string[];
  reasonsAr?: string[];
  locale?: string;
  className?: string;
}

const STATUS_CONFIG: Record<RiskStatus, { labelEn: string; labelAr: string; color: string; icon: any }> = {
  on_track: {
    labelEn: "On Track",
    labelAr: "منتظم ومستقر",
    color: "bg-emerald-50 text-emerald-800 border-emerald-200",
    icon: ShieldCheck,
  },
  needs_attention: {
    labelEn: "Needs Attention",
    labelAr: "يحتاج تنبيه",
    color: "bg-amber-50 text-amber-800 border-amber-200",
    icon: AlertTriangle,
  },
  at_risk: {
    labelEn: "At Risk",
    labelAr: "معرض للتأخر",
    color: "bg-orange-50 text-orange-800 border-orange-200",
    icon: AlertTriangle,
  },
  critical: {
    labelEn: "Critical",
    labelAr: "حالة حرجة",
    color: "bg-rose-50 text-rose-800 border-rose-200",
    icon: AlertOctagon,
  },
};

export function RiskAssessmentBadge({
  status,
  reasonsEn = [],
  reasonsAr = [],
  locale = "en",
  className = "",
}: RiskAssessmentBadgeProps) {
  const [showModal, setShowModal] = useState(false);

  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.on_track;
  const Icon = cfg.icon;
  const isAr = locale === "ar";

  const reasons = isAr ? reasonsAr : reasonsEn;

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-transform hover:scale-105 ${cfg.color} ${className}`}
        title="Click to view risk diagnostic details"
      >
        <Icon className="w-3.5 h-3.5" />
        <span>{isAr ? cfg.labelAr : cfg.labelEn}</span>
        <Info className="w-3 h-3 opacity-60 ml-0.5" />
      </button>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100 relative">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className={`p-2.5 rounded-xl border ${cfg.color}`}>
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {isAr ? "تشخيص حالة الطالب" : "Student Status Assessment"}
                </h3>
                <span className="text-xs font-semibold text-slate-500 font-mono">
                  {isAr ? cfg.labelAr : cfg.labelEn}
                </span>
              </div>
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {isAr ? "ملاحظات التقييم والتأخير" : "Diagnostic Indicators"}
              </h4>

              {reasons.length === 0 ? (
                <p className="text-sm text-slate-600 italic">
                  {isAr ? "لا توجد أي تحذيرات حالية." : "No specific risk warnings detected."}
                </p>
              ) : (
                <ul className="space-y-2">
                  {reasons.map((r, i) => (
                    <li key={i} className="text-sm text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-100 flex items-start gap-2">
                      <span className="text-slate-400 font-bold">•</span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-colors"
              >
                {isAr ? "إغلاق" : "Close"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
