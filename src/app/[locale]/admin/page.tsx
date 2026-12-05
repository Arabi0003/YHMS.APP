import type { Metadata } from "next";
import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import AdminDashboard from "@/components/admin/AdminDashboard";
import DashboardSkeleton from "@/components/admin/DashboardSkeleton";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  description: "Yalerima Hifz Management System administration dashboard.",
};

export default async function AdminPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (locale !== "en" && locale !== "ar") {
    return null;
  }
  setRequestLocale(locale);

  return (
    <Suspense fallback={<DashboardSkeleton locale={locale} />}>
      <AdminDashboard />
    </Suspense>
  );
}