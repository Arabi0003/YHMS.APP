import Image from "next/image";
import NextPrayerIsland from "@/components/NextPrayerIsland";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import { Link } from "@/i18n/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("Home");
  const common = await getTranslations("Common");

  const features = [
    {
      number: "01",
      title: t("features.progress.title"),
      description: t("features.progress.description"),
      accent: "from-blue-500 to-blue-600",
      tint: "bg-blue-50 text-blue-700",
    },
    {
      number: "02",
      title: t("features.teachers.title"),
      description: t("features.teachers.description"),
      accent: "from-red-500 to-red-600",
      tint: "bg-red-50 text-red-700",
    },
    {
      number: "03",
      title: t("features.families.title"),
      description: t("features.families.description"),
      accent: "from-blue-500 to-red-500",
      tint: "bg-blue-50 text-blue-700",
    },
  ];

  return (
    <main className="yhms-home relative min-h-screen overflow-hidden bg-white text-slate-800">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 top-20 h-96 w-96 rounded-full bg-blue-100/60 blur-3xl" />
        <div className="absolute -right-40 top-72 h-96 w-96 rounded-full bg-red-100/40 blur-3xl" />
        <div className="absolute left-1/3 top-[620px] h-72 w-72 rounded-full bg-blue-50 blur-3xl" />
      </div>

      <header className="relative z-10 border-b border-slate-200/70 bg-white/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-12">
          <Link href="/" aria-label={t("brand")} className="flex min-w-0 items-center gap-3">
            <Image
              src="/YalerimaHifzManagement.png"
              alt={t("brand")}
              width={58}
              height={58}
              priority
              className="h-12 w-12 shrink-0 object-contain sm:h-14 sm:w-14"
            />
            <span className="min-w-0">
              <span className="block text-base font-extrabold tracking-tight sm:text-lg">
                Yalerima <span className="text-red-600">Hifz</span>
              </span>
              <span className="hidden text-xs text-slate-500 sm:block">
                Management System
              </span>
            </span>
          </Link>
          <LocaleSwitcher />
        </div>
      </header>

      <section className="relative z-[1] mx-auto flex max-w-7xl flex-col items-center px-5 pb-16 pt-12 text-center sm:px-8 sm:pb-20 sm:pt-16 lg:px-12 lg:pt-20">
        <div className="mb-7 flex items-center gap-2 rounded-full border border-blue-100 bg-white/80 px-4 py-2 text-xs font-bold tracking-wide text-blue-700 shadow-sm backdrop-blur-md sm:text-sm">
          <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-500 opacity-40" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-blue-600" />
          </span>
          {t("eyebrow")}
        </div>

        <div className="relative mb-6">
          <div aria-hidden="true" className="absolute inset-0 scale-125 rounded-full bg-blue-100/60 blur-2xl" />
          <Image
            src="/YalerimaHifzManagement.png"
            alt={t("brand")}
            width={144}
            height={144}
            priority
            className="relative h-24 w-24 object-contain drop-shadow-sm sm:h-32 sm:w-32"
          />
        </div>

        <h1 className="max-w-4xl text-4xl font-black leading-[1.15] tracking-tight text-slate-900 sm:text-5xl md:text-6xl lg:text-7xl">
          {t("heading")}
          <span className="mt-2 block bg-gradient-to-r from-blue-600 via-blue-600 to-red-600 bg-clip-text text-transparent">
            {t("headingAccent")}
          </span>
        </h1>

        <p className="mt-6 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg sm:leading-9">
          {t("intro")}
        </p>

        <div className="mt-9 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:gap-4">
          <Link
            href="/login"
            className="inline-flex min-h-13 items-center justify-center gap-2 rounded-2xl bg-blue-600 px-8 py-3.5 text-sm font-bold text-white shadow-xl shadow-blue-600/25 transition duration-200 hover:-translate-y-1 hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
          >
            {common("getStarted")}
            <span aria-hidden="true">{locale === "ar" ? "←" : "→"}</span>
          </Link>
          <a
            href="https://www.yalerima.com.ng"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-13 items-center justify-center rounded-2xl border border-slate-200 bg-white/85 px-8 py-3.5 text-sm font-bold text-slate-700 shadow-sm backdrop-blur-md transition hover:-translate-y-1 hover:border-blue-200 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
          >
            {common("sendMessage")}
          </a>
          <Link
            href="/login"
            className="inline-flex min-h-13 items-center justify-center rounded-2xl border border-red-100 bg-red-50/80 px-8 py-3.5 text-sm font-bold text-red-700 transition hover:-translate-y-1 hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-600"
          >
            {common("login")}
          </Link>
        </div>

        <NextPrayerIsland />

        <div className="mt-12 grid w-full max-w-4xl gap-4 text-left sm:grid-cols-3">
          {features.map((feature) => (
            <article
              key={feature.number}
              className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white/75 p-5 shadow-sm backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-900/5 sm:p-6"
            >
              <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${feature.accent}`} />
              <div className={`mb-4 inline-flex rounded-xl px-3 py-2 text-xs font-extrabold ${feature.tint}`}>
                {feature.number}
              </div>
              <h2 className="text-lg font-extrabold text-slate-900">{feature.title}</h2>
              <p className="mt-2 text-sm leading-7 text-slate-600">{feature.description}</p>
            </article>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold text-slate-500 sm:text-sm">
          <span>{t("studentsTeachers")}</span>
          <span aria-hidden="true" className="h-1 w-1 rounded-full bg-red-400" />
          <span>{t("familiesNote")}</span>
        </div>
      </section>

      <footer className="relative z-10 border-t border-slate-200/70 bg-white/75 px-5 py-7 backdrop-blur-xl sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-start">
          <div className="text-xs leading-6 text-slate-500 sm:text-sm">
            <p>
              {t("poweredBy")}{" "}
              <a
                href="https://www.yalerima.com.ng"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-blue-700 hover:text-red-600"
              >
                {t("company")}
              </a>
            </p>
            <p>© {new Date().getFullYear()} YHMS. {common("allRightsReserved")}</p>
          </div>
          <nav aria-label={t("legalLinks")} className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-semibold text-slate-500 sm:text-sm">
            <Link href="/privacy-policy" className="transition hover:text-blue-700">
              {common("privacyPolicy")}
            </Link>
            <Link href="/terms-and-conditions" className="transition hover:text-blue-700">
              {common("terms")}
            </Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}