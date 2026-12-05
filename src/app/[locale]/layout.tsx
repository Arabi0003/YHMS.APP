import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { El_Messiri } from "next/font/google";
import ChatWrapper from "@/components/chatbot/ChatWrapper";

const elMessiri = El_Messiri({ subsets: ["arabic", "latin"], display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "Yalerima Hifz Management System",
    template: "%s | Yalerima Hifz Management System",
  },
  description:
    "A modern platform for managing Hifz learning, students, teachers, and families.",
};

export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const direction = locale === "ar" ? "rtl" : "ltr";

  return (
    <NextIntlClientProvider messages={messages}>
      <div lang={locale} dir={direction} className={`min-h-screen ${locale === "ar" ? elMessiri.className : ""}`}>
        {children}
        <ChatWrapper locale={locale} />
      </div>
    </NextIntlClientProvider>
  );
}