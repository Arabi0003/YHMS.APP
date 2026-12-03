"use client";

import { Languages } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

export default function LocaleSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations("Navigation");

  return (
    <nav
      aria-label={t("main")}
      className="inline-flex items-center gap-1 rounded-full border border-white/70 bg-white/60 p-1.5 shadow-sm shadow-blue-950/5 backdrop-blur-xl"
    >
      <span className="flex items-center justify-center px-2 text-blue-600">
        <Languages size={17} aria-hidden="true" />
      </span>

      <Link
        href={pathname}
        locale="en"
        lang="en"
        aria-label={t("switchToEnglish")}
        aria-current={locale === "en" ? "page" : undefined}
        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors duration-200 ${
          locale === "en"
            ? "bg-blue-600 text-white shadow-sm"
            : "text-slate-600 hover:bg-white/80 hover:text-blue-700"
        }`}
      >
        EN
      </Link>

      <Link
        href={pathname}
        locale="ar"
        lang="ar"
        aria-label={t("switchToArabic")}
        aria-current={locale === "ar" ? "page" : undefined}
        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors duration-200 ${
          locale === "ar"
            ? "bg-blue-600 text-white shadow-sm"
            : "text-slate-600 hover:bg-white/80 hover:text-blue-700"
        }`}
      >
        العربية
      </Link>
    </nav>
  );
}