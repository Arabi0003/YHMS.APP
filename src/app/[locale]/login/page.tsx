import type { Metadata } from "next";
import LoginForm from "@/components/LoginForm";
import { setRequestLocale } from "next-intl/server";

export const metadata: Metadata = {
  title: "Login | Yalerima Hifz Management System",
  description:
    "Sign-in interface for authorised Yalerima Hifz Management System users.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <LoginForm />;
}