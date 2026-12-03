"use client";

function S({ className = "" }: { className?: string }) {
  return <div className={`yhms-skeleton rounded-lg ${className}`} />;
}

export default function DashboardSkeleton({ locale }: { locale: string }) {
  const ar = locale === "ar";

  return (
    <div dir={ar ? "rtl" : "ltr"} className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50">
      <div className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-6 xl:p-8">
        {/* Welcome */}
        <div className="space-y-2 pt-2">
          <S className="h-8 w-72" />
          <S className="h-4 w-[28rem]" />
        </div>

        {/* KPI row — 9 cards matching real layout */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-white/80 bg-white/60 p-5 shadow-sm backdrop-blur-xl">
              <div className="flex items-start justify-between">
                <div className="space-y-3">
                  <S className="h-3.5 w-24" />
                  <S className="h-9 w-16" />
                </div>
                <S className="h-10 w-10 rounded-xl" />
              </div>
              <div className="mt-4 border-t border-slate-100 pt-3">
                <S className="h-3 w-36" />
              </div>
            </div>
          ))}
        </div>

        {/* Chart */}
        <div className="rounded-2xl border border-white/80 bg-white/60 p-6 shadow-sm backdrop-blur-xl">
          <div className="mb-5 flex items-center justify-between">
            <S className="h-5 w-52" />
            <div className="flex gap-4">
              <S className="h-3 w-16" />
              <S className="h-3 w-16" />
            </div>
          </div>
          <div className="grid grid-cols-7 gap-3">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-2">
                <div className="flex h-36 w-full items-end justify-center gap-1 rounded-lg bg-slate-50/80 px-1 pt-2">
                  <div className="w-1/3 max-w-5 rounded-t-md yhms-skeleton" style={{ height: "45%" }} />
                  <div className="w-1/3 max-w-5 rounded-t-md yhms-skeleton" style={{ height: "30%" }} />
                </div>
                <S className="h-2.5 w-10" />
              </div>
            ))}
          </div>
        </div>

        {/* Quick access */}
        <div className="rounded-2xl border border-white/80 bg-white/60 p-6 shadow-sm backdrop-blur-xl">
          <S className="mb-4 h-5 w-28" />
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white/50 p-4">
                <S className="h-5 w-5 rounded-md" />
                <S className="h-4 w-28" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}