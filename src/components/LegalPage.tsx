import Image from "next/image";
import Link from "next/link";

export type LegalSection = {
  heading: string;
  paragraphs: string[];
};

export default function LegalPage({
  locale,
  title,
  subtitle,
  effectiveDate,
  sections,
}: {
  locale: string;
  title: string;
  subtitle: string;
  effectiveDate: string;
  sections: LegalSection[];
}) {
  const isArabic = locale === "ar";

  return (
    <main
      dir={isArabic ? "rtl" : "ltr"}
      className="relative min-h-screen overflow-hidden bg-gradient-to-br from-blue-50 via-white to-red-50 px-4 py-8 text-slate-800 sm:px-6 sm:py-12"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden"
      >
        <Image
          src="/YalerimaHifzManagement.png"
          alt=""
          width={720}
          height={720}
          priority
          className="legal-watermark h-auto w-[min(78vw,680px)] object-contain opacity-[0.045]"
        />
      </div>

      <div className="relative mx-auto max-w-4xl">
        <header className="mb-8 text-center">
          <Link href={`/${locale}`} className="inline-flex flex-col items-center">
            <Image
              src="/YalerimaHifzManagement.png"
              alt="Yalerima Hifz Management System logo"
              width={150}
              height={150}
              priority
              className="mb-4 h-24 w-24 object-contain drop-shadow-sm sm:h-28 sm:w-28"
            />
            <span className="text-sm font-semibold tracking-wide text-blue-700">
              Yalerima Hifz Management System
            </span>
          </Link>

          <p className="mt-5 text-xs font-bold uppercase tracking-[0.22em] text-red-600">
            Yalerima Technologies Limited
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            {title}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
            {subtitle}
          </p>
          <p className="mt-3 text-xs text-slate-500">
            Draft for review · Last reviewed: {effectiveDate}
          </p>
        </header>

        <article className="rounded-3xl border border-white/80 bg-white/80 p-5 shadow-xl shadow-blue-950/5 backdrop-blur-2xl sm:p-10 lg:p-12">
          <div className="space-y-10">
            {sections.map((section, index) => (
              <section key={section.heading}>
                <h2 className="mb-3 flex items-start gap-3 text-xl font-bold leading-8 text-slate-900 sm:text-2xl">
                  <span className="mt-1 inline-flex h-7 min-w-7 items-center justify-center rounded-lg bg-blue-100 px-2 text-xs font-bold text-blue-700">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {section.heading}
                </h2>
                <div className="space-y-4 text-[15px] leading-8 text-slate-600 sm:text-base">
                  {section.paragraphs.map((paragraph, paragraphIndex) => (
                    <p key={paragraphIndex}>{paragraph}</p>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <div className="mt-12 border-t border-slate-200 pt-6 text-sm leading-7 text-slate-500">
            <p>
              Yalerima Hifz Management System (YHMS) · Yalerima Technologies
              Limited
            </p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
              <Link href={`/${locale}`} className="font-semibold text-blue-700 hover:underline">
                {isArabic ? "العودة إلى الرئيسية" : "Return to homepage"}
              </Link>
              <Link href={`/${locale}/privacy-policy`} className="hover:text-blue-700 hover:underline">
                Privacy Policy
              </Link>
              <Link href={`/${locale}/terms-and-conditions`} className="hover:text-blue-700 hover:underline">
                Terms & Conditions
              </Link>
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}